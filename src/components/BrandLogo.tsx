import lokahrLogo from '../assets/images/lokahr-logo.png';

interface BrandLogoProps {
  compact?: boolean;
  subtitle?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

const SIZE_CLASSES: Record<'sm' | 'md' | 'lg', string> = {
  sm: 'h-8',
  md: 'h-9',
  lg: 'h-14',
};

export function BrandLogo({ compact = false, subtitle = false, size = 'md' }: BrandLogoProps) {
  if (compact) {
    return (
      <div className="inline-flex items-center justify-center select-none" aria-label="lokaHR">
        <svg
          width="40"
          height="46"
          viewBox="0 0 64 74"
          fill="none"
          aria-hidden="true"
          className="shrink-0"
        >
          <defs>
            <linearGradient id="loka-dragon-main" x1="8" y1="68" x2="54" y2="8" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#9E0649" />
              <stop offset="50%" stopColor="#E60F6B" />
              <stop offset="100%" stopColor="#F43386" />
            </linearGradient>
            <linearGradient id="loka-dragon-deep" x1="16" y1="68" x2="48" y2="18" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#85043C" />
              <stop offset="100%" stopColor="#C40B5B" />
            </linearGradient>
          </defs>
          {/* Top flame/petal crest */}
          <path
            d="M27 25C26 16 32 9 43 4C40 12 41 18 37 24C34 28 29 29 27 25Z"
            fill="url(#loka-dragon-main)"
          />
          {/* Left upper petal */}
          <path
            d="M22 30C18 24 17 17 14 13C22 14 27 19 28 26C28 29 25 32 22 30Z"
            fill="url(#loka-dragon-deep)"
          />
          {/* Right upper petal */}
          <path
            d="M36 30C39 21 44 16 50 13C46 21 48 29 43 37C41 40 35 36 36 30Z"
            fill="url(#loka-dragon-main)"
          />
          {/* Outer left petal */}
          <path
            d="M17 44C12 37 10 30 12 22C18 27 22 33 21 41C20 44 18 46 17 44Z"
            fill="url(#loka-dragon-main)"
          />
          {/* Center core bulb */}
          <path
            d="M31 66C19 59 16 44 25 32C28 28 32 27 35 32C42 42 40 57 31 66Z"
            fill="url(#loka-dragon-main)"
          />
          {/* Lower left wrap petal */}
          <path
            d="M28 69C16 66 7 56 6 43C11 49 17 53 23 58C26 61 28 65 28 69Z"
            fill="url(#loka-dragon-deep)"
          />
          {/* Lower right inner wrap */}
          <path
            d="M35 67C39 54 46 43 57 35C54 47 47 59 35 67Z"
            fill="url(#loka-dragon-main)"
          />
          {/* Outer right sweeping petal */}
          <path
            d="M36 69C48 66 57 57 59 44C52 51 45 58 36 69Z"
            fill="url(#loka-dragon-deep)"
          />
        </svg>
      </div>
    );
  }

  return (
    <div className="inline-flex flex-col items-center select-none">
      <img
        src={lokahrLogo}
        alt="lokaHR"
        className={`${SIZE_CLASSES[size]} w-auto object-contain select-none`}
        draggable={false}
      />
      {subtitle && (
        <span className="mt-2 px-3 py-0.5 rounded-full bg-[#FDEBF3] text-[#C40B5B] text-[9.5px] font-bold tracking-[0.14em] uppercase">
          SAAS MULTI-TENANT HRIS
        </span>
      )}
    </div>
  );
}
