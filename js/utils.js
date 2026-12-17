// ==================== 共用工具函式 ====================
import { MEMBERS, CATEGORY_STYLES, METHOD_STYLES } from './config.js';

export const $ = (id) => document.getElementById(id);

export const show = (el, visible = true) => el.classList.toggle('hidden', !visible);

export const getMember = (id) => MEMBERS.find((m) => m.id === id) || MEMBERS[0];

export const round2 = (num) => Math.round(num * 100) / 100;

export function formatMoney(num) {
  const val = round2(num);
  return val.toLocaleString('zh-TW', {
    minimumFractionDigits: Number.isInteger(val) ? 0 : 2,
    maximumFractionDigits: 2,
  });
}

export function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

export const checkedValues = (name) =>
  [...document.querySelectorAll(`input[name="${name}"]:checked`)].map((cb) => cb.value);

export const setAllChecked = (name, checked) =>
  document.querySelectorAll(`input[name="${name}"]`).forEach((cb) => (cb.checked = checked));

/** 成員彩色徽章 */
export function memberBadge(id, { alias = false, size = 'sm' } = {}) {
  const m = getMember(id);
  const padding = size === 'xs' ? 'px-2 py-0.5' : 'px-2.5 py-1';
  return `<span class="inline-flex items-center gap-1 rounded-full font-semibold border text-xs ${m.bg} ${m.text} ${m.border} ${padding}">
    <span>${m.emoji}</span><span>${alias ? m.alias : m.name}</span>
  </span>`;
}

function tagBadge(styles, key, fallbackIcon = '') {
  const s = styles[key] || { icon: fallbackIcon, cls: 'bg-stone-100 text-stone-700' };
  return `<span class="px-2 py-0.5 rounded-lg text-[11px] font-semibold border ${s.cls}">${s.icon} ${key}</span>`;
}

export const categoryBadge = (cat) => tagBadge(CATEGORY_STYLES, cat, '📌');
export const methodBadge = (method) => tagBadge(METHOD_STYLES, method);

/** 以 [value, label] 陣列填入 <select> */
export function fillSelect(select, options, allLabel) {
  const all = allLabel ? [['ALL', allLabel]] : [];
  select.innerHTML = [...all, ...options]
    .map(([value, label]) => `<option value="${value}">${label}</option>`)
    .join('');
}

const TOAST_STYLES = {
  success: { icon: '✅', cls: 'bg-alishan-forest' },
  warning: { icon: '🔔', cls: 'bg-amber-600' },
  error: { icon: '⚠️', cls: 'bg-rose-600' },
};

export function showToast(message, type = 'success') {
  const { icon, cls } = TOAST_STYLES[type];
  const toast = document.createElement('div');
  toast.className = `${cls} text-white px-4 py-3 rounded-xl shadow-lg text-sm font-medium flex items-center gap-2 pointer-events-auto transition-all duration-300`;
  toast.innerHTML = `<span>${icon}</span><span>${escapeHtml(message)}</span>`;
  $('toast-container').appendChild(toast);
  setTimeout(() => {
    toast.classList.add('opacity-0', '-translate-y-2');
    setTimeout(() => toast.remove(), 300);
  }, 2800);
}

export function openModal(modal) {
  modal.classList.remove('hidden');
  modal.classList.add('flex');
}

export function closeModal(modal) {
  modal.classList.add('hidden');
  modal.classList.remove('flex');
}

/** 複製文字到剪貼簿（優先使用 Clipboard API，失敗時退回 execCommand） */
export async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.cssText = 'position:fixed;opacity:0';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    textarea.remove();
    return ok;
  }
}
