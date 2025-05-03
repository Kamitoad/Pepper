import { useEffect, useState } from 'react';
import { View, Text, ActivityIndicator, Button, TextInput, StyleSheet } from 'react-native';
import { supabase } from '../../src/utils/supabase';
import { useRouter } from 'expo-router';
import { useAuth } from '../../src/services/Auth';

type Question = { id: string; text: string };

export default function QuestionaireScreen() {
    return (
        <View style={styles.container}>
            <Text>Questionnaire goes here</Text>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, padding: 16, gap: 16 },
    card: { padding: 12, borderWidth: 1, borderRadius: 8 },
    qtext: { fontSize: 16, marginBottom: 6 },
    input: { borderWidth: 1, borderRadius: 4, padding: 6 },
});
