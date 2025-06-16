// app/(your-folder)/NutritionPlannerCreate.tsx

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
  Snackbar,
} from 'react-native-paper';
import { useRouter } from 'expo-router';
import {
  getQuestionnaire,
  getSavedNutritionPlan,
} from '../../../src/services/nutritionPlanner/nutritionPlannerUtils';
import {
  generateMealPlan,
  editMealPlan,
} from '../../../src/services/nutritionPlanner/nutritionPlanner';
import {
  addItemsToShoppingList,
  loadShoppingList,
} from '../../../src/services/nutritionPlanner/shoppingList';
import { NutritionPlanItem } from '../../../src/models/NutritionPlanItem';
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

export default function NutritionPlannerCreate() {
  const [dialogVisible, setDialogVisible] = useState(false);
  const [prompt, setPrompt] = useState('');
  const [editDialogVisible, setEditDialogVisible] = useState(false);
  const [newRecipeEditDialogVisible, setNewRecipeEditDialogVisible] =
    useState(false);
  const [editPrompt, setEditPrompt] = useState('');

  const [questionnaire, setQuestionnaire] = useState<Record<
    string,
    any
  > | null>(null);
  const [mealPlan, setMealPlan] = useState<NutritionPlanItem[]>([]);
  const [threadId, setThreadId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);

  const [caloriesPerServing, setCaloriesPerServing] = useState('');
  const [servingsPerDish, setServingsPerDish] = useState('');
  const [maxCookingTime, setMaxCookingTime] = useState('');

  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedItems, setSelectedItems] = useState<Set<number>>(new Set());

  const [snackbarVisible, setSnackbarVisible] = useState(false);
  const [fabVisible, setFabVisible] = useState(true);
  const [dupDialogVisible, setDupDialogVisible] = useState(false);
  const [pendingIndices, setPendingIndices] = useState<number[]>([]);

  const router = useRouter();

  useEffect(() => {
    async function loadSavedPlan() {
      try {
        const saved = await getSavedNutritionPlan();
        if (saved) {
          setMealPlan(saved.plan.meal_plan as NutritionPlanItem[]);
          setThreadId(saved.threadId);
        }
      } catch (error) {
        console.error('Error loading saved nutrition plan:', error);
      } finally {
        setInitialLoading(false);
      }
    }
    loadSavedPlan();
  }, []);

  useEffect(() => {
    async function fetchQuestionnaire() {
      try {
        const data = await getQuestionnaire();
        setQuestionnaire(data);
      } catch (error) {
        console.error('Failed to fetch questionnaire:', error);
      }
    }
    fetchQuestionnaire();
  }, []);

  const openDialog = () => setDialogVisible(true);
  const closeDialog = () => setDialogVisible(false);

  const openEditDialog = () => setEditDialogVisible(true);
  const openNewRecipeEditDialog = () => setNewRecipeEditDialogVisible(true);
  const closeEditDialog = () => setEditDialogVisible(false);
  const closeNewRecipeEditDialog = () => setNewRecipeEditDialogVisible(false);

  const onGeneratePress = async () => {
    if (!questionnaire) {
      console.warn('No questionnaire available');
      return;
    }
    setLoading(true);
    closeDialog();
    setFabVisible(false);
    try {
      const { plan, threadId: tid } = await generateMealPlan(
        questionnaire,
        prompt,
        parseInt(caloriesPerServing, 10),
        parseInt(servingsPerDish, 10),
        parseInt(maxCookingTime, 10),
      );
      setMealPlan(plan);
      setThreadId(tid);
    } catch (error) {
      console.error('Error generating meal plan:', error);
    } finally {
      setPrompt('');
      setCaloriesPerServing('');
      setServingsPerDish('');
      setMaxCookingTime('');
      setLoading(false);
      setFabVisible(true);
    }
  };

  const confirmEdit = async () => {
    setSelectionMode(false);
    setFabVisible(false);
    closeEditDialog();
    if (!threadId) return;
    const keys = Array.from(selectedItems).map(
      i => `${mealPlan[i].day}-${mealPlan[i].title}`,
    );
    setLoading(true);
    try {
      const updated = await editMealPlan(threadId, mealPlan, keys, editPrompt);
      setMealPlan(updated);
      setSnackbarVisible(true);
    } catch (error) {
      console.error('Error editing meal plan:', error);
    } finally {
      setEditPrompt('');
      setSelectionMode(false);
      setSelectedItems(new Set());
      setLoading(false);
      setFabVisible(true);
    }
  };

  const confirmNewRecipeEdit = async () => {
    setSelectionMode(false);
    setFabVisible(false);
    closeNewRecipeEditDialog();
    if (!threadId) return;
    const keys = Array.from(selectedItems).map(
      i => `${mealPlan[i].day}-${mealPlan[i].title}`,
    );
    setLoading(true);
    try {
      const updated = await editMealPlan(
        threadId,
        mealPlan,
        keys,
        'neues Rezept',
      );
      setMealPlan(updated);
      setSnackbarVisible(true);
    } catch (error) {
      console.error('Error editing meal plan:', error);
    } finally {
      setEditPrompt('');
      setSelectionMode(false);
      setSelectedItems(new Set());
      setLoading(false);
      setFabVisible(true);
    }
  };

  const handleAddSelectedToList = async () => {
    const indices = Array.from(selectedItems);
    const itemsToAdd = indices.map(i => mealPlan[i]);
    const keys = itemsToAdd.map(item => `${item.day}-${item.title}`);
    const { recipeKeys } = await loadShoppingList();
    const duplicates = keys.filter(k => recipeKeys.includes(k));

    if (duplicates.length > 0) {
      setPendingIndices(indices);
      setDupDialogVisible(true);
      return;
    }

    await addItemsToShoppingList(itemsToAdd);
    setSnackbarVisible(true);
    setSelectionMode(false);
    setSelectedItems(new Set());
  };

  const confirmDupAdd = async () => {
    const itemsToAdd = pendingIndices.map(i => mealPlan[i]);
    await addItemsToShoppingList(itemsToAdd);
    setSnackbarVisible(true);
    setSelectionMode(false);
    setSelectedItems(new Set());
    setDupDialogVisible(false);
    setPendingIndices([]);
  };

  const cancelDupAdd = () => {
    setDupDialogVisible(false);
    setPendingIndices([]);
  };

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
          description={`Kategorie: ${item.category}\n${item.description}\nKochdauer: ${item.cooking_time_minutes} min | Portionen: ${item.servings} \nKalorien pro Portion: ${item.nutrition_per_serving.calories} kcal \nFett pro Portion: ${item.nutrition_per_serving.fat_g} gr \nProtein pro Portion: ${item.nutrition_per_serving.protein_g} gr \nZucker pro Portion: ${item.nutrition_per_serving.sugar_g} gr`}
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
            <Appbar.Action icon="refresh" onPress={openNewRecipeEditDialog} />
            <Appbar.Action icon="pencil" onPress={openEditDialog} />
            <Appbar.Action icon="cart-plus" onPress={handleAddSelectedToList} />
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
              keyExtractor={(_, idx) => idx.toString()}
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
            <Dialog.Title>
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
              <Button onPress={closeDialog}>Abbrechen</Button>
              <Button onPress={onGeneratePress}>Erstellen</Button>
            </Dialog.Actions>
          </Dialog>

          <Dialog visible={editDialogVisible} onDismiss={closeEditDialog}>
            <Dialog.Title>Rezepte bearbeiten</Dialog.Title>
            <Dialog.Content>
              <TextInput
                mode="outlined"
                placeholder="Bearbeitungswunsch"
                value={editPrompt}
                onChangeText={setEditPrompt}
                style={styles.simpleInput}
                theme={theme}
              />
            </Dialog.Content>
            <Dialog.Actions>
              <Button onPress={closeEditDialog}>Abbrechen</Button>
              <Button onPress={confirmEdit}>Anwenden</Button>
            </Dialog.Actions>
          </Dialog>

          <Dialog
            visible={newRecipeEditDialogVisible}
            onDismiss={closeNewRecipeEditDialog}
          >
            <Dialog.Title>Rezepte ersetzen</Dialog.Title>
            <Dialog.Content>
              <Text>
                Möchtest du die ausgewählten Rezepte komplett ersetzten lassen?
              </Text>
            </Dialog.Content>
            <Dialog.Actions>
              <Button onPress={closeNewRecipeEditDialog}>Abbrechen</Button>
              <Button onPress={confirmNewRecipeEdit}>Anwenden</Button>
            </Dialog.Actions>
          </Dialog>

          <DuplicateConfirmDialog
            visible={dupDialogVisible}
            onConfirm={confirmDupAdd}
            onCancel={cancelDupAdd}
          />
        </Portal>

        {!selectionMode && fabVisible && (
          <FAB
            style={styles.fab}
            icon="plus"
            color="#FFFFFF"
            onPress={openDialog}
          />
        )}

        <Snackbar
          visible={snackbarVisible}
          onDismiss={() => setSnackbarVisible(false)}
          duration={3000}
          wrapperStyle={{ bottom: 48 }}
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
