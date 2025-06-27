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
      <BackButton onPress={() => router.back()} />
      <Text style={styles.title}>Impressum</Text>

      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.contentContainer}
      >
        <Text style={styles.paragraph}>
          {'Pepper\n' + 'Pepperstraße 12\n' + '12345 Pepperstadt'}
        </Text>
        <Text style={styles.h3}>Vertreten durch:</Text>
        <Text style={styles.paragraph}>
          {'Fabian Fimmen\n' +
            'Nico Hofmann\n' +
            'Chasan Moustafa\n' +
            'Leon Sauer'}
        </Text>

        <Text style={styles.h2}>Kontakt</Text>
        <Text style={styles.paragraph}>
          E-Mail: pepperustesterus1@gmail.com
        </Text>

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
  title: {
    color: '#111c2d',
    alignSelf: 'center',
    fontFamily: 'serif',
    fontWeight: 'bold',
    fontSize: 30,
    lineHeight: 36,
    marginTop: 28,
    marginLeft: 10,
  },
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
    marginTop: 20,
    flex: 1,
    paddingHorizontal: 32,
  },
  contentContainer: {
    backgroundColor: '#f8f9fa',
    paddingBottom: 20,
    paddingTop: 20,
    paddingHorizontal: 10,
    borderRadius: 20,
    borderWidth: 3,
    borderColor: '#111c2d',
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
