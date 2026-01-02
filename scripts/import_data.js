const fs = require('fs');
const path = require('path');
const { initializeApp, cert } = require('firebase-admin/app');
const { getFirestore } = require('firebase-admin/firestore');

// NOTE: You need to download your Firebase Service Account Key
// and save it as "serviceAccountKey.json" in this directory.
const SERVICE_ACCOUNT = require('./serviceAccountKey.json');

const app = initializeApp({
    credential: cert(SERVICE_ACCOUNT)
});

const db = getFirestore();

function logToFile(msg) {
    try { fs.appendFileSync(path.join(__dirname, 'import_log.txt'), msg + '\n'); } catch (e) { }
}

const csvFilePath = path.join(__dirname, '../transport/25-26 transport-All year combined name list.csv');

async function parseAndImport() {
    logToFile('Script started. Reading CSV file...');
    console.log('Reading CSV file...');

    let lines = [];
    try {
        const fileContent = fs.readFileSync(csvFilePath, 'utf-8');
        lines = fileContent.split(/\r?\n/);
        logToFile(`File read. Lines: ${lines.length}`);
    } catch (e) {
        logToFile(`Error reading file: ${e.message}`);
        console.error(e);
        return;
    }

    const buses = [];
    const uniqueRoutes = {};
    // For reverse lookup: stopName -> [{busNumber, time, routeKey}]
    const stopToBuses = {};

    console.log('Parsing CSV data...');

    // Parse CSV and extract buses and route details (including stops)
    let currentRouteKey = null;
    for (let i = 0; i < lines.length; i++) {
        const raw = lines[i];
        if (!raw || !raw.trim()) {
            currentRouteKey = null;
            continue;
        }

        const line = raw.trim();
        const parts = (line.match(/(?:^|,)("(?:[^"]+|"")*"|[^,]*)/g) || [])
            .map(entry => entry.replace(/^,/, '').replace(/^"(.*)"$/, '$1').trim());

        if (!parts || parts.length === 0) continue;

        const first = (parts[0] || '').toUpperCase();

        // ROUTE header
        if (first.includes('ROUTE NO') || (parts[0] && /ROUTE\s*NO/i.test(parts[0]))) {
            const header = parts.join(',');
            const match = header.match(/ROUTE\s*NO[:\s]*([0-9A-Za-z-]+)\s*(.*)/i);
            const routeNo = match ? (match[1] || '').trim() : ((parts[0].match(/\d+/) || [''])[0]);
            const routeName = match ? (match[2] || '').trim() : (parts[1] || '').trim();
            currentRouteKey = (routeName || routeNo || `route-${routeNo || i}`).trim();
            if (!uniqueRoutes[currentRouteKey]) {
                uniqueRoutes[currentRouteKey] = {
                    number: routeNo || '',
                    name: routeName || currentRouteKey,
                    parkingArea: '',
                    buses: [],
                    busCount: 0,
                    stops: [],
                    status: 'ACTIVE',
                    timestamp: new Date().toISOString()
                };
            }
            continue;
        }

        // Route stops (only capture rows with valid time pattern, not student data)
        if (currentRouteKey) {
            // Skip header rows
            if (first.includes('SL.NO') || first.includes('BOARDING PLACE') || first.includes('SL.')) continue;
            
            const slNo = parts[0]?.trim() || '';
            const possibleName1 = parts[1]?.trim() || '';
            const possibleName2 = parts[2]?.trim() || '';
            const time1 = parts[3]?.trim() || '';
            const time2 = parts[4]?.trim() || '';
            
            // Determine which column has the actual boarding place and time
            // Valid pattern: SL.NO, empty, BOARDING PLACE, TIME
            // OR: SL.NO, BOARDING PLACE, empty, TIME
            let stopName = '';
            let time = '';
            
            if (possibleName2 && !possibleName1) {
                // Pattern: col0=SL, col1=empty, col2=name, col3=time
                stopName = possibleName2;
                time = time1;
            } else if (possibleName1 && !possibleName2) {
                // Pattern: col0=SL, col1=name, col2=empty, col3=time
                stopName = possibleName1;
                time = time1;
            } else if (possibleName1 && possibleName2) {
                // Pattern: col0=SL, col1=name, col2=extra, col3 or col4=time
                stopName = possibleName1 + (possibleName2 ? ' ' + possibleName2 : '');
                time = time1 || time2;
            }
            
            // Only add if: stop name exists AND time is a valid number pattern (like 6.05, 7, 6.15)
            if (stopName && time && /^[\d.]+$/.test(time)) {
                uniqueRoutes[currentRouteKey].stops.push({ id: slNo, name: stopName, time: time, completed: false });
                // Track for reverse lookup
                const stopKey = stopName.trim().toLowerCase();
                if (!stopToBuses[stopKey]) stopToBuses[stopKey] = [];
                stopToBuses[stopKey].push({ routeKey: currentRouteKey, time, slNo });
            } else if (stopName && !time) {
                // If no time found, this might be student data block - skip it
                currentRouteKey = null;
            }
            continue;
        }

        // Bus rows
        if (parts.length < 2) continue;
        const routeNo = parts[0]?.trim();
        const vehicleNo = parts[1]?.trim();
        const routeName = parts[2]?.trim();
        const parkingArea = parts[3]?.trim();
        const busType = parts[4]?.trim();
        const totalSeats = parseInt(parts[6]?.trim() || '0');
        const driverName = parts[7]?.trim();
        const driverPhone = parts[8]?.trim();
        const facultyName = parts[9]?.trim();
        const facultyPhone = parts[10]?.trim();

        if (vehicleNo && vehicleNo.toUpperCase().startsWith('TN')) {
            buses.push({
                busNumber: vehicleNo,
                routeNo: routeNo,
                routeName: routeName,
                parkingArea: parkingArea,
                type: busType,
                totalSeats: totalSeats,
                driverName: driverName,
                driverPhone: driverPhone,
                facultyName: facultyName,
                facultyPhone: facultyPhone,
                location: null,
                status: 'NOT_DRIVING',
                isVisible: true
            });

            const routeKey = routeName || routeNo || 'unknown-route';
            if (!uniqueRoutes[routeKey]) {
                uniqueRoutes[routeKey] = {
                    number: routeNo || '',
                    name: routeName || routeKey,
                    parkingArea: parkingArea || '',
                    buses: [],
                    busCount: 0,
                    stops: [],
                    status: 'ACTIVE',
                    timestamp: new Date().toISOString()
                };
            }
            if (!uniqueRoutes[routeKey].buses.includes(vehicleNo)) {
                uniqueRoutes[routeKey].buses.push(vehicleNo);
                uniqueRoutes[routeKey].busCount = uniqueRoutes[routeKey].buses.length;
            }
        }
    }

    // --- UPLOAD TO FIRESTORE ---
    try {
        console.log('Starting upload to Firestore...');
        logToFile('Starting upload to Firestore...');

        let busCount = 0;

        // Upload Buses (normalized schema)
        console.log('Uploading buses...');
        for (const bus of buses) {
            const normalized = {
                number: bus.busNumber || '',
                busNumber: bus.busNumber || '',
                routeNo: bus.routeNo || '',
                routeName: bus.routeName || '',
                route: bus.routeName || '',
                parkingArea: bus.parkingArea || '',
                ac: (bus.type || '').toLowerCase().includes('ac'),
                totalSeats: Number(bus.totalSeats) || 0,
                driverName: bus.driverName || '',
                driverPhone: bus.driverPhone || '',
                facultyName: bus.facultyName || '',
                facultyPhone: bus.facultyPhone || '',
                status: bus.status || 'NOT_DRIVING',
                location: bus.location || null,
                isVisible: bus.isVisible !== undefined ? bus.isVisible : true,
                timestamp: new Date().toISOString()
            };

            if (normalized.driverPhone) {
                const driverId = normalized.driverPhone.replace(/[^0-9]/g, '');
                await db.collection('drivers').doc(driverId).set({
                    name: normalized.driverName || 'Unknown',
                    phone: normalized.driverPhone,
                    assignedBus: normalized.busNumber || null,
                    updatedAt: new Date().toISOString()
                }, { merge: true });

                await db.collection('users').doc(driverId).set({
                    phone: normalized.driverPhone,
                    role: 'driver',
                    driverId: driverId,
                    assignedBus: normalized.busNumber || null,
                    createdAt: new Date().toISOString()
                }, { merge: true });
            }

            const docId = normalized.busNumber || String(Math.random()).slice(2, 10);
            await db.collection('buses').doc(docId).set(normalized, { merge: true });

            busCount++;
            if (busCount % 20 === 0) console.log(`  Uploaded ${busCount} buses...`);
        }
        console.log(`✓ Finished uploading ${busCount} buses.`);
        logToFile(`Uploaded ${busCount} buses.`);

        // Upload Routes with bus references and stops
        let routeCount = 0;
        console.log('Uploading routes...');
        for (const routeKey in uniqueRoutes) {
            const route = uniqueRoutes[routeKey];
            // For each stop, add a buses array: [{busNumber, time}]
            for (const stop of route.stops) {
                stop.buses = [];
                // Find all buses that cover this stop (by routeKey and stop name)
                const stopKey = (stop.name || '').trim().toLowerCase();
                // Find all buses whose routeNo or routeName matches this route
                for (const bus of buses) {
                    const busRouteKey = (bus.routeName || bus.routeNo || '').trim();
                    if (
                        busRouteKey === routeKey ||
                        (route.number && bus.routeNo && bus.routeNo.toString() === route.number.toString()) ||
                        (route.name && bus.routeName && bus.routeName.trim().toLowerCase() === route.name.trim().toLowerCase())
                    ) {
                        // If the stop is in this route, add the bus
                        stop.buses.push({ busNumber: bus.busNumber, time: stop.time });
                    }
                }
            }
            const docId = (route.name || route.number || `route-${routeCount}`).toString().toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '') || `route-${routeCount}`;
            await db.collection('routes').doc(docId).set(route, { merge: true });
            routeCount++;
            if (routeCount % 10 === 0) console.log(`  Uploaded ${routeCount} routes...`);
        }
        console.log(`✓ Finished uploading ${routeCount} routes.`);
        logToFile(`Uploaded ${routeCount} routes with bus references.`);

        const busSnap = await db.collection('buses').get();
        const routeSnap = await db.collection('routes').get();
        console.log(`\n✓ VERIFICATION:`);
        console.log(`  - Database has ${busSnap.size} buses`);
        console.log(`  - Database has ${routeSnap.size} routes`);
        logToFile(`VERIFICATION: ${busSnap.size} buses and ${routeSnap.size} routes uploaded successfully.`);
        console.log('\n✓ IMPORT COMPLETE - Data is now in Firestore!');
        logToFile('DONE_SUCCESS');

    } catch (err) {
        logToFile(`Error during upload: ${err.message}`);
        console.error('❌ Upload failed:', err);
        throw err;
    }
}

parseAndImport().catch(e => {
    console.error(e);
    logToFile(`FATAL: ${e.message}`);
});
