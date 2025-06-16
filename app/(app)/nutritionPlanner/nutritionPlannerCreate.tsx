import React, { useEffect, useState } from 'react';
import {
  View,
  StyleSheet,
  FlatList,
  Text,
  TouchableOpacity,
} from 'react-native';
import {
  Provider as PaperProvider,
  FAB,
  Portal,
  Dialog,
  TextInput,
  Button,
  List,
  ActivityIndicator,
  DefaultTheme,
  Appbar,
} from 'react-native-paper';
import { useRouter } from 'expo-router';
import {
  getQuestionnaire,
  getSavedNutritionPlan,
  aggregateIngredients,
  AggregatedIngredient,
} from '../../../src/services/nutritionPlanner/nutritionPlannerUtils';
import { generateMealPlan } from '../../../src/services/nutritionPlanner/nutritionPlanner';
import { NutritionPlanItem } from '../../../src/models/NutritionPlanItem';

const theme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    primary: '#000000',
    text: '#000000',
    placeholder: '#666666',
    background: '#FFFFFF',
  },
};

export default function NutritionPlannerCreate() {
  // UI state for dialog and input fields
  const [dialogVisible, setDialogVisible] = useState(false);
  const [prompt, setPrompt] = useState('');

  // State for fetched data and user selections
  const [questionnaire, setQuestionnaire] = useState<Record<
    string,
    any
  > | null>(null);
  const [mealPlan, setMealPlan] = useState<NutritionPlanItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const router = useRouter();

  // User input for constraints
  const [caloriesPerServing, setCaloriesPerServing] = useState<string>('');
  const [servingsPerDish, setServingsPerDish] = useState<string>('');
  const [maxCookingTime, setMaxCookingTime] = useState<string>('');

  // Selection mode state
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedItems, setSelectedItems] = useState<Set<number>>(new Set());

  // Load previously saved plan from local storage
  useEffect(() => {
    const loadSavedPlan = async () => {
      try {
        const saved = await getSavedNutritionPlan();
        if (saved && Array.isArray(saved.meal_plan)) {
          setMealPlan(saved.meal_plan as NutritionPlanItem[]);
        }
      } catch (error) {
        console.error('Error loading saved nutrition plan:', error);
      } finally {
        setInitialLoading(false);
      }
    };
    loadSavedPlan();
  }, []);

  // Fetch questionnaire data once on mount
  useEffect(() => {
    const fetchQuestionnaire = async () => {
      try {
        const data = await getQuestionnaire();
        setQuestionnaire(data);
      } catch (error) {
        console.error('Failed to fetch questionnaire:', error);
      }
    };
    fetchQuestionnaire();
  }, []);

  const openDialog = () => setDialogVisible(true);
  const closeDialog = () => setDialogVisible(false);

  // Handle generation of a new meal plan based on user input
  const onGeneratePress = async () => {
    if (!questionnaire) {
      console.warn('No questionnaire available');
      return;
    }
    setLoading(true);
    try {
      const plan = await generateMealPlan(
        questionnaire,
        prompt,
        parseInt(caloriesPerServing, 10),
        parseInt(servingsPerDish, 10),
        parseInt(maxCookingTime, 10),
      );
      setMealPlan(plan);
    } catch (error) {
      console.error('Error generating meal plan:', error);
    } finally {
      // Reset form and state
      setPrompt('');
      setCaloriesPerServing('');
      setServingsPerDish('');
      setMaxCookingTime('');
      setLoading(false);
      closeDialog();
    }
  };

  // Navigate to shopping list page with current plan
  const handleShoppingListsPress = () => {
    router.push({
      pathname: './shoppingLists',
      params: { plan: JSON.stringify(mealPlan) },
    });
  };

  if (initialLoading) {
    return (
      <PaperProvider theme={theme}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#000000" />
          <Text style={styles.loadingText}>Loading saved meal plan...</Text>
        </View>
      </PaperProvider>
    );
  }

  // Return icon name based on category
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

  // Render a single meal plan item
  const renderItem = ({
    item,
    index,
  }: {
    item: NutritionPlanItem;
    index: number;
  }) => {
    const isSelected = selectedItems.has(index);

    return (
      <TouchableOpacity
        onLongPress={() => {
          setSelectionMode(true);
          setSelectedItems(prev => new Set(prev).add(index));
        }}
        onPress={() => {
          if (selectionMode) {
            const newSet = new Set(selectedItems);
            if (newSet.has(index)) {
              newSet.delete(index);
            } else {
              newSet.add(index);
            }
            if (newSet.size === 0) {
              setSelectionMode(false);
            }
            setSelectedItems(newSet);
          } else {
            router.push({
              pathname: './nutritionPlannerDetail',
              params: { item: JSON.stringify(item) },
            });
          }
        }}
      >
        <List.Item
          title={`${item.day} • ${item.title}`}
          titleStyle={{ color: '#000000' }}
          titleNumberOfLines={2}
          description={`Kategorie: ${item.category}\n${item.description}\nKochdauer: ${item.cooking_time_minutes} min | Poritonen: ${item.servings} \nKalorien pro Portion: ${item.nutrition_per_serving.calories} kcal \nFett pro Portion: ${item.nutrition_per_serving.fat_g} gr \nProtein pro Portion: ${item.nutrition_per_serving.protein_g} gr \nZucker pro Portion: ${item.nutrition_per_serving.sugar_g} gr`}
          descriptionStyle={{ color: '#333333' }}
          descriptionNumberOfLines={10}
          left={props => (
            <List.Icon
              {...props}
              icon={getIconName(item.category)}
              color={isSelected ? '#FF0000' : '#000000'}
            />
          )}
        />
      </TouchableOpacity>
    );
  };

  return (
    <PaperProvider theme={theme}>
      <Appbar.Header>
        {selectionMode ? (
          <>
            <Appbar.Action
              icon="close"
              onPress={() => {
                setSelectionMode(false);
                setSelectedItems(new Set());
              }}
            />
            <Appbar.Content title={`${selectedItems.size} ausgewählt`} />
            <Appbar.Action icon="cart-plus" onPress={() => {}} />
            <Appbar.Action icon="pencil" onPress={() => {}} />
          </>
        ) : (
          <>
            <Appbar.BackAction onPress={() => router.back()} />
            <Appbar.Content title="Dein Ernährungsplan" />
          </>
        )}
      </Appbar.Header>
      <View style={styles.container}>
        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#000000" />
            <Text style={styles.loadingText}>Generating meal plan...</Text>
          </View>
        ) : (
          <>
            <FlatList
              data={mealPlan}
              keyExtractor={(item, index) => `${item.day}-${index}`}
              renderItem={renderItem}
              contentContainerStyle={styles.listContent}
            />
            {!selectionMode && (
              <Button
                mode="contained"
                style={styles.shoppingButton}
                onPress={handleShoppingListsPress}
              >
                Deine Einkaufslisten
              </Button>
            )}
          </>
        )}

        <Portal>
          <Dialog visible={dialogVisible} onDismiss={closeDialog}>
            <Dialog.Title style={{ color: '#000000' }}>
              Wie möchtest du deinen nächsten Ernährungsplan haben?
            </Dialog.Title>
            <Dialog.Content>
              <TextInput
                mode="outlined"
                placeholder="Was ist dir wichtig?"
                value={prompt}
                onChangeText={setPrompt}
                style={styles.simpleInput}
                theme={theme}
              />
              <TextInput
                mode="outlined"
                label="Kalorien pro Portion (kcal)"
                value={caloriesPerServing}
                onChangeText={setCaloriesPerServing}
                keyboardType="numeric"
                style={styles.simpleInput}
                theme={theme}
              />
              <TextInput
                mode="outlined"
                label="Portionen pro Rezept"
                value={servingsPerDish}
                onChangeText={setServingsPerDish}
                keyboardType="numeric"
                style={styles.simpleInput}
                theme={theme}
              />
              <TextInput
                mode="outlined"
                label="Max. Kochzeit (min)"
                value={maxCookingTime}
                onChangeText={setMaxCookingTime}
                keyboardType="numeric"
                style={styles.simpleInput}
                theme={theme}
              />
            </Dialog.Content>
            <Dialog.Actions>
              <Button onPress={closeDialog} color="#000000">
                Cancel
              </Button>
              <Button
                onPress={() => {
                  closeDialog();
                  onGeneratePress();
                }}
                color="#000000"
              >
                Generate
              </Button>
            </Dialog.Actions>
          </Dialog>
        </Portal>

        {/* Positioned above the bottom button to avoid overlap */}
        {!selectionMode && (
          <FAB
            style={styles.fab}
            icon="plus"
            color="#FFFFFF"
            onPress={openDialog}
          />
        )}
      </View>
    </PaperProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  listContent: {
    padding: 16,
  },
  fab: {
    position: 'absolute',
    right: 16,
    bottom: 60,
    backgroundColor: '#000000',
  },
  simpleInput: {
    backgroundColor: '#FFFFFF',
    marginTop: 16,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
  },
  loadingText: {
    marginTop: 16,
    color: '#000000',
    fontSize: 16,
  },
  shoppingButton: {
    marginHorizontal: 16,
    marginVertical: 8,
    backgroundColor: '#000000',
  },
});
