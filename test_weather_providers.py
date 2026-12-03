import unittest
from datetime import datetime, timezone
from unittest.mock import Mock, patch

from weather_providers import (
    WeatherProviderError,
    _fetch_open_meteo_forecast,
    fetch_weather_forecast,
)


class WeatherForecastProviderTests(unittest.TestCase):
    def setUp(self):
        self.now = datetime(2026, 6, 1, 10, 30, tzinfo=timezone.utc)
        self.payload = {
            "timezone": "GMT",
            "hourly": {
                "time": [
                    "2026-06-01T10:00",
                    "2026-06-01T11:00",
                    "2026-06-01T12:00",
                ],
                "temperature_2m": [20, 21, 22],
                "relative_humidity_2m": [60, 55, 50],
                "wind_speed_10m": [10, 12, 14],
                "wind_direction_10m": [180, 190, 200],
                "precipitation": [0, 0.1, 0.2],
                "precipitation_probability": [0, 20, 40],
            },
        }

    @patch("weather_providers.requests.get")
    def test_normalizes_future_hours_and_source_metadata(self, get):
        response = Mock()
        response.json.return_value = self.payload
        get.return_value = response

        forecast = _fetch_open_meteo_forecast(45, -73, 2, self.now)

        self.assertEqual(forecast["source"], "Open-Meteo")
        self.assertIsNone(forecast["forecast_issued_at"])
        self.assertEqual(len(forecast["hours"]), 2)
        self.assertEqual(forecast["hours"][0]["temperature"], 21)
        self.assertEqual(forecast["hours"][0]["valid_time"], "2026-06-01T11:00:00+00:00")
        get.assert_called_once()

    @patch("weather_providers.requests.get")
    def test_rejects_incomplete_provider_data(self, get):
        response = Mock()
        response.json.return_value = {"hourly": {"time": ["2026-06-01T11:00"]}}
        get.return_value = response

        with self.assertRaises(WeatherProviderError):
            _fetch_open_meteo_forecast(45, -73, 1, self.now)

    @patch.dict("os.environ", {"WEATHER_PROVIDER": "unknown", "MOCK_WEATHER": ""})
    def test_reports_unsupported_provider(self):
        with self.assertRaisesRegex(WeatherProviderError, "Unsupported WEATHER_PROVIDER"):
            fetch_weather_forecast(45, -73)


if __name__ == "__main__":
    unittest.main()
