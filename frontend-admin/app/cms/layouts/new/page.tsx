'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

export default function NewLayoutPage() {
  const router = useRouter();

  useEffect(() => {
    // Redirect to layouts list for now
    // TODO: Implement create layout form
    router.push('/cms/layouts');
  }, [router]);

  return (
    <div className="flex items-center justify-center min-h-screen">
      <p>Redirecting to layouts...</p>
    </div>
  );
}
