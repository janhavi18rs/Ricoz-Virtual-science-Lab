import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { COLORS, RADIUS } from '../../theme/tokens';

export type StatusTone = 'healthy' | 'warning' | 'error' | 'neutral';

export function StatusBadge({ tone, label }: { tone: StatusTone; label: string }) {
  const palette =
    tone === 'healthy'
      ? { bg: COLORS.emeraldSoft, border: COLORS.emeraldBorder, text: COLORS.emeraldText }
      : tone === 'warning'
        ? { bg: COLORS.amberSoft, border: COLORS.amberBorder, text: COLORS.amberText }
        : tone === 'error'
          ? { bg: COLORS.roseSoft, border: COLORS.roseBorder, text: COLORS.roseText }
          : { bg: COLORS.surfaceMuted, border: COLORS.border, text: COLORS.textSecondary };

  return (
    <View
      style={[
        styles.badge,
        { backgroundColor: palette.bg, borderColor: palette.border },
      ]}
    >
      <Text style={[styles.text, { color: palette.text }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  text: {
    fontSize: 11,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
});
