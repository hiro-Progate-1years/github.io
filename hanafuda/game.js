'use strict';

/* =========================================================
 *  花札 こいこい  —  あなた vs CPU
 * ========================================================= */

const SPEED = /[?&]fast\b/.test(location.search) ? 0.02 : 1;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms * SPEED));

const MONTH_NAMES = ['松', '梅', '桜', '藤', '菖蒲', '牡丹', '萩', '芒', '菊', '紅葉', '柳', '桐'];
const TYPE_ORDER = ['hikari', 'tane', 'tan', 'kasu'];
const TYPE_LABEL = { hikari: '光', tane: 'タネ', tan: '短冊', kasu: 'カス' };

/* ---------- card definitions ---------- */
const CARDS = [];
function def(month, type, name, o = {}) {
  CARDS.push(Object.assign({ id: CARDS.length, month, type, name }, o));
}
const kasu = (m, n = 2, o = {}) => { for (let i = 0; i < n; i++) def(m, 'kasu', MONTH_NAMES[m - 1] + 'のカス', o); };

def(1, 'hikari', '松に鶴', { key: 'crane', emoji: '🦢' });
def(1, 'tan', '松に赤短', { tan: 'aka', text: 'あかよろし' });
kasu(1);
def(2, 'tane', '梅に鶯', { key: 'uguisu', emoji: '🐦' });
def(2, 'tan', '梅に赤短', { tan: 'aka', text: 'あかよろし' });
kasu(2);
def(3, 'hikari', '桜に幕', { key: 'sakura' });
def(3, 'tan', '桜に赤短', { tan: 'aka', text: 'みよしの' });
kasu(3);
def(4, 'tane', '藤に不如帰', { key: 'hototogisu', emoji: '🐦' });
def(4, 'tan', '藤に短冊', { tan: 'plain' });
kasu(4);
def(5, 'tane', '菖蒲に八橋', { key: 'yatsuhashi', emoji: '🌉' });
def(5, 'tan', '菖蒲に短冊', { tan: 'plain' });
kasu(5);
def(6, 'tane', '牡丹に蝶', { key: 'cho', emoji: '🦋' });
def(6, 'tan', '牡丹に青短', { tan: 'ao' });
kasu(6);
def(7, 'tane', '萩に猪', { key: 'ino', emoji: '🐗' });
def(7, 'tan', '萩に短冊', { tan: 'plain' });
kasu(7);
def(8, 'hikari', '芒に月', { key: 'moon' });
def(8, 'tane', '芒に雁', { key: 'kari', emoji: '🦆' });
kasu(8);
def(9, 'tane', '菊に盃', { key: 'sake', sake: true, emoji: '🍶' });
def(9, 'tan', '菊に青短', { tan: 'ao' });
kasu(9);
def(10, 'tane', '紅葉に鹿', { key: 'shika', emoji: '🦌' });
def(10, 'tan', '紅葉に青短', { tan: 'ao' });
kasu(10);
def(11, 'hikari', '柳に小野道風', { key: 'rain', rain: true, emoji: '☂️' });
def(11, 'tane', '柳に燕', { key: 'tsubame', emoji: '🐦' });
def(11, 'tan', '柳に短冊', { tan: 'plain' });
def(11, 'kasu', '柳に雷', { key: 'kaminari', emoji: '⚡' });
def(12, 'hikari', '桐に鳳凰', { key: 'phoenix', emoji: '🦚' });
kasu(12, 3);

/* ---------- SVG card art ---------- */
function star(cx, cy, r, fill) {
  let pts = [];
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 ? r * 0.45 : r;
    pts.push((cx + Math.cos(a) * rr).toFixed(1) + ',' + (cy + Math.sin(a) * rr).toFixed(1));
  }
  return `<polygon points="${pts.join(' ')}" fill="${fill}"/>`;
}
function blossom(cx, cy, r, petal, center) {
  let s = '';
  for (let i = 0; i < 5; i++) {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / 5;
    s += `<circle cx="${(cx + Math.cos(a) * r * 0.6).toFixed(1)}" cy="${(cy + Math.sin(a) * r * 0.6).toFixed(1)}" r="${(r * 0.5).toFixed(1)}" fill="${petal}"/>`;
  }
  return s + `<circle cx="${cx}" cy="${cy}" r="${(r * 0.28).toFixed(1)}" fill="${center}"/>`;
}

