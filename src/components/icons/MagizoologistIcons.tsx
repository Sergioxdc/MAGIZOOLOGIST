import type { SVGProps } from 'react';

type IconProps = SVGProps<SVGSVGElement>;

/** Emblema original principal de MAGIZOOLOGIST (brújula + huevo rúnico). */
export function BrandEmblemIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 64 64" fill="none" aria-hidden="true" {...props}>
      <circle cx="32" cy="32" r="27" stroke="currentColor" strokeOpacity="0.45" strokeWidth="1.5" />
      <circle cx="32" cy="32" r="22" stroke="currentColor" strokeOpacity="0.25" strokeWidth="1" strokeDasharray="3 4" />
      <path d="M32 6L35 13L32 11.5L29 13L32 6Z" fill="currentColor" />
      <path d="M32 58L35 51L32 52.5L29 51L32 58Z" fill="currentColor" />
      <path d="M6 32L13 29L11.5 32L13 35L6 32Z" fill="currentColor" />
      <path d="M58 32L51 29L52.5 32L51 35L58 32Z" fill="currentColor" />
      <path
        d="M32 17C39 23.5 43 31 43 37.5C43 43.8 38.2 48 32 48C25.8 48 21 43.8 21 37.5C21 31 25 23.5 32 17Z"
        stroke="currentColor"
        strokeWidth="2"
        fill="currentColor"
        fillOpacity="0.14"
      />
      <path
        d="M22.5 36.5C27 34.5 32 39.5 32 46C32 39.5 37 34.5 41.5 36.5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeOpacity="0.85"
      />
      <circle cx="32" cy="29.5" r="2.8" fill="currentColor" />
    </svg>
  );
}

/** Icono original de Inicio (portal del santuario). */
export function SanctuaryArchIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
      <path d="M4 20h16" />
      <path d="M6 20V11a6 6 0 0 1 12 0v9" />
      <path d="M9 20v-7a3 3 0 0 1 6 0v7" />
      <circle cx="12" cy="8.5" r="1.2" fill="currentColor" stroke="none" />
    </svg>
  );
}

/** Icono original de Incubación (huevo en nido rúnico). */
export function RuneEggIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
      <path d="M12 3.5C15.5 7 18 11 18 14.5A6 6 0 0 1 6 14.5C6 11 8.5 7 12 3.5Z" />
      <path d="M7.5 14.2c1.8-.9 3.6 1 4.5 3.3.9-2.3 2.7-4.2 4.5-3.3" strokeOpacity="0.8" />
      <circle cx="12" cy="10.5" r="1" fill="currentColor" stroke="none" />
    </svg>
  );
}

/** Icono original de Bestiario / Criaturas (huella y hoja). */
export function BestiaryIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
      <path d="M5 4.5h11a2.5 2.5 0 0 1 2.5 2.5v12.5H7.5A2.5 2.5 0 0 1 5 17V4.5Z" />
      <path d="M5 17a2.5 2.5 0 0 1 2.5-2.5H18.5" />
      <path d="M12 7.5c1.8 1.5 2.6 3 2.6 4.1a2.6 2.6 0 1 1-5.2 0c0-1.1.8-2.6 2.6-4.1Z" />
    </svg>
  );
}

/** Icono original de Linterna / Actividades Idle. */
export function LanternIdleIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
      <path d="M9.5 4h5" />
      <path d="M12 4v2.5" />
      <path d="M8.5 7.5h7l1.2 9.5H7.3l1.2-9.5Z" />
      <path d="M6.5 20h11" />
      <path d="M12 10.5v3.5" />
      <circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none" opacity="0.7" />
    </svg>
  );
}
