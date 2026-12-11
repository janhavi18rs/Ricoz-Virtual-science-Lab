interface SecureStoreModule {
  getItemAsync: (key: string) => Promise<string | null>;
  setItemAsync: (key: string, value: string) => Promise<void>;
  deleteItemAsync: (key: string) => Promise<void>;
}

const ACCESS_TOKEN_KEY = 'vsl_mobile_access_token';
const REFRESH_TOKEN_KEY = 'vsl_mobile_refresh_token';

const memoryFallback = new Map<string, string>();

function getSecureStore(): SecureStoreModule | null {
  if (process.env.NODE_ENV === 'test' || process.env.VITEST) {
    return null;
  }
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    return require('expo-secure-store') as SecureStoreModule;
  } catch {
    return null;
  }
}

async function safeGet(key: string): Promise<string | null> {
  const store = getSecureStore();
  if (!store) return memoryFallback.get(key) ?? null;
  try {
    return await store.getItemAsync(key);
  } catch {
    return memoryFallback.get(key) ?? null;
  }
}

async function safeSet(key: string, value: string): Promise<void> {
  const store = getSecureStore();
  if (!store) {
    memoryFallback.set(key, value);
    return;
  }
  try {
    await store.setItemAsync(key, value);
  } catch {
    memoryFallback.set(key, value);
  }
}

async function safeDelete(key: string): Promise<void> {
  const store = getSecureStore();
  if (!store) {
    memoryFallback.delete(key);
    return;
  }
  try {
    await store.deleteItemAsync(key);
  } catch {
    memoryFallback.delete(key);
  }
}

export interface AuthTokenPair {
  accessToken: string;
  refreshToken: string;
}

export async function getAccessToken(): Promise<string | null> {
  return safeGet(ACCESS_TOKEN_KEY);
}

export async function getRefreshToken(): Promise<string | null> {
  return safeGet(REFRESH_TOKEN_KEY);
}

export async function saveAuthTokens(tokens: AuthTokenPair): Promise<void> {
  await Promise.all([
    safeSet(ACCESS_TOKEN_KEY, tokens.accessToken),
    safeSet(REFRESH_TOKEN_KEY, tokens.refreshToken),
  ]);
}

export async function clearAuthTokens(): Promise<void> {
  await Promise.all([safeDelete(ACCESS_TOKEN_KEY), safeDelete(REFRESH_TOKEN_KEY)]);
}
