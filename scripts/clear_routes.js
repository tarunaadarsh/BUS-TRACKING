const { initializeApp, cert } = require('firebase-admin/app');
const { getFirestore } = require('firebase-admin/firestore');

const SERVICE_ACCOUNT = require('./serviceAccountKey.json');

const app = initializeApp({
    credential: cert(SERVICE_ACCOUNT)
});

const db = getFirestore();

async function clearRoutes() {
    console.log('Deleting all routes collection...');
    const snapshot = await db.collection('routes').get();
    
    let deleted = 0;
    for (const doc of snapshot.docs) {
        await doc.ref.delete();
        deleted++;
        if (deleted % 50 === 0) console.log(`Deleted ${deleted} routes...`);
    }
    
    console.log(`✓ Deleted ${deleted} route documents`);
    process.exit(0);
}

clearRoutes().catch(e => {
    console.error('Error:', e);
    process.exit(1);
});
