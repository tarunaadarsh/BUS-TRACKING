const { initializeApp, cert } = require('firebase-admin/app');
const { getFirestore } = require('firebase-admin/firestore');
const SERVICE_ACCOUNT = require('./serviceAccountKey.json');
initializeApp({ credential: cert(SERVICE_ACCOUNT) });
const db = getFirestore();

function normalize(s){ return (s||'').toString().trim().toUpperCase(); }

async function listRouteBuses(routeTerm){
  const routesSnap = await db.collection('routes').get();
  const routes = [];
  for(const d of routesSnap.docs){
    const data = d.data();
    if((data.number && data.number.toString() === routeTerm) || normalize(data.name).includes(routeTerm.toString().toUpperCase()) || d.id === routeTerm.toString().toLowerCase()){
      routes.push({ id: d.id, data });
    }
  }

  if(routes.length === 0){
    console.log(`No routes found for '${routeTerm}'`);
    return;
  }

  for(const r of routes){
    console.log(`\nRoute doc: ${r.id}  name=${r.data.name}  number=${r.data.number}  stops=${(r.data.stops||[]).length}`);

    // load all buses and filter those matching route number/name or included in route.buses
    const busesSnap = await db.collection('buses').get();
    const matched = [];
    for(const bdoc of busesSnap.docs){
      const b = bdoc.data();
      const matchesRouteNo = b.routeNo && b.routeNo.toString() === (r.data.number || '').toString();
      const matchesRouteName = b.routeName && normalize(b.routeName).includes(normalize(r.data.name));
      const includedInRoute = Array.isArray(r.data.buses) && r.data.buses.includes(b.busNumber);
      if(matchesRouteNo || matchesRouteName || includedInRoute){
        matched.push({ id: bdoc.id, data: b });
      }
    }

    if(matched.length === 0){
      console.log('  No buses found referencing this route in `buses` collection.');
    }

    for(const m of matched){
      const busNo = m.data.busNumber || m.id;
      console.log(`\n  Bus: ${busNo}`);
      // prefer bus-level stopsOverride if exists
      const stops = (m.data.stopsOverride && Array.isArray(m.data.stopsOverride) && m.data.stopsOverride.length) ? m.data.stopsOverride : (r.data.stops || []);
      if(!stops || stops.length === 0){
        console.log('    (no stops for this bus)');
        continue;
      }
      for(const s of stops){
        console.log(`    - ${s.id || ''}  ${s.name || ''}  ${s.time || ''}`);
      }
    }
  }
}

const term = process.argv[2] || '101';
listRouteBuses(term).catch(e=>{ console.error('error', e); process.exit(1); });
