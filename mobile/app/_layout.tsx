import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider, useAuth } from '../src/hooks/useAuth';
import { COLORS } from '../src/theme/tokens';
import { resolveAuthRedirect } from '../src/utils/roleRoutes';

function AuthNavigationGate({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;

    const redirectTarget = resolveAuthRedirect(user, segments[0]);
    if (redirectTarget) {
      router.replace(redirectTarget);
    }
  }, [loading, user, segments, router]);

  if (loading) {
    return (
      <View style={styles.splash}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={styles.splashText}>Loading Virtual Science Lab...</Text>
      </View>
    );
  }

  return <>{children}</>;
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <StatusBar style="dark" />
        <AuthNavigationGate>
          <Stack
            screenOptions={{
              headerStyle: { backgroundColor: COLORS.surface },
              headerTintColor: COLORS.text,
              headerTitleStyle: { fontWeight: '700' },
              contentStyle: { backgroundColor: COLORS.bg },
            }}
          >
            <Stack.Screen name="(auth)" options={{ headerShown: false }} />
            <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
            <Stack.Screen
              name="experiments/[id]"
              options={{ title: 'Experiment Details', headerBackTitle: 'Catalogue' }}
            />
            <Stack.Screen
              name="player/[experimentId]"
              options={{ title: 'Lab Bench & Notebook', headerBackTitle: 'Exit Lab' }}
            />
            <Stack.Screen
              name="unauthorized"
              options={{ title: 'Account Access', headerShown: false }}
            />
          </Stack>
        </AuthNavigationGate>
      </AuthProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  splash: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.bg,
    gap: 12,
  },
  splashText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
});
