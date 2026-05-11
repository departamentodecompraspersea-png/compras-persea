const XLSX = require('c:/Users/Usuario/Desktop/clase/node_modules/xlsx');
const wb = XLSX.readFile('c:/Users/Usuario/Desktop/porcentajes/Insumos 2026. Presupuesto Vs ejecución.xlsx');
const sheet = wb.Sheets['Tablas compras'];
const data = XLSX.utils.sheet_to_json(sheet, {header: 1});

const presupuesto = [];
let currentFinca = null;
let currentMonths = [];

const validMonths = ['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic'];

for (let i = 0; i < data.length; i++) {
    const row = data[i];
    // The right side starts at col index 14
    const col14 = row[14];
    
    if (typeof col14 === 'string') {
        const val = col14.trim();
        // Check if it's a finca name
        if (['LA Linda', 'La Linda', 'Alfa', 'Rivera', 'La Rivera', 'Buenavista', 'Badea'].includes(val.replace('.', ''))) {
            currentFinca = val.replace('.', '').replace('LA', 'La').trim();
            if (currentFinca === 'Rivera') currentFinca = 'La Rivera';
            continue;
        }
        
        if (val === 'Categoría') {
            // Extract months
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
            // It's a category row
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

console.log(JSON.stringify(presupuesto, null, 2));
