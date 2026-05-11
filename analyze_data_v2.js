const fs = require('fs');
const content = fs.readFileSync('c:/Users/Usuario/Desktop/clase/data.js', 'utf8');

const jsonStr = content.replace('const DASHBOARD_DATA = ', '').replace(';', '');
const data = JSON.parse(jsonStr);

console.log('--- Equinaza analysis ---');
const equinazaPurchases = data.compras.filter(r => 
    (r.producto && r.producto.toLowerCase().includes('equinaza')) || 
    (r.clasificacion && r.clasificacion.toLowerCase().includes('equinaza'))
);

const equinazaCats = [...new Set(equinazaPurchases.map(r => r.clasificacion))];
console.log('Classifications for products with "Equinaza":', equinazaCats);

equinazaPurchases.forEach(p => {
    console.log(`- Product: ${p.producto}, Class: ${p.clasificacion}, Year: ${p.año}, Val: ${p.valorTotal}`);
});

console.log('\n--- Finca Zeros Analysis ---');
// Check 2026 data
const purchases2026 = data.compras.filter(r => r.año === 2026);
console.log('Total purchases in 2026:', purchases2026.length);

const fincas = ['laLinda', 'alfa', 'badea', 'laRivera', 'buenavista'];
fincas.forEach(f => {
    const total = purchases2026.reduce((sum, r) => sum + (r['valor' + f.charAt(0).toUpperCase() + f.slice(1)] || 0), 0);
    console.log(`Finca ${f} total execution in 2026: ${total}`);
});

console.log('\n--- Classification Strings in 2026 ---');
const cats2026 = [...new Set(purchases2026.map(r => r.clasificacion))];
console.log(cats2026);
