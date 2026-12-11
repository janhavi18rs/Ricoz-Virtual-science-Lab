export function getMobileApiBaseUrl(): string {
  const configured = process.env.EXPO_PUBLIC_API_BASE_URL;
  if (configured && configured.trim().length > 0) {
    return configured.trim().replace(/\/+$/, '');
  }

  let isAndroid = false;
  try {
    // Avoid failing in pure Node test runners where react-native native bridge is absent
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const rn = require('react-native') as { Platform?: { OS?: string } };
    isAndroid = rn?.Platform?.OS === 'android';
  } catch {
    isAndroid = false;
  }

  const host = isAndroid ? '10.0.2.2' : 'localhost';
  return `http://${host}:5000/api/v1`;
}

export const MOBILE_APP_NAME =
  process.env.EXPO_PUBLIC_APP_NAME?.trim() || 'Virtual Science Lab';
