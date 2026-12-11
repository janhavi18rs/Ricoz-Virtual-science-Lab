import { useRouter } from 'expo-router';
import { ShieldAlert } from 'lucide-react-native';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '../src/components/ui/Button';
import { Card } from '../src/components/ui/Card';
import { useAuth } from '../src/hooks/useAuth';
import { COLORS, SPACING } from '../src/theme/tokens';
import { ROLE_LABELS } from '../src/utils/roleRoutes';

export default function UnauthorizedScreen() {
  const { user, logout } = useAuth();
  const router = useRouter();

  async function handleSignOut() {
    await logout();
    router.replace('/(auth)/login');
  }

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.center}>
        <Card style={styles.card}>
          <View style={styles.iconWrap}>
            <ShieldAlert size={28} color={COLORS.amber} />
          </View>
          <Text style={styles.title}>Student Mobile App Only</Text>
          <Text style={styles.desc}>
            You signed in as{' '}
            <Text style={styles.bold}>{user ? ROLE_LABELS[user.role] : 'a staff role'}</Text>.
            This mobile companion is scoped to Student laboratory sessions. Please use the web
            portal for Teacher and Administrator workflows.
          </Text>
          <Button title="Sign Out" variant="outline" onPress={() => void handleSignOut()} />
        </Card>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  center: { flex: 1, justifyContent: 'center', padding: SPACING.xl },
  card: { alignItems: 'center', gap: SPACING.md },
  iconWrap: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: COLORS.amberSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { fontSize: 18, fontWeight: '800', color: COLORS.text, textAlign: 'center' },
  desc: { fontSize: 13, color: COLORS.textSecondary, textAlign: 'center', lineHeight: 20 },
  bold: { fontWeight: '700', color: COLORS.text },
});
