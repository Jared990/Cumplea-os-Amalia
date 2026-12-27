// ===== CONFIGURACIÓN =====
// La experiencia se habilita el 27 de diciembre a las 00:00, hora local del dispositivo.
// Después de esa fecha permanece abierta.
const TARGET = new Date(2026, 11, 27, 0, 0, 0, 0);
const PREVIEW = new URLSearchParams(location.search).get('preview') === '1' || /preview\.html$/i.test(location.pathname);
const MSG6 = 'A veces amar es saber acercarse sin asfixiar y quedarse sin invadir. En cada conversación, en cada espera, en cada plan que se aplaza y vuelve a tomar forma, sigo comprobando que lo nuestro no depende de la comodidad del momento, sino de la terquedad de seguir reconociéndonos.';
const MSG7 = 'Gracias por ser la razón detrás de tantas sonrisas mías. Ojalá cada uno de tus días esté lleno de amor, risas y todas las cosas bonitas que mereces.';
const TRACKS = [
  {t:'Te Lo Prometo',m:'Humbe',src:'musica/HUMBE - Te Lo Prometo.mp3',img:'covers/humbe-te-lo-prometo.jpg'},
  {t:'This Side Of Paradise',m:'Coyote Theory',src:'musica/COYOTE THEORY - This Side Of Paradise.mp3',img:'covers/coyote-theory-this-side-of-paradise.jpg'},
  {t:'The First Time',m:'Damiano David',src:'musica/DAMIANO DAVID - The First Time.mp3',img:'covers/damiano-david-funny-little-fears.jpg'},
  {t:'A Dónde Vamos',m:'Morat',src:'musica/MORAT - A Dónde Vamos.mp3',img:'covers/morat-a-donde-vamos.jpg'},
  {t:'Angel',m:'Damiano David',src:'musica/DAMIANO DAVID - Angel.mp3',img:'covers/damiano-david-funny-little-fears.jpg'},
  {t:'Luces De Akira',m:'NEOMAI',src:'musica/NEOMAI - Luces De Akira.mp3',img:'covers/neomai-luces-de-akira.jpg'}
];
// ======================================
const $ = s => document.querySelector(s);
const EC = 'power3.inOut';
let unlocked = false, gateInit = false, current = 1, busy = false;
const nowMs = () => Date.now();

document.body.classList.toggle('preview', PREVIEW);

function targetText() {
  const fecha = TARGET.toLocaleDateString('es-ES', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
  });
  return fecha + ' · 00:00';
}

// --- Indicador de etapas ---
const dots = $('#dots');
for (let i = 0; i < 7; i++) dots.insertAdjacentHTML('beforeend', '<i></i>');
const paintDots = () => [...dots.children].forEach((d, i) => {
  d.className = i + 1 === current ? 'on' : (i + 1 < current ? 'done' : '');
});
paintDots();

// --- Campana (WebAudio, sin archivo) ---
let ac;
const AC = window.AudioContext || window.webkitAudioContext;
function tone(f, t0, d, g) {
  const o = ac.createOscillator(), v = ac.createGain();
  o.type = 'sine';
  o.frequency.value = f;
  o.connect(v);
  v.connect(ac.destination);
  v.gain.setValueAtTime(0, t0);
  v.gain.linearRampToValueAtTime(g, t0 + .012);
  v.gain.exponentialRampToValueAtTime(.0001, t0 + d);
  o.start(t0);
  o.stop(t0 + d + .05);
}
function chime() {
  if (!AC) return;
  ac = ac || new AC();
  if (ac.state === 'suspended') ac.resume();
  const t = ac.currentTime;
  [784, 988, 1175, 1568, 1976].forEach((f, i) => {
    tone(f, t + i * .11, 1.3, .05);
    tone(f * 2, t + i * .11, .8, .014);
  });
}

// --- Cuenta regresiva y apertura programada ---
const pad = n => String(n).padStart(2, '0');
const ids = ['d', 'h', 'm', 's'];
const fmtT = new Intl.DateTimeFormat('es-ES', {
  hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23'
});

function gate(open) {
  open = open || PREVIEW;
  if (gateInit && open === unlocked) return;
  const announce = gateInit && open && !unlocked;
  const b = $('#gift');
  gateInit = true;
  unlocked = open;
  b.classList.toggle('locked', !open);
  b.setAttribute('aria-disabled', String(!open));
  $('#status').textContent = PREVIEW
    ? 'Vista previa · Todas las etapas están habilitadas'
    : open
      ? 'Ya es la fecha ✦ puedes abrir tu regalo'
      : 'Disponible el ' + targetText();
  $('#chip').textContent = PREVIEW ? '◌ VISTA PREVIA' : '● HORA LOCAL';
  if (announce) {
    chime();
    gsap.fromTo(b, {scale:.9}, {scale:1, duration:.9, ease:'elastic.out(1,.4)'});
  }
}

function tick() {
  const t = Math.max(0, Math.floor((TARGET - nowMs()) / 1000));
  const v = [Math.floor(t / 86400), Math.floor(t / 3600) % 24, Math.floor(t / 60) % 60, t % 60];
  ids.forEach((k, i) => {
    const el = $('#' + k), x = pad(v[i]);
    if (el.textContent !== x) {
      el.textContent = x;
      gsap.fromTo(el, {yPercent:35, opacity:0}, {yPercent:0, opacity:1, duration:.5, ease:'power3.out'});
    }
  });
  gate(t <= 0);
  $('#wita').textContent = 'Hora local · ' + fmtT.format(nowMs());
}
tick();
setInterval(tick, 250);

// --- Botón del regalo ---
$('#gift').addEventListener('click', e => {
  const b = e.currentTarget;
  if (!unlocked) {
    gsap.killTweensOf(b);
    gsap.to(b, {
      keyframes: {x:[-10, 10, -8, 8, -4, 4, 0], easeEach:'none'},
      duration:.5,
      onComplete: () => gsap.set(b, {clearProps:'transform'})
    });
    $('#status').textContent = 'Todavía no es la fecha, espera un poquito más ♡ Disponible el ' + targetText();
    gsap.fromTo('#status', {opacity:1, color:'#F2A6A6'}, {opacity:.7, color:'#F4ECE4', duration:2.2});
    return;
  }
  goTo(2);
});
const enter = {};

// --- Transición de etapa: destellos de parallax ---
function parallaxFx(dir) {
  const W = innerWidth, H = innerHeight;
  layers.forEach(({pts, L}) => {
    gsap.killTweensOf(pts.position);
    gsap.timeline()
      .to(pts.position, {x:-dir * (L ? 16 : 7), duration:.9, ease:'power2.in'})
      .to(pts.position, {x:0, duration:2.8, ease:'power3.out'});
  });
  [['.b1', .1, .04], ['.b2', .18, .07], ['.b3', .06, .1]].forEach(([s, kx, ky]) => {
    gsap.killTweensOf(s);
    gsap.timeline()
      .to(s, {'--tx':-dir * W * kx + 'px', '--ty':dir * H * ky + 'px', duration:.9, ease:'power2.in'})
      .to(s, {'--tx':'0px', '--ty':'0px', duration:2.8, ease:'power3.out'});
  });
  for (let i = 0; i < 26; i++) {
    const orb = i >= 18, dp = Math.random(), s = document.createElement('i');
    const w = orb ? 14 + dp * 46 : 60 + dp * 240;
    const h = orb ? w : 1 + dp * 2.6;
    const y0 = Math.random() * H;
    s.className = orb ? 'orb' : 'streak';
    s.style.cssText = `width:${w}px;height:${h}px;opacity:${.25 + dp * .6}` +
      (orb ? '' : `;background:linear-gradient(to ${dir > 0 ? 'left' : 'right'},transparent,${Math.random() < .65 ? '#E6C594' : '#F2A6A6'})`);
    document.body.append(s);
    gsap.fromTo(s,
      {x:dir > 0 ? W + 60 : -w - 60, y:y0},
      {x:dir > 0 ? -w - 60 : W + 60, y:y0 + dir * (40 + dp * 90), duration:(orb ? 1.9 : 1.5) - dp * .9, delay:Math.random() * .6, ease:'none', onComplete:() => s.remove()}
    );
  }
}

