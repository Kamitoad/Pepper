import React, { useEffect, useState } from 'react';
import { View, StyleSheet, ImageBackground, Dimensions } from 'react-native';
import { Text, TouchableRipple } from 'react-native-paper';
import { useRouter } from 'expo-router';

import GoogleAuth, { signInWithGoogle } from '../../src/components/GoogleAuth';
import CustomImageBackground from '../../src/components/CustomImageBackground';
import LoadingScreen from '../../src/components/LoadingScreen';
import { textStyles } from '../../src/styles/fontStyles';

export default function Login() {
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    setLoading(false);
  }, []);

  const handleLogin = async () => {
    try {
      setLoading(true);
      await signInWithGoogle(router);
    } catch (error) {
      console.error('Login failed:', error);
      setLoading(false); // stay on login if error
    }
  };

  return (
    <>
      {loading ? (
        <CustomImageBackground imageUrl="bgLong">
          <LoadingScreen />
        </CustomImageBackground>
      ) : (
        <ImageBackground
          source={require('../../src/assets/bgLong.png')}
          style={styles.background}
        >
          <View style={styles.container}>
            <View>
              <Text variant="headlineMedium" style={textStyles.title}>
                Login
              </Text>
              <Text variant="headlineLarge" style={textStyles.subtitle}>
                mit Google
              </Text>
            </View>

            <TouchableRipple
              style={styles.loginButton}
              onPress={handleLogin}
            >
              <GoogleAuth onPress={handleLogin} />
            </TouchableRipple>

            <View>
              <Text style={{ color: 'transparent', height: 200 }}>Hallo</Text>
            </View>
          </View>
        </ImageBackground>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  background: {
    width: Dimensions.get('window').width,
    height: Dimensions.get('window').height,
    justifyContent: 'flex-start',
    alignItems: 'center',
    resizeMode: 'cover',
  },
  container: {
    flex: 1,
    flexDirection: 'column',
    justifyContent: 'space-between',
    alignItems: 'center',
    width: '90%',
    maxWidth: 400,
    padding: 20,
  },
  loginButton: {
    width: '100%',
    marginBottom: 12,
  },
});
