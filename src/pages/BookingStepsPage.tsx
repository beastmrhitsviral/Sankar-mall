import { motion } from 'motion/react';

const BOOKING_STEPS = [
  'First, your booking information is sent to the catering team.',
  'Second, they review your event details.',
  'Third, they call you directly to finalize everything.',
] as const;

export function BookingStepsPage() {
  return (
    <section
      aria-label="Catering booking steps"
      className="max-w-[720px] mx-auto px-4 sm:px-6 py-12 sm:py-20"
    >
      <ol className="space-y-4">
        {BOOKING_STEPS.map((text, index) => (
          <motion.li
            key={text}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              duration: 0.24,
              delay: index * 0.08,
              ease: [0.22, 1, 0.36, 1],
            }}
            className="flex items-start gap-4 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs"
          >
            <span className="w-9 h-9 rounded-full bg-[#1E3A8A] text-white font-mono text-sm font-bold flex items-center justify-center shrink-0">
              {index + 1}
            </span>
            <p className="font-display text-base sm:text-lg font-semibold text-slate-900 leading-snug pt-1">
              {text}
            </p>
          </motion.li>
        ))}
      </ol>
    </section>
  );
}
