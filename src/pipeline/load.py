from __future__ import annotations

import csv
from pathlib import Path
from typing import Sequence


def write_csv(output_path: Path, rows: Sequence[dict[str, object]]) -> Path:
    output_path.parent.mkdir(parents=True, exist_ok=True)
    if not rows:
        raise ValueError(f"No rows to write: {output_path}")

    with output_path.open("w", newline="", encoding="utf-8") as file:
        writer = csv.DictWriter(file, fieldnames=list(rows[0].keys()))
        writer.writeheader()
        writer.writerows(rows)

    return output_path


def sync_google_sheet(spreadsheet_id: str, credentials_path: Path, worksheets: dict[str, Sequence[dict[str, object]]]) -> None:
    if not credentials_path.exists():
        raise FileNotFoundError(f"Google credentials not found: {credentials_path}")

    try:
        import gspread
        from google.oauth2.service_account import Credentials
    except ImportError as exc:  # pragma: no cover - runtime dependency
        raise RuntimeError("Install requirements first: pip install -r requirements.txt") from exc

    scopes = ["https://www.googleapis.com/auth/spreadsheets"]
    credentials = Credentials.from_service_account_file(credentials_path, scopes=scopes)
    client = gspread.authorize(credentials)
    spreadsheet = client.open_by_key(spreadsheet_id)

    for title, rows in worksheets.items():
        values = _rows_to_values(rows)
        worksheet = _get_or_create_worksheet(spreadsheet, title, rows=max(len(values), 2), cols=max(len(values[0]), 1))
        worksheet.clear()
        worksheet.update(values, value_input_option="USER_ENTERED")


def _rows_to_values(rows: Sequence[dict[str, object]]) -> list[list[object]]:
    if not rows:
        return [[]]

    headers = list(rows[0].keys())
    return [headers, *[[row.get(header, "") for header in headers] for row in rows]]


def _get_or_create_worksheet(spreadsheet, title: str, rows: int, cols: int):
    try:
        return spreadsheet.worksheet(title)
    except Exception:
        return spreadsheet.add_worksheet(title=title, rows=rows, cols=cols)
