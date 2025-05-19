import React, {useState, useEffect, useCallback} from 'react';
import {
    View,
    Button,
    StyleSheet,
    ActivityIndicator, ScrollView,
    ImageBackground, Dimensions,
} from 'react-native';
import {Text, TextInput} from 'react-native-paper';
import {useRouter} from 'expo-router';
import {useAuth} from '../../src/services/Auth';
import {supabase} from '../../src/utils/supabase';
import {submitQuestionnaire} from '../../src/services/questionaire';
import {RawQuestion} from "../../src/models/question";
import {Question} from "../../src/models/question";
import {textStyles, bigHighlightedText} from "../../src/styles/fontStyles";
import SecondaryButton from "../../src/components/SecondaryButton";
import SelectButton from "../../src/components/SelectButton";
import CustomInputfield from "../../src/components/FormElements/CustomInputfield";


export default function Questionnaire() {
    const {session} = useAuth();
    const router = useRouter();

    const [questions, setQuestions] = useState<Question[] | null>(null);
    const [answers, setAnswers] = useState<Record<string, string>>({});
    const [currentIndex, setCurrentIndex] = useState(0);
    const [phase, setPhase] = useState<'questions' | 'submitting' | 'success' | 'error'>('questions');
    const [errorMsg, setErrorMsg] = useState<string | null>(null);

    const fetchQuestions = useCallback(async () => {
        try {
            const {data, error} = await supabase
                .from<'questions', RawQuestion>('questions')
                .select('questionId, question, type, questions_choice(choice1, choice2, choice3)');
            if (error) throw error;
            if (!data) throw new Error('Keine Fragen geladen.');

            const formatted: Question[] = data.map(q => ({
                id: q.questionId.toString(),
                question: q.question,
                type: q.type,
                choices: q.questions_choice
                    ? [
                        {id: `${q.questionId}-1`, text: q.questions_choice.choice1},
                        {id: `${q.questionId}-2`, text: q.questions_choice.choice2},
                        {id: `${q.questionId}-3`, text: q.questions_choice.choice3},
                    ]
                    : undefined,
            }));
            setQuestions(formatted);
        } catch (err: any) {
            console.warn('Error loading questions:', err.message);
            setErrorMsg(err.message);
            setPhase('error');
        }
    }, []);

    useEffect(() => {
        fetchQuestions();
    }, [fetchQuestions]);

    const handleNext = () => {
        if (!questions) return;
        const q = questions[currentIndex];
        // only allow next if answered
        if (!answers[q.id]) return;
        if (currentIndex < questions.length - 1) {
            setCurrentIndex(i => i + 1);
        } else {
            submitAll();
        }
    };

    const handleBack = () => {
        if (currentIndex > 0) {
            setCurrentIndex(i => i - 1);
        }
    };

    const submitAll = async () => {
        if (!session?.user?.id) return;
        setPhase('submitting');
        setErrorMsg(null);

        try {
            await submitQuestionnaire(answers, questions!, session.user.id);
            const {error: updateError} = await supabase
                .from('profiles')
                .update({questionnaire_completed: true})
                .eq('profileId', session.user.id);
            if (updateError) throw updateError;
            setPhase('success');
        } catch (err: any) {
            console.error('Submission failed:', err);
            setErrorMsg(err.message);
            setPhase('error');
        }
    };

    if (phase === 'submitting') {
        return (
            <ImageBackground source={require('../../src/assets/profile_bg_short.png')}
                             style={styles.infoBackground}>
                <View style={styles.container}>
                    <ActivityIndicator size="large"/>
                    <Text style={styles.statusText}>Deine Antworten werden verarbeitet …</Text>
                </View>
            </ImageBackground>
        );
    }

    if (phase === 'success') {
        return (
            <ImageBackground source={require('../../src/assets/profile_bg_short.png')}
                             style={styles.infoBackground}>
                <View style={styles.container}>
                    <Text style={styles.statusText}>🎉 Erfolgreich! Deine Antworten wurden gespeichert.</Text>
                    <SecondaryButton title="Zur Startseite" onPress={() => router.replace('/')}/>
                </View>
            </ImageBackground>

        );
    }

    if (phase === 'error') {
        return (
            <ImageBackground source={require('../../src/assets/profile_bg_short.png')}
                             style={styles.infoBackground}>
                <View style={styles.container}>
                    <Text style={styles.error}>Fehler: {errorMsg}</Text>
                    <SecondaryButton title="Erneut versuchen" onPress={submitAll}/>
                </View>
            </ImageBackground>
        );
    }

    if (!questions) {
        return (
            <View style={styles.container}>
                <ActivityIndicator size="large"/>
            </View>
        );
    }

    const q = questions[currentIndex];
    const currentAnswer = answers[q.id] ?? '';

    return (
        <ImageBackground
            source={require('../../src/assets/profile_bg_short.png')}
            style={styles.background}
        >
            <ScrollView contentContainerStyle={styles.scrollContainer} keyboardShouldPersistTaps="handled">

                <View style={styles.header}>
                    <Text variant="headlineLarge" style={textStyles.subtitle}>Questionaire</Text>
                </View>
                <View style={styles.container}>
                    <Text style={bigHighlightedText}>{q.question}</Text>
                    {q.type === 'singleChoice' && q.choices ? (
                        q.choices.map(choice => (
                            <SelectButton
                                key={choice.id}
                                title={choice.text}
                                isSelected={currentAnswer === choice.text}
                                onPress={() => {
                                    setAnswers(prev => ({...prev, [q.id]: choice.text}));
                                }}/>
                        ))
                    ) : (
                      <CustomInputfield
                        placeholder="Deine Antwort"
                        value={currentAnswer}
                        onChangeText={text =>
                          setAnswers(prev => ({...prev, [q.id]: text}))
                        }                        multiline
                        numberOfLines={4}
                        style={{minHeight: 100, textAlignVertical: 'top'}}
                      />
                    )}

                    <View style={styles.buttons}>{
                        currentIndex !== 0 ?
                            <SecondaryButton title="Zurück" onPress={handleBack} disabled={currentIndex === 0}/>
                            :
                            <Text style={styles.invisButton}>_</Text>
                    }
                        <SecondaryButton title="Weiter" onPress={handleNext} disabled={!answers[q.id]}/>
                    </View>

                    <Text style={styles.progress}>
                        {currentIndex + 1} / {questions.length}
                    </Text>
                </View>
            </ScrollView>

        </ImageBackground>
    );
}

