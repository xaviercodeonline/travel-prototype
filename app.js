'use strict';
{
/* ---------- small helpers ---------- */
const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => 'x' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const num = v => { const n = parseFloat(String(v).replace(',', '.')); return isFinite(n) ? n : 0; };
const today = () => ymd(new Date());
const nowTime = () => new Date().toTimeString().slice(0, 5);
const asDate = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const fmtDate = (s, o = { weekday: 'short', day: 'numeric', month: 'short' }) => asDate(s).toLocaleDateString('en-GB', o);
const daysBetween = (a, b) => Math.round((asDate(b) - asDate(a)) / 864e5);
const money = (n, c = 'GBP') => {
  const whole = Math.abs(n % 1) < .005;
  try { return new Intl.NumberFormat('en-GB', { style: 'currency', currency: c, minimumFractionDigits: whole ? 0 : 2, maximumFractionDigits: 2 }).format(n); }
  catch { return n.toFixed(2) + ' ' + c; }
};
function metres(a, b) {
  const r = Math.PI / 180, h = Math.sin((b.lat - a.lat) * r / 2) ** 2 +
    Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin((b.lng - a.lng) * r / 2) ** 2;
  return 12742000 * Math.asin(Math.sqrt(h));
}
function bearing(a, b) {
  const r = Math.PI / 180, y = Math.sin((b.lng - a.lng) * r) * Math.cos(b.lat * r);
  const x = Math.cos(a.lat * r) * Math.sin(b.lat * r) - Math.sin(a.lat * r) * Math.cos(b.lat * r) * Math.cos((b.lng - a.lng) * r);
  return (Math.atan2(y, x) / r + 360) % 360;
}
const compass = d => ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'][Math.round(d / 45) % 8];
const dist = m => m < 1000 ? Math.round(m / 10) * 10 + ' m' : (m / 1000).toFixed(m < 10000 ? 1 : 0) + ' km';
const mins = n => n < 60 ? Math.max(1, Math.round(n)) + ' min' : Math.floor(n / 60) + ' h ' + Math.round(n % 60) + ' min';

/* Straight-line distance x 1.3 is a fair guess at street distance. */
function legOf(t, a, b) {
  const km = metres(a, b) * 1.3 / 1000, m = b.mode || 'walk';
  const min = m === 'walk' ? km / 4.6 * 60 : m === 'transit' ? 8 + km / 15 * 60 : 4 + km / 22 * 60;
  const cost = m === 'walk' ? 0 : m === 'transit' ? t.fares.transit * t.people : t.fares.taxiBase + t.fares.taxiKm * km;
  return { km, min, cost, mode: m };
}

const P = {
  arrow: 'M12 20V4M5 11l7-7 7 7', back: 'M15 5l-7 7 7 7', x: 'M6 6l12 12M18 6L6 18', plus: 'M12 5v14M5 12h14', check: 'M5 12.5l4.5 4.5L19 7.5',
  see: 'M4 20h16M6 20V10M10 20V10M14 20V10M18 20V10M3 10h18L12 4z', eat: 'M7 3v18M4 3v5a3 3 0 006 0V3M17 21V3c-3 1-4 5-4 9h4',
  coffee: 'M4 9h13v5a5 5 0 01-5 5H9a5 5 0 01-5-5zM17 10h2a2 2 0 010 5h-2M8 3v3M12 3v3', shop: 'M5 8h14l1 13H4zM9 8V6a3 3 0 016 0v2',
  stay: 'M3 20V6M3 16h18v4M21 16v-3a3 3 0 00-3-3H8v6', transport: 'M6 4h12a1 1 0 011 1v11H5V5a1 1 0 011-1zM5 11h14M8 20l1-4M16 20l-1-4',
  wc: 'M8 4v0M16 4v0M8 8v12M16 8v12M5 12h6M13 14h6', cash: 'M3 7h18v11H3zM12 10v5M7 12.5h.01M17 12.5h.01', pharmacy: 'M9 3h6v6h6v6h-6v6H9v-6H3V9h6z',
  market: 'M3 4h3l2 11h10l2-8H7M9 20h.01M17 20h.01', walk: 'M13 4h.01M10 21l2-6-2-3 1-5 4 3 3 1M8 12l1-4 2-1M12 15l3 2 1 4', taxi: 'M4 16v-4l2-5h12l2 5v4zM4 12h16M7 19v-3M17 19v-3M10 4h4',
  map: 'M9 4L3 6v14l6-2 6 2 6-2V4l-6 2zM9 4v14M15 6v14', plan: 'M5 5h14v16H5zM5 10h14M9 3v4M15 3v4', wallet: 'M3 7h17v12H3zM3 7l12-4v4M16 13h.01',
  today: 'M12 21s7-6 7-11a7 7 0 00-14 0c0 5 7 11 7 11zM12 10h.01', locate: 'M12 8a4 4 0 100 8 4 4 0 000-8zM12 2v4M12 18v4M2 12h4M18 12h4', edit: 'M4 20l1-4L16 5l3 3L8 19zM14 7l3 3',
  list: 'M4 7h16M4 12h16M4 17h16', ticket: 'M3 7h18v4a2 2 0 000 3v4H3v-4a2 2 0 000-3zM14 7v11', flights: 'M3 13l18-8-6 15-3-6z'
};
const ic = (n, rot) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"${rot != null ? ` style="transform:rotate(${Math.round(rot)}deg)"` : ''}><path d="${P[n] || P.today}"/></svg>`;

const CAT = {
  see: { n: 'Attraction', c: '#0b5bd3', b: 'sights' }, eat: { n: 'Food', c: '#c22a12', b: 'food' }, coffee: { n: 'Coffee and cake', c: '#80461b', b: 'food' },
  shop: { n: 'Shop', c: '#7a2a8f', b: 'other' }, stay: { n: 'Where we sleep', c: '#141414', b: 'stay' }, transport: { n: 'Station or airport', c: '#0a6b5e', b: 'around' }, wc: { n: 'Toilets', c: '#4a4f7a', b: 'other' }
};
const BUD = { flights: 'Flights and long trains', stay: 'Hotel', food: 'Food and drink', sights: 'Attractions', around: 'Getting around', other: 'Shopping and other' };
const MODE = { walk: 'Walk', transit: 'Bus, metro or tram', taxi: 'Taxi' };
/* What "around me" can look for: OpenStreetMap tags, and the words used in Google Maps. */
const NEAR = {
  eat: { n: 'Eat', q: ['amenity~"^(restaurant|fast_food|food_court|pub)$"'], g: 'restaurants', c: 'eat' },
  coffee: { n: 'Coffee', q: ['amenity="cafe"', 'shop="bakery"'], g: 'cafes', c: 'coffee' },
  see: { n: 'See', q: ['tourism~"^(attraction|museum|viewpoint|gallery)$"', 'historic~"^(castle|monument|church)$"'], g: 'attractions', c: 'see' },
  transport: { n: 'Transport', q: ['railway~"^(station|tram_stop|subway_entrance)$"', 'highway="bus_stop"', 'amenity="taxi"'], g: 'public transport', c: 'transport' },
  wc: { n: 'Toilets', q: ['amenity="toilets"'], g: 'public toilets', c: 'wc' },
  cash: { n: 'Cash', q: ['amenity="atm"', 'amenity="bank"'], g: 'atm', c: 'transport' },
  market: { n: 'Groceries', q: ['shop~"^(supermarket|convenience)$"'], g: 'supermarkets', c: 'shop' },
  pharmacy: { n: 'Pharmacy', q: ['amenity="pharmacy"'], g: 'pharmacy', c: 'transport' }
};

/* ---------- state ---------- */
const KEY = 'travel-prototype-v1';
let trips;
try { trips = JSON.parse(localStorage.getItem(KEY)); } catch { trips = null; }
if (!Array.isArray(trips)) trips = sampleTrips();
/* What we arrange a trip around: where we land, where we sleep, the area we explore. */
const POINT = { arrive: { n: 'Where we arrive', i: 'flights', cat: 'transport' }, stay: { n: 'Where we sleep', i: 'stay', cat: 'stay' }, area: { n: 'Area to explore', i: 'map', cat: 'see' }, other: { n: 'Other point', i: 'today', cat: 'see' } };
const newPoint = (pt, name, ll) => ({ id: uid(), pt, name, lat: ll.lat, lng: ll.lng, cat: POINT[pt].cat, mode: 'transit' });
/* Trips saved by an older version get the new fields; their stations and hotels become points. */
function upgrade(list) {
  list.forEach(t => {
    t.cheap ??= 15; t.places.forEach(p => { p.area ??= ''; p.price ??= ''; });
    if (t.points) return;
    t.points = [];
    t.places.forEach(p => { const pt = { transport: 'arrive', stay: 'stay' }[p.cat]; if (pt && !t.points.some(x => x.name === p.name)) t.points.push(newPoint(pt, p.name, p)); });
    if (!t.points.length) t.points.push(newPoint('area', t.name, t));
  });
  return list;
}
upgrade(trips);
/* People who already have saved trips get the New York example once. */
try { if (localStorage.getItem(KEY) && !localStorage.getItem(KEY + '-ny')) { if (!trips.some(t => t.id === 'newyork')) trips.push(...upgrade(sampleTrips().filter(t => t.id === 'newyork'))); } localStorage.setItem(KEY + '-ny', '1'); } catch { /* no storage */ }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(trips)); } catch { toast('This browser is not saving changes'); } };

const ui = { trip: null, tab: 'home', seg: 'days', day: 1, layer: 'day', sel: null, near: [], nearState: '', radius: 700, around: null, point: null, pick: 'all' };
let me = null, gps = false, watchId = null, guide = null, map, pins, lines, meMark;
const T = () => trips.find(t => t.id === ui.trip);
let sug = [];
const place = id => T().places.find(p => p.id === id) || ui.near.find(p => p.id === id) || sug.find(p => p.id === id) || T().points.find(p => p.id === id);
const dayDate = (t, n) => addDays(t.start, n - 1);
const curDay = t => { const n = daysBetween(t.start, today()) + 1; return n >= 1 && n <= t.days ? n : 0; };
const stops = (t, n) => t.places.filter(p => p.day === n).sort((a, b) => (a.time || '99').localeCompare(b.time || '99'));
const home = (t, s) => s.cur === 'GBP' ? s.amt : s.amt / (t.rate || 1);

function sums(t) {
  const out = {};
  for (const k in BUD) out[k] = { budget: t.budget[k] || 0, spent: 0, planned: 0 };
  t.spend.forEach(s => out[s.cat].spent += home(t, s));
  for (let d = 1; d <= t.days; d++) stops(t, d).forEach((p, i, a) => {
    if (p.done) return;
    out[CAT[p.cat].b].planned += p.cost / (t.rate || 1);
    if (i) out.around.planned += legOf(t, a[i - 1], p).cost / (t.rate || 1);
  });
  const all = { budget: 0, spent: 0, planned: 0 };
  Object.values(out).forEach(o => { for (const k in all) all[k] += o[k]; });
  return { by: out, all };
}

