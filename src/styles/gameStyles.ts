import { StyleSheet, Dimensions } from 'react-native';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export const TOWER_WIDTH    = SCREEN_WIDTH * 0.9;
export const FLOOR_HEIGHT   = 300;
export const GROUND_HEIGHT  = 40;

export const gameStyles = StyleSheet.create({



  contentContainer: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'flex-end',
  },

  center: {
    flex: 1,
    justifyContent: 'center',
  },

  // Der Turm-Wrapper selbst bleibt transparent
  towerContainer: {
    alignItems: 'center',
  },

  // Floors und alles, was drinnen ist, behalten ihr Styling
  floor: {
    borderWidth: 3,
    borderColor: '#b58863',
    position: 'relative',
  },

  floorTitle: {
    position: 'absolute',
    top: 4,
    left: 8,
    fontWeight: '600',
    color: '#004',
  },




  fab: {
    position: 'absolute',
    bottom: 16,
    right: 16,
  },

  error: {
    color: 'red',
    fontSize: 16,
    marginBottom: 12,
  },
});
