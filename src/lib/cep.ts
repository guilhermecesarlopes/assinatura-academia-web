import { z } from 'zod';

// Endereço a partir do CEP (ViaCEP, serviço público). Só ajuda a preencher: a pessoa confere.
const ViaCepSchema = z.union([
  z.object({ erro: z.union([z.literal(true), z.literal('true')]) }),
  z.object({
    logradouro: z.string(),
    bairro: z.string(),
    localidade: z.string(),
    uf: z.string().length(2),
  }),
]);

export type CepAddress = { street: string; district: string; city: string; state: string };

export async function lookupCep(cep: string): Promise<CepAddress | null> {
  if (!/^\d{8}$/.test(cep)) return null;
  try {
    const res = await fetch(`https://viacep.com.br/ws/${cep}/json/`);
    if (!res.ok) return null;
    const parsed = ViaCepSchema.safeParse(await res.json());
    if (!parsed.success || 'erro' in parsed.data) return null;
    const d = parsed.data;
    return { street: d.logradouro, district: d.bairro, city: d.localidade, state: d.uf };
  } catch {
    return null;
  }
}
