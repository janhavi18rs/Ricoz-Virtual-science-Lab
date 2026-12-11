import { Link, useLocalSearchParams, useRouter } from 'expo-router';
import { Eye, EyeOff, KeyRound, Lock } from 'lucide-react-native';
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
import { useAuth } from '../../src/hooks/useAuth';
import { ApiClientError } from '../../src/services/apiClient';
import { acceptInviteRequest } from '../../src/services/auth.service';
import { COLORS, RADIUS, SPACING } from '../../src/theme/tokens';
import { resolveAuthRedirect, validateAcceptInviteInputs } from '../../src/utils/roleRoutes';

export default function AcceptInviteScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ token?: string }>();
  const { setUser } = useAuth();

  const passwordInputRef = useRef<InputFieldRef>(null);
  const [token, setToken] = useState(params.token ?? '');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleAccept() {
    if (submitting) return;
    setError(null);

    const validationError = validateAcceptInviteInputs(token, password);
    if (validationError) {
      setError(validationError);
      return;
    }

    setSubmitting(true);
    try {
      const activated = await acceptInviteRequest(token.trim(), password);
      setUser(activated);
      const target = resolveAuthRedirect(activated, '(auth)');
      router.replace(target ?? '/(tabs)');
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : 'Unable to activate account. Check your token and password requirements.'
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
          <Card style={styles.card}>
            <View style={styles.headerRow}>
              <View style={styles.iconBadge}>
                <KeyRound size={20} color={COLORS.primaryDark} />
              </View>
              <View style={styles.headerText}>
                <Text style={styles.title}>Activate Invited Account</Text>
                <Text style={styles.subtitle}>
                  Paste your invitation token and choose a password (8+ chars, upper, lower, number).
                </Text>
              </View>
            </View>

            {error ? (
              <View style={styles.errorBox} accessibilityRole="alert">
                <Text style={styles.errorText}>{error}</Text>
              </View>
            ) : null}

            <InputField
              label="Invitation Token"
              value={token}
              onChangeText={setToken}
              placeholder="Paste invitation token"
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="next"
              blurOnSubmit={false}
              onSubmitEditing={() => passwordInputRef.current?.focus()}
            />

            <InputField
              ref={passwordInputRef}
              label="New Password"
              value={password}
              onChangeText={setPassword}
              placeholder="Create a strong password"
              secureTextEntry={!showPassword}
              autoCapitalize="none"
              autoCorrect={false}
              textContentType="newPassword"
              returnKeyType="go"
              onSubmitEditing={() => void handleAccept()}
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
              title={submitting ? 'Activating...' : 'Activate & Sign In'}
              loading={submitting}
              onPress={() => void handleAccept()}
            />

            <View style={styles.footerRow}>
              <Link href="/(auth)/login" style={styles.link}>
                Back to Sign In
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
  scrollContent: { flexGrow: 1, justifyContent: 'center', padding: SPACING.xl },
  card: { gap: SPACING.md },
  headerRow: { flexDirection: 'row', gap: SPACING.md, alignItems: 'center' },
  iconBadge: {
    width: 40,
    height: 40,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerText: { flex: 1 },
  title: { fontSize: 16, fontWeight: '700', color: COLORS.text },
  subtitle: { fontSize: 12, color: COLORS.textMuted, marginTop: 2 },
  errorBox: {
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    borderColor: COLORS.roseBorder,
    backgroundColor: COLORS.roseSoft,
    padding: SPACING.md,
  },
  errorText: { fontSize: 12, fontWeight: '600', color: COLORS.roseText },
  footerRow: { alignItems: 'center', marginTop: SPACING.xs },
  link: { fontSize: 13, fontWeight: '700', color: COLORS.primaryDark },
});
