import type { Metadata } from "next";
import { Header } from "@/components/Header";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = { title: "Log in" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ mode?: string; error?: string }>;
}) {
  const sp = await searchParams;
  return (
    <>
      <Header />
      <main className="mx-auto max-w-md px-4 py-10">
        <LoginForm initialMode={sp.mode === "signup" ? "signup" : "login"} confirmError={sp.error === "confirm"} />
      </main>
    </>
  );
}
