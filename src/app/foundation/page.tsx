import Link from "next/link";
import { HeartHandshake, Hospital, GraduationCap, HouseHeart } from "lucide-react";
import { DonationForm } from "./form";
import { donationStore } from "./donation";

export const metadata = {
  title: "Foundation",
  description: "Help people in need through the Kwaku Lotteryy Foundation. Your gift can support healthcare, children’s care, education and other urgent needs.",
  alternates: { canonical: "/foundation" }
};

export default function Foundation() {
  return (
    <section className="bg-linear-to-br from-[#082947] via-[#0b3854] to-[#0d6f73]">
      <div className="mx-auto grid max-w-6xl items-center gap-10 px-5 py-12 text-white lg:grid-cols-2 lg:gap-20 lg:py-24">
        <div>
          <HeartHandshake size={55} strokeWidth={1.4} className="mb-6 text-amber-200" aria-hidden />
          <h1 className="text-4xl font-bold tracking-tight sm:text-6xl">Kwaku Lotteryy <span className="block text-amber-200">Foundation</span></h1>
          <p className="mt-5 max-w-md text-lg leading-7">We help people facing hardship. Your gift goes into a general fund so we can respond where the need is greatest.</p>
          <h2 className="mt-7 text-sm font-bold uppercase tracking-widest text-amber-200">How your gift can help</h2>
          <ul className="mt-4 space-y-4">
            {[
              { icon: Hospital, text: "Provide hospital supplies or help someone pay for medical care." },
              { icon: HouseHeart, text: "Provide food and everyday essentials for children in orphanages." },
              { icon: GraduationCap, text: "Help a student stay in school by covering school fees." }
            ].map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-start gap-4 leading-6">
                <Icon className="mt-0.5 shrink-0 text-amber-200" size={22} aria-hidden />
                {text}
              </li>
            ))}
          </ul>
          <Link href="/contact" className="mt-6 inline-block underline underline-offset-4">Ask about the Foundation</Link>
        </div>
        <div className="min-w-0 rounded-3xl bg-[#fffdf8] p-6 text-[#0b2d4f] shadow-xl sm:p-10">
          <DonationForm enabled={Boolean(donationStore())} />
        </div>
      </div>
    </section>
  );
}
