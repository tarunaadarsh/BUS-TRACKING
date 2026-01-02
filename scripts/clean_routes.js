const fs = require('fs');
const path = require('path');

const csvFilePath = path.join(__dirname, '../transport/25-26 transport-All year combined name list.csv');
const outputFilePath = path.join(__dirname, '../transport/cleaned_routes.txt');

function cleanRoutes() {
    console.log('Reading CSV file...');
    
    let lines = [];
    try {
        const fileContent = fs.readFileSync(csvFilePath, 'utf-8');
        lines = fileContent.split(/\r?\n/);
        console.log(`File read. Total lines: ${lines.length}`);
    } catch (e) {
        console.error(`Error reading file: ${e.message}`);
        return;
    }

    const cleanedRoutes = [];
    let currentRouteNo = null;
    let currentRouteName = null;
    let currentStops = [];
    let inStudentDataSection = false;
    let inRouteStopsSection = false;

    for (let i = 0; i < lines.length; i++) {
        const raw = lines[i];
        if (!raw || !raw.trim()) {
            // Empty line - end current section
            if (inRouteStopsSection && currentStops.length > 0) {
                // Save current route
                cleanedRoutes.push({
                    routeNo: currentRouteNo,
                    routeName: currentRouteName,
                    stops: [...currentStops]
                });
                currentStops = [];
            }
            inRouteStopsSection = false;
            inStudentDataSection = false;
            continue;
        }

        const line = raw.trim();
        const parts = (line.match(/(?:^|,)("(?:[^"]+|"")*"|[^,]*)/g) || [])
            .map(entry => entry.replace(/^,/, '').replace(/^"(.*)"$/, '$1').trim());

        if (!parts || parts.length === 0) continue;

        const first = (parts[0] || '').toUpperCase();

        // Check for ROUTE NO header
        if (first.includes('ROUTE NO') || /ROUTE\s*NO/i.test(parts[0])) {
            const header = line; // Use original line for better matching
            const match = header.match(/ROUTE\s*NO[:\s]*([0-9A-Za-z-]+)\s*(.*?)(?:,|$)/i);
            const routeNo = match ? (match[1] || '').trim() : ((parts[0].match(/\d+/) || [''])[0]);
            let routeName = match ? (match[2] || '').trim() : '';
            // If routeName is empty, try parts[1]
            if (!routeName && parts[1]) {
                routeName = parts[1].trim();
            }
            // Clean route name - remove trailing commas
            routeName = routeName.replace(/,+$/, '').trim();
            
            // Save previous route if exists
            if (currentRouteNo && currentStops.length > 0) {
                cleanedRoutes.push({
                    routeNo: currentRouteNo,
                    routeName: currentRouteName,
                    stops: [...currentStops]
                });
            }
            
            // Start new route
            // If we're starting the same route again (student data section), don't overwrite
            if (currentRouteNo === routeNo && currentStops.length > 0) {
                // This is a duplicate route header (likely student data section), skip it
                inRouteStopsSection = false;
                inStudentDataSection = true;
                continue;
            }
            
            currentRouteNo = routeNo;
            currentRouteName = routeName;
            currentStops = [];
            inRouteStopsSection = false;
            inStudentDataSection = false;
            continue;
        }

        // Check if this is a student data header
        if (first.includes('REG.NO') || first.includes('NAME OF THE STUDENT') || 
            (first.includes('SL.NO') && (parts[1]?.toUpperCase().includes('REG') || parts[2]?.toUpperCase().includes('STUDENT')))) {
            inStudentDataSection = true;
            inRouteStopsSection = false;
            continue;
        }

        // Check if this is a route stops header (BOARDING PLACE)
        // Pattern: SL.NO,BOARDING PLACE or SL.NO,,BOARDING PLACE
        if (first.includes('SL.NO') || first.includes('SL.')) {
            const secondCol = (parts[1] || '').toUpperCase();
            const thirdCol = (parts[2] || '').toUpperCase();
            const fullLine = line.toUpperCase();
            
            if (secondCol.includes('BOARDING') || secondCol.includes('PLACE') || 
                thirdCol.includes('BOARDING') || thirdCol.includes('PLACE') ||
                fullLine.includes('BOARDING PLACE')) {
                inRouteStopsSection = true;
                inStudentDataSection = false;
                continue;
            }
        }

        // Skip student data sections
        if (inStudentDataSection) {
            continue;
        }

        // Process route stops (only if we're in a route stops section)
        if (inRouteStopsSection && currentRouteNo) {
            const slNo = parts[0]?.trim() || '';
            const possibleName1 = parts[1]?.trim() || '';
            const possibleName2 = parts[2]?.trim() || '';
            const time1 = parts[3]?.trim() || '';
            const time2 = parts[4]?.trim() || '';
            const time3 = parts[5]?.trim() || '';
            
            // Determine which column has the actual boarding place and time
            // Pattern: SL.NO,BOARDING PLACE,,,TIME,
            // So: parts[0]=SL, parts[1]=NAME, parts[2]=empty, parts[3]=empty, parts[4]=TIME
            let stopName = '';
            let time = '';
            
            if (possibleName2 && !possibleName1) {
                // Pattern: col0=SL, col1=empty, col2=name, col3=empty, col4=time
                stopName = possibleName2;
                time = time2; // time is in col4
            } else if (possibleName1 && !possibleName2) {
                // Pattern: col0=SL, col1=name, col2=empty, col3=empty, col4=time
                stopName = possibleName1;
                time = time2; // time is in col4 (parts[4])
            } else if (possibleName1 && possibleName2) {
                // Pattern: col0=SL, col1=name, col2=extra, col3 or col4=time
                stopName = possibleName1 + (possibleName2 ? ' ' + possibleName2 : '');
                time = time2 || time1; // Check both col3 and col4
            }
            
            // Only add if: stop name exists AND time is a valid number pattern (like 6.05, 7, 6.15)
            if (stopName && time && /^[\d.]+$/.test(time)) {
                currentStops.push({ name: stopName, time: time });
            }
        }
    }

    // Save last route if exists
    if (currentRouteNo && currentStops.length > 0) {
        cleanedRoutes.push({
            routeNo: currentRouteNo,
            routeName: currentRouteName,
            stops: [...currentStops]
        });
    }

    // Write cleaned routes to output file
    console.log(`\nFound ${cleanedRoutes.length} routes with stops.`);
    console.log('Writing cleaned routes to file...');

    let output = '';
    for (const route of cleanedRoutes) {
        // Clean route name (remove extra commas and whitespace)
        const cleanRouteName = (route.routeName || '').replace(/,+/g, '').trim();
        output += `ROUTE NO: ${route.routeNo} ${cleanRouteName}\n`;
        for (const stop of route.stops) {
            output += `${stop.time}\n`;
            output += `${stop.name}\n`;
        }
        output += '\n';
    }

    fs.writeFileSync(outputFilePath, output, 'utf-8');
    console.log(`✓ Cleaned routes written to: ${outputFilePath}`);
    console.log(`\nSample output (first route):`);
    const firstRoute = cleanedRoutes[0];
    if (firstRoute) {
        console.log(`\nROUTE NO: ${firstRoute.routeNo} ${firstRoute.routeName}`);
        firstRoute.stops.slice(0, 5).forEach(stop => {
            console.log(`${stop.time}`);
            console.log(`${stop.name}`);
        });
        if (firstRoute.stops.length > 5) {
            console.log('...');
        }
    }
}

cleanRoutes();

