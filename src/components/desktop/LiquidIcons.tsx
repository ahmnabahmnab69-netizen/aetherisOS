import React, { useEffect, useId, useState } from 'react';
import { AppId } from '../../types/os';

interface IconProps {
  className?: string;
  size?: number;
}

/**
 * Bespoke Liquid Glass App Icons.
 * Hand-crafted with multi-layered optical glass geometry, specular rims,
 * and delicate etched detailing—moving away from generic AI candy gradients.
 */

// 1. Files: Custom uploaded Liquid Files Icon (scaled & centered to match 44/48 SVG squircle fill)
export const FilesGlassIcon: React.FC<IconProps> = ({ className = 'w-full h-full', size = 48 }) => (
  <div
    className={`relative inline-flex items-center justify-center overflow-hidden select-none pointer-events-none ${className}`}
    style={{ width: size, height: size }}
  >
    <div
      className="relative w-full h-full flex items-center justify-center"
      style={{ transform: 'translateY(1.53%) scale(1.39)' }}
    >
      <img
        src="/assets/aistudio/4312-removebg-preview_92f2ee83.png"
        alt="Liquid Files"
        width={size}
        height={size}
        draggable={false}
        className="w-full h-full object-contain"
      />
    </div>
  </div>
);

// 1b. Folder: Custom uploaded stacked Folder Icon (without white app frame)
export const FolderGlassIcon: React.FC<IconProps> = ({ className = 'w-full h-full', size }) => (
  <div
    className={`relative inline-flex items-center justify-center overflow-hidden select-none pointer-events-none shrink-0 ${className}`}
    style={size !== undefined ? { width: size, height: size } : undefined}
  >
    <div
      className="relative w-full h-full flex items-center justify-center"
      style={{ transform: 'scale(1.245)' }}
    >
      <img
        src="/assets/aistudio/4316-removebg-preview_9778b353.png"
        alt="Folder"
        draggable={false}
        className="w-full h-full object-contain"
      />
    </div>
  </div>
);

// 1c. Document: Custom uploaded Document File Icon
export const DocumentGlassIcon: React.FC<IconProps> = ({ className = 'w-full h-full', size }) => (
  <div
    className={`relative inline-flex items-center justify-center overflow-hidden select-none pointer-events-none shrink-0 ${className}`}
    style={size !== undefined ? { width: size, height: size } : undefined}
  >
    <div
      className="relative w-full h-full flex items-center justify-center"
      style={{ transform: 'translate(-0.49%, 3.07%) scale(1.28)' }}
    >
      <img
        src="/assets/aistudio/4334-removebg-preview_18a68cbb.png"
        alt="Document"
        draggable={false}
        className="w-full h-full object-contain"
      />
    </div>
  </div>
);

// 2. Notes: Custom uploaded Liquid Notes Icon (scaled & centered to match 44/48 SVG squircle fill)
export const NotesGlassIcon: React.FC<IconProps> = ({ className = 'w-full h-full', size = 48 }) => (
  <div
    className={`relative inline-flex items-center justify-center overflow-hidden select-none pointer-events-none ${className}`}
    style={{ width: size, height: size }}
  >
    <div
      className="relative w-full h-full flex items-center justify-center"
      style={{ transform: 'translateY(3.1%) scale(1.35)' }}
    >
      <img
        src="/assets/aistudio/4308-removebg-preview_2c4afbc4.png"
        alt="Liquid Notes"
        width={size}
        height={size}
        draggable={false}
        className="w-full h-full object-contain"
      />
    </div>
  </div>
);

