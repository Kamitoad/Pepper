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

  return (
    <PaperProvider theme={theme}>
      <View style={styles.container}>
        <Button onPress={() => router.back()} color="#000000">
          Back
        </Button>
        <ScrollView contentContainerStyle={styles.scrollContent}>
          <Card style={styles.card}>
            <Card.Content>
              <Title style={styles.title}>
                {`${item.day} • ${item.title}`}
              </Title>
              <Paragraph style={styles.paragraph}>
                {`Category: ${item.category}`}
              </Paragraph>
              <Paragraph style={styles.paragraph}>{item.description}</Paragraph>
              <Paragraph style={styles.paragraph}>
                {`Duration: ${item.cooking_time_minutes} min`}
              </Paragraph>
              <Paragraph style={styles.paragraph}>
                {`Servings: ${item.servings}`}
              </Paragraph>

              {/* Accordion section for Nutrition */}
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

                {/* Accordion section for Ingredients */}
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

                {/* Accordion section for Steps */}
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
  title: {
    color: '#000000',
    marginBottom: 8,
  },
  paragraph: {
    color: '#333333',
    marginBottom: 8,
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
