from __future__ import annotations

import csv
import os
from pathlib import Path
from typing import Sequence


def write_csv(output_path: Path, rows: Sequence[dict[str, object]]) -> Path:
    output_path.parent.mkdir(parents=True, exist_ok=True)
    if not rows:
        raise ValueError(f"No rows to write: {output_path}")

    temp_path = output_path.with_suffix(f"{output_path.suffix}.tmp")

    with temp_path.open("w", newline="", encoding="utf-8") as file:
        writer = csv.DictWriter(file, fieldnames=list(rows[0].keys()))
        writer.writeheader()
        writer.writerows(rows)

    try:
        os.replace(temp_path, output_path)
    except PermissionError as exc:
        temp_path.unlink(missing_ok=True)
        raise PermissionError(
            f"Cannot overwrite {output_path}. Close Excel/Google Drive preview or any app that is opening this file, then rerun the step."
        ) from exc

    return output_path