function plantArt(c) {
  const m = c.month;
  switch (m) {
    case 1: // 松
      return `
        ${c.key === 'crane' ? '<rect width="60" height="96" fill="#d9472b" opacity=".18"/><circle cx="42" cy="22" r="13" fill="#d9302a"/>' : ''}
        <path d="M30 96 C26 82 36 72 29 58" stroke="#5b3a1e" stroke-width="5" fill="none"/>
        <ellipse cx="17" cy="64" rx="14" ry="6.5" fill="#245a28"/>
        <ellipse cx="43" cy="74" rx="15" ry="6.5" fill="#2f6b2f"/>
        <ellipse cx="28" cy="86" rx="19" ry="7" fill="#3c7f34"/>`;
    case 2: // 梅
      return `
        <path d="M2 92 C18 80 22 66 40 58 S54 40 58 30" stroke="#3a2416" stroke-width="4" fill="none"/>
        <path d="M24 70 C14 64 10 54 12 46" stroke="#3a2416" stroke-width="2.5" fill="none"/>
        ${blossom(12, 46, 7, '#d8262f', '#ffd36b')}${blossom(40, 58, 7, '#d8262f', '#ffd36b')}
        ${blossom(56, 32, 6, '#d8262f', '#ffd36b')}${blossom(18, 82, 6, '#d8262f', '#ffd36b')}
        ${blossom(48, 80, 5, '#d8262f', '#ffd36b')}`;
    case 3: // 桜
      return `
        ${blossom(10, 10, 9, '#f6b4c6', '#d8506e')}${blossom(30, 8, 9, '#f8c4d2', '#d8506e')}${blossom(50, 12, 9, '#f6b4c6', '#d8506e')}
        ${blossom(20, 26, 8, '#f8c4d2', '#d8506e')}${blossom(42, 28, 8, '#f6b4c6', '#d8506e')}
        ${c.key === 'sakura' ? '' : blossom(14, 80, 9, '#f6b4c6', '#d8506e') + blossom(40, 84, 9, '#f8c4d2', '#d8506e') + blossom(30, 66, 7, '#f6b4c6', '#d8506e')}`;
    case 4: { // 藤
      let s = '<rect width="60" height="6" fill="#3a6b2f"/>';
      [10, 30, 50].forEach((x, k) => {
        for (let i = 0; i < 7; i++) {
          s += `<circle cx="${x + (i % 2 ? 2 : -2)}" cy="${10 + i * 6 + k * 3}" r="${4.5 - i * 0.45}" fill="${i % 2 ? '#7d4bb0' : '#9a6bd0'}"/>`;
        }
      });
      return s + '<path d="M0 96 Q30 76 60 92" stroke="#5a3a1a" stroke-width="3" fill="none"/>';
    }
    case 5: // 菖蒲
      return `
        <path d="M14 96 L18 46 M24 96 L22 56 M36 96 L40 50 M46 96 L44 60" stroke="#2f7a33" stroke-width="3"/>
        <ellipse cx="18" cy="44" rx="6" ry="9" fill="#5a3aa8"/><ellipse cx="40" cy="48" rx="6" ry="9" fill="#6a48c0"/>
        <ellipse cx="18" cy="44" rx="2" ry="5" fill="#f2d24a"/><ellipse cx="40" cy="48" rx="2" ry="5" fill="#f2d24a"/>`;
    case 6: // 牡丹
      return `
        <ellipse cx="14" cy="82" rx="12" ry="7" fill="#2f6b2f"/><ellipse cx="46" cy="84" rx="12" ry="7" fill="#2f6b2f"/>
        <circle cx="30" cy="70" r="15" fill="#c81e4a"/><circle cx="30" cy="70" r="10" fill="#e0457a"/><circle cx="30" cy="70" r="4.5" fill="#ffd36b"/>
        ${c.type === 'kasu' ? '<circle cx="16" cy="30" r="9" fill="#c81e4a"/><circle cx="16" cy="30" r="5" fill="#e0457a"/>' : ''}`;
    case 7: { // 萩
      let s = `<path d="M4 96 Q10 40 50 20 M20 96 Q30 60 58 52 M2 60 Q20 50 30 30" stroke="#3d7a33" stroke-width="2" fill="none"/>`;
      [[22, 44], [34, 30], [46, 23], [14, 66], [40, 60], [52, 53], [24, 36], [10, 54], [30, 70]].forEach(([x, y]) => {
        s += `<circle cx="${x}" cy="${y}" r="3" fill="#c8303c"/>`;
      });
      return s;
    }
    case 8: // 芒
      return `
        ${c.key === 'moon' ? '<rect width="60" height="96" fill="#cf3a2a"/><circle cx="30" cy="34" r="16" fill="#fff6d6"/>' : ''}
        ${c.key === 'kari' ? '<rect width="60" height="60" fill="#f3d9a8"/>' : ''}
        <path d="M0 60 Q30 40 60 58 L60 96 L0 96 Z" fill="#1b1b1b"/>
        <path d="M8 96 L14 62 M18 96 L22 56 M30 96 L30 52 M40 96 L38 56 M50 96 L46 62" stroke="#f5efe0" stroke-width="1.2"/>`;
    case 9: { // 菊
      const flower = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#f2b62a" stroke="#d47a14" stroke-width="2.5" stroke-dasharray="3 2"/><circle cx="${x}" cy="${y}" r="${r * 0.35}" fill="#c25a10"/>`;
      return `
        <path d="M30 96 L30 64 M30 80 L14 72 M30 76 L48 70" stroke="#2f6b2f" stroke-width="2.5"/>
        <ellipse cx="14" cy="88" rx="10" ry="5" fill="#2f6b2f"/><ellipse cx="46" cy="88" rx="10" ry="5" fill="#2f6b2f"/>
        ${flower(30, 64, 10)}${c.type === 'kasu' || c.type === 'tan' ? flower(12, 20, 8) + flower(48, 18, 7) : ''}`;
    }
    case 10: // 紅葉
      return `
        <path d="M0 30 Q30 40 60 20 M0 80 Q30 70 60 90" stroke="#5a3a1a" stroke-width="2" fill="none"/>
        ${star(10, 22, 8, '#d22b1e')}${star(32, 32, 8, '#e04a1a')}${star(52, 18, 7, '#c51e1e')}
        ${star(12, 78, 8, '#e04a1a')}${star(34, 74, 8, '#d22b1e')}${star(52, 88, 7, '#f0a020')}`;
    case 11: { // 柳
      let s = c.key === 'rain' || c.key === 'kaminari' ? '<rect width="60" height="96" fill="#2c2c3a"/>' : '';
      [8, 20, 34, 48].forEach((x, i) => {
        s += `<path d="M${x} 0 Q${x + 8} 30 ${x - 2} ${70 - i * 6}" stroke="#4f9a3a" stroke-width="2.4" fill="none"/>`;
      });
      if (c.key === 'rain') s += '<path d="M0 86 Q30 76 60 88 L60 96 L0 96Z" fill="#3a5ea8"/>';
      if (c.key === 'kaminari') s += '<circle cx="30" cy="70" r="14" fill="#c8303c"/><circle cx="30" cy="70" r="8" fill="#1b1b1b"/>';
      return s;
    }
    case 12: // 桐
      return `
        ${c.type === 'kasu' && c.id === 47 ? '<rect width="60" height="96" fill="#f2d24a" opacity=".45"/>' : ''}
        <path d="M30 6 L30 30" stroke="#5a3a1a" stroke-width="2"/>
        ${[0, 1, 2, 3].map((i) => `<circle cx="${24 + (i % 2) * 12}" cy="${10 + i * 5}" r="4.5" fill="#8a5ac0"/>`).join('')}
        <path d="M30 96 C4 92 0 66 18 56 C24 64 28 76 30 96 Z" fill="#2f7a33"/>
        <path d="M30 96 C56 92 60 66 42 56 C36 64 32 76 30 96 Z" fill="#3c8a3a"/>
        <path d="M30 96 C22 74 26 58 30 50 C34 58 38 74 30 96 Z" fill="#256a2a"/>`;
  }
  return '';
}

