import { View, StyleSheet, ImageBackground, Dimensions } from 'react-native';
import { useAuth } from '../../src/services/Auth';
import { IconButton, Text } from 'react-native-paper';
import { supabase } from '../../src/utils/supabase';
import { useRouter } from 'expo-router';
import { textStyles } from '../../src/styles/fontStyles';
import SecondaryButton from '../../src/components/SecondaryButton';
import DashboardIcon from '../../src/components/DashboardIcon';
import { useState } from 'react';
import InfoModal, { InfoModalPage } from '../../src/components/InfoModal';

export default function Index() {
  const { session } = useAuth();
  const router = useRouter();
  const [showModal, setShowModal] = useState(false);

  const helpPages: InfoModalPage[] = [
    {
      title: 'Dashboard',
      text: 'Willkommen auf dem Dashboard! Hier siehst du alle aktuellen Möglichkeiten auf einen Blick. Von hier kannst du alle 4 Funktionien, sowie dein Profil erreichen.',
    },
    {
      title: 'ToDos',
      text: 'Klicke auf den Apfel für deinen Essensplan.',
      images: [require('../../src/assets/help/exp.png')],
    },
    {
      title: 'Wochenplaner',
      text: 'Spiele ein Spiel für Motivation!',
      images: [require('../../src/assets/help/exp.png')],
    },
    {
      title: 'Ernährungsplan',
      text: 'Hier gibts',
      images: [require('../../src/assets/help/exp.png')],
    },
    {
      title: 'Das Spiel',
      text: 'Hier',
    },
  ];

  const sendToProfile = () => {
    router.push('/profile');
  };

  const sendToTodoRead = () => {
    router.push('/todosAndHabits/todoRead');
  };

  const sendToWeekplanner = () => {
    router.navigate('/calendar'); // Expo Router Syntax
  };

  const sendToGameMap = () => {
    router.push('/game/map');
  };

  const sendToNutritionPlanner = () => {
    router.push('/nutritionPlanner/nutritionPlannerCreate');
  };

  return (
    <ImageBackground
      source={require('../../src/assets/bgLong.png')}
      style={styles.background}
    >
      <IconButton
        iconColor="#111c2d"
        size={40}
        icon="help-circle"
        onPress={() => setShowModal(true)}
        style={{ position: 'absolute', top: 10, right: 10, zIndex: 999 }}
      />
      <InfoModal
        visible={showModal}
        onClose={() => setShowModal(false)}
        pages={helpPages}
      />
      <View style={styles.signetContainer}>
        <Text variant="headlineLarge" style={textStyles.signetFront}>
          Pep
        </Text>
        <Text variant="headlineLarge" style={textStyles.signetBack}>
          Per
        </Text>
      </View>
      <View style={styles.container}>
        <DashboardIcon imageUrl="todo" onPress={sendToTodoRead} />
        <DashboardIcon imageUrl="calender" onPress={sendToWeekplanner} />
        <DashboardIcon imageUrl="apple" onPress={sendToNutritionPlanner} />
        <DashboardIcon imageUrl="controller" onPress={sendToGameMap} />
      </View>
      <View style={styles.profileButton}>
        <SecondaryButton title="Profil" onPress={sendToProfile} />
      </View>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  background: {
    flex: 1,
    width: Dimensions.get('window').width,
    height: Dimensions.get('window').height,
    justifyContent: 'flex-start',
    alignItems: 'center',
    resizeMode: 'cover',
  },
  container: {
    padding: 10,
    alignItems: 'center',
    justifyContent: 'space-evenly',
    width: '100%',
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  signetContainer: {
    marginTop: Dimensions.get('window').height / 12,
    marginBottom: Dimensions.get('window').height / 20,
    flexDirection: 'row',
  },
  text: {
    fontSize: 24,
    marginBottom: 8,
  },
  profileButton: {
    width: '60%',
  },
});
