// src/screens/nutritionplannerCreate.tsx

import React, {useEffect, useState} from 'react';
import {View, StyleSheet, FlatList, Text} from 'react-native';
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
import {getQuestionnaire, getSavedNutritionPlan} from '../../../src/services/nutritionPlanner/nutritionPlannerUtils';
import {generateMealPlan} from '../../../src/services/nutritionPlanner/nutritionPlanner';
import {NutritionPlanItem} from "../../../src/models/NutritionPlanItem";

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

const NutritionPlannerCreate: React.FC = () => {
    const [dialogVisible, setDialogVisible] = useState(false);
    const [prompt, setPrompt] = useState('');
    const [questionnaire, setQuestionnaire] = useState<Record<string, any> | null>(null);
    const [mealPlan, setMealPlan] = useState<NutritionPlanItem[]>([]);
    const [loading, setLoading] = useState(false);
    const [initialLoading, setInitialLoading] = useState(true);

    // Beim Laden der Komponente: gespeicherten Ernährungsplan abholen
    useEffect(() => {
        const loadSavedPlan = async () => {
            try {
                const saved = await getSavedNutritionPlan();
                if (saved && Array.isArray(saved.meal_plan)) {
                    setMealPlan(saved.meal_plan as NutritionPlanItem[]);
                }
            } catch (error) {
                console.error('Fehler beim Laden des gespeicherten Ernährungsplans:', error);
            } finally {
                setInitialLoading(false);
            }
        };
        loadSavedPlan();
    }, []);

    // Questionnaire beim ersten Mal holen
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
            const plan = await generateMealPlan(questionnaire, prompt);
            setMealPlan(plan);
        } catch (error) {
            console.error('Error generating meal plan:', error);
        } finally {
            setLoading(false);
            closeDialog();
        }
    };

    // Zeige ActivityIndicator, solange initial geladen wird
    if (initialLoading) {
        return (
            <PaperProvider theme={theme}>
                <View style={styles.loadingContainer}>
                    <ActivityIndicator size="large" color="#000000"/>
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

    const renderItem = ({item}: { item: NutritionPlanItem }) => (


        <List.Item
            title={`${item.day} • ${item.title}`}
            titleStyle={{color: '#000000'}}
            titleNumberOfLines={2}
            description={`Category: ${item.category}\n${item.description}\nDuration: ${item.cooking_time_minutes} min | Servings: ${item.servings} \nCalorien pro Portion: ${item.nutrition_per_serving.calories} kcal \nFett pro Portion: ${item.nutrition_per_serving.fat_g} Gramm \nProtein pro Portion: ${item.nutrition_per_serving.protein_g} Gramm \nZucker pro Portion: ${item.nutrition_per_serving.sugar_g} Gramm `}
            descriptionStyle={{color: '#333333'}}
            descriptionNumberOfLines={10}
            left={(props) => (
                <List.Icon
                    {...props}
                    icon={getIconName(item.category)}
                    color="#000000"
                />
            )}

        />
    );

    return (
        <PaperProvider theme={theme}>
            <View style={styles.container}>
                {loading ? (
                    <View style={styles.loadingContainer}>
                        <ActivityIndicator size="large" color="#000000"/>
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
                        <Dialog.Title style={{color: '#000000'}}>Was ist bei diesem Ernährungsplan
                            wichtig?</Dialog.Title>
                        <Dialog.Content>
                            <TextInput
                                mode="outlined"
                                placeholder="Type your request..."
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
                                Generieren
                            </Button>
                        </Dialog.Actions>
                    </Dialog>
                </Portal>

                <FAB style={styles.fab} icon="plus" color="#FFFFFF" onPress={openDialog}/>
            </View>
        </PaperProvider>
    );
};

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

export default NutritionPlannerCreate;
