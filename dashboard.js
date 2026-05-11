// === GLOBALS ===
let DATA = { compras: [], bonificaciones: [], meta: {} };
let charts = {};
const MONTHS = ['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic'];
const FINCA_COLORS = ['#818cf8','#34d399','#fbbf24','#f87171','#a78bfa'];
const CHART_COLORS = ['#6366f1','#06b6d4','#10b981','#f59e0b','#ec4899','#8b5cf6','#ef4444','#14b8a6','#f97316','#84cc16','#e879f9','#22d3ee','#fb923c','#a3e635','#c084fc'];

Chart.defaults.color = '#8b92a8';
Chart.defaults.borderColor = 'rgba(255,255,255,0.06)';
Chart.defaults.font.family = 'Inter';
Chart.register(ChartDataLabels);
Chart.defaults.plugins.datalabels = { display: false };

function fmt(n) {
  if (n >= 1e9) return '$' + (n/1e9).toFixed(1) + 'B';
  if (n >= 1e6) return '$' + (n/1e6).toFixed(1) + 'M';
  if (n >= 1e3) return '$' + (n/1e3).toFixed(0) + 'K';
  return '$' + Math.round(n).toLocaleString('es-CO');
}
function fmtFull(n) { return '$' + Math.round(n).toLocaleString('es-CO'); }
function pct(v, t) { return t ? ((v/t)*100).toFixed(1) + '%' : '0%'; }

function getFiltered() {
  let d = DATA.compras;
  const año = document.getElementById('filterAño').value;
  const mes = document.getElementById('filterMes').value;
  const finca = document.getElementById('filterFinca').value;
  if (año !== 'all') d = d.filter(r => r.año == año);
  if (mes !== 'all') d = d.filter(r => r.mes === mes);
  return { data: d, finca };
}

function getFilteredBonificaciones() {
  let b = DATA.bonificaciones;
  const año = document.getElementById('filterAño').value;
  const mes = document.getElementById('filterMes').value;
  const finca = document.getElementById('filterFinca').value;
  
  if (año !== 'all') b = b.filter(r => r.año == año);
  if (mes !== 'all') b = b.filter(r => r.mes === mes);
  if (finca !== 'all') {
    const term = finca.toUpperCase().replace('LA ', '');
    b = b.filter(r => r.bodega && r.bodega.toUpperCase().includes(term));
  }
  return b;
}

function sumByFinca(data, finca) {
  if (finca === 'all') return data.reduce((s,r) => s + r.valorTotal, 0);
  const map = {
    'La Linda': 'valorLinda', 'Alfa': 'valorAlfa', 'Badea': 'valorBadea',
    'La Rivera': 'valorRivera', 'Buenavista': 'valorBuenavista'
  };
  return data.reduce((s,r) => s + (r[map[finca]] || 0), 0);
}

function groupBy(arr, key) {
  const m = {};
  arr.forEach(r => {
    const k = typeof key === 'function' ? key(r) : r[key];
    if (!k) return;
    if (!m[k]) m[k] = [];
    m[k].push(r);
  });
  return m;
}

function makeChart(id, cfg) {
  if (charts[id]) charts[id].destroy();
  const ctx = document.getElementById(id);
  if (!ctx) return null;
  charts[id] = new Chart(ctx, cfg);
  return charts[id];
}

// === NAVIGATION ===
document.querySelectorAll('.nav-item').forEach(item => {
  item.addEventListener('click', e => {
    e.preventDefault();
    document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
    item.classList.add('active');
    const sec = item.dataset.section;
    document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
    document.getElementById('section-' + sec).classList.add('active');
    const titles = {
      overview: ['Resumen General', 'Vista consolidada de todas las compras'],
      fincas: ['Compras por Finca', 'Análisis comparativo entre fincas'],
      categorias: ['Categorías', 'Desglose por categoría de productos'],
      proveedores: ['Proveedores', 'Análisis de proveedores y participación'],
      bonificaciones: ['Bonificaciones', 'Detalle de bonificaciones recibidas'],
      mensual: ['Análisis Mensual', 'Tendencias y variaciones mensuales'],
      analisis: ['Análisis Cat × Finca', 'Costo total por categoría desglosado por finca'],
      presupuesto: ['Presupuesto vs Ejecución', 'Comparación del presupuesto programado frente al ejecutado real']
    };
    document.getElementById('pageTitle').textContent = titles[sec][0];
    document.getElementById('pageSubtitle').textContent = titles[sec][1];
  });
});

document.getElementById('menuToggle').addEventListener('click', () => {
  document.getElementById('sidebar').classList.toggle('open');
});

