document.addEventListener('DOMContentLoaded', function() {
    let activeWeatherForecast = null;
    let forecastWindowHours = 24;

    // Per-card unit helpers (persist per card so toggles affect only that card)
    function getCardUnit(cardName) {
        return localStorage.getItem(`unit_${cardName}`) || 'metric';
    }

    function setCardUnit(cardName, system) {
        localStorage.setItem(`unit_${cardName}`, system);
        updateUnitButton(cardName);
        updateUnitsForCard(cardName);
    }

    function updateUnitButton(cardName) {
        const idMap = {
            weather: 'weatherUnitToggle',
            rain: 'rainUnitToggle',
            topo: 'topoUnitToggle'
        };
        const btn = document.getElementById(idMap[cardName]);
        if (!btn) return;
        const unit = getCardUnit(cardName);
        // Keep visible text constant to avoid layout shifts; show current units in tooltip/aria-label
        const labelMap = {
            weather: unit === 'metric' ? '°C · km/h · mm' : '°F · mph · in',
            rain: unit === 'metric' ? 'mm · in' : 'in · mm',
            topo: unit === 'metric' ? 'm · ft' : 'ft · m'
        };
        btn.textContent = 'Convert units';
        btn.title = labelMap[cardName];
        btn.setAttribute('aria-label', `Toggle units: ${labelMap[cardName]}`);
    }

    function cToF(c) { return (c * 9/5) + 32; }
    function kmhToMph(k) { return k * 0.621371; }

    function formatNumber(v, digits) {
        if (v === null || v === undefined || v === '') return 'N/A';
        const n = Number(v);
        if (Number.isNaN(n)) return 'N/A';
        return n.toFixed(digits);
    }

    function formatTempForUnit(celsius, cardName) {
        const sys = getCardUnit(cardName || 'weather');
        if (celsius === null || celsius === undefined || celsius === '') return 'N/A';
        const c = Number(celsius);
        if (sys === 'metric') return `${formatNumber(c,1)}°C`;
        return `${formatNumber(cToF(c),1)}°F`;
    }

    function formatSpeedForUnit(kmh, cardName) {
        const sys = getCardUnit(cardName || 'weather');
        if (kmh === null || kmh === undefined || kmh === '') return 'N/A';
        const k = Number(kmh);
        if (sys === 'metric') return `${formatNumber(k,1)} km/h`;
        return `${formatNumber(kmhToMph(k),1)} mph`;
    }

    function updateWeatherUnits(root) {
        root = root || document;
        // Update weather detail elements that have data attributes inside the provided root
        const tempEls = root.querySelectorAll('[data-temp-c]');
        tempEls.forEach(el => {
            const raw = el.getAttribute('data-temp-c');
            el.textContent = formatTempForUnit(raw, 'weather');
        });

        const windEls = root.querySelectorAll('[data-wind-kmh]');
        windEls.forEach(el => {
            const raw = el.getAttribute('data-wind-kmh');
            el.textContent = formatSpeedForUnit(raw, 'weather');
        });
        // Also convert precipitation inside this weather card if present
        const precipEls = root.querySelectorAll('[data-precip-mm]');
        precipEls.forEach(el => {
            const raw = el.getAttribute('data-precip-mm');
            el.textContent = formatPrecipForUnit(raw, 'weather');
        });
    }

    // Rain unit conversions (mm <-> inches)
    // Rain helpers (per-card)
    function getRainUnit() { return getCardUnit('rain'); }
    function setRainUnit(u) { setCardUnit('rain', u); }

    function mmToIn(mm) { return mm / 25.4; }
    function formatPrecipForUnit(mm, cardName) {
        if (mm === null || mm === undefined || mm === '') return 'N/A';
        const n = Number(mm);
        if (Number.isNaN(n)) return 'N/A';
        const unitSource = cardName ? getCardUnit(cardName) : getRainUnit();
        if (unitSource === 'metric') return `${n.toFixed(2)} mm`;
        return `${mmToIn(n).toFixed(2)} in`;
    }

    function updateRainUnits(root) {
        root = root || document;
        const precipEls = root.querySelectorAll('[data-precip-mm]');
        precipEls.forEach(el => {
            const raw = el.getAttribute('data-precip-mm');
            el.textContent = formatPrecipForUnit(raw);
        });
    }

    // Topography unit conversions (m <-> ft)
    // Topography helpers (per-card)
    function getTopoUnit() { return getCardUnit('topo'); }
    function setTopoUnit(u) { setCardUnit('topo', u); }

    function mToFt(m) { return m * 3.28084; }
    function formatElevationForUnit(m) {
        if (m === null || m === undefined || m === '') return 'N/A';
        const n = Number(m);
        if (Number.isNaN(n)) return 'N/A';
        if (getTopoUnit() === 'metric') return `${n.toFixed(1)} m`;
        return `${mToFt(n).toFixed(1)} ft`;
    }

    function updateTopoUnits(root) {
        root = root || document;
        const elevEls = root.querySelectorAll('[data-elevation-m]');
        elevEls.forEach(el => {
            const raw = el.getAttribute('data-elevation-m');
            el.textContent = formatElevationForUnit(raw);
        });
    }

    function updateAllUnits() {
        updateUnitsForCard('weather');
        updateUnitsForCard('rain');
        updateUnitsForCard('topo');
    }

    function updateUnitsForCard(cardName) {
        if (cardName === 'weather') {
            const root = document.getElementById('weatherDetails');
            if (root) updateWeatherUnits(root);
            updateWeatherForecastUnits();
        } else if (cardName === 'rain') {
            const root = document.getElementById('rainDetails');
            if (root) updateRainUnits(root);
        } else if (cardName === 'topo') {
            const root = document.getElementById('topographyDetails');
            if (root) updateTopoUnits(root);
        }
    }

    function updateWeatherForecastUnits() {
        const forecast = document.getElementById('weatherForecastConditions');
        if (!forecast) return;
        const temperature = document.getElementById('forecastTemperature');
        const wind = document.getElementById('forecastWind');
        const precipitation = document.getElementById('forecastPrecipitation');
        if (temperature?.dataset.tempC !== undefined) {
            temperature.textContent = formatTempForUnit(temperature.dataset.tempC, 'weather');
        }
        if (wind?.dataset.windKmh !== undefined) {
            wind.textContent = formatSpeedForUnit(wind.dataset.windKmh, 'weather') +
                (wind.dataset.direction || '');
        }
        if (precipitation?.dataset.precipMm !== undefined) {
            const chance = precipitation.dataset.chance;
            precipitation.textContent = formatPrecipForUnit(precipitation.dataset.precipMm, 'weather') +
                (chance ? ` (${chance}% chance)` : '');
        }
        renderWeatherForecastChart();
    }

    function renderWeatherForecastChart() {
        const chart = document.getElementById('weatherForecastChart');
        const line = document.getElementById('forecastChartLine');
        const humidityLine = document.getElementById('forecastHumidityLine');
        const area = document.getElementById('forecastChartArea');
        const marker = document.getElementById('forecastChartMarker');
        const humidityMarker = document.getElementById('forecastHumidityMarker');
        if (!chart || !line || !humidityLine || !area || !marker || !humidityMarker) return;

        const hours = activeWeatherForecast?.hours || [];
        const visibleHours = Math.min(forecastWindowHours, hours.length);
        const imperial = getCardUnit('weather') === 'imperial';
        const temperatureUnit = imperial ? '°F' : '°C';
        document.getElementById('forecastChartUnitLabel').textContent = temperatureUnit;
        document.getElementById('forecastHumidityUnitLabel').textContent = '%';
        document.getElementById('forecastChartEndLabel').textContent =
            visibleHours ? `+${visibleHours}h` : '—';
        document.getElementById('forecastChartMidLabel').textContent =
            visibleHours > 1 ? `+${Math.round((visibleHours - 1) / 2)}h` : '—';

        const samplesFor = (property, convert) => hours.slice(0, visibleHours)
            .map((hour, index) => {
                const rawValue = hour[property];
                if (rawValue === null || rawValue === undefined || rawValue === '') return null;
                const value = Number(rawValue);
                return Number.isFinite(value) ? { index, value: convert(value) } : null;
            })
            .filter(Boolean);
        const temperatureSamples = samplesFor('temperature', value => imperial ? cToF(value) : value);
        const humiditySamples = samplesFor('humidity', value => value);
        const chartHeight = 118;
        const chartBottom = 130;
        const chartWidth = 640;
        const selectedIndex = Number(forecastSlider.value);
        const axisFor = samples => {
            if (samples.length < 2) return null;
            const min = Math.min(...samples.map(sample => sample.value));
            const max = Math.max(...samples.map(sample => sample.value));
            const axisMin = Math.floor(min / 5) * 5;
            return { min: axisMin, max: Math.max(axisMin + 5, Math.ceil(max / 5) * 5) };
        };
        const drawSeries = (samples, axis, seriesLine, seriesMarker, minLabel, maxLabel) => {
            if (!axis || samples.length < 2) {
                seriesLine.setAttribute('d', '');
                seriesMarker.setAttribute('visibility', 'hidden');
                minLabel.textContent = '—';
                maxLabel.textContent = '—';
                return [];
            }

            const points = samples.map(sample => ({
                ...sample,
                x: (sample.index / Math.max(1, visibleHours - 1)) * chartWidth,
                y: chartBottom - ((sample.value - axis.min) / (axis.max - axis.min)) * chartHeight
            }));
            const path = points.reduce((value, point, index) => {
                if (index === 0) return `M${point.x.toFixed(1)} ${point.y.toFixed(1)}`;

                const previous = points[index - 1];
                const beforePrevious = points[index - 2] || previous;
                const next = points[index + 1] || point;
                const firstControl = {
                    x: previous.x + (point.x - beforePrevious.x) / 6,
                    y: previous.y + (point.y - beforePrevious.y) / 6
                };
                const secondControl = {
                    x: point.x - (next.x - previous.x) / 6,
                    y: point.y - (next.y - previous.y) / 6
                };
                return `${value} C${firstControl.x.toFixed(1)} ${firstControl.y.toFixed(1)} ${secondControl.x.toFixed(1)} ${secondControl.y.toFixed(1)} ${point.x.toFixed(1)} ${point.y.toFixed(1)}`;
            }, '');
            const selectedPoint = points.find(point => point.index === selectedIndex) ||
                points.reduce((nearest, point) =>
                    Math.abs(point.index - selectedIndex) < Math.abs(nearest.index - selectedIndex) ? point : nearest
                );

            seriesLine.setAttribute('d', path);
            seriesMarker.setAttribute('cx', selectedPoint.x.toFixed(1));
            seriesMarker.setAttribute('cy', selectedPoint.y.toFixed(1));
            seriesMarker.setAttribute('visibility', 'visible');
            minLabel.textContent = formatNumber(axis.min, 0);
            maxLabel.textContent = formatNumber(axis.max, 0);
            return points;
        };

        const temperatureAxis = axisFor(temperatureSamples);
        const humidityAxis = axisFor(humiditySamples);
        const temperaturePoints = drawSeries(
            temperatureSamples,
            temperatureAxis,
            line,
            marker,
            document.getElementById('forecastChartMin'),
            document.getElementById('forecastChartMax')
        );
        drawSeries(
            humiditySamples,
            humidityAxis,
            humidityLine,
            humidityMarker,
            document.getElementById('forecastHumidityChartMin'),
            document.getElementById('forecastHumidityChartMax')
        );

        if (temperaturePoints.length) {
            const firstPoint = temperaturePoints[0];
            const lastPoint = temperaturePoints[temperaturePoints.length - 1];
            area.setAttribute('d', `${line.getAttribute('d')} L${lastPoint.x.toFixed(1)} ${chartBottom} L${firstPoint.x.toFixed(1)} ${chartBottom} Z`);
        } else {
            area.setAttribute('d', '');
        }
        chart.setAttribute('aria-label', temperaturePoints.length || humidityAxis
            ? `${visibleHours}-hour temperature and humidity forecast; temperature in ${temperatureUnit}, humidity in percent`
            : 'Temperature and humidity forecast unavailable');
    }

    // Attach click handler for the weather unit toggle button
    const weatherUnitBtn = document.getElementById('weatherUnitToggle');
    if (weatherUnitBtn) {
        weatherUnitBtn.addEventListener('click', function() {
            const current = getCardUnit('weather');
            setCardUnit('weather', current === 'metric' ? 'imperial' : 'metric');
        });
    }

    // Ensure button reflects stored preference on startup
    updateUnitButton('weather');

    // Attach handlers for rain and topo unit toggles
    const rainUnitBtn = document.getElementById('rainUnitToggle');
    if (rainUnitBtn) {
        rainUnitBtn.addEventListener('click', function() {
            const current = getRainUnit();
            setRainUnit(current === 'metric' ? 'imperial' : 'metric');
        });
    }
    updateUnitButton('rain');

    const topoUnitBtn = document.getElementById('topoUnitToggle');
    if (topoUnitBtn) {
        topoUnitBtn.addEventListener('click', function() {
            const current = getTopoUnit();
            setTopoUnit(current === 'metric' ? 'imperial' : 'metric');
        });
    }
    updateUnitButton('topo');

    const forecastSlider = document.getElementById('weatherForecastSlider');
    const forecastRangeButtons = document.querySelectorAll('.forecast-range-btn');
    forecastRangeButtons.forEach(button => {
        button.addEventListener('click', function() {
            forecastWindowHours = Number(button.dataset.hours);
            forecastRangeButtons.forEach(option => {
                const selected = option === button;
                option.classList.toggle('active', selected);
                option.setAttribute('aria-pressed', String(selected));
            });
            renderWeatherForecastHour();
        });
    });
    forecastSlider.addEventListener('input', renderWeatherForecastHour);
    const assessmentNavLinks = document.querySelectorAll('.assessment-rail-nav a');
    assessmentNavLinks.forEach(link => {
        link.addEventListener('click', function() {
            assessmentNavLinks.forEach(option => {
                const selected = option === link;
                option.classList.toggle('active', selected);
                if (selected) {
                    option.setAttribute('aria-current', 'location');
                } else {
                    option.removeAttribute('aria-current');
                }
            });
        });
    });

    const form = document.getElementById('locationForm');
    const analyzeBtn = document.getElementById('analyzeBtn');
    const resultsSection = document.getElementById('results');
    const errorDiv = document.getElementById('error');
    const useLocationBtn = document.getElementById('useLocationBtn');
    const latitudeInput = document.getElementById('latitude');
    const longitudeInput = document.getElementById('longitude');
    const areaNameInput = document.getElementById('areaName');
    const appContainer = document.querySelector('.container');
    const newAssessmentBtn = document.getElementById('newAssessmentBtn');
    const shareAssessmentBtn = document.getElementById('shareAssessmentBtn');

    newAssessmentBtn.addEventListener('click', function() {
        resultsSection.style.display = 'none';
        document.querySelector('.page-intro').style.display = '';
        document.querySelector('.dashboard-grid').style.display = '';
        appContainer.classList.remove('assessment-open');
        document.body.classList.remove('assessment-open');
        window.history.replaceState(null, '', window.location.pathname + window.location.search);
        errorDiv.style.display = 'none';
        window.setTimeout(() => {
            if (combinedMap) combinedMap.invalidateSize({ pan: false });
        }, 0);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    });

    shareAssessmentBtn.addEventListener('click', async function() {
        const title = document.getElementById('resultsHeading').textContent;
        const coordinates = document.getElementById('assessmentLocation').textContent;
        const shareData = {
            title: `${title} wildfire assessment`,
            text: `FireGuard assessment for ${title} (${coordinates}).`
        };

        try {
            if (navigator.share) {
                await navigator.share(shareData);
            } else if (navigator.clipboard?.writeText) {
                await navigator.clipboard.writeText(shareData.text);
                shareAssessmentBtn.textContent = 'Copied';
                window.setTimeout(() => { shareAssessmentBtn.textContent = 'Share'; }, 1800);
            } else {
                showError('Sharing is not supported in this browser.');
            }
        } catch (error) {
            if (error?.name !== 'AbortError') {
                const message = error instanceof Error ? error.message : 'Unknown error';
                showError(`Unable to share assessment: ${message}`);
            }
        }
    });

    // Handle "Use My Location" button
    useLocationBtn.addEventListener('click', function(e) {
        e.preventDefault();
        useLocationBtn.disabled = true;
        useLocationBtn.textContent = '📍 Getting location...';

        if (navigator.geolocation) {
            navigator.geolocation.getCurrentPosition(
                function(position) {
                    const lat = position.coords.latitude.toFixed(4);
                    const lon = position.coords.longitude.toFixed(4);
                    
                    latitudeInput.value = lat;
                    longitudeInput.value = lon;
                    
                    // Auto-generate area name if not provided
                    if (!areaNameInput.value) {
                        areaNameInput.value = `My Location (${lat}, ${lon})`;
                    }
                    
                    useLocationBtn.disabled = false;
                    useLocationBtn.textContent = '📍 Use My Location';
                    errorDiv.style.display = 'none';
                    
                    // Focus on the form for better UX
                    analyzeBtn.focus();
                },
                function(error) {
                    let errorMsg = 'Unable to get your location. ';
                    if (error.code === error.PERMISSION_DENIED) {
                        errorMsg += 'Please enable location access in your browser settings.';
                    } else if (error.code === error.POSITION_UNAVAILABLE) {
                        errorMsg += 'Location information is unavailable.';
                    } else if (error.code === error.TIMEOUT) {
                        errorMsg += 'The request to get user location timed out.';
                    } else {
                        errorMsg += 'An error occurred while retrieving your location.';
                    }
                    showError(errorMsg);
                    useLocationBtn.disabled = false;
                    useLocationBtn.textContent = '📍 Use My Location';
                }
            );
        } else {
            showError('Geolocation is not supported by your browser.');
            useLocationBtn.disabled = false;
            useLocationBtn.textContent = '📍 Use My Location';
        }
    });

    // Handle preset buttons
    const presetBtns = document.querySelectorAll('.preset-btn');
    presetBtns.forEach(btn => {
        btn.addEventListener('click', function(e) {
            e.preventDefault();
            const lat = this.getAttribute('data-lat');
            const lon = this.getAttribute('data-lon');
            const name = this.getAttribute('data-name');
            const display = this.getAttribute('data-display');
            
            latitudeInput.value = lat;
            longitudeInput.value = lon;
            // Store Prolog-safe name in a data attribute for the form submission
            latitudeInput.dataset.prologName = name;
            areaNameInput.value = display;
            
            errorDiv.style.display = 'none';
            analyzeBtn.focus();
        });
    });

    form.addEventListener('submit', async function(e) {
        e.preventDefault();
        
        const latitude = parseFloat(document.getElementById('latitude').value);
        const longitude = parseFloat(document.getElementById('longitude').value);
        // Use Prolog-safe name if set (from preset), otherwise use areaName field
        const areaName = latitudeInput.dataset.prologName || document.getElementById('areaName').value || 'user_location';

        // Validate inputs
        if (isNaN(latitude) || isNaN(longitude)) {
            showError('Please enter valid latitude and longitude values.');
            return;
        }

        if (latitude < -90 || latitude > 90) {
            showError('Latitude must be between -90 and 90.');
            return;
        }

        if (longitude < -180 || longitude > 180) {
            showError('Longitude must be between -180 and 180.');
            return;
        }

        // Show loading state
        analyzeBtn.disabled = true;
        analyzeBtn.querySelector('.btn-text').style.display = 'none';
        analyzeBtn.querySelector('.btn-loader').style.display = 'inline';
        resultsSection.style.display = 'none';
        errorDiv.style.display = 'none';

        try {
            const response = await fetch('/api/analyze', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    latitude: latitude,
                    longitude: longitude,
                    area_name: areaName
                })
            });

            const contentType = response.headers.get('content-type') || '';
            if (!contentType.toLowerCase().includes('application/json')) {
                showError(`The server returned an unexpected response (HTTP ${response.status}). Please try again later.`);
                return;
            }

            const data = await response.json();

            if (data.success) {
                displayResults(data.data);
            } else {
                showError(data.error || 'An error occurred during analysis.');
            }
        } catch (error) {
            showError('Failed to connect to server: ' + error.message);
        } finally {
            // Reset button state
            analyzeBtn.disabled = false;
            analyzeBtn.querySelector('.btn-text').style.display = 'inline';
            analyzeBtn.querySelector('.btn-loader').style.display = 'none';
        }
    });

    function renderWeatherForecast(forecast) {
        activeWeatherForecast = forecast;
        const status = document.getElementById('weatherForecastStatus');
        const hours = forecast?.hours || [];
        const available = forecast?.status === 'available' && hours.length > 0;
        status.textContent = available
            ? `${hours.length}-hour hourly forecast loaded.`
            : forecast?.error || 'Forecast unavailable; current conditions are still shown.';
        forecastSlider.disabled = !available;
        forecastRangeButtons.forEach(button => {
            button.disabled = !available;
        });
        document.getElementById('weatherForecastSource').textContent = forecast?.source || '—';
        document.getElementById('weatherForecastIssueTime').textContent = forecast?.forecast_issued_at
            ? formatForecastDateTime(forecast.forecast_issued_at)
            : 'Not provided by source';
        document.getElementById('weatherForecastRetrieved').textContent = forecast?.retrieved_at
            ? formatForecastDateTime(forecast.retrieved_at)
            : '—';
        updateForecastFreshness();

        if (available) {
            forecastWindowHours = 24;
            forecastRangeButtons.forEach(button => {
                const selected = button.dataset.hours === '24';
                button.classList.toggle('active', selected);
                button.setAttribute('aria-pressed', String(selected));
            });
            forecastSlider.value = '0';
            renderWeatherForecastHour();
        } else {
            ['weatherForecastHourLabel', 'weatherForecastValidTime', 'forecastTemperature',
                'forecastHumidity', 'forecastWind', 'forecastPrecipitation'].forEach(id => {
                const element = document.getElementById(id);
                element.textContent = '—';
                delete element.dataset.tempC;
                delete element.dataset.windKmh;
                delete element.dataset.direction;
                delete element.dataset.precipMm;
                delete element.dataset.chance;
            });
            renderWeatherForecastChart();
        }
    }

    function renderWeatherForecastHour() {
        const hours = activeWeatherForecast?.hours || [];
        if (!hours.length) return;
        const visibleHours = Math.min(forecastWindowHours, hours.length);
        forecastSlider.max = String(visibleHours - 1);
        if (Number(forecastSlider.value) >= visibleHours) {
            forecastSlider.value = String(visibleHours - 1);
        }
        const index = Number(forecastSlider.value);
        const hour = hours[index];
        document.getElementById('weatherForecastHourLabel').textContent = `+${index + 1}h`;
        document.getElementById('weatherForecastValidTime').textContent = formatForecastDateTime(hour.valid_time);
        document.getElementById('forecastTemperature').dataset.tempC = hour.temperature ?? '';
        document.getElementById('forecastHumidity').textContent =
            hour.humidity === null || hour.humidity === undefined ? 'N/A' : `${Number(hour.humidity).toFixed(0)}%`;
        document.getElementById('forecastWind').dataset.windKmh = hour.wind_speed ?? '';
        const direction = hour.wind_direction === null || hour.wind_direction === undefined
            ? '' : ` · ${Math.round(Number(hour.wind_direction))}°`;
        document.getElementById('forecastWind').dataset.direction = direction;
        document.getElementById('forecastPrecipitation').dataset.precipMm = hour.precipitation ?? '';
        document.getElementById('forecastPrecipitation').dataset.chance =
            hour.precipitation_probability === null || hour.precipitation_probability === undefined
                ? '' : String(Math.round(Number(hour.precipitation_probability)));
        updateWeatherForecastUnits();
    }

    function updateForecastFreshness() {
        const retrievedAt = activeWeatherForecast?.retrieved_at;
        if (!retrievedAt) {
            document.getElementById('weatherForecastFreshness').textContent = '—';
            return;
        }
        const minutes = Math.max(0, Math.round((Date.now() - new Date(retrievedAt).getTime()) / 60000));
        document.getElementById('weatherForecastFreshness').textContent = formatTimeAgo(minutes);
    }

    function formatForecastDateTime(timestamp) {
        const date = new Date(timestamp);
        return Number.isNaN(date.getTime()) ? 'Unknown' : date.toLocaleString([], {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: 'numeric',
            minute: '2-digit',
            timeZoneName: 'short'
        });
    }

    function displayResults(data) {
        // Display freshness indicators
        const analysisTimestamp = data.analysis_timestamp;
        const weatherTimestamp = data.weather_data_timestamp;
        const rainTimestamp = data.rain_data_timestamp;
        const location = data.location || {};
        const latitude = Number(location.latitude);
        const longitude = Number(location.longitude);
        const coordinates = Number.isFinite(latitude) && Number.isFinite(longitude)
            ? `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`
            : 'Coordinates unavailable';
        const areaName = areaNameInput.value.trim();
        const displayLocation = areaName || 'Location assessment';
        document.getElementById('resultsHeading').textContent = displayLocation;
        document.getElementById('assessmentBreadcrumb').textContent = displayLocation;
        document.getElementById('assessmentRecentLink').textContent = displayLocation;
        document.getElementById('assessmentLocation').textContent = coordinates;
        assessmentNavLinks.forEach(link => {
            const selected = link.getAttribute('href') === '#resultsHeading';
            link.classList.toggle('active', selected);
            if (selected) {
                link.setAttribute('aria-current', 'location');
            } else {
                link.removeAttribute('aria-current');
            }
        });
        document.getElementById('assessmentTimestamp').textContent = analysisTimestamp
            ? formatForecastDateTime(analysisTimestamp)
            : 'Time unavailable';
        
        const now = new Date();
        
        if (analysisTimestamp || weatherTimestamp) {
            const weatherTime = weatherTimestamp ? new Date(weatherTimestamp) : new Date(analysisTimestamp);
            const weatherMinutesAgo = Math.round((now - weatherTime) / (1000 * 60));
            const weatherFreshnessText = formatTimeAgo(weatherMinutesAgo);
            document.getElementById('weatherFreshness').textContent = `Weather updated ${weatherFreshnessText}`;
        }
        
        if (rainTimestamp) {
            const lookbackDays = data.rain_data?.lookback_days || 90;
            document.getElementById('rainFreshness').textContent = `Rain history: last ${lookbackDays} days`;
        }
        
        // Display risk level
        const riskLevel = data.prolog_classification?.RiskLevel || 'Unknown';
        document.getElementById('riskLevel').textContent = riskLevel;
        document.getElementById('riskCard').className = 'risk-card ' + getRiskClass(riskLevel);
        const riskBadge = document.getElementById('assessmentRiskBadge');
        riskBadge.textContent = `${riskLevel} risk`;
        riskBadge.className = `assessment-risk-badge ${getRiskClass(riskLevel)}`;

        // Display FDI with color coding
        const fdiValue = data.fdi?.value ?? '—';
        const fdiCategory = data.fdi?.category || 'Unknown';
        document.getElementById('fdiValue').textContent = fdiValue;
        const fdiCategoryEl = document.getElementById('fdiCategory');
        fdiCategoryEl.textContent = fdiCategory;
        fdiCategoryEl.className = 'fdi-category ' + getFDIClass(fdiCategory);

        // Display weather details
        const weather = data.weather_data || {};
        document.getElementById('weatherDetails').innerHTML = `
            <div class="detail-item">
                <span class="detail-item-label">Temperature</span>
                <span class="detail-item-value" data-temp-c="${weather.temperature ?? ''}">${weather.temperature !== null && weather.temperature !== undefined ? '...' : 'N/A'}</span>
            </div>
            <div class="detail-item">
                <span class="detail-item-label">Humidity</span>
                <span class="detail-item-value">${formatNumber(weather.humidity, 1)}${weather.humidity === null || weather.humidity === undefined ? '' : '%'}</span>
            </div>
            <div class="detail-item">
                <span class="detail-item-label">Wind</span>
                <span class="detail-item-value" data-wind-kmh="${weather.wind_speed ?? ''}">${weather.wind_speed !== null && weather.wind_speed !== undefined ? '...' : 'N/A'}</span>
            </div>
        `;

        // After injecting raw data attributes, apply unit preferences to this card only
        updateUnitsForCard('weather');
        renderWeatherForecast(data.weather_forecast);

        // Display rain details
        const rain = data.rain_data || {};
        document.getElementById('rainDetails').innerHTML = `
            <div class="detail-item">
                <span class="detail-item-label">Last Rain Date</span>
                <span class="detail-item-value">${rain.last_rain_date || 'N/A'}</span>
            </div>
            <div class="detail-item">
                <span class="detail-item-label">Rainfall Amount</span>
                <span class="detail-item-value" data-precip-mm="${rain.rainfall_amount ?? ''}">${rain.rainfall_amount !== undefined ? '...' : 'N/A'}</span>
            </div>
            <div class="detail-item">
                <span class="detail-item-label">Days Since Rain</span>
                <span class="detail-item-value">${rain.days_since_rain || 'N/A'} days</span>
            </div>
            <div class="detail-item">
                <span class="detail-item-label">Current precipitation</span>
                <span class="detail-item-value" data-precip-mm="${weather.current_precipitation ?? ''}">${weather.current_precipitation === null || weather.current_precipitation === undefined ? 'N/A' : '...'}</span>
            </div>
        `;

        // Apply rain unit formatting for this card only
        updateUnitsForCard('rain');

        // Display topography details
        const env = data.environmental || {};
        document.getElementById('topographyDetails').innerHTML = `
            <div class="detail-item">
                <span class="detail-item-label">Elevation</span>
                <span class="detail-item-value" data-elevation-m="${env.elevation ?? ''}">${env.elevation !== undefined ? '...' : 'N/A'}</span>
            </div>
            <div class="detail-item">
                <span class="detail-item-label">Slope</span>
                <span class="detail-item-value">${env.slope?.toFixed(2) || 'N/A'}°</span>
            </div>
        `;

        // Apply topo unit formatting for this card only
        updateUnitsForCard('topo');

        // Display population details
        document.getElementById('populationDetails').innerHTML = `
            <div class="detail-item">
                <span class="detail-item-label">Population Density</span>
                <span class="detail-item-value"><span class="badge badge-${env.population || 'medium'}">${env.population || 'N/A'}</span></span>
            </div>
            <div class="detail-item">
                <span class="detail-item-label">Infrastructure</span>
                <span class="detail-item-value"><span class="badge badge-${getInfraClass(env.infrastructure)}">${formatResources(env.infrastructure) || 'N/A'}</span></span>
            </div>
        `;

        // Display classifications
        const classifications = data.classifications || {};
        const formatDriver = value => value
            ? String(value).charAt(0).toUpperCase() + String(value).slice(1)
            : 'Unavailable';
        document.getElementById('driverTemperature').textContent = formatDriver(classifications.temperature);
        document.getElementById('driverHumidity').textContent = formatDriver(classifications.humidity);
        document.getElementById('driverWind').textContent = formatDriver(classifications.wind);
        document.getElementById('driverTerrain').textContent = formatDriver(classifications.topography);
        document.getElementById('classificationsDetails').innerHTML = `
            <div class="detail-item">
                <span class="detail-item-label">Fuel Moisture</span>
                <span class="detail-item-value"><span class="badge badge-${classifications.fuel || 'moderate'}">${classifications.fuel || 'N/A'}</span></span>
            </div>
            <div class="detail-item">
                <span class="detail-item-label">Temperature</span>
                <span class="detail-item-value"><span class="badge badge-${classifications.temperature || 'moderate'}">${classifications.temperature || 'N/A'}</span></span>
            </div>
            <div class="detail-item">
                <span class="detail-item-label">Humidity</span>
                <span class="detail-item-value"><span class="badge badge-${classifications.humidity || 'moderate'}">${classifications.humidity || 'N/A'}</span></span>
            </div>
            <div class="detail-item">
                <span class="detail-item-label">Wind</span>
                <span class="detail-item-value"><span class="badge badge-${classifications.wind || 'moderate'}">${classifications.wind || 'N/A'}</span></span>
            </div>
            <div class="detail-item">
                <span class="detail-item-label">Topography</span>
                <span class="detail-item-value"><span class="badge badge-${classifications.topography || 'flat'}">${classifications.topography || 'N/A'}</span></span>
            </div>
        `;

        // Display recommendations
        const prolog = data.prolog_classification || {};
        document.getElementById('recommendationsDetails').innerHTML = `
            <div class="detail-item">
                <span class="detail-item-label">Evacuation Needed</span>
                <span class="detail-item-value"><span class="badge ${prolog.Evacuation === 'yes' ? 'badge-extreme' : prolog.Evacuation === 'maybe' ? 'badge-high' : 'badge-low'}">${prolog.Evacuation || 'N/A'}</span></span>
            </div>
            <div class="detail-item">
                <span class="detail-item-label">Resources Required</span>
                <span class="detail-item-value">${formatResources(prolog.Resources || 'N/A')}</span>
            </div>
        `;

        // Display risk explanation
        const explanation = data.risk_explanation || '';
        document.getElementById('riskExplanation').innerHTML =
            explanation ? convertMarkdownToHTML(explanation) : 'No additional rationale was provided.';

        // Fetch and display NASA FIRMS active fires
        /* fetchAndDisplayFIRMSData(
            latitudeInput.value,
            longitudeInput.value,
            riskLevel
        ); */

        // Show results
        document.querySelector('.page-intro').style.display = 'none';
        document.querySelector('.dashboard-grid').style.display = 'none';
        appContainer.classList.add('assessment-open');
        document.body.classList.add('assessment-open');
        resultsSection.style.display = 'grid';
        resultsSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    function convertMarkdownToHTML(markdown) {
        const formatInline = text => text
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
        const lines = markdown.split(/\r?\n/);
        const output = [];
        let listItems = [];

        function flushList() {
            if (listItems.length) {
                output.push(`<ul>${listItems.join('')}</ul>`);
                listItems = [];
            }
        }

        lines.forEach(line => {
            const trimmed = line.trim().replace(/^(?:🔥|🌡️|💧|💨|⛰️|📊|🔴|🟠|🟡|🟢|🔵)\s*/u, '');
            if (!trimmed) {
                flushList();
                return;
            }
            const bullet = trimmed.match(/^[•-]\s+(.+)$/);
            if (bullet) {
                listItems.push(`<li>${formatInline(bullet[1])}</li>`);
            } else {
                flushList();
                output.push(`<p>${formatInline(trimmed)}</p>`);
            }
        });
        flushList();
        return output.join('');
    }

    function showError(message) {
        errorDiv.textContent = message;
        errorDiv.style.display = 'block';
        errorDiv.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    function formatTimeAgo(minutes) {
        if (minutes < 1) {
            return 'just now';
        } else if (minutes < 60) {
            return `${minutes} minute${minutes > 1 ? 's' : ''} ago`;
        } else {
            const hours = Math.floor(minutes / 60);
            return `${hours} hour${hours > 1 ? 's' : ''} ago`;
        }
    }

    function getRiskClass(riskLevel) {
        const level = riskLevel.toLowerCase();
        if (level.includes('extreme')) return 'risk-extreme';
        if (level.includes('very high')) return 'risk-very-high';
        if (level.includes('high')) return 'risk-high';
        if (level.includes('medium')) return 'risk-medium';
        if (level.includes('low')) return 'risk-low';
        return 'risk-very-low';
    }

    function getFDIClass(category) {
        const cat = category.toLowerCase();
        if (cat.includes('blue')) return 'fdi-blue';
        if (cat.includes('green')) return 'fdi-green';
        if (cat.includes('yellow')) return 'fdi-yellow';
        if (cat.includes('orange')) return 'fdi-orange';
        if (cat.includes('red')) return 'fdi-red';
        return '';
    }

    function getInfraClass(infra) {
        if (!infra) return 'medium';
        if (infra.includes('critical')) return 'extreme';
        if (infra.includes('slightly')) return 'high';
        return 'low';
    }

    function formatResources(resources) {
        if (typeof resources !== 'string') return resources;
        return resources.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
    }

    // ============================================
    // CHATBOT FUNCTIONALITY
    // ============================================
    
    const chatbotToggle = document.getElementById('chatbot-toggle');
    const chatbotWindow = document.getElementById('chatbot-window');
    const chatbotInput = document.getElementById('chatbot-input');
    const chatbotSend = document.getElementById('chatbot-send');
    const chatbotMessages = document.getElementById('chatbot-messages');
    const quickActionBtns = document.querySelectorAll('.quick-action-btn');
    
    // Only initialize chatbot if all elements exist
    if (chatbotToggle && chatbotWindow && chatbotInput && chatbotSend && chatbotMessages) {
        let currentQuery = null;
        let awaitingParams = false;
        let paramSteps = [];
        let currentParamIndex = 0;
        let collectedParams = {};

        // Toggle chatbot window
        chatbotToggle.addEventListener('click', function() {
            const isOpen = chatbotWindow.style.display === 'block';
            chatbotWindow.style.display = isOpen ? 'none' : 'block';
            document.querySelector('.chatbot-icon').style.display = isOpen ? 'inline' : 'none';
            document.querySelector('.chatbot-close-icon').style.display = isOpen ? 'none' : 'inline';
        });

        // Quick action buttons
        quickActionBtns.forEach(btn => {
            btn.addEventListener('click', function() {
                const action = this.getAttribute('data-action');
                handleQuickAction(action);
            });
        });

        // Send message on button click
        chatbotSend.addEventListener('click', sendMessage);

        // Send message on Enter key
        chatbotInput.addEventListener('keypress', function(e) {
            if (e.key === 'Enter') {
                sendMessage();
            }
        });

        function sendMessage() {
            const message = chatbotInput.value.trim();
            if (!message) return;

            addMessage(message, 'user');
            chatbotInput.value = '';

            if (awaitingParams) {
                handleParamInput(message);
            } else {
                processMessage(message);
            }
        }

        function addMessage(text, type) {
            const messageDiv = document.createElement('div');
            messageDiv.className = `chatbot-message ${type}-message`;
            messageDiv.innerHTML = `<div class="message-content">${text}</div>`;
            chatbotMessages.appendChild(messageDiv);
            chatbotMessages.scrollTop = chatbotMessages.scrollHeight;
        }

        function handleQuickAction(action) {
            currentQuery = action;
            awaitingParams = true;
            currentParamIndex = 0;
            collectedParams = {};

            switch(action) {
                case 'fireline_intensity':
                    paramSteps = [
                        { name: 'I', label: 'Reaction Intensity (I)' },
                        { name: 'P', label: 'Propagating Flux Ratio (P)' },
                        { name: 'W', label: 'Wind Factor (W)' },
                        { name: 'S', label: 'Slope Factor (S)' },
                        { name: 'B', label: 'Bulk Density (B)' },
                        { name: 'E', label: 'Effective Heating Number (E)' },
                        { name: 'H', label: 'Heat of Preignition (H)' },
                        { name: 'H_Yield', label: 'Heat Yield' },
                        { name: 'A_Fuel', label: 'Amount of Fuel Consumed' }
                    ];
                    addMessage('🔥 Fireline Intensity Calculator<br><br>Please provide the following values:', 'bot');
                    askNextParam();
                    break;

                case 'flame_length':
                    paramSteps = [
                        { name: 'I', label: 'Fireline Intensity (I)' }
                    ];
                    addMessage('📏 Flame Length Calculator<br><br>Please provide:', 'bot');
                    askNextParam();
                    break;

                case 'safety_zone':
                    paramSteps = [
                        { name: 'C', label: 'Empirical Constant (C)' },
                        { name: 'I', label: 'Fireline Intensity (I)' },
                        { name: 'N', label: 'Exponent (N)' }
                    ];
                    addMessage('🛡️ Safety Zone Calculator<br><br>Please provide:', 'bot');
                    askNextParam();
                    break;

                case 'burn_area':
                    paramSteps = [
                        { name: 'R', label: 'Rate of fire spread (R) in ft/min' },
                        { name: 'T', label: 'Time elapsed since ignition (T) in minutes' }
                    ];
                    addMessage('📊 Burn Area Estimator<br><br>Please provide:', 'bot');
                    askNextParam();
                    break;

                case 'escape_time':
                    paramSteps = [
                        { name: 'D', label: 'Distance to nearest safe zone (D) in meters' },
                        { name: 'R', label: 'Rate of fire spread (R) in m/s' }
                    ];
                    addMessage('⏱️ Escape Time Calculator<br><br>Please provide:', 'bot');
                    askNextParam();
                    break;

                case 'risk_level':
                    paramSteps = [
                        { name: 'fuel', label: 'Fuel type (moist, moderate, dry, extremely_dry)' },
                        { name: 'temp', label: 'Temperature (low, moderate, high, very_high)' },
                        { name: 'hum', label: 'Humidity (high, moderate, low, very_low)' },
                        { name: 'wind', label: 'Wind speed (low, moderate, strong, extreme)' },
                        { name: 'topo', label: 'Topography (flat, hilly, steep, very_steep)' },
                        { name: 'pop', label: 'Population density (low, medium, high)' },
                        { name: 'infra', label: 'Infrastructure (no, no_critical, slightly_critical, critical)' }
                    ];
                    addMessage('⚠️ Risk Level Assessment<br><br>Please provide the following classifications:', 'bot');
                    askNextParam();
                    break;
            }
        }

        function askNextParam() {
            if (currentParamIndex < paramSteps.length) {
                const param = paramSteps[currentParamIndex];
                addMessage(`${currentParamIndex + 1}. ${param.label}:`, 'bot');
            }
        }

        function handleParamInput(value) {
            const param = paramSteps[currentParamIndex];
            collectedParams[param.name] = isNaN(value) ? value : parseFloat(value);
            
            currentParamIndex++;
            
            if (currentParamIndex < paramSteps.length) {
                askNextParam();
            } else {
                awaitingParams = false;
                executeChatbotQuery();
            }
        }

        async function executeChatbotQuery() {
            addMessage('<div class="chatbot-loading"></div> Calculating...', 'bot');
            
            try {
                const response = await fetch('/api/chatbot', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({
                        query_type: currentQuery,
                        params: collectedParams
                    })
                });

                const data = await response.json();

                // Remove loading message
                chatbotMessages.removeChild(chatbotMessages.lastChild);

                if (data.success) {
                    const result = data.data.result || 'Calculation complete!';
                    addMessage(`✅ Result:<br><br>${result}`, 'bot');
                } else {
                    addMessage(`❌ Error: ${data.error}`, 'bot');
                }
            } catch (error) {
                chatbotMessages.removeChild(chatbotMessages.lastChild);
                addMessage(`❌ Failed to connect: ${error.message}`, 'bot');
            }

            // Reset state
            currentQuery = null;
            collectedParams = {};
            currentParamIndex = 0;
        }

        function processMessage(message) {
            const lowerMsg = message.toLowerCase();
            
            // Check for help requests
            if (lowerMsg.includes('help') || lowerMsg.includes('what can you do')) {
                addMessage('I can help you with:<br><ul>' +
                    '<li>🔥 Fireline Intensity calculations</li>' +
                    '<li>📏 Flame Length estimates</li>' +
                    '<li>🛡️ Safety Zone distances</li>' +
                    '<li>📊 Burn Area estimations</li>' +
                    '<li>⏱️ Escape Time calculations</li>' +
                    '<li>⚠️ Risk Level assessments</li>' +
                    '</ul><br>Click any button above to start!', 'bot');
                return;
            }
            
            // Check for specific calculation requests
            if (lowerMsg.includes('fireline') || lowerMsg.includes('fire line') || lowerMsg.includes('intensity')) {
                handleQuickAction('fireline_intensity');
            } else if (lowerMsg.includes('flame') && lowerMsg.includes('length')) {
                handleQuickAction('flame_length');
            } else if (lowerMsg.includes('safety') && (lowerMsg.includes('zone') || lowerMsg.includes('distance'))) {
                handleQuickAction('safety_zone');
            } else if (lowerMsg.includes('burn') && lowerMsg.includes('area')) {
                handleQuickAction('burn_area');
            } else if (lowerMsg.includes('escape') && lowerMsg.includes('time')) {
                handleQuickAction('escape_time');
            } else if (lowerMsg.includes('risk') && lowerMsg.includes('level')) {
                handleQuickAction('risk_level');
            } else {
                addMessage('I\'m not sure how to help with that. You can:<br><br>' +
                    '• Type "<b>help</b>" to see what I can do<br>' +
                    '• Type a calculation name (e.g., "Fireline Intensity")<br>' +
                    '• Click one of the buttons above', 'bot');
            }
        }
    }

    // ============= Combined Wildfire + Risk Map =============

    // FIRMS detail card intentionally disabled
    async function fetchAndDisplayFIRMSData() { return; }
    function displayFIRMSResults() { return; }

    let combinedMap = null;
    let combinedBaseLayers = {};
    let overlayLayers = {};
    let layerControl = null;

    let firmsMarkerCluster = null;
    let firmsHeatLayer = null;
    let firmsCurrentFires = [];
    let firmsCurrentView = 'cluster';

    const combinedStatus = {
        fire: 'Loading live wildfire data...'
    };

    function updateCombinedStatus() {
        const el = document.getElementById('combinedMapContent');
        if (!el) return;
        el.innerHTML = `
            <div class="combined-status-row"><strong>Fires:</strong> ${combinedStatus.fire}</div>
        `;
    }

    function ensureCombinedMap() {
        const mapElement = document.getElementById('combinedMap');
        if (!mapElement) return null;
        if (combinedMap) return combinedMap;

        const centerLat = 45.0;
        const centerLon = -100.0;
        const zoomLevel = 4;

        combinedMap = L.map('combinedMap', {
            fullscreenControl: true,
            fullscreenControlOptions: {
                position: 'topleft'
            }
        }).setView([centerLat, centerLon], zoomLevel);

        const osmLayer = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '© OpenStreetMap contributors',
            maxZoom: 19
        });

        const satelliteLayer = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
            attribution: 'Tiles © Esri',
            maxZoom: 19
        });

        const topoLayer = L.tileLayer('https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png', {
            attribution: 'Map data: © OpenStreetMap, SRTM | Map style: © OpenTopoMap',
            maxZoom: 17
        });

        osmLayer.addTo(combinedMap);

        combinedBaseLayers = {
            "Street Map": osmLayer,
            "Satellite": satelliteLayer,
            "Topographic": topoLayer
        };

        rebuildLayerControl();
        L.control.scale({ imperial: true, metric: true }).addTo(combinedMap);
        return combinedMap;
    }

    function rebuildLayerControl() {
        if (!combinedMap) return;
        if (layerControl) {
            layerControl.remove();
        }
        layerControl = L.control.layers(combinedBaseLayers, overlayLayers, {
            position: 'topright',
            collapsed: false
        }).addTo(combinedMap);
    }

    function removeOverlay(name) {
        if (overlayLayers[name] && combinedMap) {
            combinedMap.removeLayer(overlayLayers[name]);
            delete overlayLayers[name];
        }
    }

    function formatAcres(value) {
        const num = Number(value);
        if (!Number.isFinite(num)) return 'N/A';
        if (num < 1) return `${num.toFixed(2)} acres`;
        return `${Math.round(num).toLocaleString('en-US')} acres`;
    }

    function formatPercent(value) {
        const num = Number(value);
        if (!Number.isFinite(num)) return 'N/A';
        return `${Math.round(num)}%`;
    }

    function formatCount(value) {
        if (value === 0) return '0';
        return value ? `${value}` : 'N/A';
    }

    function formatDateTime(dateStr, timeStr) {
        if (!dateStr && !timeStr) return 'Unknown';
        if (dateStr && timeStr) return `${dateStr} ${timeStr}`;
        return dateStr || timeStr || 'Unknown';
    }

    function formatPrettyDateTime(dateStr, timeStr) {
        // If date is ISO-like, prefer it and ignore timeStr to avoid double times
        const looksIso = typeof dateStr === 'string' && /\d{4}-\d{2}-\d{2}T/.test(dateStr);
        if (looksIso) {
            const parsed = new Date(dateStr);
            if (!Number.isNaN(parsed.getTime())) return parsed.toUTCString();
        }

        // If date already includes a time (hh:mm) or any colon, trust it alone
        if (dateStr && /\d{1,2}:\d{2}/.test(dateStr)) return dateStr;
        if (dateStr && dateStr.includes(':')) return dateStr;

        // If we have both and date isn't ISO and lacks time, combine once
        if (dateStr && timeStr && !looksIso) {
            const trimmedTime = timeStr.trim();
            const lowerDate = dateStr.toLowerCase();
            if (lowerDate.includes(trimmedTime.toLowerCase())) return dateStr;
            return formatDateTime(dateStr, timeStr);
        }

        const raw = dateStr || timeStr;
        if (!raw) return 'Unknown';

        try {
            if (/^\d{12,}$/.test(raw)) {
                const ms = Number(raw);
                const d = new Date(ms);
                if (!Number.isNaN(d.getTime())) return d.toUTCString();
            }
            const parsed = new Date(raw);
            if (!Number.isNaN(parsed.getTime())) {
                return parsed.toLocaleString('en-US', {
                    timeZone: 'UTC',
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                    timeZoneName: 'short'
                });
            }
        } catch (e) {
            // Fallback below
        }
        return raw;
    }

    function buildFirePopup(fire) {
        const fireName = fire.fire_name || 'Wildfire';
        const typeLabel = (fire.fire_type || fire.type || 'Wildfire').toString().replace(/_/g, ' ');
        const location = [fire.county, fire.state].filter(Boolean).join(', ') || 'Location unavailable';
        const containment = formatPercent(fire.containment);
        const acres = formatAcres(fire.acres);
        const frp = Number.isFinite(Number(fire.frp)) ? `${Number(fire.frp).toFixed(1)} MW` : 'N/A';
        const brightness = Number.isFinite(Number(fire.brightness)) ? `${Number(fire.brightness).toFixed(1)}K` : 'N/A';
        const confidence = fire.confidence_level || 'unknown';
        const source = fire.source || 'ArcGIS';
        const discovered = formatPrettyDateTime(fire.discovery_date, fire.acq_time);
        // Only pass acq_time if update_time doesn't already have time info
        const updateTimeRaw = fire.update_time || fire.acq_date || '';
        const updated = formatPrettyDateTime(updateTimeRaw, 
            (updateTimeRaw && /\d{1,2}:\d{2}/.test(updateTimeRaw)) ? null : fire.acq_time);
        const residences = formatCount(fire.residences_destroyed);
        const structures = formatCount(fire.structures_destroyed);
        const personnel = formatCount(fire.personnel);
        const cause = fire.fire_cause || fire.status || 'Unknown';

        return `
            <div class="fire-popup">
                <div class="fire-popup-title">${typeLabel.toUpperCase()}</div>
                <div class="fire-popup-name">${fireName}</div>
                <div class="fire-popup-item"><span class="fire-popup-label">Acres Burned:</span><span class="fire-popup-value">${acres}</span></div>
                <div class="fire-popup-item"><span class="fire-popup-label">Percent Contained:</span><span class="fire-popup-value">${containment}</span></div>
                <div class="fire-popup-item"><span class="fire-popup-label">County of Origin:</span><span class="fire-popup-value">${location}</span></div>
                <div class="fire-popup-item"><span class="fire-popup-label">Cause/Status:</span><span class="fire-popup-value">${cause}</span></div>
                <div class="fire-popup-item"><span class="fire-popup-label">Residences Destroyed:</span><span class="fire-popup-value">${residences}</span></div>
                <div class="fire-popup-item"><span class="fire-popup-label">Other Structures Destroyed:</span><span class="fire-popup-value">${structures}</span></div>
                <div class="fire-popup-item"><span class="fire-popup-label">Fire Power (FRP):</span><span class="fire-popup-value">${frp}</span></div>
                <div class="fire-popup-item"><span class="fire-popup-label">Brightness:</span><span class="fire-popup-value">${brightness}</span></div>
                <div class="fire-popup-item"><span class="fire-popup-label">Confidence:</span><span class="fire-popup-value">${confidence}</span></div>
                <div class="fire-popup-item"><span class="fire-popup-label">Source:</span><span class="fire-popup-value">${source}</span></div>
                <div class="fire-popup-meta">Discovered: ${discovered}</div>
                <div class="fire-popup-meta">Current as of: ${updated}</div>
            </div>
        `;
    }

    function createFireMarker(fire) {
        // Validate required fields
        if (!fire || typeof fire.lat !== 'number' || typeof fire.lon !== 'number') {
            console.warn('Invalid fire data:', fire);
            return null;
        }
        
        const confidenceLevel = fire.confidence_level || 'nominal';
        const color = getConfidenceColor(confidenceLevel);
        const frpValue = Number.isFinite(Number(fire.frp)) ? Number(fire.frp) : 50;
        const size = Math.min(Math.max(frpValue / 100 * 12, 8), 20);

        const fireIcon = L.divIcon({
            className: 'fire-marker-icon',
            html: `<div style="background-color: ${color}; width: ${size}px; height: ${size}px; border-radius: 50%; border: 2px solid rgba(0, 0, 0, 0.4); box-shadow: 0 0 10px ${color}; animation: pulse 2s infinite;"></div>`,
            iconSize: [size, size],
            iconAnchor: [size/2, size/2]
        });

        const marker = L.marker([fire.lat, fire.lon], { icon: fireIcon });
        marker.bindPopup(buildFirePopup(fire));
        return marker;
    }

    function updateFirmsView(viewType) {
        const map = ensureCombinedMap();
        if (!map) return;

        removeOverlay('Fire Clusters');
        removeOverlay('Fire Heat');

        if (firmsMarkerCluster) {
            map.removeLayer(firmsMarkerCluster);
            firmsMarkerCluster = null;
        }
        if (firmsHeatLayer) {
            map.removeLayer(firmsHeatLayer);
            firmsHeatLayer = null;
        }

        firmsCurrentView = viewType;

        if (viewType === 'cluster') {
            const clusterRadius = firmsCurrentFires.length > 1000 ? 120 : 80;
            firmsMarkerCluster = L.markerClusterGroup({
                maxClusterRadius: clusterRadius,
                spiderfyOnMaxZoom: true,
                showCoverageOnHover: false,
                zoomToBoundsOnClick: true,
                disableClusteringAtZoom: 15,
                chunkedLoading: true,
                chunkInterval: 200,
                chunkDelay: 50,
                iconCreateFunction: function(cluster) {
                    const count = cluster.getChildCount();
                    let size = 'small';
                    if (count > 100) size = 'large';
                    else if (count > 20) size = 'medium';

                    return L.divIcon({
                        html: `<div><span>${count}</span></div>`,
                        className: 'marker-cluster marker-cluster-' + size,
                        iconSize: L.point(40, 40)
                    });
                }
            });

            firmsCurrentFires.forEach(fire => {
                const marker = createFireMarker(fire);
                if (marker) {
                    firmsMarkerCluster.addLayer(marker);
                }
            });

            map.addLayer(firmsMarkerCluster);
            overlayLayers['Fire Clusters'] = firmsMarkerCluster;
        } else if (viewType === 'heat') {
            const heatData = firmsCurrentFires.map(fire => {
                const weight = Math.min((fire.frp || 0) / 500, 1);
                return [fire.lat, fire.lon, weight];
            });

            firmsHeatLayer = L.heatLayer(heatData, {
                radius: 25,
                blur: 35,
                maxZoom: 10,
                max: 1.0,
                gradient: {
                    0.0: '#FFFF00',
                    0.3: '#FFA500',
                    0.6: '#FF4500',
                    0.8: '#FF0000',
                    1.0: '#8B0000'
                }
            });

            map.addLayer(firmsHeatLayer);
            overlayLayers['Fire Heat'] = firmsHeatLayer;
        }

        rebuildLayerControl();

        if (firmsCurrentFires.length > 0) {
            const bounds = L.latLngBounds(firmsCurrentFires.map(fire => [fire.lat, fire.lon]));
            map.fitBounds(bounds, { padding: [50, 50] });
        }
    }

    // Fetch recent global FIRMS fires (disabled UI preload)
    async function fetchRecentFires() {
        return; // No-op to avoid showing preload summary
    }

    // Fetch and display live wildfires for the combined map
    async function fetchLiveWildfires() {
        const mapContainer = document.getElementById('combinedMapContainer');
        if (mapContainer) mapContainer.style.display = 'block';
        combinedStatus.fire = 'Loading live wildfire data...';
        updateCombinedStatus();
        ensureCombinedMap();
        
        try {
            let fires = [];
            let dataSource = 'ArcGIS';
            
            try {
                const controller = new AbortController();
                const timeoutId = setTimeout(() => controller.abort(), 30000);
                const arcgisResp = await fetch('/api/arcgis/fires?days=30&hotspots=true', {
                    signal: controller.signal
                });
                clearTimeout(timeoutId);
                
                if (arcgisResp.ok) {
                    const arcgisJson = await arcgisResp.json();
                    if (arcgisJson.success && arcgisJson.data && arcgisJson.data.fires) {
                        fires = arcgisJson.data.fires;
                        fires = fires.filter(fire => 
                            fire && 
                            typeof fire.lat === 'number' && 
                            typeof fire.lon === 'number' &&
                            !isNaN(fire.lat) && 
                            !isNaN(fire.lon) &&
                            fire.lat >= -90 && fire.lat <= 90 &&
                            fire.lon >= -180 && fire.lon <= 180
                        );
                        dataSource = arcgisJson.data.sources ? arcgisJson.data.sources.join(', ') : 'ArcGIS';
                        console.log(`✅ Loaded ${fires.length} valid fires from ArcGIS (filtered invalid coordinates)`);
                    }
                }
            } catch (arcgisErr) {
                if (arcgisErr.name === 'AbortError') {
                    console.warn('⚠️ ArcGIS fetch timed out after 30s, trying FIRMS...');
                } else {
                    console.warn('⚠️ ArcGIS fetch failed, trying FIRMS:', arcgisErr);
                }
            }
            
            if (fires.length === 0) {
                try {
                    const firmsResp = await fetch('/api/firms/recent?days=7&max=2000');
                    if (firmsResp.ok) {
                        const firmsJson = await firmsResp.json();
                        if (firmsJson.success && firmsJson.data && firmsJson.data.fires) {
                            fires = firmsJson.data.fires;
                            dataSource = 'NASA FIRMS';
                            console.log(`✅ Loaded ${fires.length} fires from FIRMS`);
                        }
                    }
                } catch (firmsErr) {
                    console.error('❌ FIRMS fetch also failed:', firmsErr);
                }
            }
            
            if (fires && fires.length > 0) {
                firmsCurrentFires = fires.length > 2000
                    ? fires.sort((a, b) => (b.frp || 0) - (a.frp || 0)).slice(0, 2000)
                    : fires;
                combinedStatus.fire = `${firmsCurrentFires.length} active wildfires from ${dataSource}`;
                updateCombinedStatus();
                updateFirmsView(firmsCurrentView);
            } else {
                combinedStatus.fire = 'No recent wildfire data available.';
                updateCombinedStatus();
                removeOverlay('Fire Clusters');
                removeOverlay('Fire Heat');
                rebuildLayerControl();
            }
        } catch (err) {
            console.error('❌ Error fetching live wildfires:', err);
            combinedStatus.fire = 'Unable to load wildfire data.';
            updateCombinedStatus();
        }
    }

    function getThreatColor(level) {
        const colors = {
            'critical': 'threat-critical',
            'severe': 'threat-severe',
            'moderate': 'threat-moderate',
            'minor': 'threat-minor',
            'none': 'threat-none'
        };
        return colors[level] || 'threat-none';
    }

    function getThreatEmoji(level) {
        const emojis = {
            'critical': '🔴',
            'severe': '🟠',
            'moderate': '🟡',
            'minor': '🟢',
            'none': '✅'
        };
        return emojis[level] || '✅';
    }

    function getConfidenceColor(level) {
        const colors = {
            'high': '#FF0000',
            'nominal': '#FFA500',
            'low': '#FFFF00'
        };
        return colors[level] || '#FFFF00';
    }

    // Map toggle controls
    const fireToggleBtn = document.getElementById('fireLayerToggleBtn');
    if (fireToggleBtn) {
        fireToggleBtn.addEventListener('click', function() {
            firmsCurrentView = firmsCurrentView === 'cluster' ? 'heat' : 'cluster';
            updateFirmsView(firmsCurrentView);
            fireToggleBtn.classList.toggle('active', firmsCurrentView === 'heat');
        });
    }

    const combinedRefreshBtn = document.getElementById('combinedRefreshBtn');
    if (combinedRefreshBtn) {
        combinedRefreshBtn.addEventListener('click', function() {
            combinedRefreshBtn.disabled = true;
            combinedRefreshBtn.innerHTML = '<span>⏳</span> Loading...';
            fetchLiveWildfires().finally(() => {
                combinedRefreshBtn.disabled = false;
                combinedRefreshBtn.innerHTML = '<span>🔄</span> Refresh';
            });
        });
    }

    // Initialize combined map layers on page load
    try {
        ensureCombinedMap();
        fetchLiveWildfires();

        // Auto-refresh live wildfire data every 10 minutes.
        setInterval(() => {
            console.log('Auto-refreshing live wildfire data...');
            fetchLiveWildfires();
        }, 10 * 60 * 1000);
    } catch (e) {
        console.warn('Failed to initialize combined map:', e);
    }

});
