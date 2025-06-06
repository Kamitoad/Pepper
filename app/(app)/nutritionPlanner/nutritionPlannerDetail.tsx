// nutritionPlannerDetail.tsx
import React from 'react';
import { View, StyleSheet, ScrollView, Text } from 'react-native';
import {
  Provider as PaperProvider,
  Button,
  Card,
  Title,
  Paragraph,
  List,
  DefaultTheme,
} from 'react-native-paper';
import { useRouter, useLocalSearchParams } from 'expo-router';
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

export default function NutritionPlannerDetail() {
  const router = useRouter();
  const params = useLocalSearchParams<{ item: string }>();
  const rawItem = params.item;
  let item: NutritionPlanItem;

  try {
    item = JSON.parse(rawItem);
  } catch (error) {
    console.error('Failed to parse item params:', error);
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
      <View style={styles.container}>
        <Button onPress={() => router.back()} color="#000000">
          Back
        </Button>
        <ScrollView contentContainerStyle={styles.scrollContent}>
          <Card style={styles.card}>
            <Card.Content>
              {/* Dish Icon and Title */}
              <View style={styles.dishRow}>
                <List.Icon
                  icon={getIconName(item.category)}
                  size={64}
                  color="#000000"
                />
                <Text style={styles.dishTitle}>{item.title}</Text>
              </View>

              {/* Info Row: Calories, Time, Servings */}
              <View style={styles.infoRow}>
                <View style={styles.infoItem}>
                  <List.Icon icon="fire" size={20} color="#000000" />
                  <Text style={styles.infoText}>
                    {`${item.nutrition_per_serving.calories} kcal`}
                  </Text>
                </View>
                <View style={styles.infoItem}>
                  <List.Icon icon="clock-outline" size={20} color="#000000" />
                  <Text style={styles.infoText}>
                    {`${item.cooking_time_minutes} min`}
                  </Text>
                </View>
                <View style={styles.infoItem}>
                  <List.Icon
                    icon="silverware-fork-knife"
                    size={20}
                    color="#000000"
                  />
                  <Text style={styles.infoText}>
                    {`${item.servings} Portionen`}
                  </Text>
                </View>
              </View>

              {/* Description */}
              <Paragraph style={styles.paragraph}>{item.description}</Paragraph>

              {/* Accordion Sections */}
              <List.Section>
                <List.Accordion
                  title="Nutrition per Serving"
                  titleStyle={styles.accordionTitle}
                >
                  <View style={styles.nutritionRow}>
                    <Text style={styles.nutritionLabel}>Calories:</Text>
                    <Text style={styles.nutritionValue}>
                      {`${item.nutrition_per_serving.calories} kcal`}
                    </Text>
                  </View>
                  <View style={styles.nutritionRow}>
                    <Text style={styles.nutritionLabel}>Fat:</Text>
                    <Text style={styles.nutritionValue}>
                      {`${item.nutrition_per_serving.fat_g} g`}
                    </Text>
                  </View>
                  <View style={styles.nutritionRow}>
                    <Text style={styles.nutritionLabel}>Protein:</Text>
                    <Text style={styles.nutritionValue}>
                      {`${item.nutrition_per_serving.protein_g} g`}
                    </Text>
                  </View>
                  <View style={styles.nutritionRow}>
                    <Text style={styles.nutritionLabel}>Sugar:</Text>
                    <Text style={styles.nutritionValue}>
                      {`${item.nutrition_per_serving.sugar_g} g`}
                    </Text>
                  </View>
                </List.Accordion>

                <List.Accordion
                  title="Ingredients"
                  titleStyle={styles.accordionTitle}
                >
                  {item.ingredients.map((ing, index) => (
                    <View key={index} style={styles.ingredientRow}>
                      <Text style={styles.ingredientName}>{ing.name}</Text>
                      <Text style={styles.ingredientQuantity}>
                        {ing.quantity}
                      </Text>
                    </View>
                  ))}
                </List.Accordion>

                <List.Accordion
                  title="Steps"
                  titleStyle={styles.accordionTitle}
                >
                  {item.steps.map((step, index) => (
                    <View key={index} style={styles.stepRow}>
                      <Text style={styles.stepIndex}>{`${index + 1}.`}</Text>
                      <Text style={styles.stepText}>{step}</Text>
                    </View>
                  ))}
                </List.Accordion>
              </List.Section>
            </Card.Content>
          </Card>
        </ScrollView>
      </View>
    </PaperProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  scrollContent: {
    padding: 16,
  },
  card: {
    backgroundColor: '#FFFFFF',
  },
  headerContainer: {
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionLabel: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#000000',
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
