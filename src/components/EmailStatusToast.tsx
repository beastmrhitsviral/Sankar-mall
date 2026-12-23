import { useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { AlertTriangle, CheckCircle2, Mail, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';

export function EmailStatusToast() {
  const { emailToast, dismissEmailToast } = useStore();

  useEffect(() => {
    if (!emailToast) return;
    const timeoutMs = emailToast.type === 'error' ? 9000 : 5500;
    const timer = window.setTimeout(dismissEmailToast, timeoutMs);
    return () => window.clearTimeout(timer);
  }, [emailToast, dismissEmailToast]);

  return (
    <AnimatePresence>
      {emailToast && (
        <motion.div
          key={emailToast.id}
          role={emailToast.type === 'error' ? 'alert' : 'status'}
          aria-live={emailToast.type === 'error' ? 'assertive' : 'polite'}
          data-testid="email-status-toast"
          initial={{ opacity: 0, y: 18, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 12, scale: 0.97 }}
          transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
          className={`fixed bottom-5 right-4 left-4 sm:left-auto sm:max-w-md z-[80] rounded-2xl border shadow-2xl px-4 py-3.5 flex items-start gap-3 ${
            emailToast.type === 'success'
              ? 'bg-emerald-950 text-emerald-50 border-emerald-700/70'
              : emailToast.type === 'error'
              ? 'bg-rose-950 text-rose-50 border-rose-700/70'
              : 'bg-slate-900 text-slate-50 border-slate-700'
          }`}
        >
          <span className="mt-0.5 shrink-0">
            {emailToast.type === 'success' ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-400" />
            ) : emailToast.type === 'error' ? (
              <AlertTriangle className="w-5 h-5 text-rose-400" />
            ) : (
              <Mail className="w-5 h-5 text-amber-300" />
            )}
          </span>

          <p className="text-xs sm:text-sm font-medium leading-snug flex-1 break-words">
            {emailToast.message}
          </p>

          <button
            type="button"
            onClick={dismissEmailToast}
            aria-label="Dismiss notification"
            className="p-1 rounded-lg opacity-75 hover:opacity-100 hover:bg-white/10 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
