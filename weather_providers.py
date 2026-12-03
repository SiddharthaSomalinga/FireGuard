"""Provider adapters for normalized hourly weather forecasts."""
import os
from datetime import datetime, timedelta, timezone
from typing import Callable, Dict, List

import requests


class WeatherProviderError(Exception):
    """Raised when a weather provider cannot return a usable forecast."""


def _parse_provider_time(value: str) -> datetime:
    parsed = datetime.fromisoformat(value.replace("Z", "+00:00"))
    if parsed.tzinfo is None:
        parsed = parsed.replace(tzinfo=timezone.utc)
    return parsed.astimezone(timezone.utc)


def _fetch_open_meteo_forecast(
    latitude: float,
    longitude: float,
    hours: int,
    now: datetime,
) -> Dict:
    try:
        response = requests.get(
            "https://api.open-meteo.com/v1/forecast",
            params={
                "latitude": latitude,
                "longitude": longitude,
                "hourly": [
                    "temperature_2m",
                    "relative_humidity_2m",
                    "wind_speed_10m",
                    "wind_direction_10m",
                    "precipitation",
                    "precipitation_probability",
                ],
                "forecast_days": 3,
                "timezone": "UTC",
            },
            timeout=15,
        )
        response.raise_for_status()
        payload = response.json()
    except (requests.RequestException, ValueError) as exc:
        raise WeatherProviderError("Open-Meteo forecast request failed.") from exc

    if not isinstance(payload, dict):
        raise WeatherProviderError("Open-Meteo returned an invalid forecast response.")
    hourly = payload.get("hourly")
    if not isinstance(hourly, dict):
        raise WeatherProviderError("Open-Meteo returned no hourly forecast.")

    times = hourly.get("time")
    variable_names = {
        "temperature": "temperature_2m",
        "humidity": "relative_humidity_2m",
        "wind_speed": "wind_speed_10m",
        "wind_direction": "wind_direction_10m",
        "precipitation": "precipitation",
        "precipitation_probability": "precipitation_probability",
    }
    if not isinstance(times, list) or any(
        not isinstance(hourly.get(name), list)
        or len(hourly[name]) != len(times)
        for name in variable_names.values()
    ):
        raise WeatherProviderError("Open-Meteo returned incomplete hourly data.")

    forecast_hours: List[Dict] = []
    for index, timestamp in enumerate(times):
        try:
            valid_time = _parse_provider_time(timestamp)
        except (TypeError, ValueError) as exc:
            raise WeatherProviderError("Open-Meteo returned an invalid forecast time.") from exc
        if valid_time < now:
            continue
        forecast_hours.append({
            "valid_time": valid_time.isoformat(),
            **{
                normalized_name: hourly[provider_name][index]
                for normalized_name, provider_name in variable_names.items()
            },
        })
        if len(forecast_hours) == hours:
            break

    if not forecast_hours:
        raise WeatherProviderError("Open-Meteo returned no future hourly data.")

    return {
        "status": "available",
        "source": "Open-Meteo",
        "forecast_issued_at": None,
        "retrieved_at": datetime.now(timezone.utc).isoformat(),
        "timezone": payload.get("timezone", "UTC"),
        "hours": forecast_hours,
    }


def _fetch_mock_forecast(
    latitude: float,
    longitude: float,
    hours: int,
    now: datetime,
) -> Dict:
    start = now.replace(minute=0, second=0, microsecond=0)
    forecast_hours = []
    for index in range(hours):
        valid_time = start + timedelta(hours=index + 1)
        daily_cycle = ((valid_time.hour - 15) / 12) ** 2
        forecast_hours.append({
            "valid_time": valid_time.isoformat(),
            "temperature": round(24 + daily_cycle * 5, 1),
            "humidity": round(48 + daily_cycle * 10, 1),
            "wind_speed": 14.0,
            "wind_direction": 225.0,
            "precipitation": 0.0,
            "precipitation_probability": 0,
        })
    return {
        "status": "available",
        "source": "Mock forecast (MOCK_WEATHER=1)",
        "forecast_issued_at": None,
        "retrieved_at": now.isoformat(),
        "timezone": "UTC",
        "hours": forecast_hours,
    }


_PROVIDERS: Dict[str, Callable] = {
    "open_meteo": _fetch_open_meteo_forecast,
}


def fetch_weather_forecast(
    latitude: float,
    longitude: float,
    hours: int = 48,
) -> Dict:
    """Fetch a normalized hourly forecast using the configured provider."""
    now = datetime.now(timezone.utc)
    if os.environ.get("MOCK_WEATHER") == "1":
        return _fetch_mock_forecast(latitude, longitude, hours, now)

    provider_name = os.environ.get("WEATHER_PROVIDER", "open_meteo").lower()
    provider = _PROVIDERS.get(provider_name)
    if provider is None:
        raise WeatherProviderError(
            f"Unsupported WEATHER_PROVIDER '{provider_name}'."
        )
    return provider(latitude, longitude, hours, now)