function overlayArt(c) {
  let s = '';
  if (c.type === 'tan') {
    const col = c.tan === 'ao' ? '#2a4fa0' : '#c8232c';
    s += `<rect x="22" y="12" width="16" height="58" rx="1.5" fill="${col}" stroke="#fff" stroke-width=".8"/>`;
    if (c.text) {
      const chars = [...c.text];
      const step = 52 / chars.length;
      chars.forEach((ch, i) => {
        s += `<text x="30" y="${20 + i * step}" font-size="${Math.min(9, step)}" fill="#111" text-anchor="middle" font-weight="bold">${ch}</text>`;
      });
    }
  }
  if (c.key === 'sakura') {
    // 幕 (curtain)
    s += `<path d="M2 42 Q30 54 58 42 L58 92 L2 92 Z" fill="#fff"/>
      <path d="M2 42 Q30 54 58 42 L58 52 Q30 64 2 52 Z" fill="#b8202a"/>
      <path d="M2 70 L58 70 L58 78 L2 78Z" fill="#b8202a"/>
      ${blossom(18, 62, 5, '#d0a0e0', '#7a3a9a')}${blossom(42, 62, 5, '#d0a0e0', '#7a3a9a')}`;
  }
  if (c.emoji) {
    const y = c.type === 'kasu' ? 42 : c.key === 'rain' ? 58 : 50;
    s += `<text x="30" y="${y}" font-size="${c.type === 'hikari' ? 26 : 22}" text-anchor="middle" dominant-baseline="middle">${c.emoji}</text>`;
  }
  if (c.type === 'hikari') {
    s += `<circle cx="9" cy="9" r="7" fill="#c8232c" stroke="#fff" stroke-width="1"/><text x="9" y="12.5" font-size="9" fill="#fff" text-anchor="middle" font-weight="bold">光</text>`;
  }
  // month badge
  const mn = MONTH_NAMES[c.month - 1];
  const w = 6 + mn.length * 8;
  s += `<rect x="${58 - w}" y="84" width="${w}" height="11" rx="2" fill="#fffaf0" opacity=".88"/>
    <text x="${58 - w / 2}" y="92.5" font-size="8" text-anchor="middle" fill="#3b2412" font-weight="bold">${mn}</text>`;
  return s;
}

