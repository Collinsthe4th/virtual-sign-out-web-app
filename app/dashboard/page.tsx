import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Header } from "@/components/Header";
import { Dashboard } from "./Dashboard";
import { createClient } from "@/lib/supabase/server";
import { siteUrl } from "@/lib/server-utils";
import { rowToOwnerSig, type Bank, type OwnerShirt, type SignatureRow } from "@/lib/shirt";

export const metadata: Metadata = { title: "My shirt" };
export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: shirtData, error } = await supabase.rpc("ensure_my_shirt");
  if (error || !shirtData) {
    return (
      <>
        <Header />
        <main className="mx-auto max-w-xl px-4 py-16 text-center text-white/70">
          We couldn&apos;t load your shirt. Please refresh the page.
        </main>
      </>
    );
  }
  const shirt = shirtData as OwnerShirt;

  const [{ data: rows }, { data: bank }] = await Promise.all([
    supabase
      .from("signatures")
      .select("id, signer_name, message, kind, paths, sig_text, font, ink_color, side, x, y, width, rotation, created_at")
      .eq("shirt_id", shirt.id)
      .order("created_at", { ascending: false }),
    supabase.from("bank_details").select("bank_name, account_number, account_name").eq("shirt_id", shirt.id).maybeSingle(),
  ]);

  return (
    <>
      <Header />
      <main className="mx-auto max-w-3xl px-4 pb-24 pt-6">
        <Dashboard
          shirt={shirt}
          signatures={((rows ?? []) as SignatureRow[]).map(rowToOwnerSig)}
          bank={(bank as Bank | null) ?? null}
          shareUrl={`${siteUrl()}/s/${shirt.slug}`}
          email={user.email ?? ""}
          serverNow={Date.now()}
        />
      </main>
    </>
  );
}