/* ---------- our lists, by area ---------- */
const CLOSE = 800; // about ten minutes on foot
const mainPoint = t => t.points.find(p => p.pt === 'stay') || t.points.find(p => p.pt === 'area') || t.points[0] || t;
/* Real location, but nowhere near this trip: we are still at home. */
const isFar = () => gps && ![T(), ...T().points, ...T().places].some(p => metres(me, p) < 40000);
/* Not really there yet (at home, or the demo has not moved): measure from the main point. */
const atMain = () => isFar() || (!gps && metres(me, mainPoint(T())) < 30);
/* What distances are measured from: the point we chose, else us, else the main point while we are at home. */
const orig = () => T().points.find(p => p.id === ui.point) || (atMain() ? mainPoint(T()) : me);
const base = () => ui.around || orig();
function whereName() {
  const o = orig();
  return o !== me ? o.name : gps ? 'you' : 'the demo position';
}
const pointPin = p => `<span class="pin sq">${ic(POINT[p.pt].i)}</span>`;
/* One sideways row: every point with its distance and direction, so there is always a way back. */
function pointBar(t) {
  const o = orig(), from = atMain() ? mainPoint(t) : me;
  const chip = (id, on, icon, name, sub) => `<button data-act="setpoint" data-v="${esc(id)}" aria-pressed="${on}">${icon}<span><b>${esc(name)}</b><small>${sub}</small></span></button>`;
  return `<div class="picks points" role="group" aria-label="Show places around">${atMain() ? '' : chip('', o === me, ic('locate'), gps ? 'Me' : 'Demo position', 'Where we are')}${t.points.map(p => {
    const d = metres(from, p);
    return chip(p.id, o === p, ic(POINT[p.pt].i), p.name, d < 60 ? (from === me ? 'Here' : 'Main point') : `${dist(d)} ${compass(bearing(from, p))}`);
  }).join('')}<button data-act="addpoint">${ic('plus')}<span><b>Point</b></span></button></div>`;
}
const listed = t => t.places.filter(p => p.cat !== 'stay' && p.cat !== 'transport');
const isClose = p => !p.done && p.cat !== 'stay' && p.cat !== 'transport' && metres(orig(), p) <= CLOSE;
const goodPrice = (t, p) => p.price !== '' && (p.price === 0 || (/eat|coffee/.test(p.cat) && p.price <= t.cheap));
const priceTag = (t, p) => p.price === '' ? '' : `<span class="tag${goodPrice(t, p) ? ' good' : ''}">${p.price === 0 ? 'Free' : money(p.price, t.cur) + ' each'}</span>`;
const PICK = { all: ['All', () => true], eat: ['Food', (t, p) => /eat|coffee/.test(p.cat)], wc: ['Toilets', (t, p) => p.cat === 'wc'], good: ['Good price', goodPrice] };
const picks = t => listed(t).filter(p => PICK[ui.pick][1](t, p)).sort((a, b) => metres(orig(), a) - metres(orig(), b));
function areasOf(t, list = listed(t)) {
  const by = {};
  list.forEach(p => (by[p.area || ''] ??= []).push(p));
  return Object.entries(by).map(([name, l]) => ({ name, list: l, lat: l.reduce((a, p) => a + p.lat, 0) / l.length, lng: l.reduce((a, p) => a + p.lng, 0) / l.length, d: Math.min(...l.map(p => metres(orig(), p))) }))
    .sort((a, b) => !a.name - !b.name || a.d - b.d);
}
/* A new place joins the area of the closest place we already have, if that is close. */
function guessArea(t, ll) {
  const n = listed(t).filter(p => p.area).sort((a, b) => metres(ll, a) - metres(ll, b))[0];
  return n && metres(ll, n) < 700 ? n.area : ui.around && metres(ll, ui.around) < 1500 ? ui.around.name : orig().pt === 'area' && metres(ll, orig()) < 1500 ? orig().name : '';
}
const pickRow = (t, p, from = orig()) => `<button class="row pick${isClose(p) ? ' hot' : ''}${p.done ? ' done' : ''}" data-act="place" data-id="${esc(p.id)}">${pinHtml(p)}<span class="t"><b>${esc(p.name)}</b><span class="mute">${esc([p.day ? 'Day ' + p.day : '', p.note].filter(Boolean).join(', '))}</span></span><span class="amt">${dist(metres(from, p))}<br>${priceTag(t, p)}</span></button>`;
const pickBar = () => `<div class="picks" role="group" aria-label="Filter our lists">${Object.entries(PICK).map(([k, [n]]) => `<button data-act="pickfilter" data-v="${k}" aria-pressed="${ui.pick === k}">${n}</button>`).join('')}</div>`;
/* Tell us once when one of our places is close. Works only while the page is open. */
let told = new Set();
function nudge() {
  const t = T(); if (!t) return;
  const p = listed(t).find(p => !p.done && !told.has(p.id) && p.id !== guide?.to.id && metres(me, p) < 150);
  if (p) { told.add(p.id); toast(`From our list: ${p.name}, ${dist(metres(me, p))} away`); }
}

/* ---------- Google Maps links (no key needed) ---------- */
const GDIR = 'https://www.google.com/maps/dir/?api=1';
const gNav = p => `${GDIR}&destination=${p.lat},${p.lng}&travelmode=${{ walk: 'walking', transit: 'transit', taxi: 'driving' }[p.mode] || 'walking'}`;
const gInfo = p => 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(p.name + ' ' + (T()?.place || ''));
const gNear = k => `https://www.google.com/maps/search/${encodeURIComponent(NEAR[k].g)}/@${base().lat},${base().lng},16z`;
/* On a phone a Google link takes 3 waypoints plus the destination, so a long day becomes several links. */
function gDay(list) {
  const out = [];
  for (let i = 0; i < list.length; i += 4) {
    const part = list.slice(i, i + 4), end = part[part.length - 1], way = part.slice(0, -1), from = list[i - 1];
    out.push({ from: i + 1, to: i + part.length, url: GDIR + (from ? `&origin=${from.lat},${from.lng}` : '') + `&destination=${end.lat},${end.lng}` +
      (way.length ? '&waypoints=' + encodeURIComponent(way.map(p => p.lat + ',' + p.lng).join('|')) : '') + '&travelmode=walking' });
  }
  return out;
}
function parseGoogle(text) {
  let s = text; try { s = decodeURIComponent(text); } catch { /* keep as typed */ }
  const m = s.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/) || s.match(/[?&](?:q|query|ll|destination)=(-?\d+\.\d+),\s*(-?\d+\.\d+)/) || s.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/) || s.match(/^\s*(-?\d+\.\d+),\s*(-?\d+\.\d+)\s*$/);
  if (!m || Math.abs(m[1]) > 90 || Math.abs(m[2]) > 180) return null;
  const n = s.match(/\/place\/([^/@]+)/);
  return { lat: +m[1], lng: +m[2], name: n ? n[1].replace(/\+/g, ' ') : '' };
}

/* ---------- free map services ---------- */
async function getJson(url, opt = {}, ms = 14000) {
  const c = new AbortController(), k = setTimeout(() => c.abort(), ms);
  try { const r = await fetch(url, { ...opt, signal: c.signal }); if (!r.ok) throw new Error(r.status); return await r.json(); }
  finally { clearTimeout(k); }
}
async function searchPlaces(q, t, w = .4) {
  const box = t ? `&viewbox=${t.lng - w},${t.lat + w * .75},${t.lng + w},${t.lat - w * .75}&bounded=1` : '';
  const r = await getJson('https://nominatim.openstreetmap.org/search?format=jsonv2&limit=6&accept-language=en&q=' + encodeURIComponent(q) + box);
  return r.map(x => ({ name: x.name || x.display_name.split(',')[0], full: x.display_name, lat: +x.lat, lng: +x.lon, zone: /^(place|boundary)$/.test(x.category),
    cat: /restaurant|fast_food|pub|bar/.test(x.type) ? 'eat' : /cafe|bakery/.test(x.type) ? 'coffee' : /hotel|hostel|guest/.test(x.type) ? 'stay' : /station|aerodrome|stop/.test(x.type) ? 'transport' : x.category === 'shop' ? 'shop' : 'see' }));
}
let nearReq = 0;
/* Places of one kind around a spot, nearest first; null when the service does not answer. */
async function fetchNear(k, at, radius) {
  const body = 'data=' + encodeURIComponent(`[out:json][timeout:12];(${NEAR[k].q.map(q => `nwr[${q.replace(/^(\w+)/, '"$1"')}](around:${radius},${at.lat},${at.lng});`).join('')});out center 150;`);
  let r;
  for (const host of ['https://overpass-api.de/api/interpreter', 'https://overpass.kumi.systems/api/interpreter']) {
    try { r = await getJson(host, { method: 'POST', body, headers: { 'Content-Type': 'application/x-www-form-urlencoded' } }); break; } catch { /* try the next one */ }
  }
  if (!r) return null;
  const seen = new Set();
  return r.elements.map(e => {
    const g = e.tags || {}, c = e.center || e;
    return { id: 'n' + e.type[0] + e.id, name: g['name:en'] || g.name || (/wc|cash|transport/.test(k) ? NEAR[k].n : ''), lat: c.lat, lng: c.lon, cat: NEAR[k].c, icon: k, mode: 'walk', near: true, cost: 0, area: '', price: g.fee === 'no' ? 0 : '', known: !!g.wikidata,
      kind: [g.cuisine, g.tourism, g.railway, g.fee === 'no' ? 'free' : ''].filter(Boolean).join(', ').replace(/[_;]/g, m => m === '_' ? ' ' : ', '), hours: g.opening_hours || '' };
  }).filter(p => p.name && p.lat).sort((a, b) => metres(at, a) - metres(at, b))
    .filter(p => { const key = p.name + p.lat.toFixed(3) + p.lng.toFixed(3); return seen.has(key) ? false : seen.add(key); });
}
async function findNear(k) {
  const id = ++nearReq, at = { ...base() };
  ui.near = []; ui.nearState = 'load'; ui.sel = null; drawMap();
  const r = await fetchNear(k, at, ui.radius);
  if (id !== nearReq || ui.layer !== k) return;
  ui.near = (r || []).slice(0, 40); ui.nearState = r ? '' : 'fail'; drawMap(!!r);
}

