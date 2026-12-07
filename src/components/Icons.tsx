import React from 'react';
import type { UtilityType, VideoPlatform } from '../types';

export function UtilityIcon({
  type,
  className = 'w-4 h-4',
}: {
  type: UtilityType;
  className?: string;
}) {
  switch (type) {
    case 'smoke':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path
            d="M7.5 18.5h9.2a4.3 4.3 0 0 0 .8-8.52A5.5 5.5 0 0 0 6.8 8.4 3.9 3.9 0 0 0 7.5 18.5Z"
            fill="currentColor"
            fillOpacity="0.92"
          />
          <circle cx="9.5" cy="13.5" r="1.4" fill="#0f172a" fillOpacity="0.35" />
          <circle cx="14" cy="12" r="1.8" fill="#0f172a" fillOpacity="0.28" />
        </svg>
      );
    case 'flash':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path
            d="M12 2.5 14.3 8.2 20.5 7.4 16.1 12 20.5 16.6 14.3 15.8 12 21.5 9.7 15.8 3.5 16.6 7.9 12 3.5 7.4 9.7 8.2 12 2.5Z"
            fill="currentColor"
          />
          <circle cx="12" cy="12" r="2.6" fill="#fffbeb" />
        </svg>
      );
    case 'molotov':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path
            d="M12.7 2.5c.3 3.1-2.5 4.9-2.5 7.6 0 1.3.9 2.3 2.1 2.3 1.5 0 2.5-1.3 2.5-3 2.7 1.8 4.2 4.4 4.2 7.1A7 7 0 0 1 5 16.5c0-3.7 2.4-6.9 5.5-9.8.9-.9 1.7-2.2 2.2-4.2Z"
            fill="currentColor"
          />
          <path
            d="M12 19.5a3.2 3.2 0 0 0 3.2-3.2c0-1.4-.9-2.6-2-3.4-.3 1.2-1.1 2-2.2 2.2-.9.2-2.2 1.1-2.2 2.3 0 1.2 1.4 2.1 3.2 2.1Z"
            fill="#fef08a"
          />
        </svg>
      );
    case 'he':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <rect x="9.5" y="3" width="5" height="2.6" rx="1" fill="currentColor" />
          <path d="M14.5 4.2h2.8a1.5 1.5 0 0 1 1.5 1.5v2" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          <path
            d="M7.4 8.2C7.4 6.9 8.9 6 12 6s4.6.9 4.6 2.2l1 5.2c.4 2.4-.7 5.2-3 6.5a5.3 5.3 0 0 1-5.2 0c-2.3-1.3-3.4-4.1-3-6.5l1-5.2Z"
            fill="currentColor"
          />
          <path d="M7.3 11.5h9.4M7.3 15h9.4M12 6.5v13.5" stroke="#052e16" strokeWidth="1.4" strokeOpacity="0.5" />
        </svg>
      );
  }
}

export function PlatformBadgeIcon({
  platform,
  className = 'w-5 h-5',
}: {
  platform?: VideoPlatform;
  className?: string;
}) {
  if (platform === 'douyin') {
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
        <path
          d="M16.5 3.5c.6 2.2 2.1 3.8 4.2 4.3v3c-1.7-.1-3.1-.7-4.2-1.6v6.2a5.7 5.7 0 1 1-4.8-5.6v3.1a2.7 2.7 0 1 0 1.9 2.5V3.5h2.9Z"
          fill="#25F4EE"
          transform="translate(-0.7, -0.5)"
        />
        <path
          d="M16.5 3.5c.6 2.2 2.1 3.8 4.2 4.3v3c-1.7-.1-3.1-.7-4.2-1.6v6.2a5.7 5.7 0 1 1-4.8-5.6v3.1a2.7 2.7 0 1 0 1.9 2.5V3.5h2.9Z"
          fill="#FE2C55"
          transform="translate(0.7, 0.5)"
        />
        <path
          d="M16.5 3.5c.6 2.2 2.1 3.8 4.2 4.3v3c-1.7-.1-3.1-.7-4.2-1.6v6.2a5.7 5.7 0 1 1-4.8-5.6v3.1a2.7 2.7 0 1 0 1.9 2.5V3.5h2.9Z"
          fill="#ffffff"
        />
      </svg>
    );
  }
  if (platform === 'bilibili') {
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
        <path
          d="M7.5 4.2 10 6.7M16.5 4.2 14 6.7"
          stroke="#fb7299"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <rect
          x="3.2"
          y="6.8"
          width="17.6"
          height="12.8"
          rx="3.4"
          stroke="#fb7299"
          strokeWidth="2"
          fill="rgba(251,114,153,0.16)"
        />
        <path d="M8.5 11.4v2.6M15.5 11.4v2.6" stroke="#fb7299" strokeWidth="2.2" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.8" />
      <polygon points="10,8.5 16.5,12 10,15.5" fill="currentColor" />
    </svg>
  );
}
