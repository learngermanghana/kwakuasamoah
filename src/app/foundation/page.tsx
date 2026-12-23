import { siteConfig } from "@/lib/site-config";
import Image from "next/image";
import type { ReactNode } from "react";
import { HeartHandshake, Hospital, GraduationCap, HouseHeart, Accessibility, Users, Wrench, HandHeart, ChevronDown, Folder, FolderOpen } from "lucide-react";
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

function FolderRow({ title, purpose, children }: {
  title: string; purpose?: string; children: ReactNode;
}) {
  return (
    <details className={(purpose ? "group/root" : "group/folder") + " border-b border-slate-200 last:border-0"}>
      <summary className="flex cursor-pointer list-none items-center gap-2 py-4 text-sm hover:bg-teal-50 focus-visible:outline-teal-700 sm:gap-3 sm:text-base [&::-webkit-details-marker]:hidden">
        <span className="flex-1 min-w-0 font-semibold text-[#0b2d4f]">
          <Folder size={17} aria-hidden className={purpose ? "mr-1 inline text-teal-700 group-open/root:hidden" : "mr-1 inline text-teal-700 group-open/folder:hidden"} />
          <FolderOpen size={17} aria-hidden className={purpose ? "mr-1 hidden text-teal-700 group-open/root:inline" : "mr-1 hidden text-teal-700 group-open/folder:inline"} />
          {title}
        </span>
        {purpose && <span className="min-w-0 flex-1 text-slate-600">{purpose}</span>}
        <ChevronDown size={16} aria-hidden className={purpose ? "shrink-0 text-teal-700 group-open/root:rotate-180" : "shrink-0 text-teal-700 group-open/folder:rotate-180"} />
      </summary>
      <div className={purpose ? "mb-3 border-l-2 border-teal-600 bg-teal-50/50 px-3 sm:px-5" : "pb-5 text-sm leading-6 text-slate-700 sm:text-base sm:leading-7"}>
        {children}
      </div>
    </details>
  );
}

function Email({ subject, children }: { subject: string; children: ReactNode }) {
  return (
    <a className="mt-2 block break-words font-semibold text-teal-800 underline underline-offset-4"
      href={"mailto:" + siteConfig.email + "?subject=" + encodeURIComponent("Kwaku Lotteryy Foundation – " + subject)}>
      {children}
    </a>
  );
}

function AboutFoundation() {
  return (
    <section id="about-foundation" aria-labelledby="about-heading" className="mb-6 scroll-mt-28 rounded-3xl bg-[#fffdf8] p-5 text-[#0b2d4f] sm:p-8">
      <div className="grid items-start gap-6 lg:grid-cols-[1.15fr_1fr] lg:gap-10">
        <div>
          <h2 id="about-heading" className="text-sm font-bold uppercase tracking-wider text-teal-800">About the Foundation</h2>
          <p className="mt-2 max-w-lg text-3xl font-bold leading-tight sm:text-4xl">Beyond Travel, Touching Lives</p>
          <div className="mt-4 space-y-3 text-base leading-7 text-slate-700">
            <p>The Kwaku Lotteryy Foundation is a humanitarian initiative born out of a passion for helping others, giving back to society and making a meaningful difference in the lives of vulnerable and underprivileged individuals.</p>
            <p>Beyond travel education, visa guidance and creating awareness about international opportunities, Kwaku Lotteryy believes that true success is not only measured by personal achievements but also by the positive impact we make in the lives of others.</p>
            <p>The foundation aims to support individuals, families, institutions and communities facing financial, educational, medical and social challenges.</p>
            <p>Through charitable donations, community outreach, educational support and humanitarian initiatives, we seek to restore hope, create opportunities and improve the quality of life of those in need, regardless of their religion, ethnicity, gender or social background.</p>
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
          <section className="rounded-xl border border-teal-100 border-l-4 border-l-teal-700 bg-white p-4">
            <h3 className="font-bold">Our Mission</h3>
            <p className="mt-1 text-sm leading-6 text-slate-700">To improve the lives of people facing hardship through humanitarian assistance, healthcare, education, community development and opportunities to earn a living.</p>
          </section>
          <section className="rounded-xl border border-teal-100 border-l-4 border-l-teal-700 bg-white p-4">
            <h3 className="font-bold">Our Vision</h3>
            <p className="mt-1 text-sm leading-6 text-slate-700">A society where everyone can access basic necessities, quality education, healthcare and opportunities to succeed, regardless of financial hardship, disability or personal circumstances.</p>
          </section>
        </div>
      </div>
      <section aria-labelledby="objectives-heading" className="mt-6 rounded-xl border border-teal-100 border-l-4 border-l-teal-700 bg-white p-4 text-sm leading-6 text-slate-700">
        <h3 id="objectives-heading" className="mb-1 font-bold text-[#0b2d4f]">Objectives and Areas of Focus</h3>
          <p>We aim to address immediate needs and create lasting opportunities in seven areas. Select an area to see how we plan to help.</p>
          {areas.map(({ icon: Icon, title, examples }) => (
            <details key={title} className="mt-3">
              <summary className="cursor-pointer font-semibold text-teal-800">
                <Icon size={17} aria-hidden className="mr-1 inline" />{title}
              </summary>
              <ul className="mt-2 list-disc space-y-2 pl-5">
                {examples.map(example => <li key={example}>{example}</li>)}
              </ul>
            </details>
          ))}
      </section>
      <div className="mt-3 px-2">
        <FolderRow title="Our Core Values">
          <dl className="space-y-3">
            {values.map(([name, text]) => <div key={name}><dt className="font-bold">{name}</dt><dd>{text}</dd></div>)}
          </dl>
        </FolderRow>
        <FolderRow title="Our Commitment">
          We will listen to the people we serve, identify genuine needs and use donations responsibly to offer practical help and lasting opportunities. We plan to begin in Ghana in 2027 and expand as our resources and capacity grow.
        </FolderRow>
      </div>
    </section>
  );
}

