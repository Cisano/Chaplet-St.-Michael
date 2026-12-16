/* Coroncina a San Michele - PWA */
'use strict';

const GR_MICHELE = 40;
const SCALA_CORONCINA = 0.84; // grandezza della coroncina: 1 = tutta l'immagine
const RAPPORTO_OVALE = 1.25;  // altezza / larghezza dell'ovale
const LANG_NAMES = {
  en: 'English', it: 'Italiano', fr: 'Français', de: 'Deutsch',
  es: 'Español', pt: 'Português', ru: 'Русский', pl: 'Polski',
  ro: 'Română', hr: 'Hrvatski', hu: 'Magyar', ja: '日本語', ar: 'العربية'
};

let lang = localStorage.getItem('sm_lang') || (navigator.language || 'en').slice(0, 2);
if (!I18N[lang]) lang = 'en';

function t(key) {
  return (I18N[lang] && I18N[lang][key]) || I18N.en[key] || key;
}

// State
let contatore = 0;
let start = false;
let SoComeSiRecita = true;
let parlato = localStorage.getItem('sm_audio') === '1';
let avanza = localStorage.getItem('sm_auto') === '1';
let terminata = false;
let puoiParlare = false;

// Geometry (recalculated on resize)
let W = 0, H = 0;
let centroX = 0, centroY = 0, raggioX = 0, raggioY = 0, raggioGrano = 0;
let grani = [];

const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');
const prayerBox = document.getElementById('prayerBox');
const beadLabel = document.getElementById('beadLabel');
const startPanel = document.getElementById('startPanel');
const endPanel = document.getElementById('endPanel');
const drawer = document.getElementById('drawer');
const drawerBackdrop = document.getElementById('drawerBackdrop');
const promisesModal = document.getElementById('promisesModal');
const titleEl = document.getElementById('appTitle');
const langSelect = document.getElementById('langSelect');
const audioChk = document.getElementById('audioChk');
const autoChk = document.getElementById('autoChk');
const medagliaImg = new Image();
medagliaImg.src = 'img/michele_medaglietta.png';
const bgImg = new Image();
bgImg.src = 'img/michele_sfondo.jpg';

// TTS
let synth = window.speechSynthesis;
let currentUtterance = null;

function speak(text) {
  if (!parlato || !synth) return;
  synth.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = lang === 'ar' ? 'ar-SA' : lang === 'ja' ? 'ja-JP' : lang === 'pt' ? 'pt-BR' : lang + '-' + lang.toUpperCase();
  u.rate = 0.9;
  currentUtterance = u;
  synth.speak(u);
}

function stopSpeak() {
  if (synth) synth.cancel();
}

// --- Geometry matching original Android code ---
// Ingombro reale (grani + medaglietta) per un ovale con raggioX = 1 centrato in (0,0)
function unitBounds() {
  const saved = { cx: centroX, cy: centroY, rx: raggioX, ry: raggioY, rg: raggioGrano };
  centroX = 0; centroY = 0; raggioX = 1; raggioY = RAPPORTO_OVALE; raggioGrano = 1 / 19;
  buildGrani();
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const g of grani) {
    const r = g.big ? raggioGrano * 1.6 : raggioGrano;
    minX = Math.min(minX, g.x - r); maxX = Math.max(maxX, g.x + r);
    minY = Math.min(minY, g.y - r); maxY = Math.max(maxY, g.y + r);
  }
  // medaglietta (stessa formula di draw)
  const m = grani[GR_MICHELE - 1];
  const mw = raggioGrano * 6, mh = raggioGrano * 8, my = m.y + raggioGrano * 3;
  minX = Math.min(minX, m.x - mw / 2); maxX = Math.max(maxX, m.x + mw / 2);
  maxY = Math.max(maxY, my + mh);
  centroX = saved.cx; centroY = saved.cy; raggioX = saved.rx; raggioY = saved.ry; raggioGrano = saved.rg;
  return { minX, maxX, minY, maxY };
}

// Rettangolo occupato dall'immagine di sfondo (intera e centrata)
function imageRect() {
  const iw = bgImg.naturalWidth || 800;
  const ih = bgImg.naturalHeight || 1280;
  const scale = Math.min(W / iw, H / ih);
  const w = iw * scale, h = ih * scale;
  return { x: (W - w) / 2, y: (H - h) / 2, w, h };
}

