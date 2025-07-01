import { Gesture } from 'react-native-gesture-handler';

export type InventoryItemType = {
  id: string | number;
  furniture_id: string;
  furniture_templates: {
    name: string;
    position_type: 'floor' | 'wall' | 'ceiling';
    asset_key: string;
    width: number;
    height: number;
  };
};

export type BuildMenuProps = {
  items: InventoryItemType[];
  onCreateGesture: (item: InventoryItemType) => typeof Gesture;
  returnZoneActive?: boolean;
  onMenuLayout?: () => void;
};
