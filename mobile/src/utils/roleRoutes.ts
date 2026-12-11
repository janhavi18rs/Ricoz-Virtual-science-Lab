import { AuthUser, UserRole } from '../types/api';

export const ROLE_LABELS: Record<UserRole, string> = {
  student: 'Student',
  teacher: 'Teacher',
  school_admin: 'School Administrator',
  platform_admin: 'Platform Administrator',
};

export function isStudentRole(role: UserRole | undefined | null): boolean {
  return role === 'student';
}

export type AuthGateTarget = '/(auth)/login' | '/unauthorized' | '/(tabs)' | null;

/**
 * Pure navigation guard mapping authenticated user state and current root route segment
 * to an Expo Router redirect target, or `null` when the current screen is already permitted.
 */
export function resolveAuthRedirect(
  user: Pick<AuthUser, 'role'> | null,
  rootSegment: string | undefined
): AuthGateTarget {
  const inAuthGroup = rootSegment === '(auth)';
  const onUnauthorized = rootSegment === 'unauthorized';

  if (!user) {
    return inAuthGroup ? null : '/(auth)/login';
  }

  if (!isStudentRole(user.role)) {
    return onUnauthorized ? null : '/unauthorized';
  }

  if (inAuthGroup || onUnauthorized || !rootSegment) {
    return '/(tabs)';
  }

  return null;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateLoginInputs(email: string, password: string): string | null {
  const trimmedEmail = email.trim().toLowerCase();
  if (!trimmedEmail || !password) {
    return 'Please enter both your email address and password.';
  }
  if (!EMAIL_PATTERN.test(trimmedEmail)) {
    return 'Please provide a valid email address.';
  }
  return null;
}

export function validatePasswordPolicy(password: string): string | null {
  if (password.length < 8) {
    return 'Password must be at least 8 characters.';
  }
  if (password.length > 128) {
    return 'Password must be at most 128 characters.';
  }
  if (!/[A-Z]/.test(password)) {
    return 'Password must contain at least one uppercase letter.';
  }
  if (!/[a-z]/.test(password)) {
    return 'Password must contain at least one lowercase letter.';
  }
  if (!/[0-9]/.test(password)) {
    return 'Password must contain at least one number.';
  }
  return null;
}

export function validateAcceptInviteInputs(token: string, password: string): string | null {
  if (token.trim().length < 16) {
    return 'Please enter a valid invitation token (minimum 16 characters).';
  }
  return validatePasswordPolicy(password);
}

export function formatShortDate(iso?: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString();
}
