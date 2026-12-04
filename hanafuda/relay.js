'use strict';

/* =========================================================
 *  オンライン対戦の通信（中継方式）
 *  公開 MQTT ブローカー（WebSocket）を経由してメッセージを中継する。
 *  - スマホ回線やWi-Fiの種類に関係なくつながる（P2P不要）
 *  - 部屋番号から作った鍵で AES-GCM 暗号化。トピック名も部屋番号から
 *    PBKDF2 で作るので、他人には中身が読めず、書き換えもできない
 * ========================================================= */

const RELAY_BROKERS = (() => {
  // テスト用: ?relay=ws://127.0.0.1:8883 で自前のブローカーを使う
  const q = new URLSearchParams(location.search).get('relay');
  if (q) return [q];
  return ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt'];
})();
const RELAY_NS = 'hanafuda-koikoi-v2';

let mqttLib = null;
function loadMqtt() {
  if (window.mqtt) return Promise.resolve();
  if (!mqttLib) {
    mqttLib = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = 'vendor/mqtt.min.js';
      s.onload = resolve;
      s.onerror = () => { mqttLib = null; reject(new Error('load')); };
      document.head.appendChild(s);
    });
  }
  return mqttLib;
}

const enc = new TextEncoder();
const dec = new TextDecoder();
const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');

// 部屋番号 → トピック名と暗号鍵
async function deriveRoom(code) {
  const base = await crypto.subtle.importKey('raw', enc.encode(code), 'PBKDF2', false, ['deriveBits', 'deriveKey']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: enc.encode(RELAY_NS + '/topic'), iterations: 60000, hash: 'SHA-256' }, base, 128);
  const key = await crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt: enc.encode(RELAY_NS + '/key'), iterations: 60000, hash: 'SHA-256' },
    base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']
  );
  return { topic: `${RELAY_NS}/${hex(bits)}`, key };
}

// 部屋番号の1文字目で使うブローカーを決める（ホストとゲストで同じものを使うため）
const brokerIndexOf = (code) => CODE_CHARS.indexOf(code[0]) % RELAY_BROKERS.length;

function connectBroker(index, timeoutMs = 8000) {
  return new Promise((resolve, reject) => {
    const client = window.mqtt.connect(RELAY_BROKERS[index], {
      clientId: 'hf_' + Math.random().toString(36).slice(2, 12),
      clean: true,
      keepalive: 30,
      connectTimeout: timeoutMs,
      reconnectPeriod: 1000,
    });
    const t = setTimeout(() => { client.end(true); reject(new Error('timeout')); }, timeoutMs + 500);
    client.once('connect', () => { clearTimeout(t); resolve(client); });
  });
}

/* A connection object with the same shape the game expects from PeerJS:
 *   .open, .send(obj), .close(), .on('open' | 'data' | 'close' | 'error', fn) */
