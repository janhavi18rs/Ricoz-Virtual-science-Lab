import { getMobileApiBaseUrl } from '../config/env';
import { ApiErrorResponse, ApiSuccessResponse } from '../types/api';
import {
  clearAuthTokens,
  getAccessToken,
  getRefreshToken,
  saveAuthTokens,
} from './tokenStorage';

export { getMobileApiBaseUrl };

export class ApiClientError extends Error {
  public readonly status: number;
  public readonly code: string;
  public readonly details?: unknown;

  constructor(message: string, status: number, code = 'API_ERROR', details?: unknown) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

interface RequestOptions extends Omit<RequestInit, 'body'> {
  body?: unknown;
  allowStatusCodes?: number[];
  skipAuthRefresh?: boolean;
}

const SKIP_REFRESH_PATHS = ['/auth/login', '/auth/refresh', '/auth/accept-invite'];
let inflightRefresh: Promise<boolean> | null = null;

export async function attemptMobileSessionRefresh(): Promise<boolean> {
  if (inflightRefresh) {
    return inflightRefresh;
  }

  inflightRefresh = (async () => {
    try {
      const refreshToken = await getRefreshToken();
      if (!refreshToken) {
        await clearAuthTokens();
        return false;
      }

      const res = await fetch(`${getMobileApiBaseUrl()}/auth/refresh`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Client-Platform': 'mobile',
        },
        body: JSON.stringify({ refreshToken }),
      });

      if (!res.ok) {
        await clearAuthTokens();
        return false;
      }

      const json = (await res.json()) as ApiSuccessResponse<{
        tokens?: { accessToken: string; refreshToken: string };
      }>;
      if (json.success && json.data?.tokens) {
        await saveAuthTokens(json.data.tokens);
        return true;
      }

      await clearAuthTokens();
      return false;
    } catch {
      return false;
    } finally {
      inflightRefresh = null;
    }
  })();

  return inflightRefresh;
}

export async function apiRequest<T>(
  path: string,
  options: RequestOptions = {}
): Promise<{ status: number; body: ApiSuccessResponse<T> }> {
  const { body, headers, allowStatusCodes = [], skipAuthRefresh = false, ...rest } = options;
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const url = `${getMobileApiBaseUrl()}${normalizedPath}`;

  const executeFetch = async () => {
    const accessToken = await getAccessToken();
    return fetch(url, {
      ...rest,
      headers: {
        'Content-Type': 'application/json',
        'X-Client-Platform': 'mobile',
        ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
        ...headers,
      },
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    });
  };

  let response = await executeFetch();

  if (
    response.status === 401 &&
    !skipAuthRefresh &&
    !SKIP_REFRESH_PATHS.some((prefix) => normalizedPath.startsWith(prefix))
  ) {
    const refreshed = await attemptMobileSessionRefresh();
    if (refreshed) {
      response = await executeFetch();
    }
  }

  const contentType = response.headers.get('content-type') || '';
  const parsedJson = contentType.includes('application/json')
    ? ((await response.json()) as ApiSuccessResponse<T> | ApiErrorResponse)
    : null;

  if (!response.ok && !allowStatusCodes.includes(response.status)) {
    if (parsedJson && !parsedJson.success) {
      throw new ApiClientError(
        parsedJson.error.message,
        response.status,
        parsedJson.error.code,
        parsedJson.error.details
      );
    }
    throw new ApiClientError(`Request failed (${response.status})`, response.status, 'HTTP_ERROR');
  }

  return {
    status: response.status,
    body: parsedJson as ApiSuccessResponse<T>,
  };
}
