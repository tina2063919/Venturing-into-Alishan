// ==================== 進入點：初始化、分頁切換、事件綁定 ====================
import { MEMBERS, OPTIONS } from './config.js';
import { loadState } from './store.js';
import { $, show, fillSelect } from './utils.js';
import { openPasswordModal, closePasswordModal, handlePasswordSubmit, setUnlocked, updateLockUI } from './auth.js';
import { renderHeaderMembers, renderRoomAssignments, updateAccomImportButton, importAccommodationExpenses } from './overview.js';
import {
  renderAddParticipants, toggleParticipants, updateSplitPreview, handleAddExpense, setDayFilter,
  renderExpensesList, openEditModal, closeEditModal, saveEditedExpense, deleteExpense,
} from './expenses.js';
import {
  renderSettlementPage, handleAddDirectAdvance, deleteDirectAdvance, toggleTransferSettled, copySettlementSummary,
} from './settlement.js';

const TABS = ['overview', 'expenses', 'settlement'];

function switchTab(tab, { scroll = true } = {}) {
  TABS.forEach((t) => {
    const active = t === tab;
    show($(`page-${t}`), active);

    const desk = $(`nav-desktop-${t}`);
    desk.classList.toggle('tab-active', active);
    desk.classList.toggle('text-emerald-100', !active);
    desk.classList.toggle('hover:bg-white/10', !active);

    const mob = $(`nav-mobile-${t}`);
    ['bg-alishan-forest', 'text-white'].forEach((c) => mob.classList.toggle(c, active));
    ['text-stone-600', 'hover:bg-stone-100'].forEach((c) => mob.classList.toggle(c, !active));
  });

  if (tab === 'expenses') renderExpensesList();
  if (tab === 'settlement') renderSettlementPage();
  if (scroll) window.scrollTo({ top: 0, behavior: 'smooth' });
}

/** 以 data-options / data-all 屬性填入選單；成員選單用 data-options="members" */
function populateSelects() {
  const memberOptions = MEMBERS.map((m) => [m.id, `${m.emoji} ${m.name}`]);
  document.querySelectorAll('select[data-options]').forEach((select) => {
    const key = select.dataset.options;
    fillSelect(select, key === 'members' ? memberOptions : OPTIONS[key], select.dataset.all);
    if (select.dataset.default) select.value = select.dataset.default;
  });
}

// 所有 [data-action] 元素的點擊處理（含動態產生的按鈕）
const CLICK_ACTIONS = {
  'switch-tab': (el) => switchTab(el.dataset.tab),
  'unlock-admin': () => openPasswordModal('admin'),
  'lock-admin': () => setUnlocked('admin', false),
  'unlock-settlement': () => openPasswordModal('settlement'),
  'lock-settlement': () => setUnlocked('settlement', false),
  'close-password': closePasswordModal,
  'import-accom': importAccommodationExpenses,
  'select-participants': (el) => toggleParticipants(el.dataset.name, el.dataset.checked === 'true'),
  'day-filter': (el) => setDayFilter(el.dataset.day),
  'edit-expense': (el) => openEditModal(el.dataset.id),
  'delete-expense': (el) => deleteExpense(el.dataset.id),
  'close-edit': closeEditModal,
  'delete-direct': (el) => deleteDirectAdvance(el.dataset.id),
  'copy-summary': copySettlementSummary,
};

function bindEvents() {
  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-action]');
    if (el && el.type !== 'checkbox') CLICK_ACTIONS[el.dataset.action]?.(el);
  });

  document.addEventListener('change', (e) => {
    const el = e.target;
    if (el.dataset.action === 'toggle-settled') toggleTransferSettled(el.dataset.key);
    if (el.name === 'add-participant') updateSplitPreview();
  });

  $('password-form').addEventListener('submit', handlePasswordSubmit);
  $('add-expense-form').addEventListener('submit', handleAddExpense);
  $('edit-expense-form').addEventListener('submit', saveEditedExpense);
  $('direct-advance-form').addEventListener('submit', handleAddDirectAdvance);

  $('exp-amount').addEventListener('input', updateSplitPreview);
  $('filter-category').addEventListener('change', renderExpensesList);
  $('filter-method').addEventListener('change', renderExpensesList);
  $('include-main-expenses').addEventListener('change', renderSettlementPage);

  document.addEventListener('auth:change', () => {
    renderExpensesList();
    renderSettlementPage();
  });
}

function init() {
  loadState();
  populateSelects();
  renderHeaderMembers();
  renderRoomAssignments();
  renderAddParticipants();
  updateAccomImportButton();
  updateLockUI();
  renderExpensesList();
  renderSettlementPage();
  switchTab('overview', { scroll: false });
  bindEvents();
}

init();
