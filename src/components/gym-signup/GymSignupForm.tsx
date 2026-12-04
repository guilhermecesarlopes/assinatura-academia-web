'use client';

import type { Category, GymRegistrationResponse, Modality } from '@assinatura-academia/contracts';
import {
  GymRegistrationRequestSchema,
  GymRegistrationResponseSchema,
} from '@assinatura-academia/contracts';
import Link from 'next/link';
import type { FormEvent, ReactNode } from 'react';
import { useState } from 'react';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Field } from '@/components/ui/Field';
import { Select } from '@/components/ui/Select';
import { apiClient } from '@/lib/api/client';
import { lookupCep } from '@/lib/cep';

const digits = (v: string) => v.replace(/\D/g, '');

// Aceita "-23.56, -46.69" (como o Google Maps copia) ou com ponto e vírgula.
function parseCoords(v: string): { latitude: number; longitude: number } | null {
  const m = v.trim().match(/^(-?\d{1,2}(?:[.,]\d+)?)\s*[,;\s]\s*(-?\d{1,3}(?:[.,]\d+)?)$/);
  if (!m?.[1] || !m[2]) return null;
  const latitude = Number(m[1].replace(',', '.'));
  const longitude = Number(m[2].replace(',', '.'));
  return Number.isFinite(latitude) && Number.isFinite(longitude) ? { latitude, longitude } : null;
}

const FIELD_LABEL: Record<string, string> = {
  name: 'Nome da academia',
  legalName: 'Razão social',
  cnpj: 'CNPJ',
  phone: 'Telefone',
  postalCode: 'CEP',
  addressLine: 'Endereço',
  city: 'Cidade',
  state: 'UF',
  latitude: 'Localização',
  longitude: 'Localização',
  requestedCategoryId: 'Categoria',
  modalityIds: 'Modalidades',
  defaultHourlyCapacity: 'Capacidade',
  checkinRadiusM: 'Raio do check-in',
  'bankAccount.holderName': 'Titular',
  'bankAccount.holderDocument': 'CPF/CNPJ do titular',
  'bankAccount.bankCode': 'Banco',
  'bankAccount.branch': 'Agência',
  'bankAccount.account': 'Conta',
  'bankAccount.accountDigit': 'Dígito',
};

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Card title={title}>
      <div className="grid gap-4 sm:grid-cols-2">{children}</div>
    </Card>
  );
}