// === RENDER FUNCTIONS ===
function renderOverview() {
  const { data, finca } = getFiltered();
  const total = sumByFinca(data, finca);
  const provs = new Set(data.map(r => r.proveedor).filter(Boolean));
  const ords = new Set(data.map(r => r.ordenCompra).filter(Boolean));
  const cats = new Set(data.map(r => r.clasificacion).filter(Boolean));

  document.getElementById('kpiTotalCompras').textContent = fmt(total);
  document.getElementById('kpiProveedores').textContent = provs.size;
  document.getElementById('kpiOrdenes').textContent = ords.size;
  document.getElementById('kpiCategorias').textContent = cats.size;

  // Monthly chart
  const byMonth = {};
  MONTHS.forEach(m => byMonth[m] = 0);
  data.forEach(r => { if (byMonth[r.mes] !== undefined) byMonth[r.mes] += r.valorTotal; });
  const monthVals = MONTHS.map(m => byMonth[m]);

  makeChart('chartComprasMes', {
    type: 'bar',
    data: {
      labels: MONTHS,
      datasets: [{
        label: 'Valor Total',
        data: monthVals,
        backgroundColor: monthVals.map((v, i) => {
          const max = Math.max(...monthVals);
          return v === max ? '#6366f1' : 'rgba(99,102,241,0.3)';
        }),
        borderRadius: 6, borderSkipped: false
      }]
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: { legend: { display: false }, tooltip: { callbacks: { label: c => fmtFull(c.raw) } }, datalabels: { display: ctx => ctx.dataset.data[ctx.dataIndex] > 0, anchor: 'end', align: 'top', color: '#c5c9d6', font: { size: 10, weight: 600 }, formatter: v => fmt(v) } },
      scales: { y: { ticks: { callback: v => fmt(v) }, grid: { color: 'rgba(255,255,255,0.04)' } }, x: { grid: { display: false } } }
    }
  });

  // Finca pie
  const fincaNames = ['La Linda','Alfa','Badea','La Rivera','Buenavista'];
  const fincaKeys = ['valorLinda','valorAlfa','valorBadea','valorRivera','valorBuenavista'];
  const fincaVals = fincaKeys.map(k => data.reduce((s,r) => s + (r[k]||0), 0));

  makeChart('chartFincaPie', {
    type: 'doughnut',
    data: { labels: fincaNames, datasets: [{ data: fincaVals, backgroundColor: FINCA_COLORS, borderWidth: 0, hoverOffset: 8 }] },
    options: {
      responsive: true, maintainAspectRatio: false, cutout: '65%',
      plugins: { legend: { position: 'bottom', labels: { padding: 16, usePointStyle: true, pointStyle: 'circle' } }, tooltip: { callbacks: { label: c => c.label + ': ' + fmtFull(c.raw) + ' (' + pct(c.raw, fincaVals.reduce((a,b)=>a+b,0)) + ')' } }, datalabels: { display: ctx => { const t = ctx.dataset.data.reduce((a,b)=>a+b,0); return (ctx.dataset.data[ctx.dataIndex]/t)>0.05; }, color: '#fff', font: { size: 11, weight: 700 }, formatter: (v,ctx) => { const t = ctx.dataset.data.reduce((a,b)=>a+b,0); return pct(v,t); } } }
    }
  });

  // Top categories
  const byCat = groupBy(data, 'clasificacion');
  const catTotals = Object.entries(byCat).map(([k,v]) => [k, v.reduce((s,r)=>s+r.valorTotal,0)]).sort((a,b)=>b[1]-a[1]).slice(0,10);

  makeChart('chartTopCategorias', {
    type: 'bar',
    data: {
      labels: catTotals.map(c => c[0]),
      datasets: [{ data: catTotals.map(c => c[1]), backgroundColor: CHART_COLORS.slice(0,10), borderRadius: 6, borderSkipped: false }]
    },
    options: {
      indexAxis: 'y', responsive: true, maintainAspectRatio: false,
      plugins: { legend: { display: false }, tooltip: { callbacks: { label: c => fmtFull(c.raw) } }, datalabels: { anchor: 'end', align: 'end', color: '#c5c9d6', font: { size: 10, weight: 600 }, formatter: v => fmt(v) } },
      scales: { x: { ticks: { callback: v => fmt(v) }, grid: { color: 'rgba(255,255,255,0.04)' } }, y: { grid: { display: false } } }
    }
  });
}