const svgCache = {};
function cardSVG(c) {
  if (!svgCache[c.id]) {
    svgCache[c.id] = `<svg viewBox="0 0 60 96" xmlns="http://www.w3.org/2000/svg" font-family="serif">
      <rect width="60" height="96" fill="#fbf5e6"/>${plantArt(c)}${overlayArt(c)}</svg>`;
  }
  return svgCache[c.id];
}
function cardHTML(c, cls = '') {
  return `<div class="card ${cls}" data-id="${c.id}" title="${c.name}（${TYPE_LABEL[c.type]}）">${cardSVG(c)}</div>`;
}
const backHTML = () => '<div class="card back"></div>';

/* ---------- yaku ---------- */
function calcYaku(cards) {
  const y = [];
  const has = (k) => cards.some((c) => c.key === k);
  const H = cards.filter((c) => c.type === 'hikari');
  const rain = H.some((c) => c.rain);
  if (H.length === 5) y.push(['五光', 10]);
  else if (H.length === 4) y.push(rain ? ['雨四光', 7] : ['四光', 8]);
  else if (H.length === 3 && !rain) y.push(['三光', 5]);

  const sake = has('sake');
  if (sake && has('sakura')) y.push(['花見で一杯', 5]);
  if (sake && has('moon')) y.push(['月見で一杯', 5]);

  const T = cards.filter((c) => c.type === 'tane').length;
  if (has('ino') && has('shika') && has('cho')) y.push(['猪鹿蝶', 5 + (T - 3)]);
  else if (T >= 5) y.push(['タネ', T - 4]);

  const tans = cards.filter((c) => c.type === 'tan');
  const N = tans.length;
  const aka = tans.filter((c) => c.tan === 'aka').length === 3;
  const ao = tans.filter((c) => c.tan === 'ao').length === 3;
  if (aka && ao) y.push(['赤短・青短の重複', 10 + (N - 6)]);
  else if (aka) y.push(['赤短', 5 + (N - 3)]);
  else if (ao) y.push(['青短', 5 + (N - 3)]);
  else if (N >= 5) y.push(['タン', N - 4]);

  const K = cards.filter((c) => c.type === 'kasu').length + (sake ? 1 : 0);
  if (K >= 10) y.push(['カス', K - 9]);
  return y;
}
const yakuTotal = (y) => y.reduce((s, [, p]) => s + p, 0);
const scoreOf = (cards) => yakuTotal(calcYaku(cards));

/* ---------- state ---------- */
const S = {
  rounds: 12,
  round: 0,
  oya: 'p',
  totals: { p: 0, c: 0 },
  deck: [],
  field: [],
  hand: { p: [], c: [] },
  cap: { p: [], c: [] },
  koi: { p: 0, c: 0 },
  last: { p: 0, c: 0 },
  phase: 'idle',
  selected: null,
  drawn: null,
  recent: new Set(),
  taking: new Set(),
  fieldPick: null,   // resolver while waiting for player to pick a field card for the drawn card
};
const other = (w) => (w === 'p' ? 'c' : 'p');
const NAME = { p: 'あなた', c: 'CPU' };

function shuffle(a) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
const matchesOf = (card) => S.field.filter((f) => f.month === card.month);
const hasFour = (cards) => {
  const cnt = {};
  return cards.some((c) => (cnt[c.month] = (cnt[c.month] || 0) + 1) === 4);
};

/* ---------- rendering ---------- */
const $ = (id) => document.getElementById(id);

function renderCaptured(el, cards) {
  let html = '';
  for (const t of TYPE_ORDER) {
    const g = cards.filter((c) => c.type === t).sort((a, b) => a.month - b.month);
    if (!g.length) continue;
    html += `<div class="cap-group">${g.map((c) => cardHTML(c, S.recent.has(c.id) ? 'recent' : '')).join('')}<span class="count">${TYPE_LABEL[t]}${g.length}</span></div>`;
  }
  el.innerHTML = html;
}
function yakuLine(w) {
  const y = calcYaku(S.cap[w]);
  return y.length ? y.map(([n, p]) => `${n} ${p}文`).join(' ・ ') + `（計 ${yakuTotal(y)}文）` : '';
}

