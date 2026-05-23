from __future__ import annotations

import csv
import random
from datetime import datetime, timedelta
from pathlib import Path


CHANNELS = ["organic", "paid_search", "social", "email", "referral"]
PRODUCTS = ["starter", "pro", "enterprise", "student"]
REGIONS = ["hcm", "ha_noi", "da_nang", "can_tho", "remote"]


def generate_events(output_path: Path, rows: int, seed: int = 42) -> Path:
    output_path.parent.mkdir(parents=True, exist_ok=True)
    random.seed(seed)

    start = datetime(2026, 1, 1)
    fieldnames = [
        "event_id",
        "event_time",
        "user_id",
        "channel",
        "product",
        "region",
        "quantity",
        "unit_price",
    ]

    with output_path.open("w", newline="", encoding="utf-8") as file:
        writer = csv.DictWriter(file, fieldnames=fieldnames)
        writer.writeheader()

        for event_id in range(1, rows + 1):
            product = random.choice(PRODUCTS)
            quantity = random.randint(1, 5)
            writer.writerow(
                {
                    "event_id": event_id,
                    "event_time": (start + timedelta(minutes=random.randint(0, 60 * 24 * 89))).isoformat(),
                    "user_id": f"U{random.randint(1, max(100, rows // 20)):06d}",
                    "channel": random.choice(CHANNELS),
                    "product": product,
                    "region": random.choice(REGIONS),
                    "quantity": quantity,
                    "unit_price": _price_for(product),
                }
            )

    return output_path


def _price_for(product: str) -> int:
    return {
        "starter": 19000,
        "student": 29000,
        "pro": 99000,
        "enterprise": 299000,
    }[product]
