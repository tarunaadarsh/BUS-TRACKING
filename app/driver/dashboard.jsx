import * as Location from 'expo-location';
import { doc, updateDoc } from 'firebase/firestore';
import React, { useEffect, useState } from 'react';
import { Alert, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../../contexts/AuthContext';
import { useBusData } from '../../contexts/BusContext';
import { db } from '../../firebase';

export default function DriverDashboard() {
    const { user, signOut } = useAuth();
    const { getBusByNumber } = useBusData();
    const [isDriving, setIsDriving] = useState(false);
    const [currentBus, setCurrentBus] = useState(null);

    // In a real app, 'assignedBusId' would come from the User profile in AuthContext
    // For demo, we might need to pick a bus or assume user.assignedBusId exists
    const assignedBusId = user?.assignedBusId || 'TN85Y2133'; // Default for testing if null

    useEffect(() => {
        if (assignedBusId) {
            const bus = getBusByNumber(assignedBusId);
            setCurrentBus(bus);
            if (bus?.status === 'ACTIVE') setIsDriving(true);
        }
    }, [assignedBusId, getBusByNumber]);

    const toggleTrip = async () => {
        if (!currentBus) return;

        const newStatus = isDriving ? 'NOT_DRIVING' : 'ACTIVE';

        try {
            const busRef = doc(db, 'buses', currentBus.busNumber);
            await updateDoc(busRef, {
                status: newStatus,
                // If stopping, maybe clear location or set to depot?
            });
            setIsDriving(!isDriving);
            Alert.alert('Status Updated', `Trip ${isDriving ? 'Ended' : 'Started'}`);

            if (!isDriving) { // If just started
                startLocationTracking();
            }
        } catch (error) {
            Alert.alert('Error', 'Failed to update status');
            console.error(error);
        }
    };

    const startLocationTracking = async () => {
        // Basic permissions check
        let { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted') {
            Alert.alert('Permission to access location was denied');
            return;
        }

        // This is a one-off update for demo. 
        // In real app, utilize Location.watchPositionAsync
        let location = await Location.getCurrentPositionAsync({});
        updateBusLocation(location.coords);
    };

    const updateBusLocation = async (coords) => {
        if (!currentBus) return;
        try {
            const busRef = doc(db, 'buses', currentBus.busNumber);
            await updateDoc(busRef, {
                location: {
                    latitude: coords.latitude,
                    longitude: coords.longitude
                }
            });
        } catch (e) {
            console.error("Loc update failed", e);
        }
    }

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.header}>
                <Text style={styles.title}>Driver Dashboard</Text>
                <TouchableOpacity onPress={signOut}>
                    <Text style={styles.logout}>Logout</Text>
                </TouchableOpacity>
            </View>

            <View style={styles.content}>
                <Text style={styles.welcome}>Welcome, {user?.displayName || 'Driver'}</Text>

                {currentBus ? (
                    <View style={styles.busCard}>
                        <Text style={styles.busNo}>{currentBus.busNumber}</Text>
                        <Text style={styles.route}>{currentBus.routeName}</Text>

                        <View style={styles.statusRow}>
                            <Text style={styles.statusLabel}>Status:</Text>
                            <Text style={[styles.statusValue, { color: isDriving ? 'green' : 'red' }]}>
                                {isDriving ? 'ON TRIP' : 'IDLE'}
                            </Text>
                        </View>

                        <TouchableOpacity
                            style={[styles.actionBtn, { backgroundColor: isDriving ? '#D32F2F' : '#388E3C' }]}
                            onPress={toggleTrip}
                        >
                            <Text style={styles.btnText}>{isDriving ? 'END TRIP' : 'START TRIP'}</Text>
                        </TouchableOpacity>
                    </View>
                ) : (
                    <Text>Loading assigned bus...</Text>
                )}
            </View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#f8f9fa' },
    header: {
        padding: 20,
        backgroundColor: '#fff',
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        elevation: 2,
    },
    title: { fontSize: 20, fontWeight: 'bold' },
    logout: { color: 'red', fontWeight: '600' },
    content: { padding: 20 },
    welcome: { fontSize: 18, marginBottom: 20, color: '#555' },
    busCard: {
        backgroundColor: '#fff',
        padding: 24,
        borderRadius: 16,
        alignItems: 'center',
        elevation: 4,
    },
    busNo: { fontSize: 32, fontWeight: 'bold', color: '#333' },
    route: { fontSize: 18, color: '#666', marginBottom: 20 },
    statusRow: { flexDirection: 'row', marginBottom: 30 },
    statusLabel: { fontSize: 18, marginRight: 10 },
    statusValue: { fontSize: 18, fontWeight: 'bold' },
    actionBtn: {
        paddingVertical: 16,
        paddingHorizontal: 40,
        borderRadius: 30,
        width: '100%',
        alignItems: 'center',
    },
    btnText: { color: '#fff', fontSize: 18, fontWeight: 'bold', letterSpacing: 1 },
});
