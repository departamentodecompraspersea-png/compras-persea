const fs = require('fs');
const rawData = fs.readFileSync('c:/Users/Usuario/Desktop/clase/data.js', 'utf8');
const jsonStr = rawData.replace('const DASHBOARD_DATA = ', '').replace(/;\s*$/, '');
const DASHBOARD_DATA = JSON.parse(jsonStr);

const meses = ['Ene', 'Feb', 'Mar', 'Abr'];
const año = 2026;

let reporte = [];

const fincas = DASHBOARD_DATA.meta.fincas;
const mapFinca = {'La Linda':'valorLinda','Alfa':'valorAlfa','Badea':'valorBadea','La Rivera':'valorRivera','Buenavista':'valorBuenavista'};

fincas.forEach(finca => {
    let ejec = 0;
    let pres = 0;

    // Ejecutado
    DASHBOARD_DATA.compras.forEach(r => {
        if (r.año === año && meses.includes(r.mes)) {
            ejec += (r[mapFinca[finca]] || 0);
        }
    });

    // Presupuestado
    DASHBOARD_DATA.presupuesto.forEach(r => {
        if (r.finca === finca && meses.includes(r.mes)) {
            pres += (r.valor || 0);
        }
    });

    if (ejec > 0 || pres > 0) {
        reporte.push({
            finca,
            presupuestado: pres,
            ejecutado: ejec,
            porcentaje: pres > 0 ? ((ejec / pres) * 100).toFixed(2) + '%' : '0%'
        });
    }
});

// Total general
let totalEjec = reporte.reduce((s, r) => s + r.ejecutado, 0);
let totalPres = reporte.reduce((s, r) => s + r.presupuestado, 0);

reporte.push({
    finca: 'TOTAL GENERAL',
    presupuestado: totalPres,
    ejecutado: totalEjec,
    porcentaje: totalPres > 0 ? ((totalEjec / totalPres) * 100).toFixed(2) + '%' : '0%'
});

console.log(JSON.stringify(reporte, null, 2));
