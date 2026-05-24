from __future__ import annotations

import csv
from collections import defaultdict
from dataclasses import dataclass
from pathlib import Path
from typing import Iterable


@dataclass
class WeatherBucket:
    observations: int = 0
    temp_sum: float = 0
    temp_min: float | None = None
    temp_max: float | None = None
    humidity_sum: float = 0
    precipitation_sum: float = 0
    wind_max: float = 0

    def add(self, temperature: float, humidity: float, precipitation: float, wind_speed: float) -> None:
        self.observations += 1
        self.temp_sum += temperature
        self.temp_min = temperature if self.temp_min is None else min(self.temp_min, temperature)
        self.temp_max = temperature if self.temp_max is None else max(self.temp_max, temperature)
        self.humidity_sum += humidity
        self.precipitation_sum += precipitation
        self.wind_max = max(self.wind_max, wind_speed)

    def to_metrics(self) -> dict[str, object]:
        if self.observations == 0:
            raise ValueError("Cannot summarize an empty weather bucket")

        return {
            "observations": self.observations,
            "avg_temperature_c": round(self.temp_sum / self.observations, 2),
            "min_temperature_c": round(self.temp_min or 0, 2),
            "max_temperature_c": round(self.temp_max or 0, 2),
            "avg_humidity_pct": round(self.humidity_sum / self.observations, 2),
            "total_precipitation_mm": round(self.precipitation_sum, 2),
            "max_wind_speed_kmh": round(self.wind_max, 2),
        }


def aggregate_weather(input_path: Path, chunk_size: int) -> tuple[list[dict[str, object]], list[dict[str, object]]]:
    daily: dict[tuple[str, str], WeatherBucket] = defaultdict(WeatherBucket)
    cities: dict[str, WeatherBucket] = defaultdict(WeatherBucket)

    for chunk in read_chunks(input_path, chunk_size):
        for row in chunk:
            city = row["city"]
            date = row["timestamp"][:10]
            temperature = float(row["temperature_2m"])
            humidity = float(row["relative_humidity_2m"])
            precipitation = float(row["precipitation"])
            wind_speed = float(row["wind_speed_10m"])

            daily[(city, date)].add(temperature, humidity, precipitation, wind_speed)
            cities[city].add(temperature, humidity, precipitation, wind_speed)

    daily_rows = [
        {"city": city, "date": date, **bucket.to_metrics()}
        for (city, date), bucket in sorted(daily.items())
    ]
    city_rows = [
        {"city": city, **bucket.to_metrics()}
        for city, bucket in sorted(cities.items())
    ]

    return daily_rows, city_rows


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
