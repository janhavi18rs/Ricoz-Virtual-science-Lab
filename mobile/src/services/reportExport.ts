import { getMobileApiBaseUrl } from '../config/env';
import { ApiErrorResponse } from '../types/api';
import { ApiClientError, attemptMobileSessionRefresh } from './apiClient';
import { getAccessToken } from './tokenStorage';

export async function downloadAndShareCsv(path: string, filename: string): Promise<void> {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { File, Paths } = require('expo-file-system') as typeof import('expo-file-system');
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const Sharing = require('expo-sharing') as typeof import('expo-sharing');

  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const url = `${getMobileApiBaseUrl()}${normalizedPath}`;

  const runFetch = async () => {
    const accessToken = await getAccessToken();
    return fetch(url, {
      method: 'GET',
      headers: {
        'X-Client-Platform': 'mobile',
        ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
      },
    });
  };

  let response = await runFetch();
  if (response.status === 401) {
    const refreshed = await attemptMobileSessionRefresh();
    if (refreshed) {
      response = await runFetch();
    }
  }

  if (!response.ok) {
    const ct = response.headers.get('content-type') || '';
    const errJson = ct.includes('application/json')
      ? ((await response.json()) as ApiErrorResponse)
      : null;
    if (errJson && !errJson.success) {
      throw new ApiClientError(errJson.error.message, response.status, errJson.error.code);
    }
    throw new ApiClientError(`Export failed (${response.status})`, response.status, 'EXPORT_ERROR');
  }

  const csvText = await response.text();
  const targetFile = new File(Paths.cache, filename);
  targetFile.create({ overwrite: true });
  targetFile.write(csvText);

  const canShare = await Sharing.isAvailableAsync();
  if (!canShare) {
    throw new ApiClientError(
      'Native share sheet is unavailable on this device',
      400,
      'SHARE_UNAVAILABLE'
    );
  }

  await Sharing.shareAsync(targetFile.uri, {
    mimeType: 'text/csv',
    dialogTitle: 'Export Science Lab Report',
    UTI: 'public.comma-separated-values-text',
  });
}