function renderFincas() {
  const { data } = getFiltered();
  const fincaNames = ['La Linda','Alfa','Badea','La Rivera','Buenavista'];
  const fincaKeys = ['valorLinda','valorAlfa','valorBadea','valorRivera','valorBuenavista'];
  const fincaVals = fincaKeys.map(k => data.reduce((s,r) => s + (r[k]||0), 0));
  const maxVal = Math.max(...fincaVals);

  ['Linda','Alfa','Badea','Rivera','Buenavista'].forEach((n, i) => {
    document.getElementById('kpiFinca' + n).textContent = fmt(fincaVals[i]);
    document.getElementById('bar' + n).style.width = (maxVal ? (fincaVals[i]/maxVal)*100 : 0) + '%';
  });

  // Monthly by finca
  const datasets = fincaNames.map((name, i) => {
    const key = fincaKeys[i];
    const vals = MONTHS.map(m => data.filter(r => r.mes === m).reduce((s,r) => s + (r[key]||0), 0));
    return { label: name, data: vals, borderColor: FINCA_COLORS[i], backgroundColor: FINCA_COLORS[i] + '20', tension: 0.4, fill: false, pointRadius: 3 };
  });

  makeChart('chartFincasMensual', {
    type: 'line',
    data: { labels: MONTHS, datasets },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: { legend: { position: 'bottom', labels: { usePointStyle: true, pointStyle: 'circle', padding: 16 } }, tooltip: { callbacks: { label: c => c.dataset.label + ': ' + fmtFull(c.raw) } } },
      scales: { y: { ticks: { callback: v => fmt(v) }, grid: { color: 'rgba(255,255,255,0.04)' } }, x: { grid: { display: false } } }
    }
  });

  makeChart('chartFincaDoughnut', {
    type: 'polarArea',
    data: { labels: fincaNames, datasets: [{ data: fincaVals, backgroundColor: FINCA_COLORS.map(c => c + '80'), borderColor: FINCA_COLORS, borderWidth: 2 }] },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: { legend: { position: 'bottom', labels: { usePointStyle: true, padding: 12 } }, tooltip: { callbacks: { label: c => c.label + ': ' + fmtFull(c.raw) } } },
      scales: { r: { grid: { color: 'rgba(255,255,255,0.06)' }, ticks: { display: false } } }
    }
  });

  // Top cats per finca stacked
  const byCat = groupBy(data, 'clasificacion');
  const topCats = Object.entries(byCat).map(([k,v]) => [k, v.reduce((s,r)=>s+r.valorTotal,0)]).sort((a,b)=>b[1]-a[1]).slice(0,8).map(c=>c[0]);

  const stackedDS = fincaNames.map((name, fi) => ({
    label: name, backgroundColor: FINCA_COLORS[fi],
    data: topCats.map(cat => data.filter(r => r.clasificacion === cat).reduce((s,r) => s + (r[fincaKeys[fi]]||0), 0))
  }));

  makeChart('chartFincaCategorias', {
    type: 'bar',
    data: { labels: topCats, datasets: stackedDS },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: { legend: { position: 'bottom', labels: { usePointStyle: true, pointStyle: 'circle', padding: 12 } }, tooltip: { callbacks: { label: c => c.dataset.label + ': ' + fmtFull(c.raw) } } },
      scales: { x: { stacked: true, grid: { display: false } }, y: { stacked: true, ticks: { callback: v => fmt(v) }, grid: { color: 'rgba(255,255,255,0.04)' } } }
    }
  });
}

function renderCategorias() {
  const { data } = getFiltered();
  const total = data.reduce((s,r) => s + r.valorTotal, 0);
  const byCat = groupBy(data, 'clasificacion');
  const catArr = Object.entries(byCat).map(([k,v]) => ({ name: k, total: v.reduce((s,r)=>s+r.valorTotal,0), count: v.length })).sort((a,b)=>b.total-a.total);

  document.getElementById('kpiTotalCats').textContent = catArr.length;
  if (catArr.length) {
    document.getElementById('kpiTopCat').textContent = catArr[0].name;
    document.getElementById('kpiTopCatVal').textContent = fmt(catArr[0].total);
    document.getElementById('kpiTopCatPct').textContent = pct(catArr[0].total, total);
  }

  const top12 = catArr.slice(0, 12);
  makeChart('chartCatDistribucion', {
    type: 'doughnut',
    data: { labels: top12.map(c=>c.name), datasets: [{ data: top12.map(c=>c.total), backgroundColor: CHART_COLORS, borderWidth: 0 }] },
    options: { responsive: true, maintainAspectRatio: false, cutout: '55%', plugins: { legend: { position: 'right', labels: { padding: 8, usePointStyle: true, font: { size: 11 } } }, tooltip: { callbacks: { label: c => c.label + ': ' + fmtFull(c.raw) } }, datalabels: { display: ctx => { const t = ctx.dataset.data.reduce((a,b)=>a+b,0); return (ctx.dataset.data[ctx.dataIndex]/t)>0.04; }, color: '#fff', font: { size: 10, weight: 700 }, formatter: (v,ctx) => { const t = ctx.dataset.data.reduce((a,b)=>a+b,0); return pct(v,t); } } } }
  });

  const top5cats = catArr.slice(0,5).map(c=>c.name);
  const evoDS = top5cats.map((cat, i) => ({
    label: cat, borderColor: CHART_COLORS[i], backgroundColor: CHART_COLORS[i] + '15', tension: 0.4, fill: true,
    data: MONTHS.map(m => data.filter(r => r.clasificacion === cat && r.mes === m).reduce((s,r)=>s+r.valorTotal,0))
  }));

  makeChart('chartCatEvolucion', {
    type: 'line',
    data: { labels: MONTHS, datasets: evoDS },
    options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom', labels: { usePointStyle: true, padding: 10 } }, tooltip: { callbacks: { label: c => c.dataset.label + ': ' + fmtFull(c.raw) } } }, scales: { y: { ticks: { callback: v => fmt(v) } }, x: { grid: { display: false } } } }
  });

  // Table
  const tbody = document.querySelector('#tableCategorias tbody');
  tbody.innerHTML = catArr.map((c, i) => `<tr><td>${i+1}</td><td>${c.name}</td><td class="cell-number">${fmtFull(c.total)}</td><td class="cell-number">${pct(c.total, total)}</td><td class="cell-number">${c.count}</td><td class="cell-bar"><div class="mini-bar"><div class="mini-bar-fill" style="width:${(c.total/catArr[0].total*100)}%"></div></div></td></tr>`).join('');
}

