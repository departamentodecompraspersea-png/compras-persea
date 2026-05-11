const XLSX = require('xlsx');
const fs = require('fs');

const wb = XLSX.readFile('Consolidado general de compras Persea.xlsx');
console.log('=== SHEETS ===');
console.log(wb.SheetNames);

wb.SheetNames.forEach(name => {
  const ws = wb.Sheets[name];
  const range = XLSX.utils.decode_range(ws['!ref'] || 'A1');
  console.log(`\n=== Sheet: ${name} ===`);
  console.log(`Rows: ${range.e.r - range.s.r + 1}, Cols: ${range.e.c - range.s.c + 1}`);
  
  // Get first 5 rows to see headers and sample data
  const data = XLSX.utils.sheet_to_json(ws, { header: 1, range: 0, defval: '' });
  console.log('\nFirst 5 rows:');
  for (let i = 0; i < Math.min(5, data.length); i++) {
    console.log(`Row ${i}: ${JSON.stringify(data[i])}`);
  }
  
  // Show headers specifically
  if (data.length > 0) {
    console.log('\n--- HEADERS ---');
    data[0].forEach((h, idx) => {
      console.log(`  Col ${idx}: "${h}"`);
    });
  }
  
  console.log(`\nTotal data rows: ${data.length}`);
});
