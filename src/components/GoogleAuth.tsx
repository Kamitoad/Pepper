import { useEffect } from 'react'
import {
  GoogleSignin,
  GoogleSigninButton,
  statusCodes,
} from '@react-native-google-signin/google-signin'
import { supabase } from '../utils/supabase'
import { useRouter } from 'expo-router'
import AsyncStorage from '@react-native-async-storage/async-storage'


export default function GoogleAuth() {
  const router = useRouter()

  useEffect(() => {
    GoogleSignin.configure({
      scopes: ['openid', 'profile', 'email', 'https://www.googleapis.com/auth/calendar.readonly'],
      webClientId:
          '551198970548-7b5gnnmjrm5n5br6d8hkii6nc5pe9u8v.apps.googleusercontent.com',
    })

  }, [])


  const signInWithGoogle = async () => {
    try {
      await GoogleSignin.hasPlayServices()
      const userInfo = await GoogleSignin.signIn()
      const tokens = await GoogleSignin.getTokens()

      // Gets accessToken for the calendar and safes it in the asyncStorage
      const accessToken = tokens.accessToken

      await AsyncStorage.setItem('google_access_token', accessToken)

      const tokenInfo = await fetch(
          `https://www.googleapis.com/oauth2/v1/tokeninfo?access_token=${accessToken}`
      )
      const tokenData = await tokenInfo.json()
      console.log(tokenData)


      const idToken = userInfo.data.idToken || (userInfo as any).data?.idToken
      if (!idToken) throw new Error('No ID token from Google!')

      const { data, error } = await supabase.auth.signInWithIdToken({
        provider: 'google',
        token: idToken,
      })
      if (error) {
        console.error('Supabase sign-in error:', error.message)
        return
      }
      // If profile is already done, AuthGate will bounce you home;
      // otherwise it’ll send you to /questionaire
      router.replace('/questionaire')
    } catch (err: any) {
      if (err.code === statusCodes.SIGN_IN_CANCELLED) {
        console.warn('User cancelled the login flow')
      } else if (err.code === statusCodes.IN_PROGRESS) {
        console.warn('Sign in already in progress')
      } else if (err.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
        console.warn('Play services not available or outdated')
      } else {
        console.error('Google sign-in error:', err)
      }
    }
  }

  return (
      <GoogleSigninButton
          size={GoogleSigninButton.Size.Wide}
          color={GoogleSigninButton.Color.Dark}
          onPress={signInWithGoogle}
      />
  )
}
