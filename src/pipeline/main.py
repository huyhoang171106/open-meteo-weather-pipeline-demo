from __future__ import annotations

import argparse

from .config import load_config
from .extract import generate_events
from .load import sync_google_sheet, write_csv
from .transform import aggregate_events


def main() -> None:
    parser = argparse.ArgumentParser(description="Run demo big data pipeline and optionally sync Google Sheets.")
    parser.add_argument("--rows", type=int, default=50_000, help="Number of raw events to generate.")
    parser.add_argument("--chunk-size", type=int, default=10_000, help="Rows processed per transform chunk.")
    parser.add_argument("--sync-sheets", action="store_true", help="Sync aggregate tables to Google Sheets.")
    args = parser.parse_args()

    config = load_config()
    raw_path = config.raw_dir / "events.csv"
    daily_path = config.processed_dir / "daily_metrics.csv"
    channel_path = config.processed_dir / "channel_metrics.csv"

    print(f"[extract] generating {args.rows:,} rows -> {raw_path}")
    generate_events(raw_path, rows=args.rows)

    print(f"[transform] aggregating with chunk_size={args.chunk_size:,}")
    daily_rows, channel_rows = aggregate_events(raw_path, chunk_size=args.chunk_size)

    print(f"[load] writing {daily_path}")
    write_csv(daily_path, daily_rows)
    print(f"[load] writing {channel_path}")
    write_csv(channel_path, channel_rows)

    if args.sync_sheets:
        if not config.spreadsheet_id:
            raise RuntimeError("Missing SPREADSHEET_ID. Copy .env.example to .env and fill it first.")
        print(f"[load] syncing Google Sheets -> {config.spreadsheet_id}")
        sync_google_sheet(
            spreadsheet_id=config.spreadsheet_id,
            credentials_path=config.credentials_path,
            worksheets={
                "daily_metrics": daily_rows,
                "channel_metrics": channel_rows,
            },
        )

    print("[done] pipeline finished")


if __name__ == "__main__":
    main()