// 3. Studio: Prismatic Optical Glass Lens
export const StudioGlassIcon: React.FC<IconProps> = ({ className = 'w-full h-full', size = 48 }) => (
  <svg viewBox="0 0 48 48" width={size} height={size} fill="none" className={className}>
    <defs>
      <linearGradient id="studio-bg" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#1f182f" stopOpacity="0.85" />
        <stop offset="100%" stopColor="#0c0916" stopOpacity="0.95" />
      </linearGradient>
      <linearGradient id="prism-grad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#a855f7" stopOpacity="0.8" />
        <stop offset="50%" stopColor="#38bdf8" stopOpacity="0.7" />
        <stop offset="100%" stopColor="#ec4899" stopOpacity="0.8" />
      </linearGradient>
    </defs>
    <rect x="2" y="2" width="44" height="44" rx="12" fill="url(#studio-bg)" stroke="rgba(255,255,255,0.18)" strokeWidth="1" />
    <circle cx="24" cy="24" r="14" stroke="rgba(255,255,255,0.3)" strokeWidth="1.5" />
    <circle cx="24" cy="24" r="11" fill="url(#prism-grad)" />
    <circle cx="24" cy="24" r="6" fill="#0f0b1e" stroke="rgba(255,255,255,0.4)" strokeWidth="0.8" />
    <path d="M17 18C19 15 23 14 27 15" stroke="#ffffff" strokeWidth="1.5" strokeLinecap="round" strokeOpacity="0.8" />
  </svg>
);

// 4. Audio: Custom uploaded Ambient Flow Music Icon (scaled & centered to match 44/48 SVG squircle fill)
export const AudioGlassIcon: React.FC<IconProps> = ({ className = 'w-full h-full', size = 48 }) => (
  <div
    className={`relative inline-flex items-center justify-center overflow-hidden select-none pointer-events-none ${className}`}
    style={{ width: size, height: size }}
  >
    <div
      className="relative w-full h-full flex items-center justify-center"
      style={{ transform: 'translateY(-0.72%) scale(1.2)' }}
    >
      <img
        src="/assets/aistudio/4328-removebg-preview_f0b7958a.png"
        alt="Ambient Flow"
        width={size}
        height={size}
        draggable={false}
        className="w-full h-full object-contain"
      />
    </div>
  </div>
);

// 5. Terminal: Custom uploaded Liquid Shell Icon (scaled & centered to match 44/48 SVG squircle fill)
export const TerminalGlassIcon: React.FC<IconProps> = ({ className = 'w-full h-full', size = 48 }) => (
  <div
    className={`relative inline-flex items-center justify-center overflow-hidden select-none pointer-events-none ${className}`}
    style={{ width: size, height: size }}
  >
    <div
      className="relative w-full h-full flex items-center justify-center"
      style={{ transform: 'scale(1.097) translate(0.1%, -0.8%)' }}
    >
      <img
        src="/assets/aistudio/4346-removebg-preview_fccb38a1.png"
        alt="Liquid Shell"
        width={size}
        height={size}
        draggable={false}
        className="w-full h-full object-contain"
      />
    </div>
  </div>
);

// 6. Calculator: Frosted Glass Numeric Matrix
export const CalcGlassIcon: React.FC<IconProps> = ({ className = 'w-full h-full', size = 48 }) => (
  <svg viewBox="0 0 48 48" width={size} height={size} fill="none" className={className}>
    <defs>
      <linearGradient id="calc-bg" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#162032" stopOpacity="0.85" />
        <stop offset="100%" stopColor="#080e18" stopOpacity="0.95" />
      </linearGradient>
    </defs>
    <rect x="2" y="2" width="44" height="44" rx="12" fill="url(#calc-bg)" stroke="rgba(255,255,255,0.18)" strokeWidth="1" />
    <rect x="11" y="10" width="26" height="8" rx="2" fill="#0369a1" fillOpacity="0.35" stroke="rgba(56,189,248,0.4)" strokeWidth="0.8" />
    <circle cx="33" cy="14" r="1.5" fill="#38bdf8" />
    <circle cx="15" cy="23" r="2.2" fill="#ffffff" fillOpacity="0.8" />
    <circle cx="24" cy="23" r="2.2" fill="#ffffff" fillOpacity="0.8" />
    <circle cx="33" cy="23" r="2.2" fill="#f59e0b" fillOpacity="0.9" />
    <circle cx="15" cy="30" r="2.2" fill="#ffffff" fillOpacity="0.8" />
    <circle cx="24" cy="30" r="2.2" fill="#ffffff" fillOpacity="0.8" />
    <circle cx="33" cy="30" r="2.2" fill="#38bdf8" fillOpacity="0.9" />
  </svg>
);

