from __future__ import annotations

import argparse

from .config import load_config
from .extract import fetch_weather


def main() -> None:
    parser = argparse.ArgumentParser(description="Step 1: fetch real Open-Meteo hourly weather data.")
    parser.add_argument("--past-days", type=int, default=31, help="Number of past days to fetch from Open-Meteo.")
    parser.add_argument("--cities", nargs="+", default=None, help="City keys: ho_chi_minh ha_noi da_nang.")
    args = parser.parse_args()

    config = load_config()
    raw_path = config.raw_dir / "weather_hourly.csv"

    print(f"[extract] source=Open-Meteo Forecast API past_days={args.past_days}")
    print(f"[extract] output={raw_path}")
    fetch_weather(raw_path, past_days=args.past_days, cities=args.cities)
    print("[extract] done")


if __name__ == "__main__":
    main()
