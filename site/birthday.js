// Naam + verjaardag: aftellen en vertalen van/naar de link.
// De gegevens staan achter de # en gaan dus nooit naar de server.

export const DEFAULT = { name: 'Jip', day: 28, month: 1, year: 2023 };
export const MONTHS = ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december'];
const MAX_NAME = 32;

export const daysInMonth = month => (month ? new Date(2024, month, 0).getDate() : 31); // 2024: schrikkeljaar

/** Een geboortejaar telt alleen mee als het geloofwaardig is; anders null. */
export const validYear = (year, now = new Date()) => (year >= 1900 && year <= now.getFullYear() ? year : null);

/** Volgende verjaardag: aantal nachtjes (0 = vandaag) en de nieuwe leeftijd (null zonder geboortejaar). Null zonder datum. */
export function nextBirthday({ day, month, year: born }, now = new Date()) {
  if (!day || !month) return null;
  // Kalenderdagen in UTC, zodat zomer- en wintertijd niet meetellen. 29 februari valt in gewone jaren op 1 maart.
  const year = now.getFullYear();
  const today = Date.UTC(year, now.getMonth(), now.getDate());
  const nextYear = Date.UTC(year, month - 1, day) >= today ? year : year + 1;
  const age = born ? nextYear - born : 0;
  return { nights: (Date.UTC(nextYear, month - 1, day) - today) / 864e5, age: age > 0 ? age : null };
}

export function countText(next) {
  if (!next) return '';
  const n = next.nights;
  if (n === 0) return 'Gefeliciteerd!!';
  return `Nog ${n} ${n === 1 ? 'nachtje' : 'nachtjes'} slapen`;
}

export function ageText(name, next) {
  if (!next?.age) return '';
  return next.nights === 0 ? `${next.age} jaar!` : `${name} wordt ${next.age}`.trim();
}

/** {name:'Anne-Marie de Wit', day:14, month:5, year:2019} → 'Anne-Marie_de_Wit/14-05-2019'. Het jaar is optioneel. */
export function toSlug({ name, day, month, year }) {
  const slug = name.trim().replace(/_/g, ' ').replace(/\s+/g, '_');
  const date = day && month ? [day, month].map(n => String(n).padStart(2, '0')).join('-') + (year ? `-${year}` : '') : '';
  return `${encodeURIComponent(slug)}/${date}`;
}

const decode = s => { try { return decodeURIComponent(s); } catch { return s; } };
const clean = s => [...s.replace(/\s+/g, ' ').trim()].slice(0, MAX_NAME).join('');

/** Leest ook de oude vormen: #JIP, #OH-SHIT-JIP (streepje = spatie) en ?naam=Jip. */
export function fromLocation({ hash, search }) {
  const raw = hash.slice(1);
  const match = raw.match(/^(.*)\/(?:(\d{1,2})-(\d{1,2})(?:-(\d{4}))?)?$/);
  if (match) {
    const day = +match[2] || null, month = +match[3] || null;
    const valid = day && month && month <= 12 && day <= daysInMonth(month);
    return { name: clean(decode(match[1]).replace(/_/g, ' ')), day: valid ? day : null, month: valid ? month : null, year: valid ? validYear(+match[4]) : null };
  }
  const name = clean((decode(raw) || new URLSearchParams(search).get('naam') || '').replace(/[-_]+/g, ' '));
  if (!name || name.toLowerCase() === DEFAULT.name.toLowerCase()) return { ...DEFAULT, name: name || DEFAULT.name };
  return { name, day: null, month: null, year: null };
}
