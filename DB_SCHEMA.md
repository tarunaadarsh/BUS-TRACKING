Firestore Schema (recommended)

Collections:

1) buses (doc id = busNumber or generated id)
- number: string (displayed bus number, e.g., "BUS-001" or "TN1234")
- busNumber: string (same as number)
- routeNo: string
- routeName: string
- route: string (routeName)
- ac: boolean
- totalSeats: number
- driverName: string
- driverPhone: string
- status: string ("Active"|"NOT_DRIVING"|"Maintenance")
- location: { latitude: number, longitude: number } | null
- isVisible: boolean
- timestamp: ISO string
- assignedDriverRef (optional): reference to `/drivers/{driverId}`
- stops: array of stop ids (optional)

Indexes:
- Composite index on `status` and `isVisible` for quick student listing.
- Index on `routeNo` and `routeName` for route search.

2) routes (doc id = routeNo)
- routeNo: string
- routeName: string
- stops: array of stop objects or stop ids
- totalStops: number

3) stops (doc id auto)
- name: string
- seq: number (order)
- expectedTime: string (or minutes offset)
- coordinates: { latitude, longitude }

4) drivers (doc id = phone digits)
- name: string
- phone: string
- assignedBus: busNumber
- updatedAt: ISO string

5) users (doc id = uid or phone digits for driver seeds)
- phone: string
- role: string ("admin" | "driver")
- assignedBus: optional
- createdAt: ISO string

Notes on scaling:
- Keep documents shallow; embed small arrays (stops) when size is small.
- Use batched writes for import to reduce write costs and speed up.
- Use pagination and indexes for listing (limit / startAfter).
- For 6000+ users, Firestore easily supports reads; design to minimize listener fan-out.
- For live location updates, write location to `buses/{id}` (single doc) to keep listeners cheap.