function render() {
  $('round-info').textContent = S.round ? `${S.round}月目 / ${S.rounds}` : '';
  $('p-total').textContent = S.totals.p;
  $('cpu-total').textContent = S.totals.c;
  $('p-oya').classList.toggle('on', S.oya === 'p');
  $('cpu-oya').classList.toggle('on', S.oya === 'c');
  $('p-koi').textContent = S.koi.p ? `こいこい×${S.koi.p}` : '';
  $('cpu-koi').textContent = S.koi.c ? `こいこい×${S.koi.c}` : '';

  $('cpu-hand').innerHTML = S.hand.c.map(backHTML).join('');

  const sel = S.selected != null ? CARDS[S.selected] : null;
  const pickable = S.phase === 'select' || S.phase === 'drawPick';
  const target = S.phase === 'drawPick' ? S.drawn : sel;
  $('field').innerHTML = S.field.map((c) => {
    let cls = [];
    if (pickable && target && c.month === target.month) cls.push('match');
    if (S.recent.has(c.id)) cls.push('recent');
    if (S.taking.has(c.id)) cls.push('taking');
    return cardHTML(c, cls.join(' '));
  }).join('');

  const handEl = $('p-hand');
  handEl.classList.toggle('active', S.phase === 'select');
  handEl.innerHTML = S.hand.p.map((c) => {
    let cls = [];
    if (S.selected === c.id) cls.push('selected');
    if (S.phase === 'select' && matchesOf(c).length) cls.push('canmatch');
    return cardHTML(c, cls.join(' '));
  }).join('');

  $('deck-count').textContent = S.deck.length || '';
  $('deck').style.visibility = S.deck.length ? 'visible' : 'hidden';
  $('drawn').innerHTML = S.drawn ? cardHTML(S.drawn, 'recent') : '';

  renderCaptured($('p-cap'), S.cap.p);
  renderCaptured($('cpu-cap'), S.cap.c);
  $('p-yaku').textContent = yakuLine('p');
  $('cpu-yaku').textContent = yakuLine('c');
}
const msg = (t) => { $('message').innerHTML = t; };

function cutin(text) {
  const d = document.createElement('div');
  d.className = 'cutin';
  d.textContent = text;
  document.body.appendChild(d);
  setTimeout(() => d.remove(), 1300);
}

/* ---------- modal ---------- */
function modal(html, buttons) {
  return new Promise((resolve) => {
    const m = $('modal');
    m.innerHTML = html + `<div class="btns">${buttons.map((b, i) => `<button class="btn ${b.alt ? 'alt' : ''}" data-i="${i}">${b.label}</button>`).join('')}</div>`;
    $('overlay').classList.remove('hidden');
    m.querySelectorAll('.btn').forEach((btn) => {
      btn.onclick = () => {
        $('overlay').classList.add('hidden');
        resolve(buttons[+btn.dataset.i].value);
      };
    });
  });
}
const yakuListHTML = (y) => `<ul class="yaku-list">${y.map(([n, p]) => `<li><span>${n}</span><span>${p}文</span></li>`).join('')}</ul>`;

/* ---------- core moves ---------- */
// Put `card` onto the field and capture with `target` (or all 3 when 3 matches).
async function resolveCard(w, card, target) {
  const ms = matchesOf(card);
  S.recent = new Set([card.id]);
  S.field.push(card);
  if (!ms.length) {
    render();
    await sleep(450);
    S.recent.clear();
    return;
  }
  const take = ms.length === 3 ? ms : [target || ms[0]];
  S.taking = new Set([card.id, ...take.map((c) => c.id)]);
  render();
  await sleep(650);
  S.field = S.field.filter((c) => !S.taking.has(c.id));
  S.cap[w].push(card, ...take);
  S.recent = new Set(S.taking);
  S.taking.clear();
  render();
  await sleep(350);
  S.recent.clear();
}

async function drawPhase(w) {
  const card = S.deck.pop();
  S.drawn = card;
  render();
  await sleep(600);
  const ms = matchesOf(card);
  let target = null;
  if (ms.length === 2) {
    if (w === 'p') {
      S.phase = 'drawPick';
      msg(`山札から <b>${card.name}</b>。取る札を場から選んでください`);
      render();
      target = await new Promise((r) => (S.fieldPick = r));
      S.fieldPick = null;
      S.phase = 'busy';
      msg('');
    } else {
      target = ms.reduce((a, b) => (evalTake('c', [card, b]) > evalTake('c', [card, a]) ? b : a));
    }
  }
  S.drawn = null;
  await resolveCard(w, card, target);
}