function renderProveedores() {
  const { data } = getFiltered();
  const total = data.reduce((s,r) => s + r.valorTotal, 0);
  const byProv = groupBy(data, 'proveedor');
  const provArr = Object.entries(byProv).map(([k,v]) => ({
    name: k, total: v.reduce((s,r)=>s+r.valorTotal,0), count: v.length,
    cats: new Set(v.map(r=>r.clasificacion).filter(Boolean)).size
  })).sort((a,b)=>b.total-a.total);

  document.getElementById('kpiTotalProv').textContent = provArr.length;
  if (provArr.length) {
    document.getElementById('kpiTopProv').textContent = provArr[0].name;
    document.getElementById('kpiTopProvVal').textContent = fmt(provArr[0].total);
    document.getElementById('kpiTopProvPct').textContent = pct(provArr[0].total, total);
  }

  const top15 = provArr.slice(0, 15);
  makeChart('chartTopProveedores', {
    type: 'bar',
    data: { labels: top15.map(p=>p.name), datasets: [{ data: top15.map(p=>p.total), backgroundColor: CHART_COLORS, borderRadius: 6, borderSkipped: false }] },
    options: { indexAxis: 'y', responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false }, tooltip: { callbacks: { label: c => fmtFull(c.raw) } } }, scales: { x: { ticks: { callback: v => fmt(v) } }, y: { grid: { display: false } } } }
  });

  // Pareto
  let cum = 0;
  const cumPct = provArr.map(p => { cum += p.total; return (cum/total)*100; });
  const top20p = provArr.slice(0, 20);
  const cumTop = cumPct.slice(0, 20);

  makeChart('chartProvPareto', {
    type: 'bar',
    data: {
      labels: top20p.map(p => p.name),
      datasets: [
        { type: 'bar', label: 'Valor', data: top20p.map(p=>p.total), backgroundColor: 'rgba(99,102,241,0.4)', borderRadius: 4, yAxisID: 'y' },
        { type: 'line', label: '% Acumulado', data: cumTop, borderColor: '#f59e0b', backgroundColor: 'transparent', tension: 0.3, pointRadius: 3, yAxisID: 'y1' }
      ]
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: { legend: { position: 'bottom', labels: { usePointStyle: true } }, tooltip: { callbacks: { label: c => c.dataset.label === 'Valor' ? fmtFull(c.raw) : c.raw.toFixed(1) + '%' } } },
      scales: { y: { ticks: { callback: v => fmt(v) } }, y1: { position: 'right', min: 0, max: 100, ticks: { callback: v => v + '%' }, grid: { display: false } }, x: { grid: { display: false }, ticks: { maxRotation: 45 } } }
    }
  });

  const tbody = document.querySelector('#tableProveedores tbody');
  tbody.innerHTML = provArr.map((p, i) => `<tr><td>${i+1}</td><td>${p.name}</td><td class="cell-number">${fmtFull(p.total)}</td><td class="cell-number">${pct(p.total, total)}</td><td class="cell-number">${p.count}</td><td class="cell-number">${p.cats}</td></tr>`).join('');
}

