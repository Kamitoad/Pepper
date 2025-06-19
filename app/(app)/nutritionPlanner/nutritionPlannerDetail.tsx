// app/(your-folder)/NutritionPlannerDetail.tsx

import React, { useEffect, useState } from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import {
  Provider as PaperProvider,
  Card,
  Text,
  List,
  DefaultTheme,
  Snackbar,
  Appbar,
  Icon,
} from 'react-native-paper';
import { useLocalSearchParams } from 'expo-router';
import { NutritionPlanItem } from '../../../src/models/NutritionPlanItem';
import {
  addItemToShoppingList,
  loadShoppingList,
} from '../../../src/services/nutritionPlanner/shoppingList';
import DuplicateConfirmDialog from '../../../src/components/NutritionPlanner/DuplicateConfirmDialog';
import CustomImageBackground from '../../../src/components/CustomImageBackground';
import BackButton from '../../../src/components/Navigation/BackButton';
import SecondaryButton from '../../../src/components/SecondaryButton';
import CurrencyDisplay from '../../../src/components/CurrencyDisplay';
import CookRecipeAgainDialog from '../../../src/components/NutritionPlanner/CookRecipeAgainDialog';
import {
  getSavedNutritionPlan,
  saveNutritionPlan,
} from '../../../src/services/nutritionPlanner/nutritionPlannerUtils';
import { addNutritionCurrency } from '../../../src/services/currency';
import { addNutritionCookingStatistic } from '../../../src/services/statistic';

const theme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    primary: '#000000',
    text: '#000000',
    placeholder: '#666666',
  },
};

