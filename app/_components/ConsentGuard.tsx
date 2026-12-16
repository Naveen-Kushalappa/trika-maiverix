'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { hasConsent } from '@/lib/consent';

// Renders its children only when consent is on record; otherwise sends the user to /consent.
export default function ConsentGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [allowed, setAllowed] = useState(false);

  useEffect(() => {
    let ok = false;
    try {
      ok = hasConsent(sessionStorage);
    } catch {
      ok = false;
    }
    if (ok) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setAllowed(true);
    } else {
      router.replace('/consent');
    }
  }, [router]);

  if (!allowed) return null;
  return <>{children}</>;
}
