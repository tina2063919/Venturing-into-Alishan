// ==================== 獨立分錢與結算 ====================
import { MEMBERS } from './config.js';
import { state, save, newId } from './store.js';
import { requireUnlock, updateLockUI } from './auth.js';
import { $, getMember, formatMoney, escapeHtml, memberBadge, round2, showToast, copyText } from './utils.js';

const EPS = 0.01;   // 視為 0 的金額誤差
const MIN_TRANSFER = 0.5; // 小於此金額不產生轉帳

const zeroMap = () => Object.fromEntries(MEMBERS.map((m) => [m.id, 0]));
const transferKey = (t) => `${t.from}->${t.to}:${Math.round(t.amount)}`;
const includeMainExpenses = () => $('include-main-expenses').checked;

// ---------- 計算 ----------

/** 每日記帳：每人各付款方式墊付金額、應攤金額與淨額 */
function computeLedger(expenses) {
  const stats = Object.fromEntries(MEMBERS.map((m) => [m.id, { paid: { 現金: 0, 刷卡: 0, 線上付款: 0 }, totalPaid: 0, totalShare: 0, net: 0 }]));

  expenses.forEach((exp) => {
    const payer = stats[exp.payerId];
    if (payer) {
      payer.totalPaid += exp.amount;
      if (exp.method in payer.paid) payer.paid[exp.method] += exp.amount;
    }
    const share = exp.amount / exp.participants.length;
    exp.participants.forEach((pid) => stats[pid] && (stats[pid].totalShare += share));
  });

  Object.values(stats).forEach((s) => (s.net = s.totalPaid - s.totalShare));
  return stats;
}

/** 獨立墊付：每人淨額，以及兩兩互墊的對沖結果 */
function computeDirectAdvances(entries) {
  const net = zeroMap();
  const pairs = {};

  entries.forEach(({ payerId, borrowerId, amount }) => {
    net[payerId] += amount;
    net[borrowerId] -= amount;

    const [idA, idB] = [payerId, borrowerId].sort();
    const pair = (pairs[`${idA}|${idB}`] ??= { idA, idB, aPaidForB: 0, bPaidForA: 0 });
    if (payerId === idA) pair.aPaidForB += amount;
    else pair.bPaidForA += amount;
  });

  return { net, pairs: Object.values(pairs) };
}

/** 貪婪法債務簡化：最大債務人優先付給最大債權人 */
function simplifyDebts(nets) {
  const debtors = nets.filter((n) => n.net < -MIN_TRANSFER).map((n) => ({ id: n.id, amount: -n.net }));
  const creditors = nets.filter((n) => n.net > MIN_TRANSFER).map((n) => ({ id: n.id, amount: n.net }));
  debtors.sort((a, b) => b.amount - a.amount);
  creditors.sort((a, b) => b.amount - a.amount);

  const transfers = [];
  let i = 0, j = 0;
  while (i < debtors.length && j < creditors.length) {
    const d = debtors[i], c = creditors[j];
    const pay = Math.min(d.amount, c.amount);
    if (pay > MIN_TRANSFER) transfers.push({ from: d.id, to: c.id, amount: round2(pay) });
    d.amount -= pay;
    c.amount -= pay;
    if (d.amount < MIN_TRANSFER) i++;
    if (c.amount < MIN_TRANSFER) j++;
  }
  return transfers;
}

function computeSettlement() {
  const expenses = includeMainExpenses() ? state.expenses : [];
  const ledger = computeLedger(expenses);
  const direct = computeDirectAdvances(state.directAdvances);
  const finalNets = MEMBERS.map((m) => ({ id: m.id, net: round2(ledger[m.id].net + direct.net[m.id]) }));
  return {
    expenseTotal: expenses.reduce((s, e) => s + e.amount, 0),
    ledger,
    pairs: direct.pairs,
    finalNets,
    transfers: simplifyDebts(finalNets),
  };
}

// ---------- 渲染 ----------
const signClass = (n, pos, neg, zero) => (n > EPS ? pos : n < -EPS ? neg : zero);

function renderLedgerTable(ledger) {
  const money = (v) => `NT$ ${formatMoney(v)}`;
  $('ledger-summary-tbody').innerHTML = MEMBERS.map((m) => {
    const s = ledger[m.id];
    const netClass = signClass(s.net, 'text-emerald-700 font-bold', 'text-rose-600 font-bold', 'text-stone-400');
    return `
      <tr class="hover:bg-stone-50/80 transition">
        <td class="py-2.5 px-3">${memberBadge(m.id)}</td>
        <td class="py-2.5 px-3 text-right text-stone-600">${money(s.paid['現金'])}</td>
        <td class="py-2.5 px-3 text-right text-stone-600">${money(s.paid['刷卡'])}</td>
        <td class="py-2.5 px-3 text-right text-stone-600">${money(s.paid['線上付款'])}</td>
        <td class="py-2.5 px-3 text-right font-semibold text-stone-800">${money(s.totalPaid)}</td>
        <td class="py-2.5 px-3 text-right text-stone-600">${money(s.totalShare)}</td>
        <td class="py-2.5 px-3 text-right ${netClass}">${s.net > EPS ? '+' : ''}${money(s.net)}</td>
      </tr>`;
  }).join('');
}

