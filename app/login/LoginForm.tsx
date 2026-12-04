"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Spinner } from "@/components/ui";
import { createClient } from "@/lib/supabase/client";

type Mode = "login" | "signup" | "reset";

export function LoginForm({ initialMode, confirmError }: { initialMode: Mode; confirmError: boolean }) {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>(initialMode);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(
    confirmError ? "That confirmation link is invalid or has expired. Try logging in or signing up again." : null,
  );
  const [info, setInfo] = useState<string | null>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setInfo(null);
    const supabase = createClient();
    try {
      if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: `${window.location.origin}/auth/confirm?next=/dashboard` },
        });
        if (error) throw error;
        if (data.session) {
          router.push("/dashboard");
          router.refresh();
        } else {
          setInfo("Almost there! Check your email and tap the confirmation link to finish creating your account.");
        }
      } else if (mode === "login") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        router.push("/dashboard");
        router.refresh();
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/auth/confirm?next=/dashboard/password`,
        });
        if (error) throw error;
        setInfo("If that email has an account, we've sent a link to reset your password.");
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Something went wrong.";
      setError(
        /invalid login/i.test(msg)
          ? "Wrong email or password."
          : /not confirmed/i.test(msg)
            ? "Please confirm your email first. Check your inbox."
            : msg,
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="card">
      <h1 className="font-display text-2xl font-bold text-white">
        {mode === "signup" ? "Create your shirt" : mode === "login" ? "Welcome back" : "Reset password"}
      </h1>
      <p className="mt-1 text-sm text-white/60">
        {mode === "signup"
          ? "Make an account to set up your sign-out shirt and get your link and QR code."
          : mode === "login"
            ? "Log in to see your shirt and everyone who signed it."
            : "We'll email you a link to set a new password."}
      </p>

      <form onSubmit={submit} className="mt-5 space-y-4">
        <label className="block">
          <span className="text-sm font-semibold text-white">Email</span>
          <input
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="input mt-1"
            placeholder="you@example.com"
          />
        </label>
        {mode !== "reset" && (
          <label className="block">
            <span className="text-sm font-semibold text-white">Password</span>
            <input
              type="password"
              required
              minLength={6}
              autoComplete={mode === "signup" ? "new-password" : "current-password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="input mt-1"
              placeholder={mode === "signup" ? "At least 6 characters" : "Your password"}
            />
          </label>
        )}
        {error && <p className="rounded-2xl bg-red-500/10 p-3 text-sm text-red-300 ring-1 ring-red-500/30">{error}</p>}
        {info && <p className="rounded-2xl bg-green-500/10 p-3 text-sm text-green-300 ring-1 ring-green-500/30">{info}</p>}
        <button type="submit" className="btn-primary w-full" disabled={busy}>
          {busy ? <Spinner /> : null}
          {mode === "signup" ? "Create account" : mode === "login" ? "Log in" : "Send reset link"}
        </button>
      </form>

      <div className="mt-5 space-y-2 text-center text-sm text-white/60">
        {mode === "login" && (
          <>
            <p>
              New here?{" "}
              <button type="button" className="font-semibold text-brand" onClick={() => setMode("signup")}>
                Create an account
              </button>
            </p>
            <p>
              <button type="button" className="text-white/50 underline" onClick={() => setMode("reset")}>
                Forgot password?
              </button>
            </p>
          </>
        )}
        {mode !== "login" && (
          <p>
            Already have an account?{" "}
            <button type="button" className="font-semibold text-brand" onClick={() => setMode("login")}>
              Log in
            </button>
          </p>
        )}
      </div>
    </div>
  );
}
