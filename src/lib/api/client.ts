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
