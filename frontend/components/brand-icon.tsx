"use client";

import { useId } from "react";

interface ArthaBrandIconProps {
  className?: string;
}

export function ArthaBrandIcon({ className = "w-5 h-5" }: ArthaBrandIconProps) {
  const uid = useId().replace(/:/g, "");
  const gradId = `artha-prism-${uid}`;

  return (
    <svg
      className={`${className} text-zinc-900 dark:text-white`}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      {/* Precision Ascending Hex-Chevron A */}
      <path d="M24 6L6 38H16L24 23.5L32 38H42L24 6Z" fill="currentColor" />
      {/* Negative-space inner diamond cutout */}
      <path
        d="M24 16.5L19 26H29L24 16.5Z"
        className="fill-white dark:fill-[#09090b]"
        opacity="0.95"
      />
      {/* Growth prism core */}
      <path d="M24 27L21 33H27L24 27Z" fill={`url(#${gradId})`} />
      <defs>
        <linearGradient
          id={gradId}
          x1="21"
          y1="27"
          x2="27"
          y2="33"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#2563EB" />
          <stop offset="1" stopColor="#10B981" />
        </linearGradient>
      </defs>
    </svg>
  );
}