// After a full turn: check for new yaku → koi-koi decision
async function afterTurn(w) {
  const y = calcYaku(S.cap[w]);
  const score = yakuTotal(y);
  if (score > S.last[w]) {
    S.last[w] = score;
    render();
    const canKoi = S.hand[w].length > 0;
    let koi;
    if (w === 'p') {
      if (!canKoi) koi = false;
      else {
        koi = await modal(
          `<h2>役ができました！</h2>${yakuListHTML(y)}<p>現在 <span class="big">${score}</span> 文</p>
           <p style="font-size:13px">「こいこい」で続行すると役を伸ばせますが、相手に上がられると相手の得点が2倍になります。</p>`,
          [{ label: 'こいこい', value: true }, { label: '勝負！', value: false, alt: true }]
        );
      }
    } else {
      koi = canKoi && cpuWantsKoi(score);
      msg(`CPU：${y.map(([n]) => n).join('・')}`);
      await sleep(900);
    }
    if (koi) {
      S.koi[w]++;
      cutin('こいこい！');
      msg(`${NAME[w]}が「こいこい」！`);
      render();
      await sleep(1300);
    } else {
      return endRound(w);
    }
  }
  if (!S.hand.p.length && !S.hand.c.length) return endRound(null);
  nextTurn(other(w));
}

function nextTurn(w) {
  if (w === 'p') {
    S.phase = 'select';
    S.selected = null;
    msg('手札を選んでください（<span style="color:var(--gold)">●</span> は場に同じ月の札あり）');
    render();
  } else {
    cpuTurn();
  }
}

/* ---------- player input ---------- */
async function playerPlay(card, target) {
  S.phase = 'busy';
  S.selected = null;
  msg('');
  S.hand.p = S.hand.p.filter((c) => c !== card);
  await resolveCard('p', card, target);
  await drawPhase('p');
  await afterTurn('p');
}

function onHandClick(id) {
  if (S.phase !== 'select') return;
  const card = CARDS[id];
  const ms = matchesOf(card);
  if (S.selected === id) {
    if (ms.length === 2) { msg('取る札を場から選んでください'); return; }
    playerPlay(card, ms[0] || null);
    return;
  }
  S.selected = id;
  if (!ms.length) msg(`<b>${card.name}</b>：合う札がありません。もう一度タップで場に出します`);
  else if (ms.length === 1) msg(`<b>${card.name}</b>：もう一度タップ、または光っている札をタップで取ります`);
  else if (ms.length === 2) msg(`<b>${card.name}</b>：取りたい札を場から選んでください`);
  else msg(`<b>${card.name}</b>：同じ月が3枚！もう一度タップで全部取ります`);
  render();
}

function onFieldClick(id) {
  const fc = CARDS[id];
  if (S.phase === 'drawPick' && S.fieldPick && fc.month === S.drawn.month) {
    S.fieldPick(fc);
    return;
  }
  if (S.phase === 'select' && S.selected != null) {
    const card = CARDS[S.selected];
    if (fc.month === card.month) playerPlay(card, fc);
  }
}

$('p-hand').addEventListener('click', (e) => {
  const el = e.target.closest('.card');
  if (el) onHandClick(+el.dataset.id);
});
$('field').addEventListener('click', (e) => {
  const el = e.target.closest('.card');
  if (el) onFieldClick(+el.dataset.id);
});

/* ---------- CPU ---------- */
function cardValue(c) {
  if (c.type === 'hikari') return c.rain ? 13 : 20;
  if (c.type === 'tane') return ['ino', 'shika', 'cho', 'sake'].includes(c.key) ? 15 : 9;
  if (c.type === 'tan') return c.tan === 'plain' ? 5 : 9;
  return 1;
}
function evalTake(w, cards) {
  const gain = scoreOf(S.cap[w].concat(cards)) - scoreOf(S.cap[w]);
  return cards.reduce((s, c) => s + cardValue(c), 0) + gain * 12;
}
function cpuChoose() {
  let best = null;
  for (const card of S.hand.c) {
    const ms = matchesOf(card);
    let opts;
    if (!ms.length) opts = [{ target: null, v: -cardValue(card) * 0.8 - evalTake('p', [card]) * 0.3 }];
    else if (ms.length === 3) opts = [{ target: null, v: evalTake('c', [card, ...ms]) + 5 }];
    else opts = ms.map((t) => ({ target: t, v: evalTake('c', [card, t]) + evalTake('p', [t]) * 0.2 }));
    for (const o of opts) {
      const v = o.v + Math.random() * 0.5;
      if (!best || v > best.v) best = { card, target: o.target, v };
    }
  }
  return best;
}
function cpuWantsKoi(score) {
  if (S.koi.p > 0) return false;           // 相手がこいこい中なら即上がる
  if (score >= 6) return false;
  if (S.hand.c.length <= 2) return false;
  const oppThreat = scoreOf(S.cap.p) > 0 || S.cap.p.filter((c) => c.type === 'hikari').length >= 2;
  if (oppThreat) return false;
  return Math.random() < 0.45;
}
async function cpuTurn() {
  S.phase = 'busy';
  msg('CPUの番…');
  render();
  await sleep(700);
  const { card, target } = cpuChoose();
  S.hand.c = S.hand.c.filter((c) => c !== card);
  await resolveCard('c', card, target);
  await drawPhase('c');
  await afterTurn('c');
}

