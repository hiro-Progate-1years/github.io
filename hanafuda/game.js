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

/* ---------- card art (cards/00.webp … 47.webp, ids in the order above) ---------- */
const cardImg = (c) => `cards/${String(c.id).padStart(2, '0')}.webp`;
function cardHTML(c, cls = '') {
  return `<div class="card ${cls}" data-id="${c.id}" title="${c.name}（${TYPE_LABEL[c.type]}）">` +
    `<img src="${cardImg(c)}" alt="${c.name}" draggable="false">` +
    (c.type === 'hikari' ? '<span class="badge-hikari">光</span>' : '') +
    `<span class="badge-month">${MONTH_NAMES[c.month - 1]}</span></div>`;
}
// 先読みして、札を描き直すたびに画像がちらつかないようにする
const preloaded = CARDS.map((c) => { const i = new Image(); i.src = cardImg(c); return i; });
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

/* ---------- state ----------
 * The game engine always runs with two seats:
 *   'p' = this device's player
 *   'c' = CPU (MODE 'cpu') or the remote guest (MODE 'host')
 * In MODE 'guest' this device runs no engine; it only renders views sent by the host.
 */
let MODE = 'cpu'; // 'cpu' | 'host' | 'guest'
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
  lastYaku: { p: [], c: [] },
  wait: null,          // { who, kind: 'select' | 'drawPick' } — whose input the engine is waiting for
  pickResolver: null,
  drawn: null,
  recent: new Set(),
  taking: new Set(),
  msg: { p: '', c: '' },
};
const other = (w) => (w === 'p' ? 'c' : 'p');
const oppName = () => (MODE === 'cpu' ? 'CPU' : '相手');
const nameFor = (viewer, w) => (viewer === w ? 'あなた' : oppName());
const isHuman = (w) => w === 'p' || MODE === 'host';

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
const byMonth = (a, b) => a.month - b.month || a.id - b.id;
const ids = (cards) => cards.map((c) => c.id);

/* ---------- views (what one seat is allowed to see) ---------- */
function viewFor(v) {
  const o = other(v);
  return {
    round: S.round,
    rounds: S.rounds,
    oppName: MODE === 'cpu' ? 'CPU' : '相手',
    me: { total: S.totals[v], koi: S.koi[v], oya: S.oya === v, hand: ids(S.hand[v].slice().sort(byMonth)), cap: ids(S.cap[v]) },
    opp: { total: S.totals[o], koi: S.koi[o], oya: S.oya === o, handCount: S.hand[o].length, cap: ids(S.cap[o]) },
    field: ids(S.field),
    deckCount: S.deck.length,
    drawn: S.drawn ? S.drawn.id : null,
    recent: [...S.recent],
    taking: [...S.taking],
    phase: S.wait && S.wait.who === v ? S.wait.kind : 'busy',
    msg: S.msg[v],
  };
}

/* ---------- rendering ---------- */
const $ = (id) => document.getElementById(id);
const UI = { selected: null, hint: '' }; // local-only UI state
let V = null;                            // the view currently on screen

function renderCaptured(el, cards, recent) {
  let html = '';
  for (const t of TYPE_ORDER) {
    const g = cards.filter((c) => c.type === t).sort((a, b) => a.month - b.month);
    if (!g.length) continue;
    html += `<div class="cap-group">${g.map((c) => cardHTML(c, recent.has(c.id) ? 'recent' : '')).join('')}<span class="count">${TYPE_LABEL[t]}${g.length}</span></div>`;
  }
  el.innerHTML = html;
}
function yakuLine(cards) {
  const y = calcYaku(cards);
  return y.length ? y.map(([n, p]) => `${n} ${p}文`).join(' ・ ') + `（計 ${yakuTotal(y)}文）` : '';
}

