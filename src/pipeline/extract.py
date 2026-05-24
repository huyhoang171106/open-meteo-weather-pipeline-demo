from __future__ import annotations

import csv
import json
from pathlib import Path
from urllib.parse import urlencode
from urllib.request import urlopen


OPEN_METEO_FORECAST_URL = "https://api.open-meteo.com/v1/forecast"

DEFAULT_CITIES = {
    "ho_chi_minh": {"latitude": 10.8231, "longitude": 106.6297, "timezone": "Asia/Bangkok"},
    "ha_noi": {"latitude": 21.0278, "longitude": 105.8342, "timezone": "Asia/Bangkok"},
    "da_nang": {"latitude": 16.0544, "longitude": 108.2022, "timezone": "Asia/Bangkok"},
}

HOURLY_FIELDS = [
    "temperature_2m",
    "relative_humidity_2m",
    "precipitation",
    "wind_speed_10m",
]


def fetch_weather(output_path: Path, past_days: int, cities: list[str] | None = None) -> Path:
    output_path.parent.mkdir(parents=True, exist_ok=True)
    selected_cities = cities or list(DEFAULT_CITIES.keys())

    with output_path.open("w", newline="", encoding="utf-8") as file:
        writer = csv.DictWriter(
            file,
            fieldnames=[
                "city",
                "timestamp",
                "temperature_2m",
                "relative_humidity_2m",
                "precipitation",
                "wind_speed_10m",
            ],
        )
        writer.writeheader()

        for city in selected_cities:
            if city not in DEFAULT_CITIES:
                available = ", ".join(DEFAULT_CITIES)
                raise ValueError(f"Unknown city '{city}'. Available cities: {available}")

            payload = _request_city_weather(city, past_days)
            hourly = payload["hourly"]
            times = hourly["time"]

            for index, timestamp in enumerate(times):
                writer.writerow(
                    {
                        "city": city,
                        "timestamp": timestamp,
                        "temperature_2m": hourly["temperature_2m"][index],
                        "relative_humidity_2m": hourly["relative_humidity_2m"][index],
                        "precipitation": hourly["precipitation"][index],
                        "wind_speed_10m": hourly["wind_speed_10m"][index],
                    }
                )

    return output_path


def _request_city_weather(city: str, past_days: int) -> dict:
    city_config = DEFAULT_CITIES[city]
    query = urlencode(
        {
            "latitude": city_config["latitude"],
            "longitude": city_config["longitude"],
            "hourly": ",".join(HOURLY_FIELDS),
            "past_days": past_days,
            "forecast_days": 0,
            "timezone": city_config["timezone"],
        }
    )

    with urlopen(f"{OPEN_METEO_FORECAST_URL}?{query}", timeout=60) as response:
        return json.loads(response.read().decode("utf-8"))
