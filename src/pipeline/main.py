from __future__ import annotations

import argparse

from .config import load_config
from .extract import fetch_weather
from .load import write_csv
from .transform import aggregate_weather


def main() -> None:
    parser = argparse.ArgumentParser(description="Run Open-Meteo real weather data pipeline.")
    parser.add_argument("--past-days", type=int, default=31, help="Number of past days to fetch from Open-Meteo.")
    parser.add_argument("--cities", nargs="+", default=None, help="City keys: ho_chi_minh ha_noi da_nang.")
    parser.add_argument("--chunk-size", type=int, default=1_000, help="Rows processed per transform chunk.")
    args = parser.parse_args()

    config = load_config()
    raw_path = config.raw_dir / "weather_hourly.csv"
    daily_path = config.processed_dir / "daily_weather_metrics.csv"
    city_path = config.processed_dir / "city_weather_summary.csv"

    print(f"[extract] fetching Open-Meteo weather past_days={args.past_days}")
    fetch_weather(raw_path, past_days=args.past_days, cities=args.cities)

    print(f"[transform] aggregating with chunk_size={args.chunk_size:,}")
    daily_rows, city_rows = aggregate_weather(raw_path, chunk_size=args.chunk_size)

    print(f"[load] writing {daily_path}")
    write_csv(daily_path, daily_rows)
    print(f"[load] writing {city_path}")
    write_csv(city_path, city_rows)

    print("[done] pipeline finished")


if __name__ == "__main__":
    main()
