'use strict';

/* =========================================================
 *  演出（エフェクト）と効果音
 *  - 札の移動アニメーション（FLIP）
 *  - 札を取ったときの衝撃・光札のきらめき
 *  - 役・こいこい・勝負のカットイン、上がりの花吹雪
 *  - Web Audio で合成した効果音（音声ファイルなし）
 * ========================================================= */

const FX_SPEED = /[?&]fast\b/.test(location.search) ? 0.02 : 1;
const reduceMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- sound ---------- */
const Sound = (() => {
  let ctx = null;
  let master = null;
  let muted = false;
  try { muted = localStorage.getItem('hanafuda-muted') === '1'; } catch (e) { /* ignore */ }

  function ensure() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return ctx; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.55;
    master.connect(ctx.destination);
    return ctx;
  }
  // AudioContext can only start after a user gesture
  ['pointerdown', 'keydown', 'touchstart'].forEach((ev) =>
    window.addEventListener(ev, () => ensure(), { passive: true }));

  let noiseBuf = null;
  function noise() {
    if (!noiseBuf) {
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    const s = ctx.createBufferSource();
    s.buffer = noiseBuf;
    return s;
  }
  function env(g, t, a, peak, d) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
  }
  function tone(freq, t, { type = 'sine', peak = 0.3, a = 0.005, d = 0.4, detune = 0 } = {}) {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    o.detune.value = detune;
    env(g, t, a, peak, d);
    o.connect(g).connect(master);
    o.start(t);
    o.stop(t + a + d + 0.05);
    return o;
  }
  function burst(t, { freq = 2200, q = 1.2, peak = 0.6, d = 0.07, type = 'bandpass' } = {}) {
    const s = noise();
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    const g = ctx.createGain();
    env(g, t, 0.002, peak, d);
    s.connect(f).connect(g).connect(master);
    s.start(t);
    s.stop(t + d + 0.05);
  }
  function thump(t, { from = 160, to = 50, peak = 0.7, d = 0.25 } = {}) {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.frequency.setValueAtTime(from, t);
    o.frequency.exponentialRampToValueAtTime(to, t + d);
    env(g, t, 0.004, peak, d);
    o.connect(g).connect(master);
    o.start(t);
    o.stop(t + d + 0.05);
  }
  // 琴っぽい音（三角波＋倍音）
  function koto(freq, t, peak = 0.22) {
    tone(freq, t, { type: 'triangle', peak, a: 0.003, d: 0.9 });
    tone(freq * 2, t, { type: 'sine', peak: peak * 0.35, a: 0.003, d: 0.4 });
  }
  // 都節音階っぽい音（E F A B C）
  const MIYAKO = [329.6, 349.2, 440, 493.9, 523.3, 659.3, 698.5, 880, 987.8, 1046.5];

  const sounds = {
    tick() { tone(1800, ctx.currentTime, { peak: 0.05, d: 0.04 }); },
    flip() {
      const t = ctx.currentTime;
      burst(t, { freq: 3500, q: 0.7, peak: 0.25, d: 0.12, type: 'highpass' });
    },
    slap() { // 札を打つ「パチッ」
      const t = ctx.currentTime;
      burst(t, { freq: 2400, q: 1.5, peak: 0.9, d: 0.05 });
      thump(t, { from: 220, to: 90, peak: 0.35, d: 0.08 });
    },
    capture() {
      const t = ctx.currentTime;
      burst(t, { freq: 2000, q: 1.2, peak: 1, d: 0.06 });
      thump(t, { from: 260, to: 80, peak: 0.5, d: 0.1 });
      tone(1318, t + 0.04, { peak: 0.12, d: 0.35 });
      tone(1976, t + 0.04, { peak: 0.06, d: 0.25 });
    },
    hikari() { // 光札のきらめき
      const t = ctx.currentTime + 0.05;
      [1046.5, 1318.5, 1568, 2093].forEach((f, i) => tone(f, t + i * 0.06, { peak: 0.12, d: 0.6 }));
    },
    deal() {
      const t = ctx.currentTime;
      for (let i = 0; i < 6; i++) burst(t + i * 0.07, { freq: 3000, q: 0.8, peak: 0.25, d: 0.05 });
    },
    turn() {
      const t = ctx.currentTime;
      koto(659.3, t, 0.12);
    },
    yaku() { // 太鼓＋琴のフレーズ
      const t = ctx.currentTime;
      thump(t, { from: 120, to: 45, peak: 0.9, d: 0.5 });
      [0, 2, 3, 4, 7].forEach((n, i) => koto(MIYAKO[n], t + 0.12 + i * 0.09));
    },
    koikoi() {
      const t = ctx.currentTime;
      thump(t, { from: 130, to: 45, peak: 1, d: 0.45 });
      burst(t, { freq: 1200, q: 0.6, peak: 0.4, d: 0.1 });
      thump(t + 0.18, { from: 130, to: 45, peak: 1, d: 0.5 });
      burst(t + 0.18, { freq: 1200, q: 0.6, peak: 0.4, d: 0.1 });
      koto(MIYAKO[7], t + 0.36, 0.18);
    },
    shobu() {
      const t = ctx.currentTime;
      thump(t, { from: 140, to: 40, peak: 1, d: 0.7 });
      burst(t, { freq: 900, q: 0.5, peak: 0.6, d: 0.2 });
    },
    win() {
      const t = ctx.currentTime;
      [0, 2, 4, 5, 7, 9].forEach((n, i) => koto(MIYAKO[n], t + i * 0.11, 0.2));
      koto(MIYAKO[4], t + 0.8, 0.15);
      koto(MIYAKO[9], t + 0.8, 0.15);
    },
    lose() {
      const t = ctx.currentTime;
      [7, 4, 2, 1].forEach((n, i) => koto(MIYAKO[n] / 2, t + i * 0.16, 0.16));
    },
  };

  return {
    play(name) {
      if (muted || FX_SPEED < 1) return;
      if (!ensure() || ctx.state !== 'running') return;
      try { sounds[name] && sounds[name](); } catch (e) { /* ignore */ }
    },
    get muted() { return muted; },
    toggle() {
      muted = !muted;
      try { localStorage.setItem('hanafuda-muted', muted ? '1' : '0'); } catch (e) { /* ignore */ }
      if (!muted) { ensure(); this.play('tick'); }
      return muted;
    },
  };
})();

