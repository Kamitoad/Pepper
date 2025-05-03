import { StyleSheet, Text, View } from 'react-native';
import GoogleAuth from "./src/screens/GoogleAuth";
import {supabase} from "./src/utils/supabase";
import {useEffect, useState} from "react";
import {AuthProvider, useAuth} from "./src/services/Auth";

const AppContent = () => {

  // Access the current session from the AuthContext
  const { session } = useAuth();

  const [hasFinishedRegistration, setHasFinishedRegistration] = useState<boolean | null>(null);

  useEffect(() => {
    const checkProfile = async () => {
      if (!session?.user?.id) return;

      const { data, error } = await supabase
        .from('profiles')
        .select('profileId')
        .eq('profileId', session.user.id)
        .single();

      if (error || !data) {
        // No profile-entry in SupaBase found
        setHasFinishedRegistration(false);
      } else {
        // Profile-entry exists in SupaBase
        setHasFinishedRegistration(true);
      }
    };

    checkProfile();
  }, [session]);

  return (
    <View style={styles.container}>
      <Text>Open up App.tsx to start working on your app! There should be a button</Text>
      <GoogleAuth />
      <Text>Hallo {session?.user?.id}</Text>
      <Text>Registration completed? {hasFinishedRegistration === null ? '...' : hasFinishedRegistration ? 'Yes' : 'No'}</Text>
    </View>
  );
};

// Main App component - wraps the app content in the AuthProvider
// This ensures that all child components can access the auth state
export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
});