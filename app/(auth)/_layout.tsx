import { Stack, Redirect } from 'expo-router';
import { useAuth } from '../../src/services/Auth';

export default function AuthLayout() {
  const { session } = useAuth();
  if (session === undefined) return null;
  if (session) {
    return <Redirect href="/" />;
  }

  return <Stack screenOptions={{ headerShown: false }} />;
}
