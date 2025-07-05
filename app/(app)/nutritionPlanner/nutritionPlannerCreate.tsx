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
  Portal,
  Dialog,
  List,
  DefaultTheme,
  Appbar,
  Snackbar,
  Icon,
  IconButton,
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
import CustomImageBackground from '../../../src/components/CustomImageBackground';
import BackButton from '../../../src/components/Navigation/BackButton';
import LoadingScreen from '../../../src/components/LoadingScreen';
import SecondaryButton from '../../../src/components/SecondaryButton';
import NewTaskButton from '../../../src/components/FormElements/NewTaskButton';
import ContextBarButton from '../../../src/components/ContextBarButton';
import CustomInputfield from '../../../src/components/FormElements/CustomInputfield';
import InfoModal, { InfoModalPage } from '../../../src/components/InfoModal';
import towerFab from '../../../src/components/Navigation/toweFab';
import TowerFab from '../../../src/components/Navigation/toweFab';
import { supabase } from '../../../src/utils/supabase';

const theme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    primary: '#000000',
    text: '#000000',
    placeholder: '#666666',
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
  const [showModal, setShowModal] = useState(false);
  const [showPromptModal, setShowPromptModal] = useState(false);

  // Tower-ID für direct jump
  const [todoTowerId, setTodoTowerId] = useState<string | null>(null);
  useEffect(() => {
    (async () => {
      const { data, error } = await supabase
        .from('towers')
        .select('id')
        .eq('type', 'nutritionTower')
        .single();
      if (!error && data) setTodoTowerId(data.id);
    })();
  }, []);

  // Navigate to the user's nutrition tower via FAB
  const goToTower = (): void => {
    if (!todoTowerId) return;
    router.push({
      pathname: '/game/[towerId]',
      params: {
        towerId: todoTowerId,
        from: 'module',
        towerType: 'nutritionTower',
        moduleRoute: '/nutritionPlanner/nutritionPlannerCreate',
      },
    });
  };

  const helpPages: InfoModalPage[] = [
    {
      title: 'Der Ernährungsplan',
      text: 'Hier siehst du für eine Woche all deine Gerichte im Überblick.',
      images: [require('../../../src/assets/help/food_overview_dashboard.jpg')],
    },
    {
      title: 'Die Gerichte',
      text: 'Jedes Gericht zeigt dir direkt die wichtigsten Infos.',
      images: [require('../../../src/assets/help/recipe_focus.jpg')],
    },
    {
      title: 'Die Gerichte',
      text: 'Durch das drücken auf ein Gericht landest du auf einer detaillierten Ansicht. Hier findest du umfassende Infos zum Gericht, wie Nährwerte, Zutaten und die Anleitung zum kochen!',
      images: [require('../../../src/assets/help/recipe_detail.jpg')],
    },
    {
      title: 'Erstellen',
      text: 'Durch das drücken des Buttons kannst du einen Ernährungsplan für 7 Tage erstellen!',
      images: [require('../../../src/assets/help/add_todo.jpg')],
    },
    {
      title: 'Rezepte Auswählen',
      text: 'Wenn du Änderungen an Rezepten durchführen, oder sie auf die Einkaufsliste setzen möchtest, kannst du jegliche Rezepte einfach gedrückt halten um sie auszuwählen!',
      images: [require('../../../src/assets/help/select_recipes.jpg')],
    },
    {
      title: 'Rezepte Ersetzen',
      text: 'Durch das drücken des ersetzen Buttons werden alle ausgewählten Rezepte durch zufällige ersetzt.',
      images: [require('../../../src/assets/help/recipe_replace.jpg')],
    },
    {
      title: 'Rezepte bearbeiten',
      text: 'Durch das drücken des bearbeiten Buttons werden alle ausgewählten Rezepte durch andere Rezepte - nach deinen Wünschen - ersetzt.',
      images: [require('../../../src/assets/help/recipe_edit.jpg')],
    },
    {
      title: 'Die Einkaufsliste',
      text: 'Durch des Einkauflisten Buttons landest du auf deiner Einkaufsliste. Durch Wischen findest du für jedes Gericht - und auch insgesamt für alle - eine passende Einkaufliste mit direkten Angaben, darüber wie viel du von einer Zutat brauchst.',
      images: [require('../../../src/assets/help/einkaufliste.jpg')],
    },
    {
      title: 'Zur Einkaufsliste hinzufügen',
      text: 'Durch das drücken des Buttons, werden alle ausgewählten Rezepte zu deiner persönlichen Einkaufsliste hinzugefügt.',
      images: [require('../../../src/assets/help/recipe_einkaufliste.jpg')],
    },
  ];

  const helpPromptPages: InfoModalPage[] = [
    {
      title: 'Hinweis!',
      text: 'Hier wird mit einer KI gearbeiten. Alles was in dieses Feld eingebenen wird, wird direkt an eine KI weitergegeben und verarbeitet.',
    },
    {
      title: 'Tipps zum Prompting',
      text: 'Achte darauf möglichst konkret und präzise deine Wünsche zu formulieren. Beispiel: \n morgens arbeiten ❌ \n Von 9-15 Uhr ist Arbeitszeit, danach... ✔',
    },
    {
      title: 'Was passiert hier?',
      text: 'Dein Prompt wird für den Ernährungsplan wird direkt an die KI weitergeleitet und daraus wird ermittelt, was der beste Ernährungsplan für dich ist! Dabei werden deine Wünsche zu den Kalorien, Portionen und der Kochzeit berücksichtigt.',
    },
  ];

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
        <CustomImageBackground imageUrl="bgLong">
          <View style={styles.loadingContainer}>
            <LoadingScreen />
            <Text style={styles.loadingText}>Loading saved meal plan...</Text>
          </View>
        </CustomImageBackground>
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
          style={!isSelected ? styles.mealEntry : styles.mealEntrySelected}
          title={`${item.title}`}
          titleStyle={
            !isSelected ? styles.mealEntryTitle : styles.mealEntryTitleSelected
          }
          titleNumberOfLines={2}
          description={() => (
            <View>
              <View style={styles.row}>
                <Icon
                  size={20}
                  source="clock-outline"
                  color={isSelected ? '#ffffff' : '#111c2d'}
                />
                <Text
                  style={
                    !isSelected
                      ? styles.mealEntryDesc
                      : styles.mealEntryDescSelected
                  }
                >
                  {item.cooking_time_minutes} min Zubereitungszeit
                </Text>
              </View>
              <View style={styles.row}>
                <Icon
                  size={20}
                  source="silverware-fork-knife"
                  color={isSelected ? '#ffffff' : '#111c2d'}
                />
                <Text
                  style={
                    !isSelected
                      ? styles.mealEntryDesc
                      : styles.mealEntryDescSelected
                  }
                >
                  {item.servings} Portionen
                </Text>
              </View>
              <View style={styles.row}>
                <Icon
                  size={20}
                  source="fire"
                  color={isSelected ? '#ffffff' : '#111c2d'}
                />
                <Text
                  style={
                    !isSelected
                      ? styles.mealEntryDesc
                      : styles.mealEntryDescSelected
                  }
                >
                  {item.nutrition_per_serving.calories} kcal pro Portion
                </Text>
              </View>
            </View>
          )}
          left={props => (
            <Icon
              source={getIconName(item.category)}
              color={isSelected ? '#ffffff' : '#111c2d'}
              size={60}
            />
          )}
        />
      </TouchableOpacity>
    );
  };

  return (
    <PaperProvider theme={theme}>
      <CustomImageBackground imageUrl="bgLong">
        <Appbar.Header
          style={selectionMode ? styles.selectionHeader : styles.header}
        >
          {selectionMode ? (
            <>
              <Appbar.Action
                icon="close"
                onPress={() => {
                  setSelectionMode(false);
                  setSelectedItems(new Set());
                }}
                color="white"
              />
              <Appbar.Content
                color="white"
                titleStyle={{ fontSize: 14 }}
                title={`${selectedItems.size} ausgewählt`}
              />
              <ContextBarButton
                icon="refresh"
                iconColor="black"
                onPress={openNewRecipeEditDialog}
              />
              <ContextBarButton
                icon="pencil"
                iconColor="black"
                onPress={openEditDialog}
              />
              <ContextBarButton
                icon="card-plus"
                iconColor="black"
                onPress={handleAddSelectedToList}
              />
            </>
          ) : (
            <>
              <BackButton />
              <Text style={styles.title}> Ernährungsplan </Text>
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
            </>
          )}
        </Appbar.Header>

        {!loading && (
          <TowerFab
            onPress={goToTower}
            style={{ bottom: 140, right: 20 }}
          ></TowerFab>
        )}

        <View style={styles.container}>
          <InfoModal
            visible={showModal}
            onClose={() => setShowModal(false)}
            pages={helpPages}
          />
          <InfoModal
            visible={showPromptModal}
            onClose={() => setShowPromptModal(false)}
            pages={helpPromptPages}
          />
          {loading ? (
            <View style={styles.loadingContainer}>
              <LoadingScreen />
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
                <View style={{ marginVertical: 20 }}>
                  <SecondaryButton
                    onPress={handleShoppingListsPress}
                    title="Deine Einkauflisten"
                  />
                </View>
              )}
            </>
          )}
          <Portal>
            <Dialog
              visible={dialogVisible}
              onDismiss={closeDialog}
              style={styles.dialogCard}
            >
              <Dialog.Title style={styles.dialogTitle}>
                Wie möchtest du deinen nächsten Ernährungsplan haben?
              </Dialog.Title>
              <Dialog.Content style={styles.dialogContent}>
                <View
                  style={{
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    width: '80%',
                  }}
                >
                  <IconButton
                    size={20}
                    style={{
                      borderWidth: 3,
                      borderColor: '#111c2d',
                      backgroundColor: '#617782',
                      borderRadius: 40,
                    }}
                    icon="information"
                    onPress={() => setShowPromptModal(true)}
                    iconColor="white"
                  />
                  <Text
                    onPress={() => setShowPromptModal(true)}
                    style={{
                      textDecorationLine: 'underline',
                      marginLeft: 10,
                      marginBottom: 20,
                    }}
                  >
                    *Deine Antwort wird direkt an eine KI weitergegeben. Klicke
                    hier für mehr Infos.
                  </Text>
                </View>
                <CustomInputfield
                  placeholder="Was ist dir wichtig?"
                  value={prompt}
                  onChangeText={setPrompt}
                  multiline
                  numberOfLines={4}
                  style={{ minHeight: 100, textAlignVertical: 'top' }}
                />
                <CustomInputfield
                  placeholder="Kalorien pro Portion (kcal)"
                  value={caloriesPerServing}
                  onChangeText={setCaloriesPerServing}
                />
                <CustomInputfield
                  placeholder="Portionen pro Rezept"
                  value={servingsPerDish}
                  onChangeText={setServingsPerDish}
                />
                <CustomInputfield
                  placeholder="Max. Kochzeit (min)"
                  value={maxCookingTime}
                  onChangeText={setMaxCookingTime}
                  keyboardType="numeric"
                />
              </Dialog.Content>
              <Dialog.Actions style={styles.dialogButtonGroup}>
                <SecondaryButton onPress={closeDialog} title="Abbrechen" />
                <SecondaryButton
                  onPress={onGeneratePress}
                  title="Erstellen"
                  labelstyle={{ color: 'white' }}
                  style={{ backgroundColor: '#617782' }}
                />
              </Dialog.Actions>
            </Dialog>

            <Dialog
              visible={editDialogVisible}
              onDismiss={closeEditDialog}
              style={styles.dialogCard}
            >
              <Dialog.Title style={styles.dialogTitle}>
                Rezepte bearbeiten
              </Dialog.Title>
              <Dialog.Content style={styles.dialogContent}>
                <View
                  style={{
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    width: '80%',
                  }}
                >
                  <IconButton
                    size={20}
                    style={{
                      borderWidth: 3,
                      borderColor: '#111c2d',
                      backgroundColor: '#617782',
                      borderRadius: 40,
                    }}
                    icon="information"
                    onPress={() => setShowPromptModal(true)}
                    iconColor="white"
                  />
                  <Text
                    onPress={() => setShowPromptModal(true)}
                    style={{
                      textDecorationLine: 'underline',
                      marginLeft: 10,
                      marginBottom: 20,
                    }}
                  >
                    *Deine Antwort wird direkt an eine KI weitergegeben. Klicke
                    hier für mehr Infos.
                  </Text>
                </View>
                <CustomInputfield
                  placeholder="Bearbeitungswunsch"
                  value={editPrompt}
                  onChangeText={setEditPrompt}
                  multiline
                  numberOfLines={4}
                  style={{ minHeight: 100, textAlignVertical: 'top' }}
                />
              </Dialog.Content>
              <Dialog.Actions style={styles.dialogButtonGroup}>
                <SecondaryButton onPress={closeEditDialog} title="Abbrechen" />
                <SecondaryButton
                  onPress={confirmEdit}
                  title="Absenden"
                  labelstyle={{ color: 'white' }}
                  style={{ backgroundColor: '#617782' }}
                />
              </Dialog.Actions>
            </Dialog>

            <Dialog
              style={styles.dialogCard}
              visible={newRecipeEditDialogVisible}
              onDismiss={closeNewRecipeEditDialog}
            >
              <Dialog.Title style={styles.dialogTitle}>
                Rezepte ersetzen
              </Dialog.Title>
              <Dialog.Content style={styles.dialogContent}>
                <Text style={styles.dialogText}>
                  Möchtest du die ausgewählten Rezepte komplett ersetzten
                  lassen?
                </Text>
              </Dialog.Content>
              <Dialog.Actions style={styles.dialogButtonGroup}>
                <SecondaryButton
                  onPress={closeNewRecipeEditDialog}
                  title="Nein"
                />
                <SecondaryButton
                  onPress={confirmNewRecipeEdit}
                  title="Ja"
                  labelstyle={{ color: 'white' }}
                  paddingX={10}
                  style={{ backgroundColor: '#617782' }}
                />
              </Dialog.Actions>
            </Dialog>

            <DuplicateConfirmDialog
              visible={dupDialogVisible}
              onConfirm={confirmDupAdd}
              onCancel={cancelDupAdd}
            />
          </Portal>

          {!selectionMode && fabVisible && (
            <View style={styles.addButton}>
              <NewTaskButton onPress={openDialog} />
            </View>
          )}

          <Snackbar
            visible={snackbarVisible}
            onDismiss={() => setSnackbarVisible(false)}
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
  },
  selectionHeader: {
    backgroundColor: '#617782',
    borderStyle: 'solid',
    borderBottomColor: '#111c2d',
    borderBottomWidth: 4,
    height: 78,
  },
  title: {
    color: '#111c2d',
    alignSelf: 'center',
    fontFamily: 'serif',
    fontWeight: 'bold',
    fontSize: 27,
    lineHeight: 36,
    marginTop: 28,
    marginLeft: 10,
  },
  listContent: {
    padding: 16,
  },
  mealEntry: {
    backgroundColor: '#ECDFD8',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 15,
    marginVertical: 25,
    marginHorizontal: 20,
    borderWidth: 4,
    borderColor: '#111c2d',
    borderRadius: 35,
    borderStyle: 'solid',
  },
  mealEntrySelected: {
    backgroundColor: '#617782',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 15,
    marginVertical: 25,
    marginHorizontal: 20,
    borderWidth: 4,
    borderColor: '#111c2d',
    borderRadius: 35,
    borderStyle: 'solid',
  },
  mealEntryTitle: {
    fontFamily: 'serif',
    fontWeight: 'bold',
    fontSize: 16,
  },
  mealEntryTitleSelected: {
    fontFamily: 'serif',
    color: 'white',
    fontWeight: 'bold',
    fontSize: 16,
  },
  mealEntryDesc: {
    fontSize: 14,
    color: 'black',
    fontFamily: 'Roboto',
  },
  mealEntryDescSelected: {
    color: 'white',
    fontSize: 14,
    fontFamily: 'Roboto',
  },
  row: {
    flexDirection: 'row',
    gap: 10,
  },
  addButton: {
    left: 10,
    bottom: 20,
  },
  fab: {
    position: 'absolute',
    right: 16,
    bottom: 60,
    backgroundColor: '#000000',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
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

  dialogCard: {
    backgroundColor: '#d4b8a8',
    borderStyle: 'solid',
    borderWidth: 4,
    borderColor: '#111c2d',
  },
  dialogTitle: {
    fontFamily: 'serif',
    fontWeight: 'bold',
  },
  dialogContent: {
    paddingVertical: 24,
  },
  dialogText: {
    fontSize: 16,
  },
  dialogButtonGroup: {
    marginTop: 10,
    flexDirection: 'row',
    justifyContent: 'space-evenly',
  },
});
