// app/(your-folder)/ShoppingListsPage.tsx

import React, { useState } from 'react';
import { View, StyleSheet, FlatList, Dimensions } from 'react-native';
import {
  Provider as PaperProvider,
  Appbar,
  DefaultTheme,
  Text,
  IconButton,
} from 'react-native-paper';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useFocusEffect } from '@react-navigation/native';
import { NutritionPlanItem } from '../../../src/models/NutritionPlanItem';
import {
  aggregateIngredients,
  AggregatedIngredient,
} from '../../../src/services/nutritionPlanner/nutritionPlannerUtils';
import ShoppingListCard from '../../../src/components/NutritionPlanner/ShoppingListCard';
import { usePurchased } from '../../../src/hooks/usePurchased';
import BackButton from '../../../src/components/Navigation/BackButton';
import CustomImageBackground from '../../../src/components/CustomImageBackground';
import InfoModal, { InfoModalPage } from '../../../src/components/InfoModal';

const INGREDIENT_DATA_KEY = 'userIngredientDataAll';

const theme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    primary: '#000000',
    text: '#000000',
    placeholder: '#666666',
  },
};

type ShoppingCard = {
  id: string;
  title: string;
  items: AggregatedIngredient[];
  onClear?: () => void;
};

export default function ShoppingListsPage() {
  const params = useLocalSearchParams<{ plan: string }>();
  const { purchased, toggle, clearAll } = usePurchased();

  const raw = params.plan!;
  let plan: NutritionPlanItem[] = [];
  try {
    plan = JSON.parse(raw);
  } catch {
    plan = [];
  }

  const [userList, setUserList] = useState<AggregatedIngredient[]>([]);
  const [showModal, setShowModal] = useState(false);

  const helpPages: InfoModalPage[] = [
    {
      title: 'Deine Einkaufsliste',
      text: 'Auf deiner Einkaufsliste befinden sich alle Zutaten zu deinen ausgewählten Rezepten. Alle Rezepte, welche du selbst ausgewählt hast, wenn du bspw. nur für bestimmte einkaufen möchtest.',
      images: [require('../../../src/assets/help/deine_einkaufsliste.jpg')],
    },
    {
      title: 'Gesamte Einkaufsliste',
      text: 'Wenn du die Einkaufsliste für alle Rezepte einsehen möchtest, kannst du dies auf der Gesamt-Einkaufsliste! Dort befinden sich direkt alle Zutaten, die du für die Woche brauchst.',
      images: [require('../../../src/assets/help/gesamte_einkaufliste.jpg')],
    },
    {
      title: 'Wischen',
      text: 'Um zwischen den beiden Einkaufslisten zu wechseln, wische nach links oder rechts!',
      images: [require('../../../src/assets/help/swipe_einkaufsliste.jpg')],
    },
  ];

  useFocusEffect(
    React.useCallback(() => {
      let active = true;

      const loadUserList = async () => {
        const rawStored = await AsyncStorage.getItem(INGREDIENT_DATA_KEY);
        if (!active) return;

        if (rawStored) {
          try {
            const parsed = JSON.parse(rawStored);
            if (Array.isArray(parsed)) {
              setUserList(parsed);
            } else if (parsed.items && Array.isArray(parsed.items)) {
              setUserList(parsed.items);
            } else {
              console.warn(
                'Stored ingredient data has unexpected format:',
                parsed,
              );
              setUserList([]);
            }
          } catch {
            setUserList([]);
          }
        } else {
          setUserList([]);
        }
      };

      loadUserList();

      return () => {
        active = false;
      };
    }, []),
  );

  const allList = aggregateIngredients(plan) ?? [];

  const { width } = Dimensions.get('window');
  const margin = 0.05 * width;
  const cardWidth = 0.9 * width;

  const dishCards: ShoppingCard[] = plan.map((item, index) => ({
    id: `dish-${index}`,
    title: item.title || `Gericht ${index + 1}`,
    items: aggregateIngredients([item]) ?? [],
  }));

  const cards: ShoppingCard[] = [
    {
      id: 'user',
      title: 'Deine Einkaufsliste',
      items: userList,
      onClear: () => {
        setUserList([]);
        AsyncStorage.removeItem(INGREDIENT_DATA_KEY);
        clearAll();
      },
    },
    {
      id: 'all',
      title: 'Gesamte Einkaufsliste für alle 7 Tage',
      items: allList,
    },
  ];
  return (
    <PaperProvider theme={theme}>
      <CustomImageBackground imageUrl="bgLong">
        <Appbar.Header style={styles.header}>
          <BackButton />
          <Text style={styles.title}>Einkaufslisten</Text>
          <IconButton
            iconColor="#111c2d"
            size={40}
            icon="help-circle"
            onPress={() => setShowModal(true)}
            style={{
              position: 'absolute',
              top: 5,
              right: 5,
              zIndex: 999,
            }}
          />
        </Appbar.Header>
        <View style={styles.infoText}>
          <InfoModal
            visible={showModal}
            onClose={() => setShowModal(false)}
            pages={helpPages}
          />
          <Text style={styles.infoTextStyle}>
            Wischen um Gerichte zu wechseln
          </Text>
          <Text style={styles.infoTextStyle}>
            Du bekommst 5 Punkte pro eingekaufte Zutat
          </Text>
        </View>

        <View style={styles.container}>
          <FlatList
            data={cards}
            keyExtractor={c => c.id}
            horizontal
            pagingEnabled
            snapToInterval={cardWidth + margin * 2}
            decelerationRate="fast"
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: margin }}
            renderItem={({ item }) => (
              <View style={{ width: cardWidth, marginBottom: 10 }}>
                <ShoppingListCard
                  listId={item.id}
                  title={item.title}
                  items={item.items}
                  purchased={purchased}
                  toggle={toggle}
                  {...(item.onClear ? { onClear: item.onClear } : {})}
                />
              </View>
            )}
          />
        </View>
      </CustomImageBackground>
    </PaperProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    backgroundColor: 'transparent',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 50,
  },
  title: {
    color: '#111c2d',
    alignSelf: 'center',
    fontFamily: 'serif',
    fontWeight: 'bold',
    fontSize: 42,
    lineHeight: 40,
    marginTop: 28,
  },
  infoText: {
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    textAlign: 'center',
  },
  infoTextStyle: {
    fontSize: 14,
    fontWeight: 'bold',
    fontFamily: 'Roboto',
  },
});