/* ---------- map ---------- */
function startMap() {
  if (!window.L) return;
  map = L.map('map', { zoomControl: false }).setView([20, 0], 2);
  map.attributionControl.setPrefix('');
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' }).addTo(map);
  lines = L.layerGroup().addTo(map); pins = L.layerGroup().addTo(map);
  map.on('contextmenu', e => { if (T()) sheetPin(e.latlng); });
  new ResizeObserver(() => map.invalidateSize()).observe($('#map'));
}
const pinHtml = (p, label) => `<span class="pin" style="background:${p.done ? '#77736a' : CAT[p.cat].c}">${label ?? ic(p.icon || p.cat)}</span>`;
const ownNear = t => t.places.filter(p => p.cat === NEAR[ui.layer].c && metres(base(), p) <= ui.radius).sort((a, b) => metres(base(), a) - metres(base(), b));
function shown() {
  const t = T();
  if (NEAR[ui.layer]) {
    const own = ownNear(t);
    return [...own, ...ui.near.filter(n => !own.some(o => metres(o, n) < 25))];
  }
  if (ui.layer === 'all') return picks(t);
  return stops(t, ui.day);
}
function drawMap(fit) {
  const t = T(); if (!t) return;
  drawNear();
  const chip = (k, n, icon) => `<button data-act="layer" data-v="${k}" aria-pressed="${ui.layer === k}">${icon ? ic(icon) : ''}${esc(n)}</button>`;
  const scroll = $('#chips').scrollLeft;
  $('#chips').innerHTML = chip('day', 'Day ' + ui.day, 'plan') + chip('all', 'Our lists', 'list') + Object.keys(NEAR).map(k => chip(k, NEAR[k].n, k)).join('');
  $('#chips').scrollLeft = scroll;
  if (!map) return;
  pins.clearLayers(); lines.clearLayers();
  const list = shown(), route = ui.layer === 'day';
  if (guide) {
    L.polyline(guide.line, { color: '#fff', weight: 11 }).addTo(lines);
    L.polyline(guide.line, { color: '#0b5bd3', weight: 6 }).addTo(lines);
  } else if (route && list.length > 1) L.polyline(list, { color: '#141414', weight: 3, dashArray: '2 8' }).addTo(lines);
  if (!guide && ui.layer === 'all') L.circle(orig(), { radius: CLOSE, color: '#141414', weight: 1.5, dashArray: '4 6', fillColor: '#ffcf1f', fillOpacity: .13, interactive: false }).addTo(lines);
  (guide ? [guide.to] : list).forEach(p => {
    L.marker(p, { title: p.name, icon: L.divIcon({ className: 'pm' + (p.near ? ' sm' : !guide && !route ? (isClose(p) ? ' hot' : ui.layer === 'all' ? ' far' : '') : '') + (ui.sel === p.id ? ' sel' : ''), iconSize: [38, 38], html: pinHtml(p, route && !guide ? list.indexOf(p) + 1 : undefined) }) })
      .on('click', () => sheetPlace(p.id)).addTo(pins);
  });
  if (!guide) t.points.forEach(p => L.marker(p, { title: p.name, zIndexOffset: -300, icon: L.divIcon({ className: 'pm', iconSize: [38, 38], html: pointPin(p) }) }).on('click', () => sheetPoint(p)).addTo(pins));
  drawMe();
  if (fit && !guide) {
    const hot = ui.layer === 'all' ? list.filter(isClose) : [];
    const pts = hot.length ? [...hot, orig()] : [...list, ...(NEAR[ui.layer] ? [base()] : !list.length ? [orig()] : [])];
    if (pts.length) map.fitBounds(L.latLngBounds(pts), { padding: [46, 60], maxZoom: 16, animate: false });
  }
}
function drawMe() {
  if (!map || !me) return;
  if (!meMark) meMark = L.marker(me, { zIndexOffset: 900, interactive: false, icon: L.divIcon({ className: '', iconSize: [22, 22], html: '<div class="me"></div>' }) }).addTo(map);
  else meMark.setLatLng(me);
}
function drawNear() {
  const t = T(), box = $('#near');
  if (guide) {
    box.innerHTML = `<div class="in" style="padding-top:12px"><div class="head"><div><h2>${esc(guide.to.name)}</h2><p class="mute" id="left"></p></div></div>
      <div class="btns">${gps ? '' : `<button class="btn" data-act="simwalk">${guide.sim ? 'Pause demo walk' : 'Demo: walk it'}</button>`}<a class="btn" target="_blank" rel="noopener" href="${esc(gNav(guide.to))}">Google Maps</a><button class="btn go" data-act="stopguide">Stop</button></div></div>`;
    return drawGuide();
  }
  const list = shown(), nearby = !!NEAR[ui.layer];
  const title = nearby ? (ui.around ? `${NEAR[ui.layer].n} in ${ui.around.name}` : `${NEAR[ui.layer].n} near ${whereName()}`) : ui.layer === 'all' ? 'Our lists' : `Day ${ui.day}, ${fmtDate(dayDate(t, ui.day))}`;
  let body = '';
  if (nearby) {
    const own = list.filter(p => !p.near), found = list.filter(p => p.near);
    if (own.length) body += `<h3>From our lists</h3>${own.map(p => pickRow(t, p, base())).join('')}<h3>Everything else</h3>`;
    if (ui.nearState === 'load') body += '<p class="mute">Looking around…</p>';
    else if (ui.nearState === 'fail') body += `<p>The free places service did not answer.</p><div class="btns" style="margin-top:10px"><button class="btn sign" data-act="layer" data-v="${ui.layer}">Try again</button></div>`;
    else if (!found.length) body += `<p>Nothing ${own.length ? 'more ' : ''}found within ${dist(ui.radius)}.</p><div class="btns" style="margin-top:10px"><button class="btn sign" data-act="wider">Look further out</button></div>`;
    else body += found.map(p => `<div class="row two-b"><button class="row stop" data-act="place" data-id="${esc(p.id)}">${pinHtml(p)}<span class="t"><b>${esc(p.name)}</b><span class="mute">${esc([dist(metres(base(), p)), p.kind].filter(Boolean).join(', '))}</span></span></button><button class="keep" data-act="keep" data-id="${esc(p.id)}" aria-label="Save ${esc(p.name)} to our lists">${ic('plus')}Save</button></div>`).join('');
  } else if (ui.layer === 'all') {
    const hot = list.filter(isClose), rest = list.filter(p => !isClose(p));
    body = pointBar(t) + pickBar() + `<h3>Within 10 minutes' walk</h3>${hot.map(p => pickRow(t, p)).join('') || '<p class="mute">Nothing from our lists this close.</p>'}` +
      areasOf(t, rest).map(g => `<h3>${esc(g.name || 'No area yet')}</h3>${g.list.map(p => pickRow(t, p)).join('')}`).join('');
  } else if (!list.length) body = '<p>No places on this day yet. Tap Add, or press and hold the map.</p>';
  else body = list.map((p, i) => `<button class="row" data-act="place" data-id="${esc(p.id)}">${pinHtml(p, i + 1)}<span class="t"><b>${esc(p.name)}</b><span class="mute">${esc([p.time, CAT[p.cat].n].filter(Boolean).join(', '))}</span></span><span class="amt">${dist(metres(orig(), p))}</span></button>`).join('');
  if (ui.layer === 'day' && list.length) {
    const left = list.filter(p => !p.done), g = gDay(left);
    body += `<div class="btns" style="margin-top:12px">${g.map(x => `<a class="btn" target="_blank" rel="noopener" href="${esc(x.url)}">${ic('map')}${g.length > 1 ? `Google Maps: stops ${x.from} to ${x.to} of ${left.length}` : 'Open the route in Google Maps'}</a>`).join('')}</div>`;
  }
  if (nearby) body += `<div class="btns" style="margin-top:12px"><a class="btn" target="_blank" rel="noopener" href="${esc(gNear(ui.layer))}">Ratings in Google Maps</a></div>`;
  box.innerHTML = `<div class="in"><div class="bar-h"><h2>${esc(title)}</h2><span style="display:flex">${nearby ? (ui.around ? '<button class="link" data-act="aroundme">Around me</button>' : '') : `<button class="link" data-act="add" data-day="${ui.layer === 'day' ? ui.day : 0}">${ic('plus')}Add</button>`}<button class="icon" data-act="biglist" aria-label="Make the list bigger or smaller">${ic('list')}</button></span></div>${body}</div>`;
  box.querySelectorAll('.picks').forEach(showPressed);
}

/* ---------- position ---------- */
function demoPos(t) { const d = curDay(t), last = d && stops(t, d).filter(p => p.done).pop(), p = last || mainPoint(t); return { lat: p.lat, lng: p.lng }; }
function setMe(p, silent) {
  me = p; drawMe(); nudge();
  if (guide) return stepGuide();
  if (!silent) render();
}
function useGps() {
  if (!navigator.geolocation || !window.isSecureContext) return sheetError('Location is not available here', 'Browsers only share location with secure (https) pages. On this PC use the localhost address; on a phone the prototype has to be hosted first.');
  toast('Asking for your location…');
  if (watchId != null) navigator.geolocation.clearWatch(watchId);
  let first = true;
  watchId = navigator.geolocation.watchPosition(r => {
    gps = true;
    const p = { lat: r.coords.latitude, lng: r.coords.longitude };
    if (first) { first = false; ui.around = null; toast(`Using your location, accurate to about ${dist(Math.max(10, r.coords.accuracy))}`); setMe(p); map?.setView(orig(), 15); if (isFar()) toast(`You are ${dist(metres(me, mainPoint(T())))} from this trip, so places are shown around ${mainPoint(T()).name}`); if (NEAR[ui.layer]) findNear(ui.layer); return; }
    const moved = metres(me, p); setMe(p, moved < 25);
  }, e => { if (!first) return; useDemo(true); toast(e.code === 1 ? 'Location is blocked for this page. Allow it in the browser settings.' : 'Could not find your location. Still on the demo position.'); }, { enableHighAccuracy: true, timeout: 20000, maximumAge: 5000 });
}
function useDemo(quiet) {
  if (watchId != null) navigator.geolocation.clearWatch(watchId);
  watchId = null; gps = false; ui.around = null; setMe(demoPos(T()));
  if (!quiet) { map?.setView(me, 16); if (NEAR[ui.layer]) findNear(ui.layer); }
}

