import {View, StyleSheet, ImageBackground, Dimensions} from 'react-native';
import {TextInput, Text} from 'react-native-paper';
import GoogleAuth from "../../src/components/GoogleAuth";
import SecondaryButton from "../../src/components/SecondaryButton";
import PrimaryButton from "../../src/components/PrimaryButton";
import {textStyles} from "../../src/styles/fontStyles";

export default function Login() {
    return (
        <ImageBackground
            source={require('../../src/assets/bgLong.png')}
            style={styles.background}
        >
            <View style={styles.container}>
                <Text variant="headlineMedium" style={textStyles.title}>Login</Text>
                <View style={styles.inputs}>
                    <TextInput
                        disabled
                        value=""
                        style={styles.input}
                        mode="outlined"
                        selectionColor='#b58763'
                        contentStyle={{paddingLeft: 12}}
                        outlineColor='#111c2d'
                        activeOutlineColor='#617782'
                        outlineStyle={styles.inputOutline}
                        left={<TextInput.Icon
                            icon="email"
                            color="#111c2d"
                            size={58}
                            disabled
                            style={{
                                backgroundColor: "#b58763",
                                borderStyle: 'solid',
                                borderWidth: 4,
                                borderColor: "#999999",
                                borderRadius: 20,
                            }}/>}
                    />
                    <TextInput
                        disabled
                        value=""
                        style={styles.input}
                        mode="outlined"
                        selectionColor='#b58763'
                        outlineColor='#111c2d'
                        contentStyle={{paddingLeft: 12}}
                        activeOutlineColor='#617782'
                        outlineStyle={styles.inputOutline}
                        left={<TextInput.Icon
                            disabled
                            icon="lock"
                            color="#111c2d"
                            size={58}
                            style={{
                                backgroundColor: "#b58763",
                                borderStyle: 'solid',
                                borderWidth: 4,
                                borderColor: "#999999",
                                borderRadius: 20,
                            }}/>}
                    />
                </View>
                <View style={{ marginBottom: 12 }}>
                    <PrimaryButton title="Los!" onPress={() => console.log("skibidi")} disabled />
                </View>

                <View style={{ marginBottom: 12 }}>
                    <SecondaryButton title="Noch kein Account?" onPress={() => console.log("swag")} disabled />
                </View>

                <GoogleAuth />
            </View>
        </ImageBackground>
    );
}

const styles = StyleSheet.create({
    background: {
        flex: 2,
        width: Dimensions.get('window').width,
        height: Dimensions.get('window').height,
        justifyContent: 'flex-start',
        alignItems: 'center',
        resizeMode: 'cover',
    },
    container: {
        width: '90%',
        maxWidth: 400,
        padding: 20,
    },
    inputs: {
      marginTop: Dimensions.get('window').height / 6,
    },
    input: {
        alignSelf: 'center',
        marginBottom: 20,
        width: '75%',
        height: 70,
        backgroundColor: '#ecdfd8'
    },
    inputOutline: {
        borderRadius: 20,
        borderWidth: 4,
    },
    primaryButton: {
        alignSelf: 'center',
        width: '75%',
        marginTop: 30,
        borderRadius: 45,
        borderStyle: 'solid',
        borderWidth: 4,
        borderBottomWidth: 13,
        borderColor: '#617782',
        backgroundColor: '#d5c4ba',
        paddingVertical: 15,
    },
    secondaryButton: {
        marginTop: 25,
        alignSelf: 'center',
        width: '75%',
        borderRadius: 22,
        borderColor: '#111c2d',
        borderWidth: 3.5,
        borderBottomWidth: 10,
        borderStyle: 'solid',
        backgroundColor: '#ecdfd8',
        paddingVertical: 6,
    },
    buttonLabel: {
        fontSize: 18,
        color: 'black',
    }
});