/* ---------- rounds ---------- */
function deal() {
  do {
    S.deck = shuffle(CARDS.slice());
    S.hand.p = S.deck.splice(0, 8);
    S.hand.c = S.deck.splice(0, 8);
    S.field = S.deck.splice(0, 8);
  } while (hasFour(S.field) || hasFour(S.hand.p) || hasFour(S.hand.c));
  const byMonth = (a, b) => a.month - b.month || a.id - b.id;
  S.hand.p.sort(byMonth);
  S.field.sort(byMonth);
}

async function startRound() {
  S.round++;
  S.cap = { p: [], c: [] };
  S.koi = { p: 0, c: 0 };
  S.last = { p: 0, c: 0 };
  S.selected = null;
  S.drawn = null;
  deal();
  render();
  msg(`${S.round}月目　親：${NAME[S.oya]}`);
  await sleep(900);
  nextTurn(S.oya);
}

async function endRound(winner) {
  S.phase = 'idle';
  S.selected = null;
  render();
  let html;
  if (!winner) {
    html = `<h2>流れ</h2><p>どちらも上がれませんでした。</p><p>親は${NAME[S.oya]}のままです。</p>`;
  } else {
    const y = calcYaku(S.cap[winner]);
    const base = yakuTotal(y);
    let pts = base;
    const notes = [];
    if (base >= 7) { pts *= 2; notes.push('7文以上で2倍'); }
    if (S.koi[other(winner)] > 0) { pts *= 2; notes.push('相手のこいこいで2倍'); }
    S.totals[winner] += pts;
    S.oya = winner;
    html = `<h2>${winner === 'p' ? 'あなたの上がり！' : 'CPUの上がり'}</h2>
      ${yakuListHTML(y)}
      ${notes.length ? `<p style="font-size:14px">${notes.join(' / ')}</p>` : ''}
      <p>獲得 <span class="big">${pts}</span> 文</p>`;
  }
  render();
  html += `<p>あなた ${S.totals.p} 文　－　CPU ${S.totals.c} 文</p>`;
  const last = S.round >= S.rounds;
  if (last) clearSave(); else saveGame();
  await modal(html, [{ label: last ? '結果を見る' : '次の月へ', value: true }]);
  if (last) return gameOver();
  startRound();
}

async function gameOver() {
  const { p, c } = S.totals;
  const title = p > c ? 'あなたの勝ち！' : p < c ? 'CPUの勝ち…' : '引き分け';
  await modal(
    `<h2>${title}</h2><p>あなた <span class="big">${p}</span> 文</p><p>CPU <span class="big">${c}</span> 文</p>`,
    [{ label: 'もう一度遊ぶ', value: true }]
  );
  showTitle();
}

function rulesHTML() {
  const ex = (keys) => `<div class="cards-row">${keys.map((i) => cardHTML(CARDS[i])).join('')}</div>`;
  const byKey = (k) => CARDS.find((c) => c.key === k).id;
  const tanIds = (t) => CARDS.filter((c) => c.tan === t).map((c) => c.id);
  let months = '<div class="month-table">';
  for (let m = 1; m <= 12; m++) {
    months += `<span class="m">${m}月 ${MONTH_NAMES[m - 1]}</span>${ex(CARDS.filter((c) => c.month === m).map((c) => c.id))}`;
  }
  months += '</div>';
  return `<h2>遊び方・役一覧</h2>
  <div class="rules">
    <p>手札を1枚出し、場に<b>同じ月（同じ植物）</b>の札があれば取れます。その後、山札から1枚めくって同じように取ります。</p>
    <p>役ができたら「<b>勝負</b>」で上がるか「<b>こいこい</b>」で続けるか選べます。7文以上は2倍、相手がこいこい中に上がれば更に2倍。</p>
    <h3>役</h3>
    <table>
      <tr><td>五光（光札5枚）</td><td>10文</td></tr>
      <tr><td>四光（雨以外の光4枚）</td><td>8文</td></tr>
      <tr><td>雨四光（雨を含む光4枚）</td><td>7文</td></tr>
      <tr><td>三光（雨以外の光3枚）</td><td>5文</td></tr>
      <tr><td colspan="2">${ex(CARDS.filter((c) => c.type === 'hikari').map((c) => c.id))}</td></tr>
      <tr><td>花見で一杯（桜に幕＋菊に盃）</td><td>5文</td></tr>
      <tr><td>月見で一杯（芒に月＋菊に盃）</td><td>5文</td></tr>
      <tr><td>猪鹿蝶（＋タネ1枚ごとに+1）</td><td>5文</td></tr>
      <tr><td colspan="2">${ex([byKey('ino'), byKey('shika'), byKey('cho')])}</td></tr>
      <tr><td>赤短（＋短冊1枚ごとに+1）</td><td>5文</td></tr>
      <tr><td colspan="2">${ex(tanIds('aka'))}</td></tr>
      <tr><td>青短（＋短冊1枚ごとに+1）</td><td>5文</td></tr>
      <tr><td colspan="2">${ex(tanIds('ao'))}</td></tr>
      <tr><td>赤短・青短の重複</td><td>10文</td></tr>
      <tr><td>タネ 5枚（以降1枚ごとに+1）</td><td>1文</td></tr>
      <tr><td>タン 5枚（以降1枚ごとに+1）</td><td>1文</td></tr>
      <tr><td>カス 10枚（以降1枚ごとに+1）※菊に盃もカスに数える</td><td>1文</td></tr>
    </table>
    <h3>札一覧</h3>
    ${months}
  </div>`;
}
$('rules-btn').onclick = () => {
  if (!$('overlay').classList.contains('hidden')) return; // don't interrupt another dialog
  modal(rulesHTML(), [{ label: '閉じる', value: true }]);
};

