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
        Serving weddings, house parties, corporate events, and festive gatherings across Hirapur, Bank More, Rangatand, and Saraidhela, {siteSettings.mallName} brings together curated catering menus—Wedding Packages, Live Counters, House Party Combos, and Bulk Thalis.
      </p>
      <p className="text-base text-slate-600 leading-relaxed">
        With Instant Booking Codes, you pick your preferred catering packages and guest counts online, receive a 4-digit Booking Code instantly, and confirm event setup or dispatch directly with our kitchen desk without waiting in long queues.
      </p>

      <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5 space-y-2">
        <p className="text-xs font-bold uppercase tracking-wider text-[#1E3A8A]">
          Kitchen Stations &amp; Counters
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
          Browse All Catering Menus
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
        <p className="text-xs font-semibold text-[#1E3A8A]">Visit Our Dhanbad Kitchens</p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-900 mt-1">
          Kitchen Hubs &amp; Contact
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
    q: 'Do I need a login or advance online payment to reserve catering slots?',
    a: 'No. Enter your name, pick your kitchen hub and event slot, and receive a unique 4-digit Booking Code immediately. Confirm and pay via Cash, UPI, or Card when finalizing your menu with our catering desk.',
  },
  {
    q: 'How do I confirm my catering booking at the kitchen desk?',
    a: 'Just share your 4-digit Booking Code via WhatsApp or at our Hirapur / Rangatand desk. Our team already has your chosen packages, plate tiers, and guest counts locked.',
  },
  {
    q: 'How quickly will my catering booking be confirmed?',
    a: 'Urgent house party and bulk thali requests are prioritized immediately and typically confirmed within 45–90 minutes during kitchen hours.',
  },
  {
    q: 'Can I customize spice levels, menu dishes, or live counters before paying?',
    a: 'Yes. You can tweak dish selections, Jain/veg preferences, guest counts, or add live food counters directly with our chef desk prior to final billing.',
  },
];

export function FaqPage() {
  const { siteSettings } = useStore();
  const [openIdx, setOpenIdx] = useState<number | null>(0);
  const faqItems = FAQ_ITEMS.map((item, idx) =>
    idx === 2
      ? {
          ...item,
          a: `Urgent house party and bulk thali bookings are prioritized immediately and typically confirmed within 45–90 minutes during kitchen hours (${siteSettings.openingHours}).`,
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
      <h1 className="font-display text-3xl font-bold text-slate-900">Terms of Catering Booking</h1>
      <p className="text-sm text-slate-600 leading-relaxed">
        1. Reserved catering packages and date slots are held under your 4-digit Booking Code at your selected Dhanbad kitchen hub until closing ({siteSettings.openingHours}).
      </p>
      <p className="text-sm text-slate-600 leading-relaxed">
        2. Prices shown per plate tier or guest pack reflect live {siteSettings.mallName} catering rates; billing is completed via Cash, UPI, or Card after menu confirmation.
      </p>
      <p className="text-sm text-slate-600 leading-relaxed">
        3. Unconfirmed date-slot holds automatically release back to open booking availability without any fee.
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
        {siteSettings.mallName} uses a zero-login 4-digit Booking Code system. Only your name, selected catering packages, kitchen hub, and event slot are saved so our kitchen team can prepare your order accurately.
      </p>
      <p className="text-sm text-slate-600 leading-relaxed">
        Phone numbers are completely optional and never published to public lists. We never store card numbers or require account passwords.
      </p>
    </div>
  );
}