function renderDirectEntries() {
  const entries = state.directAdvances;
  $('direct-entries-count').textContent = `${entries.length} 筆`;

  if (entries.length === 0) {
    $('direct-entries-list').innerHTML = '<div class="p-6 text-center text-xs text-stone-400">尚無獨立墊付算式</div>';
    return;
  }

  $('direct-entries-list').innerHTML = entries.map((entry) => `
    <div class="p-3 flex items-center justify-between gap-2 text-xs">
      <div class="space-y-1">
        <div class="flex flex-wrap items-center gap-1.5">
          ${memberBadge(entry.payerId, { size: 'xs' })}
          <span class="text-stone-400 font-bold">先幫</span>
          ${memberBadge(entry.borrowerId, { size: 'xs' })}
          <span class="text-stone-600 font-bold">墊付 NT$ ${formatMoney(entry.amount)}</span>
        </div>
        <div class="text-stone-500 pl-1">備註：${escapeHtml(entry.note)}</div>
      </div>
      ${state.unlocked.settlement
        ? `<button data-action="delete-direct" data-id="${entry.id}" class="text-rose-500 hover:text-rose-700 text-xs font-bold px-2 py-1 rounded hover:bg-rose-50">✕</button>`
        : ''}
    </div>`).join('');
}

function renderPairwiseOffsets(pairs) {
  if (pairs.length === 0) {
    $('pairwise-offset-list').innerHTML = '<div class="p-6 text-center text-xs text-emerald-700/70">新增獨立算式後，此處將自動顯示互抵結果</div>';
    return;
  }

  $('pairwise-offset-list').innerHTML = pairs.map(({ idA, idB, aPaidForB, bPaidForA }) => {
    const a = getMember(idA), b = getMember(idB);
    const diff = aPaidForB - bPaidForA;
    const [debtor, creditor] = diff > 0 ? [idB, idA] : [idA, idB];
    const result = Math.abs(diff) < EPS
      ? '<span class="text-emerald-700 font-bold">✨ 雙方互墊完全抵銷（NT$ 0）</span>'
      : `${memberBadge(debtor, { size: 'xs' })} <span class="font-bold text-rose-700">➔ 需給</span> ${memberBadge(creditor, { size: 'xs' })}
         <span class="font-black text-stone-900">NT$ ${formatMoney(Math.abs(diff))}</span>`;

    return `
      <div class="p-3 rounded-xl bg-white border border-emerald-200/80 space-y-1.5 text-xs">
        <div class="text-stone-500 flex flex-wrap items-center gap-1">
          <span>算式：</span>
          <span>${a.emoji}${a.name}幫${b.name}墊 <b>${formatMoney(aPaidForB)}</b></span>
          <span>vs</span>
          <span>${b.emoji}${b.name}幫${a.name}墊 <b>${formatMoney(bPaidForA)}</b></span>
        </div>
        <div class="pt-1 border-t border-stone-100 flex flex-wrap items-center gap-1.5">
          <span class="text-emerald-800 font-semibold">抵銷後：</span>${result}
        </div>
      </div>`;
  }).join('');
}

function renderNetGrid(finalNets) {
  $('combined-net-grid').innerHTML = finalNets.map(({ id, net }) => {
    const m = getMember(id);
    return `
      <div class="p-3 rounded-xl border text-center ${signClass(net, 'bg-emerald-50/80 border-emerald-200', 'bg-rose-50/80 border-rose-200', 'bg-stone-50 border-stone-200')}">
        <div class="text-lg mb-0.5">${m.emoji}</div>
        <div class="text-xs font-bold text-stone-800">${m.name}</div>
        <div class="text-[10px] text-stone-500 mt-0.5">${signClass(net, '應收回', '應支付', '已平衡')}</div>
        <div class="text-xs sm:text-sm font-black mt-0.5 ${signClass(net, 'text-emerald-700', 'text-rose-700', 'text-stone-500')}">
          ${net > EPS ? '+' : ''}${formatMoney(net)}
        </div>
      </div>`;
  }).join('');
}

