import {
    View,
    StyleSheet,
    ActivityIndicator,
    ImageBackground,
    Dimensions,
    TouchableOpacity,
    Image,
    Alert
} from 'react-native';
import {Text, TextInput} from 'react-native-paper';
import SecondaryButton from "../../src/components/SecondaryButton";
import {textStyles} from "../../src/styles/fontStyles";
import {useAuth} from "../../src/services/Auth";
import {useRouter} from "expo-router";
import {supabase} from "../../src/utils/supabase";
import React, {useEffect, useState} from "react";
import * as ImagePicker from "expo-image-picker";
import * as FileSystem from 'expo-file-system';
import CustomImageBackground from '../../src/components/CustomImageBackground';
import BackButton from "../../src/components/Navigation/BackButton";


export default function Profile() {
    const [avatarUrl, setAvatarUrl] = useState(null);
    const [profileName, setProfileName] = useState<string | null>(null);
    const [isEditingName, setIsEditingName] = useState<boolean>(false);
    const [editedName, setEditedName] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);
    const router = useRouter();
    const {session} = useAuth();

    useEffect(() => {
        const fetchProfileName = async () => {
            const {data, error} = await supabase
                .from('profiles')
                .select('profile_name')
                .eq('profileId', session.user.id)
                .single();

            if (error) console.error(error);
            else setProfileName(data.profile_name);
        }

        const fetchUserData = async () => {
            const {data, error} = await supabase
                .from('profiles')
                .select('avatarUrl')
                .eq('profileId', session.user.id)
                .single();

            if (error) {
                console.error('Failed to get user:', error);
                return;
            }

            setAvatarUrl(data.avatarUrl);
            setLoading(false);
        };

        fetchProfileName();
        fetchUserData();
    }, []);

    useEffect(() => {
        if (avatarUrl && avatarUrl.startsWith('file://')) {
            saveProfile();
        }
    }, [avatarUrl]);

    const saveProfile = async () => {
        setLoading(true);

        try {
            let uploadUri = avatarUrl;

            if (!uploadUri.startsWith('file://')) {
                const downloadResumable = FileSystem.createDownloadResumable(
                    uploadUri,
                    FileSystem.documentDirectory + "tempAvatar.jpg"
                );
                const {uri} = await downloadResumable.downloadAsync();
                uploadUri = uri;
            }

            const fileExt = uploadUri.split('.').pop() || 'jpg';
            const fileName = `${Date.now()}.${fileExt}`;
            const filePath = fileName;

            const file = {
                uri: uploadUri,
                name: fileName,
                type: `image/${fileExt}`,
            };

            const {data, error: uploadError} = await supabase
                .storage
                .from('avatars')
                .upload(filePath, file, {
                    cacheControl: '3600',
                    upsert: true,
                });

            if (uploadError) {
                console.error(uploadError);
                Alert.alert('Error', 'Beim Hochladen des Bilds ging etwas schief.');
                setLoading(false);
                return;
            }

            // Get public URL
            const {data: publicUrlData} = supabase
                .storage
                .from('avatars')
                .getPublicUrl(filePath);

            const imageUrl = publicUrlData.publicUrl;

            // Update profile
            const {error} = await supabase.from('profiles').upsert({
                profileId: session?.user?.id,
                avatarUrl: imageUrl,
                username: session?.user?.email,
                profile_name: profileName,
                fullName: session?.user?.identities[0].identity_data.full_name,
            });

            if (error) {
                console.error(error);
                Alert.alert('Error', 'Etwas ist hella schief gelaufen');
            } else {
                setAvatarUrl(imageUrl); // show the uploaded image
            }

        } catch (err) {
            console.error(err);
            Alert.alert('Error', 'Bitte versuche es erneut');
        } finally {
            setLoading(false);
        }
    };


    const pickImage = async () => {
        const {status} = await ImagePicker.requestMediaLibraryPermissionsAsync();

        if (status !== 'granted') {
            return;
        }

        let result = await ImagePicker.launchImageLibraryAsync({
            allowsEditing: true,
            aspect: [4, 4],
            quality: 1,
        });

        if (!result.canceled && result.assets && result.assets.length > 0) {
            setAvatarUrl(result.assets[0].uri);
        }
    };


    const handleNameChange = async () => {
        if (!session?.user?.id || !editedName) return;

        const {error} = await supabase
            .from('profiles')
            .update({profile_name: editedName})
            .eq('profileId', session.user.id)

        if (error) console.error(error);
        else {
            setEditedName(editedName);
            setProfileName(editedName);
            setIsEditingName(false);
        }
    }

    const handleLogout = async () => {
        await supabase.auth.signOut();
        // AuthGate will send you to /login
    };

    const handleReset = async () => {
        if (!session?.user?.id) return;
        const {error} = await supabase
            .from('profiles')
            .update({questionnaire_completed: false})
            .eq('profileId', session.user.id);
        if (error) {
            console.error('Failed to reset questionnaire flag:', error.message);
        } else {
            // send them back into the questionnaire
            router.replace('/questionaire');
        }
    };

    return (
      <CustomImageBackground imageUrl="bgLong">

          <BackButton />
          <View style={styles.container}>
                <Text variant="headlineLarge"
                      style={textStyles.title}>Profil</Text>
                <Text variant="headlineLarge" style={styles.invisText}>_</Text>
            <View style={styles.userDetails}>
                <View style={styles.avatarSection}>
                    <TouchableOpacity onPress={pickImage} disabled={loading}>
                        <View style={styles.imageContainer}>
                            {avatarUrl ? (
                                <Image source={{uri: avatarUrl}} style={styles.avatar}/>
                            ) : (
                                <Text style={styles.avatarText}>No profile picture selected</Text>
                            )}

                            {loading && (
                                <ActivityIndicator size="small" color="#b58763" style={{marginTop: 10}}/>
                            )}
                        </View>
                    </TouchableOpacity>
                </View>
                <View style={styles.userData}>
                    <Text variant="bodyMedium"
                          style={styles.fullName}>{session?.user?.identities[0].identity_data.full_name}</Text>
                    <Text variant="bodyMedium" style={styles.email}>{session?.user?.email}</Text>
                    {
                        isEditingName == false ?
                            <Text onPress={() => {
                                setIsEditingName(true);
                                setEditedName(profileName);
                            }} variant="bodyMedium" style={styles.username}>{profileName}</Text>
                            : <TextInput
                                style={styles.editName}
                                value={editedName}
                                onChangeText={setEditedName}
                                selectionColor="#b58763"
                                outlineColor='#111c2d'
                                activeOutlineColor='#617782'
                                onBlur={handleNameChange}
                            />
                    }
                </View>
            </View>
              <SecondaryButton
                title="Questionaire ändern"
                onPress={handleReset}
              />
              <SecondaryButton
                title="Logout"
                color="#b58763"
                onPress={handleLogout}
                style={{ marginTop: 100 }}
              />
          </View>
      </CustomImageBackground>
    );
}

