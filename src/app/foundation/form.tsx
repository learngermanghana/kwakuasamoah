"use client";

import { useActionState, useState } from "react";
import { LockKeyhole } from "lucide-react";
import { donate } from "./action";

export function DonationForm({ enabled }: { enabled: boolean }) {
  const [amount, setAmount] = useState("50");
  const [error, action, pending] = useActionState(donate, "");
  const input = "mt-2 w-full rounded-xl border border-slate-300 bg-white p-3 text-base font-normal";
  return (
    <form action={action} className="space-y-5">
      <fieldset className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <legend className="mb-3 text-sm font-semibold">Choose a one-time gift from GH₵1</legend>
        {[10, 25, 50, 100].map(value => (
          <button type="button" key={value} aria-pressed={Number(amount) === value}
            onClick={() => setAmount(String(value))}
            className="cursor-pointer rounded-xl border border-teal-700 py-3 font-semibold text-teal-800 hover:bg-teal-50 aria-pressed:bg-teal-700 aria-pressed:text-white">
            GH₵{value}
          </button>
        ))}
      </fieldset>
      <label className="block text-sm font-semibold">Or enter your own amount (GH₵)
        <input className={input} name="amount" required type="number" min="1" max="9999999.99" step="0.01"
          inputMode="decimal" value={amount} onChange={event => setAmount(event.target.value)} />
      </label>
      {enabled && <label className="block text-sm font-semibold">Your name
        <input className={input} name="name" autoComplete="name" required maxLength={120} />
      </label>}
      {enabled && <label className="block text-sm font-semibold">Email for your receipt
        <input className={input} name="email" autoComplete="email" required type="email" maxLength={254} />
      </label>}
      <button disabled={!enabled || pending} className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#0b2d4f] p-4 font-bold text-white hover:bg-teal-800 disabled:cursor-default disabled:opacity-60">
        <LockKeyhole size={17} aria-hidden />{pending ? "Opening Paystack…" : "Donate with Paystack"}
      </button>
      {error && <p role="alert" className="text-red-800">{error}</p>}
      <p className="text-center text-sm text-slate-600">{enabled ? "Sedifex records your donation. Review the total, including any processing fee, on Paystack before paying." : "Online donations are currently unavailable."}</p>
    </form>
  );
}
