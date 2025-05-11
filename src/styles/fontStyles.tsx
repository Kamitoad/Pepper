import {StyleSheet, Dimensions} from 'react-native';
import {SafeAreaView, SafeAreaProvider} from "react-native-safe-area-context";

const {width: screenWidth} = Dimensions.get('window');
const scale = screenWidth / 375;
const scaleFont = (size) => size * scale;

export const textStyles = StyleSheet.create({
    title: {
        fontFamily: 'serif', //change to Katibeh later
        alignSelf: 'center',
        fontSize: scaleFont(50),
        lineHeight: scaleFont(55),
        marginBottom: 10,
        marginTop: 10,
        fontWeight: 'bold', //remove later
    },
    signetFront: {
        fontFamily: 'serif',
        fontSize: scaleFont(80),
        lineHeight: scaleFont(85),
        color: '#111c2d',
        fontWeight: 'bold',
    },
    signetBack: {
        fontFamily: 'serif',
        fontSize: scaleFont(80),
        lineHeight: scaleFont(85),
        color: '#b58763',
        marginLeft: - scaleFont(20),
        fontWeight: 'bold',
    },
    subtitle: {
        fontFamily: 'serif', //change to Katibeh later
        alignSelf: 'center',
        fontSize: scaleFont(40),
        fontWeight: 'bold', //remove later
        lineHeight: scaleFont(48),
        marginBottom: 30,
    },
    primaryButtonFont: {
        fontSize: scaleFont(18),
        fontFamily: 'serif',
        color: '#ecdfd8',
        fontWeight: 'bold',
    },
    secondaryButtonFont: {
        fontSize: scaleFont(14),
        fontFamily: 'serif',
        fontWeight: 'bold',
        color: 'black',
    },
    biggerText: {
        fontFamily: 'serif',
        fontSize: scaleFont(15),
        fontWeight: 'bold',
        color: '#111c2d',
    },
    highlightedText: {
        textDecorationLine: 'underline',
    },
    selectButtonFontLg: {
        fontFamily: 'serif',
        fontSize: scaleFont(15),
        textAlign: 'right',
        fontWeight: 'bold',
        paddingLeft: Dimensions.get('window').width / 8,
        paddingRight: Dimensions.get('window').width / 6,
        paddingVertical: 20,
    },
    selectButtonFontMd: {

    },
});

export const bigHighlightedText = StyleSheet.flatten([textStyles.highlightedText, textStyles.biggerText]);
