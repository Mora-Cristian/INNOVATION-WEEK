import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import ScreenContainer from '../components/ScreenContainer';
import { useAuth } from '../context/AuthContext';
import { pingServer } from '../services/api';
import { cardShadow, colors, heroGradient, radius } from '../theme';

export default function AuthScreen() {
  const { login, register, bootError } = useAuth();
  const [mode, setMode] = useState('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState(null);
  const [connectionIssue, setConnectionIssue] = useState(false);
  const [loading, setLoading] = useState(false);
  const [retrying, setRetrying] = useState(false);

  const isRegister = mode === 'register';

  function switchMode(nextMode) {
    setMode(nextMode);
    setError(null);
    setConnectionIssue(false);
    setConfirm('');
  }

  async function handleSubmit() {
    if (loading) {
      return;
    }

    const cleanUsername = username.trim();
    if (!/^[a-zA-Z0-9._-]{3,24}$/.test(cleanUsername)) {
      setError('Username: 3-24 caratteri tra lettere, numeri, punto, trattino e underscore.');
      return;
    }
    if (password.length < 8) {
      setError('La password deve avere almeno 8 caratteri.');
      return;
    }
    if (isRegister && password !== confirm) {
      setError('Le due password non coincidono.');
      return;
    }

    setError(null);
    setLoading(true);
    try {
      if (isRegister) {
        await register(cleanUsername, password);
      } else {
        await login(cleanUsername, password);
      }
    } catch (requestError) {
      setConnectionIssue(requestError?.status === 0);
      setError(requestError.message ?? 'Accesso non riuscito.');
    } finally {
      setLoading(false);
    }
  }

  async function handleDemo() {
    if (loading) {
      return;
    }
    setError(null);
    setMode('login');
    setUsername('demo');
    setPassword('demo1234');
    setLoading(true);
    try {
      await login('demo', 'demo1234');
    } catch (requestError) {
      setConnectionIssue(requestError?.status === 0);
      setError(requestError.message ?? 'Account demo non disponibile.');
    } finally {
      setLoading(false);
    }
  }

  async function handleRetry() {
    if (retrying || loading) {
      return;
    }
    setRetrying(true);
    try {
      const ok = await pingServer();
      if (ok) {
        setConnectionIssue(false);
        setError(null);
      } else {
        setConnectionIssue(true);
        setError('Il server ha risposto ma non è pronto. Riprova tra poco.');
      }
    } catch (requestError) {
      setConnectionIssue(true);
      setError(requestError.message ?? 'Server non raggiungibile.');
    } finally {
      setRetrying(false);
    }
  }

  function updateField(setter) {
    return (value) => {
      setter(value);
      setError(null);
      setConnectionIssue(false);
    };
  }

  return (
    <ScreenContainer>
      <View style={styles.brandRow}>
        <Text style={styles.brand} adjustsFontSizeToFit numberOfLines={1} minimumFontScale={0.7}>
          SAFECLICK<Text style={styles.brandDot}>.</Text>
        </Text>
        <View style={styles.badge}>
          <Ionicons name="shield-checkmark" size={13} color={colors.primary} />
          <Text style={styles.badgeText}>PALESTRA ANTI-TRUFFA</Text>
        </View>
      </View>

      <LinearGradient
        colors={heroGradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.hero}
      >
        <View style={styles.heroOrb} />
        <Text style={styles.heroKicker}>ALLENATI OGNI GIORNO</Text>
        <Text style={styles.heroTitle}>Riconosci la truffa prima di abboccare.</Text>
        <Text style={styles.heroText}>
          10 messaggi realistici, combo, bonus velocità e una caccia all'indizio. Il tuo report
          personale cresce con te.
        </Text>
      </LinearGradient>

      <View style={styles.card}>
        <View style={styles.tabs}>
          <Pressable
            onPress={() => switchMode('login')}
            accessibilityRole="button"
            style={[styles.tab, !isRegister && styles.tabActive]}
          >
            <Text style={[styles.tabText, !isRegister && styles.tabTextActive]}>Accedi</Text>
          </Pressable>
          <Pressable
            onPress={() => switchMode('register')}
            accessibilityRole="button"
            style={[styles.tab, isRegister && styles.tabActive]}
          >
            <Text style={[styles.tabText, isRegister && styles.tabTextActive]}>Crea account</Text>
          </Pressable>
        </View>

        <Text style={styles.cardTitle}>
          {isRegister ? 'Il tuo account anonimo' : 'Bentornato in palestra'}
        </Text>
        <Text style={styles.cardText}>
          {isRegister
            ? 'Scegli uno username, non usare nome e cognome veri. Serve solo a tenere i tuoi progressi separati da quelli degli altri.'
            : 'Accedi per ritrovare streak, punti e report personale.'}
        </Text>

        <View style={styles.field}>
          <Text style={styles.label}>Username</Text>
          <View style={styles.inputWrap}>
            <Ionicons name="person-outline" size={17} color={colors.textDim} />
            <TextInput
              value={username}
              onChangeText={updateField(setUsername)}
              placeholder="es. atleta_3a"
              placeholderTextColor={colors.textDim}
              autoCapitalize="none"
              autoCorrect={false}
              maxLength={24}
              accessibilityLabel="Username"
              style={styles.input}
            />
          </View>
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>Password</Text>
          <View style={styles.inputWrap}>
            <Ionicons name="lock-closed-outline" size={17} color={colors.textDim} />
            <TextInput
              value={password}
              onChangeText={updateField(setPassword)}
              placeholder="almeno 8 caratteri"
              placeholderTextColor={colors.textDim}
              autoCapitalize="none"
              autoCorrect={false}
              secureTextEntry={!showPassword}
              maxLength={128}
              accessibilityLabel="Password"
              style={styles.input}
              onSubmitEditing={handleSubmit}
            />
            <Pressable
              onPress={() => setShowPassword((current) => !current)}
              accessibilityRole="button"
              accessibilityLabel={showPassword ? 'Nascondi password' : 'Mostra password'}
              hitSlop={8}
            >
              <Ionicons
                name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                size={18}
                color={colors.textDim}
              />
            </Pressable>
          </View>
        </View>

        {isRegister ? (
          <View style={styles.field}>
            <Text style={styles.label}>Conferma password</Text>
            <View style={styles.inputWrap}>
              <Ionicons name="checkmark-done-outline" size={17} color={colors.textDim} />
              <TextInput
                value={confirm}
                onChangeText={updateField(setConfirm)}
                placeholder="ripeti la password"
                placeholderTextColor={colors.textDim}
                autoCapitalize="none"
                autoCorrect={false}
                secureTextEntry={!showPassword}
                maxLength={128}
                accessibilityLabel="Conferma password"
                style={styles.input}
                onSubmitEditing={handleSubmit}
              />
            </View>
          </View>
        ) : null}

        {bootError && !error ? (
          <View style={styles.errorBox}>
            <Ionicons name="server-outline" size={16} color={colors.warning} />
            <Text style={styles.errorText}>{bootError}</Text>
          </View>
        ) : null}

        {error ? (
          <View style={styles.errorBox}>
            <Ionicons name="alert-circle" size={16} color={colors.danger} />
            <View style={styles.errorTexts}>
              <Text style={styles.errorText}>{error}</Text>
              {connectionIssue ? (
                <Text style={styles.errorHelp}>
                  1) Avvia il backend in un altro terminale con “npm run server”. 2) Ricarica
                  questa pagina. 3) Se usi il telefono, collegalo alla stessa Wi-Fi del computer e
                  controlla il firewall sulla porta 4000.
                </Text>
              ) : null}
            </View>
            {connectionIssue ? (
              <Pressable
                onPress={handleRetry}
                disabled={retrying}
                accessibilityRole="button"
                hitSlop={6}
                style={({ pressed }) => [
                  styles.retryButton,
                  pressed && styles.pressed,
                  retrying && styles.submitDisabled,
                ]}
              >
                {retrying ? (
                  <ActivityIndicator size="small" color={colors.primary} />
                ) : (
                  <Text style={styles.retryText}>Riprova</Text>
                )}
              </Pressable>
            ) : null}
          </View>
        ) : null}

        <Pressable
          onPress={handleSubmit}
          disabled={loading}
          accessibilityRole="button"
          style={({ pressed }) => [
            styles.submit,
            pressed && styles.pressed,
            loading && styles.submitDisabled,
          ]}
        >
          {loading ? (
            <ActivityIndicator size="small" color={colors.onPrimary} />
          ) : (
            <>
              <Text style={styles.submitText}>{isRegister ? 'Crea account' : 'Accedi'}</Text>
              <Ionicons name="arrow-forward" size={17} color={colors.onPrimary} />
            </>
          )}
        </Pressable>

        <Pressable
          onPress={handleDemo}
          disabled={loading}
          accessibilityRole="button"
          style={({ pressed }) => [styles.demoButton, pressed && styles.pressed]}
        >
          <Ionicons name="play-circle-outline" size={17} color={colors.primary} />
          <Text style={styles.demoText}>Prova l'account demo</Text>
          <Text style={styles.demoHint}>demo / demo1234</Text>
        </Pressable>
      </View>

      <View style={styles.privacyNote}>
        <Ionicons name="shield-checkmark-outline" size={18} color={colors.primary} />
        <Text style={styles.privacyText}>
          La password viene salvata solo come hash nel database SQL. Non raccogliamo nome, email,
          telefono o data di nascita. Puoi cancellare account e progressi dal Profilo.
        </Text>
      </View>

      <Text style={styles.footer}>SafeClick · prototipo per Innovation Week</Text>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  brandRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 10,
    justifyContent: 'space-between',
  },
  brand: {
    color: colors.primary,
    flexShrink: 1,
    fontSize: 34,
    fontWeight: '900',
    letterSpacing: 0.4,
    lineHeight: 40,
  },
  brandDot: {
    color: colors.text,
  },
  badge: {
    alignItems: 'center',
    backgroundColor: colors.primarySoft,
    borderColor: 'rgba(29, 91, 240, 0.26)',
    borderRadius: radius.pill,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 6,
  },
  badgeText: {
    color: colors.primary,
    fontSize: 8,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  hero: {
    borderColor: 'rgba(255, 255, 255, 0.22)',
    borderRadius: radius.xl,
    borderWidth: 1,
    marginTop: 18,
    overflow: 'hidden',
    padding: 19,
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
  heroKicker: {
    color: 'rgba(255, 255, 255, 0.82)',
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 1.5,
  },
  heroTitle: {
    color: colors.white,
    fontSize: 25,
    fontWeight: '900',
    letterSpacing: -0.7,
    lineHeight: 30,
    marginTop: 6,
    maxWidth: 520,
  },
  heroText: {
    color: 'rgba(255, 255, 255, 0.8)',
    fontSize: 12,
    lineHeight: 18,
    marginTop: 7,
    maxWidth: 520,
  },
  card: {
    ...cardShadow,
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radius.xl,
    borderWidth: 1,
    marginTop: 14,
    padding: 16,
  },
  tabs: {
    backgroundColor: colors.backgroundElevated,
    borderRadius: radius.md,
    flexDirection: 'row',
    padding: 3,
  },
  tab: {
    alignItems: 'center',
    borderRadius: radius.sm,
    flex: 1,
    paddingVertical: 9,
  },
  tabActive: {
    backgroundColor: colors.primary,
  },
  tabText: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: '800',
  },
  tabTextActive: {
    color: colors.onPrimary,
  },
  cardTitle: {
    color: colors.text,
    fontSize: 19,
    fontWeight: '900',
    letterSpacing: -0.3,
    marginTop: 16,
  },
  cardText: {
    color: colors.textMuted,
    fontSize: 11,
    lineHeight: 17,
    marginTop: 4,
  },
  field: {
    marginTop: 13,
  },
  label: {
    color: colors.textMuted,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.4,
    marginBottom: 6,
    textTransform: 'uppercase',
  },
  inputWrap: {
    alignItems: 'center',
    backgroundColor: colors.backgroundElevated,
    borderColor: colors.border,
    borderRadius: radius.md,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 9,
    paddingHorizontal: 12,
  },
  input: {
    color: colors.text,
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
    paddingVertical: Platform.OS === 'ios' ? 13 : 11,
    ...Platform.select({
      web: { outlineStyle: 'none' },
    }),
  },
  errorBox: {
    alignItems: 'flex-start',
    backgroundColor: colors.dangerSoft,
    borderColor: 'rgba(217, 45, 32, 0.3)',
    borderRadius: radius.md,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 8,
    marginTop: 13,
    padding: 10,
  },
  errorText: {
    color: colors.text,
    flex: 1,
    fontSize: 11,
    lineHeight: 16,
  },
  errorTexts: {
    flex: 1,
    gap: 4,
  },
  errorHelp: {
    color: colors.textMuted,
    fontSize: 10,
    lineHeight: 15,
  },
  retryButton: {
    alignItems: 'center',
    borderColor: 'rgba(29, 91, 240, 0.5)',
    borderRadius: radius.pill,
    borderWidth: 1,
    justifyContent: 'center',
    minWidth: 64,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  retryText: {
    color: colors.primary,
    fontSize: 10,
    fontWeight: '800',
  },
  submit: {
    alignItems: 'center',
    backgroundColor: colors.primary,
    borderRadius: radius.pill,
    flexDirection: 'row',
    gap: 8,
    justifyContent: 'center',
    marginTop: 16,
    minHeight: 48,
    paddingVertical: 14,
  },
  submitDisabled: {
    opacity: 0.7,
  },
  submitText: {
    color: colors.onPrimary,
    fontSize: 14,
    fontWeight: '900',
  },
  pressed: {
    opacity: 0.8,
  },
  demoButton: {
    alignItems: 'center',
    borderColor: colors.border,
    borderRadius: radius.md,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 7,
    justifyContent: 'center',
    marginTop: 10,
    paddingVertical: 11,
  },
  demoText: {
    color: colors.primary,
    fontSize: 12,
    fontWeight: '800',
  },
  demoHint: {
    color: colors.textDim,
    fontSize: 10,
    fontWeight: '600',
  },
  privacyNote: {
    alignItems: 'flex-start',
    backgroundColor: colors.backgroundElevated,
    borderColor: colors.border,
    borderRadius: radius.lg,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 9,
    marginTop: 14,
    padding: 13,
  },
  privacyText: {
    color: colors.textMuted,
    flex: 1,
    fontSize: 10,
    lineHeight: 15,
  },
  footer: {
    color: colors.textDim,
    fontSize: 10,
    fontWeight: '600',
    letterSpacing: 0.4,
    marginTop: 22,
    textAlign: 'center',
  },
});