function renderBonificaciones() {
  const bon = getFilteredBonificaciones();
  const total = bon.reduce((s,r) => s + r.valorTotal, 0);
  const prods = new Set(bon.map(r => r.producto).filter(Boolean));
  const provs = new Set(bon.map(r => r.proveedor).filter(Boolean));

  document.getElementById('kpiBonTotal').textContent = fmt(total);
  document.getElementById('kpiBonRegistros').textContent = bon.length;
  document.getElementById('kpiBonProductos').textContent = prods.size;
  document.getElementById('kpiBonProveedores').textContent = provs.size;

  // Monthly
  const byMonth = {};
  MONTHS.forEach(m => byMonth[m] = 0);
  bon.forEach(r => { if (r.mes && byMonth[r.mes] !== undefined) byMonth[r.mes] += r.valorTotal; });

  makeChart('chartBonMensual', {
    type: 'bar',
    data: { labels: MONTHS, datasets: [{ label: 'Bonificaciones', data: MONTHS.map(m => byMonth[m]), backgroundColor: 'rgba(16,185,129,0.5)', borderColor: '#10b981', borderWidth: 1, borderRadius: 6 }] },
    options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false }, tooltip: { callbacks: { label: c => fmtFull(c.raw) } } }, scales: { y: { ticks: { callback: v => fmt(v) } }, x: { grid: { display: false } } } }
  });

  // By bodega
  const byBodega = groupBy(bon, 'bodega');
  const bodArr = Object.entries(byBodega).map(([k,v]) => [k, v.reduce((s,r)=>s+r.valorTotal,0)]).sort((a,b)=>b[1]-a[1]);

  makeChart('chartBonBodega', {
    type: 'doughnut',
    data: { labels: bodArr.map(b=>b[0]), datasets: [{ data: bodArr.map(b=>b[1]), backgroundColor: CHART_COLORS, borderWidth: 0 }] },
    options: { responsive: true, maintainAspectRatio: false, cutout: '60%', plugins: { legend: { position: 'bottom', labels: { padding: 10, usePointStyle: true, font: { size: 11 } } }, tooltip: { callbacks: { label: c => c.label + ': ' + fmtFull(c.raw) } }, datalabels: { display: ctx => { const t = ctx.dataset.data.reduce((a,b)=>a+b,0); return t > 0 && (ctx.dataset.data[ctx.dataIndex]/t)>0.04; }, color: '#fff', font: { size: 10, weight: 700 }, formatter: (v,ctx) => { const t = ctx.dataset.data.reduce((a,b)=>a+b,0); return pct(v,t); } } } }
  });

  // Top products
  const byProd = groupBy(bon, 'producto');
  const prodArr = Object.entries(byProd).map(([k,v]) => [k, v.reduce((s,r)=>s+r.valorTotal,0)]).sort((a,b)=>b[1]-a[1]).slice(0,12);

  makeChart('chartBonProductos', {
    type: 'bar',
    data: { labels: prodArr.map(p=>p[0]), datasets: [{ data: prodArr.map(p=>p[1]), backgroundColor: CHART_COLORS, borderRadius: 6, borderSkipped: false }] },
    options: { indexAxis: 'y', responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false }, tooltip: { callbacks: { label: c => fmtFull(c.raw) } } }, scales: { x: { ticks: { callback: v => fmt(v) } }, y: { grid: { display: false } } } }
  });

  const tbodyBon = document.querySelector('#tableBonificaciones tbody');
  if (tbodyBon) {
      const tableData = [...bon].sort((a, b) => b.valorTotal - a.valorTotal).slice(0, 50);
      tbodyBon.innerHTML = tableData.map(r => `
          <tr>
              <td>${r.año || '-'}</td>
              <td>${r.mes || '-'}</td>
              <td>${r.bodega || '-'}</td>
              <td>${r.producto || '-'}</td>
              <td>${r.proveedor || '-'}</td>
              <td class="cell-number">${fmtFull(r.valorTotal || 0)}</td>
              <td class="cell-number">${pct(r.valorTotal || 0, total)}</td>
          </tr>
      `).join('');
  }
}

function renderMensual() {
  const { data } = getFiltered();
  const byMonth = {};
  MONTHS.forEach(m => byMonth[m] = { total: 0, count: 0, products: new Set() });
  data.forEach(r => {
    if (!byMonth[r.mes]) return;
    byMonth[r.mes].total += r.valorTotal;
    byMonth[r.mes].count++;
    if (r.producto) byMonth[r.mes].products.add(r.producto);
  });

  const totals = MONTHS.map(m => byMonth[m].total);
  const activeTotals = totals.filter(t => t > 0);
  const maxMonth = MONTHS[totals.indexOf(Math.max(...totals))];
  const avg = activeTotals.length ? activeTotals.reduce((a,b)=>a+b,0) / activeTotals.length : 0;
  const stddev = activeTotals.length ? Math.sqrt(activeTotals.reduce((s,v) => s + (v-avg)**2, 0) / activeTotals.length) : 0;

  document.getElementById('kpiMesMayor').textContent = maxMonth;
  document.getElementById('kpiMesMayorVal').textContent = fmt(Math.max(...totals));
  document.getElementById('kpiPromedioMes').textContent = fmt(avg);
  document.getElementById('kpiDesviacion').textContent = fmt(stddev);

  // Accumulated
  let cum = 0;
  const cumVals = totals.map(v => { cum += v; return cum; });

  makeChart('chartAcumulado', {
    type: 'line',
    data: {
      labels: MONTHS,
      datasets: [
        { label: 'Mensual', type: 'bar', data: totals, backgroundColor: 'rgba(99,102,241,0.3)', borderRadius: 6, yAxisID: 'y' },
        { label: 'Acumulado', data: cumVals, borderColor: '#06b6d4', backgroundColor: 'rgba(6,182,212,0.1)', fill: true, tension: 0.4, yAxisID: 'y1' }
      ]
    },
    options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom', labels: { usePointStyle: true } }, tooltip: { callbacks: { label: c => c.dataset.label + ': ' + fmtFull(c.raw) } } }, scales: { y: { ticks: { callback: v => fmt(v) } }, y1: { position: 'right', ticks: { callback: v => fmt(v) }, grid: { display: false } }, x: { grid: { display: false } } } }
  });

  // Variation
  const variations = totals.map((v, i) => i === 0 ? 0 : (totals[i-1] ? ((v - totals[i-1])/totals[i-1])*100 : 0));

  makeChart('chartVariacion', {
    type: 'bar',
    data: {
      labels: MONTHS,
      datasets: [{ label: '% Variación', data: variations, backgroundColor: variations.map(v => v >= 0 ? 'rgba(16,185,129,0.5)' : 'rgba(239,68,68,0.5)'), borderRadius: 6 }]
    },
    options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false }, tooltip: { callbacks: { label: c => c.raw.toFixed(1) + '%' } } }, scales: { y: { ticks: { callback: v => v + '%' } }, x: { grid: { display: false } } } }
  });

  // Products per month
  const prodCounts = MONTHS.map(m => byMonth[m].products.size);
  const regCounts = MONTHS.map(m => byMonth[m].count);

  makeChart('chartProductosMes', {
    type: 'bar',
    data: {
      labels: MONTHS,
      datasets: [
        { label: 'Productos únicos', data: prodCounts, backgroundColor: 'rgba(139,92,246,0.5)', borderRadius: 6 },
        { label: 'Registros', data: regCounts, backgroundColor: 'rgba(245,158,11,0.5)', borderRadius: 6 }
      ]
    },
    options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom', labels: { usePointStyle: true } } }, scales: { y: { beginAtZero: true }, x: { grid: { display: false } } } }
  });
}

