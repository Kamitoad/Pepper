import {
  GoogleSignin,
  GoogleSigninButton,
  statusCodes,
} from '@react-native-google-signin/google-signin'
// import { useRouter } from 'expo-router';
import { supabase } from '../utils/supabase'
export default function () {
  GoogleSignin.configure({
    scopes: ['https://www.googleapis.com/auth/drive.readonly'],
    webClientId: '551198970548-7b5gnnmjrm5n5br6d8hkii6nc5pe9u8v.apps.googleusercontent.com',
  })
  return (
    <GoogleSigninButton
      size={GoogleSigninButton.Size.Wide}
      color={GoogleSigninButton.Color.Dark}
      onPress={async () => {
        console.log("Google Sign In Pressed")
        try {
          console.log("Checking for Play Services")
          await GoogleSignin.hasPlayServices()
          console.log("Play Services Available")
          const userInfo = await GoogleSignin.signIn()
          console.log("Sign In Success")
          if (userInfo.data.idToken) {
            console.log("Login with ID token: ", userInfo.data.idToken)
            const { data, error } = await supabase.auth.signInWithIdToken({
              provider: 'google',
              token: userInfo.data.idToken,
            })
            console.log("Error, Data Log:")
            console.log(error, data)
            console.log("Error, Data Log end")
            /*
            if ((new Date().getTime() - new Date(data.user.created_at).getTime()) < 60 * 1000) {
              router.navigate()
            }
            */
          } else {
            throw new Error('no ID token present!')
          }
          console.log("User Info:")
          console.log("User Info: ", userInfo)
          console.log("User Info end")
        } catch (error: any) {
          if (error.code === statusCodes.SIGN_IN_CANCELLED) {
            // user cancelled the login flow
            console.log("User cancelled the login flow")
          } else if (error.code === statusCodes.IN_PROGRESS) {
            // operation (e.g. sign in) is in progress already
            console.log("Operation (e.g. sign in) is in progress already")
          } else if (error.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
            // play services not available or outdated
            console.log("Play services not available or outdated")
          } else {
            // some other error happened
            console.log("Some other error happened: ", error)
          }
        }
      }}
    />
  )
}
