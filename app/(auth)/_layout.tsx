// app/(auth)/_layout.tsx
import { Stack, Redirect } from 'expo-router';
import { useAuth } from '../../src/services/Auth';

export default function AuthLayout() {
    const { session } = useAuth();

    // 1. Noch nicht geladen → nichts rendern
    if (session === undefined) return null;

    // 2. Session vorhanden → sofort zurück ins Haupt-Stack
    if (session) {
        return <Redirect href="/" />;
    }

    // 3. Kein Login → Auth-Screens anzeigen
    return <Stack screenOptions={{ headerShown: false }} />;
}