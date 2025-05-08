// src/services/PushTokens.ts
import * as Notifications from 'expo-notifications';
import { supabase } from '../utils/supabase';

export async function registerForPushNotificationsAsync() {
    const { data: tokenData, error } = await Notifications.getExpoPushTokenAsync();
    if (error) throw error;
    return tokenData.data; // z.B. "ExponentPushToken[xxx]"
}

/**
 * Speichert das Push-Token in Supabase.
 */
export async function savePushToken(userId: string, token: string) {
    const { error } = await supabase
        .from('push_tokens')
        .upsert(
            [
                { profileId: userId, token }
            ],
            {
                onConflict: 'profileId,token',
                returning: 'minimal',
            }
        );

    if (error) {
        console.error('Fehler beim Speichern des Push-Tokens:', error);
        throw error;
    }
}