class RelayConn {
  constructor(client, room, role) {
    this.client = client;
    this.room = room;
    this.role = role;
    this.me = Math.random().toString(36).slice(2, 12);
    this.partner = null;
    this.open = false;
    this.handlers = { open: [], data: [], close: [], error: [], hello: [] };
    this.outQ = Promise.resolve();
    this.inQ = Promise.resolve();
    this.pubTopic = `${room.topic}/${role === 'host' ? 'h' : 'g'}`;
    this.subTopic = `${room.topic}/${role === 'host' ? 'g' : 'h'}`;
    this.onMessage = (topic, payload) => {
      if (topic !== this.subTopic) return;
      this.inQ = this.inQ.then(() => this.receive(payload)).catch(() => {});
    };
    client.on('message', this.onMessage);
  }
  on(ev, fn) { (this.handlers[ev] || (this.handlers[ev] = [])).push(fn); }
  emit(ev, arg) { (this.handlers[ev] || []).forEach((fn) => { try { fn(arg); } catch (e) { console.error(e); } }); }
  subscribe() {
    return new Promise((resolve, reject) => this.client.subscribe(this.subTopic, { qos: 0 }, (err) => (err ? reject(err) : resolve())));
  }
  async seal(obj) {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, this.room.key, enc.encode(JSON.stringify(obj)));
    const out = new Uint8Array(12 + ct.byteLength);
    out.set(iv, 0);
    out.set(new Uint8Array(ct), 12);
    return out;
  }
  async receive(payload) {
    let msg;
    try {
      const buf = payload instanceof Uint8Array ? payload : new Uint8Array(payload);
      const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: buf.slice(0, 12) }, this.room.key, buf.slice(12));
      msg = JSON.parse(dec.decode(pt));
    } catch (e) { return; } // 鍵が違う＝他人のメッセージは無視
    if (!msg || typeof msg !== 'object' || typeof msg.from !== 'string') return;
    // --- handshake ---
    if (msg.k === 'hello') { this.emit('hello', msg.from); return; }
    if (msg.k === 'welcome' && this.role === 'guest' && msg.to === this.me && !this.open) {
      this.partner = msg.from;
      this.open = true;
      this.emit('open');
      return;
    }
    if (msg.k === 'full' && this.role === 'guest' && msg.to === this.me) { this.emit('error', { type: 'room-full' }); return; }
    if (msg.k === 'bye' && msg.from === this.partner) { this.markClosed(); return; }
    if (msg.k === 'd' && this.open && msg.from === this.partner) this.emit('data', msg.d);
  }
  raw(obj) {
    obj.from = this.me;
    this.outQ = this.outQ.then(async () => {
      const bytes = await this.seal(obj);
      this.client.publish(this.pubTopic, bytes, { qos: 0 });
    }).catch((e) => console.error(e));
    return this.outQ;
  }
  send(data) { if (this.open) this.raw({ k: 'd', d: data }); }
  accept(guestId) {
    this.partner = guestId;
    this.open = true;
    this.raw({ k: 'welcome', to: guestId });
    this.emit('open');
  }
  reject(guestId) { this.raw({ k: 'full', to: guestId }); }
  markClosed() {
    if (!this.open && !this.partner) return;
    this.open = false;
    this.partner = null;
    this.emit('close');
  }
  close() {
    if (this.open) this.raw({ k: 'bye' });
    this.open = false;
    const c = this.client;
    this.outQ.then(() => setTimeout(() => { try { c.end(); } catch (e) { /* ignore */ } }, 300));
  }
}

// ホスト：ブローカーにつないで部屋を開く。返り値 { code, conn }
async function relayHost() {
  await loadMqtt();
  let lastErr;
  for (let i = 0; i < RELAY_BROKERS.length; i++) {
    let client;
    try { client = await connectBroker(i); } catch (e) { lastErr = e; continue; }
    let code;
    do { code = genCode(); } while (brokerIndexOf(code) !== i);
    const room = await deriveRoom(code);
    const conn = new RelayConn(client, room, 'host');
    await conn.subscribe();
    conn.on('hello', (guestId) => {
      if (!conn.partner) conn.accept(guestId);
      else if (guestId !== conn.partner) conn.reject(guestId);
      else conn.raw({ k: 'welcome', to: guestId }); // 再送
    });
    return { code, conn };
  }
  throw lastErr || new Error('no broker');
}

// ゲスト：部屋番号の部屋に入る。つながるまで hello を送り続ける
async function relayJoin(code, timeoutMs = 15000) {
  await loadMqtt();
  const client = await connectBroker(brokerIndexOf(code));
  const room = await deriveRoom(code);
  const conn = new RelayConn(client, room, 'guest');
  await conn.subscribe();
  return new Promise((resolve, reject) => {
    const started = Date.now();
    const hello = () => {
      if (conn.open) return;
      if (Date.now() - started > timeoutMs) { conn.close(); try { client.end(true); } catch (e) { /* ignore */ } reject(Object.assign(new Error('not found'), { type: 'peer-unavailable' })); return; }
      conn.raw({ k: 'hello' });
      setTimeout(hello, 1500);
    };
    conn.on('open', () => resolve(conn));
    conn.on('error', (e) => { if (e && e.type === 'room-full') { conn.close(); reject(Object.assign(new Error('full'), { type: 'room-full' })); } });
    hello();
  });
}
