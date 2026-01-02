import { FirebaseRecaptchaVerifierModal } from 'expo-firebase-recaptcha';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { PhoneAuthProvider, signInWithCredential, signInWithPhoneNumber } from 'firebase/auth';
import React, { useRef, useState } from 'react';
import { ActivityIndicator, Alert, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { auth } from '../../firebase';

export default function Login() {
    const router = useRouter();
    const { role } = useLocalSearchParams();
    const [phoneNumber, setPhoneNumber] = useState('');
    const [verificationCode, setVerificationCode] = useState('');
    const [verificationId, setVerificationId] = useState(null);
    const [loading, setLoading] = useState(false);
    const recaptchaVerifier = useRef(null);

    // NOTE: For Expo Go, you need 'expo-firebase-recaptcha'. 
    // If not installed, run: npx expo install expo-firebase-recaptcha
    // And ensure you have a minimal firebase config for web in firebase.js

    const handleSendCode = async () => {
        if (!phoneNumber) {
            Alert.alert('Error', 'Please enter a valid phone number');
            return;
        }
        setLoading(true);
        try {
            const formattedPhone = phoneNumber.startsWith('+') ? phoneNumber : `+91${phoneNumber}`;

            // Correct Modular SDK Syntax:
            const vid = await signInWithPhoneNumber(auth, formattedPhone, recaptchaVerifier.current);
            setVerificationId(vid);
            Alert.alert('Success', 'OTP sent to your phone');
        } catch (error) {
            console.error(error);
            Alert.alert('Error', 'Failed to send OTP: ' + error.message);
        } finally {
            setLoading(false);
        }
    };

    const handleVerifyCode = async () => {
        if (!verificationCode || !verificationId) {
            Alert.alert('Error', 'Please enter the code');
            return;
        }
        setLoading(true);
        try {
            const credential = PhoneAuthProvider.credential(verificationId.verificationId, verificationCode);
            await signInWithCredential(auth, credential);
            Alert.alert('Success', 'Logged in successfully!');

            if (role === 'admin') router.replace('/(admin)/dashboard');
            else router.replace('/(driver)/dashboard');
        } catch (error) {
            console.error(error);
            Alert.alert('Error', 'Invalid OTP');
        } finally {
            setLoading(false);
        }
    };

    return (
        <View style={styles.container}>
            <FirebaseRecaptchaVerifierModal
                ref={recaptchaVerifier}
                firebaseConfig={auth.app.options}
            // attemptInvisibleVerification={true} 
            />

            <Text style={styles.header}>{role === 'admin' ? 'Admin' : 'Driver'} Login</Text>

            {!verificationId ? (
                <>
                    <Text style={styles.label}>Phone Number</Text>
                    <TextInput
                        style={styles.input}
                        placeholder="+91 99999 99999"
                        value={phoneNumber}
                        onChangeText={setPhoneNumber}
                        keyboardType="phone-pad"
                        autoComplete="tel"
                    />
                    <TouchableOpacity style={styles.button} onPress={handleSendCode} disabled={loading}>
                        {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Send OTP</Text>}
                    </TouchableOpacity>
                </>
            ) : (
                <>
                    <Text style={styles.label}>Enter OTP</Text>
                    <TextInput
                        style={styles.input}
                        placeholder="123456"
                        value={verificationCode}
                        onChangeText={setVerificationCode}
                        keyboardType="number-pad"
                    />
                    <TouchableOpacity style={styles.button} onPress={handleVerifyCode} disabled={loading}>
                        {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Verify OTP</Text>}
                    </TouchableOpacity>
                </>
            )}

            <TouchableOpacity onPress={() => router.back()} style={{ marginTop: 20 }}>
                <Text style={{ color: '#666' }}>Cancel</Text>
            </TouchableOpacity>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        padding: 20,
        justifyContent: 'center',
        backgroundColor: '#fff'
    },
    header: {
        fontSize: 24,
        fontWeight: 'bold',
        marginBottom: 30,
        textAlign: 'center'
    },
    label: {
        fontSize: 16,
        marginBottom: 8,
        color: '#333'
    },
    input: {
        borderWidth: 1,
        borderColor: '#ddd',
        padding: 15,
        borderRadius: 8,
        fontSize: 16,
        marginBottom: 20,
        backgroundColor: '#f9f9f9'
    },
    button: {
        backgroundColor: '#007AFF',
        padding: 15,
        borderRadius: 8,
        alignItems: 'center'
    },
    buttonText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: 'bold'
    }
});
