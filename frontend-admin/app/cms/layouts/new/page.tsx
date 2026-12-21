'use client';

import { useRouter } from 'next/navigation';

export default function NewLayoutPage() {
  const router = useRouter();

  return (
    <div className="flex flex-col items-center justify-center min-h-screen gap-4">
      <h1 className="text-2xl font-bold">Create New Layout</h1>
      <p className="text-gray-600">Layout builder coming soon!</p>
      <button
        onClick={() => router.push('/cms/layouts')}
        className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
      >
        Back to Layouts
      </button>
    </div>
  );
}
