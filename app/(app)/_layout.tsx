// app/(app)/_layout.tsx
import { Stack } from 'expo-router';
import AuthGate from '../../src/components/AuthGate';

export default function AppStackLayout() {
  return (
    <AuthGate>
      <Stack screenOptions={{ headerShown: false }} />
    </AuthGate>
  );
}
