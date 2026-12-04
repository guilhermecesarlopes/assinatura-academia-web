'use client';

import { z } from 'zod';
import { apiClient } from './api/client';

// Login e cadastro pelo Better Auth da API (rotas /auth/*). A resposta só é validada no mínimo
// necessário: quem manda nos dados do usuário é /me.
const AuthResponseSchema = z.object({ user: z.object({ id: z.string() }) });
const SignOutSchema = z.object({ success: z.boolean() });

export const signIn = (email: string, password: string) =>
  apiClient('/auth/sign-in/email', AuthResponseSchema, {
    method: 'POST',
    body: { email, password },
  });

export const signUp = (name: string, email: string, password: string) =>
  apiClient('/auth/sign-up/email', AuthResponseSchema, {
    method: 'POST',
    body: { name, email, password },
  });

export const signOut = () =>
  apiClient('/auth/sign-out', SignOutSchema, { method: 'POST', body: {} });
