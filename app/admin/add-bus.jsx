import { useRouter } from 'expo-router';
import { doc, setDoc } from 'firebase/firestore';
import React, { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { db } from '../../firebase';

export default function AddBus() {
    const router = useRouter();
    const [form, setForm] = useState({
        busNumber: 'TN00X0000',
        routeName: '',
        routeNo: '',
        driverName: '',
        driverPhone: '',
        totalSeats: '60',
        type: 'Non-AC'
    });

    const handleSubmit = async () => {
        try {
            await setDoc(doc(db, "buses", form.busNumber), {
                ...form,
                status: 'NOT_DRIVING',
                isVisible: true
            });
            Alert.alert("Success", "Bus added!");
            router.back();
        } catch (e) {
            Alert.alert("Error", e.message);
        }
    };

    return (
        <ScrollView style={styles.container}>
            <Text style={styles.header}>Add New Bus</Text>

            <View style={styles.formGroup}>
                <Text style={styles.label}>Bus Number</Text>
                <TextInput style={styles.input} value={form.busNumber} onChangeText={t => setForm({ ...form, busNumber: t })} />
            </View>

            <View style={styles.formGroup}>
                <Text style={styles.label}>Route Name</Text>
                <TextInput style={styles.input} value={form.routeName} onChangeText={t => setForm({ ...form, routeName: t })} />
            </View>

            <View style={styles.formGroup}>
                <Text style={styles.label}>Route No</Text>
                <TextInput style={styles.input} value={form.routeNo} onChangeText={t => setForm({ ...form, routeNo: t })} />
            </View>

            <TouchableOpacity style={styles.submitBtn} onPress={handleSubmit}>
                <Text style={styles.btnText}>Save Bus</Text>
            </TouchableOpacity>
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, padding: 20 },
    header: { fontSize: 24, fontWeight: 'bold', marginBottom: 20 },
    formGroup: { marginBottom: 15 },
    label: { marginBottom: 5, color: '#555' },
    input: { borderWidth: 1, borderColor: '#ddd', padding: 10, borderRadius: 5, backgroundColor: '#fff' },
    submitBtn: { backgroundColor: '#007AFF', padding: 15, borderRadius: 8, alignItems: 'center' },
    btnText: { color: '#fff', fontWeight: 'bold' }
});
