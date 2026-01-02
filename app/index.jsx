import { Redirect, useRouter } from 'expo-router';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../contexts/AuthContext';

export default function Index() {
    const router = useRouter();
    const { user, role, loading } = useAuth();

    if (loading) {
        return (
            <View style={styles.container}>
                <ActivityIndicator size="large" color="#007AFF" />
            </View>
        );
    }

    // Redirect if logged in
    if (user && role === 'admin') return <Redirect href="/admin/dashboard" />;
    if (user && role === 'driver') return <Redirect href="/driver/dashboard" />;

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.content}>
                <Text style={styles.title}>Campus Bus Tracker</Text>
                <Text style={styles.subtitle}>Track your college bus in real-time</Text>

                <View style={styles.cardContainer}>
                    <TouchableOpacity
                        style={[styles.card, { backgroundColor: '#4CAF50' }]}
                        onPress={() => router.push('/student/dashboard')}
                    >
                        <Text style={styles.cardTitle}>Student / Public</Text>
                        <Text style={styles.cardDesc}>View Bus Status & Routes</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={[styles.card, { backgroundColor: '#2196F3' }]}
                        onPress={() => router.push('/auth/login?role=driver')}
                    >
                        <Text style={styles.cardTitle}>Driver Login</Text>
                        <Text style={styles.cardDesc}>Manage Trip & Location</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={[styles.card, { backgroundColor: '#607D8B' }]}
                        onPress={() => router.push('/auth/login?role=admin')}
                    >
                        <Text style={styles.cardTitle}>Admin Login</Text>
                        <Text style={styles.cardDesc}>Manage Buses & Routes</Text>
                    </TouchableOpacity>
                </View>
            </View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#f5f5f5',
        justifyContent: 'center',
        alignItems: 'center',
    },
    content: {
        width: '90%',
        alignItems: 'center',
    },
    title: {
        fontSize: 32,
        fontWeight: 'bold',
        color: '#333',
        marginBottom: 10,
        textAlign: 'center',
    },
    subtitle: {
        fontSize: 16,
        color: '#666',
        marginBottom: 40,
        textAlign: 'center',
    },
    cardContainer: {
        width: '100%',
        gap: 15,
    },
    card: {
        padding: 20,
        borderRadius: 12,
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 3,
    },
    cardTitle: {
        color: 'white',
        fontSize: 20,
        fontWeight: 'bold',
        marginBottom: 5,
    },
    cardDesc: {
        color: 'rgba(255,255,255,0.9)',
        fontSize: 14,
    },
});
