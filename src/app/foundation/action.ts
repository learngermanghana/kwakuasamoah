"use server";

import { redirect } from "next/navigation";
import { checkout } from "./donation";

export async function donate(_: string, form: FormData) {
  const result = await checkout(form);
  if (result.url) redirect(result.url);
  return result.error ?? "Checkout is unavailable.";
}