function renderAnalisis() {
  const { data } = getFiltered();
  const total = data.reduce((s,r) => s + r.valorTotal, 0);
  const fincaNames = ['La Linda','Alfa','Badea','La Rivera','Buenavista'];
  const fincaKeys = ['valorLinda','valorAlfa','valorBadea','valorRivera','valorBuenavista'];
  const byCat = groupBy(data, 'clasificacion');
  const catArr = Object.entries(byCat).map(([k,v]) => {
    const o = { name: k, total: v.reduce((s,r)=>s+r.valorTotal,0) };
    fincaKeys.forEach((fk,i) => { o[fincaNames[i]] = v.reduce((s,r)=>s+(r[fk]||0),0); });
    return o;
  }).sort((a,b)=>b.total-a.total);

  // Chart - top 15 stacked bar
  const top15 = catArr.slice(0,15);
  const stackDS = fincaNames.map((fn,fi) => ({ label: fn, backgroundColor: FINCA_COLORS[fi], data: top15.map(c => c[fn]) }));
  makeChart('chartAnalisisCatFinca', { type: 'bar', data: { labels: top15.map(c=>c.name), datasets: stackDS },
    options: { indexAxis: 'y', responsive: true, maintainAspectRatio: false,
      plugins: { legend: { position: 'bottom', labels: { usePointStyle: true, padding: 12 } }, tooltip: { callbacks: { label: c => c.dataset.label+': '+fmtFull(c.raw)+' ('+pct(c.raw,top15[c.dataIndex].total)+')' } }, datalabels: { display: false } },
      scales: { x: { stacked: true, ticks: { callback: v => fmt(v) } }, y: { stacked: true, grid: { display: false } } } }
  });

  // Table
  const tbody = document.querySelector('#tableAnalisis tbody');
  tbody.innerHTML = catArr.map((c, i) => {
    let row = `<tr><td>${i+1}</td><td>${c.name}</td><td class="cell-number">${fmtFull(c.total)}</td><td class="cell-number">${pct(c.total,total)}</td>`;
    fincaNames.forEach(fn => { row += `<td class="cell-number">${fmtFull(c[fn])}</td><td class="cell-number">${pct(c[fn],c.total)}</td>`; });
    return row + '</tr>';
  }).join('');
}

