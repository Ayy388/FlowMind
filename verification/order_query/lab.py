"""首轮验证专用。账号、订单、时钟与模型提案均由本地测试控制。"""
from dataclasses import dataclass, replace
from datetime import datetime, timedelta
from secrets import token_urlsafe
from typing import Literal
from uuid import uuid4

from fastapi import HTTPException

from query import Filters, Order, Page, search_orders


@dataclass(frozen=True)
class Account:
    role: Literal["customer", "sales", "manager", "admin"]
    version: int = 1
    active: bool = True


@dataclass
class Conversation:
    owner: str
    scope: frozenset[str]
    revision: int = 0
    filters: Filters = Filters()


async def propose(text: str, prior: Filters) -> Filters:
    """只对已约定的验收句式给出提案，未识别的句子不执行。"""
    if text in {"清除筛选", "全部订单"}:
        return Filters()
    if text in {"查发往上海、逾期未签收的订单", "查发往上海的逾期订单", "查上海逾期订单"}:
        return Filters(destination_city="上海", current_overdue=True)
    if text in {"改看北京", "改看上海"}:
        return prior.model_copy(update={"destination_city": text[2:]})
    if text in {"只看超过一天的", "超过一天", "逾期超过一天"}:
        if not prior.current_overdue and "逾期" not in text:
            raise HTTPException(422, "请明确指在途还是逾期时长")
        return prior.model_copy(update={"current_overdue": True, "overdue_hours_gt": 24})
    if text == "只看逾期的":
        return prior.model_copy(update={"current_overdue": True, "overdue_hours_gt": None})
    if text == "取消这单":
        raise HTTPException(422, "请先选择一笔订单，查单工具不会执行取消")
    raise HTTPException(422, "请确认查询条件，本轮未更新")


class Lab:
    """单事件循环内的临时测试夹具。模型等待不持有会话的写入权。"""

    def __init__(self):
        self.now = datetime.fromisoformat("2026-12-20T12:00:00+08:00")
        self.accounts = {
            "alice": Account("customer"), "bob": Account("customer"),
            "sales_a": Account("sales"), "sales_b": Account("sales"),
            "manager": Account("manager"), "admin": Account("admin"),
        }
        self.assignments = {"alice": "sales_a", "bob": "sales_b"}
        self.orders = [
            Order(number, customer, city, status, self.now - timedelta(hours=hours), tracking, "内部记录")
            for number, customer, city, status, hours, tracking in [
                ("FM001", "alice", "上海", "执行中", 26, "昆山中转场"),
                ("FM002", "alice", "上海", "执行中", 24, "浦东配送中心"),
                ("FM003", "alice", "上海", "执行中", 3, "嘉兴分拨站"),
                ("FM004", "alice", "北京", "执行中", 30, "廊坊中转场"),
                ("FM005", "alice", "上海", "待结单", 28, "上海收货点已签收"),
                # 反例与 FM001 同城且逾期更久，只应出现在另一客户及其负责人的范围内。
                ("FM901", "bob", "上海", "执行中", 48, "乙方中转场"),
            ]
        ]
        self.sessions: dict[str, tuple[str, int, datetime]] = {}
        self.conversations: dict[str, Conversation] = {}
        self.propose = propose

    def invalidate(self, user: str, **changes) -> None:
        """在测试环境模拟退出、停用、恢复或调岗后的会话失效。"""
        account = self.accounts[user]
        self.accounts[user] = replace(account, version=account.version + 1, **changes)

    def login(self, user: str) -> str:
        """仅供测试代码签发模拟会话，没有允许请求自选身份的接口。"""
        account = self.accounts[user]
        if not account.active:
            raise HTTPException(401, "账号已停用")
        token = token_urlsafe(32)
        self.sessions[token] = (user, account.version, self.now + timedelta(minutes=30))
        return token

    def principal(self, token: str) -> str:
        if token not in self.sessions:
            raise HTTPException(401, "请登录")
        user, version, expires = self.sessions[token]
        account = self.accounts[user]
        if not account.active or version != account.version or self.now >= expires:
            raise HTTPException(401, "请重新登录")
        return user

    def scope(self, user: str) -> frozenset[str]:
        role = self.accounts[user].role
        if role == "customer":
            return frozenset([user])
        if role == "sales":
            return frozenset(c for c, staff in self.assignments.items() if staff == user)
        if role == "manager":
            return frozenset(self.assignments)
        raise HTTPException(403, "没有业务查询权限")

    def create(self, token: str) -> str:
        user = self.principal(token)
        key = uuid4().hex
        self.conversations[key] = Conversation(user, self.scope(user))
        return key

    def load(self, token: str, key: str, expected: int | None = None) -> Conversation:
        user = self.principal(token)
        scope = self.scope(user)
        chat = self.conversations.get(key)
        if not chat or chat.owner != user or not chat.scope.issubset(scope):
            raise HTTPException(404, "会话不可用")
        if expected is not None and chat.revision != expected:
            raise HTTPException(409, "筛选已更新，请重新读取会话")
        return chat

    def view(self, token: str, key: str, page: Page) -> dict:
        chat = self.load(token, key)
        scope = self.scope(chat.owner)
        data = search_orders(self.orders, scope, chat.filters, page, self.now)
        return {"conversation_id": key, "filter_revision": chat.revision, **data}

    def apply(self, token: str, key: str, expected: int, filters: Filters, size: int) -> dict:
        # 从重验授权和版本直到提交之间没有 await。多进程部署须改用数据库条件更新。
        chat = self.load(token, key, expected)
        scope = self.scope(chat.owner)
        result = search_orders(self.orders, scope, filters, Page(page_size=size), self.now)
        chat.scope = scope
        chat.filters = filters
        chat.revision += 1
        return {"conversation_id": key, "filter_revision": chat.revision, **result}
