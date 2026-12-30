"use client";

import { useId } from "react";

interface EditorialArtProps {
  index: number;
  className?: string;
}

const TONE_VARS = [
  "var(--accent)",
  "var(--outline)",
  "var(--badge)",
  "var(--primary)",
  "var(--outline-text)",
  "var(--surface-raised)",
] as const;

export function EditorialArt({ index, className = "block aspect-[2/1] w-full" }: EditorialArtProps) {
  const uniqueId = useId().replace(/:/g, "");
  const sceneIdx = ((index % 6) + 6) % 6;
  const tone = TONE_VARS[sceneIdx];
  const gradientId = `art-grad-${uniqueId}`;
  const flipFoliage = sceneIdx % 2 === 1;

  return (
    <svg
      aria-hidden="true"
      className={className}
      viewBox="0 0 400 200"
      preserveAspectRatio="xMidYMid slice"
    >
      <defs>
        <linearGradient id={gradientId} x2="0.28" y2="1">
          <stop stopColor={tone} />
          <stop offset="1" stopColor="var(--outline-text)" />
        </linearGradient>
      </defs>
      <path fill={`url(#${gradientId})`} d="M0 0H400V200H0Z" />

      {sceneIdx === 0 ? (
        <>
          <circle cx="236" cy="92" r="53" fill="var(--ivory)" />
          <path d="M0 92Q90 55 200 143T400 130V200H0Z" fill="var(--badge)" />
          <path d="M400 87Q330 76 211 151T0 147V200H400Z" fill="var(--wine)" />
          <path d="M0 126Q83 99 247 200H0Z" fill="var(--page)" />
        </>
      ) : null}

      {sceneIdx === 1 ? (
        <>
          <path d="M0 0H400V200H305V122a105 105 0 0 0-210 0V200H0Z" fill="var(--wine)" />
          <path
            d="M0 0H400V200H343V135a143 143 0 0 0-286 0V200H0Z"
            fill="var(--page)"
            opacity="0.5"
          />
          <circle cx="203" cy="101" r="38" fill="var(--ivory)" />
          <path d="M95 146Q171 136 305 186V200H95Z" fill="var(--badge)" />
          <path d="M305 137Q229 137 95 200H305Z" fill="var(--rose-tonal-bg)" />
        </>
      ) : null}

      {sceneIdx === 2 ? (
        <>
          <path
            d="M66 55Q136 27 200 76Q264 27 334 55V164Q268 136 200 178Q132 136 66 164Z"
            fill="var(--wine)"
          />
          <path d="M82 38Q146 23 200 72V167Q138 121 82 143Z" fill="var(--ivory)" />
          <path d="M318 38Q254 23 200 72V167Q262 121 318 143Z" fill="var(--outline-text)" />
          <path d="M263 39V114L277 99 291 109V35Z" fill="var(--badge)" />
        </>
      ) : null}

      {sceneIdx === 3 ? (
        <>
          <circle cx="151" cy="90" r="72" fill="var(--wine)" />
          <circle cx="249" cy="110" r="72" fill="var(--outline-text)" opacity="0.86" />
          <path
            d="M179 62H144Q119 62 119 104H152V77H136Q140 70 154 70Z"
            fill="var(--outline-text)"
          />
          <path
            d="M242 142Q277 142 277 100H244V127H260Q256 134 242 134Z"
            fill="var(--wine)"
          />
        </>
      ) : null}

      {sceneIdx === 4 ? (
        <>
          <circle cx="200" cy="126" r="85" fill="var(--ivory)" />
          <path d="M0 130H400V200H0Z" fill="var(--wine)" />
          <path
            d="M127 141H277M157 153H238M181 165H270M179 179H219"
            stroke="var(--outline)"
            strokeWidth="3"
          />
        </>
      ) : null}

      {sceneIdx === 5 ? (
        <>
          <path
            d="M0 200V164H90V132H145V100H200V68H255V36H400V200Z"
            fill="var(--wine)"
          />
          <circle cx="220" cy="40" r="26" fill="var(--ivory)" />
        </>
      ) : null}

      <g
        fill="var(--page)"
        transform={flipFoliage ? "translate(400 0) scale(-1 1)" : undefined}
      >
        <path d="M0 200V71Q42 101 42 165Q51 84 110 66Q99 120 52 164Q80 124 130 143Q90 179 52 174L66 200Z" />
        <path
          d="M35 162Q0 69 43 17Q69 90 35 162M68 200Q113 165 157 185L155 200Z"
          opacity="0.72"
        />
      </g>
    </svg>
  );
}
