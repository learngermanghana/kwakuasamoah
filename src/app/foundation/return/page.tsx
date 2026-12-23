import Link from "next/link";

export const metadata = {
  title: "Donation checkout",
  robots: { index: false, follow: false }
};

// Only Sedifex's Paystack webhook can confirm a donation.
export default function DonationReturn() {
  return (
    <section className="mx-auto max-w-xl px-6 py-24 text-[#0b2d4f]">
      <h1 className="text-3xl font-bold">Thank you for supporting the Foundation</h1>
      <p className="my-5 leading-7">Check your email for a Paystack receipt to confirm payment. If you were charged but haven’t received a receipt, please contact us with your transaction reference before trying again.</p>
      <Link className="font-bold text-teal-800 underline" href="/contact">Get payment help</Link>
    </section>
  );
}