function renderView(view) {
  const prevView = V;
  FX.snapshot();
  V = view;
  const C = (list) => list.map((i) => CARDS[i]);
  const field = C(view.field);
  const hand = C(view.me.hand);
  const recent = new Set(view.recent);
  const taking = new Set(view.taking);
  const fieldMatches = (card) => field.filter((f) => f.month === card.month);
  if (view.phase !== 'select' || !view.me.hand.includes(UI.selected)) UI.selected = null;
  if (view.phase !== 'select') UI.hint = '';

  $('round-info').textContent = view.round ? `${view.round}月目 / ${view.rounds}` : '';
  $('opp-name').textContent = view.oppName;
  $('p-total').textContent = view.me.total;
  $('cpu-total').textContent = view.opp.total;
  $('p-oya').classList.toggle('on', view.me.oya && !!view.round);
  $('cpu-oya').classList.toggle('on', view.opp.oya && !!view.round);
  $('p-koi').textContent = view.me.koi ? `こいこい×${view.me.koi}` : '';
  $('cpu-koi').textContent = view.opp.koi ? `こいこい×${view.opp.koi}` : '';

  $('cpu-hand').innerHTML = Array.from({ length: view.opp.handCount }, backHTML).join('');

  const drawn = view.drawn != null ? CARDS[view.drawn] : null;
  const sel = UI.selected != null ? CARDS[UI.selected] : null;
  const target = view.phase === 'drawPick' ? drawn : view.phase === 'select' ? sel : null;
  $('field').innerHTML = field.map((c) => {
    const cls = [];
    if (target && c.month === target.month) cls.push('match');
    if (recent.has(c.id)) cls.push('recent');
    if (taking.has(c.id)) cls.push('taking');
    return cardHTML(c, cls.join(' '));
  }).join('');

  const handEl = $('p-hand');
  handEl.classList.toggle('active', view.phase === 'select');
  handEl.innerHTML = hand.map((c) => {
    const cls = [];
    if (UI.selected === c.id) cls.push('selected');
    if (view.phase === 'select' && fieldMatches(c).length) cls.push('canmatch');
    return cardHTML(c, cls.join(' '));
  }).join('');

  $('deck-count').textContent = view.deckCount || '';
  $('deck').style.visibility = view.deckCount ? 'visible' : 'hidden';
  $('drawn').innerHTML = drawn ? cardHTML(drawn, 'recent') : '';

  renderCaptured($('p-cap'), C(view.me.cap), recent);
  renderCaptured($('cpu-cap'), C(view.opp.cap), recent);
  $('p-yaku').textContent = yakuLine(C(view.me.cap));
  $('cpu-yaku').textContent = yakuLine(C(view.opp.cap));
  $('message').innerHTML = UI.hint || view.msg || '';
  FX.afterRender(view, prevView);
}

// Engine-side render: draw our own seat, and push the guest's view over the network.
function render() {
  if (MODE === 'guest') return;
  renderView(viewFor('p'));
  if (MODE === 'host') NET.send({ t: 'view', v: viewFor('c') });
}
// Set the status line for both seats. `f` gets the viewer seat and returns text.
function say(f) {
  S.msg = { p: f('p'), c: f('c') };
  render();
}
function hint(t) {
  UI.hint = t;
  $('message').innerHTML = t || (V && V.msg) || '';
}

// Play an effect on every screen. d.who is an engine seat ('p' / 'c').
function fxAll(d) {
  d.oppName = oppName();
  FX.play(d, d.who === 'p');
  if (MODE === 'host') NET.send({ t: 'fx', d });
}

/* ---------- modal ---------- */
let modalResolve = null;
function modal(html, buttons) {
  if (modalResolve) { const r = modalResolve; modalResolve = null; r(undefined); }
  return new Promise((resolve) => {
    const m = $('modal');
    m.innerHTML = html + (buttons.length ? `<div class="btns">${buttons.map((b, i) => `<button class="btn ${b.alt ? 'alt' : ''}" data-i="${i}">${b.label}</button>`).join('')}</div>` : '');
    $('overlay').classList.remove('hidden');
    modalResolve = resolve;
    m.querySelectorAll('.btn').forEach((btn) => {
      btn.onclick = () => closeModal(buttons[+btn.dataset.i].value);
    });
  });
}
function closeModal(value) {
  $('overlay').classList.add('hidden');
  const r = modalResolve;
  modalResolve = null;
  if (r) r(value);
}
const modalOpen = () => !$('overlay').classList.contains('hidden');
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
  const take = ms.length === 3 ? ms : [target && ms.includes(target) ? target : ms[0]];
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
    if (isHuman(w)) {
      S.wait = { who: w, kind: 'drawPick' };
      say((v) => (v === w ? `山札から <b>${card.name}</b>。取る札を場から選んでください` : `${nameFor(v, w)}が取る札を選んでいます…`));
      target = await new Promise((r) => (S.pickResolver = r));
      S.pickResolver = null;
      S.wait = null;
      say(() => '');
    } else {
      target = ms.reduce((a, b) => (evalTake('c', [card, b]) > evalTake('c', [card, a]) ? b : a));
    }
  }
  S.drawn = null;
  await resolveCard(w, card, target);
}

