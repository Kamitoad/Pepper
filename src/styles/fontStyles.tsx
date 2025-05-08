import {StyleSheet, Dimensions} from 'react-native';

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
        color: "#111c2d",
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
        color: '#3c4d55',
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
});
