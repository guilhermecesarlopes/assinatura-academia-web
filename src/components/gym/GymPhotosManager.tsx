'use client';

import type { GymPhoto } from '@assinatura-academia/contracts';
import {
  GymPhotoSchema,
  MAX_GYM_PHOTO_BYTES,
  MAX_GYM_PHOTOS,
} from '@assinatura-academia/contracts';
import { useRouter } from 'next/navigation';
import type { ChangeEvent } from 'react';
import { useRef, useState } from 'react';
import { z } from 'zod';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { apiClient, apiUpload } from '@/lib/api/client';
import { prepareImage } from '@/lib/image';

// Fotos da academia: enviar (várias de uma vez), escolher a fachada (obrigatória para aprovação;
// é a miniatura do app) e remover com confirmação na própria foto.
export function GymPhotosManager({
  gymId,
  photos,
}: {
  gymId: string;
  photos: readonly GymPhoto[];
}) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [confirming, setConfirming] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const free = MAX_GYM_PHOTOS - photos.length;
  const hasFacade = photos.some((p) => p.isFacade);

  async function onFiles(e: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (files.length === 0) return;
    setError(null);
    const batch = files.slice(0, free);
    const problems: string[] = [];
    if (files.length > free)
      problems.push(`Só cabem mais ${free} foto(s); as demais ficaram de fora.`);
    for (const [i, file] of batch.entries()) {
      setBusy(`Enviando ${i + 1} de ${batch.length}…`);
      const blob = await prepareImage(file, MAX_GYM_PHOTO_BYTES);
      if (!blob) {
        problems.push(`${file.name}: não é uma imagem válida.`);
        continue;
      }
      const res = await apiUpload(
        `/gyms/${encodeURIComponent(gymId)}/photos`,
        GymPhotoSchema,
        blob,
      );
      if (!res.ok) problems.push(`${file.name}: ${res.message}`);
    }
    setBusy(null);
    if (problems.length > 0) setError(problems.join(' '));
    router.refresh();
  }

  async function markFacade(photoId: string) {
    setError(null);
    setBusy('Salvando…');
    const res = await apiClient(
      `/gyms/${encodeURIComponent(gymId)}/photos/${encodeURIComponent(photoId)}/facade`,
      GymPhotoSchema,
      { method: 'PUT' },
    );
    setBusy(null);
    if (!res.ok) {
      setError(res.message);
      return;
    }
    router.refresh();
  }

  async function remove(photoId: string) {
    setError(null);
    setBusy('Removendo…');
    const res = await apiClient(
      `/gyms/${encodeURIComponent(gymId)}/photos/${encodeURIComponent(photoId)}`,
      z.null(),
      { method: 'DELETE' },
    );
    setBusy(null);
    setConfirming(null);
    if (!res.ok) {
      setError(res.message);
      return;
    }
    router.refresh();
  }

  return (
    <div className="space-y-4">
      {photos.length === 0 ? (
        <p className="text-sm text-slate-500">
          Nenhuma foto ainda. Comece pela <strong>fachada</strong>: ela é obrigatória para a
          aprovação e é a foto que o atleta vê no mapa do app.
        </p>
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {photos.map((photo, i) => (
            <li
              key={photo.id}
              className="relative overflow-hidden rounded-lg border border-slate-200"
            >
              {/* Foto servida pela API via proxy; tamanho já reduzido no envio. */}
              <img
                src={`/api${photo.path}`}
                alt={`Foto ${i + 1} da academia`}
                className="aspect-[4/3] w-full object-cover"
                loading="lazy"
              />
              {photo.isFacade ? (
                <span className="absolute left-2 top-2 rounded-full bg-white px-2 py-0.5 text-xs font-semibold text-slate-900 shadow">
                  Fachada
                </span>
              ) : null}
              <div className="absolute inset-x-0 bottom-0 flex flex-wrap justify-end gap-1 bg-gradient-to-t from-black/60 to-transparent p-2">
                {!photo.isFacade && confirming !== photo.id ? (
                  <Button
                    variant="secondary"
                    className="px-2 py-1 text-xs"
                    disabled={busy !== null}
                    aria-label={`Usar a foto ${i + 1} como fachada`}
                    onClick={() => void markFacade(photo.id)}
                  >
                    Usar como fachada
                  </Button>
                ) : null}
                {confirming === photo.id ? (
                  <>
                    <Button
                      variant="danger"
                      className="px-2 py-1 text-xs"
                      disabled={busy !== null}
                      onClick={() => void remove(photo.id)}
                    >
                      Remover
                    </Button>
                    <Button
                      variant="secondary"
                      className="px-2 py-1 text-xs"
                      onClick={() => setConfirming(null)}
                    >
                      Cancelar
                    </Button>
                  </>
                ) : (
                  <Button
                    variant="secondary"
                    className="px-2 py-1 text-xs"
                    aria-label={`Remover foto ${i + 1}`}
                    onClick={() => setConfirming(photo.id)}
                  >
                    Remover
                  </Button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      <input
        ref={input}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple
        className="sr-only"
        onChange={(e) => void onFiles(e)}
        aria-label="Escolher fotos"
      />
      <div className="flex flex-wrap items-center gap-3">
        <Button
          type="button"
          variant="secondary"
          disabled={busy !== null || free <= 0}
          onClick={() => input.current?.click()}
        >
          {busy ?? 'Adicionar fotos'}
        </Button>
        <span className="text-xs text-slate-500">
          {photos.length} de {MAX_GYM_PHOTOS} · JPEG, PNG ou WebP. A foto é reduzida antes do envio.
        </span>
      </div>
      {photos.length > 0 && !hasFacade ? (
        <Alert tone="error">
          Marque qual foto é a fachada: é obrigatória para a aprovação e aparece no app.
        </Alert>
      ) : null}
      {error ? <Alert tone="error">{error}</Alert> : null}
    </div>
  );
}
