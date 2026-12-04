"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

type Result = { ok: true } | { ok: false; error: string };

export async function updateShirt(input: {
  owner_name: string;
  department: string;
  school: string;
  class_year: number | null;
  class_side: "front" | "back";
  shirt_color: string;
  notify_email: boolean;
}): Promise<Result> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Please log in again." };

  const owner_name = String(input.owner_name ?? "").trim().slice(0, 60);
  const department = String(input.department ?? "").trim().slice(0, 80);
  const school = String(input.school ?? "").trim().slice(0, 80);
  const class_year =
    input.class_year && Number.isInteger(input.class_year) && input.class_year >= 1990 && input.class_year <= 2100
      ? input.class_year
      : null;
  const class_side = input.class_side === "front" ? "front" : "back";
  const shirt_color = /^#[0-9a-fA-F]{6}$/.test(input.shirt_color) ? input.shirt_color : "#ffffff";
  if (!owner_name) return { ok: false, error: "Please add your name." };

  const { error } = await supabase
    .from("shirts")
    .update({
      owner_name,
      department,
      school,
      class_year,
      class_side,
      shirt_color,
      notify_email: !!input.notify_email,
      updated_at: new Date().toISOString(),
    })
    .eq("owner_id", user.id);
  if (error) return { ok: false, error: "Couldn't save your shirt. Please try again." };
  revalidatePath("/dashboard");
  return { ok: true };
}

export async function saveBank(
  input: { bank_name: string; account_number: string; account_name: string } | null,
): Promise<Result> {
  const supabase = await createClient();
  const { data: shirt } = await supabase.rpc("ensure_my_shirt");
  const shirtId = (shirt as { id?: string } | null)?.id;
  if (!shirtId) return { ok: false, error: "Please log in again." };

  if (input === null) {
    const { error } = await supabase.from("bank_details").delete().eq("shirt_id", shirtId);
    if (error) return { ok: false, error: "Couldn't remove your bank details." };
    revalidatePath("/dashboard");
    return { ok: true };
  }

  const bank_name = String(input.bank_name ?? "").trim().slice(0, 60);
  const account_number = String(input.account_number ?? "").replace(/\D/g, "");
  const account_name = String(input.account_name ?? "").trim().slice(0, 80);
  if (bank_name.length < 2) return { ok: false, error: "Enter your bank's name." };
  if (!/^\d{10}$/.test(account_number)) return { ok: false, error: "Account number should be 10 digits." };
  if (account_name.length < 2) return { ok: false, error: "Enter the account name." };

  const { error } = await supabase
    .from("bank_details")
    .upsert({ shirt_id: shirtId, bank_name, account_number, account_name, updated_at: new Date().toISOString() });
  if (error) return { ok: false, error: "Couldn't save your bank details." };
  revalidatePath("/dashboard");
  return { ok: true };
}

export async function openSigning(): Promise<Result> {
  const supabase = await createClient();
  const { data: shirt } = await supabase.rpc("ensure_my_shirt");
  if (!(shirt as { owner_name?: string } | null)?.owner_name) {
    return { ok: false, error: "Add your name in Settings before opening your shirt." };
  }
  const { data, error } = await supabase.rpc("open_signing");
  if (error) return { ok: false, error: "Couldn't open signing. Please try again." };
  if ((data as { error?: string })?.error === "already_opened") {
    return { ok: false, error: "Your shirt has already been opened for signing." };
  }
  revalidatePath("/dashboard");
  return { ok: true };
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}
