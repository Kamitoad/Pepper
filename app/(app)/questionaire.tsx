import React, { useState, useEffect, useCallback } from 'react';
import {
    View,
    Text,
    Button,
    StyleSheet,
    ActivityIndicator,
    TextInput,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '../../src/services/Auth';
import { supabase } from '../../src/utils/supabase';
import { submitQuestionnaire } from '../../src/services/questionaire';

interface Question {
    id: string;
    question: string;
    type: 'text' | 'singleChoice';
    choices?: { id: string; text: string }[];
}

interface RawQuestion {
    questionId: string;
    question: string;
    type: 'text' | 'singleChoice';
    questions_choice?: {
        choice1: string;
        choice2: string;
        choice3: string;
    };
}

export default function Questionnaire() {
    const { session } = useAuth();
    const router = useRouter();

    const [questions, setQuestions] = useState<Question[] | null>(null);
    const [answers, setAnswers] = useState<Record<string, string>>({});
    const [currentIndex, setCurrentIndex] = useState(0);
    const [phase, setPhase] = useState<'questions' | 'submitting' | 'success' | 'error'>('questions');
    const [errorMsg, setErrorMsg] = useState<string | null>(null);

    const fetchQuestions = useCallback(async () => {
        try {
            const { data, error } = await supabase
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
                        { id: `${q.questionId}-1`, text: q.questions_choice.choice1 },
                        { id: `${q.questionId}-2`, text: q.questions_choice.choice2 },
                        { id: `${q.questionId}-3`, text: q.questions_choice.choice3 },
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

    useEffect(() => { fetchQuestions(); }, [fetchQuestions]);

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
            const { error: updateError } = await supabase
                .from('profiles')
                .update({ questionnaire_completed: true })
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
            <View style={styles.container}>
                <ActivityIndicator size="large" />
                <Text style={styles.statusText}>Deine Antworten werden verarbeitet …</Text>
            </View>
        );
    }

    if (phase === 'success') {
        return (
            <View style={styles.container}>
                <Text style={styles.statusText}>🎉 Erfolgreich! Deine Antworten wurden gespeichert.</Text>
                <Button title="Zur Startseite" onPress={() => router.replace('/')} />
            </View>
        );
    }

    if (phase === 'error') {
        return (
            <View style={styles.container}>
                <Text style={styles.error}>Fehler: {errorMsg}</Text>
                <Button title="Erneut versuchen" onPress={submitAll} />
            </View>
        );
    }

    if (!questions) {
        return (
            <View style={styles.container}>
                <ActivityIndicator size="large" />
            </View>
        );
    }

    const q = questions[currentIndex];
    const currentAnswer = answers[q.id] ?? '';

    return (
        <View style={styles.container}>
            <Text style={styles.qtext}>{q.question}</Text>

            {q.type === 'singleChoice' && q.choices ? (
                q.choices.map(choice => (
                    <Button
                        key={choice.id}
                        title={choice.text}
                        onPress={() => {
                            setAnswers(prev => ({ ...prev, [q.id]: choice.text }));
                        }}
                    />
                ))
            ) : (
                <TextInput
                    style={styles.input}
                    value={currentAnswer}
                    placeholder="Deine Antwort"
                    onChangeText={text =>
                        setAnswers(prev => ({ ...prev, [q.id]: text }))
                    }
                />
            )}

            <View style={styles.buttons}>
                <Button
                    title="Zurück"
                    onPress={handleBack}
                    disabled={currentIndex === 0}
                />
                <Button
                    title="Weiter"
                    onPress={handleNext}
                    disabled={!answers[q.id]}
                />
            </View>

            <Text style={styles.progress}>
                {currentIndex + 1} / {questions.length}
            </Text>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        padding: 24,
        justifyContent: 'center',
        gap: 20,
    },
    qtext: {
        fontSize: 18,
        textAlign: 'center',
    },
    statusText: {
        fontSize: 16,
        textAlign: 'center',
        marginTop: 12,
    },
    buttons: {
        flexDirection: 'row',
        justifyContent: 'space-around',
    },
    input: {
        borderWidth: 1,
        borderColor: '#999',
        padding: 8,
        borderRadius: 4,
    },
    progress: {
        textAlign: 'center',
        color: '#666',
        fontSize: 14,
    },
    error: {
        color: 'red',
        textAlign: 'center',
        marginBottom: 16,
    },
});