export function GymSignupForm({
  categories,
  modalities,
}: {
  categories: readonly Category[];
  modalities: readonly Modality[];
}) {
  const [f, setF] = useState({
    name: '',
    legalName: '',
    cnpj: '',
    phone: '',
    postalCode: '',
    street: '',
    number: '',
    district: '',
    city: '',
    state: '',
    coords: '',
    requestedCategoryId: categories[0]?.id ?? '',
    defaultHourlyCapacity: '20',
    checkinRadiusM: '150',
    holderName: '',
    holderDocument: '',
    bankCode: '',
    branch: '',
    account: '',
    accountDigit: '',
    accountType: 'checking',
  });
  const [modalityIds, setModalityIds] = useState<readonly string[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [locating, setLocating] = useState(false);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<GymRegistrationResponse | null>(null);

  const set = (k: keyof typeof f) => (e: { target: { value: string } }) =>
    setF((prev) => ({ ...prev, [k]: e.target.value }));

  async function onCepBlur() {
    const address = await lookupCep(digits(f.postalCode));
    if (!address) return;
    setF((prev) => ({
      ...prev,
      street: prev.street || address.street,
      district: prev.district || address.district,
      city: address.city,
      state: address.state,
    }));
  }

  function useMyLocation() {
    if (!('geolocation' in navigator)) {
      setErrors((e) => ({ ...e, latitude: 'Este navegador não informa a localização.' }));
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        setF((prev) => ({
          ...prev,
          coords: `${pos.coords.latitude.toFixed(6)}, ${pos.coords.longitude.toFixed(6)}`,
        }));
      },
      () => {
        setLocating(false);
        setErrors((e) => ({
          ...e,
          latitude: 'Não deu para pegar a localização. Cole as coordenadas do Google Maps.',
        }));
      },
      { enableHighAccuracy: true, timeout: 15_000 },
    );
  }

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFormError(null);
    const coords = parseCoords(f.coords);
    const addressLine = [`${f.street.trim()}, ${f.number.trim()}`, f.district.trim()]
      .filter((p) => p && p !== ',')
      .join(' - ');
    const parsed = GymRegistrationRequestSchema.safeParse({
      name: f.name,
      legalName: f.legalName,
      cnpj: digits(f.cnpj),
      phone: digits(f.phone),
      addressLine,
      city: f.city,
      state: f.state.trim().toUpperCase(),
      postalCode: digits(f.postalCode),
      latitude: coords?.latitude,
      longitude: coords?.longitude,
      requestedCategoryId: f.requestedCategoryId,
      modalityIds,
      defaultHourlyCapacity: Number(f.defaultHourlyCapacity),
      checkinRadiusM: Number(f.checkinRadiusM),
      bankAccount: {
        holderName: f.holderName,
        holderDocument: digits(f.holderDocument),
        bankCode: digits(f.bankCode),
        branch: digits(f.branch),
        account: digits(f.account),
        accountDigit: f.accountDigit.trim(),
        type: f.accountType,
      },
    });
    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path.join('.');
        if (!next[key]) next[key] = 'Confira este campo.';
      }
      if (!f.street.trim() || !f.number.trim()) next['addressLine'] = 'Informe rua e número.';
      setErrors(next);
      const labels = [...new Set(Object.keys(next).map((k) => FIELD_LABEL[k] ?? k))];
      setFormError(`Confira: ${labels.join(', ')}.`);
      return;
    }
    setErrors({});
    setBusy(true);
    const res = await apiClient('/gyms/register', GymRegistrationResponseSchema, {
      method: 'POST',
      body: parsed.data,
    });
    setBusy(false);
    if (!res.ok) {
      setFormError(res.message);
      return;
    }
    setDone(res.data);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  if (done) {
    return (
      <Card title="Cadastro enviado">
        <div className="space-y-4">
          <Alert tone="success">
            Recebemos o cadastro de {f.name}. Agora ele passa pela análise da equipe da plataforma.
            Enquanto isso, você já pode conhecer o painel.
          </Alert>
          <Link
            href={`/academia/${done.id}`}
            className="inline-flex rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700"
          >
            Ir para o painel da academia
          </Link>
        </div>
      </Card>
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-6" noValidate>
      <Section title="Academia">
        <Field
          label="Nome da academia"
          value={f.name}
          onChange={set('name')}
          error={errors['name']}
          required
        />
        <Field
          label="Razão social"
          value={f.legalName}
          onChange={set('legalName')}
          error={errors['legalName']}
          required
        />
        <Field
          label="CNPJ"
          inputMode="numeric"
          placeholder="00.000.000/0000-00"
          value={f.cnpj}
          onChange={set('cnpj')}
          error={errors['cnpj']}
          required
        />
        <Field
          label="Telefone"
          type="tel"
          placeholder="(11) 99999-9999"
          value={f.phone}
          onChange={set('phone')}
          error={errors['phone']}
          required
        />
      </Section>

      <Section title="Endereço">
        <Field
          label="CEP"
          inputMode="numeric"
          placeholder="00000-000"
          value={f.postalCode}
          onChange={set('postalCode')}
          onBlur={() => void onCepBlur()}
          error={errors['postalCode']}
          hint="Preenche o endereço sozinho."
          required
        />
        <div className="hidden sm:block" />
        <Field
          label="Rua"
          value={f.street}
          onChange={set('street')}
          error={errors['addressLine']}
          required
        />
        <Field label="Número e complemento" value={f.number} onChange={set('number')} required />
        <Field label="Bairro" value={f.district} onChange={set('district')} />
        <div className="grid grid-cols-[1fr_5rem] gap-3">
          <Field
            label="Cidade"
            value={f.city}
            onChange={set('city')}
            error={errors['city']}
            required
          />
          <Field
            label="UF"
            maxLength={2}
            value={f.state}
            onChange={set('state')}
            error={errors['state']}
            required
          />
        </div>
        <div className="space-y-2 sm:col-span-2">
          <Field
            label="Localização (latitude, longitude)"
            placeholder="-23.566600, -46.691500"
            value={f.coords}
            onChange={set('coords')}
            error={errors['latitude'] ?? errors['longitude']}
            hint="É onde o app confere se o aluno está na academia. No Google Maps, clique com o botão direito na entrada e copie as coordenadas."
            required
          />
          <div className="flex flex-wrap gap-3 text-sm">
            <Button type="button" variant="secondary" onClick={useMyLocation} disabled={locating}>
              {locating ? 'Localizando…' : '📍 Estou na academia: usar minha localização'}
            </Button>
            {parseCoords(f.coords) ? (
              <a
                className="self-center text-brand-700 hover:underline"
                target="_blank"
                rel="noreferrer noopener"
                href={`https://www.openstreetmap.org/?mlat=${parseCoords(f.coords)?.latitude}&mlon=${parseCoords(f.coords)?.longitude}#map=18/${parseCoords(f.coords)?.latitude}/${parseCoords(f.coords)?.longitude}`}
              >
                Conferir no mapa
              </a>
            ) : null}
          </div>
        </div>
      </Section>

      <Card title="Estrutura">
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <Select
              label="Categoria pretendida"
              value={f.requestedCategoryId}
              onChange={set('requestedCategoryId')}
              error={errors['requestedCategoryId']}
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
            <Field
              label="Alunos da plataforma por hora"
              type="number"
              min={1}
              max={500}
              value={f.defaultHourlyCapacity}
              onChange={set('defaultHourlyCapacity')}
              error={errors['defaultHourlyCapacity']}
              required
            />
            <Field
              label="Raio do check-in (m)"
              type="number"
              min={30}
              max={1000}
              value={f.checkinRadiusM}
              onChange={set('checkinRadiusM')}
              error={errors['checkinRadiusM']}
              hint="Distância máxima da entrada."
            />
          </div>
          <p className="text-xs text-slate-500">
            A categoria final é definida na análise, conforme estrutura e preço da academia.
          </p>
          <fieldset>
            <legend className="mb-2 text-sm font-medium text-slate-700">Modalidades</legend>
            <div className="flex flex-wrap gap-2">
              {modalities.map((m) => {
                const checked = modalityIds.includes(m.id);
                return (
                  <label
                    key={m.id}
                    className={`cursor-pointer rounded-full px-3 py-1 text-sm ring-1 ${
                      checked
                        ? 'bg-brand-50 text-brand-700 ring-brand-500'
                        : 'text-slate-700 ring-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    <input
                      type="checkbox"
                      className="sr-only"
                      checked={checked}
                      onChange={() =>
                        setModalityIds((ids) =>
                          checked ? ids.filter((id) => id !== m.id) : [...ids, m.id],
                        )
                      }
                    />
                    {m.name}
                  </label>
                );
              })}
            </div>
            {errors['modalityIds'] ? (
              <p className="mt-1 text-sm text-red-600">Escolha pelo menos uma modalidade.</p>
            ) : null}
          </fieldset>
        </div>
      </Card>

      <Section title="Conta para receber os repasses">
        <Field
          label="Titular"
          value={f.holderName}
          onChange={set('holderName')}
          error={errors['bankAccount.holderName']}
          required
        />
        <Field
          label="CPF ou CNPJ do titular"
          inputMode="numeric"
          value={f.holderDocument}
          onChange={set('holderDocument')}
          error={errors['bankAccount.holderDocument']}
          required
        />
        <Field
          label="Código do banco"
          inputMode="numeric"
          placeholder="341"
          maxLength={3}
          value={f.bankCode}
          onChange={set('bankCode')}
          error={errors['bankAccount.bankCode']}
          required
        />
        <Select label="Tipo de conta" value={f.accountType} onChange={set('accountType')}>
          <option value="checking">Corrente</option>
          <option value="savings">Poupança</option>
        </Select>
        <Field
          label="Agência (sem dígito)"
          inputMode="numeric"
          value={f.branch}
          onChange={set('branch')}
          error={errors['bankAccount.branch']}
          required
        />
        <div className="grid grid-cols-[1fr_5rem] gap-3">
          <Field
            label="Conta"
            inputMode="numeric"
            value={f.account}
            onChange={set('account')}
            error={errors['bankAccount.account']}
            required
          />
          <Field
            label="Dígito"
            maxLength={2}
            value={f.accountDigit}
            onChange={set('accountDigit')}
            error={errors['bankAccount.accountDigit']}
            required
          />
        </div>
        <p className="text-xs text-slate-500 sm:col-span-2">
          Os dados bancários só são vistos pela equipe financeira da plataforma, para pagar os
          repasses.
        </p>
      </Section>

      {formError ? <Alert tone="error">{formError}</Alert> : null}
      <Button type="submit" disabled={busy} className="w-full sm:w-auto">
        {busy ? 'Enviando…' : 'Enviar cadastro para análise'}
      </Button>
    </form>
  );
}
