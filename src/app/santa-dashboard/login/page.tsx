'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { createSupabaseBrowserClient } from '@/lib/supabase/client';

export default function SantaLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const supabase = createSupabaseBrowserClient();
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (signInError) {
        setError(signInError.message);
        setLoading(false);
        return;
      }

      router.push('/santa-dashboard');
      router.refresh();
    } catch {
      setError('Unable to reach authentication service. Please try again.');
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen w-full flex items-center justify-center p-6 bg-surface">
      <section className="w-full max-w-md bg-surface-container-low rounded-xl border-4 border-dashed border-primary p-8 shadow-[8px_8px_0px_#26211D] flex flex-col gap-6">
        <div className="flex flex-col items-center text-center gap-2">
          <div className="inline-flex items-center bg-sunshine text-on-sunshine px-4 py-1 rounded-full border-2 border-on-surface shadow-[2px_2px_0px_#26211D]">
            <span className="font-label text-label-sm">NORTH POLE ADMIN</span>
          </div>
          <h1 className="font-display text-headline-lg text-primary mt-2">
            Santa&apos;s Private Desk 🎅
          </h1>
          <p className="font-body text-body-sm text-outline">
            Owner sign-in required to view wishes and delivery logs.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-sm text-on-surface">Owner Email</span>
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="santa@gmail.com"
              className="w-full rounded-md border-2 border-on-surface bg-surface text-on-surface px-3 py-2 font-body text-body-md focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </label>

          <label className="flex flex-col gap-1">
            <span className="font-label text-label-sm text-on-surface">Password</span>
            <input
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-md border-2 border-on-surface bg-surface text-on-surface px-3 py-2 font-body text-body-md focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </label>

          {error && (
            <div
              role="alert"
              className="bg-primary-container text-on-primary-container border-2 border-primary rounded-md px-3 py-2 font-body text-body-sm"
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="mt-2 bg-secondary text-on-secondary font-label px-6 py-3 rounded-lg border-2 border-on-surface shadow-[4px_4px_0px_#26211D] active:shadow-[2px_2px_0px_#26211D] disabled:opacity-60 cursor-pointer"
          >
            {loading ? 'Checking Naughty/Nice List...' : 'SIGN IN TO DASHBOARD 🎄'}
          </button>
        </form>
      </section>
    </main>
  );
}
