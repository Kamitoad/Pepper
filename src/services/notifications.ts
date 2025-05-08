import * as Notifications from 'expo-notifications';
import {SchedulableTriggerInputTypes} from 'expo-notifications';
import {Platform} from "react-native";

Notifications.setNotificationHandler({
    handleNotification: async (): Promise<Notifications.NotificationBehavior> => ({
        shouldShowAlert: true,
        shouldPlaySound: true,
        shouldSetBadge: false,
        shouldShowBanner: true,   // neu
        shouldShowList: true,     // neu
    }),
});

export async function requestPermissions(): Promise<boolean> {
    if (Platform.OS === 'web') {
        console.warn('Push-Benachrichtigungen sind im Web nicht verfügbar.');
        return false;
    }

    const { status } = await Notifications.getPermissionsAsync();
    console.log(status);
    if (status !== 'granted') {
        const { status: granted } = await Notifications.requestPermissionsAsync();
        return granted === 'granted';
    }
    return true;
}

export async function scheduleLocalNotification(
    taskId: string,
    title: string,
    date: Date
): Promise<string> {
    const identifier = await Notifications.scheduleNotificationAsync({
        content: {
            title: 'Aufgabe fällig',
            body: title,
            data: { taskId },
        },
        trigger: {
            type: SchedulableTriggerInputTypes.DATE,
            date,
        },
    });
    return identifier;
}

