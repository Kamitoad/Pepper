import { Stack } from 'expo-router';
import { AuthProvider, useAuth } from '../src/services/Auth';
import { supabase } from '../src/utils/supabase';
import { useEffect, useState } from 'react';
import { useRouter, useSegments, Slot } from 'expo-router';
import AuthGate from "../src/components/AuthGate";



/* ------------------------------------------------------------------ */
export default function RootLayout() {
    return (
        <AuthProvider>
                    <Slot />
        </AuthProvider>
    );
}
