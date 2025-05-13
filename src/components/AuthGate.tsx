// src/components/AuthGate.tsx
import { ReactNode, useEffect, useState } from 'react';
import { useRouter, useSegments } from 'expo-router';

import { useAuth } from '../services/Auth';
import { supabase } from '../utils/supabase';

/* ------------------------------------------------------------------ */
/* One hook → fetches both profile flags in a single query          */
/* ------------------------------------------------------------------ */
type ProgressState = {
    loading: boolean;                 // true  = still fetching from DB
    questionnaireDone: boolean | null; // null = not fetched yet
    profileCompleted : boolean | null; // null = not fetched yet
};

function useProfileProgress(userId?: string): ProgressState {

    const [state, setState] = useState<ProgressState>({
        loading: true,
        questionnaireDone: null,
        profileCompleted : null,
    });

    useEffect(() => {
        // No user → wait until we know the userId
        if (!userId) return;

        setState(prev => ({ ...prev, loading: true }));

        const fetch = async () => {
            const { data, error } = await supabase
                .from('profiles')
                .select('questionnaire_completed, profile_completed')
                .eq('profileId', userId)      // change to .eq('id', userId) if required
                .maybeSingle();

            if (error) {
                console.error('[useProfileProgress] DB error:', error);
                // Treat DB errors as "not yet completed"
                setState({
                    loading: false,
                    questionnaireDone: false,
                    profileCompleted : false,
                });
                return;
            }

            setState({
                loading: false,
                questionnaireDone: !!data?.questionnaire_completed,
                profileCompleted : !!data?.profile_completed,
            });
        };

        fetch();
    }, [userId]);

    return state;
}

/* ------------------------------------------------------------------ */
/* 🚪 AuthGate                                                         */
/* ------------------------------------------------------------------ */
export default function AuthGate({ children }: { children: ReactNode }) {
    /* ---------- stable hook order ---------- */
    const { session } = useAuth();                         // useContext
    const progress     = useProfileProgress(session?.user?.id);
    const segments     = useSegments();                    // useSyncExternalStore
    const router       = useRouter();                      // useSyncExternalStore

    /* ---------- derived helper values ---------- */
    const inAuth     = segments[0] === 'login';
    const atQuestion = segments.includes('questionaire');
    const leaf       = segments[segments.length - 1] || '';

    /* ---------- loading state ---------- */
    const loading =
        session === undefined ||                 // we still don’t know the session
        (session !== null && progress.loading);

    /* ---------- choose target route ---------- */
    let target: string | undefined;

    if (!loading) {
        if (!session) {
            if (!inAuth) target = '/login';
        } else {
            const { questionnaireDone, profileCompleted } = progress;

            if (!questionnaireDone && !profileCompleted) {
                target = '/completeProfile';
            } else if (!questionnaireDone && profileCompleted && !atQuestion) {
                target = '/questionaire';
            } else if (questionnaireDone && (inAuth || atQuestion)) {
                target = '/';
            }
        }
    }


    /* ---------- redirect effect ---------- */
    useEffect(() => {
        if (!target) return;
        const leafTarget = target.replace('/', '');
        if (leaf !== leafTarget) {
            router.replace(target);
        }
    }, [target, leaf, router]);

    /* ---------- render guard ---------- */
    if (loading) return null;                                      // still loading
    if (target && leaf !== target.replace('/', '')) return null;   // while redirecting

    /* ---------- ready ---------- */
    return <>{children}</>;
}
