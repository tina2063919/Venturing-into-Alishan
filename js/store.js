// ==================== 應用程式狀態、本機快取與雲端同步 ====================
// 資料樹（雲端與本機共用同一結構）：
//   { expenses: {id: item}, directAdvances: {id: item}, settledTransfers: {key: true}, accomImported: bool }
// 每筆紀錄以 id 為鍵單獨寫入，多人同時新增／修改不會互相覆蓋。
import {
  STORAGE_KEYS, SAMPLE_EXPENSES, SAMPLE_DIRECT_ADVANCES, FIREBASE_CONFIG, SYNC_PATH,
} from './config.js';

const FIREBASE_SDK = 'https://www.gstatic.com/firebasejs/12.6.0';
const COLLECTIONS = ['expenses', 'directAdvances'];

export const state = {
  dayFilter: 'ALL',
  unlocked: { admin: false, settlement: false },
  expenses: [],
  directAdvances: [],
  settledTransfers: {},
  accomImported: false,
  /** 'local' | 'connecting' | 'online' | 'offline' | 'error' */
  syncStatus: 'local',
};

let tree = {};
let remote = null; // 雲端模式時為 { update, root }

const emit = (name, detail) => document.dispatchEvent(new CustomEvent(name, { detail }));

// ---------- 轉換 ----------
/** 陣列 → 以 id 為鍵的物件；缺少 createdAt 者依原順序補上（越前面越新） */
const toMap = (list) => Object.fromEntries(list.map((item, i) => [item.id, { createdAt: -i, ...item }]));
/** 物件 → 依 createdAt 由新到舊排序的陣列 */
const toList = (map) => Object.values(map ?? {}).sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0));

function setPath(obj, path, value) {
  const keys = path.split('/');
  const last = keys.pop();
  const node = keys.reduce((n, k) => (n[k] ??= {}), obj);
  if (value === null) delete node[last];
  else node[last] = value;
}

// ---------- 本機 localStorage（本機模式的儲存處，雲端模式下作為離線快取） ----------
function read(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw === null ? fallback : JSON.parse(raw);
  } catch (err) {
    console.error(`讀取 ${key} 失敗:`, err);
    return fallback;
  }
}

function readLocalTree() {
  return {
    expenses: toMap(structuredClone(read(STORAGE_KEYS.expenses, SAMPLE_EXPENSES))),
    directAdvances: toMap(structuredClone(read(STORAGE_KEYS.directAdvances, SAMPLE_DIRECT_ADVANCES))),
    settledTransfers: read(STORAGE_KEYS.settledTransfers, {}),
    accomImported: read(STORAGE_KEYS.accomImported, false) === true,
  };
}

function persistLocal() {
  ['expenses', 'directAdvances', 'settledTransfers', 'accomImported'].forEach((field) => {
    localStorage.setItem(STORAGE_KEYS[field], JSON.stringify(state[field]));
  });
}

/** 以資料樹更新 state、寫入本機快取，並通知畫面重繪 */
function applyTree(next) {
  tree = next ?? {};
  COLLECTIONS.forEach((field) => (state[field] = toList(tree[field])));
  state.settledTransfers = { ...(tree.settledTransfers ?? {}) };
  state.accomImported = tree.accomImported === true;
  persistLocal();
  emit('data:change');
}

function setSyncStatus(status) {
  state.syncStatus = status;
  emit('sync:change', status);
}

// ---------- 寫入 ----------
/**
 * 一次套用多個路徑的變更（雲端為原子性寫入）。值為 null 代表刪除。
 * 例如 commit({ 'expenses/exp-1': item, accomImported: true })
 */
export function commit(patch) {
  if (remote) {
    // 雲端 SDK 會立即觸發本地 onValue，畫面不需等待網路回應
    remote.update(remote.root, patch).catch((err) => {
      console.error('雲端寫入失敗:', err);
      emit('sync:error', err);
    });
    return;
  }
  Object.entries(patch).forEach(([path, value]) => setPath(tree, path, value));
  applyTree(tree);
}

/** 新增或覆寫一筆紀錄（保留原本的 createdAt） */
export const putRecord = (field, item) =>
  commit({ [`${field}/${item.id}`]: { createdAt: Date.now(), ...item } });

export const removeRecord = (field, id) => commit({ [`${field}/${id}`]: null });

// ---------- 初始化 ----------
/** 同步載入本機資料（或範例資料），讓畫面能立即顯示 */
export function loadState() {
  applyTree(readLocalTree());
}

/** 若已設定 Firebase，連線雲端並訂閱即時更新；否則維持本機模式 */
export async function startSync() {
  if (!FIREBASE_CONFIG) return setSyncStatus('local');
  setSyncStatus('connecting');

  try {
    const [{ initializeApp }, db] = await Promise.all([
      import(`${FIREBASE_SDK}/firebase-app.js`),
      import(`${FIREBASE_SDK}/firebase-database.js`),
    ]);
    const database = db.getDatabase(initializeApp(FIREBASE_CONFIG));
    const root = db.ref(database, SYNC_PATH);

    // 雲端尚無資料時，由第一位連上的人以自己的本機資料初始化（交易保證只會有一人成功）
    const seed = structuredClone(tree);
    await db.runTransaction(root, (current) => (current === null ? seed : undefined));

    remote = { update: db.update, root };
    db.onValue(root, (snap) => applyTree(snap.val()));
    db.onValue(db.ref(database, '.info/connected'), (snap) => setSyncStatus(snap.val() ? 'online' : 'offline'));
  } catch (err) {
    console.error('雲端同步啟動失敗，改用本機模式:', err);
    setSyncStatus('error');
  }
}

export const newId = (prefix) => `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
