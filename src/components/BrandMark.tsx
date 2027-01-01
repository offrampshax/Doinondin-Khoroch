import { useState } from 'react';

interface BrandMarkProps {
  size?: 'sm' | 'md' | 'lg';
}

const APP_ICON_PATH = '/assets/aistudio/Gemini_Generated_Image_a64d2523.jpeg';

export function BrandMark({ size = 'md' }: BrandMarkProps) {
  const [imgError, setImgError] = useState(false);

  const dims =
    size === 'sm' ? 'w-8 h-8 rounded-lg' : size === 'lg' ? 'w-12 h-12 rounded-2xl' : 'w-9 h-9 rounded-xl';

  if (imgError) {
    return (
      <div
        className={`${dims} shrink-0 bg-[#111310] border border-[#303A34] flex items-center justify-center`}
        aria-hidden="true"
      >
        <svg viewBox="0 0 128 128" className="w-6 h-6" fill="none">
          <rect x="20" y="28" width="76" height="72" rx="14" stroke="#B8F28B" strokeWidth="8" />
          <path d="M20 48H96" stroke="#B8F28B" strokeWidth="8" />
          <rect x="34" y="16" width="10" height="20" rx="5" fill="#B8F28B" />
          <rect x="72" y="16" width="10" height="20" rx="5" fill="#B8F28B" />
          <circle cx="90" cy="88" r="24" fill="#B8F28B" />
          <text
            x="90"
            y="96"
            textAnchor="middle"
            fontSize="26"
            fontWeight="700"
            fill="#111310"
          >
            ৳
          </text>
        </svg>
      </div>
    );
  }

  return (
    <div
      className={`${dims} shrink-0 overflow-hidden bg-[#111310] border border-[#303A34] flex items-center justify-center`}
    >
      <img
        src={APP_ICON_PATH}
        alt="Doinondin Khoroch logo"
        referrerPolicy="no-referrer"
        onError={() => setImgError(true)}
        className="w-full h-full object-cover scale-110"
      />
    </div>
  );
}