// --- Cambio de etapa con parallax por capas ---
function goTo(n) {
  const from = $(`[data-stage="${current}"]`), to = $(`[data-stage="${n}"]`);
  if (!to || n === current || busy || (current === 1 && n > 1 && !unlocked)) return;
  busy = true;
  const dir = n > current ? 1 : -1, W = innerWidth;
  const dep = i => .55 + (i % 4) * .35;
  const kids = el => [...el.children].filter(c => !c.classList.contains('petals'));
  parallaxFx(dir);
  gsap.to(C.position, {z:10 - dir * 3, duration:.9, ease:EC});
  kids(from).forEach((c, i) => gsap.to(c, {x:-dir * W * .55 * dep(i), duration:.95, ease:'power2.in'}));
  gsap.to(from, {
    opacity:0, duration:.55, delay:.4, ease:'power1.in',
    onComplete: () => {
      kids(from).forEach(c => gsap.set(c, {clearProps:'x'}));
      from.classList.remove('active');
      gsap.set(from, {clearProps:'all'});
      to.classList.add('active');
      current = n;
      paintDots();
      paintPreview();
      kids(to).forEach((c, i) => gsap.fromTo(c,
        {x:dir * W * .55 * dep(i)},
        {x:0, duration:1.5, ease:'power3.out', clearProps:'x'}
      ));
      gsap.fromTo(to, {opacity:0}, {
        opacity:1, duration:.7, ease:'power1.out', clearProps:'opacity',
        onComplete: () => { busy = false; paintPreview(); }
      });
      gsap.to(C.position, {z:10, duration:1.5, ease:EC});
      if (enter[n]) enter[n]();
    }
  });
}

// --- Entrada inicial ---
gsap.from('.l1,.l2', {y:40, opacity:0, filter:'blur(12px)', duration:1.5, stagger:.2, ease:'power3.out', delay:.3});
gsap.from('.r:not(.display)', {y:24, opacity:0, duration:1.1, stagger:.12, ease:'power3.out', delay:.6});

