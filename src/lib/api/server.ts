import { headers } from 'next/headers';
import type { z } from 'zod';
import { API_URL } from './config';
import type { ApiResult, RequestOptions } from './core';
import { jsonInit, networkError, parseResponse } from './core';

// Chamada à API a partir do servidor (Server Components): repassa o cookie de sessão do usuário.
export async function apiServer<T extends z.ZodType>(
  path: string,
  schema: T,
  opts: RequestOptions = {},
): Promise<ApiResult<z.infer<T>>> {
  const cookie = (await headers()).get('cookie');
  const init = jsonInit(opts);
  try {
    const res = await fetch(`${API_URL}${path}`, {
      ...init,
      headers: { ...init.headers, accept: 'application/json', ...(cookie ? { cookie } : {}) },
      cache: 'no-store',
    });
    return await parseResponse(res, schema);
  } catch {
    return networkError();
  }
}
