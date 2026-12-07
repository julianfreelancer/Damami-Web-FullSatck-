import React from 'react';

interface SamajEmblemProps {
  size?: number;
  withBadge?: boolean;
  className?: string;
}

/**
 * Pure vector community crest using the original project palette (#0f4c5c / #315d70 / #55a6d0),
 * safe for both UI rendering and html2canvas PDF capture.
 */
export const SamajEmblem: React.FC<SamajEmblemProps> = ({
  size = 44,
  withBadge = false,
  className = '',
}) => {
  const svg = (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Center person */}
      <circle cx="32" cy="18" r="5.2" fill="#0f4c5c" />
      <path
        d="M22.5 34.5C22.5 28.8 26.6 25 32 25C37.4 25 41.5 28.8 41.5 34.5V37.5H22.5V34.5Z"
        fill="#0f4c5c"
      />

      {/* Left person */}
      <circle cx="17.5" cy="23.5" r="4.1" fill="#315d70" />
      <path
        d="M10.5 37C10.5 32.3 13.5 29.2 17.7 29.2C19.8 29.2 21.5 29.9 22.8 31.2L21.3 37.5H10.5V37Z"
        fill="#315d70"
      />

      {/* Right person */}
      <circle cx="46.5" cy="23.5" r="4.1" fill="#315d70" />
      <path
        d="M53.5 37C53.5 32.3 50.5 29.2 46.3 29.2C44.2 29.2 42.5 29.9 41.2 31.2L42.7 37.5H53.5V37Z"
        fill="#315d70"
      />

      {/* Lower cradle swooshes */}
      <path
        d="M8 38.5C15.5 44.5 24 46.5 32 45.2C40 46.5 48.5 44.5 56 38.5C50 47.2 41.2 51.2 32 49.5C22.8 51.2 14 47.2 8 38.5Z"
        fill="#0f4c5c"
      />
      <path
        d="M12.5 45.5C19.5 50.5 26 51.5 32 50.3C38 51.5 44.5 50.5 51.5 45.5C45.5 52.5 38.5 55 32 53.5C25.5 55 18.5 52.5 12.5 45.5Z"
        fill="#315d70"
      />
    </svg>
  );

  if (!withBadge) return svg;

  return (
    <div
      className={`relative grid place-items-center rounded-full shadow-md ${className}`}
      style={{
        width: size,
        height: size,
        background: 'linear-gradient(145deg, #ffffff 0%, #f0f8fa 100%)',
        border: '2px solid rgba(15, 76, 92, 0.35)',
      }}
    >
      <SamajEmblem size={Math.round(size * 0.78)} />
    </div>
  );
};
