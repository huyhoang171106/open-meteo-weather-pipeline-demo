from __future__ import annotations

import csv
from collections import defaultdict
from dataclasses import dataclass, field
from pathlib import Path
from typing import Iterable


@dataclass
class MetricBucket:
    orders: int = 0
    revenue: int = 0
    users: set[str] = field(default_factory=set)

    def add(self, user_id: str, quantity: int, unit_price: int) -> None:
        self.orders += 1
        self.revenue += quantity * unit_price
        self.users.add(user_id)


def aggregate_events(input_path: Path, chunk_size: int) -> tuple[list[dict[str, object]], list[dict[str, object]]]:
    daily: dict[str, MetricBucket] = defaultdict(MetricBucket)
    channels: dict[str, MetricBucket] = defaultdict(MetricBucket)

    for chunk in read_chunks(input_path, chunk_size):
        for row in chunk:
            event_date = row["event_time"][:10]
            channel = row["channel"]
            user_id = row["user_id"]
            quantity = int(row["quantity"])
            unit_price = int(row["unit_price"])

            daily[event_date].add(user_id, quantity, unit_price)
            channels[channel].add(user_id, quantity, unit_price)

    daily_rows = [
        {
            "date": date,
            "orders": bucket.orders,
            "active_users": len(bucket.users),
            "revenue": bucket.revenue,
            "avg_order_value": round(bucket.revenue / bucket.orders, 2),
        }
        for date, bucket in sorted(daily.items())
    ]

    channel_rows = [
        {
            "channel": channel,
            "orders": bucket.orders,
            "active_users": len(bucket.users),
            "revenue": bucket.revenue,
            "avg_order_value": round(bucket.revenue / bucket.orders, 2),
        }
        for channel, bucket in sorted(channels.items())
    ]

    return daily_rows, channel_rows


def read_chunks(input_path: Path, chunk_size: int) -> Iterable[list[dict[str, str]]]:
    with input_path.open("r", newline="", encoding="utf-8") as file:
        reader = csv.DictReader(file)
        chunk: list[dict[str, str]] = []

        for row in reader:
            chunk.append(row)
            if len(chunk) >= chunk_size:
                yield chunk
                chunk = []

        if chunk:
            yield chunk
