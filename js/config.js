// ==================== 旅程設定與靜態資料 ====================

export const MEMBERS = [
  { id: 'moli',   name: '茉莉',  alias: '茉莉',  emoji: '🌼', bg: 'bg-pink-100',   text: 'text-pink-800',   border: 'border-pink-300' },
  { id: 'cat',    name: '笨貓',  alias: '笨貓',  emoji: '🐈‍⬛', bg: 'bg-slate-200',  text: 'text-slate-800',  border: 'border-slate-400' },
  { id: 'rose',   name: 'Rose',  alias: 'Rose',  emoji: '🌹', bg: 'bg-rose-100',   text: 'text-rose-800',   border: 'border-rose-300' },
  { id: 'kang',   name: '慷',    alias: '慷',    emoji: '🦊', bg: 'bg-orange-100', text: 'text-orange-800', border: 'border-orange-300' },
  { id: 'yue',    name: '岳',    alias: '岳',    emoji: '🐶', bg: 'bg-amber-100',  text: 'text-amber-900',  border: 'border-amber-300' },
  { id: 'ka',     name: '咖',    alias: '咖咖',  emoji: '🐝', bg: 'bg-yellow-100', text: 'text-yellow-900', border: 'border-yellow-400' },
  { id: 'amber',  name: 'Amber', alias: 'Amber', emoji: '🐥', bg: 'bg-lime-100',   text: 'text-lime-900',   border: 'border-lime-300' },
  { id: 'eleven', name: '11',    alias: '11',    emoji: '👽', bg: 'bg-teal-100',   text: 'text-teal-900',   border: 'border-teal-300' },
];

export const ALL_MEMBER_IDS = MEMBERS.map((m) => m.id);

// 注意：純前端驗證，僅用於防止誤改，並非真正的安全機制
export const PASSWORDS = {
  admin: ['moli1224', 'rose1224', 'alishan2026', '1224'],
  settlement: ['split1224', 'alishan888', 'moli1224', 'rose1224', '1224'],
};

export const STORAGE_KEYS = {
  expenses: 'alishan_2026_expenses_v1',
  directAdvances: 'alishan_2026_direct_v1',
  settledTransfers: 'alishan_2026_settled_v1',
  accomImported: 'alishan_2026_accom_imported_v1',
};

// ==================== 雲端同步（Firebase Realtime Database） ====================
// 設為 null 時為本機模式：資料只存在各自的瀏覽器。
// 填入 Firebase 專案的網頁設定後，所有裝置／成員會即時共用同一份資料（設定方式見 README）。
// 這組設定本來就會公開在網頁中，並非密碼；存取權限由 database.rules.json 控管。
export const FIREBASE_CONFIG = {
  apiKey: 'AIzaSyA6HY_yt-eMpauY1PXoUZ-pWzkb7NDJmEA',
  authDomain: 'venturing-into-alishan.firebaseapp.com',
  databaseURL: 'https://venturing-into-alishan-default-rtdb.asia-southeast1.firebasedatabase.app',
  projectId: 'venturing-into-alishan',
  storageBucket: 'venturing-into-alishan.firebasestorage.app',
  messagingSenderId: '305066295743',
  appId: '1:305066295743:web:32edd950ad8435b91be10a',
};

// 資料在雲端資料庫中的路徑（需與 database.rules.json 一致）
export const SYNC_PATH = 'trips/alishan-2026';

// 下拉選單選項：[value, label]
export const OPTIONS = {
  days: [
    ['Day 1', 'Day 1 (12/24 週四)'],
    ['Day 2', 'Day 2 (12/25 週五)'],
    ['Day 3', 'Day 3 (12/26 週六)'],
  ],
  categories: [
    ['吃飯', '🍜 吃飯'],
    ['購物', '🛍️ 購物'],
    ['交通', '🚗 交通'],
    ['住宿', '🏡 住宿'],
    ['活動/其他', '🌲 活動/其他'],
  ],
  methods: [
    ['現金', '💵 現金'],
    ['刷卡', '💳 刷卡'],
    ['線上付款', '📱 線上付款'],
  ],
};

export const CATEGORY_STYLES = {
  '吃飯':     { icon: '🍜', cls: 'bg-orange-50 text-orange-700 border-orange-200' },
  '購物':     { icon: '🛍️', cls: 'bg-pink-50 text-pink-700 border-pink-200' },
  '交通':     { icon: '🚗', cls: 'bg-sky-50 text-sky-700 border-sky-200' },
  '住宿':     { icon: '🏡', cls: 'bg-amber-50 text-amber-800 border-amber-200' },
  '活動/其他': { icon: '🌲', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
};

export const METHOD_STYLES = {
  '現金':    { icon: '💵', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  '刷卡':    { icon: '💳', cls: 'bg-blue-50 text-blue-700 border-blue-200' },
  '線上付款': { icon: '📱', cls: 'bg-purple-50 text-purple-700 border-purple-200' },
};

// 「一鍵匯入住宿費」會建立的記帳項目
export const ACCOMMODATION_ITEMS = [
  { day: 'Day 1', category: '住宿', title: '12/24 華納茵厝（四人房×2）', amount: 6000 },
  { day: 'Day 1', category: '吃飯', title: '12/24 華納茵厝加購烤肉（8人份）', amount: 3400 },
  { day: 'Day 2', category: '住宿', title: '12/25 嘉義包棟：美式鄉村宅（雙人房×4）', amount: 10185 },
];

// 首次開啟時的範例資料
export const SAMPLE_EXPENSES = [
  { id: 'exp-init-1', day: 'Day 1', category: '交通', title: '出發加油與國道過路費（範例）', amount: 1200, payerId: 'kang', method: '刷卡', participants: ALL_MEMBER_IDS },
  { id: 'exp-init-2', day: 'Day 1', category: '吃飯', title: '全聯採買烤肉飲料與零食（範例）', amount: 1680, payerId: 'moli', method: '線上付款', participants: ALL_MEMBER_IDS },
];

export const SAMPLE_DIRECT_ADVANCES = [
  { id: 'dir-init-1', payerId: 'rose', borrowerId: 'moli', amount: 100, note: '範例：買咖啡 Rose 先墊' },
  { id: 'dir-init-2', payerId: 'moli', borrowerId: 'rose', amount: 200, note: '範例：買伴手禮 茉莉先墊' },
];
