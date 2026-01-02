const { initializeApp, cert } = require('firebase-admin/app');
const { getFirestore } = require('firebase-admin/firestore');
const SERVICE_ACCOUNT = require('./serviceAccountKey.json');

initializeApp({
    credential: cert(SERVICE_ACCOUNT)
});

const db = getFirestore();

async function verifyData() {
    console.log('Checking "buses" collection...');
    const busesSnapshot = await db.collection('buses').get();
    console.log(`Buses Found: ${busesSnapshot.size}`);

    if (!busesSnapshot.empty) {
        const sample = busesSnapshot.docs[0].data();
        console.log('Sample Bus Data:', JSON.stringify(sample, null, 2));
    }

    console.log('Checking "routes" collection...');
    const routesSnapshot = await db.collection('routes').get();
    console.log(`Routes Found: ${routesSnapshot.size}`);
}

verifyData().catch(console.error);
