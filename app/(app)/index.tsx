import {View, StyleSheet, Button, ImageBackground, Dimensions} from 'react-native';
import {useAuth} from '../../src/services/Auth';
import {Text} from 'react-native-paper';
import {supabase} from '../../src/utils/supabase';
import {Link, useRouter} from 'expo-router';
import {textStyles} from "../../src/styles/fontStyles";
import SecondaryButton from "../../src/components/SecondaryButton";
import DashboardIcon from "../../src/components/DashboardIcon";

export default function Index() {
    const {session} = useAuth();
    const router = useRouter();

    const sendToProfile = () => {
        router.push("/profile");
    }
    const sendToWeekplanner = () => {
        router.navigate('/calendar'); // Expo Router Syntax
    };

    return (
        <ImageBackground
            source={require('../../src/assets/bgLong.png')}
            style={styles.background}
        >
            <View style={styles.signetContainer}>
                <Text variant="headlineLarge" style={textStyles.signetFront}>Pep</Text>
                <Text variant="headlineLarge" style={textStyles.signetBack}>Per</Text>
            </View>
            {
                <View style={{ gap: 10, marginTop: 20 }}>
                    <Button
                      title="Task Create"
                      onPress={() => router.push({ pathname: '/todosAndHabits/todoForm', params: { type: 'aufgabe' } })}
                    />
                    <Button
                      title="Habit Create"
                      onPress={() => router.push({ pathname: '/todosAndHabits/todoForm', params: { type: 'habit' } })}
                    />
                    <Button title="To-Do Read" onPress={() => router.push('/todosAndHabits/todoRead')} />
                </View>
            }
            <View style={styles.container}>
                <DashboardIcon imageUrl="todo" onPress={sendToProfile} />
                <DashboardIcon imageUrl="calender" onPress={sendToWeekplanner} />
                <DashboardIcon imageUrl="apple" onPress={sendToProfile} />
                <DashboardIcon imageUrl="controller" onPress={sendToProfile} />
            </View>
            <View style={styles.profileButton}>
                <SecondaryButton title="Profil" onPress={sendToProfile}/>
            </View>

        </ImageBackground>
    );
}

const styles = StyleSheet.create({
    background: {
        flex: 1,
        width: Dimensions.get('window').width,
        height: Dimensions.get('window').height,
        justifyContent: 'flex-start',
        alignItems: 'center',
        resizeMode: 'cover',
    },
    container: {
        padding: 10,
        alignItems: 'center',
        justifyContent: 'space-evenly',
        width: '100%',
        flexDirection: 'row',
        flexWrap: 'wrap',
    },
    signetContainer: {
        marginTop: Dimensions.get('window').height / 12,
        marginBottom: Dimensions.get('window').height / 20,
        flexDirection: 'row',
    },
    text: {
        fontSize: 24,
        marginBottom: 8
    },
    profileButton: {
        width: '60%',
    },
});
