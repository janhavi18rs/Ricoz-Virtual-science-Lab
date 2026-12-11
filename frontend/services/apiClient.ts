import { ApiErrorResponse, ApiSuccessResponse } from '@/types/api';

const DEFAULT_API_BASE_URL = 'http://localhost:5000/api/v1';

export function getApiBaseUrl(): string {
  return (process.env.NEXT_PUBLIC_API_BASE_URL || DEFAULT_API_BASE_URL).replace(/\/+$/, '');
}

export class ApiClientError extends Error {
  public readonly status: number;
  public readonly code: string;
  public readonly details?: unknown;
  public readonly payload?: unknown;

  constructor(
    message: string,
    status: number,
    code = 'API_ERROR',
    details?: unknown,
    payload?: unknown
  ) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.code = code;
    this.details = details;
    this.payload = payload;
  }
}

interface RequestOptions extends Omit<RequestInit, 'body'> {
  body?: unknown;
  allowStatusCodes?: number[];
  skipAuthRefresh?: boolean;
}

const SKIP_REFRESH_PATHS = [
  '/auth/login',
  '/auth/refresh',
  '/auth/accept-invite',
  '/auth/change-password',
];
let inflightRefresh: Promise<boolean> | null = null;
const sessionExpiredListeners = new Set<() => void>();

export function subscribeSessionExpired(listener: () => void): () => void {
  sessionExpiredListeners.add(listener);
  return () => {
    sessionExpiredListeners.delete(listener);
  };
}

function notifySessionExpired(): void {
  for (const listener of sessionExpiredListeners) {
    try {
      listener();
    } catch {
      // Ignore individual subscriber cleanup errors
    }
  }
}

async function attemptSessionRefresh(): Promise<boolean> {
  if (inflightRefresh) {
    return inflightRefresh;
  }

  inflightRefresh = (async () => {
    try {
      const res = await fetch(`${getApiBaseUrl()}/auth/refresh`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
      });
      return res.ok;
    } catch {
      return false;
    } finally {
      inflightRefresh = null;
    }
  })();

  return inflightRefresh;
}

/**
 * Typed HTTP client for communicating with the Express backend using HttpOnly cookies.
 */
export async function apiRequest<T>(
  path: string,
  options: RequestOptions = {}
): Promise<{ status: number; body: ApiSuccessResponse<T> }> {
  const { body, headers, allowStatusCodes = [], skipAuthRefresh = false, ...rest } = options;
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const url = `${getApiBaseUrl()}${normalizedPath}`;

  const executeFetch = () =>
    fetch(url, {
      ...rest,
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        ...headers,
      },
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    });

  let response = await executeFetch();

  if (
    response.status === 401 &&
    !skipAuthRefresh &&
    !SKIP_REFRESH_PATHS.some((prefix) => normalizedPath.startsWith(prefix))
  ) {
    const refreshed = await attemptSessionRefresh();
    if (refreshed) {
      response = await executeFetch();
    } else {
      notifySessionExpired();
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
        parsedJson.error.details,
        parsedJson
      );
    }

    throw new ApiClientError(
      `Request failed with status ${response.status}`,
      response.status,
      'HTTP_ERROR',
      undefined,
      parsedJson
    );
  }

  return {
    status: response.status,
    body: parsedJson as ApiSuccessResponse<T>,
  };
}

export async function downloadAuthenticatedCsv(path: string, filename: string): Promise<void> {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const url = `${getApiBaseUrl()}${normalizedPath}`;

  let response = await fetch(url, {
    method: 'GET',
    credentials: 'include',
  });

  if (response.status === 401) {
    const refreshed = await attemptSessionRefresh();
    if (refreshed) {
      response = await fetch(url, {
        method: 'GET',
        credentials: 'include',
      });
    } else {
      notifySessionExpired();
    }
  }

  if (!response.ok) {
    const contentType = response.headers.get('content-type') || '';
    const errPayload = contentType.includes('application/json')
      ? ((await response.json()) as ApiErrorResponse)
      : null;
    if (errPayload && !errPayload.success) {
      throw new ApiClientError(
        errPayload.error.message,
        response.status,
        errPayload.error.code,
        errPayload.error.details,
        errPayload
      );
    }
    throw new ApiClientError(`Export failed (${response.status})`, response.status, 'EXPORT_ERROR');
  }

  const blob = await response.blob();
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = objectUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(objectUrl);
}