function calcGeometry() {
  const dpr = window.devicePixelRatio || 1;
  W = window.innerWidth;
  H = window.innerHeight;
  canvas.width = Math.floor(W * dpr);
  canvas.height = Math.floor(H * dpr);
  canvas.style.width = W + 'px';
  canvas.style.height = H + 'px';
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  // Area disponibile: la parte visibile dell'immagine, sotto la barra superiore
  const img = imageRect();
  const pad = 10;
  const barBottom = document.getElementById('topbar').getBoundingClientRect().bottom;
  const areaTop = Math.max(img.y, barBottom) + pad;
  const areaBottom = img.y + img.h - pad;
  const areaLeft = img.x + pad, areaRight = img.x + img.w - pad;
  const availW = Math.max(1, areaRight - areaLeft);
  const availH = Math.max(1, areaBottom - areaTop);

  // Ovale, pendente e medaglietta stanno tutti dentro l'immagine
  const b = unitBounds();
  const bw = b.maxX - b.minX, bh = b.maxY - b.minY;
  const rx = SCALA_CORONCINA * Math.min(availW / bw, availH / bh);

  raggioX = rx;
  raggioY = rx * RAPPORTO_OVALE;
  raggioGrano = rx / 19;
  // Centro dell'ingombro complessivo = centro dell'area disponibile
  centroX = (areaLeft + areaRight) / 2 - rx * (b.minX + b.maxX) / 2;
  centroY = (areaTop + areaBottom) / 2 - rx * (b.minY + b.maxY) / 2;

  buildGrani();
}

function buildGrani() {
  // === Logica ESATTA da CaricatoreMichele costruttore ===
  grani = [];
  let gradi = 90.0; // si parte dal basso: il pendente scende fuori dall'ovale

  let gradi_radianti = (gradi / 180) * Math.PI;
  const XX = centroX + (raggioX * Math.cos(gradi_radianti));
  const YY = centroY + (raggioY * Math.sin(gradi_radianti));

  let id = 0;
  for (let l = 0; l < 9; l++) {
    if (l !== 0) gradi += 6.64;
    for (let k = 0; k < 4; k++) {
      gradi_radianti = (gradi / 180) * Math.PI;
      const X = centroX + (raggioX * Math.cos(gradi_radianti));
      const Y = centroY + (raggioY * Math.sin(gradi_radianti));
      if (k === 0) {
        grani[id] = { x: X, y: Y, color: '#FFFFFF', big: true };
        gradi += (6.64 * 2);
        id++;
      } else {
        grani[id] = { x: X, y: Y, color: '#FFCC00', big: false };
        gradi += 6.64;
        id++;
      }
    }
  }
  // 4 grani del ciondolo (come originale: n = 3,4,5,6)
  grani[id++] = { x: XX, y: YY + ((raggioGrano * 2) * 3), color: '#FFCC00', big: false };
  grani[id++] = { x: XX, y: YY + ((raggioGrano * 2) * 4), color: '#FFCC00', big: false };
  grani[id++] = { x: XX, y: YY + ((raggioGrano * 2) * 5), color: '#FFCC00', big: false };
  grani[id++] = { x: XX, y: YY + ((raggioGrano * 2) * 6), color: '#FFCC00', big: false };

  // Ripristina rosso sui grani già passati
  for (let i = 0; i < Math.min(contatore, grani.length); i++) {
    grani[i].color = '#E53935';
  }
}

