import type { ButtonHTMLAttributes, ReactNode } from 'react';
import type { CartLine } from '@shared/types';
import { Spinner } from '@/components/ui';
import { CheckoutStepGlyph } from '@/components/HimalayanAtmosphere';
import type { CheckoutStage } from './checkoutUtils';

const ACTION_BASE =
  'inline-flex items-center justify-center gap-2 rounded-xl text-sm font-semibold tracking-[0.01em] transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#132E26] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FBF5EC] disabled:cursor-not-allowed disabled:opacity-50';

const ACTION_VARIANTS = {
  primary: 'border border-[#132E26] bg-[#132E26] text-[#FFFDF9] shadow-[0_6px_16px_-8px_rgba(19,46,38,0.45)] hover:bg-[#0B1F19]',
  secondary: 'border border-[#D9CFC0] bg-[#FFFDF9] text-[#132E26] hover:border-[#132E26]/60 hover:bg-[#F5EEE3]',
  quiet: 'border border-transparent text-[#132E26] hover:bg-[#132E26]/[0.06]',
  danger: 'border border-danger bg-danger text-white hover:bg-danger',
} as const;

export function CheckoutAction({
  variant = 'primary',
  loading,
  fullWidth,
  className = '',
  children,
  disabled,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: keyof typeof ACTION_VARIANTS;
  loading?: boolean;
  fullWidth?: boolean;
}) {
  return (
    <button
      className={`${ACTION_BASE} ${ACTION_VARIANTS[variant]} h-11 px-5 ${fullWidth ? 'w-full' : ''} ${className}`}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading ? <Spinner className="h-4 w-4" /> : null}
      {children}
    </button>
  );
}

const STAGES: { stage: CheckoutStage; label: string; icon: 'pin' | 'card' | 'bag' }[] = [
  { stage: 1, label: 'Address & Delivery', icon: 'pin' },
  { stage: 2, label: 'Payment', icon: 'card' },
  { stage: 3, label: 'Review', icon: 'bag' },
];

export function CheckoutProgress({
  stage,
  onNavigate,
}: {
  stage: CheckoutStage;
  onNavigate: (stage: CheckoutStage) => void;
}) {
  return (
    <nav aria-label="Checkout progress" className="py-2">
      <ol className="mx-auto flex max-w-3xl items-center gap-2 sm:gap-4">
        {STAGES.map((item, index) => {
          const complete = item.stage < stage;
          const current = item.stage === stage;
          return (
            <li key={item.stage} className={`flex min-w-0 items-center gap-2 sm:gap-3 ${index < STAGES.length - 1 ? 'flex-1' : ''}`}>
              {complete ? (
                <button
                  type="button"
                  onClick={() => onNavigate(item.stage)}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#1D573F] text-[#FFFDF9] shadow-2xs transition-colors hover:bg-[#132E26]"
                  aria-label={`Go back to ${item.label}`}
                >
                  <CheckoutStepGlyph icon="check" className="h-4 w-4" />
                </button>
              ) : (
                <span
                  aria-hidden
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition-colors ${
                    current
                      ? 'border-[#132E26] bg-[#132E26] text-[#FFFDF9] shadow-[0_6px_14px_-6px_rgba(19,46,38,0.5)]'
                      : 'border-[#D9D0C1] bg-[#F3ECE1] text-[#5C6660]'
                  }`}
                >
                  <CheckoutStepGlyph icon={item.icon} className="h-4 w-4" />
                </span>
              )}
              <span
                className={`truncate text-[12px] tracking-[0.01em] ${
                  current ? 'font-bold text-[#132E26]' : complete ? 'font-medium text-[#1D573F]' : 'font-medium text-[#5C6660]'
                }`}
                aria-current={current ? 'step' : undefined}
              >
                <span className="hidden sm:inline">{item.stage}. </span>
                {item.label}
              </span>
              {index < STAGES.length - 1 ? <span className={`h-px min-w-4 flex-1 ${complete ? 'bg-[#1D573F]/45' : 'bg-[#D5CCBE]'}`} aria-hidden /> : null}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

export function CheckoutPanel({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <section
      className={`rounded-2xl border border-[#E5DDD0] bg-[#FFFDF9] shadow-[0_12px_32px_-20px_rgba(19,46,38,0.18)] ${className}`}
    >
      {children}
    </section>
  );
}

export function SectionHeading({
  step,
  title,
  description,
  action,
}: {
  step?: string;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div>
        {step ? (
          <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#C96B45]">{step}</p>
        ) : null}
        <h2 className="mt-1 font-serif text-[28px] leading-tight text-[#132E26]">{title}</h2>
        {description ? <p className="mt-1.5 max-w-xl text-[12.5px] leading-relaxed text-[#55615B]">{description}</p> : null}
      </div>
      {action}
    </div>
  );
}

export function ProductThumb({ line, size = 'md' }: { line: Pick<CartLine, 'name' | 'imageUrl' | 'imageAlt'>; size?: 'sm' | 'md' }) {
  const dimension = size === 'sm' ? 'h-12 w-12' : 'h-16 w-16';
  return (
    <span className={`${dimension} flex shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#E5DDD0] bg-[#F5EEE3]`}>
      {line.imageUrl ? (
        <img src={line.imageUrl} alt={line.imageAlt ?? line.name} className="h-full w-full object-cover" loading="lazy" />
      ) : (
        <span className="font-serif text-xl text-[#132E26]/60" aria-hidden>
          {line.name.trim().charAt(0).toUpperCase()}
        </span>
      )}
    </span>
  );
}

export function BackLink({ onClick, children = 'Back' }: { onClick: () => void; children?: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex min-h-11 sm:min-h-9 items-center gap-1.5 text-[12.5px] font-medium text-[#55615B] transition-colors hover:text-[#132E26]"
    >
      <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" aria-hidden>
        <path d="M10 3 5 8l5 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      {children}
    </button>
  );
}