function renderTransfers(transfers) {
  $('transfer-count-label').textContent = `共 ${transfers.length} 筆轉帳`;

  if (transfers.length === 0) {
    $('final-transfers-list').innerHTML = `
      <div class="col-span-full p-6 rounded-2xl bg-emerald-50/60 border border-emerald-200 text-center">
        <div class="text-2xl mb-1">🎉</div>
        <div class="text-sm font-bold text-emerald-900">目前所有帳目皆已平衡，無須額外轉帳！</div>
      </div>`;
    return;
  }

  $('final-transfers-list').innerHTML = transfers.map((t) => {
    const key = transferKey(t);
    const done = !!state.settledTransfers[key];
    return `
      <div class="p-4 rounded-2xl border flex items-center justify-between gap-3 transition ${done ? 'bg-stone-100/80 border-stone-200 opacity-70' : 'bg-white border-stone-200'}">
        <div class="flex flex-wrap items-center gap-2">
          ${memberBadge(t.from)}
          <span class="text-xs font-bold text-stone-400">➔ 轉給</span>
          ${memberBadge(t.to)}
        </div>
        <div class="flex items-center gap-3">
          <div class="text-base sm:text-lg font-black ${done ? 'line-through text-stone-400' : 'text-alishan-forest'}">NT$ ${formatMoney(t.amount)}</div>
          <label class="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-xs font-semibold cursor-pointer select-none ${done ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-stone-50 text-stone-600 border-stone-200'}">
            <input type="checkbox" data-action="toggle-settled" data-key="${key}" ${done ? 'checked' : ''} class="rounded text-emerald-600 focus:ring-0" />
            <span>${done ? '已結清' : '標記結清'}</span>
          </label>
        </div>
      </div>`;
  }).join('');
}

export function renderSettlementPage() {
  updateLockUI();
  const { ledger, pairs, finalNets, transfers } = computeSettlement();
  renderLedgerTable(ledger);
  renderDirectEntries();
  renderPairwiseOffsets(pairs);
  renderNetGrid(finalNets);
  renderTransfers(transfers);
}

// ---------- 操作 ----------
export function handleAddDirectAdvance(e) {
  e.preventDefault();
  if (!requireUnlock('settlement')) return;

  const payerId = $('dir-payer').value;
  const borrowerId = $('dir-borrower').value;
  const amount = parseFloat($('dir-amount').value);
  const note = $('dir-note').value.trim();

  if (payerId === borrowerId) return showToast('墊付人與被墊付人不能是同一人！', 'error');
  if (!(amount > 0) || !note) return showToast('請輸入正確金額與項目說明！', 'error');

  state.directAdvances.unshift({ id: newId('dir'), payerId, borrowerId, amount, note });
  save('directAdvances');
  $('dir-amount').value = '';
  $('dir-note').value = '';
  renderSettlementPage();
  showToast('已加入獨立墊付算式並完成即時對沖！');
}

export function deleteDirectAdvance(id) {
  if (!requireUnlock('settlement')) return;
  state.directAdvances = state.directAdvances.filter((d) => d.id !== id);
  save('directAdvances');
  renderSettlementPage();
  showToast('已移除該筆獨立墊付算式', 'warning');
}

export function toggleTransferSettled(key) {
  if (!requireUnlock('settlement')) return renderSettlementPage(); // 還原勾選狀態
  state.settledTransfers[key] = !state.settledTransfers[key];
  save('settledTransfers');
  renderSettlementPage();
}

export async function copySettlementSummary() {
  const { expenseTotal, transfers } = computeSettlement();
  const line = '────────────────────';
  const transferLines = transfers.length
    ? transfers.map((t, i) => {
        const from = getMember(t.from), to = getMember(t.to);
        const done = state.settledTransfers[transferKey(t)] ? ' ✅(已結清)' : '';
        return `${i + 1}. ${from.emoji}${from.name} ➔ 轉給 ${to.emoji}${to.name}：NT$ ${formatMoney(t.amount)}${done}`;
      })
    : ['🎉 所有帳目皆已平衡，無須轉帳！'];

  const text = [
    '🌲【勇闖阿里山 12/24-12/26 分帳結算明細】🌲',
    ...(includeMainExpenses() ? [`📊 每日記帳總支出：NT$ ${formatMoney(expenseTotal)}`] : []),
    line,
    '💸 最終轉帳建議清單：',
    ...transferLines,
    line,
    '（由勇闖阿里山旅遊分帳系統自動計算）',
  ].join('\n');

  if (await copyText(text)) showToast('已複製結算明細文字，可直接貼到 LINE 群組！');
  else showToast('複製失敗，請手動選取複製', 'error');
}
