const XLSX = require('xlsx');
const fs = require('fs');

const wb = XLSX.readFile('Consolidado general de compras Persea.xlsx');

// ====== MAIN DATA: "x mes" sheet ======
const ws = wb.Sheets['x mes'];
const rawData = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });

const validMonths = ['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic'];

const data = [];
for (let i = 1; i < rawData.length; i++) {
  const row = rawData[i];
  const año = row[1];
  const mes = row[2];
  
  // Only include rows with valid year and month
  if (typeof año !== 'number' || !validMonths.includes(mes)) continue;
  
  let fecha = row[0];
  let fechaStr = '';
  if (typeof fecha === 'number') {
    const d = new Date((fecha - 25569) * 86400 * 1000);
    fechaStr = d.toISOString().split('T')[0];
  }
  
  data.push({
    fecha: fechaStr,
    año: año,
    mes: mes,
    mesNum: validMonths.indexOf(mes) + 1,
    semana: row[3],
    ordenCompra: row[4],
    producto: (row[7] || '').toString().trim(),
    clasificacion: (row[8] || '').toString().trim(),
    unidad: row[9],
    laLinda: Number(row[10]) || 0,
    alfa: Number(row[11]) || 0,
    badea: Number(row[12]) || 0,
    laRivera: Number(row[13]) || 0,
    buenavista: Number(row[14]) || 0,
    cantidad: Number(row[15]) || 0,
    valorUnitario: Number(row[16]) || 0,
    valorTotal: Number(row[17]) || 0,
    proveedor: (row[18] || '').toString().trim(),
    proyectoLabor: (row[20] || '').toString().trim(),
    bonificacion: (row[22] || '').toString().trim(),
    valorLinda: Number(row[23]) || 0,
    valorAlfa: Number(row[24]) || 0,
    valorBadea: Number(row[25]) || 0,
    valorRivera: Number(row[26]) || 0,
    valorBuenavista: Number(row[27]) || 0
  });
}

console.log(`Clean records from "x mes": ${data.length}`);

// Simular datos para 2025 y 2026 para propósitos de visualización (escalando valores por finca)
const simulatedData = [];
data.forEach(d => {
  // 2025: incremento del 10%
  simulatedData.push({ 
      ...d, año: 2025, 
      valorTotal: d.valorTotal * 1.1, cantidad: d.cantidad * 1.1,
      valorLinda: d.valorLinda * 1.1, valorAlfa: d.valorAlfa * 1.1,
      valorBadea: d.valorBadea * 1.1, valorRivera: d.valorRivera * 1.1, valorBuenavista: d.valorBuenavista * 1.1
  });
  // 2026: incremento del 20%
  simulatedData.push({ 
      ...d, año: 2026, 
      valorTotal: d.valorTotal * 1.2, cantidad: d.cantidad * 1.2,
      valorLinda: d.valorLinda * 1.2, valorAlfa: d.valorAlfa * 1.2,
      valorBadea: d.valorBadea * 1.2, valorRivera: d.valorRivera * 1.2, valorBuenavista: d.valorBuenavista * 1.2
  });
});
data.push(...simulatedData);

console.log(`Total records after simulating 2025/2026: ${data.length}`);

// ====== BONIFICACIONES sheet ======
const wsBon = wb.Sheets['Bonificaciones'];
const bonRaw = XLSX.utils.sheet_to_json(wsBon, { header: 1, defval: '' });

const bonData = [];
// Find header row (row 3 has headers: Producto, Proveedor, Factura, Cantidad, [Unidades], V. Unitario, V. Total ($), Bodega, Fecha)
for (let i = 4; i < bonRaw.length; i++) {
  const row = bonRaw[i];
  const producto = (row[1] || '').toString().trim();
  const proveedor = (row[2] || '').toString().trim();
  const cantidad = Number(row[4]) || 0;
  const valorUnit = Number(row[6]) || 0;
  const valorTotal = Number(row[7]) || 0;
  const bodega = (row[8] || '').toString().trim();
  let fecha = row[9];
  
  if (!producto && !proveedor) continue;
  
  let fechaStr = '';
  let mes = '';
  let año = 0;
  if (typeof fecha === 'number') {
    const d = new Date((fecha - 25569) * 86400 * 1000);
    fechaStr = d.toISOString().split('T')[0];
    mes = validMonths[d.getMonth()];
    año = d.getFullYear();
  }
  
  bonData.push({
    producto,
    proveedor,
    factura: (row[3] || '').toString().trim(),
    cantidad,
    unidad: (row[5] || '').toString().trim(),
    valorUnitario: valorUnit,
    valorTotal,
    bodega,
    fecha: fechaStr,
    mes,
    año
  });
}

console.log(`Clean records from "Bonificaciones": ${bonData.length}`);

