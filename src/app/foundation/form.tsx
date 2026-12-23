"use client";

import { useActionState, useState } from "react";
import { LockKeyhole } from "lucide-react";
import { donate } from "./action";

// Bank of Ghana mid-rate. Keep the reference date and rate together.
const fx = { ghsPerUsd: 12, date: "18 Dec 2026" };

function estimate(ghs: number) {
  const usd = ghs / fx.ghsPerUsd;
  return usd < 0.01 ? "< US$0.01" : "≈ US$" + usd.toFixed(2);
}

export function DonationForm({ enabled }: { enabled: boolean }) {
  const [amount, setAmount] = useState("50");
  const [error, action, pending] = useActionState(donate, "");
  const input = "mt-2 w-full rounded-xl border border-slate-300 bg-white p-3 text-base font-normal";
  return (
    <form action={action} className="space-y-5">
      <fieldset className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <legend className="mb-3 text-sm font-semibold">Make a one-time gift of any amount</legend>
        {[10, 25, 50, 100].map(value => (
          <button type="button" key={value} aria-pressed={Number(amount) === value}
            onClick={() => setAmount(String(value))}
            className="cursor-pointer rounded-xl border border-teal-700 py-3 font-semibold text-teal-800 hover:bg-teal-50 aria-pressed:bg-teal-700 aria-pressed:text-white">
            GH₵{value}
            <span className="block text-xs font-normal">({estimate(value)})</span>
          </button>
        ))}
      </fieldset>
      <label className="block text-sm font-semibold">Or enter your own amount (GH₵)
        <input className={input} name="amount" required type="number" min="0.01" max="9999999.99" step="0.01"
          inputMode="decimal" value={amount} onChange={event => setAmount(event.target.value)} />
      </label>
      <div className="space-y-1 text-sm text-slate-600">
        <output className="block font-semibold text-teal-800">
          {Number(amount) > 0 && Number(amount) <= 9999999.99 ? estimate(Number(amount)) : ""}
        </output>
        <p>Payment is in Ghana cedis. USD estimates use the Bank of Ghana rate of GH₵{fx.ghsPerUsd} per US$1 on {fx.date}. Your bank’s rate may differ.</p>
      </div>
      {enabled && <label className="block text-sm font-semibold">Your name
        <input className={input} name="name" autoComplete="name" required maxLength={120} />
      </label>}
      {enabled && <label className="block text-sm font-semibold">Email for your receipt
        <input className={input} name="email" autoComplete="email" required type="email" maxLength={220} />
      </label>}
      <button disabled={!enabled || pending} className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#0b2d4f] p-4 font-bold text-white hover:bg-teal-800 disabled:cursor-default disabled:opacity-60">
        <LockKeyhole size={17} aria-hidden />{pending ? "Opening Paystack…" : "Donate with Paystack"}
      </button>
      {error && <p role="alert" className="text-red-800">{error}</p>}
      <p className="text-center text-sm text-slate-600">{enabled ? "Sedifex records your gift after Paystack confirms payment. Review the total, including any processing fee, on Paystack before paying." : "Online donations are currently unavailable."}</p>
    </form>
  );
}
