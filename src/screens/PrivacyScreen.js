import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, Text, View } from 'react-native';

import ScreenContainer from '../components/ScreenContainer';
import SectionTitle from '../components/SectionTitle';
import { colors, heroGradient, radius } from '../theme';

const SECTIONS = [
  {
    icon: 'person-circle-outline',
    title: 'Cosa salviamo',
    points: [
      'Lo username che scegli e la password, salvata solo come hash.',
      'Risposte corrette e sbagliate, punti, combo e sessioni completate.',
      'Statistiche per categoria e per canale, utili al tuo report personale.',
    ],
  },
  {
    icon: 'close-circle-outline',
    title: 'Cosa non salviamo',
    points: [
      'Nome, cognome, email, numero di telefono o data di nascita.',
      'I testi dei messaggi e il contenuto delle conversazioni.',
      'Contatti, posizione, foto o qualsiasi dato del dispositivo.',
    ],
  },
  {
    icon: 'stats-chart-outline',
    title: 'Il tuo report personale',
    points: [
      'Ogni account vede soltanto le proprie statistiche, mai quelle di altri.',
      'La scuola non riceve il tuo report individuale: è uno spazio tuo.',
      'Il CSV contiene solo i tuoi dati e può essere esportato quando vuoi.',
    ],
  },
];

export default function PrivacyScreen() {
  return (
    <ScreenContainer>
      <Text style={styles.kicker}>PRIVACY</Text>
      <Text style={styles.title}>I tuoi dati, spiegati semplici.</Text>
      <Text style={styles.lead}>
        SafeClick è pensata per studenti e studentesse, anche minorenni. Per questo l’account è
        anonimo: chiediamo solo uno username e una password, mai nome, email o telefono.
      </Text>

      <LinearGradient
        colors={heroGradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.hero}
      >
        <View style={styles.heroOrb} />
        <View style={styles.heroIcon}>
          <Ionicons name="shield-checkmark" size={26} color={colors.white} />
        </View>
        <Text style={styles.heroTitle}>Privacy by design</Text>
        <Text style={styles.heroText}>
          Non sappiamo chi sei e non ci serve saperlo. L’account serve solo a tenere separati i tuoi
          progressi da quelli degli altri.
        </Text>
        <View style={styles.heroBadges}>
          <Pill icon="person-off-outline" text="Nessun nome" />
          <Pill icon="key-outline" text="Password hashata" />
          <Pill icon="person-circle-outline" text="Solo i tuoi dati" />
        </View>
      </LinearGradient>

      {SECTIONS.map((section) => (
        <View key={section.title} style={styles.card}>
          <View style={styles.cardTop}>
            <View style={styles.cardIcon}>
              <Ionicons name={section.icon} size={18} color={colors.primary} />
            </View>
            <Text style={styles.cardTitle}>{section.title}</Text>
          </View>
          {section.points.map((point) => (
            <View key={point} style={styles.point}>
              <Ionicons name="ellipse" size={6} color={colors.primary} style={styles.bullet} />
              <Text style={styles.pointText}>{point}</Text>
            </View>
          ))}
        </View>
      ))}

      <SectionTitle title="Minorenni" subtitle="Una nota pensata per la scuola" />
      <View style={styles.card}>
        <Text style={styles.paragraph}>
          SafeClick non richiede dati anagrafici e non invia nulla a servizi esterni. Username,
          password e progressi restano nel database SQL del progetto e possono essere cancellati in
          qualsiasi momento dalla schermata Profilo con “Elimina account e dati”.
        </Text>
        <Text style={styles.paragraph}>
          Scegli uno username che non contenga nome, cognome o iniziali di persone: meglio un
          nickname come <Text style={styles.inline}>atleta_3a</Text>. Non inserire mai dati veri
          nei messaggi o nel profilo.
        </Text>
        <Text style={styles.paragraph}>
          Il report è personale: nessun altro studente vede i tuoi risultati. Se l’attività è
          svolta in classe, l’insegnante può chiederti di mostrare il tuo report, ma non riceve un
          accesso automatico ai tuoi dati.
        </Text>
      </View>

      <SectionTitle title="Le tue scelte" subtitle="Controllo totale, sempre" />
      <View style={styles.card}>
        <Choice
          icon="log-out-outline"
          title="Esci quando vuoi"
          text="Dal Profilo puoi chiudere la sessione: il token locale viene rimosso e per rientrare serve la password."
        />
        <Choice
          icon="trash-outline"
          title="Elimina account e dati"
          text="Dal Profilo puoi cancellare definitivamente account, progressi e cronologia. L’operazione non si può annullare."
          last
        />
      </View>

      <Text style={styles.footer}>
        SafeClick è un prototipo didattico per Innovation Week. Non sostituisce le indicazioni
        ufficiali di sicurezza della tua scuola o della Polizia Postale.
      </Text>
    </ScreenContainer>
  );
}

