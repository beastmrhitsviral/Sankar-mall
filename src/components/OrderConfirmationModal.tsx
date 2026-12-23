import { useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { useMotionNav } from '../context/MotionNavContext';

export function OrderConfirmationModal() {
  const { confirmationModalOrder, dismissConfirmationModal } = useStore();
  const { animatedNavigate } = useMotionNav();

  useEffect(() => {
    if (!confirmationModalOrder) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') dismissConfirmationModal();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [confirmationModalOrder, dismissConfirmationModal]);

  const handleOpenSteps = () => {
    animatedNavigate('/booking-steps', {
      onBeforeNavigate: dismissConfirmationModal,
    });
  };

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
            className="relative z-10 w-full max-w-sm bg-white border border-slate-200 rounded-2xl shadow-2xl p-6 text-center space-y-5"
          >
            <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-700 mx-auto flex items-center justify-center">
              <CheckCircle2 className="w-6 h-6" />
            </div>

            <div className="space-y-2">
              <h2
                id="order-confirmation-title"
                className="font-display text-xl font-bold text-slate-900"
              >
                Your Catering Has Been Booked!
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                You'll receive a confirmation call from the catering team shortly.
              </p>
            </div>

            <button
              type="button"
              onClick={handleOpenSteps}
              data-testid="order-confirmation-steps-btn"
              className="w-full h-11 px-4 rounded-xl bg-[#1E3A8A] hover:bg-[#172E6E] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <span>See How Your Catering Arrives Smoothly</span>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </button>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
