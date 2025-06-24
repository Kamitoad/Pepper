import React, { useState, useEffect } from 'react';
import {
  View,
  ImageBackground,
  Image,
  StyleSheet,
  Alert,
  Dimensions,
  ScrollView,
  Keyboard,
} from 'react-native';
import { TextInput, Text } from 'react-native-paper';
import * as ImagePicker from 'expo-image-picker';
import { supabase } from '../../src/utils/supabase';
import { useRouter } from 'expo-router';
import SecondaryButton from '../../src/components/SecondaryButton';
import AnimatedPrimaryButton from '../../src/components/PrimaryButton';
import { textStyles } from '../../src/styles/fontStyles';
import * as FileSystem from 'expo-file-system';
import { Buffer } from 'buffer';

export default function CompleteProfile() {
  const [ProfileName, setProfileName] = useState('');
  const [avatarUrl, setAvatarUrl] = useState(null);
  const [loading, setLoading] = useState(false);
  const [keyboardStatus, setKeyboardStatus] = useState('Keyboard Hidden');
  const router = useRouter();

  useEffect(() => {
    const showSubscription = Keyboard.addListener('keyboardDidShow', () => {
      setKeyboardStatus('Keyboard Shown');
    });
    const hideSubscription = Keyboard.addListener('keyboardDidHide', () => {
      setKeyboardStatus('Keyboard Hidden');
    });

    return () => {
      showSubscription.remove();
      hideSubscription.remove();
    };
  }, []);

  useEffect(() => {
    const fetchUserData = async () => {
      const {
        data: { user },
        error,
      } = await supabase.auth.getUser();

      if (error) {
        console.error('Failed to get user:', error);
        return;
      }

      const googleAvatar = user?.user_metadata?.avatar_url;
      if (googleAvatar) {
        setAvatarUrl(googleAvatar);
      }
    };

    fetchUserData();
  }, []);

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
    }
  };

  const saveProfile = async () => {
    if (!ProfileName || !avatarUrl) {
      Alert.alert('Bitte gib einen Nutzernamen ein.');
      return;
    }

    setLoading(true);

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

      const response = await fetch(uploadUri);
      const blob = await response.blob();

      /*const { data, error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(filePath, blob, {
          cacheControl: '3600',
          upsert: true,
        });

      if (uploadError) {
        console.error(uploadError);
        Alert.alert('Error', 'Beim Hochladen des Bilds ging etwas schief.');
        setLoading(false);
        return;
      }*/
      await uploadAvatar(uploadUri, filePath);

      const { data: publicUrlData } = supabase.storage
        .from('avatars')
        .getPublicUrl(filePath);

      const imageUrl = publicUrlData.publicUrl;
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      const { error } = await supabase.from('profiles').upsert({
        profile_id: user.id,
        username: user.email,
        full_name: user.identities[0].identity_data.full_name,
        profile_name: ProfileName,
        avatar_url: imageUrl,
        profile_completed: true,
      });

      if (error) {
        // handle duplicate username (unique constraint violation)
        if (error.code === '23505') {
          Alert.alert(
            'Error',
            'Benutzername ist schon vergeben. Bitte wähle einen anderen',
          );
        } else {
          console.error('[saveProfile]', error);
          Alert.alert('Error', 'Etwas ist hella schief gelaufen');
        }
      } else {
        router.replace('/questionaire');
      }
    } catch (err) {
      console.error(err);
      Alert.alert('Error', 'Bitte versuche es erneut');
    } finally {
      setLoading(false);
    }
  };

  async function uploadAvatar(uploadUri, filePath) {
    const base64 = await FileSystem.readAsStringAsync(uploadUri, {
      encoding: FileSystem.EncodingType.Base64,
    });

    const binary = Buffer.from(base64, 'base64');

    const { data, error: uploadError } = await supabase.storage
      .from('avatars')
      .upload(filePath, binary, {
        //contentType: 'image/jpeg',
        cacheControl: '3600',
        upsert: true,
      });

    if (uploadError) throw uploadError;

    return data;
  }

  return (
    <ImageBackground
      source={require('../../src/assets/bgLong.png')}
      style={styles.background}
    >
      <ScrollView style={styles.container}>
        <Text variant="headlineMedium" style={textStyles.title}>
          Registrieren
        </Text>
        <Text variant="headlineSmall" style={textStyles.subtitle}>
          mit Google
        </Text>
        <View style={styles.avatarSection}>
          <View style={styles.imageContainer}>
            <Image
              source={
                avatarUrl
                  ? { uri: avatarUrl }
                  : require('../../src/assets/pbPlaceholder.png')
              }
              style={styles.avatar}
            />
          </View>
          <View style={styles.buttonArea}>
            <SecondaryButton title="Profilbild ändern" onPress={pickImage} />
          </View>
        </View>
        <TextInput
          value={ProfileName}
          placeholder="Nutzername"
          onSubmitEditing={Keyboard.dismiss}
          onBlur={Keyboard.dismiss}
          onChangeText={setProfileName}
          style={styles.input}
          mode="outlined"
          selectionColor="#b58763"
          outlineColor="#111c2d"
          activeOutlineColor="#617782"
          contentStyle={{ paddingLeft: 12, fontWeight: 'bold' }}
          outlineStyle={styles.inputOutline}
          left={
            <TextInput.Icon
              icon="account"
              color="#111c2d"
              size={58}
              style={{
                backgroundColor: '#b58763',
                borderStyle: 'solid',
                borderWidth: 4,
                borderColor: '#111c2d',
                borderRadius: 20,
              }}
            />
          }
        />
        <AnimatedPrimaryButton
          title={loading ? 'Speichert...' : 'Speichern!'}
          onPress={saveProfile}
          disabled={loading}
        />
      </ScrollView>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  background: {
    flex: 1,
    width: Dimensions.get('window').width,
    height: Dimensions.get('window').height,
    justifyContent: 'flex-start',
    alignItems: 'center',
    resizeMode: 'cover',
  },
  container: {
    width: '100%',
    maxWidth: 400,
    padding: 20,
    marginTop: 30,
  },
  input: {
    alignSelf: 'center',
    marginBottom: 30,
    width: '75%',
    height: 70,
    backgroundColor: '#ecdfd8',
  },
  inputOutline: {
    borderRadius: 20,
    borderWidth: 4,
  },
  imageContainer: {
    alignItems: 'center',
    marginBottom: 20,
  },
  avatarSection: {
    padding: 10,
    marginTop: 40,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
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
  buttonArea: {
    width: '75%',
    alignSelf: 'center',
    justifyContent: 'center',
  },
});
