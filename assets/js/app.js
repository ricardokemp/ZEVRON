(() => {
  'use strict';

  const root = document.documentElement;
  const toast = document.getElementById('toast');
  let toastTimer;
  let activeLocation = { latitude: -23.4543, longitude: -46.5337, label: 'Guarulhos, SP' };
  let lastWeather = null;

  const showToast = (message) => {
    toast.textContent = message;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), 3200);
  };
  const setText = (id, value) => {
    const element = document.getElementById(id);
    if (element) element.textContent = value;
  };
  const formatNumber = (value, digits = 0) =>
    Number.isFinite(Number(value)) ? Number(value).toFixed(digits).replace('.', ',') : '--';

  const renderPositionAccuracy = (accuracy) => {
    const valueElement = document.getElementById('position-accuracy');
    if (!Number.isFinite(accuracy) || accuracy <= 0) {
      setText('position-accuracy', 'N/D');
      setText('position-detail', 'Precisão não informada pelo dispositivo');
      if (valueElement) delete valueElement.dataset.level;
      return;
    }

    let level;
    let description;
    if (accuracy <= 5) {
      level = 'high';
      description = 'Alta precisão posicional';
    } else if (accuracy <= 15) {
      level = 'moderate';
      description = 'Precisão posicional moderada';
    } else {
      level = 'low';
      description = 'Precisão posicional reduzida';
    }

    setText('position-accuracy', '±' + formatNumber(accuracy, 0) + ' m');
    setText('position-detail', description + ', estimativa do navegador');
    if (valueElement) valueElement.dataset.level = level;
  };

  const renderKp = async () => {
    const valueTargets = ['kp-tile-value', 'kp-value'];
    const detailTargets = ['kp-tile-detail', 'kp-description'];
    try {
      const response = await fetch('https://services.swpc.noaa.gov/products/noaa-planetary-k-index.json', {
        headers: { Accept: 'application/json' },
        cache: 'no-store'
      });
      if (!response.ok) throw new Error('NOAA SWPC HTTP ' + response.status);
      const payload = await response.json();
      let records = [];
      if (Array.isArray(payload) && Array.isArray(payload[0])) {
        const headers = payload[0];
        records = payload.slice(1).map((row) => Object.fromEntries(headers.map((key, index) => [key, row[index]])));
      } else if (Array.isArray(payload)) {
        records = payload;
      }
      const latest = records.map((item) => ({
        time: item.time_tag || item.time || item.observedAt,
        kp: Number(item.Kp ?? item.kp ?? item.KP)
      })).filter((item) => item.time && Number.isFinite(item.kp))
        .sort((a, b) => new Date(b.time) - new Date(a.time))[0];
      if (!latest) throw new Error('A NOAA não retornou um registro Kp válido.');
      const kp = latest.kp;
      const kpLabel = formatNumber(kp, 2).replace(/,?0+$/, '').replace(/,$/, '');
      const state = kp >= 5 ? 'Atividade geomagnética elevada' : 'Sem tempestade geomagnética (Kp < 5)';
      valueTargets.forEach((id) => setText(id, kpLabel));
      detailTargets.forEach((id) => setText(id, state));
      setText('kp-updated', 'Período iniciado em ' + new Intl.DateTimeFormat('pt-BR', {
        dateStyle: 'short', timeStyle: 'short', timeZone: 'UTC'
      }).format(new Date(latest.time + (latest.time.endsWith('Z') ? '' : 'Z'))) + ' UTC');
      const tile = document.querySelector('.tile-kp .tile-value');
      if (tile) tile.dataset.level = kp >= 5 ? 'elevated' : 'quiet';
    } catch (error) {
      valueTargets.forEach((id) => setText(id, 'N/D'));
      detailTargets.forEach((id) => setText(id, 'Dados NOAA indisponíveis'));
      setText('kp-updated', 'Não foi possível atualizar o índice geomagnético.');
    }
  };

  const savedTheme = localStorage.getItem('zevron-flight-theme');
  if (savedTheme === 'light' || savedTheme === 'dark') root.dataset.theme = savedTheme;
  const themeButton = document.getElementById('theme-toggle');
  const updateThemeButton = () => {
    const light = root.dataset.theme === 'light';
    themeButton.textContent = light ? '☾' : '☼';
    themeButton.setAttribute('aria-label', light ? 'Ativar tema escuro' : 'Ativar tema claro');
    document.querySelector('meta[name="theme-color"]').content = light ? '#e9eef4' : '#101722';
  };
  themeButton.addEventListener('click', () => {
    root.dataset.theme = root.dataset.theme === 'light' ? 'dark' : 'light';
    localStorage.setItem('zevron-flight-theme', root.dataset.theme);
    updateThemeButton();
  });
  updateThemeButton();

  const updateClock = () => {
    const now = new Date();
    setText('clock', new Intl.DateTimeFormat('pt-BR', {
      hour: '2-digit', minute: '2-digit', second: '2-digit'
    }).format(now));
    setText('today-date', new Intl.DateTimeFormat('pt-BR', {
      weekday: 'long', day: '2-digit', month: 'long', year: 'numeric'
    }).format(now));
  };
  updateClock();
  setInterval(updateClock, 1000);

  const sidebar = document.getElementById('sidebar');
  document.getElementById('menu-toggle').addEventListener('click', () => sidebar.classList.toggle('open'));
  document.addEventListener('click', (event) => {
    if (window.innerWidth <= 820 && sidebar.classList.contains('open') &&
        !sidebar.contains(event.target) && !event.target.closest('#menu-toggle')) {
      sidebar.classList.remove('open');
    }
  });
  const sectionViews = {
    dashboard: document.getElementById('dashboard-view'),
    missions: document.getElementById('mission-view'),
    weather: document.getElementById('weather-view'),
    airspace: document.getElementById('airspace-view'),
    proximity: document.getElementById('proximity-view'),
    fleet: document.getElementById('fleet-view'),
    logbook: document.getElementById('logbook-view')
  };
  let missionMap=null, airspaceMap=null, proximityMap=null, proximityMarker=null, proximityLayers=[], proximityPoint={latitude:activeLocation.latitude,longitude:activeLocation.longitude}, missionPolygon=null, missionMarkers=[], drawingMission=false, missionVertices=[];
  const showSection = (section) => {
    Object.entries(sectionViews).forEach(([key,view])=>{if(view)view.hidden=key!==section;});
    document.querySelectorAll('.nav-item').forEach(item=>item.classList.toggle('active',item.dataset.section===section));
    const labels={dashboard:'Condições de voo',missions:'Planejamento de missão',weather:'Meteorologia avançada',airspace:'Inteligência de espaço aéreo',proximity:'Análise de proximidade',fleet:'Minha frota',logbook:'Diário de voo'};
    const title=document.querySelector('.breadcrumb strong');if(title)title.textContent=labels[section]||'Operações';
    if(window.innerWidth<=820)sidebar.classList.remove('open');
    if(section==='missions')initMissionMap();
    if(section==='airspace')initAirspaceMap();
    if(section==='proximity')initProximityMap();
    window.scrollTo({top:0,behavior:'smooth'});
  };
  document.querySelectorAll('.nav-item').forEach(button=>button.addEventListener('click',()=>showSection(button.dataset.section)));
  document.getElementById('mission-back')?.addEventListener('click',()=>showSection('dashboard'));


  const weatherCode = (code) => {
    if (code === 0) return ['☀', 'Céu limpo'];
    if ([1, 2].includes(code)) return ['⛅', 'Parcialmente nublado'];
    if (code === 3) return ['☁', 'Nublado'];
    if ([45, 48].includes(code)) return ['〰', 'Neblina'];
    if ([51, 53, 55, 56, 57].includes(code)) return ['☂', 'Garoa'];
    if ([61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return ['🌧', 'Chuva'];
    if ([71, 73, 75, 77, 85, 86].includes(code)) return ['❄', 'Neve'];
    if ([95, 96, 99].includes(code)) return ['⛈', 'Trovoada'];
    return ['◌', 'Condição indisponível'];
  };

  const updateWindBar = (height, value) => {
    setText('wind-' + height, formatNumber(value));
    const bar = document.getElementById('wind-bar-' + height);
    if (bar) bar.style.width = Number.isFinite(Number(value)) ? Math.min(100, Math.max(0, Number(value) / 40 * 100)) + '%' : '0%';
  };

  const renderGenericAssessment = (current, hourly, index) => {
    const badge = document.getElementById('assessment-status');
    const summary = document.getElementById('assessment-summary');
    const findings = document.getElementById('assessment-findings');
    const alert = document.getElementById('flight-alert');
    if (!badge || !summary || !findings) return;

    const levels = { favorable: 0, attention: 1, adverse: 2 };
    const checks = [];
    const addCheck = (label, value, unit, thresholds, detail) => {
      const number = Number(value);
      if (!Number.isFinite(number)) {
        checks.push({ label, status: 'unknown', text: label + ': dado indisponível.' });
        return;
      }
      let status = number < thresholds.attention ? 'favorable' : number <= thresholds.adverse ? 'attention' : 'adverse';
      checks.push({
        label, status,
        text: label + ': ' + formatNumber(number, number % 1 ? 1 : 0) + ' ' + unit + '. ' + detail
      });
    };

    addCheck('Vento sustentado a 10 m', current.wind_speed_10m, 'km/h',
      { attention: 20, adverse: 30 }, 'Referência inicial: atenção a partir de 20 km/h e faixa desfavorável acima de 30 km/h.');
    addCheck('Rajadas a 10 m', current.wind_gusts_10m, 'km/h',
      { attention: 30, adverse: 40 }, 'Rajadas podem afetar estabilidade; referência inicial de triagem, não limite de aeronave.');
    addCheck('Probabilidade de precipitação', hourly.precipitation_probability?.[index], '%',
      { attention: 20, adverse: 50 }, 'Probabilidade horária; não representa certeza de chuva no ponto exato.');
    const rain = Number(current.precipitation);
    if (Number.isFinite(rain)) {
      const rainStatus = rain > 1 ? 'adverse' : rain > 0 ? 'attention' : 'favorable';
      checks.push({ label: 'Precipitação observada/modelada', status: rainStatus,
        text: 'Precipitação: ' + formatNumber(rain, 1) + ' mm. ' +
          (rain > 1 ? 'Volume relevante nesta hora.' : rain > 0 ? 'Há precipitação indicada.' : 'Sem precipitação indicada no momento.') });
    } else {
      checks.push({ label: 'Precipitação', status: 'unknown', text: 'Precipitação: dado indisponível.' });
    }

    const valid = checks.filter(item => item.status !== 'unknown');
    const worst = valid.reduce((level, item) => Math.max(level, levels[item.status]), 0);
    const missing = checks.some(item => item.status === 'unknown');
    let overall = valid.length === 0 ? 'unknown' : worst === 2 ? 'adverse' : worst === 1 ? 'attention' : 'favorable';
    const labels = {
      favorable: ['CONDIÇÕES METEOROLÓGICAS SEM ALERTAS NOS CRITÉRIOS AVALIADOS', 'Os parâmetros avaliados estão dentro das faixas genéricas de triagem. Isso não significa que o voo esteja seguro ou autorizado.'],
      attention: ['ATENÇÃO ÀS CONDIÇÕES METEOROLÓGICAS', 'Um ou mais parâmetros atingiram faixas de atenção. Revise o local, a missão e as limitações específicas da aeronave.'],
      adverse: ['CONDIÇÕES METEOROLÓGICAS DESFAVORÁVEIS', 'Pelo menos um parâmetro ultrapassou a faixa de referência desfavorável. Considere adiar a operação e reavalie as condições.'],
      unknown: ['AVALIAÇÃO INDISPONÍVEL', 'Não há dados suficientes para classificar as condições meteorológicas.']
    };
    badge.className = 'assessment-badge assessment-' + overall;
    badge.textContent = overall === 'favorable' ? 'SEM ALERTAS' : overall === 'attention' ? 'ATENÇÃO' : overall === 'adverse' ? 'DESFAVORÁVEL' : 'SEM DADOS';
    summary.className = 'assessment-summary ' + overall;
    summary.replaceChildren();
    const title = document.createElement('strong');
    title.textContent = labels[overall][0];
    const description = document.createElement('span');
    description.textContent = labels[overall][1] + (missing ? ' Alguns indicadores não puderam ser avaliados.' : '');
    summary.append(title, description);

    findings.replaceChildren();
    checks.forEach((item) => {
      const row = document.createElement('div');
      row.className = 'assessment-finding';
      const dot = document.createElement('i');
      dot.className = 'finding-dot ' + item.status;
      const text = document.createElement('span');
      text.textContent = item.text;
      row.append(dot, text);
      findings.append(row);
    });

    if (alert) {
      const alertTitle = alert.querySelector('strong');
      const alertText = alert.querySelector('span:last-child');
      if (alertTitle) alertTitle.textContent = overall === 'favorable' ? 'SEM ALERTAS NOS CRITÉRIOS GENÉRICOS' : overall === 'attention' ? 'ATENÇÃO ÀS CONDIÇÕES METEOROLÓGICAS' : overall === 'adverse' ? 'CONDIÇÕES METEOROLÓGICAS DESFAVORÁVEIS' : 'AVALIAÇÃO OPERACIONAL PENDENTE';
      if (alertText) alertText.textContent = overall === 'favorable' ? 'Isso não representa declaração de voo seguro ou autorizado.' : labels[overall][1];
      alert.dataset.level = overall;
    }
  };

  const renderTwelveHourOutlook = (hourly, startIndex) => {
    const timeline = document.getElementById('window-timeline');
    const overview = document.getElementById('window-overview');
    if (!timeline || !overview) return;
    const hours = [];
    const severity = { favorable: 0, attention: 1, adverse: 2 };
    const label = { favorable: 'MENOS ALERTAS', attention: 'ATENÇÃO', adverse: 'DESFAVORÁVEL', unknown: 'SEM DADOS' };
    const count = Math.min(12, hourly.time?.length - startIndex || 0);

    for (let offset = 0; offset < count; offset++) {
      const i = startIndex + offset;
      const wind = Number(hourly.wind_speed_10m?.[i]);
      const gust = Number(hourly.wind_gusts_10m?.[i]);
      const rainChance = Number(hourly.precipitation_probability?.[i]);
      const precipitation = Number(hourly.precipitation?.[i]);
      const checks = [];
      if (Number.isFinite(wind)) checks.push(wind < 20 ? 'favorable' : wind <= 30 ? 'attention' : 'adverse');
      if (Number.isFinite(gust)) checks.push(gust < 30 ? 'favorable' : gust <= 40 ? 'attention' : 'adverse');
      if (Number.isFinite(rainChance)) checks.push(rainChance < 20 ? 'favorable' : rainChance <= 50 ? 'attention' : 'adverse');
      if (Number.isFinite(precipitation)) checks.push(precipitation <= 0 ? 'favorable' : precipitation <= 1 ? 'attention' : 'adverse');
      const status = checks.length ? checks.reduce((worst, item) => severity[item] > severity[worst] ? item : worst, 'favorable') : 'unknown';
      hours.push({ index: i, time: hourly.time[i], status, wind, gust, rainChance, precipitation, weatherCode: hourly.weather_code?.[i], temperature: hourly.temperature_2m?.[i], score: checks.length ? checks.reduce((sum, item) => sum + severity[item], 0) / checks.length : Infinity });
    }

    timeline.replaceChildren();
    if (!hours.length) {
      timeline.innerHTML = '<div class="window-empty">Não há dados suficientes para as próximas horas.</div>';
      overview.className = 'window-overview unknown';
      overview.replaceChildren();
      const title = document.createElement('strong'); title.textContent = 'Tendência indisponível';
      const detail = document.createElement('span'); detail.textContent = 'A previsão horária não retornou dados para o período solicitado.';
      overview.append(title, detail);
      return;
    }

    const valid = hours.filter(hour => Number.isFinite(hour.score));
    const best = valid.length ? valid.reduce((a, b) => b.score < a.score ? b : a) : null;
    const bestEnd = best ? hours.filter(hour => hour.status === best.status && hour.score === best.score).slice(0, 1)[0] : null;
    overview.className = 'window-overview ' + (best ? best.status : 'unknown');
    overview.replaceChildren();
    const title = document.createElement('strong');
    title.textContent = best ? 'Menor nível de alertas encontrado: ' + best.time.slice(11,16) : 'Tendência meteorológica indisponível';
    const detail = document.createElement('span');
    detail.textContent = best
      ? 'Nesta hora, os critérios disponíveis apresentam a menor pontuação relativa de alertas dentro das próximas 12 horas. Isso não indica condição segura para voar.'
      : 'Não há dados suficientes para comparar as condições do período.';
    overview.append(title, detail);

    hours.forEach(hour => {
      const card = document.createElement('div');
      card.className = 'window-hour' + (best && hour.index === best.index ? ' is-lowest' : '');
      const time = document.createElement('time'); time.textContent = hour.time.slice(11,16);
      const icon = document.createElement('span'); icon.className = 'hour-weather'; icon.textContent = weatherCode(hour.weatherCode)[0];
      const temp = document.createElement('strong'); temp.textContent = formatNumber(hour.temperature) + '°C';
      const wind = document.createElement('small'); wind.textContent = 'Vento ' + formatNumber(hour.wind) + ' km/h';
      const gust = document.createElement('small'); gust.textContent = 'Raj. ' + formatNumber(hour.gust) + ' km/h';
      const rain = document.createElement('small'); rain.textContent = 'Chuva ' + formatNumber(hour.rainChance) + '%';
      const state = document.createElement('span'); state.className = 'window-state ' + hour.status; state.textContent = label[hour.status];
      card.append(time, icon, temp, wind, gust, rain, state);
      timeline.append(card);
    });
  };

  const renderWeather = (data) => {
    if (!data || !data.current || !data.hourly) throw new Error('A resposta meteorológica veio incompleta.');
    lastWeather = data;
    const current = data.current;
    const hourly = data.hourly;
    const currentTime = current.time || new Date().toISOString().slice(0, 16);
    let index = hourly.time.findIndex((time) => time >= currentTime);
    if (index < 0) index = 0;

    setText('wind-speed', formatNumber(current.wind_speed_10m) + ' km/h');
    setText('wind-gust', formatNumber(current.wind_gusts_10m) + ' km/h');
    setText('temperature', formatNumber(current.temperature_2m) + '°C');
    setText('temperature-secondary', formatNumber(current.temperature_2m) + ' °C');
    setText('cloud-cover', formatNumber(current.cloud_cover) + '%');
    setText('visibility', Number.isFinite(Number(current.visibility)) ? formatNumber(hourly.visibility?.[index] / 1000, 1) + ' km' : '-- km');
    setText('current-weather-label', weatherCode(current.weather_code)[1]);
    setText('current-weather-icon', weatherCode(current.weather_code)[0]);
    setText('current-weather-detail', 'Sensação térmica de ' + formatNumber(current.apparent_temperature) + ' °C, umidade de ' + formatNumber(current.relative_humidity_2m) + '%.');
    const direction = Number(current.wind_direction_10m);
    const compass = document.getElementById('wind-compass');
    if (Number.isFinite(direction) && compass) compass.style.transform = 'rotate(' + direction + 'deg)';
    setText('wind-direction', Number.isFinite(direction) ? direction.toFixed(0) + '° ' + (['N','NE','L','SE','S','SO','O','NO'][Math.round(direction / 45) % 8]) : '--');
    if (compass) compass.textContent = '➤';
    const rainBar = document.getElementById('rain-progress'); if (rainBar) rainBar.style.width = Math.max(0, Math.min(100, Number(hourly.precipitation_probability[index]) || 0)) + '%';
    const cloudBar = document.getElementById('cloud-progress'); if (cloudBar) cloudBar.style.width = Math.max(0, Math.min(100, Number(current.cloud_cover) || 0)) + '%';
    const visibilityBar = document.getElementById('visibility-progress'); if (visibilityBar) visibilityBar.style.width = Math.max(0, Math.min(100, (Number(current.visibility) || 0) / 10000 * 100)) + '%';
    setText('feels-like', 'Sensação térmica: ' + formatNumber(current.apparent_temperature) + ' °C');
    setText('humidity', 'Umidade ' + formatNumber(current.relative_humidity_2m) + '%');
    setText('rain-probability', formatNumber(hourly.precipitation_probability[index]) + '%');
    setText('precipitation', formatNumber(current.precipitation, 1) + ' mm precipitação');
    const adv=(id,value)=>setText(id,value);
    adv('adv-wind-10',formatNumber(current.wind_speed_10m)+' km/h');
    adv('adv-dir-10','Direção '+formatNumber(current.wind_direction_10m)+'°');
    adv('adv-wind-80',formatNumber(hourly.wind_speed_80m?.[index])+' km/h');
    adv('adv-dir-80','Direção '+formatNumber(hourly.wind_direction_80m?.[index])+'°');
    adv('adv-wind-120',formatNumber(hourly.wind_speed_120m?.[index])+' km/h');
    adv('adv-dir-120','Direção '+formatNumber(hourly.wind_direction_120m?.[index])+'°');
    adv('adv-gust',formatNumber(current.wind_gusts_10m)+' km/h');
    adv('adv-rain',formatNumber(current.precipitation,1)+' mm');
    adv('adv-rain-prob','Probabilidade '+formatNumber(hourly.precipitation_probability?.[index])+'%');
    adv('adv-visibility',Number.isFinite(Number(hourly.visibility?.[index]))?formatNumber(hourly.visibility[index]/1000,1)+' km':'N/D');
    adv('adv-cloud',formatNumber(current.cloud_cover)+'%');
    adv('adv-uv','Índice UV '+formatNumber(hourly.uv_index?.[index],1));
    adv('adv-temp',formatNumber(current.temperature_2m)+' °C');
    adv('adv-humidity','Umidade '+formatNumber(current.relative_humidity_2m)+'%');
    renderWeatherSnapshots();
    renderGenericAssessment(current, hourly, index);
    renderTwelveHourOutlook(hourly, index);

    updateWindBar(10, current.wind_speed_10m);
    updateWindBar(80, hourly.wind_speed_80m?.[index]);
    updateWindBar(120, hourly.wind_speed_120m?.[index]);

    const forecast = document.getElementById('hourly-forecast');
    forecast.replaceChildren();
    let shown = 0;
    for (let i = index; i < hourly.time.length && shown < 6; i++) {
      if (i > index && !hourly.time[i].endsWith(':00')) continue;
      const [symbol] = weatherCode(hourly.weather_code[i]);
      const time = i === index ? 'AGORA' : hourly.time[i].slice(11, 16);
      const item = document.createElement('div');
      const label = document.createElement('small');
      label.textContent = time;
      const icon = document.createElement('span');
      icon.className = 'weather-symbol';
      icon.textContent = symbol;
      icon.setAttribute('aria-hidden', 'true');
      const temperature = document.createElement('strong');
      temperature.textContent = formatNumber(hourly.temperature_2m[i]) + '°';
      const wind = document.createElement('small');
      wind.textContent = formatNumber(hourly.wind_speed_10m[i]) + ' km/h';
      item.append(label, icon, temperature, wind);
      forecast.append(item);
      shown++;
    }

    setText('weather-location', activeLocation.label);
    setText('location-label', activeLocation.label);
    setText('weather-status', 'DADOS ATUALIZADOS');
    setText('forecast-updated', 'ATUALIZADO ' + new Intl.DateTimeFormat('pt-BR', {
      hour: '2-digit', minute: '2-digit'
    }).format(new Date()));
    setText('hourly-forecast-status', 'PRÓXIMAS HORAS');
    const notice = document.getElementById('weather-notice');
    if (notice) notice.innerHTML = '<strong>Dados meteorológicos reais conectados.</strong> Previsões são estimativas de modelos e podem divergir das condições locais. Não substituem avaliação do local, regras aeronáuticas, NOTAM ou limites do fabricante, nem autorizam um voo.';
  };

  const loadWeather = async () => {
    setText('weather-status', 'ATUALIZANDO');
    setText('forecast-updated', 'CONSULTANDO PREVISÃO');
    const params = new URLSearchParams({
      latitude: activeLocation.latitude,
      longitude: activeLocation.longitude,
      current: 'temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,cloud_cover,wind_speed_10m,wind_direction_10m,wind_gusts_10m',
      hourly: 'temperature_2m,relative_humidity_2m,precipitation_probability,precipitation,weather_code,cloud_cover,visibility,uv_index,wind_speed_10m,wind_direction_10m,wind_gusts_10m,wind_speed_80m,wind_direction_80m,wind_speed_120m,wind_direction_120m',
      daily: 'sunrise,sunset',
      forecast_days: '2',
      timezone: 'America/Sao_Paulo',
      wind_speed_unit: 'kmh'
    });
    try {
      const response = await fetch('https://api.open-meteo.com/v1/forecast?' + params.toString(), {
        headers: { Accept: 'application/json' },
        cache: 'no-store'
      });
      if (!response.ok) throw new Error('Serviço meteorológico respondeu com HTTP ' + response.status + '.');
      const data = await response.json();
      renderWeather(data);
      const fmtSun = (value) => value && value[0] ? value[0].slice(11,16) : '--:--';
      setText('sunrise', 'Nascer ' + fmtSun(data.daily?.sunrise));
      setText('sunset', 'Pôr ' + fmtSun(data.daily?.sunset));
    } catch (error) {
      setText('weather-status', 'SEM CONEXÃO');
      setText('forecast-updated', 'DADOS INDISPONÍVEIS');
      const notice = document.getElementById('weather-notice');
      notice.innerHTML = '<strong>Não foi possível atualizar a meteorologia.</strong> Verifique sua conexão e tente novamente. Nenhum valor demonstrativo será exibido como se fosse real.';
      showToast(error.message || 'Falha ao consultar a previsão meteorológica.');
    }
  };

  document.getElementById('locate-button').addEventListener('click', () => {
    const label = document.getElementById('location-label');
    if (!('geolocation' in navigator)) {
      showToast('Geolocalização não disponível neste navegador.');
      return;
    }
    label.textContent = 'Obtendo localização...';
    navigator.geolocation.getCurrentPosition(({ coords }) => {
      renderPositionAccuracy(coords.accuracy);
      activeLocation = {
        latitude: coords.latitude,
        longitude: coords.longitude,
        label: coords.latitude.toFixed(4) + ', ' + coords.longitude.toFixed(4)
      };
      label.textContent = 'Localização atualizada';
      setText('weather-location', 'Buscando previsão para sua localização...');
      updateAirspaceLocation(true);
      loadWeather();
    }, (error) => {
      label.textContent = 'Minha localização';
      renderPositionAccuracy(NaN);
      const messages = {
        1: 'Permita o acesso à localização no navegador.',
        2: 'Não foi possível determinar sua localização.',
        3: 'A solicitação de localização expirou.'
      };
      showToast(messages[error.code] || 'Não foi possível obter sua localização.');
    }, { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 });
  });

    document.getElementById('fleet-config-button')?.addEventListener('click', () => showSection('fleet'));
  document.getElementById('drone-select').addEventListener('change', (event) => {
    if (event.target.value !== 'generic') { document.getElementById('fleet-name').value = event.target.selectedOptions[0].textContent; showSection('fleet'); showToast('Modelo selecionado. Complete os dados operacionais da sua aeronave.'); }
  });


  // Módulos operacionais, armazenamento local sem backend.
  const store={get(key){try{return JSON.parse(localStorage.getItem('zevron-'+key)||'[]');}catch(_){return[];}},set(key,value){try{localStorage.setItem('zevron-'+key,JSON.stringify(value));return true;}catch(_){showToast('Armazenamento local indisponível ou cheio.');return false;}}};
  const fmtMission=(v,d=0)=>Number(v).toLocaleString('pt-BR',{minimumFractionDigits:d,maximumFractionDigits:d});
  let latestMissionPlan=null;
  const missionInputIds=['mission-name','mission-length','mission-width','mission-altitude','mission-speed','mission-spacing','mission-photo-interval','mission-battery','mission-reserve'];
  const missionNumber=id=>Number(document.getElementById(id)?.value);
  const mapDistance=(a,b)=>{const R=6371000,p1=a[0]*Math.PI/180,p2=b[0]*Math.PI/180,dp=(b[0]-a[0])*Math.PI/180,dl=(b[1]-a[1])*Math.PI/180;const h=Math.sin(dp/2)**2+Math.cos(p1)*Math.cos(p2)*Math.sin(dl/2)**2;return 2*R*Math.asin(Math.sqrt(h));};
  const polygonArea=(points)=>{if(points.length<3)return 0;const lat0=points.reduce((s,p)=>s+p[0],0)/points.length,scale=111320*Math.cos(lat0*Math.PI/180),xy=points.map(p=>[p[1]*scale,p[0]*111320]);let sum=0;for(let i=0;i<xy.length;i++){const a=xy[i],b=xy[(i+1)%xy.length];sum+=a[0]*b[1]-b[0]*a[1];}return Math.abs(sum/2);};
  const initMissionMap=()=>{
    const el=document.getElementById('mission-map');if(!el||missionMap||!window.L)return;
    missionMap=L.map(el).setView([activeLocation.latitude,activeLocation.longitude],15);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© OpenStreetMap contributors'}).addTo(missionMap);
    missionMap.on('click',e=>{if(!drawingMission)return;missionVertices.push([e.latlng.lat,e.latlng.lng]);const marker=L.circleMarker(e.latlng,{radius:5,color:'#32a6ff'}).addTo(missionMap);missionMarkers.push(marker);if(missionPolygon)missionMap.removeLayer(missionPolygon);if(missionVertices.length>=3)missionPolygon=L.polygon(missionVertices,{color:'#32a6ff',fillOpacity:.12}).addTo(missionMap);setText('mission-map-note',missionVertices.length+' vértice(s) adicionados.');});
    setTimeout(()=>missionMap.invalidateSize(),150);
  };
  document.getElementById('map-draw-start')?.addEventListener('click',()=>{initMissionMap();drawingMission=true;missionVertices=[];missionMarkers.forEach(m=>missionMap.removeLayer(m));missionMarkers=[];if(missionPolygon)missionMap.removeLayer(missionPolygon);missionPolygon=null;showToast('Toque no mapa para adicionar os vértices da área.');});
  document.getElementById('map-draw-finish')?.addEventListener('click',()=>{drawingMission=false;if(missionVertices.length<3){showToast('Adicione pelo menos três pontos para fechar a área.');return;}if(missionPolygon)missionMap.removeLayer(missionPolygon);missionPolygon=L.polygon(missionVertices,{color:'#25b889',fillOpacity:.18}).addTo(missionMap);missionMap.fitBounds(missionPolygon.getBounds());const area=polygonArea(missionVertices);setText('mission-map-note','Área desenhada: aproximadamente '+fmtMission(area)+' m². Ajuste os parâmetros e calcule a missão.');document.getElementById('mission-length').value=Math.max(1,Math.round(Math.sqrt(area)));document.getElementById('mission-width').value=Math.max(1,Math.round(area/Math.max(1,Math.sqrt(area))));});
  document.getElementById('map-draw-clear')?.addEventListener('click',()=>{drawingMission=false;missionVertices=[];missionMarkers.forEach(m=>missionMap?.removeLayer(m));missionMarkers=[];if(missionPolygon)missionMap.removeLayer(missionPolygon);missionPolygon=null;setText('mission-map-note','Desenho removido.');});
  const calculateMission=()=>{
    const length=missionNumber('mission-length'),width=missionNumber('mission-width'),altitude=missionNumber('mission-altitude'),speed=missionNumber('mission-speed'),spacing=missionNumber('mission-spacing'),interval=missionNumber('mission-photo-interval'),battery=missionNumber('mission-battery'),reserve=missionNumber('mission-reserve');
    if([length,width,altitude,speed,spacing,interval,battery,reserve].some(v=>!Number.isFinite(v)||v<=0)||reserve<10||reserve>60||speed>54||altitude>500){showToast('Revise os parâmetros da missão.');return null;}
    const lines=Math.ceil(width/spacing),straight=lines*length,connectors=Math.max(0,lines-1)*spacing,distance=(straight+connectors)*1.10,speedMps=speed/3.6,duration=distance/speedMps/60,usable=battery*(1-reserve/100),photos=Math.ceil(distance/(speedMps*interval))+lines,area=length*width,margin=usable-duration;
    const plan={name:document.getElementById('mission-name').value.trim()||'Missão sem título',createdAt:new Date().toISOString(),dimensions:{length,width,area},flight:{altitude,speed,spacing,lines,estimatedDistanceMeters:distance,estimatedDurationMinutes:duration},capture:{photoIntervalSeconds:interval,estimatedPhotos:photos},battery:{nominalMinutes:battery,reservePercent:reserve,usableMinutes:usable,estimatedMarginMinutes:margin},assumptions:['Grade retangular aproximada, não rota real de navegação.','10% de acréscimo estimado para manobras.','Não inclui deslocamento, subida, retorno, pouso, vento ou contingência.']};
    latestMissionPlan=plan;setText('mission-result-title',plan.name);setText('mission-result-subtitle',fmtMission(length)+' × '+fmtMission(width)+' m • altura '+altitude+' m');setText('mission-area',fmtMission(area));setText('mission-distance',fmtMission(distance));setText('mission-duration',fmtMission(duration,1));setText('mission-photos',fmtMission(photos));setText('mission-lines',fmtMission(lines));setText('mission-usable',fmtMission(usable,1));
    const status=document.getElementById('mission-status');status.className='mission-status '+(margin<0?'adverse':margin<usable*.2?'attention':'favorable');status.querySelector('strong').textContent=margin<0?'Tempo excede a bateria útil':margin<usable*.2?'Margem de bateria limitada':'Estimativa dentro da autonomia configurada';status.querySelector('span').textContent='Margem matemática: '+fmtMission(margin,1)+' min. Não representa garantia de retorno ou autonomia real.';
    setText('mission-breakdown','Percurso estimado com '+lines+' linhas, '+fmtMission(straight)+' m em linhas e '+fmtMission(connectors)+' m em conectores, mais 10% de manobras. Não inclui deslocamento até a área, subida, descida, pouso ou retorno.');document.getElementById('mission-export').disabled=false;return plan;
  };
  const renderMissions=()=>{const list=document.getElementById('mission-saved-list');if(!list)return;const items=store.get('missions');list.replaceChildren();if(!items.length){list.textContent='Nenhum planejamento salvo.';return;}items.forEach((p,i)=>{const row=document.createElement('div');row.className='saved-mission-row';const title=document.createElement('strong');title.textContent=p.name+' • '+fmtMission(p.dimensions.area)+' m²';const load=document.createElement('button');load.className='secondary-button';load.textContent='Carregar';load.onclick=()=>{const f=p.dimensions,v=p.flight,c=p.capture,b=p.battery;const vals={'mission-name':p.name,'mission-length':f.length,'mission-width':f.width,'mission-altitude':v.altitude,'mission-speed':v.speed,'mission-spacing':v.spacing,'mission-photo-interval':c.photoIntervalSeconds,'mission-battery':b.nominalMinutes,'mission-reserve':b.reservePercent};Object.entries(vals).forEach(([id,x])=>document.getElementById(id).value=x);calculateMission();};const del=document.createElement('button');del.className='secondary-button';del.textContent='Excluir';del.onclick=()=>{const a=store.get('missions');a.splice(i,1);store.set('missions',a);renderMissions();};row.append(title,load,del);list.append(row);});};
  document.getElementById('mission-calculate')?.addEventListener('click',calculateMission);
  document.getElementById('mission-save')?.addEventListener('click',()=>{const p=calculateMission();if(!p)return;const a=store.get('missions');a.unshift(p);store.set('missions',a.slice(0,30));renderMissions();showToast('Planejamento salvo neste dispositivo.');});
  document.getElementById('mission-export')?.addEventListener('click',()=>{if(!latestMissionPlan)return;downloadFile('zevron-missao.json',JSON.stringify(latestMissionPlan,null,2),'application/json');});
  document.getElementById('mission-clear')?.addEventListener('click',()=>{missionInputIds.forEach(id=>{document.getElementById(id).value='';});latestMissionPlan=null;['mission-area','mission-distance','mission-duration','mission-photos','mission-lines','mission-usable'].forEach(id=>setText(id,'--'));setText('mission-result-title','Aguardando parâmetros');document.getElementById('mission-export').disabled=true;});
  const downloadFile=(name,content,type)=>{const url=URL.createObjectURL(new Blob([content],{type})),a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);};
  renderMissions();


  const renderWeatherSnapshots=()=>{
    const list=document.getElementById('weather-snapshot-list');if(!list)return;
    const entries=store.get('weather-snapshots');list.replaceChildren();
    if(!entries.length){list.textContent='Nenhum registro meteorológico salvo.';return;}
    entries.slice(0,12).forEach(item=>{const row=document.createElement('div');row.className='window-result';const title=document.createElement('strong');title.textContent=item.name+' • '+new Date(item.savedAt).toLocaleString('pt-BR');const detail=document.createElement('span');detail.textContent='Local '+item.location.latitude.toFixed(5)+', '+item.location.longitude.toFixed(5)+' • Vento '+item.weather.wind+' km/h • Rajadas '+item.weather.gust+' km/h • Temperatura '+item.weather.temperature+' °C • Fonte Open-Meteo';row.append(title,detail);list.append(row);});
  };
  document.getElementById('weather-snapshot-save')?.addEventListener('click',()=>{
    if(!lastWeather?.current){showToast('Atualize a previsão antes de registrar.');return;}
    const c=lastWeather.current,name=document.getElementById('weather-snapshot-name').value.trim()||'Missão sem identificação';
    const items=store.get('weather-snapshots');items.unshift({name,savedAt:new Date().toISOString(),location:{latitude:activeLocation.latitude,longitude:activeLocation.longitude},weather:{wind:Number(c.wind_speed_10m),gust:Number(c.wind_gusts_10m),temperature:Number(c.temperature_2m),precipitation:Number(c.precipitation),cloud:Number(c.cloud_cover)}});store.set('weather-snapshots',items.slice(0,100));renderWeatherSnapshots();showToast('Retrato meteorológico registrado neste dispositivo.');
  });

  const evaluateWeatherWindow=()=>{
    const results=document.getElementById('weather-window-results');if(!lastWeather?.hourly){results.textContent='Previsão indisponível. Atualize as condições de voo.';return;}
    const minutes=Number(document.getElementById('weather-duration').value),buffer=Number(document.getElementById('weather-buffer').value)||0,needed=Math.ceil((minutes+buffer*2)/60),h=lastWeather.hourly,now=lastWeather.current.time;let start=h.time.findIndex(t=>t>=now);if(start<0)start=0;const windows=[];
    for(let i=start;i+needed<=Math.min(h.time.length,start+24);i++){const slice=Array.from({length:needed},(_,k)=>i+k),checks=[];slice.forEach(k=>{const w=Number(h.wind_speed_10m?.[k]),g=Number(h.wind_gusts_10m?.[k]),r=Number(h.precipitation_probability?.[k]);if(Number.isFinite(w))checks.push(w<20?0:w<=30?1:2);if(Number.isFinite(g))checks.push(g<30?0:g<=40?1:2);if(Number.isFinite(r))checks.push(r<20?0:r<=50?1:2);});windows.push({time:h.time[i],score:checks.length?Math.max(...checks):3,coverage:checks.length});}
    results.replaceChildren();windows.sort((a,b)=>a.score-b.score||a.time.localeCompare(b.time)).slice(0,8).forEach((w)=>{const row=document.createElement('div');row.className='window-result '+(w.score===0?'favorable':w.score===1?'attention':'adverse');const strong=document.createElement('strong');strong.textContent=new Date(w.time).toLocaleString('pt-BR',{weekday:'short',hour:'2-digit',minute:'2-digit'});const span=document.createElement('span');span.textContent=(w.score===0?'Menos alertas':w.score===1?'Atenção':'Desfavorável ou dados insuficientes')+' • '+minutes+' min de missão + '+buffer+' min de margem em cada extremidade';row.append(strong,span);results.append(row);});
    if(!windows.length)results.textContent='Não há dados suficientes para formar janelas contínuas com essa duração.';
  };
  document.getElementById('weather-window-calc')?.addEventListener('click',evaluateWeatherWindow);

  const renderFleet=()=>{const list=document.getElementById('fleet-list');if(!list)return;const items=store.get('fleet');list.replaceChildren();if(!items.length){list.textContent='Nenhuma aeronave cadastrada.';return;}items.forEach((f,i)=>{const row=document.createElement('div');row.className='window-result';const title=document.createElement('strong');title.textContent=f.name+' ('+f.maker+')';const detail=document.createElement('span');const lim=f.limits||{};detail.textContent='Autonomia observada: '+f.endurance+' min • Vento: '+(lim.wind??'N/D')+' km/h • Rajada: '+(lim.gust??'N/D')+' km/h • Temperatura: '+(lim.temperatureMin??'N/D')+' a '+(lim.temperatureMax??'N/D')+' °C • Fonte: '+(lim.source||'Não informada')+' • '+(f.serial||'Sem identificação')+' • '+(f.maintenance||'Sem observações');const del=document.createElement('button');del.className='secondary-button';del.textContent='Excluir';del.onclick=()=>{const a=store.get('fleet');a.splice(i,1);store.set('fleet',a);renderFleet();};row.append(title,detail,del);list.append(row);});};
  document.getElementById('fleet-add')?.addEventListener('click',()=>{const name=document.getElementById('fleet-name').value.trim(),maker=document.getElementById('fleet-maker').value.trim(),endurance=Number(document.getElementById('fleet-endurance').value);if(!name||!maker||!Number.isFinite(endurance)||endurance<=0){showToast('Informe modelo, fabricante e autonomia válida.');return;}const a=store.get('fleet');const optionalNumber=id=>{const raw=document.getElementById(id).value;return raw===''?null:Number(raw);};const profile={name,maker,endurance,serial:document.getElementById('fleet-serial').value.trim(),maintenance:document.getElementById('fleet-maintenance').value.trim(),limits:{wind:optionalNumber('fleet-wind-limit'),gust:optionalNumber('fleet-gust-limit'),temperatureMin:optionalNumber('fleet-temp-min'),temperatureMax:optionalNumber('fleet-temp-max'),source:document.getElementById('fleet-limit-source').value.trim()},createdAt:new Date().toISOString()};a.push(profile);store.set('fleet',a);renderFleet();showToast('Aeronave cadastrada localmente.');});
  renderFleet();
  const renderLog=()=>{const list=document.getElementById('log-list');if(!list)return;const a=store.get('logbook');list.replaceChildren();if(!a.length){list.textContent='Nenhum voo registrado.';return;}a.slice().reverse().forEach(item=>{const row=document.createElement('div');row.className='window-result';const strong=document.createElement('strong');strong.textContent=item.date+' • '+item.aircraft+' • '+item.duration+' min';const span=document.createElement('span');span.textContent=item.location+' • '+item.notes;row.append(strong,span);list.append(row);});};
  document.getElementById('log-add')?.addEventListener('click',()=>{const date=document.getElementById('log-date').value,aircraft=document.getElementById('log-aircraft').value.trim(),duration=Number(document.getElementById('log-duration').value);if(!date||!aircraft||!duration||duration<1){showToast('Informe data, aeronave e duração.');return;}const a=store.get('logbook');a.push({date,aircraft,duration,location:document.getElementById('log-location').value.trim(),notes:document.getElementById('log-notes').value.trim()});store.set('logbook',a);renderLog();showToast('Voo registrado.');});
  document.getElementById('log-export')?.addEventListener('click',()=>{const a=store.get('logbook');const cols=['date','aircraft','duration','location','notes'];const quote=v=>'"'+String(v??'').replace(/"/g,'""')+'"';downloadFile('zevron-diario-de-voo.csv',[cols.join(';'),...a.map(row=>cols.map(c=>quote(row[c])).join(';'))].join('\r\n'),'text/csv;charset=utf-8');});
  renderLog();
  let airspaceMarker=null;
  const droneMarkerIcon=L.divIcon({
    className:'zevron-drone-marker',
    html:'<span class="drone-marker-halo"><svg viewBox="0 0 64 64" role="img" aria-label="Drone"><g fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"><path d="M23 25 13 15M41 25l10-10M23 39 13 49M41 39l10 10"/><path d="M25 25h14v14H25z"/><path d="M19 11h-8v8M45 11h8v8M19 53h-8v-8M45 53h8v-8"/><path d="M28 32h8M32 28v8"/></g><circle cx="7" cy="11" r="4" fill="currentColor"/><circle cx="57" cy="11" r="4" fill="currentColor"/><circle cx="7" cy="53" r="4" fill="currentColor"/><circle cx="57" cy="53" r="4" fill="currentColor"/></svg></span>',
    iconSize:[52,52],iconAnchor:[26,26],popupAnchor:[0,-24]
  });
  const updateAirspaceLocation=(center=false)=>{
    if(!airspaceMap||!window.L)return;
    const point=[activeLocation.latitude,activeLocation.longitude];
    renderAirspaceCoordinates();
    if(!airspaceMarker)airspaceMarker=L.marker(point,{icon:droneMarkerIcon,zIndexOffset:1000}).addTo(airspaceMap);
    else airspaceMarker.setLatLng(point);
    airspaceMarker.bindPopup('<strong>Sua localização</strong><br>Posição informada pelo navegador. Este marcador não representa análise de espaço aéreo.');
    if(center)airspaceMap.setView(point,16,{animate:true});
  };
  const requestAirspaceLocation=()=>{
    if(!navigator.geolocation){showToast('Geolocalização não disponível neste navegador.');return;}
    showToast('Solicitando sua localização ao navegador...');
    navigator.geolocation.getCurrentPosition(({coords})=>{
      renderPositionAccuracy(coords.accuracy);
      activeLocation={latitude:coords.latitude,longitude:coords.longitude,label:coords.latitude.toFixed(4)+', '+coords.longitude.toFixed(4)};
      setText('weather-location',activeLocation.label);
      setText('location-label','Localização atualizada');
      updateAirspaceLocation(true);
      loadWeather();
      showToast('Mapa centralizado na sua localização.');
    },error=>{
      const messages={1:'Permita o acesso à localização nas configurações do navegador.',2:'O dispositivo não conseguiu determinar sua posição.',3:'A solicitação de localização expirou. Tente novamente.'};
      showToast(messages[error.code]||'Não foi possível obter sua localização.');
    },{enableHighAccuracy:true,timeout:20000,maximumAge:0});
  };
  document.getElementById('airspace-locate-button')?.addEventListener('click',requestAirspaceLocation);
  const renderAirspaceCoordinates=()=>{
    const el=document.getElementById('airspace-coordinate-label');
    if(el)el.textContent='Coordenadas: '+activeLocation.latitude.toFixed(6)+', '+activeLocation.longitude.toFixed(6);
  };
  const airspaceDasaUrl='https://dasa.decea.mil.br/';
  document.getElementById('airspace-open-dasa')?.addEventListener('click',()=>window.open(airspaceDasaUrl,'_blank','noopener'));
  const airspaceChecks=[...document.querySelectorAll('[data-airspace-check]')];
  const savedAirspaceChecks=store.get('airspace-checklist');
  const checkedAirspace=Array.isArray(savedAirspaceChecks)?savedAirspaceChecks:[];
  const renderAirspaceChecklist=()=>{
    const count=airspaceChecks.filter(input=>input.checked).length;
    setText('airspace-check-progress',count+'/'+airspaceChecks.length);
    setText('airspace-check-message',count===airspaceChecks.length?'Todas as etapas foram marcadas. Confirme novamente as fontes oficiais antes de cada voo.':count?'Verificações marcadas: '+count+' de '+airspaceChecks.length+'.':'Checklist não iniciado.');
  };
  airspaceChecks.forEach(input=>{
    input.checked=checkedAirspace.includes(input.dataset.airspaceCheck);
    input.addEventListener('change',()=>{
      const values=airspaceChecks.filter(item=>item.checked).map(item=>item.dataset.airspaceCheck);
      store.set('airspace-checklist',values);
      renderAirspaceChecklist();
    });
  });
  document.getElementById('airspace-check-reset')?.addEventListener('click',()=>{
    airspaceChecks.forEach(input=>input.checked=false);
    store.set('airspace-checklist',[]);
    renderAirspaceChecklist();
  });
  renderAirspaceChecklist();
  const initAirspaceMap=()=>{
    const el=document.getElementById('airspace-map');
    if(!el||airspaceMap||!window.L)return;
    airspaceMap=L.map(el).setView([activeLocation.latitude,activeLocation.longitude],13);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© OpenStreetMap contributors'}).addTo(airspaceMap);
    updateAirspaceLocation(false);
    setTimeout(()=>airspaceMap.invalidateSize(),150);
  };


  let proximityResults=[];
  let proximityLocalItems=[];
  const PROXIMITY_DB='zevron-flight-local-map',PROXIMITY_STORE='datasets';
  const openProximityDB=()=>new Promise((resolve,reject)=>{
    if(!('indexedDB' in window)){reject(new Error('IndexedDB indisponível neste navegador.'));return;}
    const request=indexedDB.open(PROXIMITY_DB,1);
    request.onupgradeneeded=()=>{if(!request.result.objectStoreNames.contains(PROXIMITY_STORE))request.result.createObjectStore(PROXIMITY_STORE);};
    request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);
  });
  const saveLocalGeoItems=async items=>{
    const db=await openProximityDB();
    await new Promise((resolve,reject)=>{const tx=db.transaction(PROXIMITY_STORE,'readwrite');tx.objectStore(PROXIMITY_STORE).put(items,'proximity-items');tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);});
    db.close();
  };
  const loadLocalGeoItems=async()=>{
    try{const db=await openProximityDB();const items=await new Promise((resolve,reject)=>{const request=db.transaction(PROXIMITY_STORE).objectStore(PROXIMITY_STORE).get('proximity-items');request.onsuccess=()=>resolve(request.result||[]);request.onerror=()=>reject(request.error);});db.close();proximityLocalItems=items;renderProximityDataStatus();}
    catch(error){setText('proximity-data-status','Armazenamento local indisponível. Importe o arquivo novamente nesta sessão.');}
  };
  const clearLocalGeoItems=async()=>{
    try{const db=await openProximityDB();await new Promise((resolve,reject)=>{const tx=db.transaction(PROXIMITY_STORE,'readwrite');tx.objectStore(PROXIMITY_STORE).delete('proximity-items');tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);});db.close();proximityLocalItems=[];renderProximityDataStatus();showToast('Base GeoJSON removida deste dispositivo.');}
    catch(error){showToast('Não foi possível remover a base local.');}
  };
  const renderProximityDataStatus=()=>setText('proximity-data-status',proximityLocalItems.length?proximityLocalItems.length+' elemento(s) úteis carregados de GeoJSON neste dispositivo.':'Nenhuma base GeoJSON importada.');
  const flattenGeoCoordinates=coords=>{
    const points=[];const walk=value=>{if(Array.isArray(value)&&value.length>=2&&typeof value[0]==='number'&&typeof value[1]==='number'){if(Number.isFinite(value[0])&&Number.isFinite(value[1])&&Math.abs(value[0])<=180&&Math.abs(value[1])<=90)points.push(value);}else if(Array.isArray(value))value.forEach(walk);};walk(coords);return points;
  };
  const classifyGeoProperties=properties=>{
    const p=properties||{},tags=p.tags&&typeof p.tags==='object'?{...p,...p.tags}:p;
    if(['aerodrome','heliport','helipad'].includes(String(tags.aeroway||'').toLowerCase()))return 'Aeródromo/heliponto';
    if(String(tags.power||'').toLowerCase()==='line')return 'Linha elétrica';
    if(String(tags.amenity||'').toLowerCase()==='hospital')return 'Hospital';
    return null;
  };
  const importProximityGeoJSON=async file=>{
    if(!file)return;
    if(file.size>20*1024*1024){showToast('Arquivo acima de 20 MB. Divida a área em arquivos menores.');return;}
    try{
      const data=JSON.parse(await file.text());
      if(data.type!=='FeatureCollection'||!Array.isArray(data.features))throw new Error('O arquivo precisa ser uma GeoJSON FeatureCollection.');
      if(data.features.length>100000)throw new Error('A base excede 100 mil feições. Divida o arquivo.');
      const items=[];
      data.features.forEach((feature,index)=>{
        if(!feature||feature.type!=='Feature'||!feature.geometry)return;
        const kind=classifyGeoProperties(feature.properties);if(!kind)return;
        const coords=flattenGeoCoordinates(feature.geometry.coordinates);if(!coords.length)return;
        const p=coords.reduce((acc,c)=>({longitude:acc.longitude+c[0]/coords.length,latitude:acc.latitude+c[1]/coords.length}),{latitude:0,longitude:0});
        const props=feature.properties||{},name=props.name||props['name:pt']||props.ref||kind;
        items.push({id:'geojson/'+(feature.id??index),name:String(name).slice(0,180),kind,latitude:p.latitude,longitude:p.longitude,source:'GeoJSON local'});
      });
      if(!items.length)throw new Error('Nenhuma feição compatível encontrada. São aceitos aeroway aerodrome/heliport/helipad, power line e amenity hospital.');
      await saveLocalGeoItems(items);proximityLocalItems=items;renderProximityDataStatus();showToast(items.length+' elemento(s) importados com sucesso.');
    }catch(error){showToast('Falha ao importar GeoJSON: '+error.message);}
  };
  const initProximityMap=()=>{
    const el=document.getElementById('proximity-map');if(!el||proximityMap||!window.L)return;
    proximityMap=L.map(el).setView([proximityPoint.latitude,proximityPoint.longitude],14);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© OpenStreetMap contributors'}).addTo(proximityMap);
    proximityMarker=L.marker([proximityPoint.latitude,proximityPoint.longitude]).addTo(proximityMap).bindPopup('Ponto de referência');
    proximityMap.on('click',event=>{proximityPoint={latitude:event.latlng.lat,longitude:event.latlng.lng};proximityMarker.setLatLng(event.latlng);renderProximityPoint();});
    setTimeout(()=>proximityMap.invalidateSize(),150);
  };
  const renderProximityPoint=()=>setText('proximity-point-label','Ponto: '+proximityPoint.latitude.toFixed(6)+', '+proximityPoint.longitude.toFixed(6));
  const geoDistance=(a,b)=>{
    const rad=x=>x*Math.PI/180,R=6371000,dLat=rad(b.latitude-a.latitude),dLon=rad(b.longitude-a.longitude);
    const h=Math.sin(dLat/2)**2+Math.cos(rad(a.latitude))*Math.cos(rad(b.latitude))*Math.sin(dLon/2)**2;
    return 2*R*Math.asin(Math.sqrt(h));
  };
  const proximityIcon=(kind)=>kind==='Aeródromo/heliponto'?'✈':kind==='Linha elétrica'?'⚡':kind==='Hospital'?'✚':'▰';
  const localProximityResults=(radius,lat,lon)=>proximityLocalItems.map(item=>({...item,distance:geoDistance({latitude:lat,longitude:lon},item)})).filter(item=>item.distance<=radius).sort((a,b)=>a.distance-b.distance);
  const mergeProximityResults=(a,b)=>{
    const result=[...a];
    b.forEach(item=>{if(!result.some(existing=>existing.kind===item.kind&&geoDistance(existing,item)<25))result.push(item);});
    return result.sort((x,y)=>x.distance-y.distance).slice(0,150);
  };
  const renderProximityResults=(items,sourceNote='')=>{
    const output=document.getElementById('proximity-results');output.replaceChildren();proximityResults=items||[];
    proximityLayers.forEach(layer=>proximityMap?.removeLayer(layer));proximityLayers=[];
    proximityResults.forEach(item=>{if(!window.L||!proximityMap)return;const marker=L.circleMarker([item.latitude,item.longitude],{radius:6,weight:2}).addTo(proximityMap).bindPopup('<strong>'+escapeMapText(item.name)+'</strong><br>'+item.kind+'<br>'+Math.round(item.distance)+' m<br>'+escapeMapText(item.source));proximityLayers.push(marker);});
    if(!proximityResults.length)output.textContent='Nenhum elemento correspondente foi encontrado nas bases consultadas. Isso não comprova ausência de obstáculos ou restrições.';
    proximityResults.slice(0,50).forEach(item=>{const row=document.createElement('div');row.className='window-result';const title=document.createElement('strong');title.textContent=proximityIcon(item.kind)+' '+item.name;const detail=document.createElement('span');detail.textContent=item.kind+' • '+Math.round(item.distance)+' m do ponto • '+item.latitude.toFixed(5)+', '+item.longitude.toFixed(5)+' • '+item.source;row.append(title,detail);output.append(row);});
    setText('proximity-status',proximityResults.length+' elemento(s) encontrado(s), ordenados por distância. Exibindo até 50 na lista.'+(sourceNote?' '+sourceNote:''));
  };
  const proximityCacheKey=(radius,lat,lon)=>({radius,latitude:lat,longitude:lon});
  const getProximityCache=(radius,lat,lon,maxAge)=>{
    const entries=store.get('proximity-cache'),now=Date.now();
    return entries.find(entry=>entry.radius===radius&&Math.abs(entry.latitude-lat)<0.0005&&Math.abs(entry.longitude-lon)<0.0005&&now-entry.savedAt<=maxAge)||null;
  };
  const searchProximity=async(localOnly=false)=>{
    const radius=Number(document.getElementById('proximity-radius').value),lat=proximityPoint.latitude,lon=proximityPoint.longitude;
    const output=document.getElementById('proximity-results');output.replaceChildren();
    const localItems=localProximityResults(radius,lat,lon);
    if(localOnly){renderProximityResults(localItems,'Consulta executada exclusivamente na base GeoJSON armazenada neste dispositivo.');return;}
    setText('proximity-status','Consultando base local, cache e fontes cartográficas online...');
    const fresh=getProximityCache(radius,lat,lon,10*60*1000);
    if(fresh){renderProximityResults(mergeProximityResults(localItems,fresh.items),'Cache online recente combinado com a base GeoJSON local.');return;}
    const query='[out:json][timeout:25];(nwr["aeroway"~"aerodrome|heliport|helipad"](around:'+radius+','+lat+','+lon+');nwr["power"="line"](around:'+radius+','+lat+','+lon+');nwr["amenity"="hospital"](around:'+radius+','+lat+','+lon+'););out center tags;';
    const endpoints=['https://overpass-api.de/api/interpreter','https://overpass.kumi.systems/api/interpreter','https://overpass.private.coffee/api/interpreter'];
    for(const endpoint of endpoints){
      try{
        const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),22000);
        let response;try{response=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded;charset=UTF-8'},body:'data='+encodeURIComponent(query),signal:controller.signal});}finally{clearTimeout(timeout);}
        if(!response.ok)throw new Error('HTTP '+response.status);
        const data=await response.json();
        const online=(data.elements||[]).map(item=>{
          const p=item.lat!==undefined&&item.lon!==undefined?{latitude:item.lat,longitude:item.lon}:item.center?{latitude:item.center.lat,longitude:item.center.lon}:null;if(!p)return null;
          const tags=item.tags||{},kind=tags.aeroway?'Aeródromo/heliponto':tags.power==='line'?'Linha elétrica':tags.amenity==='hospital'?'Hospital':null;if(!kind)return null;
          return {id:item.type+'/'+item.id,name:tags.name||tags['name:pt']||kind,kind,distance:geoDistance({latitude:lat,longitude:lon},p),latitude:p.latitude,longitude:p.longitude,source:'OpenStreetMap online'};
        }).filter(Boolean).sort((a,b)=>a.distance-b.distance).slice(0,100);
        const combined=mergeProximityResults(localItems,online);
        const savedAt=Date.now(),cache=store.get('proximity-cache').filter(entry=>!(entry.radius===radius&&Math.abs(entry.latitude-lat)<0.0005&&Math.abs(entry.longitude-lon)<0.0005));
        cache.unshift({...proximityCacheKey(radius,lat,lon),savedAt,items:online});store.set('proximity-cache',cache.slice(0,20));
        renderProximityResults(combined,'Consulta online: '+new URL(endpoint).hostname+'. Base GeoJSON local, se importada, incluída na lista.');return;
      }catch(error){/* tenta a próxima instância pública */}
    }
    const stale=getProximityCache(radius,lat,lon,7*24*60*60*1000);
    if(stale){renderProximityResults(mergeProximityResults(localItems,stale.items),'Serviços online indisponíveis. Cache online de '+new Date(stale.savedAt).toLocaleString('pt-BR')+' combinado com dados GeoJSON locais, se disponíveis.');return;}
    if(localItems.length){renderProximityResults(localItems,'Overpass indisponível. Exibindo somente a base GeoJSON local importada, que pode estar desatualizada.');return;}
    setText('proximity-status','Consulta online indisponível e nenhuma base local possui dados neste raio.');
    output.textContent='As instâncias públicas não responderam e não há dados locais compatíveis para esta área. Importe um GeoJSON do OpenStreetMap para consultar os elementos sem depender da conexão. A falha não indica ausência de elementos.';
  };
  document.getElementById('proximity-search')?.addEventListener('click',()=>searchProximity(false));
  document.getElementById('proximity-local-search')?.addEventListener('click',()=>searchProximity(true));
  document.getElementById('proximity-geojson-file')?.addEventListener('change',event=>{importProximityGeoJSON(event.target.files?.[0]);event.target.value='';});
  document.getElementById('proximity-clear-data')?.addEventListener('click',clearLocalGeoItems);
  loadLocalGeoItems();
  const escapeMapText=value=>String(value).replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  document.getElementById('proximity-search')?.addEventListener('click',searchProximity);
  document.getElementById('proximity-locate')?.addEventListener('click',()=>{
    if(!navigator.geolocation){showToast('Geolocalização indisponível.');return;}
    navigator.geolocation.getCurrentPosition(({coords})=>{proximityPoint={latitude:coords.latitude,longitude:coords.longitude};initProximityMap();proximityMap?.setView([coords.latitude,coords.longitude],15);proximityMarker?.setLatLng([coords.latitude,coords.longitude]);renderProximityPoint();},()=>showToast('Não foi possível obter a localização.'),{enableHighAccuracy:true,timeout:20000,maximumAge:0});
  });
  renderProximityPoint();

  renderKp();
  loadWeather();
  setInterval(loadWeather, 15 * 60 * 1000);

  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
  }
})();