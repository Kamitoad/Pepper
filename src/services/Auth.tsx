import { createContext, useContext, useEffect, useState } from 'react';
import { Session } from '@supabase/supabase-js';
import { supabase } from '../utils/supabase';

// It is weather the Supabase session or null if the user is not authenticated
type AuthContextType = {
  session: Session | null;
};

// Default null if user not authentificated
const AuthContext = createContext<AuthContextType>({ session: null });

// Managing authentification state, wrapped around app (with {children})
export const AuthProvider = ({ children }) => {

  // Store current user session
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  // When mounted on component
  useEffect(() => {
    // Get current session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
    });

    // Check Sign ins and Sign outs (subscribes SupaBase)
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
    });

    // When unmounted, unsubscribe
    return () => {
      listener.subscription.unsubscribe();
    };
  }, []);

  // Provide session value via prop to all children
  return (
      <AuthContext.Provider value={{ session }}>
        {children}
      </AuthContext.Provider>
  );
};

// Custom hook to access auth context in any component
export const useAuth = () => useContext(AuthContext);