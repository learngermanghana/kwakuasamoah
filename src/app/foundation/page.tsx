import Link from "next/link";
import { HeartHandshake } from "lucide-react";
import { DonationForm } from "./form";
import { donationStore } from "./donation";

export const metadata = {
  title: "Foundation",
  description: "Make a one-time donation to the Kwaku Lotteryy Foundation.",
  alternates: { canonical: "/foundation" }
};

export default function Foundation() {
  return (
    <section className="bg-linear-to-br from-[#082947] via-[#0b3854] to-[#0d6f73]">
      <div className="mx-auto grid max-w-6xl items-center gap-10 px-5 py-12 text-white lg:grid-cols-2 lg:gap-20 lg:py-24">
        <div>
          <HeartHandshake size={55} strokeWidth={1.4} className="mb-6 text-amber-200" aria-hidden />
          <h1 className="text-4xl font-bold tracking-tight sm:text-6xl">Kwaku Lotteryy <span className="block text-amber-200">Foundation</span></h1>
          <p className="mt-6 max-w-md text-lg leading-8">Support the Foundation with a one-time gift of any amount from GH₵1.</p>
          <p className="mt-4 max-w-md leading-7 text-teal-50">Your donation is voluntary and separate from travel consultations, bookings and visa services.</p>
          <Link href="/contact" className="mt-7 inline-block underline underline-offset-4">Ask how your gift will be used</Link>
        </div>
        <div className="min-w-0 rounded-3xl bg-[#fffdf8] p-6 text-[#0b2d4f] shadow-xl sm:p-10">
          <DonationForm enabled={Boolean(donationStore())} />
        </div>
      </div>
    </section>
  );
}