/* ---------- walking guide ---------- */
const TURN = { left: -90, right: 90, 'slight left': -45, 'slight right': 45, 'sharp left': -135, 'sharp right': 135, uturn: 180, straight: 0 };
function stepText(s) {
  const m = s.maneuver, on = s.name ? ' ' + s.name : '';
  if (m.type === 'arrive') return 'Arrive';
  if (m.type === 'depart') return 'Start on' + (on || ' the path');
  if (/roundabout|rotary/.test(m.type)) return 'Cross the roundabout' + (on ? ' to' + on : '');
  if (!m.modifier || m.modifier === 'straight') return 'Keep going' + (on ? ' on' + on : '');
  return (m.modifier === 'uturn' ? 'Turn back' : (/slight/.test(m.modifier) ? 'Bear ' : 'Turn ') + m.modifier.replace('slight ', '').replace('sharp ', 'sharp ')) + (on ? ' on to' + on : '');
}
let guideReq = 0;
async function startGuide(p) {
  const id = ++guideReq; closeSheet(); stopSim();
  if (metres(me, p) > 30000) return sheetError('Too far to walk', `${p.name} is ${dist(metres(me, p))} away. Open it in Google Maps, or switch to the demo position from the location button on the map.`);
  toast('Finding the way…');
  let line = [{ ...me }, { lat: p.lat, lng: p.lng }], steps = [], real = false;
  try {
    const r = await getJson(`https://routing.openstreetmap.de/routed-foot/route/v1/foot/${me.lng},${me.lat};${p.lng},${p.lat}?overview=full&geometries=geojson&steps=true`);
    line = r.routes[0].geometry.coordinates.map(c => ({ lat: c[1], lng: c[0] }));
    let at = 0; steps = r.routes[0].legs[0].steps.map(s => { const o = { at, text: stepText(s), rot: TURN[s.maneuver.modifier] || 0 }; at += s.distance; return o; }); real = true;
  } catch { /* straight line below */ }
  if (id !== guideReq || !T()) return;
  if (line.length < 2) line = [{ ...me }, { lat: p.lat, lng: p.lng }];
  const cum = [0]; for (let i = 1; i < line.length; i++) cum.push(cum[i - 1] + metres(line[i - 1], line[i]));
  guide = { to: p, line, cum, steps, real, at: 0, sim: null, since: Date.now() };
  $('#toast').classList.remove('on');
  if (ui.tab !== 'map') go('map');
  else { render(); fitGuide(); }
  stepGuide();
}
const fitGuide = () => requestAnimationFrame(() => {
  if (!map || !guide) return;
  map.invalidateSize();
  map.fitBounds(L.latLngBounds(guide.line), { paddingTopLeft: [30, 110], paddingBottomRight: [30, 30], maxZoom: 18, animate: false });
});
function stepGuide() {
  const g = guide; let best = 0, bd = Infinity;
  g.line.forEach((q, i) => { const d = metres(me, q); if (d < bd) { bd = d; best = i; } });
  g.at = g.cum[best];
  drawGuide();
  if (metres(me, g.to) < 35 || (g.real && best === g.line.length - 1 && bd < 25)) return arrive(g.to);
  /* A long straight piece has few points, so measure to the line before calling it "off route". */
  if (gps && g.real && offLine(g.line) > 70 && Date.now() - g.since > 20000) startGuide(g.to);
}
function offLine(line) {
  const kx = 111320 * Math.cos(me.lat * Math.PI / 180), ky = 110540; let min = Infinity;
  for (let i = 1; i < line.length; i++) {
    const ax = (line[i - 1].lng - me.lng) * kx, ay = (line[i - 1].lat - me.lat) * ky, dx = (line[i].lng - line[i - 1].lng) * kx, dy = (line[i].lat - line[i - 1].lat) * ky;
    const u = Math.max(0, Math.min(1, -(ax * dx + ay * dy) / (dx * dx + dy * dy || 1)));
    min = Math.min(min, Math.hypot(ax + u * dx, ay + u * dy));
  }
  return min;
}
function drawGuide() {
  const g = guide; if (!g) return;
  const left = Math.max(metres(me, g.to), g.cum[g.cum.length - 1] - g.at);
  const nx = g.steps.find(s => s.at > g.at + 8), b = bearing(me, g.to);
  $('#guide').innerHTML = g.real && nx
    ? `<span class="a">${nx.text === 'Arrive' ? ic('today') : ic('arrow', nx.rot)}</span><div><strong>${esc(nx.text)}</strong><span>in ${dist(nx.at - g.at)}</span></div>`
    : `<span class="a">${ic('arrow', b)}</span><div><strong>Head ${compass(b)}</strong><span>${g.real ? 'Almost there' : 'No street route found, so this is the straight line'}</span></div>`;
  if ($('#left')) $('#left').textContent = `${dist(left)} left, about ${mins(left / 1000 / 4.6 * 60)} on foot`;
}
function stopSim() { if (guide?.sim) { clearInterval(guide.sim); guide.sim = null; } }
function simWalk() {
  if (guide.sim) { stopSim(); return drawNear(); }
  const g = guide, total = g.cum[g.cum.length - 1]; let d = g.at;
  g.sim = setInterval(() => {
    if (guide !== g) return clearInterval(g.sim);
    d = Math.min(total, d + Math.max(8, total / 60));
    const i = Math.max(1, g.cum.findIndex(c => c >= d)), a = g.line[i - 1], b = g.line[i], f = (d - g.cum[i - 1]) / (g.cum[i] - g.cum[i - 1] || 1);
    if (d >= total) { clearInterval(g.sim); g.sim = null; me = { lat: g.to.lat, lng: g.to.lng }; }
    else me = { lat: a.lat + (b.lat - a.lat) * f, lng: a.lng + (b.lng - a.lng) * f };
    drawMe(); nudge(); map?.panTo(me, { animate: false }); stepGuide();
  }, 300);
  drawNear();
}
function endGuide() { guideReq++; stopSim(); guide = null; render(); }
function arrive(p) {
  endGuide();
  openSheet(`You're at ${p.name}`, `<p class="mute">${p.pt ? POINT[p.pt].n : p.near ? 'Not in the plan yet.' : esc(p.note || 'Mark it as visited, and log what you spend.')}</p>
    <div class="btns" style="margin-top:14px">${p.pt ? `<button class="btn sign" data-act="aroundpoint" data-v="${esc(p.id)}">Places around here</button>` : p.near ? `<button class="btn sign" data-act="addnear" data-id="${esc(p.id)}">Add to our trip</button>` : `<button class="btn sign" data-act="done" data-id="${esc(p.id)}" data-close="1">Mark visited</button>`}
    <button class="btn" data-act="spend" data-cat="${CAT[p.cat].b}" data-text="${esc(p.name)}" data-amt="${p.cost || ''}">Log what we spent</button></div>`);
}

