const fs = require('fs');
const path = require('path');

const inputPath = path.join(__dirname, '../transport/cleaned_routes.txt');
const outputPath = path.join(__dirname, '../app/data/clean_routes.json');

try {
    const content = fs.readFileSync(inputPath, 'utf-8');
    const lines = content.split(/\r?\n/);

    const routes = [];
    let currentRoute = null;

    for (let line of lines) {
        line = line.trim();
        if (!line) continue;

        if (line.toUpperCase().startsWith('ROUTE NO')) {
            // Save previous
            if (currentRoute) routes.push(currentRoute);

            // Parse header: "ROUTE NO: 32 KANCHIPURAM 1"
            const match = line.match(/ROUTE\s*NO[:\s]*([0-9A-Za-z-]+)\s*(.*)/i);
            const routeNo = match ? match[1].trim() : '';
            const routeName = match ? match[2].trim() : '';

            currentRoute = {
                routeNo,
                routeName,
                stops: []
            };
        } else {
            if (currentRoute) {
                // Heuristic: If line implies a time (digits and dots/colon), treat as time
                // The format in txt is: Time \n Name \n Time \n Name...
                // But sometimes line contains both?
                // Looking at the file:
                // 5.3
                // Ennore Bus stop
                // So it alternates Time then Name.

                // We need to be careful. Let's look at the structure.
                // It seems strictly Time \n Name.
                // But let's build a buffer.

                if (!currentRoute.tempTime) {
                    // Expecting time
                    if (/^[\d.]+$/.test(line)) {
                        currentRoute.tempTime = line;
                    } else {
                        // Maybe it's a name? If we desync?
                        // Assume it's a name associated with previous time? No.
                        // Let's assume the file is well-formed: Time, Name, Time, Name.
                        console.warn(`Expected time but got "${line}" in route ${currentRoute.routeNo}`);
                    }
                } else {
                    // Expecting name
                    currentRoute.stops.push({
                        time: currentRoute.tempTime,
                        name: line
                    });
                    currentRoute.tempTime = null;
                }
            }
        }
    }
    // Push last
    if (currentRoute) routes.push(currentRoute);

    // Clean up temp props
    routes.forEach(r => delete r.tempTime);

    fs.writeFileSync(outputPath, JSON.stringify(routes, null, 2), 'utf-8');
    console.log(`Converted ${routes.length} routes to ${outputPath}`);

} catch (e) {
    console.error(e);
}
