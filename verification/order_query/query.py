"""模拟数据上的只读查单规则。列表和会话共用同一个入口。"""
from dataclasses import dataclass
from datetime import datetime, timedelta
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


class Filters(BaseModel):
    model_config = ConfigDict(extra="forbid", frozen=True, str_strip_whitespace=True)
    destination_city: str | None = Field(default=None, min_length=1, max_length=30)
    current_overdue: bool = False
    overdue_hours_gt: int | None = Field(default=None, ge=0)
    order_no: str | None = Field(default=None, pattern=r"^FM[0-9]{3,12}$")


class Page(BaseModel):
    model_config = ConfigDict(extra="forbid")
    page: int = Field(default=1, ge=1)
    page_size: int = Field(default=20, ge=1, le=100)


class ListQuery(Filters, Page):
    pass


@dataclass(frozen=True)
class Order:
    order_no: str
    customer: str
    destination_city: str
    status: Literal["执行中", "待结单"]
    due_at: datetime | None
    tracking: str
    internal_note: str

    def overdue(self, now: datetime) -> timedelta | None:
        if self.status != "执行中" or self.due_at is None or self.due_at >= now:
            return None
        return now - self.due_at

    def row(self, now: datetime) -> dict:
        delta = self.overdue(now)
        return {
            "order_no": self.order_no,
            "destination_city": self.destination_city,
            "status": self.status,
            "overdue_hours": None if delta is None else delta.total_seconds() / 3600,
        }


def search_orders(orders: list[Order], scope: frozenset[str], filters: Filters,
                  page: Page, now: datetime) -> dict:
    """先授权，再按原始时间筛选，最后在同一集合上计数和分页。"""
    matches = []
    for order in orders:
        if order.customer not in scope:
            continue
        if filters.order_no and order.order_no != filters.order_no:
            continue
        if filters.destination_city and order.destination_city != filters.destination_city:
            continue
        delta = order.overdue(now)
        if filters.current_overdue and delta is None:
            continue
        if filters.overdue_hours_gt is not None:
            if delta is None or delta.total_seconds() <= filters.overdue_hours_gt * 3600:
                continue
        matches.append(order)

    matches.sort(key=lambda order: order.order_no)
    start = (page.page - 1) * page.page_size
    return {
        "view": "order_table",
        "as_of": now.isoformat(),
        "filters": filters.model_dump(exclude_none=True, exclude={"page", "page_size"}),
        **page.model_dump(include={"page", "page_size"}),
        "total": len(matches),
        "rows": [order.row(now) for order in matches[start:start + page.page_size]],
    }
