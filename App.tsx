import { StyleSheet, Text, View } from 'react-native';
import GoogleAuth from "./src/screens/GoogleAuth";

export default function App() {
  return (
    <View style={styles.container}>
      <Text>Open up App.tsx to start working on your app! There should be a button</Text>
      <GoogleAuth></GoogleAuth>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
});