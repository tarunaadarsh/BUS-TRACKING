const { initializeApp, cert } = require('firebase-admin/app');
const { getFirestore } = require('firebase-admin/firestore');
const SERVICE_ACCOUNT = require('./serviceAccountKey.json');
initializeApp({ credential: cert(SERVICE_ACCOUNT) });
const db = getFirestore();

async function findRoute(term) {
  const snap = await db.collection('routes').get();
  const matches = [];
  for (const doc of snap.docs) {
    const d = doc.data();
    if ((d.number && d.number.toString().includes(term)) || (d.name && d.name.toUpperCase().includes(term.toUpperCase())) || doc.id.includes(term.toLowerCase())) {
      matches.push({ id: doc.id, name: d.name, number: d.number, stops: Array.isArray(d.stops) ? d.stops.length : 0, sample: (d.stops || []).slice(0,5) });
    }
  }
  console.log(`Found ${matches.length} matching route docs for term='${term}':`);
  matches.slice(0,20).forEach((m,i)=>{
    console.log(`${i+1}. id=${m.id} name=${m.name||''} number=${m.number||''} stops=${m.stops}`);
    if (m.sample.length) console.log('   sample stops:', m.sample);
  });
}

const term = process.argv[2] || '64';
findRoute(term).catch(e=>{console.error(e); process.exit(1);});
