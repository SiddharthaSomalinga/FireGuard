import unittest
from unittest.mock import patch

import fdi


class FireDangerIndexTimeoutTests(unittest.TestCase):
    def test_retry_adapter_does_not_honor_unbounded_retry_after(self):
        with (
            patch("fdi._CACHE_SESSION", None),
            patch("fdi._RETRY_SESSION", None),
            patch("fdi.requests_cache.CachedSession") as cached_session_class,
            patch("fdi.retry") as retry,
        ):
            fdi._get_session()

        retry.assert_called_once_with(
            cached_session_class.return_value,
            retries=1,
            backoff_factor=0.2,
            respect_retry_after_header=False,
        )

    def test_historical_rain_request_has_timeout_and_fallback(self):
        with (
            patch("fdi.MOCK_WEATHER", False),
            patch("fdi._get_session"),
            patch("fdi.openmeteo_requests.Client") as client_class,
        ):
            client_class.return_value.weather_api.side_effect = TimeoutError

            result = fdi.get_days_since_last_rain(34.05, -118.24)

        self.assertEqual(result, (None, None, 90))
        self.assertEqual(
            client_class.return_value.weather_api.call_args.kwargs["timeout"],
            8,
        )

    def test_current_weather_request_has_timeout_and_fallback(self):
        with (
            patch("fdi.MOCK_WEATHER", False),
            patch("fdi._get_session"),
            patch("fdi.openmeteo_requests.Client") as client_class,
        ):
            client_class.return_value.weather_api.side_effect = TimeoutError

            weather = fdi.get_current_weather(34.05, -118.24)

        self.assertEqual(weather["temperature"], 25)
        self.assertEqual(
            client_class.return_value.weather_api.call_args.kwargs["timeout"],
            8,
        )


if __name__ == "__main__":
    unittest.main()