function koiAskHTML(y, score, canKoi = true) {
  return `<h2>役ができました！</h2>${yakuListHTML(y)}<p>現在 <span class="big">${score}</span> 文</p>
    <p style="font-size:13px">${canKoi
      ? '「こいこい」で続行すると役を伸ばせますが、相手に上がられると相手の得点が2倍になります。'
      : '手札がもう無いので「こいこい」はできません。このまま勝負です！'}</p>`;
}
const KOI_BUTTONS = [{ label: 'こいこい', value: true }, { label: '勝負！', value: false, alt: true }];
const SHOBU_ONLY = [{ label: '勝負！', value: false }];
// 選択画面が別の画面に置き換えられても、答えが出るまで出し直す
async function askLocal(html, buttons) {
  for (;;) {
    const v = await modal(html, buttons);
    if (v !== undefined) return v;
    await new Promise((r) => setTimeout(r, 50));
    while (modalOpen()) await new Promise((r) => setTimeout(r, 200));
  }
}

// After a full turn: check for new yaku → koi-koi decision
async function afterTurn(w) {
  const y = calcYaku(S.cap[w]);
  const score = yakuTotal(y);
  if (score > S.last[w]) {
    S.last[w] = score;
    // 新しくできた役（または点が伸びた役）をカットインで見せる
    const before = S.lastYaku[w];
    const fresh = y.filter(([n, p]) => !before.some(([bn, bp]) => bn === n && bp >= p));
    S.lastYaku[w] = y;
    const cardIds = [...new Set(fresh.flatMap(([n]) => yakuCardIds(n, S.cap[w])))].slice(0, 12);
    fxAll({ k: 'yaku', who: w, names: fresh.map(([n, p]) => `${n} ${p}文`), cards: cardIds, score });
    await sleep(2100);
    const canKoi = S.hand[w].length > 0;
    // 手札が無いときは「こいこい」できないので、説明付きで「勝負」だけを出す
    const html = koiAskHTML(y, score, canKoi);
    const buttons = canKoi ? KOI_BUTTONS : SHOBU_ONLY;
    let koi = false;
    if (w === 'p') {
      if (MODE === 'host') say((v) => (v === 'p' ? '' : '相手が役を作りました。こいこいするか考えています…'));
      koi = await askLocal(html, buttons);
    } else if (MODE === 'host') {
      say((v) => (v === 'p' ? '相手が役を作りました。こいこいするか考えています…' : ''));
      koi = await NET.ask({ t: 'koi-ask', html, buttons });
    } else if (!canKoi) {
      koi = false;
    } else {
      koi = cpuWantsKoi(score);
      say(() => `CPU：${y.map(([n]) => n).join('・')}`);
      await sleep(900);
    }
    if (koi) {
      S.koi[w]++;
      fxAll({ k: 'koi', who: w });
      say((v) => `${nameFor(v, w)}が「こいこい」！`);
      await sleep(1300);
    } else {
      fxAll({ k: 'shobu', who: w });
      await sleep(1200);
      return endRound(w);
    }
  }
  if (!S.hand.p.length && !S.hand.c.length) return endRound(null);
  nextTurn(other(w));
}

function nextTurn(w) {
  if (!isHuman(w)) return cpuTurn();
  S.wait = { who: w, kind: 'select' };
  say((v) => (v === w
    ? '手札を選んでください（<span style="color:var(--gold)">●</span> は場に同じ月の札あり）'
    : `${nameFor(v, w)}の番…`));
}