function Directory() {
  return (
    <section id="directory" aria-label="Foundation menu" className="min-w-0 scroll-mt-28 rounded-3xl bg-white px-4 py-5 text-[#0b2d4f] sm:px-7">
      <div className="flex gap-2 border-b-2 border-teal-700 pb-3 text-sm font-bold sm:gap-3 sm:text-base">
        <span className="flex-1">Menu</span><span className="flex-1">Purpose</span><span className="w-4" />
      </div>
      <a href="#about-foundation" className="flex items-center gap-2 border-b border-slate-200 py-4 text-sm hover:bg-teal-50 focus-visible:outline-teal-700 sm:gap-3 sm:text-base">
        <span className="min-w-0 flex-1 font-semibold"><Folder size={17} aria-hidden className="mr-1 inline text-teal-700" />About the Foundation</span>
        <span className="min-w-0 flex-1 text-slate-600">Our story and purpose</span><span aria-hidden className="w-4 text-teal-700">↗</span>
      </a>
      <FolderRow title="Founder’s Message" purpose="A note from Kwaku Lotteryy">
        <div className="grid items-start gap-5 py-5 min-[540px]:grid-cols-[minmax(120px,185px)_1fr]">
          <Image src="/foundation/kwaku-founder.webp" alt="Kwaku Lotteryy, founder of the Foundation" width={900} height={1199} sizes="(min-width: 540px) 185px, 60vw" className="h-auto w-full max-w-56 rounded-2xl" />
          <div className="space-y-3 text-sm leading-6 text-slate-700">
          <p>Giving back is something I deeply value. I believe that making a difference in society goes beyond providing information and guidance.</p>
          <p>There are children who need educational support, patients who cannot afford medical treatment, young people who need opportunities to become financially independent, and vulnerable individuals who need assistance to improve their living conditions.</p>
          <p>The Kwaku Lotteryy Foundation has been established as a humanitarian initiative to contribute towards addressing these challenges. We may not be able to solve every problem, but we can make a difference in the lives of the people we are able to reach.</p>

          <p className="font-semibold">This is my way of giving back to society.</p>
          <p><strong>Kwaku Lotteryy</strong><br />Founder, Kwaku Lotteryy Foundation.</p>
          </div>
        </div>
      </FolderRow>
      <FolderRow title="Our Projects" purpose="Ongoing charitable projects">
        <FolderRow title="Ongoing Projects">Our first projects in Ghana are in planning. No active projects have been announced.</FolderRow>
      </FolderRow>
      <FolderRow title="Upcoming Projects" purpose="Planned charitable projects and donation exercises">
        <FolderRow title="Project Calendar">We plan to begin in Ghana in 2027. Dates and locations for the first donation exercises have yet to be announced.</FolderRow>
        <FolderRow title="Volunteer or Donate Supplies">Tell us where you are based, when you are available and what you would like to contribute.<Email subject="Outreach support">Offer outreach support</Email></FolderRow>
      </FolderRow>
      <FolderRow title="Completed Projects" purpose="Past charitable projects and their results">
        <p className="py-4 text-sm leading-6 text-slate-700 sm:text-base sm:leading-7">No completed projects have been published yet. Project summaries will describe the work, location and results.</p>
      </FolderRow>
      <FolderRow title="Our Impact" purpose="Beneficiaries and achievements">
        <FolderRow title="Beneficiaries">No beneficiary figures have been published yet. Summaries will describe who received support while protecting personal details.</FolderRow>
        <FolderRow title="Achievements">Verified outcomes will appear here after the first projects take place.</FolderRow>
      </FolderRow>
      <FolderRow title="Gallery" purpose="Photos and videos of charitable activities">
        <FolderRow title="Photos">No Foundation photographs have been published yet.</FolderRow>
        <FolderRow title="Videos">No Foundation videos have been published yet.</FolderRow>
      </FolderRow>
      <FolderRow title="Financial Transparency" purpose="Donations received and expenditure reports">
        <FolderRow title="Donations Received">Gifts go into a general fund for charitable work. No public donation totals have been published yet.<Email subject="Donation records">Ask about donations</Email></FolderRow>
        <FolderRow title="Expenditure Reports">No expenditure reports have been published yet. These reports will show how funds were used during each reporting period.<Email subject="Expenditure reports">Ask about expenditure</Email></FolderRow>
      </FolderRow>
      <FolderRow title="Partner With Us" purpose="Individuals and organisations interested in supporting">
        <FolderRow title="Individuals">Share your skills, volunteer your time or offer supplies. Tell us how you would like to help.<Email subject="Individual partnership">Offer your support</Email></FolderRow>
        <FolderRow title="Organisations">Schools, hospitals, businesses and community groups can propose a project or offer resources. Include your organisation’s name, location and proposed contribution.<Email subject="Organisation partnership">Propose a partnership</Email></FolderRow>
      </FolderRow>
      <FolderRow title="Contact Us" purpose="Foundation enquiries">
        <FolderRow title="General Enquiries">For questions about the Foundation, email our team.<Email subject="General enquiry">{siteConfig.email}</Email></FolderRow>
        <FolderRow title="Donation Enquiries">For payment questions, include your transaction reference. Please keep card details and PINs private.<Email subject="Donation enquiry">{siteConfig.email}</Email></FolderRow>
      </FolderRow>
    </section>
  );
}