const vibrate = (p) => { try { navigator.vibrate && navigator.vibrate(p); } catch (e) { /* ignore */ } };

/* ---------- effect layer ---------- */
const FX = (() => {
  const layer = document.createElement('div');
  layer.id = 'fx-layer';
  document.body.appendChild(layer);
  const BOARD = ['#field', '#p-hand', '#drawn', '#p-cap', '#cpu-cap'];

  const rectOf = (el) => el.getBoundingClientRect();
  const center = (r) => ({ x: r.left + r.width / 2, y: r.top + r.height / 2 });

  /* ----- FLIP: remember where each card was, then animate from there ----- */
  let snap = null;
  function snapshot() {
    const m = new Map();
    for (const sel of BOARD) {
      document.querySelectorAll(`${sel} .card[data-id]`).forEach((el) => m.set(el.dataset.id, rectOf(el)));
    }
    const backs = [...document.querySelectorAll('#cpu-hand .card')];
    snap = {
      cards: m,
      oppHand: backs.length ? rectOf(backs[backs.length - 1]) : null,
      deck: rectOf(document.querySelector('#deck .card')),
    };
  }

  function flyFrom(el, from, { delay = 0, dur = 380, arc = 0 } = {}) {
    const to = rectOf(el);
    if (!to.width) return;
    const dx = from.left - to.left;
    const dy = from.top - to.top;
    const s = from.width / to.width;
    if (Math.abs(dx) < 2 && Math.abs(dy) < 2 && Math.abs(s - 1) < 0.02) return;
    el.style.transformOrigin = '0 0';
    const mid = `translate(${dx * 0.5}px, ${dy * 0.5 - arc}px) scale(${(s + 1) / 2})`;
    const a = el.animate(
      arc
        ? [{ transform: `translate(${dx}px, ${dy}px) scale(${s})` }, { transform: mid, offset: 0.5 }, { transform: 'none' }]
        : [{ transform: `translate(${dx}px, ${dy}px) scale(${s})` }, { transform: 'none' }],
      { duration: dur * FX_SPEED, delay: delay * FX_SPEED, easing: 'cubic-bezier(.2,.8,.25,1)', fill: 'backwards' }
    );
    a.onfinish = () => { el.style.transformOrigin = ''; };
  }

  /* ----- particles ----- */
  function particles(x, y, { n = 12, colors = ['#ffe08a', '#fff6d0', '#e8c46a'], dist = 60, size = 6, dur = 600 } = {}) {
    for (let i = 0; i < n; i++) {
      const p = document.createElement('div');
      p.className = 'fx-spark';
      const ang = (i / n) * Math.PI * 2 + Math.random() * 0.5;
      const r = dist * (0.6 + Math.random() * 0.6);
      const sz = size * (0.6 + Math.random() * 0.8);
      p.style.cssText = `left:${x}px;top:${y}px;width:${sz}px;height:${sz}px;background:${colors[i % colors.length]}`;
      layer.appendChild(p);
      p.animate(
        [{ transform: 'translate(-50%,-50%) scale(1)', opacity: 1 },
          { transform: `translate(calc(-50% + ${Math.cos(ang) * r}px), calc(-50% + ${Math.sin(ang) * r}px)) scale(.2)`, opacity: 0 }],
        { duration: dur * FX_SPEED * (0.8 + Math.random() * 0.4), easing: 'cubic-bezier(.1,.7,.3,1)' }
      ).onfinish = () => p.remove();
    }
  }
  function ring(x, y, { color = 'rgba(255,240,200,.9)', size = 90, dur = 450 } = {}) {
    const r = document.createElement('div');
    r.className = 'fx-ring';
    r.style.cssText = `left:${x}px;top:${y}px;border-color:${color}`;
    layer.appendChild(r);
    r.animate(
      [{ width: '10px', height: '10px', opacity: 1 }, { width: size + 'px', height: size + 'px', opacity: 0 }],
      { duration: dur * FX_SPEED, easing: 'ease-out' }
    ).onfinish = () => r.remove();
  }
  function rays(x, y) {
    const d = document.createElement('div');
    d.className = 'fx-rays';
    d.style.cssText = `left:${x}px;top:${y}px`;
    layer.appendChild(d);
    d.animate(
      [{ transform: 'translate(-50%,-50%) scale(.3) rotate(0deg)', opacity: 0 },
        { transform: 'translate(-50%,-50%) scale(1) rotate(30deg)', opacity: 1, offset: 0.3 },
        { transform: 'translate(-50%,-50%) scale(1.3) rotate(80deg)', opacity: 0 }],
      { duration: 1100 * FX_SPEED, easing: 'ease-out' }
    ).onfinish = () => d.remove();
  }
  function shake(el, amp = 6) {
    if (!el) return;
    el.animate(
      [{ transform: 'none' }, { transform: `translate(${amp}px, ${-amp / 2}px)` }, { transform: `translate(${-amp}px, ${amp / 2}px)` },
        { transform: `translate(${amp / 2}px, 0)` }, { transform: 'none' }],
      { duration: 260 * FX_SPEED }
    );
  }
  function flash(color = 'rgba(255,255,255,.45)', dur = 350) {
    const f = document.createElement('div');
    f.className = 'fx-flash';
    f.style.background = color;
    layer.appendChild(f);
    f.animate([{ opacity: 1 }, { opacity: 0 }], { duration: dur * FX_SPEED }).onfinish = () => f.remove();
  }

  /* ----- after every board render: animate what changed ----- */
  function afterRender(view, prev) {
    const old = snap;
    snap = null;
    if (!old || !prev) return;
    const motion = !reduceMotion();
    const newRound = view.round !== prev.round && view.round > 0;
    const prevField = new Set(prev.field);
    const prevTaking = new Set(prev.taking);

    if (newRound) {
      Sound.play('deal');
      if (!motion) return;
      let i = 0;
      const all = [...document.querySelectorAll('#cpu-hand .card, #field .card, #p-hand .card')];
      for (const el of all) flyFrom(el, old.deck, { delay: (i++) * 35, dur: 420 });
      return;
    }

    if (motion) {
      for (const sel of BOARD) {
        document.querySelectorAll(`${sel} .card[data-id]`).forEach((el) => {
          const id = el.dataset.id;
          let from = old.cards.get(id);
          if (!from && sel === '#drawn') from = old.deck;
          if (!from && sel === '#field' && old.oppHand) from = old.oppHand;
          if (from) flyFrom(el, from, { arc: sel === '#field' && !old.cards.get(id) ? 30 : 0, dur: sel.includes('cap') ? 480 : 380 });
        });
      }
    }

    if (view.drawn != null && view.drawn !== prev.drawn) {
      Sound.play('flip');
      const el = document.querySelector('#drawn .card');
      if (el && motion) el.animate([{ transform: 'rotateY(90deg)' }, { transform: 'none' }], { duration: 300 * FX_SPEED, delay: 120 * FX_SPEED, fill: 'backwards' });
    }

    const takingNow = view.taking.filter((id) => !prevTaking.has(id));
    if (takingNow.length) {
      const hasHikari = takingNow.some((id) => CARDS[id].type === 'hikari');
      Sound.play('capture');
      vibrate(hasHikari ? [20, 40, 30] : 15);
      if (hasHikari) setTimeout(() => Sound.play('hikari'), 120 * FX_SPEED);
      if (motion) {
        const target = takingNow.find((id) => prevField.has(id)) ?? takingNow[0];
        const el = document.querySelector(`#field .card[data-id="${target}"]`);
        if (el) {
          // 少し遅らせて、飛んできた札が着いた瞬間に衝撃
          setTimeout(() => {
            const c = center(rectOf(el));
            ring(c.x, c.y);
            particles(c.x, c.y, { n: 10, dist: 50 });
            shake(document.querySelector('.table'), 4);
            takingNow.forEach((id) => {
              if (CARDS[id].type !== 'hikari') return;
              const h = document.querySelector(`#field .card[data-id="${id}"]`);
              if (!h) return;
              const hc = center(rectOf(h));
              rays(hc.x, hc.y);
              particles(hc.x, hc.y, { n: 18, dist: 90, size: 7 });
            });
          }, 300 * FX_SPEED);
        }
      }
    } else {
      const placed = view.field.filter((id) => id != null && !prevField.has(id));
      if (placed.length && !view.taking.length) {
        Sound.play('slap');
        if (motion) {
          const el = document.querySelector(`#field .card[data-id="${placed[0]}"]`);
          if (el) setTimeout(() => { const c = center(rectOf(el)); ring(c.x, c.y, { color: 'rgba(255,255,255,.5)', size: 60 }); }, 300 * FX_SPEED);
        }
      }
    }

    if (view.phase === 'select' && prev.phase !== 'select') {
      Sound.play('turn');
      if (motion) {
        const h = document.getElementById('p-hand');
        h.classList.remove('turn-glow');
        void h.offsetWidth;
        h.classList.add('turn-glow');
      }
    }
  }

  /* ----- big cut-ins ----- */
  function banner(html, cls, dur) {
    const b = document.createElement('div');
    b.className = 'fx-banner ' + cls;
    b.innerHTML = html;
    layer.appendChild(b);
    setTimeout(() => b.remove(), dur * FX_SPEED);
    return b;
  }

  function petals(n = 40, dur = 3500) {
    if (reduceMotion()) return;
    const W = innerWidth;
    for (let i = 0; i < n; i++) {
      const p = document.createElement('div');
      p.className = 'fx-petal';
      const x = Math.random() * W;
      const drift = (Math.random() - 0.3) * 200;
      const size = 8 + Math.random() * 10;
      p.style.cssText = `left:${x}px;width:${size}px;height:${size * 0.75}px;background:${Math.random() < 0.7 ? '#f7b7c8' : '#fde3ea'}`;
      layer.appendChild(p);
      p.animate(
        [{ transform: `translate(0,-40px) rotate(0deg)`, opacity: 0 },
          { opacity: 1, offset: 0.1 },
          { transform: `translate(${drift}px, ${innerHeight + 40}px) rotate(${360 + Math.random() * 720}deg)`, opacity: 0.9 }],
        { duration: dur * FX_SPEED * (0.7 + Math.random() * 0.6), delay: Math.random() * 1200 * FX_SPEED, easing: 'linear', fill: 'backwards' }
      ).onfinish = () => p.remove();
    }
  }

  // d = { k, who, ... } — `mine` is true when the effect is about this viewer
  function play(d, mine) {
    const name = mine ? 'あなた' : (d.oppName || '相手');
    switch (d.k) {
      case 'yaku': {
        Sound.play('yaku');
        vibrate([30, 50, 30]);
        const cards = (d.cards || []).map((id) => `<div class="fx-card" style="animation-delay:${(0.25 + 0.08 * (d.cards.indexOf(id))) * FX_SPEED}s">${cardHTML(CARDS[id])}</div>`).join('');
        const b = banner(
          `<div class="fx-who">${name}</div>
           <div class="fx-yaku-names">${d.names.map((n) => `<span>${n}</span>`).join('')}</div>
           <div class="fx-cards">${cards}</div>
           <div class="fx-score">${d.score} 文</div>`,
          'yaku ' + (mine ? 'mine' : 'theirs'), 2100);
        if (!reduceMotion()) {
          flash('rgba(255,230,160,.35)');
          setTimeout(() => { const c = center(rectOf(b.querySelector('.fx-yaku-names'))); particles(c.x, c.y, { n: 26, dist: 150, size: 8, dur: 900 }); }, 150 * FX_SPEED);
        }
        break;
      }
      case 'round':
        banner(`<div class="fx-who">${d.round}月目 / ${d.rounds}</div><div class="fx-big fx-mid">親：${mine ? 'あなた' : name}</div>`, 'round', 1400);
        break;
      case 'koi':
        Sound.play('koikoi');
        vibrate([40, 60, 40]);
        banner(`<div class="fx-who">${name}</div><div class="fx-big">こいこい！</div>`, 'koi', 1500);
        if (!reduceMotion()) { flash('rgba(200,30,40,.25)'); shake(document.getElementById('app'), 8); }
        break;
      case 'shobu':
        Sound.play('shobu');
        vibrate(60);
        banner(`<div class="fx-who">${name}</div><div class="fx-big">勝負！</div>`, 'shobu', 1300);
        if (!reduceMotion()) { flash('rgba(255,255,255,.5)', 500); shake(document.getElementById('app'), 10); }
        break;
      case 'win':
        if (mine) { Sound.play('win'); petals(45); } else Sound.play('lose');
        break;
      case 'gamewin':
        if (mine) { Sound.play('win'); petals(90, 4500); } else Sound.play('lose');
        break;
    }
  }

  return { snapshot, afterRender, play, petals };
})();

// どの札でその役ができたか（カットインで見せる用）
function yakuCardIds(name, cards) {
  const pick = (f) => cards.filter(f).map((c) => c.id);
  const has = (k) => cards.filter((c) => c.key === k).map((c) => c.id);
  switch (name) {
    case '五光': case '四光': case '雨四光': case '三光': return pick((c) => c.type === 'hikari');
    case '花見で一杯': return [...has('sakura'), ...has('sake')];
    case '月見で一杯': return [...has('moon'), ...has('sake')];
    case '猪鹿蝶': return [...has('ino'), ...has('shika'), ...has('cho')];
    case '赤短': return pick((c) => c.tan === 'aka');
    case '青短': return pick((c) => c.tan === 'ao');
    case '赤短・青短の重複': return pick((c) => c.tan === 'aka' || c.tan === 'ao');
    case 'タネ': return pick((c) => c.type === 'tane');
    case 'タン': return pick((c) => c.type === 'tan');
    case 'カス': return pick((c) => c.type === 'kasu');
  }
  return [];
}
