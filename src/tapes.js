/* Fuzz Jam · browser-local tape library and PCM waveforms. */
(() => {
  'use strict';
  const temporary = new Map();
  const table = 'tapes';
  let connection, writable = false, lastTime = 0;

  function database() {
    if (connection) return connection;
    connection = new Promise((resolve, reject) => {
      const req = indexedDB.open('fuzz-jam-local', 1);
      let timedOut = false;
      const timer = setTimeout(() => {
        timedOut = true;
        reject(new Error('Storage unavailable'));
      }, 3500);
      req.onupgradeneeded = () => {
        if (!req.result.objectStoreNames.contains(table)) {
          req.result.createObjectStore(table, { keyPath: 'id' });
        }
      };
      req.onerror = () => {
        clearTimeout(timer);
        reject(req.error);
      };
      req.onsuccess = () => {
        clearTimeout(timer);
        const db = req.result;
        if (timedOut) { db.close(); return; }
        db.onversionchange = db.onclose = () => {
          db.close();
          connection = null;
          writable = false;
        };
        writable = true;
        resolve(db);
      };
    });
    return connection;
  }

  // An individual put can succeed even if the transaction later runs out of space.
  async function transact(mode, operation) {
    const db = await database();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(table, mode);
      const request = operation(tx.objectStore(table));
      tx.oncomplete = () => resolve(request.result);
      tx.onabort = () => reject(tx.error || new Error('Storage transaction aborted'));
    });
  }

  const formats = new WeakMap();
  async function readFormat(blob) {
    if (formats.has(blob)) return formats.get(blob);
    const view = async (start, n) => new DataView(await blob.slice(start, start + n).arrayBuffer());
    let head = await view(0, 4096);
    const fail = () => { throw new Error('Invalid PCM WAV file'); };
    if (head.byteLength < 12 || head.getUint32(0) !== 0x52494646 || head.getUint32(8) !== 0x57415645) fail();
    let fmt, offset, size, base = 0;
    for (let pos = 12; pos + 8 <= blob.size; ) {
      if (pos - base + 48 > head.byteLength && base + head.byteLength < blob.size) {
        base = pos;
        head = await view(pos, 4096);
      }
      const idx = pos - base;
      const tag = head.getUint32(idx), length = head.getUint32(idx + 4, true);
      if (tag === 0x666d7420) { // fmt
        if (length < 16 || pos + 8 + length > blob.size) fail();
        const field = n => head.getUint16(idx + 8 + n, true);
        fmt = {
          code: field(0) === 65534 && length >= 40 ? field(24) : field(0),
          channels: field(2), rate: head.getUint32(idx + 12, true),
          frame: field(12), bytes: field(14) / 8
        };
      } else if (tag === 0x64617461) { // data
        offset = pos + 8;
        size = Math.min(length, blob.size - offset);
      }
      if (fmt && offset) break;
      pos += 8 + length + (length & 1);
    }
    if (!fmt || !offset || !fmt.rate || !fmt.channels ||
        fmt.frame !== fmt.bytes * fmt.channels ||
        !(fmt.code === 1 && [1,2,3,4].includes(fmt.bytes) || fmt.code === 3 && fmt.bytes === 4)) fail();
    const result = { ...fmt, offset, frames: Math.floor(size / fmt.frame) };
    formats.set(blob, result);
    return result;
  }

  async function peaks(blob, count) {
    count = Math.trunc(count);
    if (!(count > 0)) return [];
    const { offset, frames, bytes, frame, code } = await readFormat(blob);
    const values = new Array(count).fill(0);
    if (!frames) return values;
    // Read bounded, frame-aligned windows, even for long recordings.
    const stride = Math.max(1, Math.floor(524288 / frame));
    for (let start = 0; start < frames; start += stride) {
      const end = Math.min(frames, start + stride);
      const data = new DataView(await blob.slice(offset + start * frame, offset + end * frame).arrayBuffer());
      for (let i = start, k = 0; i < end; i++) {
        let peak = 0;
        for (let limit = k + frame; k < limit; k += bytes) {
          let v;
          if (bytes === 2) v = data.getInt16(k, true) / 32768;
          else if (bytes === 1) v = (data.getUint8(k) - 128) / 128;
          else if (bytes === 3) v = (data.getInt16(k + 1, true) * 256 + data.getUint8(k)) / 8388608;
          else v = code === 3 ? data.getFloat32(k, true) : data.getInt32(k, true) / 2147483648;
          if (Math.abs(v) > peak) peak = Math.abs(v);
        }
        const bin = Math.floor(i * count / frames);
        if (peak > values[bin]) values[bin] = Math.min(1, peak);
      }
    }
    return values;
  }

  window.TapeStore = {
    get persistent() { return writable; },
    async list() {
      let records = [];
      try { records = await transact('readonly', store => store.getAll()); }
      catch { writable = false; }
      return records.concat([...temporary.values()].map(item => ({...item})))
        .sort((a, b) => b.created - a.created);
    },
    async save({ name, bpm, preset, blob }) {
      const created = lastTime = Math.max(Date.now(), lastTime + 1);
      const id = crypto.randomUUID?.() || created.toString(36) + '-' + Math.random().toString(36).slice(2);
      const { frames, rate } = await readFormat(blob);
      const item = { id, name, created, bpm, preset, duration: frames / rate, blob };
      try {
        await transact('readwrite', store => store.add(item));
        writable = true;
      } catch {
        writable = false;
        item.volatile = true;
        temporary.set(id, {...item});
      }
      return item;
    },
    async rename(id, name) {
      if (temporary.has(id)) {
        const record = temporary.get(id);
        record.name = name;
        return {...record};
      }
      return transact('readwrite', store => {
        const req = store.get(id);
        req.onsuccess = () => {
          if (!req.result) return;
          req.result.name = name;
          store.put(req.result);
        };
        return req;
      });
    },
    async remove(id) {
      if (!temporary.delete(id)) await transact('readwrite', store => store.delete(id));
    },
    peaks
  };
})();
