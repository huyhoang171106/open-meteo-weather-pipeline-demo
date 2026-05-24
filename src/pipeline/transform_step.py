from __future__ import annotations

import argparse

from .config import load_config
from .load import write_csv
from .transform import aggregate_weather


def main() -> None:
    parser = argparse.ArgumentParser(description="Step 2: aggregate raw hourly weather CSV into analytics tables.")
    parser.add_argument("--chunk-size", type=int, default=1_000, help="Rows processed per transform chunk.")
    args = parser.parse_args()

    config = load_config()
    raw_path = config.raw_dir / "weather_hourly.csv"
    daily_path = config.processed_dir / "daily_weather_metrics.csv"
    city_path = config.processed_dir / "city_weather_summary.csv"

    print(f"[transform] input={raw_path}")
    print(f"[transform] chunk_size={args.chunk_size:,}")
    daily_rows, city_rows = aggregate_weather(raw_path, chunk_size=args.chunk_size)

    print(f"[load] output={daily_path}")
    write_csv(daily_path, daily_rows)
    print(f"[load] output={city_path}")
    write_csv(city_path, city_rows)
    print("[transform] done")


if __name__ == "__main__":
    main()
