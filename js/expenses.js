// ==================== 每日記帳：新增 / 列表 / 編輯 / 刪除 ====================
import { MEMBERS } from './config.js';
import { state, save, newId } from './store.js';
import { requireUnlock } from './auth.js';
import {
  $, getMember, formatMoney, escapeHtml, memberBadge, categoryBadge, methodBadge,
  checkedValues, setAllChecked, showToast, openModal, closeModal,
} from './utils.js';

// ---------- 分攤對象勾選框 ----------
function participantCheckboxes(name, selected, labelClass) {
  return MEMBERS.map((m) => `
    <label class="${labelClass}">
      <input type="checkbox" name="${name}" value="${m.id}" ${selected.includes(m.id) ? 'checked' : ''}
             class="rounded text-alishan-forest focus:ring-alishan-pine" />
      <span>${m.emoji}</span>
      <span class="truncate">${m.name}</span>
    </label>`).join('');
}

export function renderAddParticipants() {
  $('add-participants-grid').innerHTML = participantCheckboxes(
    'add-participant',
    MEMBERS.map((m) => m.id),
    'flex items-center gap-2 p-2 rounded-xl bg-white border border-stone-200 cursor-pointer hover:border-alishan-pine transition select-none text-xs font-semibold text-stone-700',
  );
}

export function toggleParticipants(name, checked) {
  setAllChecked(name, checked);
  if (name === 'add-participant') updateSplitPreview();
}

export function updateSplitPreview() {
  const count = checkedValues('add-participant').length;
  const amount = parseFloat($('exp-amount').value) || 0;
  const preview = $('add-split-preview');

  if (count === 0) {
    preview.textContent = '(請至少選擇 1 位分攤對象)';
    preview.className = 'text-rose-600 font-semibold';
  } else if (amount > 0) {
    preview.textContent = `(共 ${count} 人平分，每人約 NT$ ${formatMoney(amount / count)})`;
    preview.className = 'text-alishan-pine font-semibold';
  } else {
    preview.textContent = `(已選 ${count} 人平分)`;
    preview.className = 'text-alishan-pine font-normal';
  }
}

// ---------- 新增 ----------
export function handleAddExpense(e) {
  e.preventDefault();
  const title = $('exp-title').value.trim();
  const amount = parseFloat($('exp-amount').value);
  const participants = checkedValues('add-participant');

  if (!title || !(amount > 0)) return showToast('請輸入有效的項目名稱與金額！', 'error');
  if (participants.length === 0) return showToast('請至少勾選 1 位分攤對象！', 'error');

  state.expenses.unshift({
    id: newId('exp'),
    day: $('exp-day').value,
    category: $('exp-category').value,
    title,
    amount,
    payerId: $('exp-payer').value,
    method: $('exp-method').value,
    participants,
  });
  save('expenses');

  $('exp-title').value = '';
  $('exp-amount').value = '';
  toggleParticipants('add-participant', true);
  renderExpensesList();
  showToast(`已新增「${title}」(NT$ ${formatMoney(amount)})`);
}

// ---------- 篩選與列表 ----------
export function setDayFilter(day) {
  state.dayFilter = day;
  document.querySelectorAll('.day-filter-btn').forEach((btn) => {
    btn.className = `day-filter-btn ${
      btn.dataset.day === day ? 'bg-alishan-forest text-white' : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
    }`;
  });
  renderExpensesList();
}

function getFilteredExpenses() {
  const category = $('filter-category').value;
  const method = $('filter-method').value;
  return state.expenses.filter((item) =>
    (state.dayFilter === 'ALL' || item.day === state.dayFilter) &&
    (category === 'ALL' || item.category === category) &&
    (method === 'ALL' || item.method === method));
}

function renderStats(list) {
  const sumBy = (method) => list.filter((i) => !method || i.method === method).reduce((s, i) => s + i.amount, 0);
  $('stat-filtered-total').textContent = `NT$ ${formatMoney(sumBy())}`;
  $('stat-cash-total').textContent = `NT$ ${formatMoney(sumBy('現金'))}`;
  $('stat-card-total').textContent = `NT$ ${formatMoney(sumBy('刷卡'))}`;
  $('stat-online-total').textContent = `NT$ ${formatMoney(sumBy('線上付款'))}`;
}

function participantsSummary(item) {
  const perShare = formatMoney(item.amount / item.participants.length);
  if (item.participants.length === MEMBERS.length) {
    return `<span class="text-xs text-stone-500 font-medium">全員 ${MEMBERS.length} 人平分（每人 NT$ ${perShare}）</span>`;
  }
  const chips = item.participants.map((pid) => {
    const m = getMember(pid);
    return `<span class="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[11px] font-medium ${m.bg} ${m.text}">${m.emoji}${m.name}</span>`;
  }).join('');
  return `<div class="flex flex-wrap items-center gap-1 mt-1">
      <span class="text-[11px] text-stone-500 mr-1">分攤 (${item.participants.length}人 · 每人 NT$ ${perShare})：</span>${chips}
    </div>`;
}

