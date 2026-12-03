const SUPABASE_URL = 'https://ckkkllxqehedwweederg.supabase.co';
const SUPABASE_KEY = 'sb_publishable_Aqpy1EJdYHGaNsXyCuiXxg_U9dAFeP4';

const statusEl = document.getElementById('status');
let db;
let allExpenses = [];
let currentFilteredExpenses = [];
let editingId = null;


try {
  if (!window.supabase) {
    throw new Error('Supabase library failed to load. Check internet or CDN link.');
  }
  db = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
} catch (err) {
  statusEl.style.color = '#ff3b30';
  statusEl.textContent = '● Init Error: ' + err.message;
}

const CATEGORY_META = {
  Food:       { icon: '🍔', color: '#FF9500' },
  Transport:  { icon: '🚕', color: '#007AFF' },
  Shopping:   { icon: '🛍️', color: '#AF52DE' },
  Bills:      { icon: '💡', color: '#FFCC00' },
  EMI:        { icon: '💳', color: '#FF3B30' },
  Insurance:  { icon: '🏥', color: '#5AC8FA' },
  Gift:       { icon: '🎁', color: '#FF2D55' },
  Investment: { icon: '💰💚', color: '#34C759' },
  Other:      { icon: '📦', color: '#8E8E93' }
};

async function fetchExpenses() {
  if (!db) return;
  try {
    const { data, error } = await db
      .from('expenses')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw error;

    statusEl.style.color = '#34c759';
    statusEl.textContent = '● Connected to Cloud';
    allExpenses = data || [];
    populateMonthDropdown(allExpenses);
    applyFiltersAndRender();
  } catch (err) {
    statusEl.style.color = '#ff3b30';
    statusEl.textContent = '● Error: ' + (err.message || JSON.stringify(err));
  }
}

async function addExpense() {
  const titleInput = document.getElementById('title');
  const amountInput = document.getElementById('amount');
  const categoryInput = document.getElementById('category');
  const addBtn = document.getElementById('addBtn');

  const title = titleInput.value.trim();
  const amount = parseFloat(amountInput.value);
  const category = categoryInput.value;

  if (!title || isNaN(amount) || amount <= 0) {
    alert('Please enter a valid item name and amount.');
    return;
  }

  addBtn.disabled = true;
  addBtn.textContent = editingId ? 'Updating...' : 'Saving...';

  let error;
  if (editingId) {
    const res = await db
      .from('expenses')
      .update({ title, amount, category })
      .eq('id', editingId);
    error = res.error;
  } else {
    const res = await db
      .from('expenses')
      .insert([{ title, amount, category }]);
    error = res.error;
  }

  addBtn.disabled = false;

  if (error) {
    addBtn.textContent = editingId ? 'Update Expense' : 'Add Expense';
    alert('Error saving expense: ' + error.message);
  } else {
    cancelEdit();
    fetchExpenses();
  }
}