// An input from seat `w` (local player or remote guest). Invalid input is ignored.
async function handlePlay(w, cardId, targetId) {
  if (!S.wait || S.wait.who !== w || S.wait.kind !== 'select') return;
  const card = S.hand[w].find((c) => c.id === cardId);
  if (!card) return;
  const ms = matchesOf(card);
  const target = targetId == null ? null : ms.find((c) => c.id === targetId) || null;
  if (ms.length === 2 && !target) return;
  S.wait = null;
  say(() => '');
  S.hand[w] = S.hand[w].filter((c) => c !== card);
  await resolveCard(w, card, target);
  await drawPhase(w);
  await afterTurn(w);
}
function handlePick(w, id) {
  if (!S.wait || S.wait.who !== w || S.wait.kind !== 'drawPick' || !S.pickResolver) return;
  const fc = S.field.find((c) => c.id === id);
  if (fc && fc.month === S.drawn.month) S.pickResolver(fc);
}

/* ---------- local input (works for every mode, on the current view V) ---------- */
function submitPlay(cardId, targetId) {
  UI.selected = null;
  UI.hint = '';
  if (MODE === 'guest') {
    NET.send({ t: 'play', card: cardId, target: targetId });
    renderView(Object.assign({}, V, { phase: 'busy' }));
  } else {
    handlePlay('p', cardId, targetId);
  }
}
function submitPick(id) {
  if (MODE === 'guest') {
    NET.send({ t: 'pick', id });
    renderView(Object.assign({}, V, { phase: 'busy' }));
  } else {
    handlePick('p', id);
  }
}

function onHandClick(id) {
  if (!V || V.phase !== 'select') return;
  const card = CARDS[id];
  const ms = V.field.map((i) => CARDS[i]).filter((f) => f.month === card.month);
  if (UI.selected === id) {
    if (ms.length === 2) { hint('取る札を場から選んでください'); return; }
    submitPlay(id, ms.length === 1 ? ms[0].id : null);
    return;
  }
  UI.selected = id;
  if (!ms.length) UI.hint = `<b>${card.name}</b>：合う札がありません。もう一度タップで場に出します`;
  else if (ms.length === 1) UI.hint = `<b>${card.name}</b>：もう一度タップ、または光っている札をタップで取ります`;
  else if (ms.length === 2) UI.hint = `<b>${card.name}</b>：取りたい札を場から選んでください`;
  else UI.hint = `<b>${card.name}</b>：同じ月が3枚！もう一度タップで全部取ります`;
  renderView(V);
}