function renderPresupuesto() {
  const fAño = document.getElementById('filterAño').value;
  const fMes = document.getElementById('filterMes').value;
  const fFinca = document.getElementById('filterFinca').value;

  const compAño = fAño === 'all' ? 2026 : parseInt(fAño);
  
  let ejec = {};
  let pres = {};
  const fincaNames = ['La Linda','Alfa','Badea','La Rivera','Buenavista'];
  const mapFinca = {'La Linda':'valorLinda','Alfa':'valorAlfa','Badea':'valorBadea','La Rivera':'valorRivera','Buenavista':'valorBuenavista'};
  
  fincaNames.forEach(f => {
    ejec[f] = {}; pres[f] = {};
    MONTHS.forEach(m => { ejec[f][m] = 0; pres[f][m] = 0; });
  });

  let baseCompras = DATA.compras.filter(r => r.año === compAño);
  baseCompras.forEach(r => {
    fincaNames.forEach(f => {
      const val = r[mapFinca[f]] || 0;
      if (val > 0 && ejec[f][r.mes] !== undefined) {
         ejec[f][r.mes] += val;
      }
    });
  });

  let basePres = DATA.presupuesto || [];
  basePres.forEach(r => {
      if (pres[r.finca] && pres[r.finca][r.mes] !== undefined) {
          pres[r.finca][r.mes] += r.valor;
      }
  });

  const monthsToChart = fMes === 'all' ? ['Ene', 'Feb', 'Mar', 'Abr'] : [fMes];

  let totalEjec = 0;
  let totalPres = 0;

  fincaNames.forEach(f => {
     if (fFinca !== 'all' && f !== fFinca) return;
     monthsToChart.forEach(m => {
        totalEjec += ejec[f][m];
        totalPres += pres[f][m];
     });
  });

  document.getElementById('kpiPresupuestado').textContent = fmt(totalPres);
  document.getElementById('kpiEjecutadoPto').textContent = fmt(totalEjec);
  document.getElementById('kpiCumplimiento').textContent = pct(totalEjec, totalPres);
  const dataPres = monthsToChart.map(m => {
      let sum = 0;
      fincaNames.forEach(f => { if (fFinca === 'all' || f === fFinca) sum += pres[f][m]; });
      return sum;
  });
  const dataEjec = monthsToChart.map(m => {
      let sum = 0;
      fincaNames.forEach(f => { if (fFinca === 'all' || f === fFinca) sum += ejec[f][m]; });
      return sum;
  });

  makeChart('chartPresupuestoMes', {
      type: 'bar',
      data: {
          labels: monthsToChart,
          datasets: [
              { label: 'Presupuestado', data: dataPres, backgroundColor: 'rgba(99,102,241,0.5)', borderColor: '#6366f1', borderWidth: 1, borderRadius: 4 },
              { label: 'Ejecutado', data: dataEjec, backgroundColor: 'rgba(16,185,129,0.5)', borderColor: '#10b981', borderWidth: 1, borderRadius: 4 }
          ]
      },
      options: {
          responsive: true, maintainAspectRatio: false,
          plugins: { 
              legend: { position: 'bottom', labels: { usePointStyle: true } }, 
              tooltip: { callbacks: { label: c => c.dataset.label + ': ' + fmtFull(c.raw) } },
              datalabels: {
                  display: ctx => dataPres[ctx.dataIndex] > 0,
                  anchor: 'end',
                  align: 'top',
                  color: '#c5c9d6',
                  font: { size: 10, weight: 600 },
                  formatter: (v, ctx) => {
                      if (ctx.dataset.label === 'Presupuestado') return '100% (' + fmt(v) + ')';
                      return pct(v, dataPres[ctx.dataIndex]) + ' (' + fmt(v) + ')';
                  }
              }
          },
          scales: { y: { ticks: { callback: v => fmt(v) } }, x: { grid: { display: false } } }
      }
  });

  const fincaDataPres = fincaNames.map(f => {
      let sum = 0;
      if (fFinca === 'all' || f === fFinca) {
          monthsToChart.forEach(m => sum += pres[f][m]);
      }
      return sum;
  });
  const fincaDataEjec = fincaNames.map(f => {
      let sum = 0;
      if (fFinca === 'all' || f === fFinca) {
          monthsToChart.forEach(m => sum += ejec[f][m]);
      }
      return sum;
  });
  const fincaDataPct = fincaNames.map((f, i) => {
      const p = fincaDataPres[i];
      const e = fincaDataEjec[i];
      return p > 0 ? (e / p) * 100 : (e > 0 ? 100 : 0);
  });

  makeChart('chartPresupuestoFinca', {
      type: 'bar',
      data: {
          labels: fincaNames,
          datasets: [
              { type: 'line', label: '% Cumplimiento', data: fincaDataPct, borderColor: '#f59e0b', backgroundColor: 'transparent', tension: 0.3, pointRadius: 4, yAxisID: 'y1' },
              { type: 'bar', label: 'Presupuestado', data: fincaDataPres, backgroundColor: 'rgba(99,102,241,0.3)', borderRadius: 4, yAxisID: 'y' },
              { type: 'bar', label: 'Ejecutado', data: fincaDataEjec, backgroundColor: 'rgba(16,185,129,0.5)', borderRadius: 4, yAxisID: 'y' }
          ]
      },
      options: {
          responsive: true, maintainAspectRatio: false,
          plugins: { 
              legend: { position: 'bottom', labels: { usePointStyle: true } }, 
              tooltip: { callbacks: { label: c => c.dataset.label === '% Cumplimiento' ? c.raw.toFixed(1) + '%' : fmtFull(c.raw) } },
              datalabels: {
                  display: ctx => ctx.dataset.label !== '% Cumplimiento' && fincaDataPres[ctx.dataIndex] > 0,
                  anchor: 'end', align: 'top', color: '#c5c9d6', font: { size: 10, weight: 600 },
                  formatter: (v, ctx) => {
                      if (ctx.dataset.label === 'Presupuestado') return '100% (' + fmt(v) + ')';
                      const p = fincaDataPres[ctx.dataIndex];
                      return (p > 0 ? ((v / p) * 100).toFixed(1) + '%' : '0%') + ' (' + fmt(v) + ')';
                  }
              }
          },
          scales: { 
              y: { ticks: { callback: v => fmt(v) } }, 
              y1: { position: 'right', min: 0, ticks: { callback: v => v + '%' }, grid: { display: false } },
              x: { grid: { display: false }, ticks: { maxRotation: 45 } } 
          }
      }
  });

  const mainCats = ['Foliar / Acaro', 'Herbicida', 'Equinaza', 'Edafica'];
  const mapPresCat = {
    'Foliar / Acaro': ['Foliar y Ácaros'],
    'Herbicida': ['Herbicida'],
    'Equinaza': ['Equinaza'],
    'Edafica': ['Fertilizantes']
  };
  const mapEjecCat = {
    'Foliar / Acaro': ['Acaricida', 'Fert. Foliar'],
    'Herbicida': ['Herbicida', 'herbicida'],
    'Equinaza': ['Enmienda', 'Equinaza'],
    'Edafica': ['Fert Edáfico', 'Fert. Edafico', 'Fert. Edáfico', 'Fertilizante Edáfico', 'Fertilizante edafico', 'fer.edafico', 'fertilizante']
  };

  const catDataPres = mainCats.map(cat => {
    let sum = 0;
    const targets = mapPresCat[cat];
    DATA.presupuesto.forEach(p => {
        if (targets.includes(p.categoria) && (fFinca === 'all' || p.finca === fFinca) && monthsToChart.includes(p.mes)) {
            sum += p.valor;
        }
    });
    return sum;
  });

  const catDataEjec = mainCats.map(cat => {
    let sum = 0;
    const targets = mapEjecCat[cat];
    const baseCompras = DATA.compras.filter(r => r.año === compAño && monthsToChart.includes(r.mes) && targets.includes(r.clasificacion));
    baseCompras.forEach(r => {
        fincaNames.forEach(f => {
            if (fFinca === 'all' || f === fFinca) {
                sum += (r[mapFinca[f]] || 0);
            }
        });
    });
    return sum;
  });

  makeChart('chartPresupuestoCat', {
      type: 'bar',
      data: {
          labels: mainCats,
          datasets: [
              { label: 'Presupuestado', data: catDataPres, backgroundColor: 'rgba(99,102,241,0.5)', borderRadius: 4 },
              { label: 'Ejecutado', data: catDataEjec, backgroundColor: 'rgba(16,185,129,0.5)', borderRadius: 4 }
          ]
      },
      options: {
          responsive: true, maintainAspectRatio: false,
          plugins: { 
              legend: { position: 'bottom', labels: { usePointStyle: true } },
              tooltip: { callbacks: { label: c => c.dataset.label + ': ' + fmtFull(c.raw) } },
              datalabels: {
                  display: ctx => catDataPres[ctx.dataIndex] > 0,
                  anchor: 'end', align: 'top', color: '#c5c9d6', font: { size: 10, weight: 600 },
                  formatter: (v, ctx) => {
                      if (ctx.dataset.label === 'Presupuestado') return '100% (' + fmt(v) + ')';
                      const p = catDataPres[ctx.dataIndex];
                      return (p > 0 ? ((v / p) * 100).toFixed(1) + '%' : '0%') + ' (' + fmt(v) + ')';
                  }
              }
          },
          scales: { y: { ticks: { callback: v => fmt(v) } }, x: { grid: { display: false } } }
      }
  });

  const tbody = document.querySelector('#tablePresupuesto tbody');
  const rows = [];
  fincaNames.forEach(f => {
      if (fFinca !== 'all' && f !== fFinca) return;
      monthsToChart.forEach(m => {
          const p = pres[f][m];
          const e = ejec[f][m];
          if (p > 0 || e > 0) {
              const diff = e - p;
              const pje = pct(e, p);
              const colorDiff = diff > 0 ? '#ef4444' : (diff < 0 ? '#10b981' : '#8b92a8');
              const colorPje = (p > 0 && (e/p) > 1) ? '#ef4444' : '#10b981';
              rows.push(`<tr>
                  <td>${f}</td>
                  <td>${m}</td>
                  <td class="cell-number">${fmtFull(p)}</td>
                  <td class="cell-number">${fmtFull(e)}</td>
                  <td class="cell-number" style="color: ${colorDiff}">${diff > 0 ? '+'+fmtFull(diff) : fmtFull(diff)}</td>
                  <td class="cell-number" style="color: ${colorPje}; font-weight: 600">${pje}</td>
              </tr>`);
          }
      });
  });
  tbody.innerHTML = rows.join('');
}

