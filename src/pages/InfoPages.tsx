import { useState } from 'react';
import { ChevronDown, Clock, MapPin, Phone } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { AnimatedLink } from '../components/AnimatedLink';

export function AboutPage() {
  const { siteSettings } = useStore();

  return (
    <div className="max-w-[900px] mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-6">
      <p className="text-xs font-semibold text-[#1E3A8A]">{siteSettings.tagline}</p>
      <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-900">
        About {siteSettings.mallName}
      </h1>
      <p className="text-base text-slate-600 leading-relaxed">
        Serving fashion shoppers across Hirapur, Bank More, Rangatand, and Saraidhela, {siteSettings.mallName} brings together six curated clothing wings—Men&apos;s Casual &amp; Formal, Women&apos;s Ethnic &amp; Sarees, Women&apos;s Western Wear, Denim &amp; Trousers, Kids&apos; Fashion, and Festive &amp; Winter Wear.
      </p>
      <p className="text-base text-slate-600 leading-relaxed">
        With Express Counter Pickup, you choose your exact clothing size online, receive a 4-digit Pickup Code instantly, and try or collect your outfits at our dedicated fitting &amp; billing lounge without waiting in weekend queues.
      </p>

      <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5 space-y-2">
        <p className="text-xs font-bold uppercase tracking-wider text-[#1E3A8A]">
          Showroom Floors &amp; Wings
        </p>
        <ul className="space-y-1.5 text-sm text-slate-700">
          {siteSettings.storeFloors.map((floor, idx) => (
            <li key={`${idx}-${floor}`}>• {floor}</li>
          ))}
        </ul>
      </div>

      <div className="pt-2">
        <AnimatedLink
          to="/category/all"
          className="inline-flex items-center px-5 py-2.5 rounded-xl bg-[#1E3A8A] text-white text-sm font-semibold"
        >
          Browse All Clothing Sections
        </AnimatedLink>
      </div>
    </div>
  );
}

export function ContactPage() {
  const { siteSettings } = useStore();

  return (
    <div className="max-w-[960px] mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-8">
      <div>
        <p className="text-xs font-semibold text-[#1E3A8A]">Visit Our Dhanbad Showrooms</p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-900 mt-1">
          Branches &amp; Contact
        </h1>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="border border-slate-200 rounded-2xl p-6 space-y-3 bg-white">
          <h2 className="font-display text-xl font-bold text-slate-900">
            Hirapur — Hari Mandir Road
          </h2>
          <p className="text-sm text-slate-600 flex items-start gap-2">
            <MapPin className="w-4 h-4 text-[#1E3A8A] shrink-0 mt-0.5" />
            <span>Hari Mandir Road, Hirapur, Dhanbad, Jharkhand 826001</span>
          </p>
          <p className="text-sm text-slate-600 flex items-center gap-2">
            <Clock className="w-4 h-4 text-amber-600 shrink-0" />
            <span>Open Daily: {siteSettings.openingHours}</span>
          </p>
          <p className="text-sm font-mono text-slate-800 flex items-center gap-2">
            <Phone className="w-4 h-4 text-[#1E3A8A] shrink-0" />
            <span>+91 81028 00129</span>
          </p>
        </div>

        <div className="border border-slate-200 rounded-2xl p-6 space-y-3 bg-white">
          <h2 className="font-display text-xl font-bold text-slate-900">
            Rangatand — Near Railway Station
          </h2>
          <p className="text-sm text-slate-600 flex items-start gap-2">
            <MapPin className="w-4 h-4 text-[#1E3A8A] shrink-0 mt-0.5" />
            <span>Rangatand Chowk, Near Dhanbad Junction, Jharkhand 826001</span>
          </p>
          <p className="text-sm text-slate-600 flex items-center gap-2">
            <Clock className="w-4 h-4 text-amber-600 shrink-0" />
            <span>Open Daily: {siteSettings.openingHours}</span>
          </p>
          <p className="text-sm font-mono text-slate-800 flex items-center gap-2">
            <Phone className="w-4 h-4 text-[#1E3A8A] shrink-0" />
            <span>+91 81028 00129</span>
          </p>
        </div>
      </div>
    </div>
  );
}