function onFieldClick(id) {
  if (!V) return;
  const fc = CARDS[id];
  if (V.phase === 'drawPick' && V.drawn != null && fc.month === CARDS[V.drawn].month) {
    submitPick(id);
    return;
  }
  if (V.phase === 'select' && UI.selected != null && fc.month === CARDS[UI.selected].month) {
    submitPlay(UI.selected, id);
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
  say(() => 'CPUの番…');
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
  S.hand.p.sort(byMonth);
  S.hand.c.sort(byMonth);
  S.field.sort(byMonth);
}

async function startRound() {
  S.round++;
  S.cap = { p: [], c: [] };
  S.koi = { p: 0, c: 0 };
  S.last = { p: 0, c: 0 };
  S.lastYaku = { p: [], c: [] };
  S.wait = null;
  S.drawn = null;
  deal();
  say((v) => `${S.round}月目　親：${nameFor(v, S.oya)}`);
  await sleep(900);
  nextTurn(S.oya);
}

// Show a dialog on both seats; resolves with [localValue, remoteValue].
function modalBoth(htmlFor, buttons) {
  const local = modal(htmlFor('p'), buttons);
  if (MODE !== 'host') return local.then((a) => [a, a]);
  const remote = NET.ask({ t: 'modal', html: htmlFor('c'), buttons });
  return Promise.all([
    local.then((a) => {
      if (NET.pending) modal('<p>相手を待っています…</p>', []);
      return a;
    }),
    remote,
  ]).then((r) => { if (modalOpen()) closeModal(); NET.send({ t: 'close' }); return r; });
}

async function endRound(winner) {
  S.wait = null;
  let y = [], pts = 0;
  const notes = [];
  if (winner) {
    y = calcYaku(S.cap[winner]);
    const base = yakuTotal(y);
    pts = base;
    if (base >= 7) { pts *= 2; notes.push('7文以上で2倍'); }
    if (S.koi[other(winner)] > 0) { pts *= 2; notes.push('相手のこいこいで2倍'); }
    S.totals[winner] += pts;
  }
  const prevOya = S.oya;
  if (winner) S.oya = winner;
  if (winner) fxAll({ k: 'win', who: winner });
  say(() => '');
  const last = S.round >= S.rounds;
  if (MODE === 'cpu') { if (last) clearSave(); else saveGame(); }
  const htmlFor = (v) => {
    let h;
    if (!winner) h = `<h2>流れ</h2><p>どちらも上がれませんでした。</p><p>親は${nameFor(v, prevOya)}のままです。</p>`;
    else {
      h = `<h2>${winner === v ? 'あなたの上がり！' : `${oppName()}の上がり`}</h2>
        ${yakuListHTML(y)}
        ${notes.length ? `<p style="font-size:14px">${notes.join(' / ')}</p>` : ''}
        <p>${winner === v ? '獲得' : '相手の獲得'} <span class="big">${pts}</span> 文</p>`;
    }
    return h + `<p>あなた ${S.totals[v]} 文　－　${oppName()} ${S.totals[other(v)]} 文</p>`;
  };
  await modalBoth(htmlFor, [{ label: last ? '結果を見る' : '次の月へ', value: true }]);
  if (last) return gameOver();
  startRound();
}

async function gameOver() {
  if (S.totals.p !== S.totals.c) fxAll({ k: 'gamewin', who: S.totals.p > S.totals.c ? 'p' : 'c' });
  const htmlFor = (v) => {
    const me = S.totals[v], op = S.totals[other(v)];
    const title = me > op ? 'あなたの勝ち！' : me < op ? `${oppName()}の勝ち…` : '引き分け';
    return `<h2>${title}</h2><p>あなた <span class="big">${me}</span> 文</p><p>${oppName()} <span class="big">${op}</span> 文</p>`;
  };
  if (MODE === 'cpu') {
    await modal(htmlFor('p'), [{ label: 'もう一度遊ぶ', value: true }]);
    return showTitle();
  }
  const [a, b] = await modalBoth(htmlFor, [{ label: 'もう一度対戦', value: true }, { label: 'やめる', value: false, alt: true }]);
  if (a && b) return startMatch(S.rounds);
  NET.send({ t: 'bye' });
  NET.closing = true;
  await modal(`<h2>対戦終了</h2><p>${a ? '相手が退出しました。' : 'おつかれさまでした！'}</p>`, [{ label: 'タイトルへ', value: true }]);
  toTitle();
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
  if (modalOpen()) return; // don't interrupt another dialog
  modal(rulesHTML(), [{ label: '閉じる', value: true }]);
};

/* ---------- save / resume (CPU戦のみ・月の区切りごとに保存) ---------- */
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

/* =========================================================
 *  オンライン対戦 (PeerJS / WebRTC P2P)
 *  部屋を作った側(ホスト)がゲームを進行し、相手(ゲスト)には
 *  見てよい情報だけを送る。ゲストは操作を送り返すだけ。
 * ========================================================= */
const PEER_PREFIX = 'hanafuda-koikoi-v1-';
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const genCode = () => Array.from({ length: 6 }, () => CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)]).join('');
const normCode = (s) => (s || '').toUpperCase().replace(/[^A-Z0-9]/g, '');

function peerOptions() {
  // テスト用: ?peerhost=127.0.0.1&peerport=9000 で自前のPeerServerを使う
  const q = new URLSearchParams(location.search);
  if (!q.get('peerhost')) return { debug: 0 };
  return { host: q.get('peerhost'), port: +q.get('peerport') || 9000, path: q.get('peerpath') || '/', secure: q.get('peersecure') === '1', debug: 0 };
}

let peerLib = null;
function loadPeer() {
  if (window.Peer) return Promise.resolve();
  if (!peerLib) {
    peerLib = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = 'vendor/peerjs.min.js';
      s.onload = resolve;
      s.onerror = () => { peerLib = null; reject(new Error('load')); };
      document.head.appendChild(s);
    });
  }
  return peerLib;
}

