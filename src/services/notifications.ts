import * as Notifications from 'expo-notifications';
import {SchedulableTriggerInputTypes} from 'expo-notifications';
import Constants from 'expo-constants';

// Notification-Handler konfigurieren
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
    if (!Constants.isDevice) {
        console.warn('Push-Benachrichtigungen erfordern ein physisches Gerät');
        return false;
    }
    const { status: existing } = await Notifications.getPermissionsAsync();
    if (existing !== 'granted') {
        const { status } = await Notifications.requestPermissionsAsync();
        return status === 'granted';
    }
    return true;
}

/**
 * Plant eine lokale Notification zum Zeitpunkt `date`.
 */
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

/**
 * Hebt eine geplante Notification wieder auf.
 */
export async function cancelLocalNotification(id: string): Promise<void> {
    await Notifications.cancelScheduledNotificationAsync(id);
}