// --- Three.js: estrellas suaves ---
const R = new THREE.WebGLRenderer({canvas:$('#stars'), alpha:true, antialias:true});
R.setPixelRatio(Math.min(devicePixelRatio, 2));
const S = new THREE.Scene(), C = new THREE.PerspectiveCamera(60, 1, .1, 100);
C.position.z = 10;
const tc = document.createElement('canvas');
tc.width = tc.height = 64;
const x = tc.getContext('2d'), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
gr.addColorStop(0, 'rgba(255,255,255,1)');
gr.addColorStop(.3, 'rgba(255,255,255,.45)');
gr.addColorStop(1, 'rgba(255,255,255,0)');
x.fillStyle = gr;
x.fillRect(0, 0, 64, 64);
const tex = new THREE.CanvasTexture(tc);
const cols = [new THREE.Color('#E6C594'), new THREE.Color('#F2A6A6'), new THREE.Color('#ffffff')];
const layers = [];
for (let L = 0; L < 2; L++) {
  const N = 320, p = new Float32Array(N * 3), c = new Float32Array(N * 3);
  for (let k = 0; k < N; k++) {
    p.set([(Math.random() - .5) * 48, (Math.random() - .5) * 28, (Math.random() - .5) * 30], k * 3);
    const q = cols[Math.floor(Math.random() * 3)];
    c.set([q.r, q.g, q.b], k * 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  const m = new THREE.PointsMaterial({size:L ? .34 : .2, map:tex, vertexColors:true, transparent:true, depthWrite:false, blending:THREE.AdditiveBlending});
  const pts = new THREE.Points(g, m);
  S.add(pts);
  layers.push({pts, m, L});
}
function rs() {
  R.setSize(innerWidth, innerHeight);
  C.aspect = innerWidth / innerHeight;
  C.updateProjectionMatrix();
}
rs();
addEventListener('resize', rs);
let mx = 0, my = 0;
addEventListener('pointermove', e => {
  mx = e.clientX / innerWidth - .5;
  my = e.clientY / innerHeight - .5;
});
(function loop(t) {
  layers.forEach(({pts, m, L}) => {
    pts.rotation.y = t / (L ? 70000 : 110000);
    pts.rotation.x = Math.sin(t / 16000) * .05;
    m.opacity = .55 + .4 * Math.sin(t / (L ? 1100 : 1700) + L * 2);
  });
  C.position.x += (mx * 1.6 - C.position.x) * .03;
  C.position.y += (-my * 1 - C.position.y) * .03;
  C.lookAt(0, 0, 0);
  R.render(S, C);
  requestAnimationFrame(loop);
})(0);

// ===== ETAPA 2: reproductor =====
// Cuando tengamos la canción, coloca el archivo junto a la página y escribe su ruta en src.
// Si src está vacío, suena una melodía provisional generada por el navegador.
const SYNTH = [
  {bpm:68, root:60, beats:4, wave:'triangle', prog:[[0,4,7],[7,11,14],[9,12,16],[5,9,12]], pat:[0,1,2,1,2,1,0,2]},
  {bpm:76, root:62, beats:4, wave:'sine', prog:[[0,4,7],[9,12,16],[5,9,12],[7,11,14]], pat:[0,2,1,2,0,2,1,2]},
  {bpm:84, root:57, beats:3, wave:'triangle', prog:[[0,3,7],[8,12,15],[5,8,12],[7,11,14]], pat:[0,1,2,1,2,1]},
  {bpm:92, root:64, beats:4, wave:'triangle', prog:[[0,4,7],[5,9,12],[7,11,14],[0,4,7]], pat:[0,1,2,2,1,2,1,0]},
  {bpm:64, root:58, beats:4, wave:'sine', prog:[[0,4,7],[7,11,14],[9,12,16],[4,7,11]], pat:[0,1,2,1,0,1,2,1]}
];
const Music = (() => {
  let mg, timer, tr = null, step = 0, nextT = 0, stopTO, endTO, el = null, playing = false, t0 = 0, vol = .85, onEnd = null;
  const dur0 = 210;
  function init() {
    if (mg) return;
    ac = ac || new AC();
    mg = ac.createGain();
    mg.gain.value = 0;
    const lp = ac.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 2800;
    const dl = ac.createDelay(1), fb = ac.createGain(), wet = ac.createGain();
    dl.delayTime.value = .34;
    fb.gain.value = .38;
    wet.gain.value = .35;
    mg.connect(lp);
    lp.connect(ac.destination);
    lp.connect(dl);
    dl.connect(fb);
    fb.connect(dl);
    dl.connect(wet);
    wet.connect(ac.destination);
  }
  const fr = m => 440 * Math.pow(2, (m - 69) / 12);
  function note(m, t, d, g, type) {
    const o = ac.createOscillator(), v = ac.createGain();
    o.type = type;
    o.frequency.value = fr(m);
    o.connect(v);
    v.connect(mg);
    v.gain.setValueAtTime(0, t);
    v.gain.linearRampToValueAtTime(g, t + .02);
    v.gain.exponentialRampToValueAtTime(.0001, t + d);
    o.start(t);
    o.stop(t + d + .05);
  }
  function sched() {
    if (!tr) return;
    const T = tr, e = 60 / T.bpm / 2, per = T.beats * 2;
    while (nextT < ac.currentTime + .3) {
      const ch = T.prog[Math.floor(step / per) % T.prog.length], pos = step % per;
      if (pos === 0) {
        ch.forEach(x => note(T.root + x - 12, nextT, e * per * 1.05, .045, 'sine'));
        note(T.root - 24, nextT, e * per, .12, 'sine');
      }
      note(T.root + ch[T.pat[pos % T.pat.length] % 3] + (pos % 4 === 3 ? 12 : 0), nextT, e * 4, .085, T.wave);
      if (pos === per - 1 && Math.random() < .6) note(T.root + ch[2] + 24, nextT + e * .5, 1.6, .03, 'sine');
      nextT += e;
      step++;
    }
  }
  function fade(v, d = 1.4) {
    if (el) gsap.to(el, {volume:v * vol, duration:d});
    if (mg) {
      const n = ac.currentTime;
      mg.gain.cancelScheduledValues(n);
      mg.gain.setValueAtTime(mg.gain.value, n);
      mg.gain.linearRampToValueAtTime(v * vol * .9, n + d);
    }
  }
  function hardStop() {
    clearInterval(timer);
    clearTimeout(stopTO);
    clearTimeout(endTO);
    if (el) { el.onended = null; el.pause(); el = null; }
    if (mg) mg.gain.value = 0;
    playing = false;
    tr = null;
  }
  function play(i) {
    hardStop();
    t0 = performance.now();
    const T = TRACKS[i];
    if (T.src) {
      el = new Audio(T.src);
      el.loop = false;
      el.volume = 0;
      el.onended = () => { if (onEnd) onEnd(); };
      el.play().catch(() => {});
      fade(1);
      playing = true;
      return;
    }
    init();
    if (ac.state === 'suspended') ac.resume();
    tr = SYNTH[i % SYNTH.length];
    step = 0;
    nextT = ac.currentTime + .05;
    timer = setInterval(sched, 60);
    sched();
    fade(1);
    playing = true;
    clearTimeout(endTO);
    endTO = setTimeout(() => { if (onEnd) onEnd(); }, dur0 * 1000);
  }
  function stop(d = .8) {
    if (el) el.onended = null;
    clearTimeout(endTO);
    fade(0, d);
    playing = false;
    clearTimeout(stopTO);
    stopTO = setTimeout(() => {
      clearInterval(timer);
      if (el) { el.pause(); el = null; }
      tr = null;
    }, d * 1000 + 80);
  }
  const info = () => {
    if (el && isFinite(el.duration)) return {cur:el.currentTime, dur:el.duration};
    return {cur:playing ? ((performance.now() - t0) / 1000) % dur0 : 0, dur:dur0};
  };
  const seek = f => {
    if (el && isFinite(el.duration)) el.currentTime = f * el.duration;
    else {
      t0 = performance.now() - f * dur0 * 1000;
      if (playing) {
        clearTimeout(endTO);
        endTO = setTimeout(() => { if (onEnd) onEnd(); }, Math.max(0, 1 - f) * dur0 * 1000);
      }
    }
  };
  const setVol = v => {
    vol = v;
    if (el && playing) el.volume = v;
    if (mg && playing) mg.gain.setTargetAtTime(v * .9, ac.currentTime, .05);
  };
  return {play, stop, info, seek, setVol, setOnEnd(fn) { onEnd = fn; }, get playing() { return playing; }};
})();

let sel = -1, committed = false, opened = false, userOff = false;
const ICO = {
  play:'<svg viewBox="0 0 24 24"><path d="M8 5.5v13l11-6.5z"/></svg>',
  pause:'<svg viewBox="0 0 24 24"><path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z"/></svg>',
  prev:'<svg viewBox="0 0 24 24"><path d="M11 6v12l-8.5-6zM21 6v12l-8.5-6z"/></svg>',
  next:'<svg viewBox="0 0 24 24"><path d="M13 6v12l8.5-6zM3 6v12l8.5-6z"/></svg>',
  vlo:'<svg viewBox="0 0 24 24"><path d="M4 9.5v5h3.5L12 19V5L7.5 9.5z"/></svg>',
  vhi:'<svg viewBox="0 0 24 24"><path d="M4 9.5v5h3.5L12 19V5L7.5 9.5z"/><path d="M15 8.5a5 5 0 0 1 0 7M17.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>'
};
const boxT = $('#tracks');
boxT.className = 'pgrid';
boxT.innerHTML = TRACKS.map((T, i) => `
  <button type="button" class="psong" data-i="${i}" style="--d:${i * .06}s" aria-label="Escuchar ${T.t} de ${T.m}" aria-pressed="false">
    <span class="cov" style="${T.img ? `background-image:url('${T.img}')` : `background:linear-gradient(150deg,hsl(${(i * 53 + 8) % 360} 38% 32%),hsl(${(i * 53 + 48) % 360} 42% 14%))`}">
      ${T.img ? '' : '<i>♪</i>'}
      <span class="badge">${ICO.play}</span>
      <span class="eq cardeq" aria-hidden="true"><i></i><i></i><i></i></span>
    </span>
    <span class="nm">${T.t}</span>
    <span class="ar">${T.m}</span>
  </button>
`).join('');
const cards = [...boxT.children];
const fmtM = s => {
  s = Math.max(0, Math.floor(s || 0));
  return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
};
boxT.addEventListener('click', e => {
  const c = e.target.closest('.psong');
  if (!c) return;
  const i = +c.dataset.i;
  if (i === sel && Music.playing) return;
  setTrack(i);
});
function cardsIn() {
  cards.forEach(c => {
    c.style.animation = 'none';
    void c.offsetWidth;
    c.style.animation = '';
  });
  paintTracks();
}
setInterval(() => {
  if (current !== 2 || sel < 0) return;
  const inf = Music.info(), sk = $('#pdSeek');
  if (document.activeElement !== sk) {
    const f = inf.dur ? inf.cur / inf.dur : 0;
    sk.value = f * 1000;
    sk.style.setProperty('--p', f * 100 + '%');
  }
  $('#pdCur').textContent = fmtM(inf.cur);
  $('#pdEnd').textContent = fmtM(inf.dur);
}, 250);
function paintTracks() {
  cards.forEach((c, i) => {
    const on = i === sel && Music.playing;
    c.classList.toggle('sel', i === sel);
    c.classList.toggle('on', on);
    c.setAttribute('aria-pressed', String(i === sel));
    c.querySelector('.badge').innerHTML = on ? ICO.pause : ICO.play;
  });
  const T = sel >= 0 ? TRACKS[sel] : null, cov = $('#pdCover');
  cov.style.backgroundImage = T && T.img ? `url('${T.img}')` : '';
  cov.querySelector('i').style.display = T && T.img ? 'none' : '';
  $('#pdTitle').textContent = T ? T.t : 'Nuestras canciones';
  $('#pdArtist').textContent = T ? T.m : 'Toca una portada para empezar';
  $('#pdState').textContent = Music.playing ? 'Sonando ahora' : (T ? 'En pausa' : 'Elige una canción');
  $('#pdPlay').innerHTML = Music.playing ? ICO.pause : ICO.play;
  $('#pdPlay').disabled = sel < 0;
  $('#pdock').classList.toggle('on', Music.playing);
  $('#mstop').classList.toggle('show', Music.playing);
}
function mpPaint() {
  $('#mp').classList.toggle('on', Music.playing);
  $('#mpPlay').textContent = Music.playing ? '❚❚' : '▶';
  $('#mpTitle').textContent = sel >= 0 ? TRACKS[sel].t : '-';
}
function setTrack(i) {
  sel = i;
  userOff = false;
  Music.play(i);
  $('#hint').textContent = committed
    ? `Ahora suena "${TRACKS[i].t}"`
    : `Elegida: "${TRACKS[i].t}" · ahora toca el prisma`;
  paintTracks();
  mpPaint();
}
// Al terminar una canción, sigue la siguiente de la lista (sin silencios).
Music.setOnEnd(() => {
  if (sel >= 0) setTrack((sel + 1) % TRACKS.length);
});
function stopMusic(msg) {
  userOff = true;
  Music.stop(.6);
  if (msg) $('#hint').textContent = msg;
  paintTracks();
  mpPaint();
}
$('#mstop').addEventListener('click', () => stopMusic('Música detenida. Puedes elegir otra canción cuando quieras ♡'));
const stepTrack = d => setTrack(sel < 0 ? (d > 0 ? 0 : TRACKS.length - 1) : (sel + d + TRACKS.length) % TRACKS.length);
$('#pdPrev').addEventListener('click', () => stepTrack(-1));
$('#pdNext').addEventListener('click', () => stepTrack(1));
$('#pdPlay').addEventListener('click', () => {
  if (sel < 0) return;
  Music.playing ? stopMusic() : setTrack(sel);
});
$('#pdSeek').addEventListener('input', e => {
  if (sel < 0) return;
  Music.seek(e.target.value / 1000);
  e.target.style.setProperty('--p', e.target.value / 10 + '%');
});
$('#pdVol').addEventListener('input', e => {
  Music.setVol(e.target.value / 100);
  e.target.style.setProperty('--p', e.target.value + '%');
});
$('#mpPlay').addEventListener('click', () => {
  if (sel < 0) return;
  Music.playing ? stopMusic() : setTrack(sel);
});
$('#mpNext').addEventListener('click', () => setTrack((sel + 1) % TRACKS.length));
$('#mpPrev').addEventListener('click', () => setTrack((sel + TRACKS.length - 1) % TRACKS.length));

// --- Ave luminosa ---
function bez(p, u) {
  const a = 1 - u;
  return [
    a * a * a * p[0][0] + 3 * a * a * u * p[1][0] + 3 * a * u * u * p[2][0] + u * u * u * p[3][0],
    a * a * a * p[0][1] + 3 * a * a * u * p[1][1] + 3 * a * u * u * p[2][1] + u * u * u * p[3][1]
  ];
}
function mkLove(size, x, y, fill) {
  const d = document.createElement('div');
  d.className = 'lvw';
  d.style.cssText = `width:${size}px;height:${size * .95}px`;
  d.innerHTML = `<svg viewBox="0 0 1 1" preserveAspectRatio="none"><path d="M0.5 1C0.1 0.7 0 0.5 0 0.3C0 0.12 0.13 0 0.27 0C0.4 0 0.47 0.07 0.5 0.16C0.53 0.07 0.6 0 0.73 0C0.87 0 1 0.12 1 0.3C1 0.5 0.9 0.7 0.5 1Z" fill="${fill || 'url(#lvg)'}"/></svg>`;
  document.body.append(d);
  gsap.set(d, {x, y, xPercent:-50, yPercent:-50});
  return d;
}
function loveBurst(x, y, k) {
  const F = ['#F2A6A6', '#E6C594', '#fff6e6', '#f7b9c6'];
  for (let i = 0; i < k; i++) {
    const d = mkLove(8 + Math.random() * 20, x, y, F[Math.random() * 4 | 0]);
    const a = Math.random() * 6.283, m = 70 + Math.random() * 190;
    gsap.set(d, {rotation:Math.random() * 60 - 30, scale:0});
    gsap.to(d, {scale:1, duration:.25, ease:'back.out(2)'});
    gsap.to(d, {x:x + Math.cos(a) * m, y:y + Math.sin(a) * m - 30, rotation:'+=' + (Math.random() * 140 - 70), duration:1.3 + Math.random() * .9, ease:'power2.out'});
    gsap.to(d, {opacity:0, duration:.7, delay:1 + Math.random() * .7, ease:'power1.in', onComplete:() => d.remove()});
  }
}
function birdTravel(n, from) {
  const toS = $(`[data-stage="${n}"]`), fromS = $(`[data-stage="${current}"]`);
  if (!toS || busy) return;
  busy = true;
  paintPreview();
  const W = innerWidth, H = innerHeight, R = Math.hypot(W, H), bd = $('#bird');
  const b = {x:from.x, y:from.y}, st = {sc:.6};
  const COL = ['#E6C594', '#F2A6A6', '#fff6e6'];
  const kids = el => [...el.children].filter(c => !c.classList.contains('petals'));
  const clr = c => {
    c.classList.remove('kz');
    ['--kx', '--ky', '--ks'].forEach(p => c.style.removeProperty(p));
  };
  const mkd = (cls, css) => {
    const d = document.createElement('div');
    d.className = cls;
    if (css) d.style.cssText = css;
    document.body.append(d);
    return d;
  };
  const upd = () => C.updateProjectionMatrix();
  const mb = document.querySelectorAll('.mesh i');
  const A = [W * .25, H * .28], B = [W * .3, H * .7], Cc = [W * .72, H * .3];
  const D = [W * .4, H * .58], I = [W * .5, H * .45], S3 = [W * .92, -70];
  let px = b.x, py = b.y, face = 1, rot = 0, done = false, fr = 0;
  const trail = (x, y, col, sz) => {
    const t = mkd('trail');
    gsap.set(t, {x:x + (Math.random() - .5) * 8, y:y + (Math.random() - .5) * 8, scale:(.6 + Math.random() * 1.4) * (sz || 1), backgroundColor:col});
    gsap.to(t, {x:'+=' + ((Math.random() - .5) * 40), y:'+=' + (8 + Math.random() * 28), scale:0, opacity:0, duration:1, ease:'power1.out', onComplete:() => t.remove()});
  };
  gsap.set(bd, {xPercent:-50, yPercent:-50, x:b.x, y:b.y, scaleX:.6, scaleY:.6, rotation:0, rotationX:0, opacity:0, transformPerspective:700});
  const wing = gsap.timeline({repeat:-1, yoyo:true});
  wing.fromTo('#wA', {rotation:-22, svgOrigin:'66 48'}, {rotation:34, svgOrigin:'66 48', duration:.18, ease:'sine.inOut'}, 0)
    .fromTo('#wB', {rotation:-10, svgOrigin:'66 48'}, {rotation:24, svgOrigin:'66 48', duration:.18, ease:'sine.inOut'}, 0);
  const mkH = sz => {
    const d = mkLove(sz, -300, -300);
    gsap.set(d, {opacity:0});
    gsap.to(d.firstChild, {scale:1.14, duration:.32, yoyo:true, repeat:-1, ease:'sine.inOut'});
    return d;
  };
  const H1 = mkH(70), H2 = mkH(70), H3 = mkH(104), tl = gsap.timeline();
  const leg = (T, at, dur, ex, ey) => tl
    .to(b, {x:T[0], duration:dur, ease:ex}, at)
    .to(b, {y:T[1], duration:dur, ease:ey}, at);
  const shoot = (Hh, S, T, at, dur) => {
    const k = 1.8;
    tl.set(Hh, {opacity:1, x:S[0], y:S[1]}, at)
      .to(Hh, {x:S[0] + (T[0] - S[0]) * k, y:S[1] + (T[1] - S[1]) * k, duration:dur * k, ease:'none'}, at)
      .to(Hh, {opacity:0, duration:.25}, at + dur * k - .25)
      .add(() => Hh.remove(), at + dur * k + .05);
  };
  const roll = (at, dir) => tl
    .fromTo(bd, {rotationX:0}, {rotationX:360 * dir, duration:.45, ease:'power2.inOut'}, at)
    .call(() => sparksFrom(b.x, b.y, 12), null, at);
  tl.to(bd, {opacity:1, duration:.3}, 0)
    .to(st, {sc:1, duration:.7}, 0)
    .to(fromS, {opacity:0, duration:.45, ease:'power2.out'}, .05)
    .to('nav,#mp', {opacity:0, duration:.45}, .05)
    .to('.mesh,#stars', {opacity:.4, duration:.8}, .05);
  leg(A, 0, 1.0, 'sine.inOut', 'power2.out');
  shoot(H1, [W + 80, H * .14], A, .4, .85);
  leg(B, 1.05, .42, 'power3.out', 'power2.inOut');
  roll(1.05, 1);
  shoot(H2, [-70, H + 60], B, 1.35, .65);
  leg(Cc, 1.95, .42, 'power3.out', 'power2.inOut');
  roll(1.95, -1);
  tl.fromTo(H3, {opacity:0}, {opacity:1, duration:.2}, 2.3);
  tl.to(C, {fov:84, duration:1.2, ease:'power2.in', onUpdate:upd}, 2.3);
  leg(D, 2.5, .45, 'power3.out', 'sine.inOut');
  roll(2.5, 1);
  leg(I, 2.95, .5, 'power2.out', 'power2.out');
  const step = () => {
    if (done) return;
    const t = tl.time(), vx = b.x - px, vy = b.y - py;
    px = b.x;
    py = b.y;
    if (Math.abs(vx) > .8) face = vx < 0 ? -1 : 1;
    rot += (Math.max(-45, Math.min(45, face * Math.atan2(vy, Math.abs(vx) + 1) * 180 / Math.PI)) - rot) * .2;
    gsap.set(bd, {x:b.x, y:b.y, scaleX:face * st.sc, scaleY:st.sc, rotation:rot});
    if (++fr % 2 === 0) {
      if (Math.hypot(vx, vy) > 1.2) trail(b.x - face * 10, b.y + 4, COL[Math.random() * 3 | 0]);
      [H1, H2].forEach(h => {
        if (+gsap.getProperty(h, 'opacity') > 0) trail(gsap.getProperty(h, 'x'), gsap.getProperty(h, 'y'), '#F2A6A6', .8);
      });
    }
    if (t >= 2.3) {
      const f = Math.min(1, Math.pow((t - 2.3) / 1.2, 2));
      const hx = S3[0] + (b.x - S3[0]) * f;
      const hy = S3[1] + (b.y - S3[1]) * f + Math.sin(t * 14) * 34 * (1 - f);
      gsap.set(H3, {x:hx, y:hy, rotation:Math.sin(t * 9) * 12});
      if (fr % 2 === 0) trail(hx, hy, '#F2A6A6', 1.2);
    }
    const nx = b.x / W - .5, ny = b.y / H - .5;
    layers.forEach(({pts, L}) => {
      pts.position.x = -nx * (L ? 10 : 4);
      pts.position.y = ny * (L ? 5 : 2);
    });
    mb.forEach((e, i) => {
      e.style.setProperty('--tx', (-nx * W * [.08, .14, .05][i]) + 'px');
      e.style.setProperty('--ty', (-ny * H * .04 * (i + 1)) + 'px');
    });
  };
  tl.eventCallback('onUpdate', step);
  const hit = () => {
    done = true;
    const hx = b.x, hy = b.y;
    wing.timeScale(.3);
    gsap.killTweensOf(H3.firstChild);
    H3.style.filter = 'none';
    H3.style.zIndex = 96;
    gsap.set(H3, {x:hx, y:hy, rotation:0});
    gsap.to(bd, {scaleX:face * 1.45, scaleY:1.45, duration:.14, yoyo:true, repeat:1});
    gsap.to(bd, {opacity:0, duration:.45, delay:.3, onComplete:() => wing.kill()});
    const fl = mkd('flash');
    gsap.fromTo(fl, {opacity:0}, {opacity:.6, duration:.12, yoyo:true, repeat:1, ease:'power1.out', onComplete:() => fl.remove()});
    gsap.fromTo('main', {x:0, y:0}, {keyframes:{x:[-8, 7, -5, 3, 0], y:[3, -5, 2, -1, 0], easeEach:'power1.inOut'}, duration:.5, clearProps:'transform'});
    sparksFrom(hx, hy, 44);
    loveBurst(hx, hy, 36);
    gsap.fromTo(C, {fov:84}, {fov:62, duration:1.4, ease:'power3.out', onUpdate:upd});
    gsap.to(H3, {scale:R * 2.6 / 104, duration:.9, delay:.25, ease:'power3.in', onComplete:swap});
  };
  const swap = () => {
    kids(fromS).forEach(clr);
    fromS.classList.remove('active');
    gsap.set(fromS, {clearProps:'all'});
    toS.classList.add('active');
    current = n;
    paintDots();
    paintPreview();
    const hx = b.x, hy = b.y;
    const tk = kids(toS);
    const pos = tk.map(c => {
      const r = c.getBoundingClientRect();
      return [hx - (r.left + r.width / 2), hy - (r.top + r.height / 2), r.width || 1, r.height || 1];
    });
    tk.forEach((c, i) => {
      const [dx, dy, w, h] = pos[i];
      gsap.fromTo(c, {xPercent:dx / w * 100, yPercent:dy / h * 100, scale:.15}, {xPercent:0, yPercent:0, scale:1, duration:1.8, ease:'expo.out', delay:.35 + i * .1});
    });
    gsap.to(H3, {opacity:0, duration:1, ease:'power1.inOut', onComplete:() => { H3.remove(); busy = false; paintPreview(); }});
    gsap.to('nav', {opacity:1, duration:1, clearProps:'opacity'});
    gsap.set('#mp', {clearProps:'opacity'});
    gsap.to('.mesh,#stars', {opacity:1, duration:1.2, clearProps:'opacity'});
    gsap.to(C.position, {z:10, duration:1.5, ease:EC});
    gsap.to(C, {fov:60, duration:1.6, ease:EC, onUpdate:upd});
    layers.forEach(({pts}) => gsap.to(pts.position, {x:0, y:0, duration:1.8, ease:EC}));
    gsap.to(mb, {'--tx':'0px', '--ty':'0px', duration:1.8, ease:EC});
    if (enter[n]) enter[n]();
  };
  tl.add(hit, 3.5);
}
function sparksFrom(x, y, k) {
  for (let i = 0; i < k; i++) {
    const d = document.createElement('div');
    d.className = 'trail';
    document.body.append(d);
    const a = Math.random() * 6.283, m = 60 + Math.random() * 140;
    gsap.set(d, {x, y});
    gsap.to(d, {x:x + Math.cos(a) * m, y:y + Math.sin(a) * m, scale:0, opacity:0, duration:1.1 + Math.random() * .6, ease:'power2.out', onComplete:() => d.remove()});
  }
}

// --- Prisma de cristal del regalo ---
const pc = $('#pc'), PR = new THREE.WebGLRenderer({canvas:pc, alpha:true, antialias:true});
PR.setPixelRatio(Math.min(devicePixelRatio, 2));
const PS = new THREE.Scene(), PCam = new THREE.PerspectiveCamera(40, 1, .1, 50);
PCam.position.z = 5.4;
const pgeo = new THREE.OctahedronGeometry(1.2, 0);
const pmat = new THREE.ShaderMaterial({
  transparent:true, depthWrite:false, blending:THREE.AdditiveBlending, side:THREE.DoubleSide,
  uniforms:{time:{value:0}, glow:{value:1}},
  vertexShader:'varying vec3 vN;varying vec3 vP;void main(){vN=normalize(normalMatrix*normal);vec4 mv=modelViewMatrix*vec4(position,1.);vP=-mv.xyz;gl_Position=projectionMatrix*mv;}',
  fragmentShader:'varying vec3 vN;varying vec3 vP;uniform float time;uniform float glow;void main(){float f=pow(1.-abs(dot(normalize(vN),normalize(vP))),2.);vec3 c=mix(vec3(.9,.77,.58),vec3(.95,.65,.65),.5+.5*sin(time*1.2+vN.y*3.));gl_FragColor=vec4(c*(f*1.7+.15)*glow,min(1.,(f*.9+.14)*glow));}'
});
const edges = new THREE.LineSegments(
  new THREE.EdgesGeometry(pgeo),
  new THREE.LineBasicMaterial({color:0xE6C594, transparent:true, opacity:.9})
);
const inner = new THREE.Mesh(
  new THREE.OctahedronGeometry(.55, 0),
  new THREE.MeshBasicMaterial({color:0xF2A6A6, wireframe:true, transparent:true, opacity:.7})
);
const grp = new THREE.Group();
grp.add(new THREE.Mesh(pgeo, pmat), edges, inner);
grp.scale.set(1, 1.45, 1);
PS.add(grp);
const PX = {spin:.006, sc:1, tx:0, ty:0};
function prismSize() {
  const w = $('#prism').clientWidth;
  if (w) PR.setSize(w, w, false);
}
addEventListener('resize', prismSize);
addEventListener('pointermove', e => {
  if (current !== 2) return;
  const r = pc.getBoundingClientRect();
  PX.ty = ((e.clientX - r.left) / r.width - .5) * 1.2;
  PX.tx = ((e.clientY - r.top) / r.height - .5) * .9;
});
(function pl(t) {
  if (current === 2) {
    pmat.uniforms.time.value = t / 1000;
    grp.rotation.y += PX.spin;
    grp.rotation.x += (PX.tx - grp.rotation.x) * .06;
    grp.position.y = Math.sin(t / 900) * .12;
    inner.rotation.y -= PX.spin * 2;
    grp.scale.set(PX.sc, 1.45 * PX.sc, PX.sc);
    PR.render(PS, PCam);
  }
  requestAnimationFrame(pl);
})(0);

enter[2] = () => {
  opened = false;
  prismSize();
  PX.sc = 1;
  PX.spin = .006;
  pmat.uniforms.glow.value = 1;
  edges.material.opacity = .9;
  gsap.set('#pc', {opacity:1});
  cardsIn();
  gsap.from('#prism', {scale:.6, opacity:0, duration:1.1, ease:'power3.out'});
};

// --- Abrir el regalo ---
function openGift() {
  if (opened || busy) return;
  if (sel < 0) {
    const p = $('#prism');
    gsap.killTweensOf(p);
    gsap.to(p, {keyframes:{x:[-10, 10, -8, 8, -4, 4, 0], easeEach:'none'}, duration:.5, onComplete:() => gsap.set(p, {clearProps:'transform'})});
    $('#hint').textContent = 'Elige la canción primero ♡';
    gsap.fromTo('#hint', {opacity:1, color:'#F2A6A6'}, {opacity:.7, color:'#F4ECE4', duration:2});
    return;
  }
  opened = true;
  committed = true;
  if (!userOff && !Music.playing) Music.play(sel);
  chime();
  mpPaint();
  $('#mp').classList.add('show');
  const r = $('#prism').getBoundingClientRect(), c = {x:r.left + r.width / 2, y:r.top + r.height / 2};
  gsap.to(PX, {sc:1.6, spin:.09, duration:.8, ease:'power2.out'});
  gsap.to(pmat.uniforms.glow, {value:3, duration:.6});
  sparksFrom(c.x, c.y, 36);
  gsap.delayedCall(.6, () => {
    gsap.to('#pc', {opacity:0, duration:.6});
    gsap.to(edges.material, {opacity:0, duration:.6});
    birdTravel(3, c);
  });
}
$('#prism').addEventListener('click', openGift);
$('#prism').addEventListener('keydown', e => {
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    openGift();
  }
});

// ===== ETAPA 3: carta =====
function splitGold(el, lines) {
  el.innerHTML = lines.map(l => `<span class="gl">${l.split(' ').map(w => `<span class="gw">${[...w].map(c => `<span class="gc">${c}</span>`).join('')}</span>`).join(' ')}</span>`).join('');
}
function goldIn(el, delay) {
  const w = el.getBoundingClientRect().width || 600;
  el.style.setProperty('--w', w + 'px');
  el.querySelectorAll('.gc').forEach(c => c.style.setProperty('--ox', c.offsetLeft + 'px'));
  el._tw && el._tw.kill();
  el._tw = gsap.fromTo(el, {'--sh':'0px'}, {'--sh':w + 'px', duration:5, repeat:-1, ease:'none'});
  gsap.fromTo(el.querySelectorAll('.gc'),
    {opacity:0, y:50, rotationX:-90, transformPerspective:600},
    {opacity:1, y:0, rotationX:0, duration:1.1, stagger:.05, delay, ease:'power3.out'}
  );
}
const h3 = $('#h3'), sub3 = $('#sub3'), from3 = $('#from3');
splitGold(h3, ['Un día para celebrar']);
sub3.innerHTML = sub3.textContent.split(' ').map(w => `<span class="sw">${[...w].map(c => `<span class="sc">${c}</span>`).join('')}</span>`).join(' ');
from3.innerHTML = from3.textContent.split(' ').map(w => `<span class="sw">${[...w].map(c => `<span class="sc">${c}</span>`).join('')}</span>`).join(' ');
enter[3] = () => {
  goldIn(h3, .3);
  gsap.fromTo('#sub3 .sc',
    {opacity:0, y:14, filter:'blur(6px)'},
    {opacity:1, y:0, filter:'blur(0px)', duration:.9, stagger:.035, delay:1.4, ease:'power3.out'}
  );
  gsap.fromTo('#from3 .sc',
    {opacity:0, y:14, filter:'blur(6px)'},
    {opacity:1, y:0, filter:'blur(0px)', duration:.9, stagger:.05, delay:2, ease:'power3.out'}
  );
  gsap.fromTo('#letterBtn', {opacity:0, y:20}, {opacity:1, y:0, duration:1, delay:2.8, ease:'power3.out'});
};
function birdNav(n, el) {
  if (busy) return;
  const r = el.getBoundingClientRect();
  birdTravel(n, {x:r.left + r.width / 2, y:r.top + r.height / 2});
}
$('#letterBtn').addEventListener('click', e => birdNav(4, e.currentTarget));

// ===== ETAPA 4: carta completa =====
const h4 = $('#h4');
splitGold(h4, ['Hoy no es solo un aniversario más de tu nacimiento; es el día en que el calendario se quedó corto para explicar lo que significas.']);
enter[4] = () => {
  goldIn(h4, .2);
  gsap.fromTo('.memory-letter',
    {opacity:0, y:36, scale:.97},
    {opacity:1, y:0, scale:1, duration:1.2, ease:'power3.out'}
  );
  gsap.fromTo('.memory-letter p',
    {opacity:0, y:16, filter:'blur(6px)'},
    {opacity:1, y:0, filter:'blur(0px)', duration:1, stagger:.14, delay:.45, ease:'power2.out'}
  );
  gsap.fromTo('#nextBtn', {opacity:0, y:20}, {opacity:1, y:0, duration:1, delay:1.4, ease:'power3.out'});
};
$('#nextBtn').addEventListener('click', e => birdNav(5, e.currentTarget));

// ===== ETAPA 5: máquina de escribir =====
let twT;
function typeIt(done) {
  let i = 0;
  const a = $('#twA'), b = $('#twB');
  (function nx() {
    a.textContent = MSG6.slice(0, i);
    b.textContent = MSG6.slice(i);
    if (i >= MSG6.length) { done && done(); return; }
    const c = MSG6[i++];
    twT = gsap.delayedCall(.03 + Math.random() * .05 + (c === ',' ? .22 : /[.!?]/.test(c) ? .45 : 0), nx);
  })();
}
enter[5] = () => {
  twT && twT.kill();
  $('#twA').textContent = '';
  $('#twB').textContent = MSG6;
  $('#lastBtn').classList.add('hid');
  gsap.fromTo('#heart',
    {opacity:0, scale:.7},
    {
      opacity:1, scale:1, duration:1.4, ease:'back.out(1.4)', clearProps:'transform,opacity',
      onComplete: () => {
        gsap.to('#heart', {scale:1.025, duration:.9, repeat:-1, yoyo:true, ease:'sine.inOut'});
      }
    }
  );
  gsap.delayedCall(1.4, () => typeIt(() => {
    const b = $('#lastBtn');
    b.classList.remove('hid');
    gsap.from(b, {opacity:0, y:20, duration:1, ease:'power3.out'});
  }));
};
$('#lastBtn').addEventListener('click', e => birdNav(6, e.currentTarget));

// ===== ETAPA 6: final y fuegos artificiales =====
const h7 = $('#h7');
splitGold(h7, ['Feliz cumpleaños,', 'mi cielo']);
$('#sub7').textContent = MSG7;
const FN = 1400;
const fp = new Float32Array(FN * 3), fc = new Float32Array(FN * 3);
const fv = new Float32Array(FN * 3), fl = new Float32Array(FN);
const fg = new THREE.BufferGeometry();
fg.setAttribute('position', new THREE.BufferAttribute(fp, 3));
const fa = new Float32Array(FN);
fg.setAttribute('aC', new THREE.BufferAttribute(fc, 3));
fg.setAttribute('aA', new THREE.BufferAttribute(fa, 1));
const fU = {map:{value:tex}, k:{value:1}};
const fmat = new THREE.ShaderMaterial({
  uniforms:fU, transparent:true, depthWrite:false, blending:THREE.AdditiveBlending,
  vertexShader:'attribute vec3 aC;attribute float aA;uniform float k;varying vec3 vC;varying float vA;void main(){vC=aC;vA=aA;vec4 mv=modelViewMatrix*vec4(position,1.);gl_PointSize=k/-mv.z;gl_Position=projectionMatrix*mv;}',
  fragmentShader:'uniform sampler2D map;varying vec3 vC;varying float vA;void main(){gl_FragColor=vec4(vC,texture2D(map,gl_PointCoord).a*vA);}'
});
const fk = () => { fU.k.value = .26 * Math.min(devicePixelRatio, 2) * innerHeight * .5; };
fk();
addEventListener('resize', fk);
const fpts = new THREE.Points(fg, fmat);
fpts.frustumCulled = false;
S.add(fpts);
let fi = 0, fT;
function burst() {
  const ar = innerWidth / innerHeight;
  const cx = (Math.random() - .5) * 2 * Math.min(9, 5.5 * ar);
  const cy = .5 + Math.random() * 4.5;
  const cz = -4 + Math.random() * 4;
  const pal = [[1, .78, .45], [1, .93, .75], [.95, .65, .65]][Math.random() * 3 | 0];
  for (let k = 0; k < 90; k++) {
    const i = (fi++ % FN) * 3;
    const a = Math.random() * 6.283;
    const b = Math.acos(2 * Math.random() - 1);
    const sp = 2 + Math.random() * 2.6;
    fp.set([cx, cy, cz], i);
    fv.set([Math.sin(b) * Math.cos(a) * sp, Math.sin(b) * Math.sin(a) * sp, Math.cos(b) * sp], i);
    fc.set(pal, i);
    fl[i / 3] = 1;
  }
  fg.attributes.aC.needsUpdate = true;
}
(function fw() {
  requestAnimationFrame(fw);
  let alive = false;
  for (let i = 0; i < FN; i++) {
    if (fl[i] <= 0) continue;
    alive = true;
    fl[i] -= .0095;
    const j = i * 3, k = fl[i] > 0 ? Math.min(1, fl[i] * 1.6) : 0;
    fv[j] *= .985;
    fv[j + 1] = fv[j + 1] * .985 - .03;
    fv[j + 2] *= .985;
    fp[j] += fv[j] * .016;
    fp[j + 1] += fv[j + 1] * .016;
    fp[j + 2] += fv[j + 2] * .016;
    fa[i] = k;
  }
  if (alive) {
    fg.attributes.position.needsUpdate = true;
    fg.attributes.aA.needsUpdate = true;
  }
})();
enter[6] = () => {
  goldIn(h7, .2);
  gsap.fromTo('#sub7',
    {opacity:0, y:16, filter:'blur(8px)'},
    {opacity:1, y:0, filter:'blur(0px)', duration:1.6, delay:1.6, ease:'power3.out'}
  );
  gsap.fromTo('#growBtn', {opacity:0, y:20}, {opacity:1, y:0, duration:1, delay:2.8, ease:'power3.out'});
  clearInterval(fT);
  burst();
  fT = setInterval(() => {
    if (current !== 6) { clearInterval(fT); return; }
    burst();
    if (Math.random() < .4) setTimeout(burst, 250);
  }, 750);
};
$('#growBtn').addEventListener('click', e => birdNav(7, e.currentTarget));

// ===== ETAPA 7: árbol del amor =====
const NS = 'http://www.w3.org/2000/svg';
const TX = 200, TY = 293;
const mk = (n, a) => {
  const e = document.createElementNS(NS, n);
  for (const k in a) e.setAttribute(k, a[k]);
  return e;
};
const hpt = (t, s, m) => {
  const x = 16 * Math.pow(Math.sin(t), 3);
  const y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
  return [TX + m * s * x, TY - 17 * s - s * y];
};
const PINK = ['#F8C8D4', '#F2A6A6', '#FBD9E0', '#f7b9c6', '#E6C594'];
function blossom(x, y, r, col) {
  const g = mk('g', {class:'bl'});
  g.dataset.x = x.toFixed(1);
  g.dataset.y = y.toFixed(1);
  for (let a = 0; a < 5; a++) {
    const an = a * 1.2566 + Math.random() * .4;
    g.append(mk('circle', {
      cx:(x + Math.cos(an) * r * .8).toFixed(1),
      cy:(y + Math.sin(an) * r * .8).toFixed(1),
      r:(r * .62).toFixed(1),
      fill:col,
      'fill-opacity':.92
    }));
  }
  g.append(mk('circle', {
    cx:x.toFixed(1),
    cy:y.toFixed(1),
    r:(r * .38).toFixed(1),
    fill:col === '#E6C594' ? '#fff6e6' : '#E6C594'
  }));
  return g;
}
(function buildTree() {
  const tbr = $('#tbr'), tbl = $('#tbl'), N = 44;
  [[9, 4.4, 34], [6.6, 3, 20], [4.2, 2, 9]].forEach(([s, w, bc], L) => [1, -1].forEach(m => {
    let d = '';
    for (let k = 0; k <= N; k++) {
      const p = hpt(Math.PI * (1 - k / N), s, m);
      d += (k ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1);
    }
    tbr.append(mk('path', {d, 'stroke-width':w, 'stroke-linejoin':'round', class:'dr br' + L}));
    for (let k = 1; k <= bc; k++) {
      const pr = k / bc, p = hpt(Math.PI * (1 - pr * .98), s, m);
      const g = blossom(
        p[0] + (Math.random() - .5) * 7,
        p[1] + (Math.random() - .5) * 7,
        (L ? 5.5 : 7) + Math.random() * 3,
        PINK[Math.random() * PINK.length | 0]
      );
      g.dataset.p = pr;
      tbl.append(g);
    }
    if (!L) for (let k = 3; k < N; k += 3) {
      const p = hpt(Math.PI * (1 - k / N), 9, m);
      const dx = p[0] - TX, dy = p[1] - (TY - 153), l = Math.hypot(dx, dy) || 1;
      const ux = dx / l, uy = dy / l, e = 9 + Math.random() * 10;
      tbr.append(mk('path', {
        d:`M${p[0].toFixed(1)} ${p[1].toFixed(1)}Q${(p[0] + ux * e / 2 - uy * 4).toFixed(1)} ${(p[1] + uy * e / 2 + ux * 4).toFixed(1)} ${(p[0] + ux * e).toFixed(1)} ${(p[1] + uy * e).toFixed(1)}`,
        'stroke-width':1.6,
        class:'dr tw'
      }));
    }
  }));
  document.querySelectorAll('#tree .dr').forEach(p => {
    p.setAttribute('pathLength', 1);
    p.style.strokeDasharray = '1 1';
  });
})();
let tl8, petalTw = [];
function stopTree() {
  tl8 && tl8.kill();
  petalTw.forEach(t => t.kill());
  petalTw = [];
  $('#petals').innerHTML = '';
}
function startPetals() {
  const L = $('#petals'), W = innerWidth, H = innerHeight;
  for (let i = 0; i < 28; i++) {
    const p = document.createElement('i'), x0 = Math.random() * W * .85, du = 7 + Math.random() * 5;
    p.className = 'petal';
    L.append(p);
    gsap.set(p, {x:x0, y:-30, scale:.6 + Math.random() * .9, rotation:Math.random() * 360, opacity:0});
    petalTw.push(gsap.timeline({repeat:-1, delay:Math.random() * 6})
      .to(p, {opacity:.9, duration:.8}, 0)
      .to(p, {y:H + 40, duration:du, ease:'none'}, 0)
      .to(p, {x:x0 + 120 + Math.random() * 180, duration:du, ease:'sine.inOut'}, 0)
      .to(p, {rotation:'+=360', duration:du, ease:'none'}, 0));
  }
}
enter[7] = () => {
  stopTree();
  tl8 = gsap.timeline();
  const dr = (sel, d, pos, ease = 'power2.inOut') =>
    tl8.fromTo(sel,
      {strokeDashoffset:1, visibility:'hidden'},
      {strokeDashoffset:0, visibility:'visible', duration:d, ease, stagger:sel === '.tw' ? .04 : 0},
      pos
    );
  dr('#trunk,.root', 3.2, 0, 'power1.inOut');
  dr('.br0', 2.8, '-=0.2');
  dr('.br1', 2.4, '-=2.2');
  dr('.br2', 2, '-=2');
  dr('.tw', 1, '-=1.2');
  tl8.addLabel('bloom', '-=1.2');
  document.querySelectorAll('.bl').forEach(g => {
    const x = g.dataset.x, y = g.dataset.y;
    tl8.fromTo(g,
      {opacity:0, scale:0, svgOrigin:x + ' ' + y},
      {opacity:1, scale:1, duration:.9, ease:'back.out(2)'},
      'bloom+=' + (g.dataset.p * 2.4 + Math.random() * .3)
    );
  });
  tl8.add(startPetals, 'bloom+=2')
    .fromTo('#msg8',
      {opacity:0, y:14, filter:'blur(8px)'},
      {opacity:1, y:0, filter:'blur(0px)', duration:2.4, ease:'power2.out'},
      'bloom+=1.6'
    )
    .fromTo('#replayBtn', {opacity:0, y:20}, {opacity:1, y:0, duration:1, ease:'power3.out'}, '>-0.6');
};
$('#replayBtn').addEventListener('click', () => {
  if (busy) return;
  stopTree();
  Music.stop(1);
  committed = false;
  sel = -1;
  opened = false;
  userOff = false;
  $('#mp').classList.remove('show');
  $('#hint').textContent = 'Elige una canción y luego toca el prisma';
  paintTracks();
  mpPaint();
  goTo(1);
});

// Navegación de vista previa (solo con ?preview=1)
function paintPreview() {
  if (!PREVIEW) return;
  $('#previewLabel').textContent = `Vista previa · Etapa ${current} de 7`;
  $('#prevStage').disabled = current === 1 || busy;
  $('#nextStage').disabled = current === 7 || busy;
}
$('#prevStage').addEventListener('click', () => {
  if (current > 1 && !busy) goTo(current - 1);
});
$('#nextStage').addEventListener('click', () => {
  if (current < 7 && !busy) goTo(current + 1);
});
paintPreview();

['.b1', '.b2', '.b3'].forEach(s => gsap.set(s, {'--tx':'0px', '--ty':'0px'}));
