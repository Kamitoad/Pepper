import { View, StyleSheet } from 'react-native';
import GoogleAuth from "../../src/components/GoogleAuth";

export default function Login() {
    return (
        <View style={styles.container}>
            <GoogleAuth />
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, alignItems: 'center', justifyContent: 'center' },
    //todo: eas build bevor irgendwas programmieren
});
