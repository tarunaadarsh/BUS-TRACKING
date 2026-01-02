const { initializeApp, cert } = require('firebase-admin/app');
const { getFirestore } = require('firebase-admin/firestore');
const path = require('path');
const fs = require('fs');

const SERVICE_ACCOUNT = require('./serviceAccountKey.json');

initializeApp({ credential: cert(SERVICE_ACCOUNT) });
const db = getFirestore();

async function verify() {
  try {
    const snap = await db.collection('routes').get();
    console.log(`routes collection size: ${snap.size}`);
    let i = 0;
    for (const doc of snap.docs) {
      const data = doc.data();
      const stops = Array.isArray(data.stops) ? data.stops.length : 0;
      console.log(`${++i}. id=${doc.id} name=${data.name || ''} number=${data.number || ''} stops=${stops}`);
      if (stops > 0) {
        console.log('   sample stops:', data.stops.slice(0,5));
      }
      if (i >= 10) break;
    }
  } catch (e) {
    console.error('verify failed:', e.message || e);
  }
}

verify();