function actionButtons(id) {
  if (!state.unlocked.admin) {
    return `<button data-action="unlock-admin" title="需茉莉或Rose密碼解鎖修改"
              class="px-2.5 py-1.5 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-500 text-xs font-medium transition flex items-center gap-1">
              <span>🔒</span> <span>修改</span>
            </button>`;
  }
  return `<div class="flex items-center gap-1.5">
      <button data-action="edit-expense" data-id="${id}" class="px-2.5 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-semibold transition">✏️ 編輯</button>
      <button data-action="delete-expense" data-id="${id}" class="px-2.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-semibold transition">🗑️ 刪除</button>
    </div>`;
}

function expenseCard(item) {
  return `
    <div class="p-4 rounded-2xl border border-stone-200/80 bg-white hover:border-stone-300 transition flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div class="space-y-1.5">
        <div class="flex flex-wrap items-center gap-1.5">
          <span class="px-2 py-0.5 rounded-md bg-alishan-forest text-white text-[11px] font-bold">${item.day}</span>
          ${categoryBadge(item.category)}
          ${methodBadge(item.method)}
          <span class="font-bold text-stone-800 text-sm sm:text-base ml-0.5">${escapeHtml(item.title)}</span>
        </div>
        <div class="flex flex-wrap items-center gap-2 text-xs">
          <span class="text-stone-500">先墊付：</span>${memberBadge(item.payerId, { size: 'xs' })}
        </div>
        <div>${participantsSummary(item)}</div>
      </div>
      <div class="flex sm:flex-col items-center sm:items-end justify-between gap-2 pt-2 sm:pt-0 border-t sm:border-t-0 border-stone-100 shrink-0">
        <div class="text-lg sm:text-xl font-black text-stone-800">NT$ ${formatMoney(item.amount)}</div>
        ${actionButtons(item.id)}
      </div>
    </div>`;
}

const EMPTY_LIST = `
  <div class="text-center py-10 bg-stone-50 rounded-2xl border border-dashed border-stone-200">
    <div class="text-3xl mb-2">🍃</div>
    <div class="text-sm font-semibold text-stone-600">目前篩選條件下尚無消費紀錄</div>
    <div class="text-xs text-stone-400 mt-1">請從上方表單新增花費，或切換其他篩選天數</div>
  </div>`;

export function renderExpensesList() {
  const list = getFilteredExpenses();
  renderStats(list);
  $('expenses-list-container').innerHTML = list.length ? list.map(expenseCard).join('') : EMPTY_LIST;
}

// ---------- 編輯 / 刪除 ----------
const EDIT_FIELDS = { day: 'edit-day', category: 'edit-category', title: 'edit-title', amount: 'edit-amount', payerId: 'edit-payer', method: 'edit-method' };

export function openEditModal(id) {
  if (!requireUnlock('admin')) return;
  const item = state.expenses.find((e) => e.id === id);
  if (!item) return;

  $('edit-id').value = item.id;
  Object.entries(EDIT_FIELDS).forEach(([key, elId]) => ($(elId).value = item[key]));
  $('edit-participants-grid').innerHTML = participantCheckboxes(
    'edit-participant',
    item.participants,
    'flex items-center gap-1.5 p-2 rounded-xl bg-stone-50 border border-stone-200 cursor-pointer text-xs font-semibold',
  );
  openModal($('edit-modal'));
}

export const closeEditModal = () => closeModal($('edit-modal'));

export function saveEditedExpense(e) {
  e.preventDefault();
  if (!state.unlocked.admin) return;

  const idx = state.expenses.findIndex((item) => item.id === $('edit-id').value);
  if (idx === -1) return;

  const participants = checkedValues('edit-participant');
  if (participants.length === 0) return showToast('請至少勾選 1 位分攤對象！', 'error');

  const updated = { ...state.expenses[idx], participants };
  Object.entries(EDIT_FIELDS).forEach(([key, elId]) => (updated[key] = $(elId).value));
  updated.title = updated.title.trim();
  updated.amount = parseFloat(updated.amount);
  state.expenses[idx] = updated;

  save('expenses');
  closeEditModal();
  renderExpensesList();
  showToast('消費紀錄已成功更新！');
}

export function deleteExpense(id) {
  if (!requireUnlock('admin')) return;
  const target = state.expenses.find((e) => e.id === id);
  if (!target) return;
  state.expenses = state.expenses.filter((e) => e.id !== id);
  save('expenses');
  renderExpensesList();
  showToast(`已刪除「${target.title}」`, 'warning');
}
