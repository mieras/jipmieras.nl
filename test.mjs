// node --test test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { MELODY, SECONDS, renderMusic } from './site/music.js';
import { ageText, countText, fromLocation, listUrl, nextBirthday, parseList, showGifts, toSlug, DEFAULT } from './site/birthday.js';

const nights = (s, now) => nextBirthday(s, now)?.nights ?? null;
const next = (nights, age = null) => ({ nights, age });
const at = (...a) => new Date(...a);
const read = (hash, search = '') => fromLocation({ hash, search });

test('nachtjes', () => {
  assert.equal(nights(DEFAULT, at(2026, 11, 23, 23, 59)), 38);
  assert.equal(nights(DEFAULT, at(2027, 0, 29, 12)), 1);
  assert.equal(nights(DEFAULT, at(2027, 0, 30, 0, 1)), 0);
  assert.equal(nights(DEFAULT, at(2027, 0, 31)), 364);
  assert.equal(nights({ day: 1, month: 4 }, at(2027, 2, 27)), 5); // over de zomertijd heen
  assert.equal(nights({ day: 29, month: 2 }, at(2027, 1, 28)), 1); // geen schrikkeljaar: 1 maart
  assert.equal(nights({ day: 29, month: 2 }, at(2028, 1, 28)), 1);
  assert.equal(nights({ day: null, month: 2 }), null);
});

test('tekst', () => {
  assert.equal(countText(next(1)), 'Nog 1 nachtje slapen');
  assert.equal(countText(next(2)), 'Nog 2 nachtjes slapen');
  assert.equal(countText(next(0)), 'Gefeliciteerd!!');
  assert.equal(countText(null), '');
});

test('leeftijd', () => {
  const age = (s, now) => ageText('Jip', nextBirthday(s, now));
  assert.equal(age(DEFAULT, at(2026, 11, 23)), 'Jip wordt 4');
  assert.equal(age(DEFAULT, at(2027, 0, 30)), '4 jaar!');
  assert.equal(age(DEFAULT, at(2027, 0, 31)), 'Jip wordt 5');
  assert.equal(age({ ...DEFAULT, year: null }, at(2026, 11, 23)), '');
  assert.equal(age({ day: 31, month: 12, year: 2026 }, at(2026, 11, 23)), ''); // nog niet geboren
});

test('link heen en terug', () => {
  for (const s of [
    { name: 'Zoë', day: 14, month: 5, year: 2019 }, { name: 'Anne-Marie de Wit', day: 1, month: 12, year: null },
    { name: 'A/B 100%', day: 29, month: 2, year: 2020 }, { name: 'Jan-Piet', day: null, month: null, year: null }, { name: '', day: 3, month: 3, year: null },
      { name: 'Zoë', day: 14, month: 5, year: 2019, list: 'voorbeeld' }, { name: 'Piet', day: null, month: null, year: null, list: 'a/b-1' },
  ]) assert.deepEqual(read('#' + toSlug(s)), { list: '', ...s });
});

test('verlanglijstje', () => {
  for (const ok of ['https://www.lijstje.nl/voorbeeld', 'http://lijstje.nl/voorbeeld/', ' lijstje.nl/voorbeeld?x=1#y ']) assert.equal(parseList(ok), 'voorbeeld');
  for (const bad of ['', 'voorbeeld', 'https://www.lijstje.nl/', 'https://lijstje.nl.kwaad.nl/x', 'https://kwaad.nl/lijstje.nl', 'https://lijstje.nl@kwaad.nl/x', 'javascript:alert(1)//lijstje.nl/x']) assert.equal(parseList(bad), '', bad);
  for (const bad of ['//kwaad.nl', 'https://kwaad.nl', '\\\\kwaad.nl', '"><script>', 'javascript:alert(1)']) assert.equal(read('#Piet/14-05/' + bad).list, '', bad);
  assert.equal(new URL(listUrl(read('#Piet/14-05/@kwaad.nl/..').list) || 'https://www.lijstje.nl').hostname, 'www.lijstje.nl');
  assert.equal(listUrl(''), '');
  const shown = (...date) => showGifts('voorbeeld', nextBirthday(DEFAULT, at(...date)));
  assert.equal(shown(2026, 11, 30, 23, 59), false); // 31 nachtjes
  assert.equal(shown(2026, 11, 31), true); // 30 nachtjes
  assert.equal(shown(2027, 0, 30, 23, 59), true); // de dag zelf
  assert.equal(shown(2027, 0, 31), false);
  assert.equal(showGifts('voorbeeld', null), true);
  assert.equal(showGifts('', next(5)), false);
});

test('oude en kapotte links', () => {
  assert.deepEqual(read(''), DEFAULT);
  assert.deepEqual(read('#JIP'), { ...DEFAULT, name: 'JIP' });
  assert.equal(read('#OH-SHIT-JIP').name, 'OH SHIT JIP');
  assert.equal(read('', '?naam=Piet').name, 'Piet');
  assert.equal(read('#Piet/14-05-9999').year, null);
  assert.equal(read('#Piet/31-02').day, null);
  assert.equal(read('#%E0%A4%A/01-02').day, 1);
});

test('muziek', () => {
  const rate = 32000, out = renderMusic(rate);
  assert.equal(out.length, Math.round(SECONDS * rate));
  let peak = 0, sum = 0;
  for (const v of out) { assert.ok(Number.isFinite(v)); peak = Math.max(peak, Math.abs(v)); sum += v; }
  assert.ok(peak > .3 && peak < 1, `piek ${peak}`);
  assert.ok(Math.abs(sum / out.length) < .01, 'geen gelijkspanning');
  assert.ok(Math.abs(out[0] - out.at(-1)) < .3, 'geen plop bij het herhalen');

  // Elke melodienoot hoort op zijn plek duidelijk sterker te zijn dan de halve tonen ernaast
  const power = (from, freq, n = 4000) => {
    let re = 0, im = 0;
    for (let i = 0; i < n; i++) {
      const w = .5 - .5 * Math.cos(2 * Math.PI * i / n), a = 2 * Math.PI * freq * i / rate;
      re += out[from + i] * w * Math.cos(a); im += out[from + i] * w * Math.sin(a);
    }
    return Math.hypot(re, im);
  };
  for (const [beat, note] of MELODY) {
    const from = Math.round((beat * 60 / 92 + .01) * rate), hz = n => 440 * 2 ** ((n - 69) / 12);
    const own = power(from, hz(note));
    assert.ok(own > 2 * power(from, hz(note + 1)) && own > 2 * power(from, hz(note - 1)), `noot ${note} op tel ${beat}`);
  }
});