const NET = {
  peer: null,
  conn: null,
  role: null,
  seq: 0,
  pending: 0,
  waiters: {},
  lastSeen: 0,
  timer: null,
  closing: false,
  send(m) {
    if (this.conn && this.conn.open) this.conn.send(m);
  },
  // send a question to the guest and wait for its answer
  ask(m) {
    const q = ++this.seq;
    this.pending++;
    return new Promise((resolve) => {
      this.waiters[q] = (v) => { this.pending--; resolve(v); };
      this.send(Object.assign({ q }, m));
    });
  },
  attach(conn, role) {
    this.conn = conn;
    this.role = role;
    conn.on('data', (d) => { this.lastSeen = Date.now(); onNetData(d); });
    conn.on('close', () => onDisconnect());
    conn.on('error', () => onDisconnect());
    conn.on('open', () => {
      this.lastSeen = Date.now();
      clearInterval(this.timer);
      this.timer = setInterval(() => {
        this.send({ t: 'ping' });
        if (Date.now() - this.lastSeen > 45000) onDisconnect();
      }, 4000);
    });
  },
  close() {
    this.closing = true;
    clearInterval(this.timer);
    try { this.conn && this.conn.close(); } catch (e) { /* ignore */ }
    try { this.peer && this.peer.destroy(); } catch (e) { /* ignore */ }
  },
};

function onNetData(d) {
  if (!d || typeof d !== 'object') return;
  if (d.t === 'ping') return;
  if (NET.role === 'host') {
    if (d.t === 'ans' && NET.waiters[d.q]) { const w = NET.waiters[d.q]; delete NET.waiters[d.q]; w(d.value); }
    else if (d.t === 'play') handlePlay('c', +d.card, d.target == null ? null : +d.target);
    else if (d.t === 'pick') handlePick('c', +d.id);
    else if (d.t === 'bye') onDisconnect(true);
    return;
  }
  // guest
  const answer = (q, value) => NET.send({ t: 'ans', q, value });
  switch (d.t) {
    case 'start':
      NET.waitingModal = false;
      if (modalOpen()) closeModal();
      break;
    case 'view':
      renderView(d.v);
      break;
    case 'fx':
      FX.play(d.d, d.d.who === 'c');
      break;
    case 'koi-ask':
      askLocal(d.html, d.buttons || KOI_BUTTONS).then((v) => answer(d.q, !!v));
      break;
    case 'modal':
      modal(d.html, d.buttons).then((v) => {
        if (v === undefined) return;
        answer(d.q, v);
        if (v === false) { // 自分が「やめる」を選んだ
          NET.closing = true;
          modal('<h2>対戦終了</h2><p>おつかれさまでした！</p>', [{ label: 'タイトルへ', value: true }]).then((v) => { if (v) toTitle(); });
        } else {
          NET.waitingModal = true;
          modal('<p>相手を待っています…</p>', []);
        }
      });
      break;
    case 'close':
      if (NET.waitingModal && modalOpen()) closeModal();
      NET.waitingModal = false;
      break;
    case 'bye':
      onDisconnect(true);
      break;
  }
}

function onDisconnect(left) {
  if (NET.closing) return;
  NET.closing = true;
  clearInterval(NET.timer);
  modal(
    `<h2>${left ? '相手が退出しました' : '接続が切れました'}</h2><p>${left ? '' : '通信が途切れたため、対戦を終了します。'}</p>`,
    [{ label: 'タイトルへ', value: true }]
  ).then((v) => { if (v) toTitle(); });
}

function toTitle() {
  NET.close();
  const u = new URL(location.href);
  u.searchParams.delete('room');
  location.replace(u.toString());
}

function inviteURL(code) {
  const u = new URL(location.href);
  u.hash = '';
  u.searchParams.set('room', code);
  return u.toString();
}

// ホスト: 部屋を作って相手を待つ
async function hostFlow() {
  const rounds = await modal('<h2>部屋を作る</h2><p>何か月で対戦しますか？</p>', [
    { label: '3か月', value: 3, alt: true }, { label: '6か月', value: 6, alt: true }, { label: '12か月', value: 12 },
    { label: '戻る', value: 'back', alt: true },
  ]);
  if (rounds === 'back' || rounds === undefined) return showTitle();
  modal('<h2>準備中…</h2><p>部屋を作っています</p>', [{ label: 'やめる', value: 'cancel', alt: true }]).then((v) => { if (v === 'cancel') toTitle(); });
  try { await loadPeer(); } catch (e) { return netError('通信ライブラリを読み込めませんでした。インターネット接続を確認してください。'); }

  const open = (code) => {
    const peer = new Peer(PEER_PREFIX + code, peerOptions());
    NET.peer = peer;
    peer.on('open', () => showRoom(code));
    peer.on('error', (e) => {
      if (e.type === 'unavailable-id') { peer.destroy(); open(genCode()); }
      else if (!NET.conn || !NET.conn.open) netError('サーバーに接続できませんでした。（' + e.type + '）');
    });
    peer.on('disconnected', () => { if (!NET.conn && !NET.closing) peer.reconnect(); });
    peer.on('connection', (conn) => {
      if (NET.conn) { conn.on('open', () => conn.close()); return; } // 満員
      NET.attach(conn, 'host');
      conn.on('open', () => {
        MODE = 'host';
        closeModal();
        startMatch(rounds);
      });
    });
  };
  open(genCode());
}

