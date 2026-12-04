import { ApiErrorSchema } from '@assinatura-academia/contracts';
import type { z } from 'zod';

// Resultado de toda chamada à API: dado já validado pelo contrato, ou erro com mensagem pronta
// para mostrar. Nunca lança por status HTTP; só a tela decide o que fazer.
export type ApiResult<T> =
  { ok: true; data: T } | { ok: false; status: number; code: string; message: string };

const GENERIC = 'Não foi possível falar com o servidor. Tente de novo.';

export async function parseResponse<T extends z.ZodType>(
  res: Response,
  schema: T,
): Promise<ApiResult<z.infer<T>>> {
  const body: unknown = res.status === 204 ? null : await res.json().catch(() => null);
  if (!res.ok) {
    const err = ApiErrorSchema.safeParse(body);
    return err.success
      ? {
          ok: false,
          status: res.status,
          code: err.data.error.code,
          message: err.data.error.message,
        }
      : { ok: false, status: res.status, code: 'http_error', message: GENERIC };
  }
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    // Resposta fora do contrato: o front e a API estão em versões diferentes.
    return { ok: false, status: 502, code: 'contract_mismatch', message: GENERIC };
  }
  return { ok: true, data: parsed.data };
}

export const networkError = (): ApiResult<never> => ({
  ok: false,
  status: 0,
  code: 'network_error',
  message: GENERIC,
});

export type RequestOptions = {
  method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  body?: unknown;
};

export const jsonInit = (opts: RequestOptions): RequestInit => ({
  method: opts.method ?? 'GET',
  ...(opts.body === undefined
    ? {}
    : { body: JSON.stringify(opts.body), headers: { 'content-type': 'application/json' } }),
});
