"""由进程内测试调用，不监听端口。"""
from typing import Annotated
from uuid import UUID

from fastapi import Depends, FastAPI, HTTPException, Query
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from fastapi.sse import EventSourceResponse, ServerSentEvent
from pydantic import BaseModel, ConfigDict, Field

from lab import Lab
from query import Filters, ListQuery, Page, search_orders


class Command(BaseModel):
    model_config = ConfigDict(extra="forbid")
    request_id: UUID
    expected_filter_revision: int = Field(ge=0)
    page_size: int = Field(default=20, ge=1, le=100)


class Turn(Command):
    text: str = Field(min_length=1, max_length=200)


class Apply(Command):
    changes: Filters


async def token(credentials: Annotated[HTTPAuthorizationCredentials, Depends(HTTPBearer())]) -> str:
    return credentials.credentials


Bearer = Annotated[str, Depends(token)]


def create_app(lab: Lab) -> FastAPI:
    app = FastAPI(docs_url=None, redoc_url=None)
    prefix = "/api/v1"

    @app.post(prefix + "/auth/logout", status_code=204)
    async def logout(auth: Bearer):
        lab.invalidate(lab.principal(auth))

    @app.get(prefix + "/orders")
    async def orders(auth: Bearer, params: Annotated[ListQuery, Query()]):
        return search_orders(lab.orders, lab.scope(lab.principal(auth)), params, params, lab.now)

    @app.get(prefix + "/orders/{number}")
    async def detail(number: str, auth: Bearer):
        user = lab.principal(auth)
        scope = lab.scope(user)
        for order in lab.orders:
            if order.customer in scope and order.order_no == number:
                row = {**order.row(lab.now), "tracking": order.tracking}
                if lab.accounts[user].role != "customer":
                    row["internal_note"] = order.internal_note
                return row
        raise HTTPException(404, "订单不可用")

    @app.post(prefix + "/conversations", status_code=201)
    async def start(auth: Bearer):
        return {"conversation_id": lab.create(auth), "filter_revision": 0}

    @app.get(prefix + "/conversations/{key}")
    async def reopen(key: str, auth: Bearer, page: Annotated[Page, Query()]):
        return lab.view(auth, key, page)

    @app.patch(prefix + "/conversations/{key}/filters")
    async def change(key: str, auth: Bearer, cmd: Apply):
        chat = lab.load(auth, key, cmd.expected_filter_revision)
        delta = cmd.changes.model_dump(exclude_unset=True)
        if not delta:
            raise HTTPException(422, "请指定更改的筛选条件")
        updated = chat.filters.model_copy(update=delta)
        data = lab.apply(auth, key, cmd.expected_filter_revision, updated, cmd.page_size)
        return {"request_id": cmd.request_id, **data}

    async def start_turn(key: str, auth: Bearer, cmd: Turn):
        # 响应流还未打开时，可以直接返回 401、403、404 或 409。
        return cmd, lab.load(auth, key, cmd.expected_filter_revision).filters

    @app.post(prefix + "/conversations/{key}/turns", response_class=EventSourceResponse)
    async def turn(key: str, auth: Bearer, initial=Depends(start_turn)):
        cmd, prior = initial

        def event(kind: str, **payload):
            data = {"request_id": str(cmd.request_id), "conversation_id": key, **payload}
            return ServerSentEvent(event=kind, data=data)

        yield event("progress", message="正在核对筛选条件")
        try:
            candidate = await lab.propose(cmd.text, prior)
            result = lab.apply(auth, key, cmd.expected_filter_revision, candidate, cmd.page_size)
            yield event("result", **result)
            lab.load(auth, key, result["filter_revision"])
            yield event("summary", message=f"找到 {result['total']} 笔订单")
            yield event("done")
        except TimeoutError:
            yield event("error", code=504, message="本轮未完成，请重新读取会话")
        except HTTPException as exc:
            yield event("error", code=exc.status_code, message=exc.detail)

    return app
