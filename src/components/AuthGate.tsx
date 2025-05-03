// src/components/AuthGate.tsx
import { ReactNode, useEffect } from 'react';
import { useRouter, useSegments } from 'expo-router';
import { useAuth } from '../services/Auth';
import { supabase } from '../utils/supabase';
import { useState } from 'react';

function useProfileCompleted(userId?: string) {
    const [completed, setCompleted] = useState<boolean | null>(null);
    useEffect(() => {
        if (!userId) {
            // signed out → no profile
            setCompleted(false);
            return;
        }
        supabase
            .from('profiles')
            .select('profileId')
            .eq('profileId', userId)
            .single()
            .then(({ data, error }) => {
                setCompleted(!!data && !error);
            });
    }, [userId]);
    return completed;
}

export default function AuthGate({ children }: { children: ReactNode }) {
    const { session } = useAuth();
    const profileDone = useProfileCompleted(session?.user?.id);
    const segments = useSegments();
    const router = useRouter();

    // figure out where we *should* be
    const inAuth     = segments[0] === '(auth)';
    const atQuestion = segments.includes('questionaire');

    let target: string | undefined;
    if (!session && !inAuth) {
        target = '/login';
    } else if (session && !profileDone && !atQuestion) {
        target = '/questionaire';
    } else if (session && profileDone && inAuth) {
        target = '/';
    }

    // ——— navigation effect must be up here, unconditionally ———
    useEffect(() => {
        // only navigate when auth+profile are settled, and we have a target
        if (session !== undefined && profileDone !== null && target) {
            router.replace(target);
        }
    }, [session, profileDone, target]);

    // still loading auth or profile? show nothing until we know who we are
    if (session === undefined || profileDone === null) {
        return null;
    }

    // if we did fire a redirect target, hide the UI until replace() finishes
    if (target) {
        return null;
    }

    // otherwise we're exactly where we belong
    return <>{children}</>;
}
