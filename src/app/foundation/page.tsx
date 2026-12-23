import Link from "next/link";
import { HeartHandshake, Hospital, GraduationCap, HouseHeart, Accessibility, Users, Wrench, HandHeart, ChevronDown } from "lucide-react";
import { DonationForm } from "./form";
import { donationStore } from "./donation";

const description = "The Kwaku Lotteryy Foundation plans to begin in Ghana in 2027, helping people facing hardship access healthcare, education and everyday essentials.";

export const metadata = {
  title: "Foundation",
  description,
  alternates: { canonical: "/foundation" },
  openGraph: { title: "Kwaku Lotteryy Foundation", description, url: "/foundation" }
};

const areas = [
  {
    icon: Hospital, title: "Healthcare and Medical Support",
    examples: [
      "Help patients who cannot afford treatment pay their medical bills, including people receiving cancer care or dialysis.",
      "Donate essential medical equipment and supplies to hospitals and rural healthcare facilities.",
      "Support children’s hospitals, maternity wards and psychiatric hospitals."
    ]
  },
  {
    icon: HouseHeart, title: "Orphanages and Vulnerable Children",
    examples: [
      "Provide food, clothing and everyday essentials to orphanages and children’s homes.",
      "Sponsor schooling and provide learning materials for children who have lost parents or whose families are struggling financially.",
      "Reach children living on the streets and help them meet their immediate needs."
    ]
  },
  {
    icon: GraduationCap, title: "Education and Scholarships",
    examples: [
      "Cover school fees and offer scholarships to students whose families cannot afford them.",
      "Provide books, computers, school uniforms and learning materials, especially for rural schools and schools with limited resources.",
      "Help students access vocational and technical education."
    ]
  },
  {
    icon: Accessibility, title: "Support for Persons with Disabilities",
    examples: [
      "Support schools for blind and deaf students, rehabilitation centres and disability support centres.",
      "Provide mobility aids and assistive equipment to children and adults with disabilities.",
      "Help communities affected by leprosy access essential resources."
    ]
  },
  {
    icon: Users, title: "Support for Widows, Single Parents and the Elderly",
    examples: [
      "Offer food, household essentials and help with healthcare costs to people with limited income or family support.",
      "Help families find ways to earn a living and meet their ongoing needs."
    ]
  },
  {
    icon: Wrench, title: "Youth Empowerment and Skills Development",
    examples: [
      "Help young people who are out of work access vocational and technical training.",
      "Provide tools and equipment to apprentices who have completed their training.",
      "Support small businesses and offer mentorship and career guidance to young people starting out."
    ]
  },
  {
    icon: HandHeart, title: "Community Outreach and Humanitarian Assistance",
    examples: [
      "Distribute food and clothing in underserved communities and assist people experiencing homelessness.",
      "Support prison outreach and rehabilitation programmes.",
      "Help communities respond to emergencies and hardship, and support longer-term community development."
    ]
  }
];

const values = [
  ["Compassion", "We listen to people facing hardship and respond with kindness."],
  ["Integrity", "We act honestly and take responsibility for our decisions."],
  ["Transparency", "We explain how we use donations and keep each gift true to its purpose."],
  ["Inclusiveness", "We offer support without discrimination."],
  ["Human Dignity", "We treat everyone we support with respect."],
  ["Sustainable Impact", "We look for ways to help people improve their lives for years to come."]
];

const heading = "text-3xl font-bold tracking-tight text-[#0b2d4f] sm:text-4xl";
const wrap = "mx-auto max-w-6xl px-5 py-14 lg:py-20";

