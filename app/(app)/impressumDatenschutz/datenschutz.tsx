import React from 'react';
import { View, ScrollView, StyleSheet } from 'react-native';
import { Text } from 'react-native-paper';
import { useRouter } from 'expo-router';
import CustomImageBackground from '../../../src/components/CustomImageBackground';
import BackButton from '../../../src/components/Navigation/BackButton';

export default function Datenschutz() {
  const router = useRouter();

  return (
    <CustomImageBackground imageUrl="bgLong">
      <View style={styles.headerContainer}>
        <View style={styles.headerRow}>
          <View style={styles.sideButton}>
            <BackButton onPress={() => router.back()} />
          </View>
          <Text style={styles.screenTitle}>Datenschutzerklärung</Text>
          <View style={styles.sideButton} />
        </View>
      </View>

      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.contentContainer}
      >
        {/* 1. Datenschutz auf einen Blick */}
        <Text style={styles.h2}>1. Datenschutz auf einen Blick</Text>
        <Text style={styles.h3}>Allgemeine Hinweise</Text>
        <Text style={styles.paragraph}>
          Die folgenden Hinweise geben einen einfachen Überblick darüber, was
          mit Ihren personenbezogenen Daten passiert, wenn Sie diese Website
          besuchen.
        </Text>
        <Text style={styles.paragraph}>
          Personenbezogene Daten sind alle Daten, mit denen Sie persönlich
          identifiziert werden können. Ausführliche Informationen zum Thema
          Datenschutz entnehmen Sie unserer unter diesem Text aufgeführten
          Datenschutzerklärung.
        </Text>

        <Text style={styles.h3}>Datenerfassung auf dieser Website</Text>
        <Text style={styles.h4}>
          Wer ist verantwortlich für die Datenerfassung auf dieser Website?
        </Text>
        <Text style={styles.paragraph}>
          Die Datenverarbeitung auf dieser Website erfolgt durch den
          Websitebetreiber. Dessen Kontaktdaten können Sie dem Abschnitt
          „Hinweis zur Verantwortlichen Stelle“ in dieser Datenschutzerklärung
          entnehmen.
        </Text>
        <Text style={styles.h4}>Wie erfassen wir Ihre Daten?</Text>
        <Text style={styles.paragraph}>
          Ihre Daten werden zum einen dadurch erhoben, dass Sie uns diese
          mitteilen.
        </Text>
        <Text style={styles.paragraph}>
          Hierbei kann es sich z. B. um Daten handeln, die Sie in ein
          Kontaktformular eingeben. Andere Daten werden automatisch oder nach
          Ihrer Einwilligung beim Besuch der Website durch unsere IT-Systeme
          erfasst.
        </Text>
        <Text style={styles.paragraph}>
          Das sind vor allem technische Daten (z. B. Internetbrowser,
          Betriebssystem oder Uhrzeit des Seitenaufrufs). Die Erfassung dieser
          Daten erfolgt automatisch, sobald Sie diese Website betreten.
        </Text>
        <Text style={styles.h4}>Wofür nutzen wir Ihre Daten?</Text>
        <Text style={styles.paragraph}>
          Ein Teil der Daten wird erhoben, um eine fehlerfreie Bereitstellung
          der Website zu gewährleisten. Andere Daten können zur Analyse Ihres
          Nutzerverhaltens verwendet werden. Sofern über die Website Verträge
          geschlossen oder angebahnt werden können, werden die übermittelten
          Daten auch für Vertragsangebote, Bestellungen oder sonstige
          Auftragsanfragen verarbeitet.
        </Text>
        <Text style={styles.h4}>
          Welche Rechte haben Sie bezüglich Ihrer Daten?
        </Text>
        <Text style={styles.paragraph}>
          Sie haben jederzeit das Recht, unentgeltlich Auskunft über Herkunft,
          Empfänger und Zweck Ihrer gespeicherten personenbezogenen Daten zu
          erhalten.
        </Text>
        <Text style={styles.paragraph}>
          Sie haben außerdem ein Recht, die Berichtigung oder Löschung dieser
          Daten zu verlangen. Wenn Sie eine Einwilligung zur Datenverarbeitung
          erteilt haben, können Sie diese Einwilligung jederzeit für die Zukunft
          widerrufen.
        </Text>
        <Text style={styles.paragraph}>
          Außerdem haben Sie das Recht, unter bestimmten Umständen die
          Einschränkung der Verarbeitung Ihrer personenbezogenen Daten zu
          verlangen.
        </Text>
        <Text style={styles.paragraph}>
          Des Weiteren steht Ihnen ein Beschwerderecht bei der zuständigen
          Aufsichtsbehörde zu. Hierzu sowie zu weiteren Fragen zum Thema
          Datenschutz können Sie sich jederzeit an uns wenden.
        </Text>

        <Text style={styles.h3}>
          Analyse-Tools und Tools von Drittanbietern
        </Text>
        <Text style={styles.paragraph}>
          Beim Besuch dieser Website kann Ihr Surf‑Verhalten statistisch
          ausgewertet werden. Das geschieht vor allem mit sogenannten
          Analyseprogrammen.
        </Text>
        <Text style={styles.paragraph}>
          Detaillierte Informationen zu diesen Analyseprogrammen finden Sie in
          der folgenden Datenschutzerklärung.
        </Text>

        {/* 2. Hosting */}
        <Text style={styles.h2}>2. Hosting</Text>
        <Text style={styles.h3}>Externes Hosting</Text>
        <Text style={styles.paragraph}>
          Diese Website wird extern gehostet. Die personenbezogenen Daten, die
          auf dieser Website erfasst werden, werden auf den Servern des Hosters
          gespeichert.
        </Text>
        <Text style={styles.paragraph}>
          Hierbei kann es sich u. a. um IP‑Adressen, Kontaktanfragen, Meta‑ und
          Kommunikationsdaten, Vertragsdaten, Kontaktdaten, Namen,
          Websitezugriffe und sonstige Daten handeln.
        </Text>
        <Text style={styles.paragraph}>
          Das externe Hosting erfolgt zum Zwecke der Vertragserfüllung gegenüber
          unseren potenziellen und bestehenden Kunden (Art. 6 Abs. 1 lit. b
          DSGVO) und im Interesse einer sicheren, schnellen und effizienten
          Bereitstellung unseres Online‑Angebots (Art. 6 Abs. 1 lit. f DSGVO).
        </Text>

        {/* 3. Allgemeine Hinweise und Pflichtinformationen */}
        <Text style={styles.h2}>
          3. Allgemeine Hinweise und Pflichtinformationen
        </Text>
        <Text style={styles.h3}>Datenschutz</Text>
        <Text style={styles.paragraph}>
          Die Betreiber dieser Seiten nehmen den Schutz Ihrer persönlichen Daten
          sehr ernst. Wir behandeln Ihre personenbezogenen Daten vertraulich und
          entsprechend den gesetzlichen Vorschriften sowie dieser
          Datenschutzerklärung.
        </Text>
        <Text style={styles.paragraph}>
          Wenn Sie diese Website benutzen, werden verschiedene personenbezogene
          Daten erhoben. Diese Datenschutzerklärung erläutert, welche Daten wir
          erheben und wofür wir sie nutzen.
        </Text>
        <Text style={styles.h3}>Hinweis zur verantwortlichen Stelle</Text>
        <Text style={styles.paragraph}>Pepper GmbH</Text>
        <Text style={styles.paragraph}>Telefon: 123456789</Text>
        <Text style={styles.paragraph}>E‑Mail: pepper@gmail.com</Text>
        <Text style={styles.paragraph}>
          Verantwortliche Stelle ist die Person, die über Zwecke und Mittel der
          Verarbeitung personenbezogener Daten entscheidet.
        </Text>
        <Text style={styles.h3}>Speicherdauer</Text>
        <Text style={styles.paragraph}>
          Ihre personenbezogenen Daten verbleiben bei uns, bis der Zweck für die
          Verarbeitung entfällt oder Sie Ihre Einwilligung widerrufen bzw. ein
          Löschersuchen geltend machen.
        </Text>
        <Text style={styles.h3}>
          Allgemeine Hinweise zu den Rechtsgrundlagen
        </Text>
        <Text style={styles.paragraph}>
          Wir verarbeiten Daten auf Grundlage von Art. 6 DSGVO (z. B.
          Vertragserfüllung, berechtigtes Interesse) sowie aufgrund Ihrer
          Einwilligung nach Art. 6 Abs. 1 lit. a DSGVO.
        </Text>
        <Text style={styles.h3}>Empfänger von personenbezogenen Daten</Text>
        <Text style={styles.paragraph}>
          Wir geben Daten nur weiter, wenn dies zur Vertragserfüllung, auf
          Grundlage gesetzlicher Verpflichtungen oder unseres berechtigten
          Interesses erforderlich ist.
        </Text>
        <Text style={styles.h3}>Widerruf Ihrer Einwilligung</Text>
        <Text style={styles.paragraph}>
          Sie können eine erteilte Einwilligung jederzeit für die Zukunft
          widerrufen.
        </Text>
        <Text style={styles.h3}>Widerspruchsrecht</Text>
        <Text style={styles.paragraph}>
          Sie können der Verarbeitung Ihrer Daten widersprechen, wenn diese auf
          Art. 6 Abs. 1 lit. e/f DSGVO beruht oder zu Direktwerbung dient.
        </Text>
        <Text style={styles.h3}>Beschwerderecht</Text>
        <Text style={styles.paragraph}>
          Bei Verstößen gegen die DSGVO steht Ihnen ein Beschwerderecht bei
          einer Aufsichtsbehörde zu.
        </Text>
        <Text style={styles.h3}>Recht auf Datenübertragbarkeit</Text>
        <Text style={styles.paragraph}>
          Sie können Ihre Daten in einem maschinenlesbaren Format erhalten oder
          an einen anderen Verantwortlichen übermitteln lassen.
        </Text>
        <Text style={styles.h3}>Auskunft, Berichtigung und Löschung</Text>
        <Text style={styles.paragraph}>
          Sie haben das Recht auf Auskunft über Ihre Daten sowie auf
          Berichtigung oder Löschung.
        </Text>
        <Text style={styles.h3}>Recht auf Einschränkung der Verarbeitung</Text>
        <Text style={styles.paragraph}>
          Sie können die Einschränkung der Verarbeitung verlangen, wenn Sie die
          Richtigkeit der Daten bestreiten oder Widerspruch eingelegt haben.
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

        {/* 4. Datenerfassung auf dieser Website */}
        <Text style={styles.h2}>4. Datenerfassung auf dieser Website</Text>
        <Text style={styles.h3}>Cookies</Text>
        <Text style={styles.paragraph}>
          Unsere Seiten verwenden Cookies. Session-Cookies werden nach Ende
          Ihres Besuchs gelöscht. Permanente Cookies bleiben bis zur Löschung
          auf Ihrem Gerät.
        </Text>
        <Text style={styles.paragraph}>
          Cookies können technisch notwendig sein oder zur Analyse bzw.
          Werbezwecken dienen.
        </Text>
        <Text style={styles.paragraph}>
          Sie können Ihren Browser anpassen, um über Cookies informiert zu
          werden oder diese abzulehnen.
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
  h4: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#111c2d',
    marginTop: 12,
  },
  paragraph: {
    fontSize: 16,
    color: '#333333',
    lineHeight: 24,
    marginTop: 8,
  },
  listItem: {
    fontSize: 16,
    color: '#333333',
    lineHeight: 24,
    marginLeft: 16,
    marginTop: 4,
  },
  link: {
    color: '#617782',
    textDecorationLine: 'underline',
  },
});