function Pill({ icon, text }) {
  return (
    <View style={styles.pill}>
      <Ionicons name={icon} size={12} color={colors.white} />
      <Text style={styles.pillText}>{text}</Text>
    </View>
  );
}

function Choice({ icon, title, text, last }) {
  return (
    <View style={[styles.choice, !last && styles.choiceBorder]}>
      <View style={styles.choiceIcon}>
        <Ionicons name={icon} size={17} color={colors.primary} />
      </View>
      <View style={styles.choiceTexts}>
        <Text style={styles.choiceTitle}>{title}</Text>
        <Text style={styles.choiceText}>{text}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  kicker: {
    color: colors.primary,
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1.6,
  },
  title: {
    color: colors.text,
    fontSize: 29,
    fontWeight: '900',
    letterSpacing: -0.8,
    marginTop: 6,
  },
  lead: {
    color: colors.textMuted,
    fontSize: 13,
    lineHeight: 20,
    marginTop: 7,
    maxWidth: 640,
  },
  hero: {
    borderColor: 'rgba(255, 255, 255, 0.22)',
    borderRadius: radius.xl,
    borderWidth: 1,
    marginTop: 18,
    overflow: 'hidden',
    padding: 18,
  },
  heroOrb: {
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: radius.pill,
    height: 170,
    position: 'absolute',
    right: -50,
    top: -70,
    width: 170,
  },
  heroIcon: {
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
    borderColor: 'rgba(255, 255, 255, 0.32)',
    borderRadius: radius.lg,
    borderWidth: 1,
    height: 50,
    justifyContent: 'center',
    width: 50,
  },
  heroTitle: {
    color: colors.white,
    fontSize: 22,
    fontWeight: '900',
    letterSpacing: -0.5,
    marginTop: 13,
  },
  heroText: {
    color: 'rgba(255, 255, 255, 0.8)',
    fontSize: 12,
    lineHeight: 18,
    marginTop: 6,
    maxWidth: 560,
  },
  heroBadges: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
    marginTop: 14,
  },
  pill: {
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
    borderRadius: radius.pill,
    flexDirection: 'row',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
  pillText: {
    color: 'rgba(255, 255, 255, 0.85)',
    fontSize: 9,
    fontWeight: '700',
  },
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radius.lg,
    borderWidth: 1,
    marginTop: 12,
    padding: 15,
  },
  cardTop: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 10,
    marginBottom: 10,
  },
  cardIcon: {
    alignItems: 'center',
    backgroundColor: colors.primarySoft,
    borderRadius: radius.md,
    height: 36,
    justifyContent: 'center',
    width: 36,
  },
  cardTitle: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '900',
  },
  point: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    gap: 8,
    marginTop: 6,
  },
  bullet: {
    marginTop: 6,
  },
  pointText: {
    color: colors.textMuted,
    flex: 1,
    fontSize: 12,
    lineHeight: 18,
  },
  paragraph: {
    color: colors.textMuted,
    fontSize: 12,
    lineHeight: 19,
    marginTop: 8,
  },
  inline: {
    color: colors.primary,
    fontWeight: '800',
  },
  choice: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    gap: 10,
    paddingVertical: 11,
  },
  choiceBorder: {
    borderBottomColor: colors.border,
    borderBottomWidth: 1,
  },
  choiceIcon: {
    alignItems: 'center',
    backgroundColor: colors.primarySoft,
    borderRadius: radius.md,
    height: 34,
    justifyContent: 'center',
    width: 34,
  },
  choiceTexts: {
    flex: 1,
  },
  choiceTitle: {
    color: colors.text,
    fontSize: 12,
    fontWeight: '800',
  },
  choiceText: {
    color: colors.textMuted,
    fontSize: 11,
    lineHeight: 16,
    marginTop: 2,
  },
  footer: {
    color: colors.textDim,
    fontSize: 10,
    lineHeight: 15,
    marginTop: 24,
    textAlign: 'center',
  },
});
