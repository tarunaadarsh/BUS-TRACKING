const { initializeApp, cert } = require('firebase-admin/app');
const { getFirestore } = require('firebase-admin/firestore');
const SERVICE_ACCOUNT = require('./serviceAccountKey.json');
initializeApp({ credential: cert(SERVICE_ACCOUNT) });
const db = getFirestore();

async function printRoute(id) {
  try {
    const doc = await db.collection('routes').doc(id).get();
    if (!doc.exists) {
      console.log(`No route doc with id='${id}'`);
      return;
    }
    console.log('DOCUMENT:', doc.id);
    console.log(JSON.stringify(doc.data(), null, 2));
  } catch (e) {
    console.error('error:', e.message || e);
  }
}

const id = process.argv[2] || '64';
printRoute(id).catch(e=>{console.error(e); process.exit(1);});
