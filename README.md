# FireGuard

FireGuard is a Flask web app for exploring wildfire activity and estimating local fire risk from environmental conditions.

**Live demo:** [fireguard-xo33.onrender.com](https://fireguard-xo33.onrender.com/)

## What it does

- Analyzes a location using current weather, recent rainfall, terrain, and OpenStreetMap data.
- Shows an hourly 24/48-hour weather forecast with provider attribution, valid time, and freshness.
- Calculates a Fire Danger Index (FDI) and uses Prolog rules to classify risk and produce recommendations.
- Maps reported wildfire incidents and satellite detections from ArcGIS and NASA FIRMS, with cluster and heat views.
- Provides a JSON API for location analysis, fire data, and Prolog classification.

The FDI is an adapted, McArthur-inspired index, not the official McArthur FFDI. See [README_FDI.md](README_FDI.md) for details. Risk estimates are informational and are not official forecasts or evacuation guidance.

## Run locally

Requirements: Python 3.9+ and [SWI-Prolog](https://www.swi-prolog.org/). On macOS, install Prolog with `brew install swi-prolog`.

```bash
git clone https://github.com/SiddharthaSomalinga/FireGuard.git
cd FireGuard
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
python app.py
```

Open [http://localhost:5000](http://localhost:5000). To use mock weather and rainfall data during development, run `MOCK_WEATHER=1 python app.py`.

Hourly forecasts use the Open-Meteo adapter by default. Set `WEATHER_PROVIDER=open_meteo` to select it explicitly. New weather sources should implement the normalized provider interface in `weather_providers.py`; providers that do not supply a model issue time are shown as such rather than assigned a guessed timestamp.

## API

The local server listens on port 5000 by default. Data endpoints return a `success` flag with `data` or an `error`; health endpoints return service status.

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/api/health` | Health check |
| `POST` | `/api/analyze` | Analyze coordinates (`latitude`, `longitude`, optional `area_name`) |
| `POST` | `/api/prolog/classify` | Classify supplied environmental categories |
| `GET` | `/api/arcgis/fires` | Recent ArcGIS wildfire data |
| `GET` | `/api/firms/recent` | Recent NASA FIRMS detections |
| `GET` | `/api/fires/combined` | Combined fire data |
| `GET` | `/api/risk-layer/geojson` | Regional risk-layer GeoJSON |

Example:

```bash
curl -X POST http://localhost:5000/api/analyze \
  -H "Content-Type: application/json" \
  -d '{"latitude": 34.0522, "longitude": -118.2437, "area_name": "Los Angeles"}'
```

## Project layout

- `app.py` — Flask pages and API routes
- `fdi.py` — Environmental data collection, FDI, and analysis orchestration
- `prolog.pl` — Risk classification and fire-behavior rules
- `firms.py`, `arcgis_fires.py`, `risk_layer.py` — Fire data and geospatial risk helpers
- `templates/`, `static/` — Web interface
- `Dockerfile` — Python 3.13, SWI-Prolog, and Gunicorn deployment image
