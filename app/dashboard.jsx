import { useRouter } from 'expo-router';
import { FlatList, StyleSheet, Text, TextInput, View } from 'react-native';
import BusCard from '../components/BusCard';
import { useBusData } from '../contexts/BusContext';

export default function DashboardScreen() {
    const router = useRouter();
    const { getEnrichedBuses, buses, routes } = useBusData();
    const [search, setSearch] = React.useState('');

    // Helper to filter buses by route no, route name, or boarding point
    const filterBuses = () => {
        const allBuses = getEnrichedBuses ? getEnrichedBuses() : buses;
        if (!search.trim()) return allBuses;
        const q = search.trim().toLowerCase();
        return allBuses.filter(bus => {
            // Normalize all fields for matching
            const routeNo = (bus.routeNo || '').toString().replace(/\s+/g, '').toLowerCase();
            const routeName = (bus.routeName || '').replace(/\s+/g, '').toLowerCase();
            const routeStr = (bus.route || '').replace(/\s+/g, '').toLowerCase();
            const qNorm = q.replace(/\s+/g, '');
            if (routeNo.includes(qNorm)) return true;
            if (routeName.includes(qNorm)) return true;
            if (routeStr.includes(qNorm)) return true;
            // Match any boarding point in the route
            const route = bus.routeDetails || (routes && routes.find(r => (r.routeNo && String(r.routeNo) === String(bus.routeNo))));
            if (route && Array.isArray(route.stops)) {
                return route.stops.some(stop => ((stop.name || '').replace(/\s+/g, '').toLowerCase().includes(qNorm)));
            }
            return false;
        });
    };

    return (
        <View style={styles.container}>
            <Text style={styles.header}>Campus Bus Tracker</Text>
            <TextInput
                style={styles.searchBar}
                placeholder="Search by route no, route name, or boarding point..."
                value={search}
                onChangeText={setSearch}
                autoCapitalize="none"
                autoCorrect={false}
                clearButtonMode="while-editing"
            />
            <FlatList
                data={filterBuses()}
                keyExtractor={(item) => item.id.toString()}
                renderItem={({ item }) => (
                    <BusCard
                        bus={item}
                        onPress={() => router.push(`/bus/${item.busNumber || item.number || item.id}`)}
                    />
                )}
                showsVerticalScrollIndicator={false}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#F4FAFF',
        padding: 15,
    },
    header: {
        fontSize: 22,
        fontWeight: 'bold',
        marginBottom: 15,
    },
    searchBar: {
        backgroundColor: '#fff',
        borderRadius: 8,
        paddingHorizontal: 14,
        paddingVertical: 10,
        fontSize: 16,
        borderWidth: 1,
        borderColor: '#e0e0e0',
        marginBottom: 15,
    },
});