function showRoom(code) {
  const url = inviteURL(code);
  modal(
    `<h2>対戦相手を待っています</h2>
     <p>相手に部屋番号か招待リンクを送ってください</p>
     <div class="room-code">${code}</div>
     <input class="room-link" id="room-link" value="${url}" readonly>
     <div class="btns">
       <button class="btn-inline" id="share-btn">${navigator.share ? '招待リンクを送る' : 'リンクをコピー'}</button>
     </div>
     <p class="waiting-dots">相手の参加を待っています</p>`,
    [{ label: 'やめる', value: 'cancel', alt: true }]
  ).then((v) => { if (v === 'cancel') toTitle(); });
  $('room-link').onclick = (e) => e.target.select();
  $('share-btn').onclick = async () => {
    if (navigator.share) {
      try { await navigator.share({ title: '花札こいこい', text: `花札こいこいで対戦しよう！部屋番号：${code}`, url }); } catch (e) { /* cancelled */ }
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      $('share-btn').textContent = 'コピーしました！';
    } catch (e) {
      $('room-link').select();
      document.execCommand && document.execCommand('copy');
      $('share-btn').textContent = 'コピーしました！';
    }
  };
}

// ゲスト: 部屋番号で参加
async function joinFlow(prefill) {
  let code = normCode(prefill);
  if (!code) {
    const p = modal(
      `<h2>部屋に入る</h2><p>相手から教えてもらった部屋番号（6文字）を入力してください</p>
       <input class="room-input" id="room-input" maxlength="8" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="ABC234">`,
      [{ label: '入る', value: 'join' }, { label: '戻る', value: 'back', alt: true }]
    );
    const input = $('room-input');
    input.focus();
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') closeModal('join'); });
    const v = await p;
    if (v !== 'join') return showTitle();
    code = normCode(input.value);
  }
  if (code.length !== 6) {
    await modal('<h2>部屋番号が正しくありません</h2><p>6文字の部屋番号を入力してください。</p>', [{ label: 'OK', value: true }]);
    return joinFlow();
  }
  modal(`<h2>接続中…</h2><p>部屋 <b>${code}</b> に入っています</p>`, [{ label: 'やめる', value: 'cancel', alt: true }]).then((v) => { if (v === 'cancel') toTitle(); });
  try { await loadPeer(); } catch (e) { return netError('通信ライブラリを読み込めませんでした。インターネット接続を確認してください。'); }

  MODE = 'guest';
  const peer = new Peer(peerOptions());
  NET.peer = peer;
  const timeout = setTimeout(() => {
    if (!NET.conn || !NET.conn.open) netError('接続できませんでした。部屋番号を確認するか、もう一度お試しください。');
  }, 20000);
  peer.on('open', () => {
    const conn = peer.connect(PEER_PREFIX + code, { reliable: true });
    NET.attach(conn, 'guest');
    conn.on('open', () => { clearTimeout(timeout); NET.send({ t: 'hello' }); });
  });
  peer.on('error', (e) => {
    clearTimeout(timeout);
    if (e.type === 'peer-unavailable') netError(`部屋 <b>${code}</b> が見つかりませんでした。部屋番号を確認してください。`);
    else if (!NET.conn || !NET.conn.open) netError('サーバーに接続できませんでした。（' + e.type + '）');
  });
}

function netError(text) {
  if (NET.closing) return;
  NET.closing = true;
  modal(`<h2>接続エラー</h2><p>${text}</p>`, [{ label: 'タイトルへ', value: true }]).then((v) => { if (v) toTitle(); });
}

