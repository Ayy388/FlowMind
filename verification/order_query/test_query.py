"""运行 python -B verification/order_query/test_query.py -v。所有请求只在当前进程内传输。"""
import asyncio
from dataclasses import replace
from datetime import timedelta
import json
import os
from pathlib import Path
import unittest
from uuid import uuid4

import httpx
from starlette.requests import ClientDisconnect

from api import create_app
from lab import Lab, propose


def numbers(data):
    return [row["order_no"] for row in data["rows"]]


def command(revision, **body):
    return {"request_id": str(uuid4()), "expected_filter_revision": revision, **body}


def events(response):
    stream = []
    for block in response.text.replace("\r\n", "\n").strip().split("\n\n"):
        fields = dict(line.split(": ", 1) for line in block.splitlines() if not line.startswith(":"))
        if "event" in fields:
            stream.append((fields["event"], json.loads(fields["data"])))
    return stream


class QueryTest(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        self.lab = Lab()
        self.app = create_app(self.lab)
        self.http = httpx.AsyncClient(
            transport=httpx.ASGITransport(app=self.app),
            base_url="http://test.invalid/api/v1/", trust_env=False,
        )
        self.addAsyncCleanup(self.http.aclose)
        self.auth = {name: self.login(name) for name in self.lab.accounts}

    def login(self, user):
        return {"Authorization": "Bearer " + self.lab.login(user)}

    async def create(self, user):
        response = await self.http.post("conversations", headers=self.auth[user])
        self.assertEqual(response.status_code, 201)
        return "conversations/" + response.json()["conversation_id"]

    async def read(self, path="orders", user="sales_a", **params):
        result = await self.http.get(path, headers=self.auth[user], params=params)
        self.assertEqual(result.status_code, 200, result.text)
        return result.json()

    async def turn(self, path, text, revision, user="sales_a", error=None, size=20):
        cmd = command(revision, text=text, page_size=size)
        response = await self.http.post(path + "/turns", headers=self.auth[user], json=cmd)
        self.assertEqual(response.status_code, 200, response.text)
        self.assertIn("text/event-stream", response.headers["content-type"])
        stream = events(response)
        for _, payload in stream:
            self.assertEqual(payload["request_id"], cmd["request_id"])
            self.assertEqual(payload["conversation_id"], path.split("/")[-1])
        types = [kind for kind, _ in stream]
        if error is not None:
            self.assertEqual(types, ["progress", "error"])
            self.assertEqual(stream[-1][1]["code"], error)
            self.assertNotIn("FM00", response.text)
            return
        self.assertEqual(types, ["progress", "result", "summary", "done"])
        data = stream[1][1]
        self.assertEqual(data["filter_revision"], revision + 1)
        self.assertEqual(stream[2][1]["message"], f"找到 {data['total']} 笔订单")
        return data

    async def patch(self, path, revision, **delta):
        cmd = command(revision, changes=delta)
        response = await self.http.patch(path + "/filters", headers=self.auth["sales_a"], json=cmd)
        self.assertEqual(response.status_code, 200, response.text)
        self.assertEqual(response.json()["request_id"], cmd["request_id"])
        return response.json()

    async def test_y11_y22_same_results_each_step(self):
        path = await self.create("sales_a")
        sh = {"destination_city": "上海", "current_overdue": True}
        bj = {**sh, "destination_city": "北京"}
        actions = [
            ("查发往上海、逾期未签收的订单", sh, ["FM001", "FM002", "FM003"]),
            ("只看超过一天的", {**sh, "overdue_hours_gt": 24}, ["FM001"]),
            (None, {**bj, "overdue_hours_gt": 24}, ["FM004"]),
            ("只看逾期的", bj, ["FM004"]),
            ("清除筛选", {}, ["FM001", "FM002", "FM003", "FM004", "FM005"]),
        ]
        series = []
        for revision, (text, filters, expected) in enumerate(actions):
            if text is None:
                via_chat = await self.patch(path, revision, destination_city="北京")
            else:
                via_chat = await self.turn(path, text, revision)
            via_list = await self.read(**filters)
            self.assertEqual(via_chat["filter_revision"], revision + 1)
            self.assertEqual(via_list["as_of"], "2026-12-20T12:00:00+08:00")
            self.assertEqual(via_list["total"], len(expected))
            self.assertEqual(numbers(via_list), expected)
            for field, value in via_list.items():
                self.assertEqual(via_chat[field], value, field)
            series.append(numbers(via_chat))
        await self.turn(path, "取消这单", 5, error=422)
        self.assertEqual(await self.read(path), {**via_list, "conversation_id": path.split("/")[-1],
                                                  "filter_revision": 5})
        if "FLOWMIND_BROWSER_RESULTS" in os.environ:
            evidence = json.loads(Path(os.environ["FLOWMIND_BROWSER_RESULTS"]).read_text("utf-8"))
            for width in ("1440", "390"):
                self.assertEqual(evidence[width], {"chat": series, "list": series})

    async def test_y11_time_boundaries(self):
        first = self.lab.orders[0]
        self.lab.orders.extend([
            replace(first, order_no="FM006", due_at=self.lab.now - timedelta(hours=24, seconds=1)),
            replace(first, order_no="FM007", due_at=self.lab.now),
            replace(first, order_no="FM008", due_at=None),
        ])
        current = await self.read(current_overdue=True)
        self.assertEqual(numbers(current), ["FM001", "FM002", "FM003", "FM004", "FM006"])
        over_day = await self.read(destination_city="上海", current_overdue=True, overdue_hours_gt=24)
        self.assertEqual(numbers(over_day), ["FM001", "FM006"])
        for number in ("FM005", "FM007", "FM008"):
            self.assertIsNone((await self.read("orders/" + number))["overdue_hours"])

    async def test_y12_scope_precedes_count_and_pagination(self):
        for user, expected in [("alice", 3), ("sales_a", 3), ("bob", 1),
                               ("sales_b", 1), ("manager", 4)]:
            path = await self.create(user)
            listed = await self.read(user=user, destination_city="上海", current_overdue=True, page_size=1)
            chat = await self.turn(path, "查上海逾期订单", 0, user, size=1)
            self.assertEqual(listed["total"], expected)
            self.assertEqual(chat["total"], expected)
            self.assertEqual(chat["rows"], listed["rows"])
            self.assertEqual(numbers(chat), ["FM901"] if expected == 1 else ["FM001"])
        self.assertEqual((await self.read(order_no="FM901"))["total"], 0)
        self.assertEqual((await self.read(user="sales_b", order_no="FM901"))["total"], 1)

    async def test_y12_detail_conversation_and_fields(self):
        path = await self.create("sales_a")
        await self.turn(path, "查上海逾期订单", 0)
        for user in ["sales_b", "bob"]:
            for url in [path, "orders/FM001"]:
                res = await self.http.get(url, headers=self.auth[user])
                self.assertEqual(res.status_code, 404)
                self.assertNotIn("FM001", res.text)
            res = await self.http.post(path + "/turns", headers=self.auth[user],
                                       json=command(1, text="全部订单"))
            self.assertEqual(res.status_code, 404)
        self.assertNotIn("internal_note", await self.read("orders/FM001", "alice"))
        self.assertIn("internal_note", await self.read("orders/FM001"))
        self.assertEqual((await self.http.get("orders", headers=self.auth["admin"])).status_code, 403)
        self.assertEqual((await self.http.get("orders")).status_code, 401)

    async def test_y12_unknown_identity_and_clock_fields(self):
        for params in [{"role": "manager"}, {"customer": "bob"}, {"as_of": "2030-01-01"},
                       {"page_size": 101}, {"page": 0}, {"overdue_hours_gt": -1}]:
            res = await self.http.get("orders", headers=self.auth["sales_a"], params=params)
            self.assertEqual(res.status_code, 422, params)
        path = await self.create("sales_a")
        res = await self.http.post(path + "/turns", headers=self.auth["sales_a"],
                                   json=command(0, text="查上海逾期订单", role="manager"))
        self.assertEqual(res.status_code, 422)
        self.assertEqual((await self.read(path))["filter_revision"], 0)

    async def test_y26_all_pages_and_refresh(self):
        sample = self.lab.orders[0]
        self.lab.orders = [replace(sample, order_no=f"FM{i:03d}") for i in range(23, 0, -1)]
        ids = [f"FM{i:03d}" for i in range(1, 24)]
        paths = {user: await self.create(user) for user in ("alice", "sales_a")}
        for user, path in paths.items():
            await self.turn(path, "查上海逾期订单", 0, user, size=10)
        for changed, expected in enumerate((ids, ids[1:])):
            if changed:
                self.lab.orders[-1] = replace(self.lab.orders[-1], status="待结单")
            for user, path in paths.items():
                all_rows = []
                for index in range(3):
                    params = {"page": index + 1, "page_size": 10}
                    chat = await self.read(path, user, **params)
                    listed = await self.read("orders", user, **params,
                                             destination_city="上海", current_overdue=True)
                    self.assertEqual(chat["total"], len(expected))
                    self.assertEqual(listed["total"], len(expected))
                    self.assertEqual(chat["filter_revision"], 1)
                    self.assertEqual(chat["rows"], listed["rows"])
                    self.assertEqual(numbers(chat), expected[index * 10:index * 10 + 10])
                    all_rows.extend(numbers(chat))
                    await self.read("orders/" + all_rows[-1], user)
                self.assertEqual(all_rows, expected)

    async def test_y29_logout_expiry_and_relogin(self):
        path = await self.create("sales_a")
        await self.turn(path, "查上海逾期订单", 0)
        second_session = self.login("sales_a")
        self.assertEqual((await self.http.post("auth/logout", headers=second_session)).status_code, 204)
        for auth in (second_session, self.auth["sales_a"]):
            self.assertEqual((await self.http.get(path, headers=auth)).status_code, 401)
        self.auth["sales_a"] = self.login("sales_a")
        self.lab.now += timedelta(minutes=30)
        self.assertEqual((await self.http.get(path, headers=self.auth["sales_a"])).status_code, 401)
        self.auth["sales_a"] = self.login("sales_a")
        self.assertEqual((await self.read(path))["filters"]["destination_city"], "上海")
        self.lab.invalidate("sales_a", active=False)
        self.assertEqual((await self.http.get(path, headers=self.auth["sales_a"])).status_code, 401)
        self.lab.invalidate("sales_a", active=True)
        self.assertEqual((await self.http.get(path, headers=self.auth["sales_a"])).status_code, 401)
        self.auth["sales_a"] = self.login("sales_a")
        self.assertEqual((await self.read(path))["filter_revision"], 1)

    async def test_y29_role_change(self):
        path = await self.create("manager")
        result = await self.turn(path, "全部订单", 0, "manager")
        self.assertEqual(result["total"], 6)
        self.lab.invalidate("manager", role="sales")
        self.assertEqual((await self.http.get(path, headers=self.auth["manager"])).status_code, 401)
        self.auth["manager"] = self.login("manager")
        self.assertEqual((await self.http.get(path, headers=self.auth["manager"])).status_code, 404)
        self.assertEqual((await self.read(user="manager"))["total"], 0)

    async def test_y29_transfer_while_waiting(self):
        path = await self.create("sales_a")
        await self.turn(path, "查上海逾期订单", 0)

        async def transfer(text, prior):
            self.lab.assignments["alice"] = "sales_b"
            return await propose(text, prior)

        self.lab.propose = transfer
        await self.turn(path, "超过一天", 1, error=404)
        for url in [path, "orders/FM001"]:
            self.assertEqual((await self.http.get(url, headers=self.auth["sales_a"])).status_code, 404)
        self.assertEqual((await self.read())["total"], 0)
        self.assertEqual((await self.read("orders/FM001", "sales_b"))["order_no"], "FM001")

    async def test_y33_stale_request_and_clear(self):
        path = await self.create("sales_a")
        await self.turn(path, "查上海逾期订单", 0)
        for revision in (1, 2):
            started, release = asyncio.Event(), asyncio.Event()

            async def hold(text, prior):
                started.set()
                await release.wait()
                return await propose(text, prior)

            self.lab.propose = hold
            late = asyncio.create_task(self.turn(path, "改看上海", revision, error=409))
            await asyncio.wait_for(started.wait(), timeout=3)
            self.lab.propose = propose
            if revision == 1:
                await self.patch(path, revision, destination_city="北京")
                expected = ["FM004"]
            else:
                await self.turn(path, "清除筛选", revision)
                expected = ["FM001", "FM002", "FM003", "FM004", "FM005"]
            release.set()
            await asyncio.wait_for(late, timeout=3)
            self.auth["sales_a"] = self.login("sales_a")
            view = await self.read(path)
            self.assertEqual(view["filter_revision"], revision + 1)
            self.assertEqual(numbers(view), expected)
        res = await self.http.post(path + "/turns", headers=self.auth["sales_a"],
                                   json=command(1, text="改看上海"))
        self.assertEqual(res.status_code, 409)

    async def test_y33_clarification_and_timeout(self):
        path = await self.create("sales_a")
        await self.turn(path, "超过一天", 0, error=422)
        await self.turn(path, "查上海逾期订单", 0)
        await self.turn(path, "上个月的订单", 1, error=422)

        async def interrupted(text, prior):
            raise TimeoutError

        self.lab.propose = interrupted
        await self.turn(path, "改看北京", 1, error=504)
        view = await self.read(path)
        self.assertEqual(view["filter_revision"], 1)
        self.assertEqual(numbers(view), ["FM001", "FM002", "FM003"])

    async def test_y33_disconnect_on_result(self):
        # 在 ASGI 输出边界让已提交的 result 发送失败，客户端只收到 progress。
        path = await self.create("sales_a")
        await self.turn(path, "查上海逾期订单", 0)
        body = json.dumps(command(1, text="改看北京")).encode()
        scope = {
            "type": "http", "asgi": {"version": "3.0", "spec_version": "2.4"},
            "method": "POST", "path": "/api/v1/" + path + "/turns", "query_string": b"",
            "headers": [(b"content-type", b"application/json"),
                        (b"authorization", self.auth["sales_a"]["Authorization"].encode())],
        }
        received = []

        async def receive():
            return {"type": "http.request", "body": body, "more_body": False}

        async def send(message):
            if message["type"] == "http.response.body":
                if b"event: result" in message["body"]:
                    raise ConnectionResetError("模拟断流")
                received.append(message["body"])

        disconnected = False
        try:
            await self.app(scope, receive, send)
        except* ClientDisconnect:
            disconnected = True
        self.assertTrue(disconnected)
        self.assertEqual(len(received), 1)
        self.assertIn(b"event: progress", received[0])
        self.auth["sales_a"] = self.login("sales_a")
        recovered = await self.read(path)
        self.assertEqual(recovered["filter_revision"], 2)
        self.assertEqual(numbers(recovered), ["FM004"])
        self.assertEqual(numbers(await self.turn(path, "超过一天", 2)), ["FM004"])


if __name__ == "__main__":
    unittest.main()
