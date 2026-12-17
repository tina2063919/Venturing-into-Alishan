// ==================== 應用程式狀態與 localStorage 持久化 ====================
import { STORAGE_KEYS, SAMPLE_EXPENSES, SAMPLE_DIRECT_ADVANCES } from './config.js';

export const state = {
  dayFilter: 'ALL',
  unlocked: { admin: false, settlement: false },
  expenses: [],
  directAdvances: [],
  settledTransfers: {},
  accomImported: false,
};

function read(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw === null ? fallback : JSON.parse(raw);
  } catch (err) {
    console.error(`讀取 ${key} 失敗:`, err);
    return fallback;
  }
}

/** 將 state 中對應欄位寫回 localStorage，例如 save('expenses') */
export function save(field) {
  localStorage.setItem(STORAGE_KEYS[field], JSON.stringify(state[field]));
}

/** 讀取欄位；若尚無資料則寫入範例資料 */
function loadOrSeed(field, sample) {
  state[field] = read(STORAGE_KEYS[field], null);
  if (state[field] === null) {
    state[field] = structuredClone(sample);
    save(field);
  }
}

export function loadState() {
  loadOrSeed('expenses', SAMPLE_EXPENSES);
  loadOrSeed('directAdvances', SAMPLE_DIRECT_ADVANCES);
  state.settledTransfers = read(STORAGE_KEYS.settledTransfers, {});
  state.accomImported = read(STORAGE_KEYS.accomImported, false) === true;
}

export const newId = (prefix) => `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