// ホスト側: 対戦開始（親はランダム）
function startMatch(rounds) {
  S.rounds = rounds;
  S.round = 0;
  S.totals = { p: 0, c: 0 };
  S.oya = Math.random() < 0.5 ? 'p' : 'c';
  NET.send({ t: 'start' });
  startRound();
}

/* ---------- title ---------- */
function resetBoard() {
  S.round = 0;
  S.totals = { p: 0, c: 0 };
  S.oya = 'p';
  S.wait = null;
  S.drawn = null;
  S.deck = []; S.field = []; S.hand = { p: [], c: [] }; S.cap = { p: [], c: [] };
  S.koi = { p: 0, c: 0 };
  S.msg = { p: '', c: '' };
  render();
}

async function showTitle() {
  MODE = 'cpu';
  resetBoard();
  const save = loadSave();
  const choice = await modal(
    `<h2>花札 こいこい</h2>
     <div class="cards-row">${[0, 8, 28, 40, 44].map((i) => cardHTML(CARDS[i])).join('')}</div>
     <p>CPUや友だちと「こいこい」で勝負！</p>
     ${save ? `<p style="font-size:14px">CPU戦の続き：${save.round + 1}月目 / ${save.rounds}（あなた ${save.totals.p} 文・CPU ${save.totals.c} 文）</p>` : ''}`,
    (save ? [{ label: '続きから', value: 'resume' }] : []).concat([
      { label: 'CPUと対戦', value: 'cpu', alt: !!save },
      { label: 'オンライン対戦', value: 'online', alt: true },
    ])
  );
  if (choice === 'resume') {
    Object.assign(S, { rounds: save.rounds, round: save.round, totals: save.totals, oya: save.oya });
    return startRound();
  }
  if (choice === 'online') return onlineMenu();
  const rounds = await modal('<h2>CPUと対戦</h2><p>何か月で遊びますか？</p>', [
    { label: '3か月', value: 3, alt: true }, { label: '6か月', value: 6, alt: true }, { label: '12か月', value: 12 },
    { label: '戻る', value: 'back', alt: true },
  ]);
  if (rounds === 'back' || rounds === undefined) return showTitle();
  clearSave();
  S.rounds = rounds;
  startRound();
}

async function onlineMenu() {
  const v = await modal(
    `<h2>オンライン対戦</h2>
     <p>友だちと1対1で対戦します。</p>
     <p style="font-size:14px">片方が「部屋を作る」で部屋番号を出し、もう片方が「部屋に入る」でその番号を入力してください。招待リンクを送るだけでもOKです。</p>`,
    [{ label: '部屋を作る', value: 'host' }, { label: '部屋に入る', value: 'join' }, { label: '戻る', value: 'back', alt: true }]
  );
  if (v === 'host') return hostFlow();
  if (v === 'join') return joinFlow();
  showTitle();
}

/* ---------- sound toggle ---------- */
function updateSoundBtn() {
  $('sound-btn').textContent = Sound.muted ? '🔇' : '🔊';
  $('sound-btn').title = Sound.muted ? '効果音オフ' : '効果音オン';
}
$('sound-btn').onclick = () => { Sound.toggle(); updateSoundBtn(); };
updateSoundBtn();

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
  if (modalOpen()) return;
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  modal(
    `<h2>アプリとして追加</h2>
     <div class="rules">
     ${ios
       ? '<p><b>iPhone / iPad（Safari）</b></p><p>① 画面下の共有ボタンをタップ<br>② 「<b>ホーム画面に追加</b>」を選ぶ<br>③ 右上の「追加」をタップ</p>'
       : '<p><b>Android（Chrome）</b></p><p>右上の <b>⋮</b> メニュー →「<b>アプリをインストール</b>」または「<b>ホーム画面に追加</b>」</p><p><b>パソコン（Chrome / Edge）</b></p><p>アドレスバー右側のインストールアイコンをクリック</p>'}
     <p>ホーム画面のアイコンから全画面で起動できます。CPU戦はオフラインでも遊べます。</p>
     </div>`,
    [{ label: '閉じる', value: true }]
  );
};
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}
window.addEventListener('beforeunload', () => { if (NET.conn) NET.send({ t: 'bye' }); });

/* ---------- start ---------- */
const roomParam = new URLSearchParams(location.search).get('room');
if (roomParam) {
  resetBoard();
  joinFlow(roomParam);
} else {
  showTitle();
}
