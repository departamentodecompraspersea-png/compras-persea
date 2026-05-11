const fs = require('fs');
const content = fs.readFileSync('c:/Users/Usuario/Desktop/clase/data.js', 'utf8');

// Get unique classifications
const classifications = content.match(/\"clasificacion\":\"([^\"]+)\"/g);
if (classifications) {
    const unique = [...new Set(classifications)].map(c => c.replace(/\"clasificacion\":\"|\"/g, '')).sort();
    console.log('Unique classifications found:');
    unique.forEach(u => {
        if (u.toLowerCase().includes('equinaza') || 
            u.toLowerCase().includes('enmienda') || 
            u.toLowerCase().includes('fert') ||
            u.toLowerCase().includes('edaf') ||
            u.toLowerCase().includes('ejecutado')) {
            console.log(' - ' + u);
        }
    });
} else {
    console.log('No classifications found.');
}

// Check for Equinaza specifically
const equinazaMatches = content.match(/Equinaza/gi);
console.log('Total mentions of Equinaza:', equinazaMatches ? equinazaMatches.length : 0);

// Check meta years
const yearsMatch = content.match(/\"años\":\[([^\]]+)\]/);
if (yearsMatch) {
    console.log('Meta years:', yearsMatch[1]);
}
