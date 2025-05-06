import {StyleSheet, Dimensions} from 'react-native';

const {width: screenWidth} = Dimensions.get('window');
const scale = screenWidth / 375;
const scaleFont = (size) => size * scale;

export const textStyles = StyleSheet.create({
    title: {
        fontFamily: 'Roboto', //change to Katibeh later
        alignSelf: 'center',
        fontSize: scaleFont(50),
        lineHeight: scaleFont(55),
        marginBottom: 10,
        marginTop: 10,
        fontWeight: 'bold', //remove later
    },
    subtitle: {
        fontFamily: 'Roboto', //change to Katibeh later
        alignSelf: 'center',
        fontSize: scaleFont(40),
        fontWeight: 'bold', //remove later
        lineHeight: scaleFont(48),
        marginBottom: 30,
    },
    primaryButtonFont: {
        fontSize: scaleFont(18),
        color: '#ecdfd8',
    },
    secondaryButtonFont: {
        fontSize: scaleFont(14),
        color: 'black',
    },
});