const styles = StyleSheet.create({
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        width: '90%',
    },
    background: {
        flex: 2,
        width: Dimensions.get('window').width,
        height: Dimensions.get('window').height,
        justifyContent: 'flex-start',
        alignItems: 'center',
        resizeMode: 'cover',
    },
    userDetails: {
        flexDirection: 'row',
        marginTop: 50,
        gap: 10,
    },
    input: {
        alignSelf: 'center',
        marginBottom: 20,
        width: '75%',
        height: 70,
        backgroundColor: '#ecdfd8'
    },
    inputOutline: {
        borderRadius: 20,
        borderWidth: 4,
    },
    invisText: {
        color: 'transparent',
    },
    imageContainer: {
        alignItems: 'center',
        marginBottom: 20,
    },
    avatar: {
        width: 140,
        height: 140,
        borderRadius: 80,
        borderStyle: 'solid',
        borderWidth: 4,
        borderColor: '#111c2d',
        marginBottom: 10,
    },
    avatarText: {
        fontSize: 16,
        color: 'red',
        marginBottom: 10,
    },
    avatarSection: {
        marginTop: 20,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
    },
    userData: {
        gap: 10,
        justifyContent: 'center',
    },
    fullName: {
        fontFamily: 'Roboto',
        fontSize: 20,
        fontWeight: 'bold',
    },
    username: {
        fontFamily: 'serif',
        fontWeight: 'bold',
        fontSize: 18,
        textDecorationLine: 'underline',
    },
    editName: {
        borderStyle: 'solid',
        borderWidth: 3,
        borderColor: '#111c2d',
        backgroundColor: '#ecdfd8',
    },
    email: {
        fontFamily: 'Roboto',
        fontSize: 14,
        fontWeight: 'bold',
    },
    deleteLater: {
        flexDirection: 'row',
        alignItems: 'flex-end',
        justifyContent: 'space-between',
        gap: 20,
    },
    container: {
        flex: 1,
        paddingHorizontal: 32,
    },
});
