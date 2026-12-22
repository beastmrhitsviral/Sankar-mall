import { useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { CheckCircle2, Mail, Sparkles } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatINR } from '../lib/bookingStore';

export function OrderConfirmationModal() {
  const { confirmationModalOrder, dismissConfirmationModal, mallLiveConfig } = useStore();

  useEffect(() => {
    if (!confirmationModalOrder) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') dismissConfirmationModal();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [confirmationModalOrder, dismissConfirmationModal]);

  return (
    <AnimatePresence>
      {confirmationModalOrder && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="order-confirmation-title"
          data-testid="order-confirmation-modal"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={dismissConfirmationModal}
            className="fixed inset-0 bg-slate-950/55 backdrop-blur-[2px]"
            aria-hidden="true"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 w-full max-w-sm bg-white border border-slate-200 rounded-2xl shadow-2xl p-6 text-center space-y-4"
          >
            <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-700 mx-auto flex items-center justify-center">
              <CheckCircle2 className="w-6 h-6" />
            </div>

            <div className="space-y-2">
              <h2
                id="order-confirmation-title"
                className="font-display text-xl font-bold text-slate-900"
              >
                Order Confirmed
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                When your order is packed, you will get a notification at{' '}
                <span className="font-semibold text-slate-900 break-all">
                  {confirmationModalOrder.customerEmail || 'your email address'}
                </span>
                .
              </p>
            </div>

            {!mallLiveConfig.isLiveEmailEnabled && (
              <div
                data-testid="simulated-mode-badge"
                className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 text-[11px] font-semibold"
              >
                <Sparkles className="w-3.5 h-3.5 shrink-0 text-amber-600" />
                <span>Sample / Simulated Mode — No real email sent yet</span>
              </div>
            )}

            <div className="rounded-xl bg-slate-50 border border-slate-200 px-4 py-3 text-left text-xs space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-500">Order Reference</span>
                <span className="font-mono font-bold text-slate-900">
                  {confirmationModalOrder.id}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-500">Pickup PIN</span>
                <span className="font-mono font-bold text-[#1E3A8A] tracking-widest">
                  {confirmationModalOrder.pickupCode}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-500">Counter Total</span>
                <span className="font-mono font-bold text-slate-900">
                  {formatINR(confirmationModalOrder.subtotal)}
                </span>
              </div>
              {confirmationModalOrder.customerEmail && (
                <div className="flex items-center gap-1.5 pt-1 border-t border-slate-200 text-slate-600">
                  <Mail className="w-3.5 h-3.5 text-[#1E3A8A] shrink-0" />
                  <span className="truncate">{confirmationModalOrder.customerEmail}</span>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={dismissConfirmationModal}
              data-testid="order-confirmation-done"
              className="w-full h-11 rounded-xl bg-[#1E3A8A] hover:bg-[#172E6E] text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              Done
            </button>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