const styles = StyleSheet.create({
    header: {
        marginTop: 40,
        marginBottom: Dimensions.get('window').height / 10,
    },
    scrollContainer: {
        flexGrow: 1,
    },
    infoBackground: {
        flex: 1,
        width: Dimensions.get('window').width,
        height: Dimensions.get('window').height,
        justifyContent: 'center',
        alignItems: 'center',
        resizeMode: 'cover',
        objectFit: 'contain',
    },
    background: {
        flex: 1,
        width: Dimensions.get('window').width,
        height: Dimensions.get('window').height,
        justifyContent: 'flex-start',
        alignItems: 'center',
        resizeMode: 'cover',
        objectFit: 'contain',
    },
    container: {
        padding: 14,
        justifyContent: 'center',
        textAlign: 'left',
        gap: 10,
    },
    statusText: {
        fontSize: 18,
        fontFamily: 'serif',
        textAlign: 'center',
        marginTop: 12,
    },
    invisButton: {
        color: 'transparent',
        paddingHorizontal: 60,
    },
    buttons: {
        marginTop: 10,
        flexDirection: 'row',
        justifyContent: 'space-around',
        gap: Dimensions.get('window').width / 8, //maybe delete
    },
    input: {
        borderWidth: 3,
        borderStyle: 'solid',
        borderColor: '#111c2d',
        backgroundColor: '#ecdfd8',
        borderRadius: 30,
        borderTopLeftRadius: 30,
        borderTopRightRadius: 30,
        fontWeight: 'bold',
        fontFamily: 'serif',
        padding: 20,
        fontSize: 16,
    },
    progress: {
        textAlign: 'center',
        color: '#66666',
        fontWeight: 'bold',
        fontSize: 14,
    },
    error: {
        color: 'red',
        textAlign: 'center',
        marginBottom: 16,
    },
});
