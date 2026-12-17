// ==================== 行程與住宿總覽 ====================
import { MEMBERS, ALL_MEMBER_IDS, ACCOMMODATION_ITEMS } from './config.js';
import { state, commit, newId } from './store.js';
import { $, memberBadge, formatMoney, showToast } from './utils.js';

export function renderHeaderMembers() {
  $('header-members-bar').innerHTML = MEMBERS.map((m) => memberBadge(m.id)).join('');
}

/** 將 <div data-members="a,b,c" [data-alias]> 渲染成成員徽章 */
export function renderRoomAssignments() {
  document.querySelectorAll('[data-members]').forEach((el) => {
    const alias = el.hasAttribute('data-alias');
    el.innerHTML = el.dataset.members
      .split(',')
      .map((id) => memberBadge(id.trim(), { alias }))
      .join('');
  });
}

export function updateAccomImportButton() {
  if (!state.accomImported) return;
  const btn = $('btn-import-accom');
  btn.innerHTML = '<span>✅</span> 已匯入住宿費（可再次補匯）';
  btn.classList.replace('bg-alishan-forest', 'bg-emerald-700');
  btn.classList.replace('hover:bg-alishan-pine', 'hover:bg-emerald-800');
}

export function importAccommodationExpenses() {
  const payerId = $('accom-payer-select').value;
  const method = $('accom-method-select').value;

  const now = Date.now();
  const items = ACCOMMODATION_ITEMS.map((item, i) => ({
    ...item,
    id: newId('exp-accom'),
    createdAt: now - i, // 保持清單中的原始順序
    payerId,
    method,
    participants: [...ALL_MEMBER_IDS],
  }));
  const total = items.reduce((sum, item) => sum + item.amount, 0);

  commit({
    ...Object.fromEntries(items.map((item) => [`expenses/${item.id}`, item])),
    accomImported: true,
  });
  showToast(`已成功將 ${items.length} 筆住宿與烤肉費用（共 NT$ ${formatMoney(total)}）匯入每日記帳！`);
}
