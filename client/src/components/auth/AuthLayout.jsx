import LogoMark from '../LogoMark';
import SilkBackground from './SilkBackground';
import SplitHeading from './SplitHeading';

// The frame of every sign-in page, the DigitalTWIN AI way: a teal brand panel on the left
// (hidden on phones, so the form gets the whole width) and the form on the right.
export default function AuthLayout({ title, subtitle, panelTitle, panelText, children, footer }) {
  return (
    <div className="flex min-h-screen min-h-[100dvh] w-full bg-white font-twin-sans text-twin-ink">
      <div className="relative hidden w-1/2 shrink-0 flex-col justify-center overflow-hidden bg-gradient-to-br from-twin-tealdark to-twin-teal px-16 text-white md:flex">
        <SilkBackground />
        <div className="relative z-10">
          <LogoMark size={112} className="mb-7 drop-shadow-[0_0_16px_rgba(255,255,255,0.55)]" />
          <h2 className="max-w-[18ch] font-twin-serif text-[32px] font-semibold leading-tight text-white">{panelTitle}</h2>
          <p className="mt-4 max-w-[36ch] text-[15px] leading-relaxed text-white/75">{panelText}</p>
        </div>
      </div>

      <div className="flex w-full flex-1 items-center justify-center overflow-y-auto p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-[max(1.5rem,env(safe-area-inset-top))]">
        <div className="w-full max-w-sm">
          <div className="mb-6">
            <p className="text-sm font-semibold uppercase tracking-wide text-twin-teal">DecisionLog</p>
            <SplitHeading as="h1" text={title} className="mt-2 font-twin-serif text-2xl font-semibold text-twin-ink" />
            <p className="mt-1 text-sm text-twin-ink3">{subtitle}</p>
          </div>

          {children}

          {footer && <p className="mt-6 text-center text-sm text-twin-ink3">{footer}</p>}
        </div>
      </div>
    </div>
  );
}
