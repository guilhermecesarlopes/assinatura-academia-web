'use client';

import type { z } from 'zod';
import type { ApiResult, RequestOptions } from './core';
import { jsonInit, networkError, parseResponse } from './core';

// Chamada à API a partir do navegador, pelo proxy /api do próprio site (cookie de primeira parte).
export async function apiClient<T extends z.ZodType>(
  path: string,
  schema: T,
  opts: RequestOptions = {},
): Promise<ApiResult<z.infer<T>>> {
  const init = jsonInit(opts);
  try {
    const res = await fetch(`/api${path}`, {
      ...init,
      headers: { ...init.headers, accept: 'application/json' },
      credentials: 'same-origin',
    });
    return await parseResponse(res, schema);
  } catch {
    return networkError();
  }
}

// Endereço para baixar um arquivo da API (ex.: CSV) com um link comum, pelo mesmo proxy.
export const apiDownloadUrl = (path: string): string => `/api${path}`;

// Envio de arquivo (ex.: foto) com o corpo cru, sem JSON. Mesmo proxy e mesma validação.
export async function apiUpload<T extends z.ZodType>(
  path: string,
  schema: T,
  file: Blob,
): Promise<ApiResult<z.infer<T>>> {
  try {
    const res = await fetch(`/api${path}`, {
      method: 'POST',
      body: file,
      headers: {
        'content-type': file.type || 'application/octet-stream',
        accept: 'application/json',
      },
      credentials: 'same-origin',
    });
    return await parseResponse(res, schema);
  } catch {
    return networkError();
  }
}
