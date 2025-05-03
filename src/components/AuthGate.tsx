// src/components/AuthGate.tsx
import { ReactNode, useEffect } from 'react';
import { useRouter, useSegments } from 'expo-router';
import { useAuth } from '../services/Auth';
import { supabase } from '../utils/supabase';
import { useState } from 'react';

/* ------------------------------------------------------------------ */
/* Hook: Prüft, ob es einen profiles-Eintrag für den User gibt        */
function useProfileCompleted(userId?: string) {
    const [status, setStatus] = useState<boolean | null>(null); // null = loading

    useEffect(() => {
        if (!userId) {
            setStatus(null); // not logged in
            return;
        }

        supabase
            .from('profiles')
            .select('profileId')
            .eq('profileId', userId)
            .single()
            .then(({ data, error }) => {
                setStatus(!error && !!data);
            });
    }, [userId]);

    return status;
}

/* ------------------------------------------------------------------ */
/* Redirect-Gate: entscheidet zentral, welche Route erlaubt ist       */
export default function AuthGate({ children }: { children: ReactNode }) {
    const { session } = useAuth();
    const profileDone = useProfileCompleted(session?.user?.id);
    const segments = useSegments();
    const router = useRouter();

    // 1) still loading?
    if (session === undefined || profileDone === null) {
        return null;
    }

    // Determine desired route
    const inAuthStack = segments[0] === '(auth)';
    let target: string | null = null;

    if (!session && !inAuthStack) {
        target = '/login';
    } else if (session && profileDone && inAuthStack) {
        target = '/homeScreen';
    } else {
        const onQuestionnaire =
            segments[segments.length - 1] === 'QuestionaireScreen';
        if (session && !profileDone && !onQuestionnaire) {
            target = '/QuestionaireScreen';
        }
    }

    // 2) navigate as side-effect
    useEffect(() => {
        if (target) {
            router.replace(target);
        }
    }, [target, router]);

    // 3) while redirecting, render nothing
    if (target) {
        return null;
    }

    // 4) we’re in the right place → render children
    return <>{children}</>;
}
