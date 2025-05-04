import { useState } from 'react';
import { View, Text, Button, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '../../src/services/Auth';
import { supabase } from '../../src/utils/supabase';

interface Question {
    id: string;
    text: string;
}

const mockQuestions: Question[] = [
    { id: 'q1', text: 'What’s your favorite color?' },
    { id: 'q2', text: 'Where are you located?' },
    { id: 'q3', text: 'What’s your favorite hobby?' },
    { id: 'q4', text: 'What’s your dream job?' },
    { id: 'q5', text: 'Do you prefer cats or dogs?' },
    { id: 'q6', text: 'Morning person or night owl?' },
    { id: 'q7', text: 'What’s your favorite cuisine?' },
];

export default function Questionaire() {
    const { session } = useAuth();
    const router = useRouter();
    const [currentIndex, setCurrentIndex] = useState(0);

    const onNext = async () => {
        if (currentIndex < mockQuestions.length - 1) {
            setCurrentIndex((i) => i + 1);
        } else {
            // mark profile completed in Supabase
            if (session?.user?.id) {
                const { error } = await supabase
                    .from('profiles')
                    .update({ questionnaire_completed: true })
                    .eq('profileId', session.user.id)
                if (error) {
                    console.warn('Failed to mark profile complete:', error.message);
                }
            }
            // navigate to home (index.tsx)
            router.replace('/');
        }
    };


    const question = mockQuestions[currentIndex];

    return (
        <View style={styles.container}>
            <Text style={styles.qtext}>
                {question.text}
            </Text>
            <View style={styles.buttons}>
                <Button title="Skip" onPress={onNext} />
            </View>
            <Text style={styles.progress}>
                {currentIndex + 1} / {mockQuestions.length}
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
    buttons: {
        flexDirection: 'row',
        justifyContent: 'space-around',
    },
    progress: {
        textAlign: 'center',
        color: '#666',
        fontSize: 14,
    },
});
