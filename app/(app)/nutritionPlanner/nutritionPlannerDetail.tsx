import React, { useState } from 'react';
import { View, StyleSheet, ScrollView, Text } from 'react-native';
import {
  Provider as PaperProvider,
  Button,
  Card,
  Paragraph,
  List,
  DefaultTheme,
  Snackbar,
  Appbar,
} from 'react-native-paper';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { NutritionPlanItem } from '../../../src/models/NutritionPlanItem';
import {
  aggregateIngredients,
  AggregatedIngredient,
} from '../../../src/services/nutritionPlanner/nutritionPlannerUtils';

const USER_INGREDIENTS_KEY = 'USER_INGREDIENT_DATA_all';

// Custom theme to match app styling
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

export default function NutritionPlannerDetail() {
  const router = useRouter();
  const params = useLocalSearchParams<{ item: string }>();
  const rawItem = params.item!;
  const [visible, setVisible] = useState(false);

  // Parse the recipe item from query params
  let item: NutritionPlanItem;
  try {
    item = JSON.parse(rawItem);
  } catch {
    // Fallback to empty object if parsing fails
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
    };
  }

  // Add this recipe's ingredients to the user's saved shopping list
  const handleAddToList = async () => {
    try {
      const current = aggregateIngredients([item]);

      const rawStored = await AsyncStorage.getItem(USER_INGREDIENTS_KEY);
      let existing: AggregatedIngredient[] = [];

      if (rawStored) {
        const parsed = JSON.parse(rawStored);
        if (Array.isArray(parsed)) {
          existing = parsed;
        }
      }

      // Merge quantities of same ingredients and units
      const map: Record<string, Record<string, number>> = {};
      existing.forEach(i => {
        map[i.name] = { ...i.quantities };
      });
      current.forEach(i => {
        if (!map[i.name]) map[i.name] = {};
        Object.entries(i.quantities).forEach(([unit, qty]) => {
          map[i.name][unit] = (map[i.name][unit] || 0) + qty;
        });
      });

      const merged: AggregatedIngredient[] = Object.entries(map).map(
        ([name, quantities]) => ({ name, quantities }),
      );

      // Save updated list
      await AsyncStorage.setItem(USER_INGREDIENTS_KEY, JSON.stringify(merged));

      // Show confirmation snackbar
      setVisible(true);
    } catch (err) {
      console.error('Failed to add to shopping list:', err);
    }
  };

  // Get an appropriate icon for the recipe's category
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
      <Appbar.Header>
        <Appbar.BackAction onPress={() => router.back()} />
        <Appbar.Content title="Rezept" />
      </Appbar.Header>
      <View style={styles.container}>
        <ScrollView contentContainerStyle={styles.scrollContent}>
          <Card style={styles.card}>
            <Card.Content>
              {/* Title and Icon */}
              <View style={styles.dishRow}>
                <List.Icon icon={getIconName(item.category)} color="#000000" />
                <Text style={styles.dishTitle}>{item.title}</Text>
              </View>

              {/* Metadata row (calories, time, servings) */}
              <View style={styles.infoRow}>
                <View style={styles.infoItem}>
                  <List.Icon icon="fire" color="#000000" />
                  <Text style={styles.infoText}>
                    {`${item.nutrition_per_serving.calories} kcal`}
                  </Text>
                </View>
                <View style={styles.infoItem}>
                  <List.Icon icon="clock-outline" color="#000000" />
                  <Text style={styles.infoText}>
                    {`${item.cooking_time_minutes} min`}
                  </Text>
                </View>
                <View style={styles.infoItem}>
                  <List.Icon icon="silverware-fork-knife" color="#000000" />
                  <Text style={styles.infoText}>
                    {`${item.servings} Portionen`}
                  </Text>
                </View>
              </View>

              {/* Add to shopping list button */}
              <Button
                mode="outlined"
                onPress={handleAddToList}
                style={styles.addButton}
                color="#000000"
              >
                Zur Einkaufsliste hinzufügen
              </Button>

              {/* Recipe description */}
              <Paragraph style={styles.paragraph}>{item.description}</Paragraph>

              {/* Expandable sections: Nutrition, Ingredients, Steps */}
              <List.Section>
                <List.Accordion
                  title="Nährwerte pro Portion"
                  titleStyle={styles.accordionTitle}
                >
                  {['calories', 'fat_g', 'protein_g', 'sugar_g'].map(key => {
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
                        <Text style={styles.nutritionLabel}>{label}:</Text>
                        <Text style={styles.nutritionValue}>
                          {`${(item.nutrition_per_serving as any)[key]}${
                            key === 'calories' ? ' kcal' : ' g'
                          }`}
                        </Text>
                      </View>
                    );
                  })}
                </List.Accordion>

                <List.Accordion
                  title="Zutaten"
                  titleStyle={styles.accordionTitle}
                >
                  {item.ingredients.map((ing, idx) => (
                    <View key={idx} style={styles.ingredientRow}>
                      <Text style={styles.ingredientName}>{ing.name}</Text>
                      <Text style={styles.ingredientQuantity}>
                        {ing.quantity}
                      </Text>
                    </View>
                  ))}
                </List.Accordion>

                <List.Accordion
                  title="Schritte"
                  titleStyle={styles.accordionTitle}
                >
                  {item.steps.map((step, idx) => (
                    <View key={idx} style={styles.stepRow}>
                      <Text style={styles.stepIndex}>{`${idx + 1}.`}</Text>
                      <Text style={styles.stepText}>{step}</Text>
                    </View>
                  ))}
                </List.Accordion>
              </List.Section>
            </Card.Content>
          </Card>
        </ScrollView>

        {/* Snackbar for success feedback */}
        <Snackbar
          visible={visible}
          onDismiss={() => setVisible(false)}
          duration={3000}
          style={{ backgroundColor: '#000000' }}
        >
          Erfolgreich zur Einkaufsliste hinzugefügt
        </Snackbar>
      </View>
    </PaperProvider>
  );
}

// Layout and styling
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  addButton: {
    margin: 16,
  },
  scrollContent: {
    paddingHorizontal: 16,
  },
  card: {
    backgroundColor: '#FFFFFF',
    marginBottom: 16,
  },
  dishRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  dishTitle: {
    fontSize: 20,
    color: '#000000',
    marginLeft: 12,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 16,
  },
  infoItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  infoText: {
    color: '#000000',
    marginLeft: 4,
  },
  paragraph: {
    color: '#333333',
    marginBottom: 16,
  },
  accordionTitle: {
    color: '#000000',
    fontWeight: 'bold',
  },
  nutritionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
    paddingHorizontal: 16,
  },
  nutritionLabel: {
    color: '#000000',
    fontWeight: 'bold',
  },
  nutritionValue: {
    color: '#000000',
  },
  ingredientRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
    paddingHorizontal: 16,
  },
  ingredientName: {
    color: '#000000',
  },
  ingredientQuantity: {
    color: '#000000',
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
  },
  stepText: {
    color: '#000000',
    flex: 1,
  },
});
