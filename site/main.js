import { DEFAULT, MONTHS, ageText, countText, daysInMonth, fromLocation, listUrl, nextBirthday, parseList, showGifts, toSlug, validYear } from './birthday.js';
import { createScreen } from './screen.js';
import { createPlayer } from './music.js';
import './cursors.js';

const $ = id => document.getElementById(id);
const SLIDERS = ['speed', 'wave', 'glitch', 'grain', 'crt', 'pix'];

const cv = $('c');
const screen = createScreen(cv, () => Object.fromEntries(SLIDERS.map(id => [id, +$(id).value])));
if (!screen) document.documentElement.classList.add('no-gl');

// ── Knoppen in het tv-beeld: de tekst staat in het canvas, de echte knop ligt er onzichtbaar overheen ──
const tvButtons = () => [$('music'), $('gifts'), $('open')].filter(b => !b.hidden);
function drawButtons() {
  screen?.setLabels(tvButtons().map(b => ({
    text: b.textContent,
    framed: b.matches(':hover, :focus-visible') || (b.id === 'open' && $('settings').matches(':popover-open')),
  })));
}

// ── Muziek, alleen op de dag zelf ──
const player = createPlayer();
function setMusic(on) {
  on ? player.start() : player.stop();
  $('music').textContent = on ? 'Stop muziek' : 'Speel muziek';
  drawButtons();
}
$('music').addEventListener('click', () => setMusic(!player.playing));

// ── Naam en verjaardag ──
let state = fromLocation(location);
const preview = new URLSearchParams(location.search).has('feest'); // ?feest: de verjaardag vast bekijken

MONTHS.forEach((m, i) => $('month').add(new Option(m, i + 1)));
function fillDays() {
  const max = daysInMonth(state.month);
  $('day').length = 1;
  for (let d = 1; d <= max; d++) $('day').add(new Option(d, d));
  if (state.day > max) state.day = max;
  $('day').value = state.day ?? '';
}

const pageUrl = () => {
  const isDefault = toSlug(state) === toSlug(DEFAULT);
  return location.origin + location.pathname + (isDefault ? '' : `#${toSlug(state)}`);
};

function render() {
  let next = nextBirthday(state);
  if (preview) next = { age: null, ...next, nights: 0 };
  const party = next?.nights === 0;
  const count = countText(next), age = ageText(state.name, next);
  $('name').textContent = state.name;
  $('count').textContent = count;
  $('age').textContent = age;
  document.title = party ? `Gefeliciteerd ${state.name}`.trim() + '!!' : [state.name, count.toLowerCase()].filter(Boolean).join(': ') || 'Hoeveel nachtjes slapen?';
  $('url').value = pageUrl();
  $('status').textContent = '';
  screen?.setText(state.name, count, age, party);
  if (state.list) $('gifts').href = listUrl(state.list);
  const gifts = showGifts(state.list, next);
  if ($('gifts').hidden === gifts) {
    $('gifts').hidden = !gifts;
    drawButtons();
  }
  if ($('music').hidden === party) {
    $('music').hidden = !party;
    setMusic(false);
  }
}

function checkList() {
  const wrong = $('list').value.trim() !== '' && !parseList($('list').value);
  $('list').setAttribute('aria-invalid', wrong);
  $('list-note').textContent = wrong ? 'Vul een link van lijstje.nl in.' : 'Mag leeg blijven. De knop Cadeautips verschijnt vanaf 30 nachtjes voor de verjaardag.';
}

function load() {
  state = fromLocation(location);
  $('txt').value = state.name;
  $('month').value = state.month ?? '';
  $('year').value = state.year ?? '';
  $('list').value = listUrl(state.list);
  checkList();
  fillDays();
  render();
}

function edit() {
  state = { name: $('txt').value.trim(), day: +$('day').value || null, month: +$('month').value || null, year: validYear(+$('year').value), list: parseList($('list').value) };
  fillDays();
  render();
  history.replaceState(null, '', pageUrl()); // geen hashchange, dus geen lus
}

$('txt').addEventListener('input', edit);
$('year').addEventListener('input', edit);
$('list').addEventListener('input', () => { edit(); checkList(); });
$('day').addEventListener('change', edit);
$('month').addEventListener('change', edit);
addEventListener('hashchange', load);
load();

// Na middernacht is het een nachtje minder, ook als de pagina open blijft staan
let today = new Date().toDateString();
function checkDay() {
  const now = new Date().toDateString();
  if (now !== today) { today = now; render(); }
}
setInterval(checkDay, 30_000);
document.addEventListener('visibilitychange', checkDay);

// ── Delen ──
// Op een telefoon het deelmenu, anders kopiëren
const touchShare = navigator.share && matchMedia('(pointer: coarse)').matches;
if (touchShare) $('share').textContent = 'Deel';
$('share').addEventListener('click', async () => {
  const url = pageUrl();
  if (touchShare) {
    try { await navigator.share({ title: document.title, url }); return; }
    catch (e) { if (e.name === 'AbortError') return; }
  }
  try {
    await navigator.clipboard.writeText(url);
    $('status').textContent = 'Link gekopieerd.';
  } catch {
    $('url').select();
    $('status').textContent = 'Kopiëren lukt niet vanzelf. De link is geselecteerd.';
  }
});
$('url').addEventListener('focus', e => e.target.select());

// ── Beeld ──
if (screen) {
  const setPlay = playing => { screen.playing = playing; $('play').textContent = playing ? 'Pauze' : 'Afspelen'; };
  setPlay(!matchMedia('(prefers-reduced-motion: reduce)').matches);

  const ripple = (x, y) => { screen.ripple(x, y); setPlay(true); };
  cv.addEventListener('click', e => ripple(e.clientX, e.clientY));
  cv.addEventListener('keydown', e => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); ripple(); }
  });
  // De onzichtbare knoppen volgen de tekst in het beeld; de kromming hangt af van CRT
  screen.onlayout = () => screen.labelPositions().forEach(({ x, y }, i) => {
    tvButtons()[i].style.setProperty('--x', x);
    tvButtons()[i].style.setProperty('--y', y);
  });
  $('crt').addEventListener('input', screen.onlayout);

  // Kader in het beeld bij hover, toetsenbordfocus en zolang het paneel open is
  for (const id of ['open', 'gifts', 'music']) {
    for (const type of ['pointerenter', 'pointerleave', 'focus', 'blur']) $(id).addEventListener(type, drawButtons);
  }
  $('settings').addEventListener('toggle', drawButtons);
  drawButtons();

  $('play').addEventListener('click', () => setPlay(!screen.playing));
  $('shuffle').addEventListener('click', () => { screen.hue = Math.random() * 6.2832; });
  $('reset').addEventListener('click', () => { screen.hue = 0; });
}

$('form').addEventListener('submit', e => { e.preventDefault(); $('settings').hidePopover(); });

if (!document.fullscreenEnabled) $('fs').hidden = true; // o.a. iPhone
$('fs').addEventListener('click', () => {
  (document.fullscreenElement ? document.exitFullscreen() : $('tv').requestFullscreen()).catch(() => {});
});
document.addEventListener('fullscreenchange', () => {
  $('fs').textContent = document.fullscreenElement ? 'Sluit volledig scherm' : 'Volledig scherm';
});
