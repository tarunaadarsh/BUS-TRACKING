import { collection, onSnapshot, query } from 'firebase/firestore';
import React, { createContext, useContext, useEffect, useState } from 'react';
import { db } from '../firebase';

const BusContext = createContext({});

export const useBusData = () => useContext(BusContext);

export const BusProvider = ({ children }) => {
    const [buses, setBuses] = useState([]);
    const [routes, setRoutes] = useState([]);
    const [loading, setLoading] = useState(true);
    // Normalize Firestore bus document to match UI schema
    const normalizeFirestoreBus = (data) => {
        // Try to extract routeNo and routeName from route string if missing
        let routeNo = data?.routeNo || '';
        let routeName = data?.routeName || '';
        if ((!routeNo || !routeName) && (data?.route || '')) {
            // Try to split route string like "62 Vallur Kottam"
            const match = (data.route || '').match(/^(\d+)\s+(.+)$/);
            if (match) {
                if (!routeNo) routeNo = match[1];
                if (!routeName) routeName = match[2];
            }
        }
        return {
            number: data?.busNumber || data?.number || '',
            busNumber: data?.busNumber || data?.number || '',
            route: data?.routeName || data?.route || '',
            routeName: routeName || data?.routeName || data?.route || '',
            routeNo: routeNo || '',
            driverName: data?.driverName || 'N/A',
            driverPhone: data?.driverPhone || '',
            totalSeats: data?.totalSeats || 0,
            occupiedSeats: data?.occupiedSeats || 0,
            currentLocation: data?.location || data?.currentLocation || 'Unknown',
            coordinates: data?.coordinates || { latitude: 0, longitude: 0 },
            speed: data?.speed || 0,
            status: data?.status || 'NOT_DRIVING',
            fuel: data?.fuel || 0,
            lastUpdated: data?.lastUpdated || new Date().toISOString(),
            ...data // Spread original to preserve any other fields
        };
    };

    useEffect(() => {
        // Subscribe to buses collection
        const busesQuery = query(collection(db, 'buses'));
        const unsubscribeBuses = onSnapshot(busesQuery, (snapshot) => {
            console.log("BusContext: Received bus snapshot with docs:", snapshot.docs.length);
            const busList = snapshot.docs.map(doc => ({
                id: doc.id,
                docId: doc.id,
                ...normalizeFirestoreBus(doc.data())
            }));
            console.log("BusContext: Bus list mapped:", busList.length);
            setBuses(busList);
        }, (error) => {
            console.error("Error listening to buses:", error);
        });

        // Subscribe to routes collection
        const routesQuery = query(collection(db, 'routes'));
        const unsubscribeRoutes = onSnapshot(routesQuery, (snapshot) => {
            const routeList = snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            }));
            setRoutes(routeList);
            setLoading(false);
        }, (error) => {
            console.error("Error listening to routes:", error);
        });

        return () => {
            unsubscribeBuses();
            unsubscribeRoutes();
        };
    }, []);

    const getBusByNumber = (number) => {
        if (!number) return undefined;
        const norm = (number || '').replace(/\s+/g, '').toLowerCase();
        return buses.find(b =>
            (b.busNumber || '').replace(/\s+/g, '').toLowerCase() === norm ||
            (b.id || '').replace(/\s+/g, '').toLowerCase() === norm ||
            (b.docId || '').replace(/\s+/g, '').toLowerCase() === norm
        );
    };
    const getRouteByNumber = (number) => {
        if (!number) return undefined;
        const norm = (number || '').replace(/\s+/g, '').toLowerCase();
        // Try exact match, then partial match
        return routes.find(r => (r.routeNo || '').replace(/\s+/g, '').toLowerCase() === norm)
            || routes.find(r => (r.routeNo || '').replace(/\s+/g, '').toLowerCase().includes(norm));
    };

    // Helper to join bus with route data
    const getEnrichedBuses = () => {
        return buses.map(bus => {
            const route = routes.find(r => r.routeNo === bus.routeNo);
            return {
                ...bus,
                routeDetails: route || null
            };
        });
    };

    return (
        <BusContext.Provider value={{
            buses,
            routes,
            loading,
            getBusByNumber,
            getRouteByNumber,
            getEnrichedBuses
        }}>
            {children}
        </BusContext.Provider>
    );
};