export default function Foundation() {
  return (
    <div className="bg-linear-to-br from-[#082947] via-[#0b3854] to-[#0d6f73] text-white">
      <div className="mx-auto max-w-7xl px-4 py-9 sm:px-7 lg:py-14">
        <div className="mb-8 text-center">
          <div className="mb-4 flex items-center justify-center gap-2 text-xs font-semibold uppercase tracking-widest text-amber-200">
            <HeartHandshake size={28} aria-hidden /> Ghana · Planned launch 2027
          </div>
          <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">Kwaku Lotteryy <span className="text-amber-200">Foundation</span></h1>
          <p className="mt-3 text-lg">Beyond Travel, Touching Lives</p>
          <a href="#donate" className="mt-5 inline-block rounded-full bg-amber-200 px-6 py-2 font-bold text-[#0b2d4f] lg:hidden">Donate</a>
        </div>
        <AboutFoundation />
        <div className="grid items-start gap-6 lg:grid-cols-[1.25fr_1fr]">
          <Directory />
          <section id="donate" className="min-w-0 scroll-mt-28 rounded-3xl bg-[#fffdf8] p-6 text-[#0b2d4f] sm:p-8">
            <h2 className="text-2xl font-bold">Support the Foundation</h2>
            <p className="mt-2 mb-5 text-sm leading-6">Your gift goes into a general fund so we can respond where the need is greatest. It could help pay a hospital bill, keep a child in school or provide tools for an apprentice.</p>
            <DonationForm enabled={Boolean(donationStore())} />
            <a href="#directory" className="mt-5 block text-center font-semibold text-teal-800 underline lg:hidden">Back to the Foundation menu</a>
          </section>
        </div>
        <div className="mt-9 text-center">
          <p>Every act of kindness matters. Every life matters. Together, we can make a difference.</p>
          <p className="mt-3 font-semibold text-amber-200">Kwaku Lotteryy Foundation — Beyond Travel, Touching Lives.</p>
        </div>
      </div>
    </div>
  );
}