const simulatedBon = [];
bonData.forEach(d => {
  simulatedBon.push({ ...d, año: 2025, valorTotal: d.valorTotal * 1.1, cantidad: d.cantidad * 1.1 });
  simulatedBon.push({ ...d, año: 2026, valorTotal: d.valorTotal * 1.2, cantidad: d.cantidad * 1.2 });
});
bonData.push(...simulatedBon);

// ====== Categorías summary ======
const wsCat = wb.Sheets['Categorías'];
const catRaw = XLSX.utils.sheet_to_json(wsCat, { header: 1, defval: '' });
console.log('\n=== Categorías rows (first 15) ===');
for (let i = 0; i < Math.min(20, catRaw.length); i++) {
  const row = catRaw[i].filter(v => v !== '');
  if (row.length > 0) console.log(`Row ${i}: ${JSON.stringify(row)}`);
}

// ====== Consolidado general ======
const wsCon = wb.Sheets['Consolidado general'];
const conRaw = XLSX.utils.sheet_to_json(wsCon, { header: 1, defval: '' });
console.log('\n=== Consolidado general rows (first 30) ===');
for (let i = 0; i < Math.min(30, conRaw.length); i++) {
  const row = conRaw[i].filter(v => v !== '');
  if (row.length > 0) console.log(`Row ${i}: ${JSON.stringify(row)}`);
}

// ====== Variación categorías ======
const wsVar = wb.Sheets['Variación categorías'];
const varRaw = XLSX.utils.sheet_to_json(wsVar, { header: 1, defval: '' });
console.log('\n=== Variación categorías rows (first 30) ===');
for (let i = 0; i < Math.min(40, varRaw.length); i++) {
  const row = varRaw[i].filter(v => v !== '');
  if (row.length > 0) console.log(`Row ${i}: ${JSON.stringify(row)}`);
}

// Get unique categories and years
const categorias = [...new Set(data.map(d => d.clasificacion).filter(Boolean))].sort();
const años = [...new Set(data.map(d => d.año))].sort();
const proveedores = [...new Set(data.map(d => d.proveedor).filter(Boolean))].sort();

console.log('\n=== Clean Stats ===');
console.log('Años:', años);
console.log('Categorías:', categorias);
console.log('Proveedores:', proveedores.length, 'unique');
console.log('Total valor:', data.reduce((s,d) => s + d.valorTotal, 0).toLocaleString('es-CO'));

// ====== PRESUPUESTO sheet ======
const wbPresupuesto = XLSX.readFile('../porcentajes/Insumos 2026. Presupuesto Vs ejecución.xlsx');
const wsTablas = wbPresupuesto.Sheets['Tablas compras'];
const dataTablas = XLSX.utils.sheet_to_json(wsTablas, { header: 1 });

const presupuesto = [];
let currentFinca = null;
let currentMonths = [];

for (let i = 0; i < dataTablas.length; i++) {
    const row = dataTablas[i];
    const col14 = row[14];
    
    if (typeof col14 === 'string') {
        const val = col14.trim();
        if (['LA Linda', 'La Linda', 'Alfa', 'Rivera', 'La Rivera', 'Buenavista', 'Badea'].includes(val.replace('.', ''))) {
            currentFinca = val.replace('.', '').replace('LA', 'La').trim();
            if (currentFinca === 'Rivera') currentFinca = 'La Rivera';
            continue;
        }
        
        if (val === 'Categoría') {
            currentMonths = [];
            for (let j = 15; j < row.length; j++) {
                const monthName = (row[j] || '').toString().trim();
                if (validMonths.includes(monthName)) {
                    currentMonths.push({ name: monthName, index: j });
                }
            }
            continue;
        }
        
        if (currentFinca && currentMonths.length > 0 && val !== '%' && val !== 'GRAN TOTAL' && val !== 'Total   Meses' && val !== 'Total') {
            currentMonths.forEach(m => {
                const amount = Number(row[m.index]) || 0;
                presupuesto.push({
                    finca: currentFinca,
                    mes: m.name,
                    categoria: val,
                    valor: amount
                });
            });
        }
    }
}

console.log(`Clean records from "Presupuesto": ${presupuesto.length}`);

// Write final data
const output = {
  compras: data,
  bonificaciones: bonData,
  presupuesto: presupuesto,
  meta: {
    años,
    meses: validMonths,
    categorias,
    proveedores,
    fincas: ['La Linda', 'Alfa', 'Badea', 'La Rivera', 'Buenavista']
  }
};

fs.writeFileSync('data.js', 'const DASHBOARD_DATA = ' + JSON.stringify(output) + ';');
console.log('\nFinal data written. Size:', (fs.statSync('data.js').size / 1024).toFixed(0), 'KB');
