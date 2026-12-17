// ==================== 密碼權限控管 ====================
// 解鎖狀態改變時會發出 `auth:change` 事件，由 main.js 統一重新渲染。
import { PASSWORDS } from './config.js';
import { state } from './store.js';
import { $, show, showToast, openModal, closeModal } from './utils.js';

const MODAL_TEXT = {
  admin: {
    title: '茉莉 / Rose 管理員解鎖',
    subtitle: '解鎖後可對已建立的記帳進行二次編輯或刪除',
    unlocked: '已解鎖茉莉 / Rose 二次修改權限！',
    locked: '已重新鎖定二次修改權限',
  },
  settlement: {
    title: '分錢與結算頁面密碼驗證',
    subtitle: '解鎖後可修改獨立墊付算式與勾選結清狀態',
    unlocked: '已解鎖獨立分錢與結算編輯權限！',
    locked: '分錢頁面已切換回唯讀模式',
  },
};

let modalTarget = null;

export function openPasswordModal(target) {
  modalTarget = target;
  $('modal-title').textContent = MODAL_TEXT[target].title;
  $('modal-subtitle').textContent = MODAL_TEXT[target].subtitle;
  $('password-input').value = '';
  show($('password-error'), false);
  openModal($('password-modal'));
  setTimeout(() => $('password-input').focus(), 100);
}

export function closePasswordModal() {
  closeModal($('password-modal'));
  modalTarget = null;
}

export function handlePasswordSubmit(e) {
  e.preventDefault();
  const input = $('password-input');
  if (!PASSWORDS[modalTarget]?.includes(input.value.trim())) {
    show($('password-error'));
    input.select();
    return;
  }
  setUnlocked(modalTarget, true);
  closePasswordModal();
}

export function setUnlocked(target, unlocked) {
  state.unlocked[target] = unlocked;
  updateLockUI();
  showToast(MODAL_TEXT[target][unlocked ? 'unlocked' : 'locked'], unlocked ? 'success' : 'warning');
  document.dispatchEvent(new CustomEvent('auth:change'));
}

/** 若未解鎖則開啟密碼視窗並回傳 false */
export function requireUnlock(target) {
  if (state.unlocked[target]) return true;
  openPasswordModal(target);
  return false;
}

export function updateLockUI() {
  const { admin, settlement } = state.unlocked;

  // 每日記帳：管理員狀態
  $('admin-status-icon').textContent = admin ? '🔓' : '🔒';
  $('admin-status-icon').className = `w-10 h-10 rounded-xl flex items-center justify-center text-lg shrink-0 ${
    admin ? 'bg-rose-100 text-rose-700' : 'bg-stone-100 text-stone-600'
  }`;
  $('admin-status-badge').textContent = admin ? '管理員已解鎖（可編輯/刪除）' : '全員可新增（修改需茉莉/Rose解鎖）';
  $('admin-status-badge').className = `px-2.5 py-0.5 rounded-full text-xs font-semibold ${
    admin ? 'bg-rose-100 text-rose-800' : 'bg-emerald-100 text-emerald-800'
  }`;
  show($('btn-admin-unlock'), !admin);
  show($('btn-admin-lock'), admin);

  // 分錢結算頁面
  $('settle-lock-icon').textContent = settlement ? '🔓' : '🔐';
  $('settle-status-badge').textContent = settlement ? '已解鎖編輯模式' : '目前為唯讀檢視模式';
  $('settle-status-badge').className = `px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
    settlement ? 'bg-emerald-500/20 text-emerald-200 border-emerald-400/40' : 'bg-amber-500/20 text-amber-200 border-amber-400/30'
  }`;
  show($('btn-settle-unlock'), !settlement);
  show($('btn-settle-lock'), settlement);
  $('direct-edit-hint').textContent = settlement ? '🔓 已解鎖：可直接新增或刪除獨立墊付算式' : '🔒 解鎖分錢密碼後可新增/刪除獨立算式';
  $('direct-edit-hint').className = `text-xs font-semibold px-3 py-1.5 rounded-xl border ${
    settlement ? 'text-emerald-700 bg-emerald-50 border-emerald-200' : 'text-amber-700 bg-amber-50 border-amber-200'
  }`;
  document.querySelectorAll('.settle-editable').forEach((el) => (el.disabled = !settlement));
}
