import React from 'react';
import { View, ScrollView, StyleSheet } from 'react-native';
import { Text } from 'react-native-paper';
import { useRouter } from 'expo-router';
import CustomImageBackground from '../../../src/components/CustomImageBackground';
import BackButton from '../../../src/components/Navigation/BackButton';

export default function Impressum() {
  const router = useRouter();

  return (
    <CustomImageBackground imageUrl="bgLong">
      <View style={styles.headerContainer}>
        <View style={styles.headerRow}>
          <View style={styles.sideButton}>
            <BackButton onPress={() => router.back()} />
          </View>
          <Text style={styles.screenTitle}>Impressum</Text>
          <View style={styles.sideButton} />
        </View>
      </View>

      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.contentContainer}
      >
        <Text style={styles.paragraph}>
          {'Pepper\npepper straße\n123456 Pepperstadt'}
        </Text>
        <Text style={styles.h3}>Vertreten durch:</Text>
        <Text style={styles.paragraph}>
          [Vor- und Nachnamen der vertretungsberechtigten Personen]
        </Text>

        <Text style={styles.h2}>Kontakt</Text>
        <Text style={styles.paragraph}>Telefon: [Telefonnummer]</Text>
        <Text style={styles.paragraph}>E-Mail: pepper@gmail.com</Text>

        <Text style={styles.h2}>
          Verbraucherstreitbeilegung/Universalschlichtungsstelle
        </Text>
        <Text style={styles.paragraph}>
          Wir sind nicht bereit oder verpflichtet, an Streitbeilegungsverfahren
          vor einer Verbraucherschlichtungsstelle teilzunehmen.
        </Text>

        <Text style={[styles.paragraph, styles.link]}>
          Quelle: https://www.e-recht24.de
        </Text>
      </ScrollView>
    </CustomImageBackground>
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
    height: 60,
  },
  sideButton: {
    width: 50,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  screenTitle: {
    fontSize: 26,
    fontWeight: 'bold',
    color: '#111c2d',
    textAlign: 'center',
  },
  container: {
    flex: 1,
    paddingHorizontal: 32,
  },
  contentContainer: {
    paddingBottom: 80,
    paddingTop: 20,
  },
  h2: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#111c2d',
    marginTop: 20,
  },
  h3: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111c2d',
    marginTop: 16,
  },
  paragraph: {
    fontSize: 16,
    color: '#333333',
    lineHeight: 24,
    marginTop: 8,
  },
  link: {
    color: '#617782',
    textDecorationLine: 'underline',
    marginTop: 20,
  },
});