function renderAll() {
  renderOverview();
  renderFincas();
  renderCategorias();
  renderProveedores();
  renderBonificaciones();
  renderMensual();
  renderAnalisis();
  renderPresupuesto();
}

// === INIT ===
document.addEventListener('DOMContentLoaded', () => {
  try {
    DATA = DASHBOARD_DATA;

    // Populate filters
    const añoSel = document.getElementById('filterAño');
    DATA.meta.años.forEach(a => { const o = document.createElement('option'); o.value = a; o.textContent = a; añoSel.appendChild(o); });

    const mesSel = document.getElementById('filterMes');
    MONTHS.forEach(m => { const o = document.createElement('option'); o.value = m; o.textContent = m; mesSel.appendChild(o); });

    const fincaSel = document.getElementById('filterFinca');
    DATA.meta.fincas.forEach(f => { const o = document.createElement('option'); o.value = f; o.textContent = f; fincaSel.appendChild(o); });

    añoSel.addEventListener('change', renderAll);
    mesSel.addEventListener('change', renderAll);
    fincaSel.addEventListener('change', renderAll);

    renderAll();
  } catch (err) {
    console.error('Error loading data:', err);
  }
  document.getElementById('loadingOverlay').classList.add('hidden');
});

// Click animation
document.addEventListener('click', (e) => {
    const avo = document.createElement('div');
    avo.className = 'avocado-click';
    avo.textContent = '🥑';
    avo.style.left = e.clientX + 'px';
    avo.style.top = e.clientY + 'px';
    document.body.appendChild(avo);
    setTimeout(() => avo.remove(), 800);
});
