"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Spinner } from "@/components/ui";
import { Logo } from "@/components/Logo";
import { createClient } from "@/lib/supabase/client";

export default function NewPasswordPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  return (
    <main className="mx-auto max-w-md px-4 py-10">
      <div className="mb-6">
        <Logo />
      </div>
      <form
        className="card space-y-4"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setError(null);
          const { error } = await createClient().auth.updateUser({ password });
          setBusy(false);
          if (error) setError(error.message);
          else {
            router.push("/dashboard");
            router.refresh();
          }
        }}
      >
        <h1 className="font-display text-2xl font-bold text-white">Set a new password</h1>
        <input
          type="password"
          required
          minLength={6}
          autoComplete="new-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="input"
          placeholder="New password"
        />
        {error && <p className="text-sm text-red-300">{error}</p>}
        <button type="submit" className="btn-primary w-full" disabled={busy}>
          {busy ? <Spinner /> : null} Save password
        </button>
      </form>
    </main>
  );
}
