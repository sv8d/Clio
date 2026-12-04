import React from 'react';

const TONES = {
  charcoal: { mark: '#252724', frame: '#A68C67', accent: '#A68C67' },
  bronze: { mark: '#A68C67', frame: '#D9C9AE', accent: '#A68C67' },
  light: { mark: '#F5F3EE', frame: '#A68C67', accent: '#F5F3EE' },
};

export function ClioMonogram({ size = 36, tone = 'charcoal', framed = true, className = '' }) {
  const c = TONES[tone] || TONES.charcoal;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      {framed && (
        <rect x="5.5" y="5.5" width="53" height="53" stroke={c.frame} strokeWidth="1" />
      )}
      <path
        d="M43.5 21.5A15 15 0 1 0 43.5 42.5"
        stroke={c.mark}
        strokeWidth="4"
        strokeLinecap="square"
      />
      <path d="M43.5 21.5H49" stroke={c.accent} strokeWidth="1.5" />
      <path d="M43.5 42.5H49" stroke={c.accent} strokeWidth="1.5" />
    </svg>
  );
}

export function ClioWordmark({ size = 'md', tagline = false, mark = true, className = '' }) {
  const sizes = {
    sm: 'text-lg',
    md: 'text-2xl',
    lg: 'text-4xl',
    xl: 'text-6xl',
  };
  return (
    <div className={`flex flex-col ${className}`}>
      <div className="flex items-center gap-3">
        {mark && <ClioMonogram size={size === 'xl' ? 52 : size === 'lg' ? 38 : 26} />}
        <span className={`font-display tracking-[0.16em] text-charcoal ${sizes[size] || sizes.md}`}>
          CLIO
        </span>
      </div>
      {tagline && (
        <span className="mt-2 pl-[38px] text-[11px] font-semibold uppercase tracking-[0.2em] text-bronze-dark">
          Knowledge, organized.
        </span>
      )}
    </div>
  );
}

export function ArchitecturalMotif({ className = '' }) {
  return (
    <svg
      viewBox="0 0 620 760"
      fill="none"
      aria-hidden="true"
      preserveAspectRatio="xMidYMid meet"
      className={className}
    >
      <rect x="60" y="90" width="500" height="580" stroke="#A68C67" strokeOpacity="0.18" />
      <rect x="96" y="126" width="428" height="508" stroke="#A68C67" strokeOpacity="0.12" />
      <circle cx="310" cy="380" r="214" stroke="#A68C67" strokeOpacity="0.16" />
      <circle cx="310" cy="380" r="160" stroke="#A68C67" strokeOpacity="0.1" />
      <path d="M310 90V670" stroke="#A68C67" strokeOpacity="0.12" />
      <path d="M60 380H560" stroke="#A68C67" strokeOpacity="0.12" />
      <path d="M410 274A122 122 0 1 0 410 486" stroke="#A68C67" strokeOpacity="0.5" strokeWidth="2" />
      <path d="M410 274H452" stroke="#A68C67" strokeOpacity="0.5" strokeWidth="1" />
      <path d="M410 486H452" stroke="#A68C67" strokeOpacity="0.5" strokeWidth="1" />
      <path d="M60 90L96 126M560 90L524 126M60 670L96 634M560 670L524 634" stroke="#A68C67" strokeOpacity="0.2" />
      <circle cx="310" cy="380" r="3" fill="#A68C67" fillOpacity="0.5" />
    </svg>
  );
}
