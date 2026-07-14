import React from 'react';

export const OrientaLogo = ({ className = "h-14 w-auto" }: { className?: string }) => (
  <svg 
    viewBox="0 0 1000 700" 
    className={className} 
    fill="none" 
    xmlns="http://www.w3.org/2000/svg"
  >
    {/* Dark Blue O - Heavy Vertical Ellipse */}
    <path 
      d="M270 320c0 149.1-53.7 270-120 270S30 469.1 30 320 83.7 50 150 50s120 120.9 120 270zM65 320c0 121.5 38.1 220 85 220s85-98.5 85-220-38.1-220-85-220-85 98.5-85 220z" 
      fill="#003152"
    />
    
    {/* Three Dynamic Curved Green Arrows */}
    <g fill="#93C63D">
      {/* Middle Arrow Stem & Head */}
      <path d="M120 320c60 0 180-60 360-120l30-10-20 40c-150 40-270 90-370 90z" />
      <path d="M490 180l45-15-25 40z" />

      {/* Top Arrow Stem & Head */}
      <path d="M110 300c40-80 130-180 280-240l20-10-10 30c-140 50-230 140-290 220z" />
      <path d="M400 45l45-15-15 45z" />

      {/* Bottom Arrow Stem & Head */}
      <path d="M150 340c120 100 320 80 450 20l20-10-20 30c-110 60-320 80-450-40z" />
      <path d="M610 340l50 15-35 35z" />
    </g>

    {/* Text: ORIENTA - Bold, clean sans-serif */}
    <text 
      x="285" 
      y="485" 
      fill="#003152" 
      fontFamily="system-ui, -apple-system, sans-serif" 
      fontWeight="950" 
      fontSize="240" 
      letterSpacing="-10"
    >
      RIENTA
    </text>
    
    {/* Text: MATIAS MACHLINE - Below RIENTA, smaller and aligned */}
    <text 
      x="295" 
      y="620" 
      fill="#003152" 
      fontFamily="system-ui, -apple-system, sans-serif" 
      fontWeight="800" 
      fontSize="95" 
      letterSpacing="0"
    >
      MATIAS MACHLINE
    </text>
  </svg>
);


export const FMMFoundationLogo = ({ className = "h-8 w-auto" }: { className?: string }) => (
  <svg 
    viewBox="0 0 1200 220" 
    className={className} 
    fill="none" 
    xmlns="http://www.w3.org/2000/svg"
  >
    {/* Official FMM Ribbon Loop Icon */}
    <g transform="translate(10, 10)">
      {/* Top Loop (Dark Blue) */}
      <path 
        d="M40 100C40 50 80 10 130 10s90 40 90 90" 
        stroke="#073551" 
        strokeWidth="32" 
        strokeLinecap="round" 
      />
      {/* Bottom Loop (Vibrant Green) */}
      <path 
        d="M50 120c0 50 40 90 90 90s90-40 90-90" 
        stroke="#8CC63F" 
        strokeWidth="32" 
        strokeLinecap="round" 
      />
      {/* Connection elements */}
      <circle cx="130" cy="100" r="16" fill="#073551" />
      <circle cx="140" cy="120" r="16" fill="#8CC63F" />
    </g>

    {/* Official Horizontal Text Layout */}
    <text 
      x="280" 
      y="85" 
      fill="#64748b" 
      fontFamily="sans-serif" 
      fontWeight="400" 
      fontSize="60" 
      letterSpacing="0.25em"
    >
      FUNDAÇÃO
    </text>
    <text 
      x="280" 
      y="185" 
      fill="#073551" 
      fontFamily="sans-serif" 
      fontWeight="900" 
      fontSize="110" 
      letterSpacing="-0.04em"
    >
      MATIAS MACHLINE
    </text>
  </svg>
);

