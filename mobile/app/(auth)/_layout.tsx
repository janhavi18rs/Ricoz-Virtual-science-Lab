import { Stack } from 'expo-router';
import React from 'react';
import { COLORS } from '../../src/theme/tokens';

export default function AuthLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: COLORS.bg },
      }}
    >
      <Stack.Screen name="login" />
      <Stack.Screen name="accept-invite" />
    </Stack>
  );
}
