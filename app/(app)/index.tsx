import { View, Text, StyleSheet, Button } from 'react-native';
import { useAuth } from '../../src/services/Auth';
import { supabase } from '../../src/utils/supabase';
import {Link, useRouter} from 'expo-router';

export default function Index() {
    const { session } = useAuth();
    const router = useRouter();

    const handleLogout = async () => {
        await supabase.auth.signOut();
        // AuthGate will send you to /login
    };

    const handleReset = async () => {
        if (!session?.user?.id) return;
        const { error } = await supabase
            .from('profiles')
            .update({ questionnaire_completed: false })
            .eq('profileId', session.user.id);
        if (error) {
            console.error('Failed to reset questionnaire flag:', error.message);
        } else {
            // send them back into the questionnaire
            router.replace('/questionaire');
        }
    };

    return (
        <View style={styles.container}>
            <Text style={styles.text}>Welcome back!</Text>
            <Text style={styles.small}>
                You’re logged in as {session?.user?.email}
            </Text>
            <View style={styles.buttons}>
                <Button title="Logout" onPress={handleLogout} />
                <Button
                    title="Reset Questionnaire"
                    onPress={handleReset}
                />
            </View>
            <View>
                <Link href="/todosAndHabits/taskCreate">Task Create</Link>
                <Link href="/todosAndHabits/habitCreate">Habit Create</Link>
                <Link href="/todosAndHabits/todoRead">To-Do Read</Link>
                <Link href="/calendar">Kalender</Link>

            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        padding: 24
    },
    text: {
        fontSize: 24,
        marginBottom: 8
    },
    small: {
        fontSize: 14,
        color: '#444',
        marginBottom: 24
    },
    buttons: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        width: '60%',
    },
    Link: {
        marginVertical: 10,
    }
});
