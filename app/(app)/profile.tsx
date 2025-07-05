import {
  View,
  StyleSheet,
  ActivityIndicator,
  Keyboard,
  TouchableOpacity,
  Image,
} from 'react-native';
import { Text, TextInput } from 'react-native-paper';
import SecondaryButton from '../../src/components/SecondaryButton';
import { textStyles } from '../../src/styles/fontStyles';
import { useAuth } from '../../src/services/Auth';
import { useRouter } from 'expo-router';
import { supabase } from '../../src/utils/supabase';
import React, { useEffect, useState } from 'react';
import * as ImagePicker from 'expo-image-picker';
import * as FileSystem from 'expo-file-system';
import CustomImageBackground from '../../src/components/CustomImageBackground';
import BackButton from '../../src/components/Navigation/BackButton';
import CurrencyDisplay from '../../src/components/CurrencyDisplay';
import LoadingScreen from '../../src/components/LoadingScreen';
import ContextBarButton from '../../src/components/ContextBarButton';
import ErrorModal from '../../src/components/ErrorModal';

export default function Profile() {
  const [avatarUrl, setAvatarUrl] = useState(null);
  const [profileName, setProfileName] = useState<string | null>(null);
  const [editedName, setEditedName] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [editMode, setEditMode] = useState<boolean>(false);
  const [errorVisible, setErrorVisible] = useState(false);
  const [errorMsg, setErrorMsg] = useState('Etwas ist schiefgelaufen.');
  const router = useRouter();
  const { session } = useAuth();

  useEffect(() => {
    const timer = setTimeout(() => {
      setLoading(false);
    }, 2000);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    const fetchProfileName = async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select('profile_name')
        .eq('profile_id', session.user.id)
        .single();

      if (error) console.error(error);
      else {
        setProfileName(data.profile_name);
      }
    };

    const fetchUserData = async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select('avatar_url')
        .eq('profile_id', session.user.id)
        .single();

      if (error) {
        console.error('Failed to get user:', error);
        return;
      }

      setAvatarUrl(data.avatar_url);
    };

    fetchProfileName();
    fetchUserData();
  }, []);

  useEffect(() => {
    if (avatarUrl?.startsWith('file://')) {
      saveProfile();
    }
  }, [avatarUrl]);

  const saveProfile = async () => {
    try {
      let uploadUri = avatarUrl;

      if (!uploadUri.startsWith('file://')) {
        const downloadResumable = FileSystem.createDownloadResumable(
          uploadUri,
          FileSystem.documentDirectory + 'tempAvatar.jpg',
        );
        const { uri } = await downloadResumable.downloadAsync();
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

      const { data, error: uploadError } = await supabase.storage
        .from('avatars')
        // @ts-ignore
        .upload(filePath, file, {
          cacheControl: '3600',
          upsert: true,
        });

      if (uploadError) {
        console.error(uploadError);
        setErrorMsg('Beim hochladen des Bilds lief etwas schief.');
        setErrorVisible(true);
        return;
      }

      // Get public URL
      const { data: publicUrlData } = supabase.storage
        .from('avatars')
        .getPublicUrl(filePath);

      const imageUrl = publicUrlData.publicUrl;

      // Update profile
      const { error } = await supabase.from('profiles').upsert({
        profile_id: session?.user?.id,
        avatar_url: imageUrl,
        username: session?.user?.email,
        profile_name: profileName,
        full_name: session?.user?.identities[0].identity_data.full_name,
      });

      if (error) {
        setErrorMsg('Beim Server ist etwas sehr schief gelaufen');
        setErrorVisible(true);
      } else {
        setAvatarUrl(imageUrl); // show the uploaded image
        setLoading(false);
      }
    } catch (err) {
      setErrorMsg('Bitte versuche es erneut.');
      setErrorVisible(true);
    }
  };

  const pickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();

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
      enableEditMode();
    }
  };

  const handleNameChange = async () => {
    if (!session?.user?.id || !editedName) return;

    const { error } = await supabase
      .from('profiles')
      .update({ profile_name: editedName })
      .eq('profile_id', session.user.id);

    if (error) console.error(error);
    else {
      setEditedName(editedName);
      setProfileName(editedName);
      setEditMode(false);
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
  };

  const handleReset = async () => {
    if (!session?.user?.id) return;
    const { error } = await supabase
      .from('profiles')
      .update({ questionnaire_completed: false })
      .eq('profile_id', session.user.id);
    if (error) {
      console.error('Failed to reset questionnaire flag:', error.message);
    } else {
      router.replace('/questionaire');
    }
  };

  const enableEditMode = () => {
    setEditMode(!editMode);
    console.log(editedName);
    setEditedName(profileName);
    if (editMode === false) setEditedName('');
  };

  return (
    <>
      {loading ? (
        <CustomImageBackground imageUrl="bgLong">
          <LoadingScreen />
        </CustomImageBackground>
      ) : (
        <CustomImageBackground imageUrl="bgLong">
          <View style={styles.headerContainer}>
            <View style={styles.headerRow}>
              <View style={styles.sideButton}>
                <BackButton
                  onPress={editMode ? () => setEditMode(false) : undefined}
                />
              </View>

              <Text style={textStyles.title}>Profil</Text>

              <View style={styles.sideButton}>
                <ContextBarButton
                  icon={'pen'}
                  iconColor={'black'}
                  onPress={enableEditMode}
                  testID="edit-button"
                />
              </View>
            </View>
          </View>
          <View style={styles.container}>
            <View style={styles.userDetails}>
              <View style={styles.avatarSection}>
                {editMode ? (
                  <TouchableOpacity
                    onPress={pickImage}
                    disabled={loading}
                    testID="pick-image-button"
                  >
                    <View style={styles.imageContainer}>
                      <Image
                        source={require('../../src/assets/pbPlaceholder.png')}
                        style={styles.avatar}
                      />
                      {loading && (
                        <ActivityIndicator
                          size="small"
                          color="#b58763"
                          style={{ marginTop: 10 }}
                        />
                      )}
                    </View>
                  </TouchableOpacity>
                ) : (
                  <View style={styles.imageContainer}>
                    <Image
                      source={
                        avatarUrl
                          ? { uri: avatarUrl }
                          : require('../../src/assets/pbPlaceholder.png')
                      }
                      style={styles.avatar}
                    />
                    {loading && (
                      <ActivityIndicator
                        size="small"
                        color="#b58763"
                        style={{ marginTop: 10 }}
                      />
                    )}
                  </View>
                )}
              </View>
              <View style={styles.userData}>
                <Text
                  variant="bodyMedium"
                  style={styles.fullName}
                  numberOfLines={1}
                  ellipsizeMode="tail"
                >
                  {session?.user?.identities[0].identity_data.full_name}
                </Text>
                <Text
                  variant="bodyMedium"
                  style={styles.email}
                  numberOfLines={1}
                  ellipsizeMode="tail"
                >
                  {session?.user?.email}
                </Text>

                {!editMode ? (
                  <Text
                    variant="bodyMedium"
                    style={styles.username}
                    numberOfLines={1}
                    ellipsizeMode="tail"
                  >
                    {profileName}
                  </Text>
                ) : (
                  <TextInput
                    style={styles.editName}
                    value={profileName}
                    numberOfLines={1}
                    // ellipsizeMode="tail"
                  />
                )}

                <CurrencyDisplay
                  currencyId={1}
                  style={{ alignItems: 'flex-start' }}
                />
                <CurrencyDisplay
                  currencyId={2}
                  style={{ alignItems: 'flex-start' }}
                />
              </View>
            </View>
            <View style={styles.profileButtons}>
              <SecondaryButton
                title="Kennenlernbogen ändern"
                onPress={handleReset}
              />
              <SecondaryButton
                title="Logout"
                color="#b58763"
                onPress={handleLogout}
              />
              <ErrorModal
                visible={errorVisible}
                onClose={() => setErrorVisible(false)}
                message={errorMsg}
              />
            </View>
            <View style={styles.footerLinks}>
              <TouchableOpacity
                onPress={() => router.push('/impressumDatenschutz/datenschutz')}
              >
                <Text style={styles.footerLinkText}>Datenschutz</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => router.push('/impressumDatenschutz/impressum')}
              >
                <Text style={styles.footerLinkText}>Impressum</Text>
              </TouchableOpacity>
            </View>
          </View>
        </CustomImageBackground>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  headerContainer: {
    paddingHorizontal: 16,
    paddingTop: 20,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    position: 'relative',
    height: 60,
  },
  sideButton: {
    width: 50,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    position: 'absolute',
    left: 0,
    right: 0,
    textAlign: 'center',
    fontSize: 26,
    fontWeight: 'bold',
    color: '#111c2d',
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
    backgroundColor: '#ecdfd8',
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
    borderWidth: 5,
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
    flex: 1,
    flexShrink: 1,
  },
  fullName: {
    fontFamily: 'Roboto',
    fontSize: 20,
    fontWeight: 'bold',
    flexShrink: 1,
  },
  username: {
    fontFamily: 'serif',
    fontWeight: 'bold',
    color: '#111c2d',
    fontSize: 18,
    lineHeight: 24,
    flexShrink: 1,
  },
  editName: {
    borderStyle: 'solid',
    borderWidth: 3,
    borderColor: '#111c2d',
    backgroundColor: '#ecdfd8',
    flexShrink: 1,
  },
  email: {
    fontFamily: 'Roboto',
    fontSize: 16,
    fontWeight: 'bold',
    flexShrink: 1,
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
  profileButtons: {
    marginTop: 20,
    flexDirection: 'column',
    gap: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footerLinks: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderWidth: 3,
    borderColor: '#111c2d',
    marginTop: 40,
    paddingVertical: 20,
    backgroundColor: '#ecdfd8cc',
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 30,
  },
  footerLinkText: {
    textDecorationLine: 'underline',
    color: '#000000',
  },
});