/* ---------- save / resume (月の区切りごとに保存) ---------- */
const SAVE_KEY = 'hanafuda-koikoi-save';
function saveGame() {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify({ rounds: S.rounds, round: S.round, totals: S.totals, oya: S.oya }));
  } catch (e) { /* storage unavailable */ }
}
function loadSave() {
  try {
    const d = JSON.parse(localStorage.getItem(SAVE_KEY));
    if (d && d.round < d.rounds && d.totals) return d;
  } catch (e) { /* ignore */ }
  return null;
}
function clearSave() {
  try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* ignore */ }
}

async function showTitle() {
  S.round = 0;
  S.totals = { p: 0, c: 0 };
  S.oya = 'p';
  S.phase = 'idle';
  S.deck = []; S.field = []; S.hand = { p: [], c: [] }; S.cap = { p: [], c: [] };
  render();
  msg('');
  const save = loadSave();
  const rounds = await modal(
    `<h2>花札 こいこい</h2>
     <div class="cards-row">${[0, 8, 28, 40, 44].map((i) => cardHTML(CARDS[i])).join('')}</div>
     <p>CPUと「こいこい」で勝負！<br>何か月で遊びますか？</p>
     ${save ? `<p style="font-size:14px">前回の続き：${save.round + 1}月目 / ${save.rounds}（あなた ${save.totals.p} 文・CPU ${save.totals.c} 文）</p>` : ''}`,
    (save ? [{ label: '続きから', value: 'resume' }] : []).concat(
      [{ label: '3か月', value: 3, alt: true }, { label: '6か月', value: 6, alt: true }, { label: '12か月', value: 12, alt: !!save }])
  );
  if (rounds === 'resume') {
    Object.assign(S, { rounds: save.rounds, round: save.round, totals: save.totals, oya: save.oya });
  } else {
    clearSave();
    S.rounds = rounds;
  }
  startRound();
}

/* ---------- app (PWA) ---------- */
let installPrompt = null;
const isStandalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  installPrompt = e;
});
window.addEventListener('appinstalled', () => { $('install-btn').hidden = true; });
if (isStandalone()) $('install-btn').hidden = true;
$('install-btn').onclick = async () => {
  if (installPrompt) {
    installPrompt.prompt();
    await installPrompt.userChoice;
    installPrompt = null;
    return;
  }
  if (!$('overlay').classList.contains('hidden')) return;
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  modal(
    `<h2>アプリとして追加</h2>
     <div class="rules">
     ${ios
       ? '<p><b>iPhone / iPad（Safari）</b></p><p>① 画面下の共有ボタンをタップ<br>② 「<b>ホーム画面に追加</b>」を選ぶ<br>③ 右上の「追加」をタップ</p>'
       : '<p><b>Android（Chrome）</b></p><p>右上の <b>⋮</b> メニュー →「<b>アプリをインストール</b>」または「<b>ホーム画面に追加</b>」</p><p><b>パソコン（Chrome / Edge）</b></p><p>アドレスバー右側のインストールアイコンをクリック</p>'}
     <p>ホーム画面のアイコンから全画面で起動でき、オフラインでも遊べます。</p>
     </div>`,
    [{ label: '閉じる', value: true }]
  );
};
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}

showTitle();
