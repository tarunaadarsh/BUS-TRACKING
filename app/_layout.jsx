import { Stack } from 'expo-router';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider } from '../contexts/AuthContext';
import { BusProvider } from '../contexts/BusContext';

export default function RootLayout() {
    return (
        <SafeAreaProvider>
            <AuthProvider>
                <BusProvider>
                    <Stack screenOptions={{ headerShown: false }}>
                        <Stack.Screen name="index" />
                        <Stack.Screen name="auth" />
                        <Stack.Screen name="admin" />
                        <Stack.Screen name="driver" />
                        <Stack.Screen name="student" />
                    </Stack>
                </BusProvider>
            </AuthProvider>
        </SafeAreaProvider>
    );
}
