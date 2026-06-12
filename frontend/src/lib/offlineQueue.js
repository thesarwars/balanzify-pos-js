/**
 * Offline Sale Queue — IndexedDB backed
 *
 * Survives browser tab close, page refresh, and device restart.
 * Falls back to memory if IndexedDB is unavailable (rare).
 *
 * Usage:
 *   import queue from './offlineQueue';
 *   await queue.push({ payload, cartSnapshot, customerName });
 *   const items = await queue.getAll();
 *   await queue.remove(id);
 *   await queue.clear();
 */

const DB_NAME    = 'balanzify_offline';
const DB_VERSION = 1;
const STORE      = 'sale_queue';

let _db = null;

function openDB() {
  if (_db) return Promise.resolve(_db);
  return new Promise((resolve, reject) => {
    if (!window.indexedDB) {
      // Fallback: in-memory (lost on reload, but better than crashing)
      console.warn('[offlineQueue] IndexedDB not available — using memory fallback');
      resolve(null);
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = (e) => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains(STORE)) {
        const store = db.createObjectStore(STORE, { keyPath: 'id', autoIncrement: true });
        store.createIndex('queuedAt', 'queuedAt');
      }
    };
    req.onsuccess = (e) => { _db = e.target.result; resolve(_db); };
    req.onerror   = (e) => { console.error('[offlineQueue] IndexedDB open failed', e); resolve(null); };
  });
}

// Memory fallback when IndexedDB isn't available
const memQueue = [];
let memIdCounter = 1;

async function push(item) {
  const db = await openDB();
  const entry = { ...item, queuedAt: Date.now() };
  if (!db) { entry.id = memIdCounter++; memQueue.push(entry); return entry.id; }
  return new Promise((resolve, reject) => {
    const tx  = db.transaction(STORE, 'readwrite');
    const req = tx.objectStore(STORE).add(entry);
    req.onsuccess = () => resolve(req.result);
    req.onerror   = () => reject(req.error);
  });
}

async function getAll() {
  const db = await openDB();
  if (!db) return [...memQueue].sort((a, b) => a.queuedAt - b.queuedAt);
  return new Promise((resolve, reject) => {
    const tx  = db.transaction(STORE, 'readonly');
    const req = tx.objectStore(STORE).index('queuedAt').getAll();
    req.onsuccess = () => resolve(req.result);
    req.onerror   = () => reject(req.error);
  });
}

async function remove(id) {
  const db = await openDB();
  if (!db) {
    const idx = memQueue.findIndex(e => e.id === id);
    if (idx !== -1) memQueue.splice(idx, 1);
    return;
  }
  return new Promise((resolve, reject) => {
    const tx  = db.transaction(STORE, 'readwrite');
    const req = tx.objectStore(STORE).delete(id);
    req.onsuccess = () => resolve();
    req.onerror   = () => reject(req.error);
  });
}

async function clear() {
  const db = await openDB();
  if (!db) { memQueue.length = 0; return; }
  return new Promise((resolve, reject) => {
    const tx  = db.transaction(STORE, 'readwrite');
    const req = tx.objectStore(STORE).clear();
    req.onsuccess = () => resolve();
    req.onerror   = () => reject(req.error);
  });
}

async function count() {
  const db = await openDB();
  if (!db) return memQueue.length;
  return new Promise((resolve, reject) => {
    const tx  = db.transaction(STORE, 'readonly');
    const req = tx.objectStore(STORE).count();
    req.onsuccess = () => resolve(req.result);
    req.onerror   = () => reject(req.error);
  });
}

const offlineQueue = { push, getAll, remove, clear, count };
export default offlineQueue;
