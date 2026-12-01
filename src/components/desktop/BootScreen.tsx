import React, { useEffect, useId, useRef, useState } from 'react';

interface BootScreenProps {
  isVisible: boolean;
  onBootComplete: () => void;
  durationMs?: number;
}

const SPINNER_DOTS = Array.from({ length: 8 }, (_, index) => {
  const angleDeg = index * 45;
  const angleRad = ((angleDeg - 90) * Math.PI) / 180;
  const radius = 14.5;
  const cx = 20 + Math.cos(angleRad) * radius;
  const cy = 20 + Math.sin(angleRad) * radius;
  // Clockwise trail opacity stepping from faint dark gray to bright white
  const opacities = [0.12, 0.22, 0.36, 0.52, 0.68, 0.82, 0.94, 1];
  return {
    index,
    cx: Number(cx.toFixed(2)),
    cy: Number(cy.toFixed(2)),
    opacity: opacities[index],
  };
});

export const BootScreen: React.FC<BootScreenProps> = ({
  isVisible,
  onBootComplete,
  durationMs = 2600,
}) => {
  const [fadingOut, setFadingOut] = useState(false);
  const [logoEntered, setLogoEntered] = useState(false);
  const gradId = useId();
  const onBootCompleteRef = useRef(onBootComplete);
  onBootCompleteRef.current = onBootComplete;

  useEffect(() => {
    if (!isVisible) return;

    setFadingOut(false);
    setLogoEntered(false);

    const enterTimer = window.setTimeout(() => {
      setLogoEntered(true);
    }, 40);

    const fadeDelay = Math.max(800, durationMs - 480);
    const fadeTimer = window.setTimeout(() => {
      setFadingOut(true);
    }, fadeDelay);

    const doneTimer = window.setTimeout(() => {
      onBootCompleteRef.current();
    }, durationMs);

    return () => {
      window.clearTimeout(enterTimer);
      window.clearTimeout(fadeTimer);
      window.clearTimeout(doneTimer);
    };
  }, [isVisible, durationMs]);

  if (!isVisible) return null;

  return (
    <div
      role="status"
      aria-label="System Booting"
      className={`fixed inset-0 z-[9999] bg-black flex flex-col items-center select-none transition-opacity duration-500 ease-out ${
        fadingOut ? 'opacity-0 pointer-events-none' : 'opacity-100 cursor-wait'
      }`}
    >
      {/* Upper-Center Orbital Eclipse Emblem */}
      <div
        className={`mt-[24vh] sm:mt-[25vh] transition-all duration-700 ease-out ${
          logoEntered ? 'opacity-100 scale-100' : 'opacity-0 scale-95'
        }`}
      >
        <svg
          viewBox="0 0 120 120"
          className="w-28 h-28 sm:w-32 sm:h-32"
          aria-hidden="true"
        >
          <defs>
            <linearGradient
              id={gradId}
              x1="7"
              y1="60"
              x2="113"
              y2="60"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor="#000000" />
              <stop offset="18%" stopColor="#1b1b1b" />
              <stop offset="46%" stopColor="#6f6f6f" />
              <stop offset="76%" stopColor="#dadada" />
              <stop offset="100%" stopColor="#ffffff" />
            </linearGradient>
          </defs>

          {/* Outer Horizontal Sweep Ring */}
          <circle
            cx="60"
            cy="60"
            r="46"
            fill="none"
            stroke={`url(#${gradId})`}
            strokeWidth="14"
          />

          {/* Inner Pure White Core */}
          <circle cx="60" cy="60" r="28" fill="#ffffff" />
        </svg>
      </div>

      {/* Lower-Center 8-Dot Circular Boot Spinner */}
      <div
        className={`mt-auto mb-[19vh] sm:mb-[21vh] transition-opacity duration-500 delay-150 ${
          logoEntered ? 'opacity-100' : 'opacity-0'
        }`}
      >
        <svg
          viewBox="0 0 40 40"
          className="w-9 h-9 sm:w-10 sm:h-10 boot-spinner-8step"
          aria-hidden="true"
        >
          {SPINNER_DOTS.map((dot) => (
            <circle
              key={dot.index}
              cx={dot.cx}
              cy={dot.cy}
              r="2.65"
              fill="#ffffff"
              fillOpacity={dot.opacity}
            />
          ))}
        </svg>
      </div>
    </div>
  );
};