const FAQ_ITEMS = [
  {
    q: 'Do I need a phone number, login, or advance payment to reserve clothes?',
    a: 'No. Enter your name, pick your branch and arrival slot, and receive a unique 4-digit Pickup Code immediately. Pay via Cash, UPI, or Card only when you collect your outfits at the Express Counter.',
  },
  {
    q: 'How do I collect my order at the billing counter?',
    a: 'Just show or tell your 4-digit Pickup Code at the Express Counter. Our staff already has your chosen sizes packed and ready for quick billing.',
  },
  {
    q: 'How quickly will my reserved outfits be ready?',
    a: 'Bookings placed in the "Within 2 Hours" slot are prioritized immediately and typically ready within 45–90 minutes during store hours.',
  },
  {
    q: 'Can I try sizes or exchange fit at the counter before paying?',
    a: 'Yes. You can check the fabric and try your reserved outfit at our fitting rooms or swap sizes right at the Express Counter prior to billing.',
  },
];

export function FaqPage() {
  const { siteSettings } = useStore();
  const [openIdx, setOpenIdx] = useState<number | null>(0);
  const faqItems = FAQ_ITEMS.map((item, idx) =>
    idx === 2
      ? {
          ...item,
          a: `Bookings placed in the "Within 2 Hours" slot are prioritized immediately and typically ready within 45–90 minutes during showroom hours (${siteSettings.openingHours}).`,
        }
      : item
  );

  return (
    <div className="max-w-[820px] mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-6">
      <div>
        <p className="text-xs font-semibold text-[#1E3A8A]">Help Center</p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-900 mt-1">
          Frequently Asked Questions
        </h1>
      </div>

      <div className="divide-y divide-slate-200 border border-slate-200 rounded-2xl bg-white overflow-hidden">
        {faqItems.map((item, idx) => {
          const isOpen = openIdx === idx;
          return (
            <div key={item.q}>
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => setOpenIdx(isOpen ? null : idx)}
                className="w-full px-5 py-4 text-left flex items-center justify-between gap-4 font-semibold text-slate-900 hover:bg-slate-50 cursor-pointer"
              >
                <span className="text-sm sm:text-base">{item.q}</span>
                <ChevronDown
                  className={`w-4 h-4 shrink-0 text-slate-500 transition-transform ${
                    isOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>
              {isOpen && (
                <div className="px-5 pb-4 text-sm text-slate-600 leading-relaxed">
                  {item.a}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function TermsPage() {
  const { siteSettings } = useStore();
  return (
    <div className="max-w-[820px] mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-5">
      <h1 className="font-display text-3xl font-bold text-slate-900">Terms of Express Pickup</h1>
      <p className="text-sm text-slate-600 leading-relaxed">
        1. Reserved clothing items are held under your 4-digit Pickup Code at your selected Dhanbad Express Counter until store closing ({siteSettings.openingHours}).
      </p>
      <p className="text-sm text-slate-600 leading-relaxed">
        2. Prices shown per garment size reflect live in-store {siteSettings.mallName} offers; billing is completed at the Express Counter via Cash, UPI, or Card.
      </p>
      <p className="text-sm text-slate-600 leading-relaxed">
        3. Uncollected reservations automatically release garments back to store racks after store closing without any fee.
      </p>
    </div>
  );
}

export function PrivacyPage() {
  const { siteSettings } = useStore();
  return (
    <div className="max-w-[820px] mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-5">
      <h1 className="font-display text-3xl font-bold text-slate-900">Privacy Policy</h1>
      <p className="text-sm text-slate-600 leading-relaxed">
        {siteSettings.mallName} uses a zero-login 4-digit Pickup Code system. Only your name, selected clothing sizes, branch, and pickup slot are saved so our counter staff can pack your garments cleanly.
      </p>
      <p className="text-sm text-slate-600 leading-relaxed">
        Phone numbers are completely optional and never published to public order lists. We never store card numbers or require account passwords.
      </p>
    </div>
  );
}
