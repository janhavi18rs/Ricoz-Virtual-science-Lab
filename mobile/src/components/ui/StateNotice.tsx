import { AlertCircle, Inbox, RefreshCw, WifiOff } from 'lucide-react-native';
import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { COLORS, RADIUS, SPACING } from '../../theme/tokens';
import { Button } from './Button';

export function LoadingState({ label = 'Loading...' }: { label?: string }) {
  return (
    <View style={styles.centerBox} accessibilityRole="progressbar" accessibilityLabel={label}>
      <ActivityIndicator size="large" color={COLORS.primary} />
      <Text style={styles.mutedText}>{label}</Text>
    </View>
  );
}

export function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
}: {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <View style={styles.emptyBox}>
      <Inbox size={32} color={COLORS.textMuted} />
      <Text style={styles.emptyTitle}>{title}</Text>
      <Text style={styles.emptyDesc}>{description}</Text>
      {actionLabel && onAction ? (
        <Button title={actionLabel} size="sm" variant="outline" onPress={onAction} />
      ) : null}
    </View>
  );
}

export function ErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <View style={styles.errorBox} accessibilityRole="alert">
      <View style={styles.errorRow}>
        <AlertCircle size={20} color={COLORS.rose} />
        <View style={styles.errorBody}>
          <Text style={styles.errorTitle}>Unable to load data</Text>
          <Text style={styles.errorMsg}>{message}</Text>
        </View>
      </View>
      {onRetry ? (
        <Button
          title="Retry"
          size="sm"
          variant="outline"
          onPress={onRetry}
          icon={<RefreshCw size={14} color={COLORS.text} />}
        />
      ) : null}
    </View>
  );
}

export function OfflineBanner({ visible }: { visible: boolean }) {
  if (!visible) return null;
  return (
    <View style={styles.offlineBanner}>
      <WifiOff size={15} color={COLORS.amberText} />
      <Text style={styles.offlineText}>
        Offline mode: drafts stay saved locally until you reconnect.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  centerBox: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: SPACING.xxl,
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.md,
  },
  mutedText: {
    fontSize: 13,
    color: COLORS.textMuted,
  },
  emptyBox: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: COLORS.borderStrong,
    padding: SPACING.xxl,
    alignItems: 'center',
    gap: SPACING.sm,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.text,
  },
  emptyDesc: {
    fontSize: 12,
    color: COLORS.textMuted,
    textAlign: 'center',
  },
  errorBox: {
    backgroundColor: COLORS.roseSoft,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.roseBorder,
    padding: SPACING.lg,
    gap: SPACING.md,
  },
  errorRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: SPACING.sm,
  },
  errorBody: {
    flex: 1,
  },
  errorTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.roseText,
  },
  errorMsg: {
    marginTop: 2,
    fontSize: 12,
    color: COLORS.roseText,
  },
  offlineBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    backgroundColor: COLORS.amberSoft,
    borderWidth: 1,
    borderColor: COLORS.amberBorder,
    borderRadius: RADIUS.sm,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
  },
  offlineText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.amberText,
  },
});