function startEdit(id) {
  const item = allExpenses.find((exp) => String(exp.id) === String(id));
  if (!item) return;

  editingId = item.id;
  document.getElementById('title').value = item.title;
  document.getElementById('amount').value = item.amount;
  document.getElementById('category').value = item.category || 'Other';

  const addBtn = document.getElementById('addBtn');
  addBtn.textContent = 'Update Expense';
  addBtn.style.background = '#ff9500';
  document.getElementById('cancelEditBtn').style.display = 'block';

  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function cancelEdit() {
  editingId = null;
  document.getElementById('title').value = '';
  document.getElementById('amount').value = '';
  document.getElementById('category').value = 'Food';

  const addBtn = document.getElementById('addBtn');
  addBtn.textContent = 'Add Expense';
  addBtn.style.background = 'var(--primary)';
  document.getElementById('cancelEditBtn').style.display = 'none';
}


async function deleteExpense(id) {
  if (!confirm('Delete this expense?')) return;

  const { error } = await db
    .from('expenses')
    .delete()
    .eq('id', id);

  if (error) {
    alert('Error deleting expense: ' + error.message);
  } else {
    fetchExpenses();
  }
}

function populateMonthDropdown(data) {
  const select = document.getElementById('monthFilter');
  const currentVal = select.value;
  const monthSet = new Map();

  data.forEach((item) => {
    const d = new Date(item.created_at);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const label = d.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
    monthSet.set(key, label);
  });

  select.innerHTML = '<option value="ALL">📅 All Months</option>';
  monthSet.forEach((label, key) => {
    select.innerHTML += `<option value="${key}">📅 ${label}</option>`;
  });

  if ([...monthSet.keys()].includes(currentVal)) {
    select.value = currentVal;
  }
}

function onMonthChange() {
  const monthVal = document.getElementById('monthFilter').value;
  if (monthVal !== 'ALL') {
    document.getElementById('fromDate').value = '';
    document.getElementById('toDate').value = '';
  }
  applyFiltersAndRender();
}

function onDateRangeChange() {
  const fromVal = document.getElementById('fromDate').value;
  const toVal = document.getElementById('toDate').value;
  if (fromVal || toVal) {
    document.getElementById('monthFilter').value = 'ALL';
  }
  applyFiltersAndRender();
}

function resetFilters() {
  document.getElementById('monthFilter').value = 'ALL';
  document.getElementById('fromDate').value = '';
  document.getElementById('toDate').value = '';
  applyFiltersAndRender();
}

function applyFiltersAndRender() {
  const monthVal = document.getElementById('monthFilter').value;
  const fromVal = document.getElementById('fromDate').value;
  const toVal = document.getElementById('toDate').value;
  const totalLabel = document.getElementById('totalLabel');

  let filtered = allExpenses.filter((item) => {
    const d = new Date(item.created_at);
    const itemMonth = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;

    if (monthVal !== 'ALL' && itemMonth !== monthVal) return false;

    if (fromVal) {
      const fromStart = new Date(fromVal + 'T00:00:00');
      if (d < fromStart) return false;
    }
    if (toVal) {
      const toEnd = new Date(toVal + 'T23:59:59');
      if (d > toEnd) return false;
    }
    return true;
  });
  currentFilteredExpenses = filtered;

  if (monthVal !== 'ALL') {
    const monthText = document.getElementById('monthFilter').selectedOptions[0].text.replace('📅 ', '');
    totalLabel.textContent = `Total Spent (${monthText})`;
  } else if (fromVal || toVal) {
    totalLabel.textContent = 'Total Spent (Custom Range)';
  } else {
    totalLabel.textContent = 'Total Spent (All Time)';
  }

  const total = filtered.reduce((sum, item) => sum + Number(item.amount), 0);
  document.getElementById('total').textContent = '₹' + total.toLocaleString('en-IN', { maximumFractionDigits: 2 });

  renderChart(filtered, total);
  renderList(filtered);
}

function renderChart(items, total) {
  const chartCard = document.getElementById('chartCard');
  const pieChart = document.getElementById('pieChart');
  const pieLegend = document.getElementById('pieLegend');

  if (items.length === 0 || total <= 0) {
    chartCard.style.display = 'none';
    return;
  }

  chartCard.style.display = 'block';
  const totalsByCat = {};

  items.forEach((item) => {
    const cat = item.category || 'Other';
    totalsByCat[cat] = (totalsByCat[cat] || 0) + Number(item.amount);
  });

  const sortedCats = Object.entries(totalsByCat).sort((a, b) => b[1] - a[1]);

  let gradientParts = [];
  let cumulativePercent = 0;
  pieLegend.innerHTML = '';

  sortedCats.forEach(([cat, amount]) => {
    const meta = CATEGORY_META[cat] || CATEGORY_META.Other;
    const pct = (amount / total) * 100;
    const start = cumulativePercent;
    const end = cumulativePercent + pct;
    cumulativePercent = end;

    gradientParts.push(`${meta.color} ${start}% ${end}%`);

    pieLegend.innerHTML += `
      <div class="legend-row">
        <div class="legend-left">
          <span class="dot" style="background:${meta.color}"></span>
          <span>${meta.icon} ${cat}</span>
        </div>
        <strong>${pct.toFixed(1)}% (₹${amount.toLocaleString('en-IN')})</strong>
      </div>
    `;
  });

  pieChart.style.background = `conic-gradient(${gradientParts.join(', ')})`;
}

function renderList(items) {
  const listEl = document.getElementById('list');

  if (items.length === 0) {
    listEl.innerHTML = '<p style="text-align:center; color:var(--sub); margin:8px 0;">No expenses found for this selection.</p>';
    return;
  }

  listEl.innerHTML = items.map((item) => {
    const meta = CATEGORY_META[item.category] || CATEGORY_META.Other;
    const dateStr = new Date(item.created_at).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    });

    return `
      <div class="item">
        <div>
          <strong>${meta.icon} ${escapeHTML(item.title)}</strong>
          <div style="font-size:12px; color:var(--sub); margin-top:3px;">
            ${item.category} • ${dateStr}
          </div>
        </div>
        <div style="display:flex; align-items:center;">
          <strong>₹${Number(item.amount).toLocaleString('en-IN')}</strong>
          <button class="edit-btn" onclick="startEdit('${item.id}')">✎</button>
          <button class="del" onclick="deleteExpense('${item.id}')">✕</button>
        </div>
      </div>
    `;
  }).join('');
}


function escapeHTML(str) {
  return str.replace(/[&<>'"]/g, (tag) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    "'": '&#39;',
    '"': '&quot;'
  }[tag]));
}

fetchExpenses();
function exportToCSV() {
  if (!currentFilteredExpenses || currentFilteredExpenses.length === 0) {
    alert('No expenses available to export for the current filter.');
    return;
  }

  const headers = ['Date', 'Title', 'Category', 'Amount (INR)'];
  const rows = currentFilteredExpenses.map((item) => {
    const dateStr = new Date(item.created_at).toLocaleDateString('en-IN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    });
    const safeTitle = `"${String(item.title || '').replace(/"/g, '""')}"`;
    const safeCategory = `"${String(item.category || 'Other').replace(/"/g, '""')}"`;
    return [dateStr, safeTitle, safeCategory, Number(item.amount)].join(',');
  });

  const csvContent = '\uFEFF' + [headers.join(','), ...rows].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);

  const monthVal = document.getElementById('monthFilter').value;
  const suffix = monthVal !== 'ALL' ? monthVal : new Date().toISOString().split('T')[0];

  const link = document.createElement('a');
  link.href = url;
  link.download = `expenses_${suffix}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
