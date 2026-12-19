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
  const dashboardView = document.getElementById('dashboard-view');
  const missionView = document.getElementById('mission-view');
  const showSection = (section) => {
    const missions = section === 'missions';
    dashboardView.hidden = missions;
    missionView.hidden = !missions;
    document.querySelectorAll('.nav-item').forEach((item) => item.classList.toggle('active', item.dataset.section === section));
    const title = document.querySelector('.breadcrumb strong');
    if (title) title.textContent = missions ? 'Planejamento de missão' : 'Condições de voo';
    if (window.innerWidth <= 820) sidebar.classList.remove('open');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  document.querySelectorAll('.nav-item').forEach((button) => button.addEventListener('click', () => {
    if (button.dataset.section === 'missions' || button.dataset.section === 'dashboard') showSection(button.dataset.section);
    else showToast('Este módulo será desenvolvido em uma próxima etapa.');
  }));
  document.getElementById('mission-back')?.addEventListener('click', () => showSection('dashboard'));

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
    setText('visibility', Number.isFinite(Number(current.visibility)) ? formatNumber(current.visibility / 1000, 1) + ' km' : '-- km');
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
      current: 'temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,cloud_cover,visibility,wind_speed_10m,wind_direction_10m,wind_gusts_10m',
      hourly: 'temperature_2m,precipitation_probability,precipitation,weather_code,cloud_cover,visibility,wind_speed_10m,wind_gusts_10m,wind_speed_80m,wind_speed_120m',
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
    
  // Planejador de missão em grade, com estimativas transparentes e parâmetros editáveis.
  let latestMissionPlan = null;
  const missionInputIds = ['mission-name','mission-length','mission-width','mission-altitude','mission-speed','mission-spacing','mission-photo-interval','mission-battery','mission-reserve'];
  const missionNumber = (id) => Number(document.getElementById(id)?.value);
  const fmtMission = (value, digits = 0) => Number(value).toLocaleString('pt-BR',{minimumFractionDigits:digits,maximumFractionDigits:digits});
  const calculateMission = () => {
    const length=missionNumber('mission-length'), width=missionNumber('mission-width');
    const altitude=missionNumber('mission-altitude'), speed=missionNumber('mission-speed');
    const spacing=missionNumber('mission-spacing'), interval=missionNumber('mission-photo-interval');
    const battery=missionNumber('mission-battery'), reserve=missionNumber('mission-reserve');
    const values=[length,width,altitude,speed,spacing,interval,battery,reserve];
    if(values.some(v=>!Number.isFinite(v)||v<=0)||reserve<10||reserve>60||speed>54||altitude>500){
      showToast('Revise os parâmetros. Todos devem ser positivos e respeitar os limites dos campos.');
      return null;
    }
    const lines=Math.ceil(width/spacing);
    const straightDistance=lines*length;
    const connectors=Math.max(0,lines-1)*spacing;
    const routeDistance=(straightDistance+connectors)*1.10;
    const speedMps=speed/3.6;
    const duration=routeDistance/speedMps/60;
    const usableBattery=battery*(1-reserve/100);
    const photos=Math.ceil(routeDistance/(speedMps*interval))+lines;
    const area=length*width;
    const margin=usableBattery-duration;
    const plan={
      name:document.getElementById('mission-name').value.trim()||'Missão sem título',
      createdAt:new Date().toISOString(),
      dimensions:{length,width,area},
      flight:{altitude,speed,spacing,lines,estimatedDistanceMeters:routeDistance,estimatedDurationMinutes:duration},
      capture:{photoIntervalSeconds:interval,estimatedPhotos:photos},
      battery:{nominalMinutes:battery,reservePercent:reserve,usableMinutes:usableBattery,estimatedMarginMinutes:margin},
      assumptions:['Percurso em linhas paralelas com conectores entre linhas.','Acréscimo de 10% para manobras, sem modelar geometria real.','Não inclui deslocamento até a área, subida, descida, pouso ou retorno ao ponto de origem.']
    };
    latestMissionPlan=plan;
    document.getElementById('mission-result-title').textContent=plan.name;
    document.getElementById('mission-result-subtitle').textContent=fmtMission(length)+' × '+fmtMission(width)+' m • altura informada '+fmtMission(altitude)+' m';
    document.getElementById('mission-area').textContent=fmtMission(area);
    document.getElementById('mission-distance').textContent=fmtMission(routeDistance);
    document.getElementById('mission-duration').textContent=fmtMission(duration,1);
    document.getElementById('mission-photos').textContent=fmtMission(photos);
    document.getElementById('mission-lines').textContent=fmtMission(lines);
    document.getElementById('mission-usable').textContent=fmtMission(usableBattery,1);
    const status=document.getElementById('mission-status');
    status.className='mission-status '+(margin<0?'adverse':margin<usableBattery*.2?'attention':'favorable');
    const heading=status.querySelector('strong'), detail=status.querySelector('span');
    if(margin<0){heading.textContent='Tempo estimado excede a bateria útil';detail.textContent='A estimativa ultrapassa o tempo disponível após a reserva configurada. Redimensione a missão ou reveja os parâmetros.';}
    else if(margin<usableBattery*.2){heading.textContent='Margem de bateria limitada';detail.textContent='A folga estimada é pequena. Considere reduzir a área ou aumentar a margem de segurança.';}
    else{heading.textContent='Estimativa dentro da autonomia configurada';detail.textContent='Há margem matemática após a reserva definida, mas isso não garante autonomia real nem retorno seguro.';}
    document.getElementById('mission-breakdown').textContent='Percurso: '+fmtMission(straightDistance)+' m em linhas + '+fmtMission(connectors)+' m em conectores, com acréscimo de 10% para manobras. Velocidade: '+fmtMission(speed,1)+' km/h. Duração calculada: '+fmtMission(duration,1)+' min. Reserva configurada: '+reserve+'%.';
    document.getElementById('mission-export').disabled=false;
    return plan;
  };
  const savedMissionKey='zevron-flight-missions-v1';
  const renderSavedMissions=()=>{
    const list=document.getElementById('mission-saved-list'); if(!list)return;
    let items=[];try{items=JSON.parse(localStorage.getItem(savedMissionKey)||'[]');}catch(_){items=[];}
    list.replaceChildren();
    if(!items.length){const p=document.createElement('p');p.textContent='Nenhum planejamento salvo.';list.append(p);return;}
    items.forEach((item,index)=>{
      const row=document.createElement('div');row.className='saved-mission-row';
      const copy=document.createElement('div');const strong=document.createElement('strong');strong.textContent=item.name;
      const small=document.createElement('small');small.textContent=new Date(item.createdAt).toLocaleString('pt-BR')+' • '+fmtMission(item.dimensions.area)+' m² • '+fmtMission(item.flight.estimatedDurationMinutes,1)+' min';
      copy.append(strong,small);
      const load=document.createElement('button');load.className='secondary-button';load.textContent='Carregar';load.addEventListener('click',()=>{
        const f=item.dimensions, flight=item.flight, capture=item.capture, battery=item.battery;
        const values={'mission-name':item.name,'mission-length':f.length,'mission-width':f.width,'mission-altitude':flight.altitude,'mission-speed':flight.speed,'mission-spacing':flight.spacing,'mission-photo-interval':capture.photoIntervalSeconds,'mission-battery':battery.nominalMinutes,'mission-reserve':battery.reservePercent};
        Object.entries(values).forEach(([id,value])=>document.getElementById(id).value=value);
        calculateMission();showToast('Planejamento carregado.');
      });
      const remove=document.createElement('button');remove.className='secondary-button';remove.textContent='Excluir';remove.addEventListener('click',()=>{
        items.splice(index,1);localStorage.setItem(savedMissionKey,JSON.stringify(items));renderSavedMissions();
      });
      row.append(copy,load,remove);list.append(row);
    });
  };
  document.getElementById('mission-calculate')?.addEventListener('click',calculateMission);
  document.getElementById('mission-save')?.addEventListener('click',()=>{
    const plan=calculateMission();if(!plan)return;
    let items=[];try{items=JSON.parse(localStorage.getItem(savedMissionKey)||'[]');}catch(_){items=[];}
    items.unshift(plan);items=items.slice(0,20);
    try{localStorage.setItem(savedMissionKey,JSON.stringify(items));renderSavedMissions();showToast('Planejamento salvo neste dispositivo.');}
    catch(_){showToast('Não foi possível salvar. O armazenamento local pode estar cheio ou bloqueado.');}
  });
  document.getElementById('mission-export')?.addEventListener('click',()=>{
    if(!latestMissionPlan)return;
    const blob=new Blob([JSON.stringify(latestMissionPlan,null,2)],{type:'application/json'});
    const url=URL.createObjectURL(blob);const link=document.createElement('a');
    link.href=url;link.download='zevron-missao-'+new Date().toISOString().slice(0,10)+'.json';
    document.body.append(link);link.click();link.remove();URL.revokeObjectURL(url);
  });
  document.getElementById('mission-clear')?.addEventListener('click',()=>{
    missionInputIds.forEach(id=>{const el=document.getElementById(id);if(el)el.value='';});
    latestMissionPlan=null;
    ['mission-area','mission-distance','mission-duration','mission-photos','mission-lines','mission-usable'].forEach(id=>setText(id,'--'));
    setText('mission-result-title','Aguardando parâmetros');setText('mission-result-subtitle','Preencha os campos para dimensionar a operação.');
    const status=document.getElementById('mission-status');status.className='mission-status unknown';
    status.querySelector('strong').textContent='Planejamento não calculado';status.querySelector('span').textContent='O resultado depende dos dados inseridos e não valida a segurança da operação.';
    document.getElementById('mission-breakdown').textContent='O cálculo considera linhas paralelas, deslocamento entre linhas e acréscimo estimado para manobras.';
    document.getElementById('mission-export').disabled=true;
  });
  renderSavedMissions();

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

    document.getElementById('fleet-config-button')?.addEventListener('click', () =>
    showToast('O cadastro de drones será implementado na próxima etapa.'));
  document.getElementById('drone-select').addEventListener('change', (event) => {
    if (event.target.value !== 'generic') showToast('O cadastro técnico da aeronave será implementado na próxima etapa.');
  });

  loadWeather();
  setInterval(loadWeather, 15 * 60 * 1000);

  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
  }
})();