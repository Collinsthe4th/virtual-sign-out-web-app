import { createClient } from "@/lib/supabase/server";
import { Logo } from "./Logo";
import { Menu } from "./Menu";

export async function Header() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-ink/85 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4">
        <Logo />
        <Menu loggedIn={!!user} />
      </div>
    </header>
  );
}

export function Footer() {
  return (
    <footer className="mt-16 border-t border-white/10 py-8 text-center text-sm text-white/40">
      <p>
        Made for final-year students 🎓 ·{" "}
        <a href="/support" className="text-brand hover:underline">
          Support the app ☕
        </a>
      </p>
    </footer>
  );
}
