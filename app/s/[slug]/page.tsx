import type { Metadata } from "next";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { Footer, Header } from "@/components/Header";
import { SignFlow } from "@/components/SignFlow";
import { DEVICE_COOKIE, getPublicShirt, getSignerStatus } from "@/lib/server-utils";
import { classLabel, firstName, possessive } from "@/lib/shirt";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const shirt = await getPublicShirt(slug);
  if (!shirt) return { title: "Shirt not found" };
  const name = shirt.owner_name || "A final-year student";
  const cls = classLabel(shirt.class_year);
  const title = `Sign ${possessive(name)} shirt 🎓`;
  const description = `${firstName(name)} is signing out${cls ? `, ${cls}` : ""}! Add your name and signature to their virtual sign-out shirt. The link is open for 24 hours.`;
  return {
    title,
    description,
    openGraph: { title, description, type: "website", url: `/s/${slug}` },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default async function SignPage({ params }: Params) {
  const { slug } = await params;
  const shirt = await getPublicShirt(slug);
  if (!shirt) notFound();
  const device = (await cookies()).get(DEVICE_COOKIE)?.value;
  const status = await getSignerStatus(slug, device);

  return (
    <>
      <Header />
      <main className="mx-auto max-w-xl px-4 pb-10 pt-8">
        <SignFlow shirt={shirt} initialSigned={status.signed} initialBank={status.bank} serverNow={Date.now()} />
      </main>
      <Footer />
    </>
  );
}