function draw() {
  ctx.clearRect(0, 0, W, H);

  // Sfondo: si adatta all'area della finestra (contain), centrato
  if (bgImg.complete && bgImg.naturalWidth > 0) {
    const r = imageRect();
    ctx.drawImage(bgImg, r.x, r.y, r.w, r.h);
  }

  // Filo ovale
  ctx.beginPath();
  ctx.ellipse(centroX, centroY, raggioX, raggioY, 0, 0, Math.PI * 2);
  ctx.strokeStyle = '#888';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Linea dritta verso medaglietta
  if (grani.length > 0) {
    const g0 = grani[0];
    const gLast = grani[GR_MICHELE - 1];
    ctx.beginPath();
    ctx.moveTo(g0.x, g0.y);
    ctx.lineTo(g0.x, gLast.y + raggioGrano * 3);
    ctx.strokeStyle = '#888';
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }

  // Grani
  for (let i = 0; i < grani.length; i++) {
    const g = grani[i];
    const r = g.big ? raggioGrano * 1.6 : raggioGrano;
    ctx.beginPath();
    ctx.arc(g.x, g.y, r, 0, Math.PI * 2);
    ctx.fillStyle = g.color;
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.35)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  // Medaglietta
  if (grani.length >= GR_MICHELE && medagliaImg.complete) {
    const i = GR_MICHELE - 1;
    const mx = grani[i].x;
    const my = grani[i].y + raggioGrano * 3;
    const mw = raggioGrano * 6;
    const mh = raggioGrano * 8;
    ctx.drawImage(medagliaImg, mx - mw / 2, my, mw, mh);
  }

  // Label
  const label = contatore < 41 ? `Grano ${contatore + 1}` : `Grano ${contatore}`;
  beadLabel.textContent = label;
  beadLabel.style.left = (centroX - raggioX) + 'px';
  beadLabel.style.top = (centroY + raggioY + 8) + 'px';
}

// Prayer text for each step (mirrors sgrana switch)
function getPrayerText(i) {
  const join = (a, b) => a + '\n\n' + b;
  switch (i) {
    case 0:
      return t('textViewSegnoCroce') + '\n\n' + t('oDio') + '\n' + t('gloria') + '\n\n' + t('micheleDifendici');
    case 1:
      return join(t('primaInvocazione'), t('padreNostro'));
    case 5:
      return join(t('secondaInvocazione'), t('padreNostro'));
    case 9:
      return join(t('terzaInvocazione'), t('padreNostro'));
    case 13:
      return join(t('quartaInvocazione'), t('padreNostro'));
    case 17:
      return join(t('quintaInvocazione'), t('padreNostro'));
    case 21:
      return join(t('sestaInvocazione'), t('padreNostro'));
    case 25:
      return join(t('settimaInvocazione'), t('padreNostro'));
    case 29:
      return join(t('ottavaInvocazione'), t('padreNostro'));
    case 33:
      return join(t('nonaInvocazione'), t('padreNostro'));
    case 37:
      return join(t('onoreSanMichele'), t('padreNostro'));
    case 38:
      return join(t('onoreSanGabriele'), t('padreNostro'));
    case 39:
      return join(t('onoreSanRaffaele'), t('padreNostro'));
    case 40:
      return join(t('onoreAngeloCustode'), t('padreNostro'));
    case 41:
      return t('textViewSegnoCroce');
    default:
      return t('aveMaria');
  }
}

function showPrayer(i) {
  const text = getPrayerText(i);
  const isYellow = (i === 0 || i === 41);
  prayerBox.textContent = text;
  prayerBox.classList.toggle('yellow', isYellow);

  // Visibility rules from original
  if (i === 0 || i === 41) {
    prayerBox.classList.add('visible');
  } else if (!SoComeSiRecita) {
    prayerBox.classList.add('visible');
  } else {
    prayerBox.classList.remove('visible');
  }

  // Color previous bead red
  if (i >= 1 && i <= GR_MICHELE && grani[i - 1]) {
    grani[i - 1].color = '#E53935';
  }

  if (parlato && puoiParlare) {
    puoiParlare = false;
    speak(text);
  }

  if (i === 41) terminata = true;
}

function advance() {
  if (!start || terminata) return;
  if (contatore >= 41) return;

  contatore++;
  puoiParlare = true;
  showPrayer(contatore);
  draw();

  if (contatore >= 41) {
    terminata = true;
    endPanel.classList.add('visible');
    prayerBox.classList.add('visible');
  }
}

// Auto-advance when TTS finishes
let autoTimer = null;
function startAutoLoop() {
  clearInterval(autoTimer);
  if (!avanza || !parlato) return;
  autoTimer = setInterval(() => {
    if (!start || terminata) return;
    if (synth && synth.speaking) return;
    if (contatore === 0) {
      // after intro, wait for user? or auto
    }
    if (contatore > 0 && contatore <= GR_MICHELE + 1) {
      advance();
    }
  }, 1800);
}

