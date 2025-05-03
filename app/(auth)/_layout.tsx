// app/(auth)/_layout.tsx
import { Stack } from 'expo-router';
import AuthGate from "../../src/components/AuthGate";

export default function AuthStackLayout() {
    return (
            <Stack screenOptions={{ headerShown: false }} />
    );
}
