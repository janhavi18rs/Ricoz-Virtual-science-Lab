import { useRouter } from 'expo-router';
import { LogOut, Save, ShieldCheck } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Button } from '../../src/components/ui/Button';
import { Card, CardHeader } from '../../src/components/ui/Card';
import { useAuth } from '../../src/hooks/useAuth';
import { ApiClientError } from '../../src/services/apiClient';
import { changePasswordRequest, updateOwnProfileRequest } from '../../src/services/auth.service';
import { COLORS, RADIUS, SPACING } from '../../src/theme/tokens';
import { ROLE_LABELS } from '../../src/utils/roleRoutes';

export default function StudentProfileScreen() {
  const router = useRouter();
  const { user, setUser, logout } = useAuth();

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [gradeOrSubject, setGradeOrSubject] = useState('');
  const [bio, setBio] = useState('');
  const [profileMsg, setProfileMsg] = useState<string | null>(null);
  const [profileErr, setProfileErr] = useState<string | null>(null);
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [pwdMsg, setPwdMsg] = useState<string | null>(null);
  const [pwdErr, setPwdErr] = useState<string | null>(null);
  const [savingPwd, setSavingPwd] = useState(false);

  useEffect(() => {
    if (!user) return;
    setFirstName(user.firstName);
    setLastName(user.lastName);
    setGradeOrSubject(user.gradeOrSubject ?? '');
    setBio(user.bio ?? '');
  }, [user]);

  async function handleSaveProfile() {
    setProfileMsg(null);
    setProfileErr(null);
    setSavingProfile(true);
    try {
      const updated = await updateOwnProfileRequest({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        gradeOrSubject: gradeOrSubject.trim(),
        bio: bio.trim(),
      });
      setUser(updated);
      setProfileMsg('Profile details saved.');
    } catch (err) {
      setProfileErr(err instanceof ApiClientError ? err.message : 'Failed to update profile.');
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleChangePassword() {
    setPwdMsg(null);
    setPwdErr(null);
    setSavingPwd(true);
    try {
      await changePasswordRequest(currentPassword, newPassword);
      setPwdMsg('Password changed. Signing out...');
      await logout();
      router.replace('/(auth)/login');
    } catch (err) {
      setPwdErr(err instanceof ApiClientError ? err.message : 'Failed to update password.');
    } finally {
      setSavingPwd(false);
    }
  }

  async function handleSignOut() {
    await logout();
    router.replace('/(auth)/login');
  }

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <Card>
          <CardHeader
            title="Student Profile"
            subtitle={`${user ? ROLE_LABELS[user.role] : 'Student'} · ${user?.school?.name || 'School'}`}
          />
          {profileMsg ? <Text style={styles.successMsg}>{profileMsg}</Text> : null}
          {profileErr ? <Text style={styles.errorMsg}>{profileErr}</Text> : null}

          <View style={styles.field}>
            <Text style={styles.label}>First Name</Text>
            <TextInput value={firstName} onChangeText={setFirstName} style={styles.input} />
          </View>
          <View style={styles.field}>
            <Text style={styles.label}>Last Name</Text>
            <TextInput value={lastName} onChangeText={setLastName} style={styles.input} />
          </View>
          <View style={styles.field}>
            <Text style={styles.label}>Grade / Section</Text>
            <TextInput
              value={gradeOrSubject}
              onChangeText={setGradeOrSubject}
              placeholder="e.g. Grade 10"
              placeholderTextColor={COLORS.textMuted}
              style={styles.input}
            />
          </View>
          <View style={styles.field}>
            <Text style={styles.label}>Bio</Text>
            <TextInput
              value={bio}
              onChangeText={setBio}
              multiline
              placeholder="Science interests..."
              placeholderTextColor={COLORS.textMuted}
              style={[styles.input, styles.textArea]}
            />
          </View>
          <Button
            title="Save Profile"
            loading={savingProfile}
            icon={<Save size={15} color="#ffffff" />}
            onPress={() => void handleSaveProfile()}
          />
        </Card>

        <Card>
          <CardHeader
            title="Account Security"
            subtitle="Updating your password revokes active mobile sessions"
            right={<ShieldCheck size={18} color={COLORS.primary} />}
          />
          {pwdMsg ? <Text style={styles.successMsg}>{pwdMsg}</Text> : null}
          {pwdErr ? <Text style={styles.errorMsg}>{pwdErr}</Text> : null}

          <View style={styles.field}>
            <Text style={styles.label}>Current Password</Text>
            <TextInput
              value={currentPassword}
              onChangeText={setCurrentPassword}
              secureTextEntry
              autoCapitalize="none"
              style={styles.input}
            />
          </View>
          <View style={styles.field}>
            <Text style={styles.label}>New Password</Text>
            <TextInput
              value={newPassword}
              onChangeText={setNewPassword}
              secureTextEntry
              autoCapitalize="none"
              style={styles.input}
            />
          </View>
          <Button
            title="Update Password"
            variant="secondary"
            loading={savingPwd}
            onPress={() => void handleChangePassword()}
          />
        </Card>

        <Button
          title="Sign Out"
          variant="outline"
          icon={<LogOut size={16} color={COLORS.text} />}
          onPress={() => void handleSignOut()}
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  scroll: { flex: 1, backgroundColor: COLORS.bg },
  content: { padding: SPACING.lg, gap: SPACING.lg, paddingBottom: 36 },
  field: { gap: 4, marginBottom: SPACING.md },
  label: { fontSize: 12, fontWeight: '600', color: COLORS.textSecondary },
  input: {
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    borderRadius: RADIUS.sm,
    paddingHorizontal: SPACING.md,
    minHeight: 42,
    fontSize: 14,
    color: COLORS.text,
    backgroundColor: COLORS.surface,
  },
  textArea: { minHeight: 72, paddingVertical: 8, textAlignVertical: 'top' },
  successMsg: {
    marginBottom: SPACING.sm,
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.emeraldText,
  },
  errorMsg: {
    marginBottom: SPACING.sm,
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.roseText,
  },
});
