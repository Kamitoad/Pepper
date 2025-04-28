import { StyleSheet, Text, View } from 'react-native';
//hello
export default function App() {
  return (
    <View style={styles.container}>
      <Text>Open up App.tsx to start working on your app! There should be a button</Text>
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
