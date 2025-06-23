import { useEffect } from 'react';
import { Slot } from 'expo-router';
import { AuthProvider } from '../src/services/Auth';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { StatusBar } from 'expo-status-bar';
import { enableScreens } from 'react-native-screens';
import { View } from 'react-native';
import * as ScreenOrientation from 'expo-screen-orientation';
import 'react-native-get-random-values';

enableScreens();

export default function RootLayout() {
  useEffect(() => {
    const lockOrientation = async () => {
      await ScreenOrientation.lockAsync(
        ScreenOrientation.OrientationLock.PORTRAIT_UP,
      );
    };

    lockOrientation();
  }, []);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <AuthProvider>
        <SafeAreaProvider>
          <StatusBar
            style="light"
            backgroundColor="black"
            translucent={false}
          />
          <View style={{ flex: 1, backgroundColor: 'black' }}>
            <Slot />
          </View>
        </SafeAreaProvider>
      </AuthProvider>
    </GestureHandlerRootView>
  );
}
