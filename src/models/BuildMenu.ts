import {Gesture} from "react-native-gesture-handler";

export type InventoryItemType = {
    id: string;
    furniture_id: string;
    furniture_templates: {
        name: string;
        position_type: 'floor' | 'wall' | 'ceiling';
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