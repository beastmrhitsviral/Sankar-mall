import { useLocation } from 'react-router-dom';
import { MapPin, Phone } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { AnimatedLink } from './AnimatedLink';

function renderBrandName(mallName: string) {
  const parts = mallName.trim().split(/\s+/).filter(Boolean);
  if (parts.length <= 1) {
    return <span className="text-[#1E3A8A]">{parts[0] || 'veyrozcatrin'}</span>;
  }
  const [first, ...rest] = parts;
  return (
    <>
      <span className="text-[#1E3A8A]">{first}</span> {rest.join(' ')}
    </>
  );
}

export function Footer() {
  const { pathname } = useLocation();
  const { siteSettings, setPinModalOpen } = useStore();
  const isHome = pathname === '/';

  if (!isHome) {
    return null;
  }

  return (
    <footer className="border-t border-slate-200 bg-slate-50/70 pb-24 md:pb-0">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-10">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 pb-8 border-b border-slate-200">
          <div>
            <p className="font-display text-lg font-bold text-slate-900">
              {renderBrandName(siteSettings.mallName)}
            </p>
            <p className="text-sm text-slate-600 mt-2 max-w-xs leading-relaxed">
              {siteSettings.tagline}. Reserve wedding buffets, live food counters, and bulk thali packs online with your 4-digit Booking Code.
            </p>
          </div>

          <div className="space-y-2.5 text-sm text-slate-600">
            <p className="font-semibold text-slate-900">Dhanbad Kitchens ({siteSettings.openingHours})</p>
            <p className="flex items-start gap-2">
              <MapPin className="w-4 h-4 text-[#1E3A8A] shrink-0 mt-0.5" />
              <span>Hirapur · Hari Mandir Road, Dhanbad 826001</span>
            </p>
            <p className="flex items-start gap-2">
              <MapPin className="w-4 h-4 text-[#1E3A8A] shrink-0 mt-0.5" />
              <span>Rangatand · Near Railway Station, Dhanbad 826001</span>
            </p>
            <p className="flex items-center gap-2 font-mono text-xs text-slate-700 pt-1">
              <Phone className="w-3.5 h-3.5 text-[#1E3A8A]" />
              <span>Catering Team: +91 81028 00129</span>
            </p>
          </div>

          <div className="space-y-2 text-sm">
            <p className="font-semibold text-slate-900">Catering &amp; Event Booking</p>
            <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-slate-600">
              <AnimatedLink to="/live-deals" className="hover:text-[#1E3A8A] font-medium text-amber-700">
                Live Feast Deals
              </AnimatedLink>
              <AnimatedLink to="/category/all" className="hover:text-[#1E3A8A]">
                All Catering Menus
              </AnimatedLink>
              <AnimatedLink to="/track-order" className="hover:text-[#1E3A8A]">
                Track Booking Code
              </AnimatedLink>
              <AnimatedLink to="/about" className="hover:text-[#1E3A8A]">
                About Kitchen
              </AnimatedLink>
              <AnimatedLink to="/contact" className="hover:text-[#1E3A8A]">
                Contact &amp; Map
              </AnimatedLink>
              <AnimatedLink to="/faq" className="hover:text-[#1E3A8A]">
                Booking FAQ
              </AnimatedLink>
              <AnimatedLink to="/admin" className="hover:text-[#1E3A8A] font-medium text-slate-800">
                Kitchen Desk
              </AnimatedLink>
            </div>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <p>
            © {new Date().getFullYear()}{' '}
            <button
              type="button"
              onClick={() => setPinModalOpen(true)}
              className="hover:text-slate-800 transition-colors cursor-pointer"
            >
              @{siteSettings.mallName}
            </button>
          </p>
          <div className="flex items-center gap-4">
            <AnimatedLink to="/terms" className="hover:text-slate-900">
              Terms
            </AnimatedLink>
            <AnimatedLink to="/privacy" className="hover:text-slate-900">
              Privacy
            </AnimatedLink>
          </div>
        </div>
      </div>
    </footer>
  );
}
