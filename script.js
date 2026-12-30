(() => {
  'use strict';

  const TAU = Math.PI * 2;
  const SVG_NS = 'http://www.w3.org/2000/svg';
  const byId = (id) => document.getElementById(id);

  const root = document.documentElement;
  const scene = byId('scene');
  const canvas = byId('stars');
  const ctx = canvas.getContext('2d');
  const landscape = scene.querySelector('.landscape');
  const mill = byId('mill');
  const sails = byId('sails');
  const shadows = byId('shadows');
  const fireflyGroup = byId('fireflies');
  const balloonLayer = byId('balloons');
  const dayBalloon = byId('dayBalloon');
  const pond = byId('pond');
  const glint = byId('glint');
  const rippleGroup = byId('ripples');
  const sheep = byId('sheep');
  const lights = [...scene.querySelectorAll('.window')]; // pencereler ve fener
  const timeSlider = byId('timeSlider');
  const timeLabel = byId('timeLabel');
  const nowButton = byId('nowButton');
  const motionToggle = byId('motionToggle');
  const fullscreenToggle = byId('fullscreenToggle');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

  const random = (min, max) => min + Math.random() * (max - min);
  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));
  const smooth = (t) => t * t * (3 - 2 * t);

  /* Günün renkleri ------------------------------------------ */

  // Her satır: gece, şafak, gündüz, gün batımı. Anahtarlar CSS değişkeni adıdır.
  const PALETTE = {
    'sky-1': ['#070f24', '#2b3f74', '#2f7fc4', '#1f2350'],
    'sky-2': ['#0f2444', '#7a6fa0', '#62aee0', '#6a3f78'],
    'sky-3': ['#1b4a6d', '#e79c93', '#a5d8ee', '#d9655f'],
    'sky-4': ['#3b8ca0', '#ffd9a0', '#e2f3ee', '#ffb866'],
    'cloud-1': ['#8cc4d6', '#ffd0b8', '#ffffff', '#ffb08a'],
    'cloud-2': ['#3f86a5', '#c58aa0', '#cfe8f3', '#b85f7a'],
    'cloud-3': ['#3b7598', '#b387a8', '#f1f8fb', '#9a5580'],
    'cloud-4': ['#1d3d65', '#7a6a98', '#b5d8ea', '#5a3c70'],
    'far-1': ['#2a7590', '#8a7f9f', '#8fc4b8', '#8b4f72'],
    'far-2': ['#1f5f7d', '#6f7596', '#74b3a2', '#6f4569'],
    'mid-1': ['#1c6480', '#5a7288', '#6fb084', '#5c4063'],
    'mid-2': ['#124a69', '#456578', '#4c9670', '#463754'],
    'main-1': ['#13708a', '#5c8a7a', '#8cc653', '#7a5068'],
    'main-2': ['#0f4b69', '#3a6a68', '#5aa548', '#4d3c5e'],
    'main-3': ['#0a3049', '#23494f', '#3a8044', '#2c2946'],
    'front-1': ['#0c3f5a', '#24505a', '#3f8a4a', '#2c2c44'],
    'front-2': ['#051a2a', '#122f3c', '#256339', '#151a2c'],
    light: ['#2fa0b0', '#ffc58f', '#e6ef8a', '#ff9d5c'],
    mist: ['#a9dbe2', '#ffe3cf', '#ffffff', '#ffc09a'],
    shadow: ['#031f2f', '#17303c', '#12402c', '#140f24'],
    rim: ['#8fd0da', '#ffe0b8', '#fff6d0', '#ffb070'],
    sun: ['#ff9a55', '#ffd08a', '#fff0a8', '#ff9a55'],
    smoke: ['#9fc3cf', '#f3dcd6', '#ffffff', '#e0a9a4'],
    tree: ['#031f2f', '#234a48', '#2f6b4a', '#2b2c3e'],
    trunk: ['#031f2f', '#2c2f38', '#4a3a30', '#231f30'],
    wall: ['#031f2f', '#8c7a7c', '#e9dcc3', '#6a4a58'],
    roof: ['#031f2f', '#5a3c46', '#a5503f', '#3c2638'],
    tower: ['#031f2f', '#978688', '#efe6d4', '#75505c'],
    cap: ['#031f2f', '#553a45', '#8a4638', '#3a2536'],
    sails: ['#031f2f', '#33303a', '#5a4334', '#231b2c'],
    door: ['#021622', '#4a3038', '#7a4a32', '#2e1c2a'],
    path: ['#2a8096', '#a39a90', '#e3cf9c', '#9a7078'],
    iron: ['#031f2f', '#27303a', '#33424a', '#1f1a2a'],
    wool: ['#6c9dae', '#dcc6c8', '#fbf8ee', '#cda0a8'],
    face: ['#062536', '#3b3340', '#3d3835', '#2b2135'],
    'window-off': ['#0e3a4d', '#b08f95', '#6d9fb5', '#9a6068'],
  };
  const LEVELS = {
    stars: [1, 0.15, 0, 0.2],
    lamps: [1, 0.6, 0, 1],
    moon: [1, 0.5, 0, 0.5],
    balloon: [0, 0.2, 1, 0.55],
    'cloud-a': [0.55, 0.75, 0.95, 0.75],
    'cloud-b': [0.04, 0.12, 0.4, 0.12],
  };
  const [NIGHT, DAWN, DAY, DUSK] = [0, 1, 2, 3];
  const TIMELINE = [
    [0, NIGHT], [4.5, NIGHT], [6.75, DAWN], [8.75, DAY],
    [16.5, DAY], [18.75, DUSK], [21, NIGHT], [24, NIGHT],
  ];
  const SUNRISE = 5.75;
  const SUNSET = 19.75;
  const MOONRISE = 17.5;
  const MOON_HOURS = 14;

  // Gölgelerin başladığı tabanlar: sol x, sol y, sağ x, sağ y, uzunluk çarpanı.
  const SHADOW_BASES = [
    [634, 633, 647, 633, 0.75],
    [702, 629, 826, 625, 0.75],
    [888, 625, 932, 625, 1],
  ];

  const toRgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const rgbPalette = Object.entries(PALETTE).map(([name, colors]) => [name, colors.map(toRgb)]);
  const shadowPaths = SHADOW_BASES.map(() => shadows.appendChild(document.createElementNS(SVG_NS, 'path')));
  const setVar = (name, value) => scene.style.setProperty(`--${name}`, value);

  const level = {};
  let shownHour = 0; // ekrandaki saat; hedefe yumuşakça yaklaşır
  let targetHour = 0;
  let appliedHour = -1;
  let followClock = true;
  let lampsOn = null;

  function castShadows(lightX, altitude, strength) {
    SHADOW_BASES.forEach(([x1, y1, x2, y2, scale], i) => {
      const length = lerp(115, 45, altitude) * scale;
      const shift = clamp((0.5 - lightX) * 700, -170, 170) * (length / 100);
      const bottom = y1 + length;
      shadowPaths[i].setAttribute('d',
        `M${x1} ${y1}L${x2} ${y2}L${x2 + shift} ${bottom}H${x1 + shift - 8}Z`);
    });
    shadows.setAttribute('opacity', strength.toFixed(3));
    // Işığın sudaki yansıması, gökteki yerini izler.
    glint.setAttribute('transform', `translate(${(865 + (lightX - 0.5) * 170).toFixed(1)})`);
    glint.setAttribute('opacity', strength.toFixed(3));
    setVar('light-side', (clamp((lightX - 0.4) / 0.25) * strength).toFixed(3));
  }

  function applyHour(hour) {
    appliedHour = hour;
    const next = Math.max(1, TIMELINE.findIndex(([h]) => h >= hour));
    const [fromHour, from] = TIMELINE[next - 1];
    const [toHour, to] = TIMELINE[next];
    const mix = smooth((hour - fromHour) / (toHour - fromHour));

    for (const [name, colors] of rgbPalette) {
      const rgb = colors[from].map((channel, i) => Math.round(lerp(channel, colors[to][i], mix)));
      setVar(name, `rgb(${rgb.join(' ')})`);
    }
    for (const [name, values] of Object.entries(LEVELS)) {
      level[name] = lerp(values[from], values[to], mix);
      setVar(name, level[name].toFixed(3));
    }

    // Ufkun altındayken tepelerin arkasında kalırlar.
    const sunProgress = (hour - SUNRISE) / (SUNSET - SUNRISE);
    const sunUp = sunProgress > 0 && sunProgress < 1;
    const sunAltitude = sunUp ? Math.sin(sunProgress * Math.PI) : 0;
    const sunX = lerp(0.08, 0.92, clamp(sunProgress));
    setVar('sun-x', `${sunX * 100}%`);
    setVar('sun-y', sunUp ? `${lerp(70, 14, sunAltitude ** 0.8)}%` : '150%');

    const moonProgress = ((hour - MOONRISE + 24) % 24) / MOON_HOURS;
    const moonUp = moonProgress < 1;
    const moonAltitude = moonUp ? Math.sin(moonProgress * Math.PI) : 0;
    const moonX = lerp(0.25, 0.95, clamp(moonProgress));
    setVar('moon-x', `${moonX * 100}%`);
    setVar('moon-y', moonUp ? `${lerp(70, 18, moonAltitude ** 0.8)}%` : '150%');

    setVar('glint', sunUp ? '#fff3c4' : '#f4f6ee');
    if (sunUp) {
      castShadows(sunX, sunAltitude, clamp(sunAltitude * 4));
    } else {
      const sinceSun = hour < SUNRISE ? SUNRISE - hour : hour - SUNSET;
      castShadows(moonX, moonAltitude, clamp(sinceSun / 1.5));
    }

    // Işıklar akşam yanar, sabah söner; elle yapılan seçim bir sonraki geçişe dek kalır.
    const shouldLight = level.lamps > 0.5;
    if (shouldLight !== lampsOn) {
      lampsOn = shouldLight;
      for (const item of lights) item.setAttribute('aria-pressed', lampsOn);
    }

    sheep.classList.toggle('asleep', level.stars > 0.5);
    placeDayBalloon();

    const fireflies = clamp((level.stars - 0.15) / 0.6);
    fireflyGroup.setAttribute('opacity', fireflies.toFixed(3));
    fireflyGroup.style.display = fireflies > 0 ? '' : 'none';
  }

  function setTargetHour(hour) {
    targetHour = hour;
    const minutes = Math.floor(hour * 60 + 1e-6);
    const text = [Math.floor(minutes / 60), minutes % 60].map((n) => String(n).padStart(2, '0')).join(':');
    timeSlider.value = minutes;
    timeSlider.setAttribute('aria-valuetext', text);
    timeLabel.textContent = text;
    if (!playing) {
      shownHour = targetHour;
      applyHour(shownHour);
      draw();
    }
  }

  function syncClock() {
    if (!followClock) return;
    const now = new Date();
    setTargetHour(now.getHours() + now.getMinutes() / 60);
  }

  function setFollowClock(value) {
    followClock = value;
    nowButton.setAttribute('aria-pressed', value);
    syncClock();
  }

  /* Gökyüzü ------------------------------------------------- */

  let width = 0;
  let height = 0;
  let stars = [];
  let meteors = [];
  let nextMeteor = random(2, 5); // saniye
  let clock = 0; // duraklatıldığında ilerlemeyen sahne saati
  let lastFrame = 0;
  let frameId = 0;
  let playing = false;
  const pointer = { x: 0, y: 0, targetX: 0, targetY: 0 };

  // Konumlar oransal tutulur; pencere boyutu değişince yıldızlar yer değiştirmez.
  function createStar() {
    return {
      x: Math.random(),
      y: Math.random() ** 1.4 * 0.75,
      radius: Math.random() < 0.12 ? random(1.2, 1.8) : random(0.4, 1.1),
      alpha: random(0.35, 1),
      speed: random(0.4, 1.8),
      phase: random(0, TAU),
    };
  }

  function resize() {
    const ratio = Math.min(devicePixelRatio || 1, 2);
    width = scene.clientWidth;
    height = scene.clientHeight;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);

    const count = Math.round(clamp((width * height) / 5500, 90, 420));
    while (stars.length < count) stars.push(createStar());
    stars.length = count;
    draw();
  }

  function launchMeteor(x, y) {
    meteors.push({
      x,
      y,
      angle: random(2.6, 2.85), // sola ve aşağı
      speed: random(480, 760),
      length: random(90, 170),
      life: random(0.7, 1.1),
      age: 0,
    });
  }

  function updateMeteors(delta) {
    for (const meteor of meteors) meteor.age += delta;
    meteors = meteors.filter((meteor) => meteor.age < meteor.life);
    if (clock >= nextMeteor) {
      nextMeteor = clock + random(5, 12);
      if (level.stars > 0.5) launchMeteor(random(0.25, 1) * width, random(0.03, 0.3) * height);
    }
  }

  function drawMeteor(meteor) {
    const dx = Math.cos(meteor.angle);
    const dy = Math.sin(meteor.angle);
    const x = meteor.x + dx * meteor.speed * meteor.age;
    const y = meteor.y + dy * meteor.speed * meteor.age;
    const tailX = x - dx * meteor.length;
    const tailY = y - dy * meteor.length;
    const trail = ctx.createLinearGradient(x, y, tailX, tailY);
    trail.addColorStop(0, '#fff');
    trail.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.globalAlpha = Math.sin((meteor.age / meteor.life) * Math.PI) * level.stars;
    ctx.strokeStyle = trail;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(tailX, tailY);
    ctx.stroke();
  }

  function draw() {
    ctx.clearRect(0, 0, width, height);
    if (!(level.stars > 0)) return;

    ctx.fillStyle = '#fff';
    for (const star of stars) {
      const twinkle = 0.65 + 0.35 * Math.sin(clock * star.speed + star.phase);
      ctx.globalAlpha = star.alpha * twinkle * (1 - star.y) * level.stars;
      ctx.beginPath();
      ctx.arc(star.x * width - pointer.x * 2, star.y * height - pointer.y, star.radius, 0, TAU);
      ctx.fill();
    }

    ctx.lineWidth = 1.8;
    ctx.lineCap = 'round';
    meteors.forEach(drawMeteor);
    ctx.globalAlpha = 1;
  }

  /* Tepedekiler --------------------------------------------- */

  const SAIL_SPEED = 20; // derece/saniye
  let sailAngle = 0;
  let sailBoost = 0;

  function updateSails(delta) {
    sailBoost *= Math.exp(-delta * 0.5);
    sailAngle = (sailAngle - (SAIL_SPEED + sailBoost) * delta) % 360;
    sails.setAttribute('transform', `rotate(${sailAngle.toFixed(2)})`);
  }

  const fireflies = Array.from({ length: 28 }, () => {
    const element = document.createElementNS(SVG_NS, 'g');
    for (const [radius, fill] of [[9, 'url(#fireflyGlow)'], [1.6, '#f6ffd0']]) {
      const circle = document.createElementNS(SVG_NS, 'circle');
      circle.setAttribute('r', radius);
      circle.setAttribute('fill', fill);
      element.append(circle);
    }
    fireflyGroup.append(element);
    return {
      element,
      // İki rastgele sayının toplamı, onları kulübenin çevresinde yoğunlaştırır.
      x: 800 + (Math.random() + Math.random() - 1) * 480,
      y: random(640, 790),
      speed: random(0.15, 0.4),
      phase: random(0, TAU),
    };
  });

  function updateFireflies() {
    if (fireflyGroup.style.display === 'none') return;
    for (const { element, x, y, speed, phase } of fireflies) {
      const t = clock * speed + phase;
      const dx = Math.sin(t) * 38 + Math.sin(t * 2.3 + phase) * 12;
      const dy = Math.cos(t * 1.4) * 18 + Math.sin(t * 2.9) * 6;
      const blink = clamp(Math.sin(clock * speed * 5 + phase * 3) * 0.8 + 0.35);
      element.setAttribute('transform', `translate(${(x + dx).toFixed(1)} ${(y + dy).toFixed(1)})`);
      element.setAttribute('opacity', blink.toFixed(2));
    }
  }

  // Ekran noktasını, elemanın kendi SVG koordinatlarına çevirir.
  function toLocal(element, event) {
    return new DOMPoint(event.clientX, event.clientY).matrixTransform(element.getScreenCTM().inverse());
  }

  const RIPPLE_LIFE = 3.2; // saniye
  let ripples = [];
  let nextRipple = 4;

  function addRipples(x, y, count) {
    for (let i = 0; i < count; i += 1) {
      const element = document.createElementNS(SVG_NS, 'ellipse');
      element.setAttribute('class', 'ripple');
      element.setAttribute('cx', x);
      element.setAttribute('cy', y);
      element.setAttribute('opacity', 0);
      rippleGroup.append(element);
      ripples.push({ element, age: -i * 0.45 });
    }
  }

  function updateRipples(delta) {
    if (clock >= nextRipple) {
      nextRipple = clock + random(6, 13);
      addRipples(random(800, 930), random(772, 792), 1);
    }
    ripples = ripples.filter((ripple) => {
      ripple.age += delta;
      if (ripple.age >= RIPPLE_LIFE) {
        ripple.element.remove();
        return false;
      }
      const progress = clamp(ripple.age / RIPPLE_LIFE);
      const radius = 62 * Math.sqrt(progress);
      ripple.element.setAttribute('rx', radius.toFixed(1));
      ripple.element.setAttribute('ry', (radius * 0.24).toFixed(1));
      ripple.element.setAttribute('opacity', ripple.age > 0 ? ((1 - progress) * 0.8).toFixed(2) : 0);
      return true;
    });
  }

  const BALLOON_COLORS = [
    ['#e4574c', '#ffe2a6'], ['#3f7fc1', '#f4f0e2'], ['#f0a33a', '#fff1cf'],
    ['#7a5bb0', '#f3c9d8'], ['#2f9a86', '#ffe08a'],
  ];
  const MAX_BALLOONS = 6;
  let balloons = [];

  // Gündüzün balonu şafakta tepelerin ardından yükselir, akşam yine oraya iner.
  function placeDayBalloon() {
    const x = 670 + Math.sin(clock * 0.05) * 90;
    const y = 325 + Math.sin(clock * 0.4) * 9 + (1 - level.balloon) * 390;
    dayBalloon.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)})`);
    dayBalloon.style.display = level.balloon > 0 ? '' : 'none';
  }

  function launchBalloon(x) {
    if (balloons.length >= MAX_BALLOONS) return;
    const [main, stripe] = BALLOON_COLORS[Math.floor(Math.random() * BALLOON_COLORS.length)];
    const element = document.createElementNS(SVG_NS, 'use');
    element.setAttribute('href', '#balloon');
    element.style.setProperty('--b1', main);
    element.style.setProperty('--b2', stripe);
    balloonLayer.prepend(element);
    balloons.push({ element, x, y: 630, scale: random(0.5, 0.8), speed: random(38, 55), phase: random(0, TAU) });
  }

  function updateBalloons(delta) {
    placeDayBalloon();
    balloons = balloons.filter((balloon) => {
      balloon.y -= balloon.speed * delta;
      balloon.x += 7 * delta;
      if (balloon.y < -80) {
        balloon.element.remove();
        return false;
      }
      const x = balloon.x + Math.sin(clock * 0.6 + balloon.phase) * 8;
      balloon.element.setAttribute('transform',
        `translate(${x.toFixed(1)} ${balloon.y.toFixed(1)}) scale(${balloon.scale.toFixed(2)})`);
      return true;
    });
  }

  /* Döngü --------------------------------------------------- */

  function updateHour(delta) {
    // Gece yarısının iki yanı arasında kısa yoldan git.
    const distance = ((targetHour - shownHour + 36) % 24) - 12;
    shownHour = Math.abs(distance) < 0.005
      ? targetHour
      : (shownHour + distance * (1 - Math.exp(-delta * 4)) + 24) % 24;
    if (shownHour !== appliedHour) applyHour(shownHour);
  }

  function frame(now) {
    // Sekme arka plandan dönünce büyük bir sıçrama olmasın.
    const delta = clamp((now - lastFrame) / 1000, 0, 0.05);
    lastFrame = now;
    clock += delta;

    const ease = 1 - Math.exp(-delta * 4);
    pointer.x += (pointer.targetX - pointer.x) * ease;
    pointer.y += (pointer.targetY - pointer.y) * ease;
    setVar('px', pointer.x.toFixed(4));
    setVar('py', pointer.y.toFixed(4));

    updateHour(delta);
    updateSails(delta);
    updateFireflies();
    updateRipples(delta);
    updateBalloons(delta);
    updateMeteors(delta);
    draw();
    frameId = requestAnimationFrame(frame);
  }

  function setPlaying(value) {
    playing = value;
    root.dataset.motion = playing ? 'playing' : 'paused';
    const label = playing ? 'Animasyonu durdur' : 'Animasyonu oynat';
    motionToggle.setAttribute('aria-label', label);
    motionToggle.title = label;

    cancelAnimationFrame(frameId);
    if (playing) {
      lastFrame = performance.now();
      frameId = requestAnimationFrame(frame);
    }
  }

  /* Etkileşim ----------------------------------------------- */

  function onActivate(element, action) {
    element.addEventListener('click', (event) => action(event));
    element.addEventListener('keydown', (event) => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      event.preventDefault();
      if (!event.repeat) action();
    });
  }

  for (const item of lights) {
    onActivate(item, () => {
      item.setAttribute('aria-pressed', item.getAttribute('aria-pressed') !== 'true');
    });
  }

  onActivate(mill, () => {
    if (playing) sailBoost = Math.min(sailBoost + 180, 540);
  });

  onActivate(pond, (event) => {
    if (!playing) return;
    const { x, y } = event ? toLocal(pond, event) : { x: 865, y: 782 };
    addRipples(x, y, 3);
  });

  landscape.addEventListener('click', (event) => {
    const onSky = event.target === landscape || event.target.closest('.layer-clouds, .layer-balloons');
    if (!onSky || !playing) return;
    if (level.stars > 0.5) launchMeteor(event.clientX, event.clientY);
    else launchBalloon(toLocal(balloonLayer, event).x);
  });

  timeSlider.addEventListener('input', () => {
    setFollowClock(false);
    setTargetHour(timeSlider.valueAsNumber / 60);
  });
  nowButton.addEventListener('click', () => setFollowClock(true));

  motionToggle.addEventListener('click', () => setPlaying(!playing));
  reducedMotion.addEventListener('change', (event) => setPlaying(!event.matches));

  addEventListener('pointermove', (event) => {
    if (event.pointerType !== 'mouse') return;
    pointer.targetX = (event.clientX / width) * 2 - 1;
    pointer.targetY = (event.clientY / height) * 2 - 1;
  });
  root.addEventListener('pointerleave', () => {
    pointer.targetX = 0;
    pointer.targetY = 0;
  });

  if (document.fullscreenEnabled) {
    fullscreenToggle.hidden = false;
    fullscreenToggle.addEventListener('click', () => {
      const change = document.fullscreenElement
        ? document.exitFullscreen()
        : root.requestFullscreen();
      change.catch(() => {}); // Tarayıcı reddederse sahne olduğu gibi kalır.
    });
    document.addEventListener('fullscreenchange', () => {
      const label = document.fullscreenElement ? 'Tam ekrandan çık' : 'Tam ekran';
      fullscreenToggle.setAttribute('aria-label', label);
      fullscreenToggle.title = label;
    });
  }

  addEventListener('resize', resize);
  syncClock(); // henüz oynatılmadığı için ilk saat geçişsiz uygulanır
  setInterval(syncClock, 5000);
  updateFireflies();
  resize();
  setPlaying(!reducedMotion.matches);
})();
