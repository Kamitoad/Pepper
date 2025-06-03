import { StyleSheet, Dimensions } from 'react-native';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

// Breiterer Tower: statt 0.6 jetzt 0.8
export const TOWER_WIDTH = SCREEN_WIDTH * 0.9;

// Höhere Etagen: statt 120 jetzt 200
export const FLOOR_HEIGHT = 300;
export const GROUND_HEIGHT = 40;

export const gameStyles = StyleSheet.create({
    container: { flex: 1 },
    scroll: {
        flex: 1,
        backgroundColor: '#def',
    },
    contentContainer: {
        flexGrow: 1,
        alignItems: 'center',
        justifyContent: 'flex-end',
        paddingBottom: 16,
    },
    center: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    // Die Baumsymbole (tree) können stehen bleiben,
    // werden aber im Komponenten-Code jetzt nicht mehr gerendert.
    tree: {
        position: 'absolute',
        fontSize: 32,
    },
    treeLeft: { left: 20, bottom: 20 },
    treeRight: { right: 20, bottom: 20 },
    towerContainer: { alignItems: 'center' },
    floor: {
        backgroundColor: 'rgba(0,0,255,0.2)',
        borderWidth: 1,
        borderColor: '#48f',
        marginBottom: -1,
    },
    floorTitle: {
        position: 'absolute',
        top: 4,
        left: 8,
        fontWeight: '600',
        color: '#004',
    },
    ground: {
        backgroundColor: '#8B4513',
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: -1,
    },
    groundText: { color: '#fff' },
    furniture: {
        position: 'absolute',
        backgroundColor: 'rgba(255,0,0,0.2)',
        padding: 4,
        borderRadius: 4,
    },
    furnitureText: { fontSize: 10, color: '#800' },
    fab: { position: 'absolute', bottom: 16, right: 16 },
    error: { color: 'red', fontSize: 16, marginBottom: 12 },
});
