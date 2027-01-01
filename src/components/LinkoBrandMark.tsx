import React, { useId } from 'react';

interface LinkoBrandMarkProps {
  className?: string;
  alt?: string;
  customIconUrl?: string;
}

export const LinkoBrandMark: React.FC<LinkoBrandMarkProps> = ({
  className = 'w-10 h-10',
  alt = 'Linko Pro',
  customIconUrl,
}) => {
  const uid = useId().replace(/:/g, '');
  const gradId = `linkoGrad_${uid}`;
  const sheenId = `linkoSheen_${uid}`;

  if (customIconUrl) {
    return (
      <img
        src={customIconUrl}
        alt={alt}
        decoding="async"
        referrerPolicy="no-referrer"
        className={`${className} object-contain rounded-xl`}
      />
    );
  }

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 512 512"
      fill="none"
      role="img"
      aria-label={alt}
      className={className}
    >
      <defs>
        <linearGradient id={gradId} x1="48" y1="464" x2="464" y2="48" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#DB2777" />
          <stop offset="52%" stopColor="#F43F5E" />
          <stop offset="100%" stopColor="#F97316" />
        </linearGradient>
        <linearGradient id={sheenId} x1="256" y1="24" x2="256" y2="240" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>
      </defs>
      <rect x="24" y="24" width="464" height="464" rx="116" fill={`url(#${gradId})`} />
      <rect x="25.5" y="25.5" width="461" height="461" rx="114.5" stroke={`url(#${sheenId})`} strokeWidth="3" />
      <path
        d="M151 136V320C151 350.928 176.072 376 207 376H361"
        stroke="#FFFFFF"
        strokeWidth="48"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="241" cy="286" r="24" fill="#FFFFFF" />
      <path
        d="M241 220C277.451 220 307 249.549 307 286"
        stroke="#FFFFFF"
        strokeWidth="32"
        strokeLinecap="round"
      />
      <path
        d="M241 160C310.588 160 367 216.412 367 286"
        stroke="#FFFFFF"
        strokeWidth="32"
        strokeLinecap="round"
      />
    </svg>
  );
};