export default function NutritionPlannerDetail() {
  const params = useLocalSearchParams<{ item: string }>();
  const rawItem = params.item!;
  const [visible, setVisible] = useState(false);
  const [dupDialogVisible, setDupDialogVisible] = useState(false);
  const [cookAgainDialogVisible, setCookAgainDialogVisible] = useState(false);
  const [tooSoonVisible, setTooSoonVisible] = useState(false);
  const [waitMessage, setWaitMessage] = useState('');
  const [currencyRefreshTrigger, setCurrencyRefreshTrigger] = useState(0);

  let item: NutritionPlanItem;
  try {
    item = JSON.parse(rawItem);
  } catch {
    item = {
      day: '',
      title: '',
      description: '',
      ingredients: [],
      steps: [],
      cooking_time_minutes: 0,
      servings: 0,
      category: 'Other',
      nutrition_per_serving: {
        calories: 0,
        fat_g: 0,
        protein_g: 0,
        sugar_g: 0,
      },
      cooked: false,
    };
  }

  const [cookedMeal, setCookedMeal] = useState(item.cooked);

  // set initial cooked state based on item's cooked flag
  useEffect(() => {
    setCookedMeal(item.cooked);
  }, [item.cooked]);

  const handleAddToList = async () => {
    const recipeKey = `${item.day}-${item.title}`;
    const { recipeKeys } = await loadShoppingList();
    if (recipeKeys.includes(recipeKey)) {
      setDupDialogVisible(true);
      return;
    }
    await addItemToShoppingList(item);
    setVisible(true);
  };

  // update cooked flag in database
  const updateCookedFlagInDb = async (newValue: boolean) => {
    // Load the saved plan and thread ID from the database
    const saved = await getSavedNutritionPlan();
    if (!saved) return;

    // Current ISO timestamp when marking as cooked; clear when unmarking
    const now = newValue ? new Date().toISOString() : undefined;

    // Map over the existing meal_plan, updating the matching item
    const updatedPlan = saved.plan.meal_plan.map(planItem =>
      planItem.day === item.day && planItem.title === item.title
        ? {
            ...planItem,
            cooked: newValue,
            lastCooked: now,
          }
        : planItem,
    );

    // Persist the updated plan back to the database
    await saveNutritionPlan({ meal_plan: updatedPlan }, saved.threadId);
  };

  const confirmDupDetail = async () => {
    await addItemToShoppingList(item);
    setVisible(true);
    setDupDialogVisible(false);
  };

  const cancelDupDetail = () => {
    setDupDialogVisible(false);
  };

  const changeCookedMeal = async () => {
    if (cookedMeal) {
      // fetch saved plan to calculate time since last cooked
      const saved = await getSavedNutritionPlan();
      if (saved) {
        const target = saved.plan.meal_plan.find(
          planItem =>
            planItem.day === item.day && planItem.title === item.title,
        );
        if (target?.lastCooked) {
          // compute hours since last cooked
          const hoursSince =
            (Date.now() - new Date(target.lastCooked).getTime()) /
            (1000 * 60 * 60);
          const hoursLeft = 12 - hoursSince;
          if (hoursLeft > 0) {
            // break down remaining time into hours and minutes
            const hrs = Math.floor(hoursLeft);
            const mins = Math.ceil((hoursLeft - hrs) * 60);
            const hourLabel = hrs === 1 ? 'Stunde' : 'Stunden';
            const minuteLabel = mins === 1 ? 'Minute' : 'Minuten';
            let message = '';
            if (hrs > 0 && mins > 0) {
              message = `Du musst noch ${hrs} ${hourLabel} und ${mins} ${minuteLabel} warten, bis du dieses Rezept erneut kochen kannst.`;
            } else if (hrs > 0) {
              message = `Du musst noch ${hrs} ${hourLabel} warten, bis du dieses Rezept erneut kochen kannst.`;
            } else {
              message = `Du musst noch ${mins} ${minuteLabel} warten, bis du dieses Rezept erneut kochen kannst.`;
            }
            setWaitMessage(message);
            setTooSoonVisible(true);
            return;
          }
        }
      }

      // show the cook-again confirmation if it's been over 24h
      setCookAgainDialogVisible(true);
    } else {
      setCookedMeal(true);
      updateCookedFlagInDb(true);
      addNutritionCookingStatistic(item.cooking_time_minutes);
      await addNutritionCurrency(item.cooking_time_minutes);
      setCurrencyRefreshTrigger(prev => prev + 1);
    }
  };

  const confirmCookAgain = async () => {
    setCookAgainDialogVisible(false);

    updateCookedFlagInDb(true);
    addNutritionCookingStatistic(item.cooking_time_minutes);
    await addNutritionCurrency(item.cooking_time_minutes);
    setCurrencyRefreshTrigger(prev => prev + 1);
  };

  const cancelCookAgain = () => {
    setCookAgainDialogVisible(false);
  };

  // Check if at least 24 hours have passed since last cooked
  const canCookAgain = async (): Promise<boolean> => {
    const saved = await getSavedNutritionPlan();
    if (!saved) {
      return true;
    }

    const target = saved.plan.meal_plan.find(
      planItem => planItem.day === item.day && planItem.title === item.title,
    );

    if (!target?.lastCooked) {
      return true;
    }

    const hoursSince =
      (Date.now() - new Date(target.lastCooked).getTime()) / (1000 * 60 * 60);

    return hoursSince > 12;
  };

  const getIconName = (category: string) => {
    switch (category) {
      case 'Salad':
        return 'leaf';
      case 'Pasta':
        return 'noodles';
      case 'Pizza':
        return 'pizza';
      case 'Burger':
        return 'hamburger';
      case 'Sandwich':
        return 'bread-slice';
      case 'Soup':
        return 'food-variant';
      case 'Wrap':
        return 'wrap';
      case 'Taco':
        return 'taco';
      case 'Seafood':
        return 'fish';
      case 'Dessert':
        return 'cupcake';
      default:
        return 'food';
    }
  };

  return (
    <PaperProvider theme={theme}>
      <CustomImageBackground imageUrl="bg">
        <Appbar.Header style={styles.header}>
          <BackButton />
          <Text style={styles.title}>
            {' '}
            {item.category !== 'Other' ? item.category + ' -' : ''} Gericht{' '}
          </Text>
        </Appbar.Header>
        <View style={styles.container}>
          <ScrollView contentContainerStyle={styles.scrollContent}>
            <Card style={styles.card}>
              <Card.Content>
                <View style={styles.dishRow}>
                  <Icon
                    source={getIconName(item.category)}
                    color="#111c2d"
                    size={100}
                  />
                  <Text style={styles.dishTitle}>{item.title}</Text>
                </View>

                <View style={styles.infoRow}>
                  <View style={styles.infoItem}>
                    <Icon source="clock-outline" color="#111c2d" size={40} />
                    <Text style={styles.infoText}>
                      {`${item.cooking_time_minutes} min`}
                    </Text>
                  </View>
                  <View style={styles.infoItem}>
                    <Icon
                      source="silverware-fork-knife"
                      color="#111c2d"
                      size={40}
                    />
                    <Text style={styles.infoText}>
                      {`${item.servings} Portionen`}
                    </Text>
                  </View>
                  <View style={styles.infoItem}>
                    <Icon source="fire" color="#111c2d" size={40} />
                    <Text style={styles.infoText}>
                      {`${item.nutrition_per_serving.calories} kcal`}
                    </Text>
                  </View>
                </View>
                <View style={styles.infoRow}>
                  <CurrencyDisplay
                    currencyId={2}
                    popupOffset={40}
                    refreshTrigger={currencyRefreshTrigger}
                  />

                  <SecondaryButton
                    onPress={changeCookedMeal}
                    title={
                      cookedMeal ? 'Rezept nochmal kochen' : 'Rezept gekocht'
                    }
                    style={[cookedMeal && { marginLeft: 10 }]}
                  />
                </View>

                <SecondaryButton
                  style={{
                    backgroundColor: '#617782',
                    marginTop: 16,
                    marginBottom: 46,
                  }}
                  onPress={handleAddToList}
                  labelstyle={{ color: 'white' }}
                  title="Auf die Einkaufliste"
                />

                <Text variant="bodyMedium" style={styles.paragraph}>
                  {item.description}
                </Text>

                <List.Section>
                  <View style={styles.accordionWrapper}>
                    <List.Accordion
                      style={styles.accordionHeader}
                      title="Nährwerte pro Portion"
                      titleStyle={styles.accordionTitle}
                      contentStyle={{ backgroundColor: 'transparent' }}
                    >
                      <View style={styles.accordionContent}>
                        {['calories', 'fat_g', 'protein_g', 'sugar_g'].map(
                          key => {
                            const label =
                              key === 'calories'
                                ? 'Kalorien'
                                : key === 'fat_g'
                                  ? 'Fett'
                                  : key === 'protein_g'
                                    ? 'Protein'
                                    : 'Zucker';
                            return (
                              <View key={key} style={styles.nutritionRow}>
                                <Text style={styles.nutritionLabel}>
                                  {label}:
                                </Text>
                                <Text style={styles.nutritionValue}>
                                  {`${(item.nutrition_per_serving as any)[key]}${
                                    key === 'calories' ? ' kcal' : ' g'
                                  }`}
                                </Text>
                              </View>
                            );
                          },
                        )}
                      </View>
                    </List.Accordion>
                  </View>

                  <View style={styles.accordionWrapper}>
                    <List.Accordion
                      style={styles.accordionHeader}
                      title="Zutaten"
                      titleStyle={styles.accordionTitle}
                    >
                      <View style={styles.accordionContent}>
                        {item.ingredients.map((ing, idx) => (
                          <View key={idx} style={styles.ingredientRow}>
                            <Text style={styles.ingredientName}>
                              {ing.name}
                            </Text>
                            <Text style={styles.ingredientQuantity}>
                              {ing.quantity}
                            </Text>
                          </View>
                        ))}
                      </View>
                    </List.Accordion>
                  </View>

                  <View style={styles.accordionWrapper}>
                    <List.Accordion
                      style={styles.accordionHeader}
                      title="Schritte"
                      titleStyle={styles.accordionTitle}
                    >
                      <View style={styles.accordionContent}>
                        {item.steps.map((step, idx) => (
                          <View key={idx} style={styles.stepRow}>
                            <Text
                              style={styles.stepIndex}
                            >{`${idx + 1}.`}</Text>
                            <Text style={styles.stepText}>{step}</Text>
                          </View>
                        ))}
                      </View>
                    </List.Accordion>
                  </View>
                </List.Section>
              </Card.Content>
            </Card>
          </ScrollView>

          <DuplicateConfirmDialog
            visible={dupDialogVisible}
            onConfirm={confirmDupDetail}
            onCancel={cancelDupDetail}
            title="Bereits in der Einkaufsliste"
            message="Dieses Rezepte ist bereits in deiner Einkaufsliste. Möchtest du es trotzdem hinzufügen?"
          />

          <CookRecipeAgainDialog
            visible={cookAgainDialogVisible}
            onConfirm={confirmCookAgain}
            onCancel={cancelCookAgain}
          />

          <Snackbar
            visible={visible}
            onDismiss={() => setVisible(false)}
            duration={3000}
            style={{
              backgroundColor: '#617782',
              borderRadius: 15,
              borderWidth: 3,
              borderColor: '#111c2d',
              borderStyle: 'solid',
            }}
          >
            Erfolgreich zur Einkaufsliste hinzugefügt
          </Snackbar>

          <Snackbar
            visible={tooSoonVisible}
            onDismiss={() => setTooSoonVisible(false)}
            duration={3000}
            style={{
              backgroundColor: '#617782',
              borderRadius: 15,
              borderWidth: 3,
              borderColor: '#111c2d',
              borderStyle: 'solid',
            }}
          >
            {waitMessage}
          </Snackbar>
        </View>
      </CustomImageBackground>
    </PaperProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    elevation: 0,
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
    fontSize: 34,
    lineHeight: 40,
    marginTop: 28,
  },
  scrollContent: {
    paddingHorizontal: 16,
    elevation: 0,
  },
  card: {
    backgroundColor: 'transparent',
    elevation: 0,
    marginBottom: 16,
    shadowColor: 'transparent',
  },
  dishRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    flexWrap: 'wrap',
  },
  dishTitle: {
    fontSize: 21,
    color: '#111c2s',
    fontFamily: 'serif',
    fontWeight: 'bold',
    marginLeft: 14,
    marginRight: 14,
    paddingRight: 16,
    flexShrink: 1,
    flexWrap: 'wrap',
    flex: 1,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    marginBottom: 16,
  },
  infoItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  infoText: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#000000',
    marginLeft: 4,
  },
  paragraph: {
    padding: 20,
    marginBottom: 16,
    fontSize: 16,
    fontFamily: 'roboto',
    backgroundColor: '#ecdfd8',
    borderWidth: 3,
    borderColor: '#111c2d',
    borderStyle: 'solid',
    borderRadius: 20,
  },
  accordionTitle: {
    color: '#111c2d',
    fontFamily: 'serif',
    fontSize: 20,
    marginLeft: 26,
    fontWeight: 'bold',
  },
  accordionWrapper: {
    backgroundColor: '#d4b8a8',
    borderRadius: 20,
    borderWidth: 4,
    borderStyle: 'solid',
    borderColor: '#111c2d',
    overflow: 'hidden',
    marginBottom: 30,
  },
  accordionHeader: {
    backgroundColor: '#b58763',
  },
  accordionContent: {
    borderStyle: 'solid',
    borderTopWidth: 4,
    borderColor: '#111c2d',
    backgroundColor: '#d4b8a8',
    paddingHorizontal: 10,
    paddingVertical: 20,
  },
  nutritionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
    paddingHorizontal: 16,
  },
  nutritionLabel: {
    color: '#000000',
    fontSize: 15,
    fontWeight: 'bold',
  },
  nutritionValue: {
    color: '#000000',
    fontSize: 15,
  },
  ingredientRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
    paddingHorizontal: 16,
  },
  ingredientName: {
    color: '#000000',
    fontSize: 15,
  },
  ingredientQuantity: {
    color: '#000000',
    fontSize: 15,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 4,
    paddingHorizontal: 16,
  },
  stepIndex: {
    color: '#000000',
    fontWeight: 'bold',
    marginRight: 6,
    fontSize: 15,
  },
  stepText: {
    color: '#000000',
    flex: 1,
    fontSize: 15,
  },
});
