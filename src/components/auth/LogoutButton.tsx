'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { signOut } from '@/lib/auth';

export function LogoutButton() {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  return (
    <Button
      variant="ghost"
      disabled={pending}
      onClick={async () => {
        setPending(true);
        await signOut();
        router.replace('/entrar');
        router.refresh();
      }}
    >
      Sair
    </Button>
  );
}