export default function Foundation() {
  return (
    <>
      <section className="bg-linear-to-br from-[#082947] via-[#0b3854] to-[#0d6f73]">
        <div className="mx-auto grid max-w-6xl items-center gap-9 px-5 py-10 text-white lg:grid-cols-2 lg:gap-20 lg:py-14">
          <div>
            <div className="mb-6 flex items-center gap-3 text-sm font-semibold uppercase tracking-widest text-amber-200">
              <HeartHandshake size={36} strokeWidth={1.5} aria-hidden /> Ghana · Planned launch 2027
            </div>
            <h1 className="text-4xl font-bold tracking-tight sm:text-6xl">Kwaku Lotteryy <span className="block text-amber-200">Foundation</span></h1>
            <p className="mt-6 max-w-md text-2xl font-medium leading-snug">Giving Back to Society, Restoring Hope and Transforming Lives.</p>
            <p className="mt-5 max-w-md leading-7 text-teal-50">Your gift goes into a general fund so we can respond where the need is greatest. It could help pay a hospital bill, keep a child in school or equip a young apprentice with tools.</p>
            <a href="#focus" className="mt-6 inline-flex items-center gap-2 font-semibold text-amber-200 underline underline-offset-4">Explore our seven areas of focus <ChevronDown size={18} aria-hidden /></a>
          </div>
          <div id="donate" className="min-w-0 scroll-mt-28 rounded-3xl bg-[#fffdf8] p-6 text-[#0b2d4f] shadow-xl sm:p-10">
            <DonationForm enabled={Boolean(donationStore())} />
          </div>
        </div>
      </section>
      <section className={wrap + " grid gap-10 lg:grid-cols-2 lg:gap-20"}>
        <div className="space-y-5 leading-7 text-slate-700">
          <h2 className={heading}>About Us</h2>
          <p>Kwaku Lotteryy’s work in travel education and visa guidance helps people explore opportunities abroad. The Foundation grew from a belief that success also means helping others find opportunities close to home.</p>
          <p>We plan to work with individuals, families, institutions and communities facing financial, educational, medical and social challenges. Through donations, outreach and practical support, we aim to restore hope and improve everyday life, regardless of religion, ethnicity, gender or social background.</p>
        </div>
        <div className="space-y-7 rounded-3xl bg-[#e6f3ef] p-7 leading-7 text-[#0b2d4f] sm:p-9">
          <div><h2 className="mb-2 text-xl font-bold text-teal-800">Our Mission</h2>
            <p>To improve the lives of people facing hardship through humanitarian assistance, healthcare, education, community development and opportunities to earn a living.</p>
          </div>
          <div><h2 className="mb-2 text-xl font-bold text-teal-800">Our Vision</h2>
            <p>A society where everyone can access basic necessities, quality education, healthcare and opportunities to succeed, regardless of financial hardship, disability or personal circumstances.</p>
          </div>
        </div>
      </section>
      <section id="focus" className="scroll-mt-24 bg-white">
        <div className={wrap}>
          <h2 className={heading}>Our Areas of Focus</h2>
          <p className="mt-3 mb-8 text-slate-600">Select an area to see how the Foundation plans to help.</p>
          <div className="divide-y divide-slate-200 border-y border-slate-200">
            {areas.map(({ icon: Icon, title, examples }) => (
              <details key={title} className="group">
                <summary className="flex cursor-pointer list-none items-center gap-4 py-5 text-lg font-semibold text-[#0b2d4f] hover:text-teal-700 focus-visible:outline-teal-700">
                  <Icon size={24} aria-hidden className="shrink-0 text-teal-700" />
                  {title}
                  <ChevronDown aria-hidden className="ml-auto shrink-0 group-open:rotate-180" />
                </summary>
                <ul className="ml-10 max-w-3xl list-disc space-y-2 pb-6 pl-5 leading-7 text-slate-700 marker:text-teal-700">
                  {examples.map(example => <li key={example}>{example}</li>)}
                </ul>
              </details>
            ))}
          </div>
        </div>
      </section>
      <section className={wrap}>
        <h2 className={heading}>Our Core Values</h2>
        <dl className="mt-9 grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
          {values.map(([name, text]) => (
            <div key={name} className="border-l-2 border-amber-400 pl-5">
              <dt className="text-lg font-bold text-teal-800">{name}</dt>
              <dd className="mt-1 leading-7 text-slate-700">{text}</dd>
            </div>
          ))}
        </dl>
      </section>
      <section className="bg-[#0b2d4f] px-5 py-16 text-center text-white">
        <div className="mx-auto max-w-2xl">
          <h2 className="text-3xl font-bold">Our Commitment</h2>
          <p className="mt-5 leading-7">We will listen to the people we serve, identify genuine needs and use donations responsibly to offer practical help and lasting opportunities. We plan to begin in Ghana in 2027 and expand as our resources and capacity grow.</p>
          <p className="mt-5 font-medium text-amber-200">Every act of kindness matters. Every life matters. Together, we can make a difference.</p>
          <div className="my-8 flex flex-wrap items-center justify-center gap-6">
            <a href="#donate" className="rounded-xl bg-amber-200 px-6 py-3 font-bold text-[#0b2d4f] hover:bg-amber-100">Make a donation</a>
            <Link href="/contact" className="underline underline-offset-4">Contact the Foundation</Link>
          </div>
          <p className="text-sm">Kwaku Lotteryy Foundation — Giving Back, Changing Lives.</p>
        </div>
      </section>
    </>
  );
}
