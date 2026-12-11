import { Link, useRouter } from 'expo-router';
import { Eye, EyeOff, GraduationCap, Lock, Mail } from 'lucide-react-native';
import React, { useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '../../src/components/ui/Button';
import { Card } from '../../src/components/ui/Card';
import { InputField, InputFieldRef } from '../../src/components/ui/InputField';
import { OfflineBanner } from '../../src/components/ui/StateNotice';
import { StatusBadge } from '../../src/components/ui/StatusBadge';
import { useAuth } from '../../src/hooks/useAuth';
import { useBackendHealth } from '../../src/hooks/useBackendHealth';
import { useNetworkStatus } from '../../src/hooks/useNetworkStatus';
import { ApiClientError, getMobileApiBaseUrl } from '../../src/services/apiClient';
import { COLORS, RADIUS, SPACING } from '../../src/theme/tokens';
import { resolveAuthRedirect, validateLoginInputs } from '../../src/utils/roleRoutes';

export default function LoginScreen() {
  const router = useRouter();
  const { login } = useAuth();
  const { health, loading: healthLoading, error: healthError, refresh: refreshHealth } =
    useBackendHealth();
  const { isOffline } = useNetworkStatus();

  const passwordInputRef = useRef<InputFieldRef>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleLogin() {
    if (submitting) return;
    setError(null);

    const validationError = validateLoginInputs(email, password);
    if (validationError) {
      setError(validationError);
      return;
    }

    setSubmitting(true);
    try {
      const signedIn = await login(email.trim().toLowerCase(), password);
      const target = resolveAuthRedirect(signedIn, '(auth)');
      router.replace(target ?? '/(tabs)');
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : 'Unable to sign in. Check your network.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          alwaysBounceVertical={false}
        >
          <OfflineBanner visible={isOffline} />

          <View style={styles.brandBlock}>
            <View style={styles.logoBadge}>
              <GraduationCap size={26} color="#ffffff" />
            </View>
            <Text style={styles.brandTitle}>Virtual Science Lab</Text>
            <Text style={styles.brandSubtitle}>
              Student Mobile Companion for Physics, Chemistry &amp; Biology
            </Text>
            <Pressable
              onPress={() => void refreshHealth()}
              accessibilityRole="button"
              accessibilityLabel="Check API connection"
            >
              <StatusBadge
                tone={
                  healthLoading
                    ? 'neutral'
                    : health?.database.connected
                      ? 'healthy'
                      : healthError
                        ? 'error'
                        : 'warning'
                }
                label={
                  healthLoading
                    ? 'Checking API...'
                    : health?.database.connected
                      ? 'API Connected'
                      : 'API Unreachable (Tap to Retry)'
                }
              />
            </Pressable>
            {healthError ? (
              <Text style={styles.apiHint}>Endpoint: {getMobileApiBaseUrl()}</Text>
            ) : null}
          </View>

          <Card style={styles.formCard}>
            <Text style={styles.cardHeading}>Student Sign In</Text>

            {error ? (
              <View style={styles.errorAlert} accessibilityRole="alert">
                <Text style={styles.errorText}>{error}</Text>
              </View>
            ) : null}

            <InputField
              label="Email Address"
              value={email}
              onChangeText={setEmail}
              placeholder="student@school.edu"
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="email"
              textContentType="emailAddress"
              returnKeyType="next"
              blurOnSubmit={false}
              onSubmitEditing={() => passwordInputRef.current?.focus()}
              leftIcon={<Mail size={16} color={COLORS.textMuted} />}
            />

            <InputField
              ref={passwordInputRef}
              label="Password"
              value={password}
              onChangeText={setPassword}
              placeholder="Enter your password"
              secureTextEntry={!showPassword}
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="password"
              textContentType="password"
              returnKeyType="go"
              onSubmitEditing={() => void handleLogin()}
              leftIcon={<Lock size={16} color={COLORS.textMuted} />}
              rightIcon={
                <Pressable
                  onPress={() => setShowPassword((prev) => !prev)}
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? (
                    <EyeOff size={18} color={COLORS.textMuted} />
                  ) : (
                    <Eye size={18} color={COLORS.textMuted} />
                  )}
                </Pressable>
              }
            />

            <Button
              title={submitting ? 'Signing in...' : 'Sign In'}
              loading={submitting}
              onPress={() => void handleLogin()}
            />

            <View style={styles.footerRow}>
              <Text style={styles.footerText}>Have an invitation token? </Text>
              <Link href="/(auth)/accept-invite" style={styles.linkText}>
                Activate Account
              </Link>
            </View>
          </Card>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  flex: { flex: 1 },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: SPACING.xl,
    gap: SPACING.xl,
  },
  brandBlock: { alignItems: 'center', gap: SPACING.sm },
  logoBadge: {
    width: 52,
    height: 52,
    borderRadius: 14,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandTitle: { fontSize: 22, fontWeight: '800', color: COLORS.text },
  brandSubtitle: { fontSize: 13, color: COLORS.textSecondary, textAlign: 'center' },
  apiHint: { fontSize: 11, color: COLORS.textMuted, textAlign: 'center' },
  formCard: { gap: SPACING.md },
  cardHeading: { fontSize: 17, fontWeight: '700', color: COLORS.text },
  errorAlert: {
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    borderColor: COLORS.roseBorder,
    backgroundColor: COLORS.roseSoft,
    padding: SPACING.md,
  },
  errorText: { fontSize: 12, fontWeight: '600', color: COLORS.roseText },
  footerRow: { flexDirection: 'row', justifyContent: 'center', marginTop: SPACING.xs },
  footerText: { fontSize: 12, color: COLORS.textMuted },
  linkText: { fontSize: 12, fontWeight: '700', color: COLORS.primaryDark },
});
