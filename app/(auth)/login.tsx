import { View, StyleSheet, ImageBackground, Dimensions } from 'react-native';
import { TextInput, Text } from 'react-native-paper';
import GoogleAuth from '../../src/components/GoogleAuth';
import SecondaryButton from '../../src/components/SecondaryButton';
import PrimaryButton from '../../src/components/PrimaryButton';
import { textStyles } from '../../src/styles/fontStyles';
import React from 'react';

export default function Login() {
  return (
    <ImageBackground
      source={require('../../src/assets/bgLong.png')}
      style={styles.background}
    >
      <View style={styles.container}>
        <Text variant="headlineMedium" style={textStyles.title}>
          Login
        </Text>
        <Text variant="headlineLarge" style={textStyles.subtitle}>
          mit Google
        </Text>
        <View style={styles.loginButton}>
          <PrimaryButton
            title="Los!"
            onPress={() => console.log('skibidi')}
            disabled
          />
        </View>
        <GoogleAuth />
      </View>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  background: {
    flex: 2,
    width: Dimensions.get('window').width,
    height: Dimensions.get('window').height,
    justifyContent: 'flex-start',
    alignItems: 'center',
    resizeMode: 'cover',
  },
  container: {
    width: '90%',
    maxWidth: 400,
    padding: 20,
  },
  loginButton: {
    marginBottom: 12,
    flexDirection: 'column',
    height: Dimensions.get('window').height / 3,
    justifyContent: 'center',
  },
  buttonLabel: {
    fontSize: 18,
    color: 'black',
  },
});
