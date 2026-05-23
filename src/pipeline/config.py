from dataclasses import dataclass
from pathlib import Path
import os

try:
    from dotenv import load_dotenv
except ImportError:  # pragma: no cover - dependency is installed from requirements
    load_dotenv = None


ROOT_DIR = Path(__file__).resolve().parents[2]


@dataclass(frozen=True)
class PipelineConfig:
    raw_dir: Path = ROOT_DIR / "data" / "raw"
    processed_dir: Path = ROOT_DIR / "data" / "processed"
    credentials_path: Path = ROOT_DIR / "credentials" / "service-account.json"
    spreadsheet_id: str | None = None


def load_config() -> PipelineConfig:
    if load_dotenv:
        load_dotenv(ROOT_DIR / ".env")

    credentials = os.getenv("GOOGLE_APPLICATION_CREDENTIALS")
    credentials_path = Path(credentials) if credentials else ROOT_DIR / "credentials" / "service-account.json"
    if not credentials_path.is_absolute():
        credentials_path = ROOT_DIR / credentials_path

    return PipelineConfig(
        credentials_path=credentials_path,
        spreadsheet_id=os.getenv("SPREADSHEET_ID"),
    )