/* ---------- sheets and forms ---------- */
let backTo = null, onSubmit = null;
function openSheet(title, body, foot = '') {
  if ($('#sheet').hidden) backTo = document.activeElement;
  onSubmit = null;
  $('#sheet').innerHTML = `<header><h2 id="sheet-title" tabindex="-1">${esc(title)}</h2><button class="icon" data-act="close" aria-label="Close">${ic('x')}</button></header><div class="body">${body}</div>${foot ? `<footer>${foot}</footer>` : ''}`;
  $('#sheet').hidden = $('#shade').hidden = false;
  $('#sheet-title').focus();
}
function closeSheet() { if ($('#sheet').hidden) return; $('#sheet').hidden = $('#shade').hidden = true; onSubmit = null; backTo?.isConnected && backTo.focus(); }
const sheetError = (t, m) => openSheet(t, `<p>${esc(m)}</p>`, '<button class="btn go" data-act="close">OK</button>');
function field(f) {
  const id = 'f-' + f.k, a = `id="${id}" name="${f.k}"${f.req ? ' required' : ''}`;
  const el = f.opts ? `<select ${a}>${Object.entries(f.opts).map(([v, n]) => `<option value="${esc(v)}"${String(f.v) === v ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select>`
    : f.t === 'num' ? `<input ${a} inputmode="decimal" autocomplete="off" value="${esc(f.v ?? '')}">` : `<input ${a} type="${f.t || 'text'}" autocomplete="off" value="${esc(f.v ?? '')}"${f.list ? ` list="${id}-l"` : ''}>${f.list ? `<datalist id="${id}-l">${f.list.map(x => `<option value="${esc(x)}">`).join('')}</datalist>` : ''}`;
  return `<label class="f" for="${id}">${esc(f.n)}${el}${f.h ? `<small>${esc(f.h)}</small>` : ''}</label>`;
}
/* An array inside fields puts two fields side by side. */
function openForm(title, fields, onSave, del) {
  openSheet(title, `<form id="form" novalidate>${fields.map(f => Array.isArray(f) ? `<div class="two">${f.map(field).join('')}</div>` : field(f)).join('')}<p class="err" role="alert"></p>${del ? `<button type="button" class="btn bad" style="margin-top:8px" data-act="${del.act}" data-id="${esc(del.id)}">${esc(del.n)}</button>` : ''}</form>`,
    '<button class="btn" data-act="close">Cancel</button><button class="btn go" type="submit" form="form">Save</button>');
  onSubmit = form => {
    const v = Object.fromEntries(new FormData(form)), miss = fields.flat().find(f => (f.req && !v[f.k].trim()) || (f.t === 'num' && v[f.k].trim() && !/^\d+([.,]\d+)?$/.test(v[f.k].trim())));
    const err = miss ? (v[miss.k].trim() ? `${miss.n} needs to be a number, such as 12.50.` : `Fill in ${miss.n.toLowerCase()}.`) : onSave(v);
    if (err) { form.querySelector('.err').textContent = err; if (miss) $('#f-' + miss.k).focus(); return; }
    save(); closeSheet(); render();
  };
}
const dayOpts = t => { const o = { 0: 'Not planned yet' }; for (let d = 1; d <= t.days; d++) o[d] = `Day ${d}, ${fmtDate(dayDate(t, d))}`; return o; };
const catOpts = Object.fromEntries(Object.entries(CAT).map(([k, c]) => [k, c.n]));

function sheetPlace(id) {
  const t = T(), p = place(id); if (!p) return;
  ui.sel = id;
  if (p.pt) return sheetPoint(p);
  const m = metres(orig(), p), hub = mainPoint(t);
  openSheet(p.name, `<p class="mute">${esc(p.near ? p.kind || NEAR[p.icon].n : CAT[p.cat].n + (p.area ? ', ' + p.area : '') + (p.day ? `, day ${p.day}${p.time ? ' at ' + p.time : ''}` : ', saved for later'))}</p>
    <p style="font-weight:700;margin-top:6px">${dist(m)} ${orig() === me ? 'away' : 'from ' + esc(orig().name)} in a straight line${m < 8000 ? `, about ${mins(m * 1.3 / 1000 / 4.6 * 60)} on foot` : ''}</p>
    ${orig() !== hub && hub.pt ? `<p class="mute">${dist(metres(hub, p))} from ${esc(hub.name)}</p>` : ''}${p.hours ? `<p style="margin-top:6px">Opening hours: ${esc(p.hours)}</p>` : ''}${p.note ? `<p style="margin-top:6px">${esc(p.note)}</p>` : ''}${priceTag(t, p) ? `<p style="margin-top:8px">${priceTag(t, p)}</p>` : ''}${p.cost ? `<p style="margin-top:6px">Expected cost: ${money(p.cost, t.cur)}</p>` : ''}
    <div class="btns" style="margin-top:14px"><button class="btn sign" data-act="guide" data-id="${esc(id)}">${ic('walk')}Guide me</button><a class="btn go" target="_blank" rel="noopener" href="${esc(gNav(p))}">Google Maps</a></div>
    <div class="btns" style="margin-top:8px"><a class="btn" target="_blank" rel="noopener" href="${esc(gInfo(p))}">Reviews and photos</a>
    ${p.near ? `<button class="btn" data-act="addnear" data-id="${esc(id)}">${ic('plus')}Add to our trip</button>` : `<button class="btn" data-act="editplace" data-id="${esc(id)}">${ic('edit')}Edit</button><button class="btn" data-act="done" data-id="${esc(id)}" data-close="1">${p.done ? 'Not visited yet' : 'Mark visited'}</button><button class="btn" data-act="spend" data-cat="${CAT[p.cat].b}" data-text="${esc(p.name)}" data-amt="${p.cost || ''}">Log spending</button>`}</div>`);
}
function formPlace(p, isNew) {
  const t = T();
  openForm(isNew ? 'Add to our trip' : 'Edit place', [
    { k: 'name', n: 'Name', v: p.name, req: 1 }, { k: 'cat', n: 'Type', v: p.cat || 'see', opts: catOpts },
    [{ k: 'area', n: 'Area', v: p.area || guessArea(t, p), list: areasOf(t).map(a => a.name).filter(Boolean) }, { k: 'price', n: `Price each (${t.cur})`, t: 'num', v: p.price ?? '', h: '0 if free' }],
    [{ k: 'day', n: 'Day', v: p.day ?? 0, opts: dayOpts(t) }, { k: 'time', n: 'Time', t: 'time', v: p.time }],
    { k: 'mode', n: 'How we get there', v: p.mode || 'walk', opts: MODE },
    { k: 'cost', n: `Expected cost for everyone (${t.cur})`, t: 'num', v: p.cost || '', h: 'Empty: price each, times the people' }, { k: 'note', n: 'Note', v: p.note }
  ], v => {
    const o = { ...v, day: +v.day, name: v.name.trim(), area: v.area.trim(), price: v.price.trim() === '' ? '' : num(v.price) };
    o.cost = v.cost.trim() ? num(v.cost) : (o.price || 0) * t.people;
    if (isNew) t.places.push({ id: uid(), lat: p.lat, lng: p.lng, done: false, ...o }); else Object.assign(p, o);
    if (o.day) { ui.day = o.day; } 
    toast(isNew ? `${o.name} added` : 'Saved');
  }, isNew ? null : { act: 'delplace', id: p.id, n: 'Remove from trip' });
}
const sheetPin = ll => formPlace({ name: '', lat: ll.lat, lng: ll.lng, day: ui.day }, true);
/* ---------- points ---------- */
function sheetPoint(p) {
  const t = T(), from = atMain() ? mainPoint(t) : me, d = metres(from, p), same = p === orig();
  openSheet(p.name, `<p class="mute">${POINT[p.pt].n}</p><p style="font-weight:700;margin-top:6px">${d < 60 ? (from === me ? 'You are here' : 'Main point of this trip') : `${dist(d)} ${compass(bearing(from, p))} of ${from === me ? (gps ? 'you' : 'the demo position') : esc(from.name)}`}</p>
    <div class="btns" style="margin-top:14px"><button class="btn sign" data-act="aroundpoint" data-v="${esc(p.id)}">${ic('list')}${same ? 'Places around it' : 'Show places around it'}</button><a class="btn go" target="_blank" rel="noopener" href="${esc(gNav({ ...p, mode: d < 2000 ? 'walk' : 'transit' }))}">Google Maps</a>
    ${d < 8000 && d > 60 && !isFar() ? `<button class="btn" data-act="guide" data-id="${esc(p.id)}">${ic('walk')}Guide me</button>` : ''}<button class="btn" data-act="editpoint" data-id="${esc(p.id)}">${ic('edit')}Edit</button></div>`);
}
function formPoint(p, isNew) {
  const t = T(), pt = p.pt || (p.cat === 'transport' ? 'arrive' : p.cat === 'stay' ? 'stay' : p.zone ? 'area' : 'other');
  openForm(isNew ? 'Add a point' : 'Edit point', [
    { k: 'name', n: 'Name', v: p.name, req: 1 }, { k: 'pt', n: 'What it is', v: pt, opts: Object.fromEntries(Object.entries(POINT).map(([k, x]) => [k, x.n])) },
    ...(isNew ? [[{ k: 'day', n: 'Also in the plan', v: /arrive|stay/.test(pt) ? 1 : 0, opts: { ...dayOpts(t), 0: 'No' } }, { k: 'time', n: 'Time', t: 'time' }]] : [])
  ], v => {
    const name = v.name.trim();
    if (!isNew) return void Object.assign(p, { name, pt: v.pt, cat: POINT[v.pt].cat });
    t.points.push(newPoint(v.pt, name, p));
    if (+v.day) t.places.push(pointStop(t.points.at(-1), +v.day, v.time));
    toast(`${name} added`);
  }, isNew ? null : { act: 'delpoint', id: p.id, n: 'Remove point' });
}
const pointStop = (p, day, time) => ({ id: uid(), name: p.name, cat: p.cat, lat: p.lat, lng: p.lng, day, time: time || '', cost: 0, mode: 'transit', note: '', done: false, area: '', price: '' });
let found = [];
/* Add something around the chosen point: suggestions first, search by name on top. */
const SUG = ['see', 'eat', 'coffee', 'market', 'wc', 'transport'];
function sheetAround() {
  const t = T(), n = whereName(); found = []; sug = [];
  openSheet('Add around ' + n, `<form id="find" class="inline"><input id="q" type="search" autocomplete="off" enterkeyhint="search" aria-label="Search by name, or paste a Google Maps link" placeholder="Name or Google Maps link"><button class="btn go">Find</button></form>
    <div class="picks" role="group" aria-label="Suggestions">${SUG.map(k => `<button data-act="suggest" data-v="${k}" aria-pressed="false">${ic(k)}${k === 'see' ? 'Attractions' : NEAR[k].n}</button>`).join('')}</div><div id="found" aria-live="polite"></div>`);
  $('#sheet').dataset.day = 0; $('#sheet').dataset.point = '';
  suggest('see');
}
let sugReq = 0;
async function suggest(k) {
  const id = ++sugReq, t = T(), at = { ...base() }, box = $('#found');
  document.querySelectorAll('#sheet [data-act=suggest]').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === k));
  box.innerHTML = '<p class="mute" style="margin-top:12px">Looking for suggestions…</p>';
  const r = await fetchNear(k, at, k === 'see' ? 1500 : 800);
  if (id !== sugReq || !box.isConnected || T() !== t) return;
  if (!r) { box.innerHTML = `<p style="margin-top:12px">The free places service did not answer.</p><button class="btn sign" style="margin-top:10px" data-act="suggest" data-v="${k}">Try again</button>`; return; }
  /* Well-known attractions first: the map links those to Wikidata. */
  sug = r.filter((p, i) => k !== 'see' || r.findIndex(o => o.name === p.name) === i).filter(p => !t.places.some(o => metres(o, p) < 25 && o.cat === p.cat)).sort((a, b) => k === 'see' ? b.known - a.known : 0).slice(0, 25);
  box.innerHTML = sug.map(p => `<div class="row two-b"><span class="row stop">${pinHtml(p)}<span class="t"><b>${esc(p.name)}</b><span class="mute">${esc([dist(metres(at, p)), p.kind].filter(Boolean).join(', '))}</span></span></span><button class="keep" data-act="keep" data-id="${esc(p.id)}" aria-label="Save ${esc(p.name)} to our lists">${ic('plus')}Save</button></div>`).join('') || '<p style="margin-top:12px">Nothing new found here. Try another type, or search by name.</p>';
}
function sheetAdd(day, point) {
  const t = T(); found = [];
  openSheet(point ? 'Add a point' : 'Add a place', `<form id="find"><label class="f" for="q">${point ? 'Airport, hotel, address or area, or a Google Maps link' : 'Name, or a Google Maps link'}<input id="q" type="search" autocomplete="off" enterkeyhint="search"></label><button class="btn go" style="width:100%;margin-top:10px">Find</button></form>
    <div id="found" aria-live="polite"><p class="mute" style="margin-top:12px">Searches around ${esc(t.place)}. You can also press and hold on the map to drop a pin.</p></div>`);
  $('#sheet').dataset.day = day || 0; $('#sheet').dataset.point = point ? 1 : ''; $('#q').focus();
}
const useFound = x => $('#sheet').dataset.point ? formPoint(x, true) : formPlace({ ...x, day: +$('#sheet').dataset.day }, true);
async function doFind() {
  const q = $('#q').value.trim(), box = $('#found'), t = T(), msg = m => { if (box.isConnected) box.innerHTML = `<p style="margin-top:12px">${esc(m)}</p>`; };
  if (!q) return msg('Type a name or paste a link first.');
  const g = parseGoogle(q);
  if (g) return useFound(g);
  if (/^https?:/.test(q)) return msg('This is a short link, and only a server can open those. The real module will. Here, open the link in a browser and copy the long address, or search by name.');
  sugReq++; msg('Searching…');
  const near = { ...t, lat: base().lat, lng: base().lng }, at = base();
  /* Close matches win; look further out only when there are none. */
  let r; try { r = await searchPlaces(q, near, .4); if (!r.length) { await new Promise(f => setTimeout(f, 1000)); r = await searchPlaces(q, t, 1.3); } } catch { return msg('The search did not answer. Try again in a moment.'); }
  if (!box.isConnected) return;
  if (!r.length) return msg(`Nothing called “${q}” near ${t.place}. Check the spelling, or press and hold the map to drop a pin.`);
  document.querySelectorAll('#sheet [data-act=suggest]').forEach(b => b.setAttribute('aria-pressed', false));
  found = r.sort((a, b) => metres(at, a) - metres(at, b));
  box.innerHTML = r.map((x, i) => `<button class="row" data-act="pick" data-i="${i}">${pinHtml(x)}<span class="t"><b>${esc(x.name)}</b><span class="mute">${esc(dist(metres(at, x)) + ',' + x.full.split(',').slice(1, 4).join(','))}</span></span>${ic('plus')}</button>`).join('');
}
function formSpend(s, isNew) {
  const t = T(), curs = { [t.cur]: t.cur, GBP: 'GBP' };
  openForm(isNew ? 'Log spending' : 'Edit spending', [
    [{ k: 'amt', n: 'Amount', t: 'num', v: s.amt, req: 1 }, { k: 'cur', n: 'Currency', v: s.cur || t.cur, opts: curs }],
    { k: 'cat', n: 'Budget', v: s.cat || 'food', opts: BUD }, { k: 'text', n: 'What for', v: s.text }, { k: 'date', n: 'Date', t: 'date', v: s.date || today(), req: 1 }
  ], v => {
    const o = { ...v, amt: num(v.amt), text: v.text.trim() || BUD[v.cat] };
    if (!o.amt) return 'The amount has to be more than zero.';
    if (isNew) t.spend.push({ id: uid(), ...o }); else Object.assign(s, o);
    toast(`${money(o.amt, o.cur)} logged`);
  }, isNew ? null : { act: 'delspend', id: s.id, n: 'Delete' });
}
function formBudget() {
  const t = T(), n = (k, l, v) => ({ k, n: l, t: 'num', v });
  openForm('Budget and prices', [
    ...[['flights', 'stay'], ['food', 'sights'], ['around', 'other']].map(r => r.map(k => n('b_' + k, BUD[k] + ' (£)', t.budget[k]))),
    { ...n('rate', `${t.cur} for £1`, t.rate), h: 'Set by hand here. The real module would fetch it each day.' },
    [n('transit', `One bus or metro ride (${t.cur})`, t.fares.transit), n('people', 'People', t.people)],
    { ...n('cheap', `Good price for a meal, each (${t.cur})`, t.cheap), h: 'Places up to this price get a green label.' },
    [n('taxiBase', `Taxi start (${t.cur})`, t.fares.taxiBase), n('taxiKm', `Taxi per km (${t.cur})`, t.fares.taxiKm)]
  ], v => {
    if (num(v.rate) <= 0) return 'The exchange rate has to be more than zero.';
    for (const k in BUD) t.budget[k] = num(v['b_' + k]);
    t.rate = num(v.rate); t.cheap = num(v.cheap); t.people = Math.max(1, Math.round(num(v.people)));
    t.fares = { transit: num(v.transit), taxiBase: num(v.taxiBase), taxiKm: num(v.taxiKm) };
  });
}
function formTrip(t) {
  const isNew = !t;
  openForm(isNew ? 'New trip' : 'Edit trip', [
    ...(isNew ? [{ k: 'place', n: 'Where to', req: 1, h: 'Such as New York, or Porto, Portugal' }, { k: 'area', n: 'Area to explore', h: 'Optional. Such as Manhattan' }, { k: 'land', n: 'Where we arrive', h: 'Optional. Airport or station, such as JFK' }, { k: 'sleep', n: 'Where we sleep', h: 'Optional. Hotel name or address' }] : [{ k: 'name', n: 'Trip name', v: t.name, req: 1 }]),
    { k: 'kind', n: 'Kind of trip', v: t?.kind || 'big', opts: { big: 'Travel: flights, hotel, several days', small: 'Small trip: a day or a weekend' } },
    [{ k: 'start', n: 'First day', t: 'date', v: t?.start || addDays(today(), 30), req: 1 }, { k: 'days', n: 'Number of days', t: 'num', v: t?.days || 4, req: 1 }],
    ...(isNew ? [[{ k: 'total', n: 'Whole budget (£)', t: 'num', v: '' }, { k: 'cur', n: 'Money used there', v: 'EUR', opts: { EUR: 'Euro', GBP: 'Pound', USD: 'US dollar', BRL: 'Brazilian real', CHF: 'Swiss franc' } }]] : [])
  ], v => {
    const days = Math.round(num(v.days));
    if (days < 1 || days > 60) return 'Number of days has to be between 1 and 60.';
    if (!isNew) { t.places.forEach(p => { if (p.day > days) p.day = 0; }); Object.assign(t, { name: v.name.trim(), kind: v.kind, start: v.start, days }); ui.day = Math.min(ui.day, days); return; }
    createTrip(v, days); return 'Finding it on the map…';
  }, isNew ? null : { act: 'deltrip', id: t.id, n: 'Delete trip' });
}
/* Choose an area at home, then save places from the map into its list. */
function formArea() {
  openForm('New area', [{ k: 'area', n: 'Town or area', req: 1, h: `Such as a neighbourhood of ${T().name}, or another town` }], v => { findArea(v.area.trim()); return 'Finding it on the map…'; });
}
async function findArea(q) {
  const form = $('#form'), t = T(), say = m => { if (form.isConnected) form.querySelector('.err').textContent = m; };
  let r; try { r = await searchPlaces(q, t); } catch { return say('The map search did not answer. Try again in a moment.'); }
  if (!form.isConnected || T() !== t) return;
  if (!r.length) return say(`Could not find “${q}” near ${t.name}.`);
  exploreArea({ name: r[0].name, lat: r[0].lat, lng: r[0].lng });
}
function exploreArea(a) { closeSheet(); go('map'); ui.around = a; ui.radius = 700; setLayer('eat'); }

async function createTrip(v, days) {
  const form = $('#form'), say = m => { if (form.isConnected) form.querySelector('.err').textContent = m; };
  let r; try { r = await searchPlaces(v.place); } catch { return say('The map search did not answer. Try again in a moment.'); }
  if (!form.isConnected) return;
  if (!r.length) return say(`Could not find “${v.place}”. Try the town and the country.`);
  const total = num(v.total), split = v.kind === 'big' ? { flights: .25, stay: .35, food: .2, sights: .1, around: .07, other: .03 } : { flights: 0, stay: 0, food: .35, sights: .3, around: .25, other: .1 };
  const t = { id: uid(), name: r[0].name, kind: v.kind, place: v.place.trim(), lat: r[0].lat, lng: r[0].lng, start: v.start, days, people: 2, cur: v.cur, rate: { EUR: 1.15, GBP: 1, USD: 1.3, BRL: 7, CHF: 1.07 }[v.cur],
    cheap: { USD: 20, BRL: 50, CHF: 30 }[v.cur] || 15, fares: { transit: 2, taxiBase: 4, taxiKm: 1.5 }, budget: Object.fromEntries(Object.keys(BUD).map(k => [k, Math.round(total * split[k])])), places: [], spend: [], bookings: [],
    todo: (v.kind === 'big' ? ['Passports', 'Travel insurance', 'Plug adapters', 'Phone roaming'] : ['Tickets or parking']).map(text => ({ id: uid(), text, done: false })) };
  /* One search a second at most: that is the rule of the free service. */
  t.points = []; const miss = [];
  for (const [k, pt] of [['area', 'area'], ['land', 'arrive'], ['sleep', 'stay']]) {
    const q = v[k].trim(); if (!q) continue;
    say(`Finding ${q}…`); await new Promise(f => setTimeout(f, 1000));
    let x; try { [x] = await searchPlaces(q, t, 1.3); } catch { /* reported below */ }
    if (!form.isConnected) return;
    if (!x) { miss.push(q); continue; }
    t.points.push(newPoint(pt, pt === 'stay' ? q : x.name, x));
    if (pt === 'area') { t.lat = x.lat; t.lng = x.lng; } else t.places.push(pointStop(t.points.at(-1), 1));
  }
  if (!t.points.length) t.points.push(newPoint('area', t.name, t));
  trips.push(t); save(); closeSheet(); openTrip(t.id);
  if (miss.length) setTimeout(() => { if (T() === t) openSheet('One more step', `<p>The trip is ready, but we could not find ${esc(miss.join(' or '))}. Add it as a point with its street address or a Google Maps link.</p>`, '<button class="btn" data-act="close">Later</button><button class="btn go" data-act="addpoint">Add a point</button>'); }, 400);
  else toast('Trip created. The rate and fares are guesses: check them under Budget.');
}
function formBooking(b, isNew) {
  const t = T();
  openForm(isNew ? 'Add booking' : 'Edit booking', [
    { k: 'type', n: 'Type', v: b.type, opts: { Flight: 'Flight', Train: 'Train', Hotel: 'Hotel', Ticket: 'Ticket', Other: 'Other' } }, { k: 'title', n: 'What', v: b.title, req: 1 },
    [{ k: 'date', n: 'Date', t: 'date', v: b.date || t.start, req: 1 }, { k: 'time', n: 'Time', t: 'time', v: b.time }], { k: 'ref', n: 'Booking reference', v: b.ref }, { k: 'note', n: 'Note', v: b.note }
  ], v => { if (isNew) t.bookings.push({ id: uid(), ...v }); else Object.assign(b, v); }, isNew ? null : { act: 'delbook', id: b.id, n: 'Delete' });
}

/* ---------- screens ---------- */
const art = {
  big: '<svg class="art" viewBox="0 0 400 128" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><path fill="#ffcf1f" d="M0 0h400v128H0z"/><circle cx="318" cy="46" r="26" fill="#fff"/><path fill="#0b5bd3" d="M0 100c60-10 120 8 200 0s140-8 200 0v28H0z"/><path fill="#c22a12" d="M22 62l22-14 22 14zM66 52l26-16 26 16zM118 64l20-12 20 12zM158 46l24-15 24 15zM206 60l22-13 22 13z"/><path fill="#fff" d="M26 62h36v42H26zM70 52h44v52H70zM122 64h32v40h-32zM162 46h40v58h-40zM210 60h36v44h-36z"/><path fill="#141414" d="M34 70h7v10h-7zM48 70h7v10h-7zM78 62h8v12h-8zM97 62h8v12h-8zM78 82h8v12h-8zM97 82h8v12h-8zM134 74h8v12h-8zM170 56h8v12h-8zM186 56h8v12h-8zM170 78h8v12h-8zM186 78h8v12h-8zM218 70h7v10h-7zM232 70h7v10h-7z"/><path fill="#141414" d="M290 104l8 12h58l10-12zM326 100V62l26 38z"/></svg>',
  small: '<svg class="art" viewBox="0 0 400 128" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><path fill="#bfe0f5" d="M0 0h400v128H0z"/><path fill="#5da657" d="M0 70c70-34 150-26 220-4s120 10 180-8v70H0z"/><path fill="#2f7d46" d="M0 96c90-22 190-8 400-14v46H0z"/><path fill="none" stroke="#141414" stroke-width="20" d="M150 140c20-40 110-26 126-52s20-16 60-24"/><path fill="none" stroke="#ffcf1f" stroke-width="2.5" stroke-dasharray="9 8" d="M150 140c20-40 110-26 126-52s20-16 60-24"/><path fill="#fff" d="M60 62h44v26H60z"/><path fill="#c22a12" d="M54 62l28-20 28 20z"/></svg>'
};
function screenHome() {
  const card = t => {
    const s = sums(t).all, d = curDay(t), until = daysBetween(today(), t.start);
    const tag = d ? `Day ${d} of ${t.days}` : until > 0 ? (until === 1 ? 'Tomorrow' : `In ${until} days`) : 'Finished';
    return `<button class="trip" data-act="open" data-id="${esc(t.id)}">${art[t.kind]}<span class="in"><span class="now">${tag}</span><strong>${esc(t.name)}</strong><span>${fmtDate(t.start)}${t.days > 1 ? ' to ' + fmtDate(dayDate(t, t.days)) : ''}</span><br><span>${money(Math.round(s.spent))} spent of ${money(s.budget)}</span></span></button>`;
  };
  const order = [...trips].sort((a, b) => !!curDay(b) - !!curDay(a) || a.start.localeCompare(b.start));
  return `<div class="sec">${order.map(card).join('') || '<p>No trips yet.</p>'}<button class="btn go" style="width:100%;margin-top:16px" data-act="newtrip">${ic('plus')}New trip</button></div>
    <p class="note">Prototype. Prices and bookings in the sample trips are made up. What you change is kept in this browser only.</p><div class="sec" style="padding-top:4px"><button class="link" data-act="reset">Put the sample trips back</button></div>`;
}
const pct = (a, b) => b > 0 ? Math.min(100, a / b * 100) : a > 0 ? 100 : 0;
const bar = o => `<span class="bar${o.spent + o.planned > o.budget + .5 ? ' over' : ''}"><i style="width:${pct(o.spent, o.budget)}%"></i><i class="p" style="width:${Math.min(100 - pct(o.spent, o.budget), pct(o.planned, o.budget))}%"></i></span>`;
const stopRow = p => `<div class="row stop${p.done ? ' done' : ''}"><button class="row stop" data-act="place" data-id="${esc(p.id)}">${pinHtml(p)}<span class="t"><b>${esc(p.name)}</b><span class="mute">${esc([p.time, p.cost ? money(p.cost, T().cur) : '', p.note].filter(Boolean).join(', '))}</span></span></button><button class="check" data-act="done" data-id="${esc(p.id)}" aria-pressed="${p.done}" aria-label="${esc(p.name)} visited"><i>${p.done ? ic('check') : ''}</i></button></div>`;
const bookRow = b => `<button class="row" data-act="booking" data-id="${esc(b.id)}">${ic({ Flight: 'flights', Train: 'transport', Hotel: 'stay' }[b.type] || 'ticket')}<span class="t"><b>${esc(b.title)}</b><span class="mute">${esc([fmtDate(b.date), b.time, b.note].filter(Boolean).join(', '))}</span></span><span class="amt">${esc(b.ref)}</span></button>`;

const quickGrid = () => `<div class="quick">${Object.keys(NEAR).map(k => `<button data-act="quick" data-v="${k}">${ic(k)}${NEAR[k].n}</button>`).join('')}</div>`;
function screenToday() {
  const t = T(), d = curDay(t);
  if (!d) {
    const open = t.todo.filter(x => !x.done);
    return `${aroundBlock(t)}
      <div class="sec"><h2>${open.length ? 'Still to do' : 'Everything on the list is done'}</h2>${todoRows(t)}</div>${t.bookings.length ? `<div class="sec"><h2>Bookings</h2>${t.bookings.map(bookRow).join('')}</div>` : ''}`;
  }
  const list = stops(t, d), next = list.find(p => !p.done), rest = list.filter(p => !p.done && p !== next);
  const spent = t.spend.filter(s => s.date === today()).reduce((a, s) => a + home(t, s), 0), books = t.bookings.filter(b => b.date === today());
  const m = next && metres(orig(), next), a = allowance(t);
  return `<div class="next">${next ? `<div class="sign"><span class="arrow">${ic('arrow', bearing(orig(), next))}</span><h2>${esc(next.name)}</h2><p>${esc(next.time ? next.time + ', ' : '')}${dist(m)} ${compass(bearing(orig(), next))}${orig() === me ? '' : ' of ' + esc(orig().name)}${m < 8000 ? `, about ${mins(m * 1.3 / 1000 / 4.6 * 60)} on foot` : ''}</p></div>
      <div class="btns"><button class="btn go" data-act="guide" data-id="${esc(next.id)}">${ic('walk')}Guide me</button><a class="btn" target="_blank" rel="noopener" href="${esc(gNav(next))}">Google Maps</a><button class="btn" data-act="done" data-id="${esc(next.id)}">${ic('check')}Visited</button></div>`
    : `<div class="sign"><span class="arrow">${ic('check')}</span><h2>${list.length ? 'All done for today' : 'Nothing planned today'}</h2><p>See what is around you</p></div>`}</div>
    ${aroundBlock(t)}
    <div class="sec"><div class="head"><h2>Money today</h2><button class="link" data-act="spend">${ic('plus')}Log spending</button></div><p>${money(spent)} spent today. ${a.left >= 0 ? `${money(a.day)} a day left` : `${money(-a.left)} over`} for food, attractions and getting around.</p></div>
    ${books.length ? `<div class="sec"><h2>Booked for today</h2>${books.map(bookRow).join('')}</div>` : ''}
    <div class="sec"><div class="head"><h2>Later today</h2><button class="link" data-act="daymap" data-day="${d}">${ic('map')}On the map</button></div>${rest.map(stopRow).join('') || '<p class="mute">Nothing else planned.</p>'}</div>`;
}
/* The "not lost" part: which area this is, which of our places are close, and the way back. */
function aroundBlock(t) {
  const o = orig(), areas = areasOf(t).filter(a => a.name), a = areas[0], close = listed(t).filter(isClose).sort((x, y) => metres(o, x) - metres(o, y));
  const kinds = [...new Set(close.map(p => p.cat === 'coffee' ? 'eat' : p.cat))], top = [];
  /* One of each kind first, so a toilet is never pushed out by six restaurants. */
  kinds.forEach(k => top.push(close.find(p => (p.cat === 'coffee' ? 'eat' : p.cat) === k)));
  close.forEach(p => { if (top.length < 5 && !top.includes(p)) top.push(p); });
  top.sort((x, y) => metres(o, x) - metres(o, y));
  const pt = o !== me && o.pt ? o : null;
  return `<div class="sec tight">${isFar() ? `<p class="mute">You are ${dist(metres(me, mainPoint(t)))} from this trip.</p>` : ''}${pointBar(t)}
    <div class="head"><h2>${pt ? `Around ${esc(pt.name)}` : a && a.d < 400 ? `You are in ${esc(a.name)}` : `Around ${esc(whereName())}`}</h2>${pt ? `<button class="link" data-act="place" data-id="${esc(pt.id)}">Details</button>` : ''}</div>
    ${quickGrid()}<button class="btn sign add" data-act="addaround">${ic('plus')}Add places around here</button></div>
    <div class="sec tight"><div class="head"><h2>Our places here</h2><button class="link" data-act="lists">${ic('map')}On the map</button></div>
    ${top.map(p => pickRow(t, p)).join('') || `<p class="mute">${a ? `None within 10 minutes' walk. The closest are in ${esc(a.name)}, ${dist(a.d)} ${compass(bearing(o, a))}.` : 'None yet. Add some and they light up here when you are close.'}</p>`}
    ${close.length > top.length ? `<button class="link" data-act="lists">See all ${close.length} within 10 minutes' walk</button>` : ''}</div>`;
}
/* Daily money: what is left of food, attractions and getting around, over the days left. */
function allowance(t) {
  const b = sums(t).by, left = ['food', 'sights', 'around'].reduce((a, k) => a + b[k].budget - b[k].spent, 0), d = curDay(t);
  const n = d ? t.days - d + 1 : daysBetween(today(), t.start) > 0 ? t.days : 0;
  return { left, n, day: n ? Math.floor(left / n) : left };
}
const todoRows = t => t.todo.map(x => `<div class="row${x.done ? ' done' : ''}"><span class="t"><b>${esc(x.text)}</b></span><button class="check" data-act="todo" data-id="${esc(x.id)}" aria-pressed="${x.done}" aria-label="${esc(x.text)} done"><i>${x.done ? ic('check') : ''}</i></button></div>`).join('') + `<button class="link" data-act="addtodo">${ic('plus')}Add to the list</button>`;

function screenPlan() {
  const t = T(), seg = [['days', 'Days'], ['ideas', 'Lists'], ['book', 'Bookings'], ['todo', 'Checklist']];
  let h = `<div class="seg">${seg.map(([k, n]) => `<button data-act="seg" data-v="${k}" aria-pressed="${ui.seg === k}">${n}</button>`).join('')}</div>`;
  if (ui.seg === 'days') {
    const list = stops(t, ui.day), legs = list.slice(1).map((p, i) => legOf(t, list[i], p));
    const sum = k => legs.reduce((a, l) => a + l[k], 0), walk = legs.filter(l => l.mode === 'walk').reduce((a, l) => a + l.km, 0);
    h += `<div class="days">${Array.from({ length: t.days }, (_, i) => `<button data-act="day" data-day="${i + 1}" aria-pressed="${ui.day === i + 1}">Day ${i + 1}<small>${fmtDate(dayDate(t, i + 1), { weekday: 'short', day: 'numeric' })}</small></button>`).join('')}</div>
      <div class="sec" style="padding-top:12px">${list.length > 1 ? `<p class="mute">Getting around: about ${mins(sum('min'))}, ${walk.toFixed(1)} km walking, ${money(sum('cost'), t.cur)} in fares</p>` : ''}
      ${list.map((p, i) => (i ? `<button class="leg" data-act="leg" data-id="${esc(p.id)}">${ic(p.mode === 'transit' ? 'transport' : p.mode)}<span><b>${MODE[p.mode]}</b>, about ${mins(legs[i - 1].min)}${legs[i - 1].cost ? ', ' + money(legs[i - 1].cost, t.cur) : ''}</span><u>Change</u></button>` : '') + stopRow(p)).join('') || '<p>No places on this day yet.</p>'}
      <div class="btns" style="margin-top:14px"><button class="btn sign" data-act="add" data-day="${ui.day}">${ic('plus')}Add a place</button><button class="btn" data-act="daymap" data-day="${ui.day}">${ic('map')}See on the map</button></div></div>`;
  } else if (ui.seg === 'ideas') {
    const groups = areasOf(t, picks(t));
    h += `<div class="sec"><p class="mute">Places to eat, see and stop, by area, nearest first. Yellow means within 10 minutes' walk of ${esc(whereName())}.</p><h3>Around</h3>${pointBar(t)}<h3>Show</h3>${pickBar()}
      ${groups.map(g => `<div class="head area"><h2>${esc(g.name || 'No area yet')}</h2>${g.name ? `<button class="link" data-act="more" data-v="${esc(g.name)}">${ic('plus')}Find more</button>` : ''}</div>${g.list.map(p => pickRow(t, p)).join('')}`).join('') || '<p style="margin-top:14px">Nothing here yet. Start with an area.</p>'}
      <div class="btns" style="margin-top:18px"><button class="btn sign" data-act="newarea">${ic('plus')}New area</button><button class="btn" data-act="add" data-day="0">${ic('plus')}Add one place</button></div></div>`;
  } else if (ui.seg === 'book') {
    h += `<div class="sec">${[...t.bookings].sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time)).map(bookRow).join('') || '<p>No bookings yet.</p>'}<button class="btn sign" style="width:100%;margin-top:14px" data-act="booking">${ic('plus')}Add booking</button></div>`;
  } else h += `<div class="sec">${todoRows(t)}</div>`;
  return h;
}
function screenBudget() {
  const t = T(), s = sums(t), left = s.all.budget - s.all.spent, after = left - s.all.planned, a = allowance(t);
  const list = [...t.spend].sort((x, y) => y.date.localeCompare(x.date));
  return `<div class="sum"><p>${left >= 0 ? 'Left to spend' : 'Over budget'}</p><div class="n">${money(Math.abs(Math.round(left)))}</div><p>of ${money(s.all.budget)}. ${after >= 0 ? `${money(Math.round(after))} spare after everything planned` : `The plan goes ${money(Math.round(-after))} over`}.</p>${bar(s.all)}<div class="key"><span><i></i>Spent</span><span><i class="p"></i>Planned, not paid yet</span></div></div>
    <div class="sec"><button class="btn go" style="width:100%" data-act="spend">${ic('plus')}Log spending</button></div>
    <div class="sec"><div class="head"><h2>By category</h2><button class="link" data-act="budget">${ic('edit')}Edit budget</button></div>
    ${Object.entries(s.by).filter(([, o]) => o.budget || o.spent || o.planned).map(([k, o]) => `<div class="cat"><span class="l"><span>${BUD[k]}</span><span>${money(Math.round(o.spent))} of ${money(o.budget)}</span></span>${bar(o)}${o.planned > .5 ? `<span class="mute">${money(Math.round(o.planned))} more planned${o.spent + o.planned > o.budget + .5 ? `, ${money(Math.round(o.spent + o.planned - o.budget))} over budget` : ''}</span>` : ''}</div>`).join('') || '<p>No budget set yet.</p>'}
    ${a.n && a.left > 0 ? `<p style="margin-top:12px">That leaves <b>${money(a.day)} a day</b> for food, attractions and getting around.</p>` : ''}</div>
    <div class="sec"><h2>Spending</h2>${list.map(x => `<button class="row" data-act="spend" data-id="${esc(x.id)}"><span class="t"><b>${esc(x.text)}</b><span class="mute">${fmtDate(x.date)}, ${BUD[x.cat]}</span></span><span class="amt">${money(home(t, x))}${x.cur !== 'GBP' ? `<br><span class="mute">${money(x.amt, x.cur)}</span>` : ''}</span></button>`).join('') || '<p class="mute">Nothing logged yet.</p>'}</div>`;
}

/* Keep the chosen button of a sideways row in sight. */
/* Before the trip the countdown sits in the header, to leave the page for the places. */
const headLine = t => { const u = daysBetween(today(), t.start), d = curDay(t); return d ? `Day ${d} of ${t.days}, ${fmtDate(today())}` : `${fmtDate(t.start)}, ${u > 1 ? u + ' days to go' : u === 1 ? 'we leave tomorrow' : 'finished'}`; };
const showPressed = row => { const b = row.querySelector('[aria-pressed=true]'); if (b && b.offsetLeft + b.offsetWidth > row.offsetLeft + row.clientWidth) row.scrollLeft = b.offsetLeft - row.offsetLeft - 16; };
const TABS = { today: ['Today', 'today'], plan: ['Plan', 'plan'], map: ['Map', 'map'], budget: ['Budget', 'wallet'] };
function render(fit) {
  const t = T(), tab = t ? ui.tab : 'home';
  document.body.className = [tab === 'home' ? 'home' : 'tab-' + tab, guide ? 'guiding' : '', big ? 'big-list' : ''].join(' ');
  $('#guide').hidden = !guide;
  $('#top').innerHTML = tab === 'home' ? '<div><h1>Our trips</h1></div>'
    : `<button class="icon" style="margin-left:-10px" data-act="home" aria-label="All trips">${ic('back')}</button><div><h1>${esc(t.name)}</h1><p>${headLine(t)}</p></div><button class="icon" data-act="edittrip" aria-label="Edit trip">${ic('edit')}</button>`;
  $('#tabs').innerHTML = Object.entries(TABS).map(([k, [n, i]]) => `<button data-act="tab" data-v="${k}"${tab === k ? ' aria-current="page"' : ''}>${ic(i)}${n}</button>`).join('');
  $('#mapbtns').innerHTML = t ? `<button data-act="where" aria-label="Where am I">${ic('locate')}</button>` : '';
  if (tab !== 'map') $('#view').innerHTML = { home: screenHome, today: screenToday, plan: screenPlan, budget: screenBudget }[tab]();
  document.querySelectorAll('#view .picks').forEach(showPressed);
  if (t) drawMap(fit); else if (map) { pins.clearLayers(); lines.clearLayers(); $('#chips').innerHTML = ''; }
}
let big = false;
/* Tabs live in the address, so the phone's back button works. */
function go(tab) { if (location.hash === '#' + tab) route(); else location.hash = tab; }
function route() {
  const h = location.hash.slice(1); closeSheet();
  if (!TABS[h] || !T()) { if (guide) { guideReq++; stopSim(); guide = null; } ui.trip = null; ui.tab = 'home'; if (watchId != null) { navigator.geolocation.clearWatch(watchId); watchId = null; gps = false; } }
  else ui.tab = h;
  render(true); $('#view').scrollTop = 0;
  if (ui.tab !== 'map') return;
  if (guide) fitGuide(); else if (map) requestAnimationFrame(() => { map.invalidateSize(); drawMap(true); });
}
function openTrip(id) {
  ui.trip = id; const t = T(); ui.day = curDay(t) || 1; ui.layer = 'day'; ui.seg = 'days'; ui.near = []; ui.radius = 700; ui.around = null; ui.point = null; ui.pick = 'all'; me = demoPos(t);
  told = new Set(t.places.filter(p => metres(me, p) < 150).map(p => p.id));
  go('today');
  /* On our own trips, use the phone's location straight away if it was allowed before. */
  if (!/^(lisbon|bath|newyork)$/.test(id)) navigator.permissions?.query({ name: 'geolocation' }).then(p => { if (p.state === 'granted' && ui.trip === id && !gps) useGps(); }).catch(() => {});
}
let toastT; function toast(m) { const e = $('#toast'); e.textContent = m; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), 3500); }
function setLayer(v) { ui.layer = v; nearReq++; if (location.hash !== '#map') go('map'); if (NEAR[v]) findNear(v); else { ui.around = null; drawMap(true); } }

/* ---------- actions ---------- */
let armed = '';
/* Deletes need a second tap. */
function sure(b, key) { if (armed === key) { armed = ''; return true; } armed = key; b.textContent = 'Tap again to confirm'; setTimeout(() => { if (armed === key) armed = ''; }, 4000); return false; }
const del = (list, id) => { const i = list.findIndex(x => x.id === id); if (i >= 0) list.splice(i, 1); save(); closeSheet(); render(); };
const act = {
  close: closeSheet, home: () => { location.hash = ''; }, open: d => openTrip(d.id), newtrip: () => formTrip(), edittrip: () => formTrip(T()), tab: d => go(d.v),
  reset: (d, b) => { if (sure(b, 'reset')) { trips = upgrade(sampleTrips()); try { localStorage.removeItem(KEY); } catch { /* nothing saved */ } render(); } },
  deltrip: (d, b) => { if (sure(b, 'trip')) { trips = trips.filter(t => t.id !== d.id); save(); location.hash = ''; } },
  seg: d => { ui.seg = d.v; render(); }, day: d => { ui.day = +d.day; ui.layer = 'day'; render(true); },
  daymap: d => { ui.day = +d.day; ui.layer = 'day'; go('map'); }, quick: d => { go('map'); ui.around = null; ui.radius = 700; setLayer(d.v); }, lists: () => { go('map'); setLayer('all'); }, aroundme: () => { ui.around = null; ui.point = null; setLayer(ui.layer); },
  addaround: sheetAround, suggest: d => suggest(d.v),
  addpoint: () => sheetAdd(0, true), editpoint: d => formPoint(place(d.id)),
  delpoint: (d, b) => { if (T().points.length < 2) return toast('A trip needs at least one point'); if (sure(b, d.id)) { if (ui.point === d.id) ui.point = null; del(T().points, d.id); } },
  setpoint: d => { ui.point = d.v || null; ui.around = null; if (NEAR[ui.layer]) { ui.layer = 'all'; nearReq++; } render(true); },
  aroundpoint: d => { closeSheet(); ui.point = d.v; ui.around = null; go('map'); setLayer('all'); },
  pickfilter: d => { ui.pick = d.v; render(true); }, newarea: formArea, more: d => { const a = areasOf(T()).find(a => a.name === d.v); exploreArea({ name: a.name, lat: a.lat, lng: a.lng }); },
  keep: (d, b) => { const t = T(), p = place(d.id); t.places.push({ id: uid(), name: p.name, cat: p.cat, lat: p.lat, lng: p.lng, day: 0, time: '', cost: 0, mode: 'walk', note: p.kind, done: false, area: ui.around?.name || guessArea(t, p), price: p.price }); save(); if (b.closest('#sheet')) { b.disabled = true; b.innerHTML = ic('check') + 'Saved'; } render(); toast(`${p.name} saved. Tap it to add the price.`); }, layer: d => setLayer(d.v),
  wider: () => { ui.radius = Math.min(5000, ui.radius * 2); findNear(ui.layer); }, biglist: () => { big = !big; render(); },
  place: d => { const p = place(d.id); if (p && map) map.setView(p, Math.max(map.getZoom(), 15), { animate: false }); sheetPlace(d.id); drawMap(); },
  done: d => { const p = place(d.id); p.done = !p.done; save(); if (d.close) closeSheet(); render(); if (p.done) toast(`${p.name} visited`); },
  add: d => sheetAdd(+d.day), pick: d => useFound(found[d.i]), editplace: d => formPlace(place(d.id)),
  addnear: d => { const p = place(d.id); formPlace({ name: p.name, lat: p.lat, lng: p.lng, cat: p.cat, day: curDay(T()) || ui.day, time: curDay(T()) ? nowTime() : '', note: p.kind || '' }, true); },
  delplace: (d, b) => { if (sure(b, d.id)) del(T().places, d.id); }, delspend: (d, b) => { if (sure(b, d.id)) del(T().spend, d.id); }, delbook: (d, b) => { if (sure(b, d.id)) del(T().bookings, d.id); },
  spend: d => { const s = d.id && T().spend.find(x => x.id === d.id); formSpend(s || { cat: d.cat, text: d.text, amt: d.amt }, !s); },
  budget: formBudget, booking: d => { const b = d.id && T().bookings.find(x => x.id === d.id); formBooking(b || {}, !b); },
  todo: d => { const x = T().todo.find(x => x.id === d.id); x.done = !x.done; save(); render(); },
  addtodo: () => openForm('Add to the list', [{ k: 'text', n: 'What to remember', req: 1 }], v => { T().todo.push({ id: uid(), text: v.text.trim(), done: false }); }),
  leg: d => {
    const t = T(), p = place(d.id), l = stops(t, p.day), a = l[l.indexOf(p) - 1];
    openSheet('How do we get to ' + p.name + '?', Object.keys(MODE).map(m => { const x = legOf(t, a, { ...p, mode: m }); return `<button class="row" data-act="mode" data-id="${esc(p.id)}" data-v="${m}">${ic(m === 'transit' ? 'transport' : m)}<span class="t"><b>${MODE[m]}</b><span class="mute">about ${mins(x.min)}, ${x.km.toFixed(1)} km</span></span><span class="amt">${x.cost ? money(x.cost, t.cur) : 'Free'}</span></button>`; }).join('') +
      `<p class="mute" style="margin-top:12px">Rough guesses from the distance and the fares in your budget. Google Maps has the real lines and times.</p><div class="btns" style="margin-top:10px"><a class="btn" target="_blank" rel="noopener" href="${esc(`${GDIR}&origin=${a.lat},${a.lng}&destination=${p.lat},${p.lng}&travelmode=transit`)}">Check in Google Maps</a></div>`);
  },
  mode: d => { place(d.id).mode = d.v; save(); closeSheet(); render(); },
  guide: d => startGuide(place(d.id)), stopguide: endGuide, simwalk: simWalk,
  where: () => { map?.setView(me, 16, { animate: false }); openSheet('Where are you?', `<p>${gps ? 'Using your real location.' : `Using a demo position in ${esc(T().place)}, so you can try the trip from home.`}</p><div class="btns" style="margin-top:14px"><button class="btn sign" data-act="gps">${ic('locate')}Use my real location</button><button class="btn" data-act="demo">Use the demo position</button></div><p class="mute" style="margin-top:12px">Your position is sent to OpenStreetMap services when you search around you or ask for the way. It is not saved.</p>`); },
  gps: () => { closeSheet(); useGps(); }, demo: () => { closeSheet(); useDemo(); }
};
document.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (b) act[b.dataset.act](b.dataset, b); });
document.addEventListener('submit', e => { e.preventDefault(); if (e.target.id === 'find') doFind(); else onSubmit?.(e.target); });
document.addEventListener('keydown', e => {
  if ($('#sheet').hidden) return;
  if (e.key === 'Escape') return closeSheet();
  if (e.key !== 'Tab') return;
  const f = [...$('#sheet').querySelectorAll('button,a,input,select')], a = document.activeElement;
  if (e.shiftKey && (a === f[0] || a.id === 'sheet-title')) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && a === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
});
addEventListener('hashchange', route);
startMap();
if (TABS[location.hash.slice(1)]) { const t = trips.find(curDay) || trips[0]; if (t) { ui.trip = t.id; ui.day = curDay(t) || 1; me = demoPos(t); } }
route();
if (!map) toast('The map could not load. Check the internet connection.');
}
