import { DefaultTheme, NavigationContainer } from '@react-navigation/native';
import { StatusBar } from 'expo-status-bar';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AuthProvider, useAuth } from './src/context/AuthContext';
import { SafeClickProvider } from './src/context/SafeClickContext';
import RootTabs from './src/navigation/RootTabs';
import AuthScreen from './src/screens/AuthScreen';
import { colors } from './src/theme';

const navigationTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    primary: colors.primary,
    background: colors.background,
    card: colors.surface,
    text: colors.text,
    border: colors.border,
    notification: colors.primary,
  },
};

function LoadingSplash() {
  return (
    <View style={styles.loading}>
      <Text style={styles.brand}>
        SAFECLICK<Text style={styles.brandDot}>.</Text>
      </Text>
      <ActivityIndicator size="large" color={colors.primary} />
      <Text style={styles.loadingText}>Controllo la sessione…</Text>
    </View>
  );
}

function AppContent() {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return <LoadingSplash />;
  }

  if (!isAuthenticated) {
    return <AuthScreen />;
  }

  return (
    <SafeClickProvider>
      <NavigationContainer
        theme={navigationTheme}
        documentTitle={{
          formatter: (options, route) =>
            `${options?.title ?? route?.name ?? 'Allenamento'} · SafeClick`,
        }}
      >
        <StatusBar style="dark" />
        <RootTabs />
      </NavigationContainer>
    </SafeClickProvider>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  loading: {
    alignItems: 'center',
    backgroundColor: colors.background,
    flex: 1,
    justifyContent: 'center',
    padding: 24,
  },
  brand: {
    color: colors.primary,
    fontSize: 34,
    fontWeight: '900',
    letterSpacing: 0.4,
    marginBottom: 22,
  },
  brandDot: {
    color: colors.text,
  },
  loadingText: {
    color: colors.textMuted,
    fontSize: 12,
    marginTop: 12,
  },
});
