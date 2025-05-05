import React, { useState } from 'react';
import { View, Text, TextInput, Button, Image, StyleSheet, Alert } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { supabase } from '../../src/utils/supabase'
import { useRouter } from 'expo-router';

export default function CompleteProfile() {
    const [ProfileName, setProfileName] = useState('');
    const [avatarUrl, setAvatarUrl] = useState(null);
    const [loading, setLoading] = useState(false);
    const router = useRouter();

    const pickImage = async () => {
        const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();

        if (status !== 'granted') {
            alert('Sorry, we need camera roll permissions to make this work!');
            return;
        }

        let result = await ImagePicker.launchImageLibraryAsync({
            allowsEditing: true,
            aspect: [4, 4],
            quality: 1,
        });

        if (!result.canceled) {
            setAvatarUrl(result.uri);
        }
    };


    const saveProfile = async () => {
        if (!ProfileName || !avatarUrl) {
            Alert.alert('Error', 'Please provide both a ProfileName and profile picture.');
            return;
        }

        setLoading(true);

        try {
            const fileExtension = avatarUrl.split('.').pop();
            const fileName = `${Date.now()}.${fileExtension}`;
            const { data, error: uploadError } = await supabase.storage
                .from('avatars')
                .upload(fileName, { uri: avatarUrl }, { contentType: 'image/jpeg' });

            if (uploadError) {
                console.error(uploadError);
                Alert.alert('Error', 'Failed to upload image.');
                setLoading(false);
                return;
            }

            const imageUrl = supabase.storage.from('avatars').getPublicUrl(data.path).publicURL;

            const { data: user } = await supabase.auth.getUser();
            const { error } = await supabase.from('profiles').upsert({
                id: user.profileId,
                ProfileName,
                avatar_url: imageUrl,
            });

            if (error) {
                console.error(error);
                Alert.alert('Error', 'Failed to save profile.');
            } else {
                router.replace('/');
            }
        } catch (err) {
            console.error(err);
            Alert.alert('Error', 'Something went wrong. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <View style={styles.container}>
            <Text style={styles.title}>Complete Your Profile</Text>

            <TextInput
                style={styles.input}
                placeholder="Profile Name"
                value={ProfileName}
                onChangeText={setProfileName}
            />

            <View style={styles.imageContainer}>
                {avatarUrl ? (
                    <Image source={{ uri: avatarUrl }} style={styles.avatar} />
                ) : (
                    <Text style={styles.avatarText}>No profile picture selected</Text>
                )}
                <Button title="Choose Profile Picture" onPress={pickImage} />
            </View>

            <Button
                title={loading ? 'Saving...' : 'Save Profile'}
                onPress={saveProfile}
                disabled={loading}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
    },
    title: {
        fontSize: 24,
        fontWeight: 'bold',
        marginBottom: 20,
    },
    input: {
        width: '100%',
        height: 50,
        paddingHorizontal: 10,
        borderColor: '#ccc',
        borderWidth: 1,
        borderRadius: 8,
        marginBottom: 20,
    },
    imageContainer: {
        alignItems: 'center',
        marginBottom: 20,
    },
    avatar: {
        width: 120,
        height: 120,
        borderRadius: 60,
        marginBottom: 10,
    },
    avatarText: {
        fontSize: 16,
        color: '#888',
        marginBottom: 10,
    },
});