// 7. Gallery: Custom uploaded Visuals Gallery Icon (scaled, centered & left-sliver clipped)
export const GalleryGlassIcon: React.FC<IconProps> = ({ className = 'w-full h-full', size = 48 }) => (
  <div
    className={`relative inline-flex items-center justify-center overflow-hidden select-none pointer-events-none ${className}`}
    style={{ width: size, height: size }}
  >
    <div
      className="relative w-full h-full flex items-center justify-center"
      style={{ transform: 'translate(-7.07%, 0.79%) scale(1.31)' }}
    >
      <img
        src="/assets/aistudio/4319-removebg-preview_f81867e8.png"
        alt="Visuals Gallery"
        width={size}
        height={size}
        draggable={false}
        style={{ clipPath: 'inset(0 0 0 12%)' }}
        className="w-full h-full object-contain"
      />
    </div>
  </div>
);

// 8. Settings: Custom uploaded System Preferences Icon (scaled to match 44/48 SVG squircle fill)
export const SettingsGlassIcon: React.FC<IconProps> = ({ className = 'w-full h-full', size = 48 }) => (
  <div
    className={`relative inline-flex items-center justify-center overflow-hidden select-none pointer-events-none ${className}`}
    style={{ width: size, height: size }}
  >
    <div
      className="relative w-full h-full flex items-center justify-center"
      style={{ transform: 'scale(1.145)' }}
    >
      <img
        src="/assets/aistudio/4331-removebg-preview_e5bf0b54.png"
        alt="System Preferences"
        width={size}
        height={size}
        draggable={false}
        className="w-full h-full object-contain"
      />
    </div>
  </div>
);

