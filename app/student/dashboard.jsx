import { useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { FlatList, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useBusData } from '../../contexts/BusContext';

export default function StudentDashboard() {
    const router = useRouter();
    const { getEnrichedBuses, loading } = useBusData();
    const [search, setSearch] = useState('');

    const buses = getEnrichedBuses();

    const filteredBuses = useMemo(() => {
        if (!search) return buses;
        const q = search.trim().toLowerCase().replace(/\s+/g, '');
        return buses.filter(bus => {
            const routeNo = (bus.routeNo || '').toString().replace(/\s+/g, '').toLowerCase();
            const routeName = (bus.routeName || '').replace(/\s+/g, '').toLowerCase();
            const routeStr = (bus.route || '').replace(/\s+/g, '').toLowerCase();
            if (routeNo.includes(q) || routeName.includes(q) || routeStr.includes(q)) return true;
            if (bus.routeDetails && Array.isArray(bus.routeDetails.stops)) {
                return bus.routeDetails.stops.some(stop => (stop.name || '').replace(/\s+/g, '').toLowerCase().includes(q));
            }
            return false;
        });
    }, [buses, search]);

    const renderBusItem = ({ item }) => (
        <TouchableOpacity
            style={styles.card}
            onPress={() => router.push({
                pathname: "/student/bus-detail",
                params: { id: item.busNumber }
            })}
        >
            <View style={styles.cardHeader}>
                <Text style={styles.busNumber}>
                    {(item.routeNo ? item.routeNo + ' ' : '') + (item.routeName || item.route || item.busNumber)}
                </Text>
                <View style={[styles.badge, item.status === 'ACTIVE' ? styles.activeBadge : styles.inactiveBadge]}>
                    <Text style={styles.badgeText}>{item.status === 'ACTIVE' ? 'Active' : 'Not Driving'}</Text>
                </View>
            </View>

            <Text style={styles.routeName}>{item.busNumber}</Text>

            <View style={styles.infoRow}>
                <Text style={styles.infoText}>Seats: {item.availableSeats ?? item.totalSeats}/{item.totalSeats}</Text>
                <Text style={styles.infoText}>{item.type}</Text>
            </View>
        </TouchableOpacity>
    );

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.header}>
                <Text style={styles.title}>All Buses</Text>
                <TextInput
                    style={styles.searchInput}
                    placeholder="Search Bus No, Route, or Location..."
                    value={search}
                    onChangeText={setSearch}
                />
            </View>

            <FlatList
                data={filteredBuses}
                renderItem={renderBusItem}
                keyExtractor={item => item.busNumber}
                contentContainerStyle={styles.listContent}
                ListEmptyComponent={
                    <Text style={styles.emptyText}>
                        {loading ? 'Loading buses...' : 'No buses found matching your search.'}
                    </Text>
                }
            />
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#f5f5f5',
    },
    header: {
        padding: 20,
        backgroundColor: '#fff',
        borderBottomWidth: 1,
        borderBottomColor: '#eee',
    },
    title: {
        fontSize: 24,
        fontWeight: 'bold',
        marginBottom: 15,
    },
    searchInput: {
        backgroundColor: '#f0f0f0',
        padding: 12,
        borderRadius: 8,
        fontSize: 16,
    },
    listContent: {
        padding: 15,
    },
    card: {
        backgroundColor: '#fff',
        borderRadius: 12,
        padding: 16,
        marginBottom: 12,
        shadowColor: '#000',
        shadowOpacity: 0.05,
        shadowRadius: 5,
        elevation: 2,
    },
    cardHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 8,
    },
    busNumber: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#333',
    },
    routeName: {
        fontSize: 16,
        color: '#555',
        marginBottom: 12,
    },
    badge: {
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 6,
    },
    activeBadge: {
        backgroundColor: '#E8F5E9',
    },
    inactiveBadge: {
        backgroundColor: '#FFEBEE',
    },
    badgeText: {
        fontSize: 12,
        fontWeight: '600',
        color: '#333',
    },
    infoRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
    },
    infoText: {
        color: '#888',
        fontSize: 14,
    },
    emptyText: {
        textAlign: 'center',
        marginTop: 50,
        color: '#999',
        fontSize: 16,
    }
});
