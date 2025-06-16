// app/(your-folder)/NutritionPlannerDetail.tsx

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
import { useRouter, useLocalSearchParams } from 'expo-router';
import { NutritionPlanItem } from '../../../src/models/NutritionPlanItem';
import {
  addItemToShoppingList,
  loadShoppingList,
} from '../../../src/services/nutritionPlanner/shoppingList';
import DuplicateConfirmDialog from '../../../src/components/NutritionPlanner/DuplicateConfirmDialog';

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
  const [dupDialogVisible, setDupDialogVisible] = useState(false);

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
    };
  }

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

  const confirmDupDetail = async () => {
    await addItemToShoppingList(item);
    setVisible(true);
    setDupDialogVisible(false);
  };

  const cancelDupDetail = () => {
    setDupDialogVisible(false);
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
      <Appbar.Header>
        <Appbar.BackAction onPress={() => router.back()} />
        <Appbar.Content title="Rezept" />
      </Appbar.Header>
      <View style={styles.container}>
        <ScrollView contentContainerStyle={styles.scrollContent}>
          <Card style={styles.card}>
            <Card.Content>
              <View style={styles.dishRow}>
                <List.Icon icon={getIconName(item.category)} color="#000000" />
                <Text style={styles.dishTitle}>{item.title}</Text>
              </View>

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

              <Button
                mode="outlined"
                onPress={handleAddToList}
                style={styles.addButton}
                color="#000000"
              >
                Zur Einkaufsliste hinzufügen
              </Button>

              <Paragraph style={styles.paragraph}>{item.description}</Paragraph>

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

        <DuplicateConfirmDialog
          visible={dupDialogVisible}
          onConfirm={confirmDupDetail}
          onCancel={cancelDupDetail}
          title="Bereits in der Einkaufsliste"
          message="Dieses Rezepte ist bereits in deiner Einkaufsliste. Möchtest du es trotzdem hinzufügen?"
        />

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
