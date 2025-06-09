import React, { useEffect, useState } from 'react';
import { View, StyleSheet, FlatList, Text } from 'react-native';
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
} from 'react-native-paper';
import { useRouter } from 'expo-router';
import {
  getQuestionnaire,
  getSavedNutritionPlan,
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
  const [dialogVisible, setDialogVisible] = useState(false);
  const [prompt, setPrompt] = useState('');
  const [questionnaire, setQuestionnaire] = useState<Record<
    string,
    any
  > | null>(null);
  const [mealPlan, setMealPlan] = useState<NutritionPlanItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const router = useRouter();

  // New state for calories, servings and max cooking time
  const [caloriesPerServing, setCaloriesPerServing] = useState<string>('');
  const [servingsPerDish, setServingsPerDish] = useState<string>('');
  const [maxCookingTime, setMaxCookingTime] = useState<string>('');

  // Fetches saved MealPlan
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

  const onGeneratePress = async () => {
    if (!questionnaire) {
      console.warn('No questionnaire available');
      return;
    }
    setLoading(true);
    try {
      // pass new parameters to generateMealPlan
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
      // clear input fields after pressing "Generieren"
      setPrompt('');
      setCaloriesPerServing('');
      setServingsPerDish('');
      setMaxCookingTime('');
      setLoading(false);
      closeDialog();
    }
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

  const renderItem = ({ item }: { item: NutritionPlanItem }) => (
    <List.Item
      title={`${item.day} • ${item.title}`}
      titleStyle={{ color: '#000000' }}
      titleNumberOfLines={2}
      description={`Category: ${item.category}\n${item.description}\nDuration: ${item.cooking_time_minutes} min | Servings: ${item.servings} \nCalories per Serving: ${item.nutrition_per_serving.calories} kcal \nFat per Serving: ${item.nutrition_per_serving.fat_g} g \nProtein per Serving: ${item.nutrition_per_serving.protein_g} g \nSugar per Serving: ${item.nutrition_per_serving.sugar_g} g `}
      descriptionStyle={{ color: '#333333' }}
      descriptionNumberOfLines={10}
      left={props => (
        <List.Icon
          {...props}
          icon={getIconName(item.category)}
          color="#000000"
        />
      )}
      onPress={() =>
        router.push({
          pathname: './nutritionPlannerDetail',
          params: {
            item: JSON.stringify(item),
          },
        })
      }
    />
  );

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

  return (
    <PaperProvider theme={theme}>
      <View style={styles.container}>
        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#000000" />
            <Text style={styles.loadingText}>Generating meal plan...</Text>
          </View>
        ) : (
          <FlatList
            data={mealPlan}
            keyExtractor={(item, index) => `${item.day}-${index}`}
            renderItem={renderItem}
            contentContainerStyle={styles.listContent}
          />
        )}

        <Portal>
          <Dialog visible={dialogVisible} onDismiss={closeDialog}>
            <Dialog.Title style={{ color: '#000000' }}>
              Was ist bei diesem Ernährungsplan wichtig?
            </Dialog.Title>
            <Dialog.Content>
              <TextInput
                mode="outlined"
                placeholder="Was ist dir wichtig?"
                value={prompt}
                onChangeText={setPrompt}
                style={styles.simpleInput}
                theme={{
                  colors: {
                    text: '#000000',
                    primary: '#000000',
                    placeholder: '#666666',
                    background: '#FFFFFF',
                  },
                }}
              />

              {/* TextInput for approximate calories per serving */}
              <TextInput
                mode="outlined"
                label="Calorien pro Portion (kcal)"
                value={caloriesPerServing}
                onChangeText={setCaloriesPerServing}
                keyboardType="numeric"
                style={styles.simpleInput}
                theme={{
                  colors: {
                    text: '#000000',
                    primary: '#000000',
                    placeholder: '#666666',
                    background: '#FFFFFF',
                  },
                }}
              />

              {/* TextInput for number of servings per dish */}
              <TextInput
                mode="outlined"
                label="Portionen pro Rezept"
                value={servingsPerDish}
                onChangeText={setServingsPerDish}
                keyboardType="numeric"
                style={styles.simpleInput}
                theme={{
                  colors: {
                    text: '#000000',
                    primary: '#000000',
                    placeholder: '#666666',
                    background: '#FFFFFF',
                  },
                }}
              />

              {/* TextInput for max cooking time in minutes */}
              <TextInput
                mode="outlined"
                label="Max. Kochzeit (min)"
                value={maxCookingTime}
                onChangeText={setMaxCookingTime}
                keyboardType="numeric"
                style={styles.simpleInput}
                theme={{
                  colors: {
                    text: '#000000',
                    primary: '#000000',
                    placeholder: '#666666',
                    background: '#FFFFFF',
                  },
                }}
              />
            </Dialog.Content>
            <Dialog.Actions>
              <Button onPress={closeDialog} color="#000000">
                Abbrechen
              </Button>
              <Button
                onPress={() => {
                  closeDialog();
                  onGeneratePress();
                }}
                color="#000000"
              >
                Generieren
              </Button>
            </Dialog.Actions>
          </Dialog>
        </Portal>

        <FAB
          style={styles.fab}
          icon="plus"
          color="#FFFFFF"
          onPress={openDialog}
        />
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
    bottom: 16,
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
});