// UI actions
function applyLanguage() {
  titleEl.textContent = t('app_name');
  document.getElementById('startQuestion').textContent = t('saiComeSiRecita');
  document.getElementById('yesBtn').textContent = t('YesButton');
  document.getElementById('noBtn').textContent = t('NoButton');
  document.getElementById('endBtn').textContent = t('End');
  document.getElementById('btnPromises').textContent = t('Promesse');
  document.getElementById('btnRestart').textContent = t('Riavvia');
  document.getElementById('lblAudio').textContent = t('Audio');
  document.getElementById('lblAuto').textContent = t('avanzamentoAutomatico');
  document.getElementById('promisesTitle').textContent = t('TitoloPromesseMichele');
  document.getElementById('promisesText').textContent = t('PromesseMichele');
  document.getElementById('promisesClose').textContent = t('OK');
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  // refresh prayer if visible
  if (start) showPrayer(contatore);
}

function resetCoroncina() {
  stopSpeak();
  contatore = 0;
  start = false;
  SoComeSiRecita = true;
  terminata = false;
  puoiParlare = false;
  buildGrani();
  draw();
  prayerBox.classList.remove('visible');
  endPanel.classList.remove('visible');
  startPanel.classList.add('visible');
  clearInterval(autoTimer);
}

function beginChaplet(knows) {
  SoComeSiRecita = knows;
  start = true;
  startPanel.classList.remove('visible');
  contatore = 0;
  showPrayer(0);
  draw();
  puoiParlare = true;
  if (parlato) speak(getPrayerText(0));
  startAutoLoop();
}

// Populate language select
function fillLangSelect() {
  langSelect.innerHTML = '';
  Object.keys(LANG_NAMES).forEach(code => {
    if (!I18N[code]) return;
    const opt = document.createElement('option');
    opt.value = code;
    opt.textContent = LANG_NAMES[code];
    if (code === lang) opt.selected = true;
    langSelect.appendChild(opt);
  });
}

// Events
langSelect.addEventListener('change', () => {
  lang = langSelect.value;
  localStorage.setItem('sm_lang', lang);
  applyLanguage();
  stopSpeak();
});

document.getElementById('menuBtn').addEventListener('click', () => {
  drawer.classList.add('open');
  drawerBackdrop.classList.add('visible');
});
drawerBackdrop.addEventListener('click', closeDrawer);
function closeDrawer() {
  drawer.classList.remove('open');
  drawerBackdrop.classList.remove('visible');
}

document.getElementById('yesBtn').addEventListener('click', () => beginChaplet(true));
document.getElementById('noBtn').addEventListener('click', () => beginChaplet(false));
document.getElementById('endBtn').addEventListener('click', () => {
  endPanel.classList.remove('visible');
  resetCoroncina();
});

document.getElementById('btnRestart').addEventListener('click', () => {
  closeDrawer();
  if (confirm(t('vuoiRicominciare') || 'Restart?')) resetCoroncina();
});
document.getElementById('btnPromises').addEventListener('click', () => {
  closeDrawer();
  promisesModal.classList.add('visible');
});
document.getElementById('promisesClose').addEventListener('click', () => {
  promisesModal.classList.remove('visible');
});

audioChk.checked = parlato;
autoChk.checked = avanza;
audioChk.addEventListener('change', () => {
  parlato = audioChk.checked;
  localStorage.setItem('sm_audio', parlato ? '1' : '0');
  if (!parlato) stopSpeak();
  startAutoLoop();
});
autoChk.addEventListener('change', () => {
  avanza = autoChk.checked;
  localStorage.setItem('sm_auto', avanza ? '1' : '0');
  startAutoLoop();
});

// Touch / click to advance
canvas.addEventListener('pointerdown', e => {
  if (!start || terminata) return;
  if (contatore > GR_MICHELE) return;
  advance();
});

// Prevent scroll
document.addEventListener('touchmove', e => {
  if (e.target === canvas) e.preventDefault();
}, { passive: false });

function relayout() {
  calcGeometry();
  draw();
}
window.addEventListener('resize', relayout);
window.addEventListener('orientationchange', () => setTimeout(relayout, 200));
if (window.visualViewport) window.visualViewport.addEventListener('resize', relayout);

// Init
fillLangSelect();
applyLanguage();
audioChk.checked = parlato;
autoChk.checked = avanza;
calcGeometry();
draw();
startPanel.classList.add('visible');

medagliaImg.onload = () => draw();
bgImg.onload = () => relayout();

// Service Worker
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}
