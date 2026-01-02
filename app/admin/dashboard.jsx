import { useRouter } from 'expo-router';
import React from 'react';
import { FlatList, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../../contexts/AuthContext';
import { useBusData } from '../../contexts/BusContext';

export default function AdminDashboard() {
    const router = useRouter();
    const { signOut } = useAuth();
    const { buses } = useBusData();

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.header}>
                <Text style={styles.title}>Admin Panel</Text>
                <TouchableOpacity onPress={signOut}><Text style={styles.logout}>Logout</Text></TouchableOpacity>
            </View>

            <View style={styles.statsContainer}>
                <View style={styles.statBox}>
                    <Text style={styles.statNum}>{buses.length}</Text>
                    <Text style={styles.statLabel}>Total Buses</Text>
                </View>
                <View style={styles.statBox}>
                    <Text style={styles.statNum}>{buses.filter(b => b.status === 'ACTIVE').length}</Text>
                    <Text style={styles.statLabel}>Active Now</Text>
                </View>
            </View>

            <View style={styles.actions}>
                <TouchableOpacity style={styles.actionBtn} onPress={() => router.push('/(admin)/add-bus')}>
                    <Text style={styles.actionText}>+ Add New Bus</Text>
                </TouchableOpacity>
            </View>

            <Text style={styles.sectionTitle}>Recent Buses</Text>
            <FlatList
                data={buses}
                keyExtractor={item => item.busNumber}
                renderItem={({ item }) => (
                    <View style={styles.listItem}>
                        <Text style={styles.busId}>{item.busNumber}</Text>
                        <Text>{item.routeName}</Text>
                        <Text style={{ color: item.status === 'ACTIVE' ? 'green' : 'gray' }}>{item.status}</Text>
                    </View>
                )}
            />
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#f4f4f4' },
    header: { padding: 20, backgroundColor: '#fff', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    title: { fontSize: 22, fontWeight: 'bold' },
    logout: { color: 'red' },
    statsContainer: { flexDirection: 'row', padding: 20, gap: 10 },
    statBox: { flex: 1, backgroundColor: '#fff', padding: 20, borderRadius: 10, alignItems: 'center', elevation: 2 },
    statNum: { fontSize: 24, fontWeight: 'bold', color: '#007AFF' },
    statLabel: { color: '#666' },
    actions: { padding: 20 },
    actionBtn: { backgroundColor: '#333', padding: 15, borderRadius: 8, alignItems: 'center' },
    actionText: { color: '#fff', fontWeight: 'bold' },
    sectionTitle: { marginLeft: 20, fontSize: 18, fontWeight: 'bold', marginBottom: 10 },
    listItem: { backgroundColor: '#fff', padding: 15, marginHorizontal: 20, marginBottom: 10, borderRadius: 8, flexDirection: 'row', justifyContent: 'space-between', elevation: 1 },
    busId: { fontWeight: 'bold' }
});
