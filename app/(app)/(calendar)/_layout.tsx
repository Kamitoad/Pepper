import { Slot } from 'expo-router';
import { PaperProvider } from 'react-native-paper';

export default function CalendarLayout() {
  return (
    <PaperProvider>
      <Slot />
    </PaperProvider>
  );
}
