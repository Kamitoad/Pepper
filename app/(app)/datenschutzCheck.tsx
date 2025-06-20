// app/datenschutzCheck.tsx
import React, { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Text, Checkbox, Appbar } from 'react-native-paper';
import { useRouter } from 'expo-router';

import CustomImageBackground from '../../src/components/CustomImageBackground';
import BackButton from '../../src/components/Navigation/BackButton';
import SecondaryButton from '../../src/components/SecondaryButton';
import { acceptPrivacyPolicy } from '../../src/components/AuthGate';

export default function DatenschutzCheck() {
  const router = useRouter();
  const [checked, setChecked] = useState(false);

  // navigate to questionnaire only if privacy policy is accepted
  const handleProceed = async () => {
    if (checked) {
      await acceptPrivacyPolicy();
      router.replace('/questionaire');
    }
  };

  return (
    <View style={styles.container}>
      {/* header styled like NutritionPlannerCreate */}
      <Appbar.Header style={styles.header}>
        <BackButton onPress={() => router.back()} />
        <Text style={styles.title}>Datenschutz</Text>
      </Appbar.Header>

      <ScrollView contentContainerStyle={styles.contentContainer}>
        <Text style={styles.h2}>1. Datenschutz auf einen Blick</Text>
        <Text style={styles.h3}>Allgemeine Hinweise</Text>
        <Text style={styles.paragraph}>
          Die folgenden Hinweise geben einen einfachen Überblick darüber, was
          mit Ihren personenbezogenen Daten passiert, wenn Sie diese App nutzen.
        </Text>
        <Text style={styles.paragraph}>
          Personenbezogene Daten sind alle Daten, mit denen Sie persönlich
          identifiziert werden können. Ausführliche Informationen zum Thema
          Datenschutz entnehmen Sie unserer vollständigen Datenschutzerklärung.
        </Text>

        <Text style={styles.h3}>Datenerfassung in der App</Text>
        <Text style={styles.h4}>
          Wer ist verantwortlich für die Datenerfassung?
        </Text>
        <Text style={styles.paragraph}>
          Die Datenverarbeitung erfolgt durch den App-Betreiber. Kontaktdaten
          finden Sie im Abschnitt „Hinweis zur Verantwortlichen Stelle“ unten.
        </Text>
        <Text style={styles.h4}>Wie erfassen wir Ihre Daten?</Text>
        <Text style={styles.paragraph}>
          Wir erheben Daten, die Sie uns mitteilen (z.B. bei Registrierung oder
          im Kontaktformular). Weitere Daten (z.B. Betriebssystem, Uhrzeit des
          Aufrufs) werden automatisch beim Besuch der App erfasst.
        </Text>

        <Text style={styles.h3}>Wofür nutzen wir Ihre Daten?</Text>
        <Text style={styles.paragraph}>
          Ein Teil der Daten wird benötigt, um die App fehlerfrei
          bereitzustellen. Andere Daten helfen uns, Ihr Nutzerverhalten zu
          analysieren und die App zu verbessern. Soweit Verträge über die App
          abgeschlossen werden, nutzen wir Daten zur Vertragsabwicklung.
        </Text>

        <Text style={styles.h3}>Welche Rechte haben Sie?</Text>
        <Text style={styles.paragraph}>
          Sie haben jederzeit das Recht auf Auskunft über Herkunft, Empfänger
          und Zweck Ihrer gespeicherten personenbezogenen Daten. Außerdem können
          Sie Berichtigung, Löschung oder Einschränkung der Verarbeitung
          verlangen. Wenn Sie in die Datenverarbeitung eingewilligt haben,
          können Sie Ihre Einwilligung jederzeit widerrufen.
        </Text>
        <Text style={styles.paragraph}>
          Darüber hinaus steht Ihnen ein Beschwerderecht bei der zuständigen
          Aufsichtsbehörde zu.
        </Text>

        <Text style={styles.h3}>Analyse-Tools und Drittanbieter</Text>
        <Text style={styles.paragraph}>
          Beim Besuch der App kann Ihr Nutzungsverhalten mit Analyse-Tools
          ausgewertet werden. Details dazu finden Sie im Abschnitt
          „Analyse-Tools und Tools von Drittanbietern“ unten.
        </Text>

        <Text style={styles.h2}>2. Hosting</Text>
        <Text style={styles.h3}>Externes Hosting</Text>
        <Text style={styles.paragraph}>
          Diese App wird extern gehostet. Personenbezogene Daten werden auf den
          Servern des Hosters gespeichert.
        </Text>
        <Text style={styles.paragraph}>
          Dazu gehören z.B. IP-Adressen, Meta- und Kommunikationsdaten,
          Vertragsdaten und Zugriffsdaten.
        </Text>
        <Text style={styles.paragraph}>
          Das Hosting erfolgt zur Vertragserfüllung (Art. 6 Abs. 1 lit. b DSGVO)
          und im berechtigten Interesse an einer sicheren Bereitstellung (Art. 6
          Abs. 1 lit. f DSGVO).
        </Text>

        <Text style={styles.h2}>
          3. Allgemeine Hinweise und Pflichtinformationen
        </Text>
        <Text style={styles.h3}>Datenschutz</Text>
        <Text style={styles.paragraph}>
          Die Betreiber dieser App nehmen den Schutz Ihrer persönlichen Daten
          sehr ernst. Wir behandeln Ihre Daten vertraulich und entsprechend
          gesetzlicher Vorschriften.
        </Text>
        <Text style={styles.paragraph}>
          Diese Datenschutzerklärung erklärt, welche Daten wir erheben und wie
          wir sie nutzen.
        </Text>

        <Text style={styles.h3}>Hinweis zur verantwortlichen Stelle</Text>
        <Text style={styles.paragraph}>Pepper GmbH</Text>
        <Text style={styles.paragraph}>Telefon: 123456789</Text>
        <Text style={styles.paragraph}>E-Mail: pepper@gmail.com</Text>
        <Text style={styles.paragraph}>
          Verantwortliche Stelle ist die Person, die über Zwecke und Mittel der
          Verarbeitung entscheidet.
        </Text>

        <Text style={styles.h3}>Speicherdauer</Text>
        <Text style={styles.paragraph}>
          Ihre Daten verbleiben bei uns, bis der Zweck entfällt oder Sie Ihre
          Einwilligung widerrufen bzw. Löschung verlangen.
        </Text>

        <Text style={styles.h3}>Rechtsgrundlagen</Text>
        <Text style={styles.paragraph}>
          Wir verarbeiten Daten auf Grundlage von Art. 6 DSGVO (Vertrag,
          berechtigtes Interesse) und Ihrer Einwilligung nach Art. 6 Abs. 1 lit.
          a DSGVO.
        </Text>

        <Text style={styles.h3}>Empfänger von Daten</Text>
        <Text style={styles.paragraph}>
          Wir geben Daten nur weiter, wenn dies zur Vertragserfüllung, auf
          Grundlage gesetzlicher Verpflichtungen oder unseres berechtigten
          Interesses erforderlich ist.
        </Text>

        <Text style={styles.h3}>Widerruf und Widerspruch</Text>
        <Text style={styles.paragraph}>
          Sie können erteilte Einwilligungen jederzeit widerrufen und der
          Verarbeitung widersprechen, insbesondere bei Direktwerbung.
        </Text>

        <Text style={styles.h3}>Beschwerderecht</Text>
        <Text style={styles.paragraph}>
          Bei Verstößen gegen die DSGVO steht Ihnen ein Beschwerderecht bei
          einer Aufsichtsbehörde zu.
        </Text>

        <Text style={styles.h3}>Datenübertragbarkeit</Text>
        <Text style={styles.paragraph}>
          Sie können Ihre Daten in maschinenlesbarer Form erhalten oder an einen
          anderen Verantwortlichen übermitteln lassen.
        </Text>

        <Text style={styles.h3}>Auskunft, Berichtigung & Löschung</Text>
        <Text style={styles.paragraph}>
          Sie haben das Recht auf Auskunft, Berichtigung oder Löschung Ihrer
          Daten.
        </Text>

        <Text style={styles.h3}>Einschränkung der Verarbeitung</Text>
        <Text style={styles.paragraph}>
          Sie können Einschränkung verlangen, wenn Sie die Richtigkeit
          bestreiten oder Widerspruch eingelegt haben.
        </Text>
        <Text style={styles.listItem}>
          • Wenn Sie die Richtigkeit bestreiten
        </Text>
        <Text style={styles.listItem}>• Bei unrechtmäßiger Verarbeitung</Text>
        <Text style={styles.listItem}>
          • Wenn Daten nicht mehr benötigt werden
        </Text>
        <Text style={styles.listItem}>
          • Während der Abwägung beim Widerspruch
        </Text>

        <Text style={styles.h2}>4. Datenerfassung auf dieser Website</Text>
        <Text style={styles.h3}>Cookies</Text>
        <Text style={styles.paragraph}>
          Unsere App verwendet Cookies. Session-Cookies werden nach Ende Ihres
          Besuchs gelöscht. Permanente Cookies bleiben bis zur Löschung auf
          Ihrem Gerät.
        </Text>
        <Text style={styles.paragraph}>
          Cookies können technisch notwendig sein oder zu Analyse- bzw.
          Werbezwecken dienen.
        </Text>
        <Text style={[styles.paragraph, styles.link]}>
          Quelle: https://www.e-recht24.de
        </Text>
      </ScrollView>

      <View style={styles.checkboxContainer}>
        <Checkbox
          status={checked ? 'checked' : 'unchecked'}
          onPress={() => setChecked(!checked)}
          color="#111c2d" // darker checkmark color
          uncheckedColor="#617782" // accent for unchecked box
        />
        <Text style={styles.checkboxLabel}>
          Ich habe die Datenschutzerklärung gelesen und stimme zu.
        </Text>
      </View>

      <SecondaryButton
        title="Weiter"
        onPress={handleProceed}
        disabled={!checked}
        style={styles.button}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ecdfd8', // entire screen bg
  },
  header: {
    backgroundColor: 'transparent',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  title: {
    color: '#111c2d',
    alignSelf: 'center',
    fontFamily: 'serif',
    fontWeight: 'bold',
    fontSize: 30,
    lineHeight: 36,
    marginLeft: 10,
    marginTop: 30,
  },
  contentContainer: {
    paddingHorizontal: 24,
    paddingBottom: 40,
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
  h4: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#111c2d',
    marginTop: 12,
  },
  paragraph: {
    fontSize: 16,
    lineHeight: 24,
    color: '#333333',
    marginTop: 8,
  },
  checkboxContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 32,
    backgroundColor: 'rgba(236,223,216,0.8)', // light overlay
    padding: 12, // spacing around
    borderRadius: 8, // soft corners
    borderWidth: 2, // outline
    borderColor: '#111c2d', // dark border
    marginLeft: 8,
    marginRight: 8,
  },
  checkboxLabel: {
    fontSize: 16,
    marginLeft: 8,
    color: '#111c2d', // darker text
    fontWeight: 'bold', // emphasize label
  },
  button: {
    marginTop: 12,
    alignSelf: 'center',
    width: '60%',
    marginBottom: 8,
  },
  listItem: {
    fontSize: 16,
    lineHeight: 24,
    color: '#333333',
    marginLeft: 16,
    marginTop: 4,
  },
  link: {
    textDecorationLine: 'underline',
    marginTop: 8,
  },
});
