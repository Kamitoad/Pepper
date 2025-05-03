import { View, Text, StyleSheet } from 'react-native';
import { useAuth } from '../../src/services/Auth';

export default function Index() {
    const { session } = useAuth();

    return (
        <View style={styles.container}>
            <Text style={styles.text}>Welcome back!</Text>
            <Text>You’re logged in as {session?.user?.email}</Text>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, alignItems: 'center', justifyContent: 'center' },
    text: { fontSize: 24, marginBottom: 8 },
    small: { fontSize: 12, color: '#444' },
});
