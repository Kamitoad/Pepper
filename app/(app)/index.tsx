import { View, StyleSheet, ImageBackground, Dimensions } from 'react-native';
import { useAuth } from '../../src/services/Auth';
import { IconButton, Text } from 'react-native-paper';
import { supabase } from '../../src/utils/supabase';
import { useRouter } from 'expo-router';
import { textStyles } from '../../src/styles/fontStyles';
import SecondaryButton from '../../src/components/SecondaryButton';
import DashboardIcon from '../../src/components/DashboardIcon';
import { useEffect, useState } from 'react';
import InfoModal, { InfoModalPage } from '../../src/components/InfoModal';
import CustomImageBackground from '../../src/components/CustomImageBackground';

export default function Index() {
  const { session } = useAuth();
  const router = useRouter();
  const [showModal, setShowModal] = useState(false);
  const [showInitalModal, setShowInitalModal] = useState(false);

  useEffect(() => {
    const checkVisited = async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select('visited_dashboard')
        .eq('profile_id', session.user.id)
        .single();

      if (error) console.error(error);
      else {
        setShowInitalModal(!data.visited_dashboard);
      }
    };
    checkVisited();
  }, []);

  const helpPages: InfoModalPage[] = [
    {
      title: 'Dashboard',
      text: 'Willkommen auf dem Dashboard! Hier siehst du alle aktuellen Möglichkeiten auf einen Blick. Von hier kannst du alle vier Funktionen, sowie dein Profil erreichen.',
    },
    {
      title: 'ToDos',
      text: 'Hier kannst du persönliche Aufgaben und Ziele für dich erstellen und sie managen.',
      images: [require('../../src/assets/help/todo_overview_dashboardjpg.jpg')],
    },
    {
      title: 'Wochenplaner',
      text: 'Der Wochenplaner erstellt aus deinen Aufgaben - und nach deinen Wünschen - einen personalisierten Wochenplan nur für dich!',
      images: [
        require('../../src/assets/help/wochenplan_overview_dashboard.jpg'),
      ],
    },
    {
      title: 'Ernährungsplan',
      text: 'Falls du mal ratlos bist, was du die Woche essen möchtest, hilft dir der Ernährungsplan dabei und erstellt dir automatisch - ebenfalls nach deinen Wünschen - einen Ernährungsplan für 7 Tage.',
      images: [require('../../src/assets/help/food_overview_dashboard.jpg')],
    },
    {
      title: 'Das Spiel',
      text: 'Hier kannst du deinen Fortschritt messen! Das Erledigen von Aufgaben und Essen der Mahlzeiten gibt dir Währung, die du hier verwenden kannst. Kaufe dir mit deiner Währung neue Möbel und errichte deine Türme nach deinen belieben!',
    },
  ];

  const helpInitalPages: InfoModalPage[] = [
    {
      title: 'Nett dich kennenzulernen!',
      text: 'Willkommen auf dem Dashboard! Hier siehst du alle aktuellen Möglichkeiten auf einen Blick. Von hier kannst du alle 4 Funktionen, sowie dein Profil erreichen. Wenn du irgendwann nicht weißt, wie du weiterkommst, drücke einfach auf das ? Symbol in der Ecke!',
      images: [require('../../src/assets/help/help_button.jpg')],
    },
  ];

  const handleInitalModal = async () => {
    setShowInitalModal(false);

    const { error } = await supabase
      .from('profiles')
      .update({ visited_dashboard: true })
      .eq('profile_id', session.user.id);
  };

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
    <CustomImageBackground imageUrl="bgLong">
      <View style={styles.background}>
        <IconButton
          iconColor="#111c2d"
          size={40}
          icon="help-circle"
          onPress={() => setShowModal(true)}
          style={{ position: 'absolute', top: 10, right: 10, zIndex: 999 }}
          testID={'help-circle'}
        />
        <InfoModal
          visible={showModal}
          onClose={() => setShowModal(false)}
          pages={helpPages}
          testID={'info-modal'}
        />
        <InfoModal
          visible={showInitalModal}
          onClose={handleInitalModal}
          pages={helpInitalPages}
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
          <DashboardIcon
            imageUrl="todo"
            onPress={sendToTodoRead}
            testID={'dashboard-icon-todo'}
          />
          <DashboardIcon
            imageUrl="calender"
            onPress={sendToWeekplanner}
            testID={'dashboard-icon-week'}
          />
          <DashboardIcon
            imageUrl="apple"
            onPress={sendToNutritionPlanner}
            testID={'dashboard-icon-nutrition'}
          />
          <DashboardIcon
            imageUrl="controller"
            onPress={sendToGameMap}
            testID={'dashboard-icon-game'}
          />
        </View>
        <View style={styles.profileButton}>
          <SecondaryButton
            title="Profil"
            onPress={sendToProfile}
            testID="dashboard-profile-button"
          />
        </View>
      </View>
    </CustomImageBackground>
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
