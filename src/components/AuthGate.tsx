// src/components/AuthGate.tsx
import { ReactNode, useEffect, useState } from 'react';
import { useRouter, useSegments } from 'expo-router';

import { useAuth } from '../services/Auth';
import { supabase } from '../utils/supabase';

type ProgressState = {
  loading: boolean; // true = still fetching from DB
  questionnaireDone: boolean | null;
  profileCompleted: boolean | null;
  privacyChecked: boolean | null;
};

/**
 * Marks the current user’s privacy policy as accepted.
 */
export async function acceptPrivacyPolicy(): Promise<void> {
  // get the currently authenticated user
  const {
    data: { user },
    error: getUserError,
  } = await supabase.auth.getUser();

  if (getUserError) {
    console.error('[acceptPrivacyPolicy] Failed to fetch user:', getUserError);
    return;
  }

  if (!user) {
    console.error('[acceptPrivacyPolicy] No user is currently logged in');
    return;
  }

  // update the profiles table
  const { error } = await supabase
    .from('profiles')
    .update({ accepted_privacy_policy: true })
    .eq('profile_id', user.id);

  if (error) {
    console.error(
      '[acceptPrivacyPolicy] Failed to update accepted_privacy_policy:',
      error,
    );
  }
}

function useProfileProgress(userId?: string): ProgressState {
  const [state, setState] = useState<ProgressState>({
    loading: true,
    questionnaireDone: null,
    profileCompleted: null,
    privacyChecked: null,
  });

  useEffect(() => {
    // don't fetch until userId is available
    if (!userId) {
      return;
    }

    setState(prev => ({ ...prev, loading: true }));

    const fetchStatus = async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select(
          'questionnaire_completed, profile_completed, accepted_privacy_policy',
        )
        .eq('profile_id', userId)
        .maybeSingle();

      if (error) {
        console.error('[useProfileProgress] DB error:', error);
        setState({
          loading: false,
          questionnaireDone: false,
          profileCompleted: false,
          privacyChecked: false,
        });
        return;
      }

      setState({
        loading: false,
        questionnaireDone: !!data?.questionnaire_completed,
        profileCompleted: !!data?.profile_completed,
        privacyChecked: !!data?.accepted_privacy_policy,
      });
    };

    fetchStatus();
  }, [userId]);

  return state;
}

export default function AuthGate({ children }: { children: ReactNode }) {
  const { session } = useAuth();
  const progress = useProfileProgress(session?.user?.id);
  const segments = useSegments();
  const router = useRouter();

  const inAuth = segments[0] === 'login';
  const atDatenschutz = segments.includes('datenschutzCheck');
  const atQuestion = segments.includes('questionaire');
  const leaf = segments[segments.length - 1] || '';

  const loading =
    session === undefined || (session !== null && progress.loading);

  let target: string | undefined;

  if (!loading) {
    if (!session) {
      if (!inAuth) {
        target = '/login';
      }
    } else {
      const { questionnaireDone, profileCompleted, privacyChecked } = progress;

      if (!questionnaireDone && !profileCompleted) {
        target = '/completeProfile';
      } else if (
        !questionnaireDone &&
        profileCompleted &&
        !privacyChecked &&
        !atDatenschutz
      ) {
        target = '/datenschutzCheck';
      } else if (
        !questionnaireDone &&
        profileCompleted &&
        privacyChecked &&
        !atQuestion
      ) {
        target = '/questionaire';
      } else if (questionnaireDone && (inAuth || atQuestion)) {
        target = '/';
      }
    }
  }

  useEffect(() => {
    if (!target) {
      return;
    }
    const leafTarget = target.replace('/', '');
    if (leaf !== leafTarget) {
      router.replace(target);
    }
  }, [target, leaf, router]);

  if (loading) {
    return null;
  }
  if (target && leaf !== target.replace('/', '')) {
    return null;
  }

  return <>{children}</>;
}