// 9. Trash: Smoked glass receptacle
export const TrashGlassIcon: React.FC<IconProps> = ({ className = 'w-full h-full', size = 48 }) => (
  <svg viewBox="0 0 48 48" width={size} height={size} fill="none" className={className}>
    <defs>
      <linearGradient id="trash-bg" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#1e2430" stopOpacity="0.85" />
        <stop offset="100%" stopColor="#0c0e14" stopOpacity="0.95" />
      </linearGradient>
    </defs>
    <rect x="2" y="2" width="44" height="44" rx="12" fill="url(#trash-bg)" stroke="rgba(255,255,255,0.18)" strokeWidth="1" />
    <path d="M14 16H34M20 16V13C20 12.4477 20.4477 12 21 12H27C27.5523 12 28 12.4477 28 13V16M16 16L18 34C18 35.1046 18.8954 36 20 36H28C29.1046 36 30 35.1046 30 34L32 16" stroke="#94a3b8" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

// ----------------------------------------------------
// NEW OFFICE SUITE LIQUID GLASS ICONS
// ----------------------------------------------------

// 10. Word: Custom uploaded Document Icon (scaled & centered with white inner backing for cutout lines)
export const WordGlassIcon: React.FC<IconProps> = ({ className = 'w-full h-full', size = 48 }) => (
  <div
    className={`relative inline-flex items-center justify-center overflow-hidden select-none pointer-events-none ${className}`}
    style={{ width: size, height: size }}
  >
    <div
      className="relative w-full h-full flex items-center justify-center"
      style={{ transform: 'translateY(8.84%) scale(1.36)' }}
    >
      {/* White fill behind the 3 transparent line cutouts (38%-62% x, 31.8%-54% y) */}
      <div className="absolute left-[36%] top-[30%] w-[28%] h-[26%] bg-white rounded-[2px]" />
      <img
        src="/assets/aistudio/4304-removebg-preview_f855af0a.png"
        alt="Word"
        width={size}
        height={size}
        draggable={false}
        className="relative z-10 w-full h-full object-contain"
      />
    </div>
  </div>
);

// 11. Excel: Custom uploaded Spreadsheet Icon (scaled & centered to match 44/48 SVG squircle fill)
export const ExcelGlassIcon: React.FC<IconProps> = ({ className = 'w-full h-full', size = 48 }) => (
  <div
    className={`relative inline-flex items-center justify-center overflow-hidden select-none pointer-events-none ${className}`}
    style={{ width: size, height: size }}
  >
    <div
      className="relative w-full h-full flex items-center justify-center"
      style={{ transform: 'translateY(4.46%) scale(1.275)' }}
    >
      <img
        src="/assets/aistudio/4301-removebg-preview_5e3fe3aa.png"
        alt="Excel"
        width={size}
        height={size}
        draggable={false}
        className="w-full h-full object-contain"
      />
    </div>
  </div>
);

// 12. PowerPoint: Custom uploaded Presentation Icon (scaled & centered with white inner backing for cutout bars)
export const PowerPointGlassIcon: React.FC<IconProps> = ({ className = 'w-full h-full', size = 48 }) => (
  <div
    className={`relative inline-flex items-center justify-center overflow-hidden select-none pointer-events-none ${className}`}
    style={{ width: size, height: size }}
  >
    <div
      className="relative w-full h-full flex items-center justify-center"
      style={{ transform: 'translateY(1.48%) scale(1.23)' }}
    >
      {/* White fill behind the 3 transparent line cutouts (27%-53% x, 36%-56% y) */}
      <div className="absolute left-[25%] top-[34%] w-[32%] h-[25%] bg-white rounded-[2px]" />
      <img
        src="/assets/aistudio/4298-removebg-preview_7221ef33.png"
        alt="PowerPoint"
        width={size}
        height={size}
        draggable={false}
        className="relative z-10 w-full h-full object-contain"
      />
    </div>
  </div>
);

// 13. Notion: Titanium Smoked Workspace with modular block geometry & 'N' monogram
export const NotionGlassIcon: React.FC<IconProps> = ({ className = 'w-full h-full', size = 48 }) => (
  <svg viewBox="0 0 48 48" width={size} height={size} fill="none" className={className}>
    <defs>
      <linearGradient id="notion-bg" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#27272a" stopOpacity="0.9" />
        <stop offset="100%" stopColor="#09090b" stopOpacity="0.98" />
      </linearGradient>
      <linearGradient id="notion-glass" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#f4f4f5" stopOpacity="0.95" />
        <stop offset="100%" stopColor="#d4d4d8" stopOpacity="0.8" />
      </linearGradient>
    </defs>
    <rect x="2" y="2" width="44" height="44" rx="12" fill="url(#notion-bg)" stroke="rgba(255,255,255,0.22)" strokeWidth="1" />
    {/* Notion cube / notebook outline */}
    <rect x="10" y="9" width="28" height="30" rx="4" fill="rgba(255,255,255,0.06)" stroke="rgba(255,255,255,0.3)" strokeWidth="1" />
    {/* Bold sculptural 'N' Monograph */}
    <path d="M16 16V32L28 18V32" stroke="#ffffff" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
    <line x1="16" y1="16" x2="19" y2="16" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" />
    <line x1="25" y1="32" x2="31" y2="32" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

// 14. Matrix AI: Custom uploaded MatrixAI Icon (scaled & centered to match 44/48 SVG squircle fill)
export const MatrixGlassIcon: React.FC<IconProps> = ({ className = 'w-full h-full', size = 48 }) => (
  <div
    className={`relative inline-flex items-center justify-center overflow-hidden select-none pointer-events-none ${className}`}
    style={{ width: size, height: size }}
  >
    <div
      className="relative w-full h-full flex items-center justify-center"
      style={{ transform: 'scale(1.194) translate(-1.9%, -2.2%)' }}
    >
      <img
        src="/assets/aistudio/4343-removebg-preview_66e4235d.png"
        alt="MatrixAI"
        width={size}
        height={size}
        draggable={false}
        className="w-full h-full object-contain"
      />
    </div>
  </div>
);

// 15. Calendar: Custom uploaded Liquid Calendar Icon with live dynamic day-of-month number
export const CalendarGlassIcon: React.FC<IconProps> = ({ className = 'w-full h-full', size = 48 }) => {
  const [dayOfMonth, setDayOfMonth] = useState<number>(() => new Date().getDate());
  const gradientId = useId();

  useEffect(() => {
    const syncDate = () => {
      const nextDay = new Date().getDate();
      setDayOfMonth((prev) => (prev === nextDay ? prev : nextDay));
    };

    const intervalId = window.setInterval(syncDate, 30_000);
    window.addEventListener('visibilitychange', syncDate);
    window.addEventListener('focus', syncDate);

    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener('visibilitychange', syncDate);
      window.removeEventListener('focus', syncDate);
    };
  }, []);

  return (
    <div
      className={`relative inline-flex items-center justify-center overflow-hidden select-none pointer-events-none ${className}`}
      style={{ width: size, height: size }}
    >
      <div
        className="relative w-full h-full flex items-center justify-center"
        style={{ transform: 'translateY(2.66%) scale(1.475)' }}
      >
        <img
          src="/assets/aistudio/4324-removebg-preview_c232f0b6.png"
          alt={`Liquid Calendar (${dayOfMonth})`}
          width={size}
          height={size}
          draggable={false}
          className="w-full h-full object-contain"
        />
        <svg
          viewBox="0 0 500 500"
          className="absolute inset-0 w-full h-full pointer-events-none"
          aria-hidden="true"
        >
          <defs>
            <linearGradient
              id={gradientId}
              x1="175"
              y1="0"
              x2="330"
              y2="0"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor="rgb(129, 100, 250)" />
              <stop offset="48.4%" stopColor="rgb(112, 154, 242)" />
              <stop offset="100%" stopColor="rgb(97, 205, 233)" />
            </linearGradient>
          </defs>
          {/* Seamless gradient cover over the baked-in "29" pixels (182..324 x 179..281) */}
          <rect x="175" y="172" width="155" height="114" rx="10" fill={`url(#${gradientId})`} />
          <text
            x="250"
            y="232"
            textAnchor="middle"
            dominantBaseline="central"
            fill="#ffffff"
            fontSize="132"
            fontWeight="800"
            letterSpacing={dayOfMonth >= 10 ? -4 : 0}
            style={{
              fontFamily:
                "ui-sans-serif, system-ui, -apple-system, 'SF Pro Display', 'Segoe UI', Roboto, sans-serif",
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            {dayOfMonth}
          </text>
        </svg>
      </div>
    </div>
  );
};

// Master App Icon Resolver
export const AppGlassIcon: React.FC<{ appId: AppId; size?: number; className?: string }> = ({ appId, size, className }) => {
  switch (appId) {
    case 'files': return <FilesGlassIcon size={size} className={className} />;
    case 'notes': return <NotesGlassIcon size={size} className={className} />;
    case 'studio': return <StudioGlassIcon size={size} className={className} />;
    case 'audio': return <AudioGlassIcon size={size} className={className} />;
    case 'terminal': return <TerminalGlassIcon size={size} className={className} />;
    case 'calc': return <CalcGlassIcon size={size} className={className} />;
    case 'gallery': return <GalleryGlassIcon size={size} className={className} />;
    case 'settings': return <SettingsGlassIcon size={size} className={className} />;
    case 'word': return <WordGlassIcon size={size} className={className} />;
    case 'excel': return <ExcelGlassIcon size={size} className={className} />;
    case 'powerpoint': return <PowerPointGlassIcon size={size} className={className} />;
    case 'notion': return <NotionGlassIcon size={size} className={className} />;
    case 'matrix': return <MatrixGlassIcon size={size} className={className} />;
    case 'calendar': return <CalendarGlassIcon size={size} className={className} />;
    default: return <FilesGlassIcon size={size} className={className} />;
  }
};
