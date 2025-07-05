import { useEffect } from 'react';
import { View } from 'react-native';
import {
  GoogleSignin,
  statusCodes,
} from '@react-native-google-signin/google-signin';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from '../utils/supabase';
import PrimaryButton from './PrimaryButton';
import Constants from 'expo-constants';

// Button-only component
export default function GoogleAuth({ onPress }: { onPress: () => void }) {
  return (
    <View>
      <PrimaryButton title="Los!" onPress={onPress} />
    </View>
  );
}

const googleWebClientId = Constants.expoConfig?.extra
  ?.GOOGLE_WEB_CLIENT_ID as string;

// Configure once
GoogleSignin.configure({
  scopes: [
    'openid',
    'profile',
    'email',
    'https://www.googleapis.com/auth/calendar',
  ],
  webClientId: googleWebClientId,
});

// Function exported for external use
export async function signInWithGoogle(router: any): Promise<void> {
  try {
    await GoogleSignin.hasPlayServices();
    const userInfo = await GoogleSignin.signIn();
    const idToken = userInfo.data?.idToken || (userInfo as any).data?.idToken;

    if (!idToken) throw new Error('No ID token from Google!');

    const tokens = await GoogleSignin.getTokens();
    const accessToken = tokens.accessToken;

    await AsyncStorage.setItem('google_access_token', accessToken);

    const { error } = await supabase.auth.signInWithIdToken({
      provider: 'google',
      token: idToken,
    });

    if (error) {
      console.error('Supabase sign-in error:', error.message);
      throw error;
    }

    router.replace('/');
  } catch (err: any) {
    if (err.code === statusCodes.SIGN_IN_CANCELLED) {
      console.warn('User cancelled the login flow');
    } else if (err.code === statusCodes.IN_PROGRESS) {
      console.warn('Sign in already in progress');
    } else if (err.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
      console.warn('Play services not available or outdated');
    } else {
      console.error('Google sign-in error:', err);
    }

    throw err;
  }
}

// Helper utilities (unchanged)
export async function refreshAccessToken(): Promise<string> {
  const tokens = await GoogleSignin.getTokens();
  const accessToken = tokens.accessToken;

  if (!accessToken) {
    throw new Error('Failed to refresh Google access token');
  }

  await AsyncStorage.setItem('google_access_token', accessToken);
  return accessToken;
}

export async function getCalendarAccessToken(): Promise<string> {
  await refreshAccessToken();
  let accessToken = await AsyncStorage.getItem('google_access_token');

  if (!accessToken) {
    accessToken = await refreshAccessToken();
  }

  return accessToken;
}
