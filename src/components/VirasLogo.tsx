import React from 'react';

export const VirasLogo = ({ className = "w-10 h-10" }: { className?: string }) => {
  return (
    <svg 
      viewBox="0 0 100 100" 
      fill="none" 
      xmlns="http://www.w3.org/2000/svg" 
      className={className}
    >
      <defs>
        <linearGradient id="metallic-red" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#4a0404" />
          <stop offset="30%" stopColor="#8b0000" />
          <stop offset="50%" stopColor="#ef4444" />
          <stop offset="70%" stopColor="#8b0000" />
          <stop offset="100%" stopColor="#4a0404" />
        </linearGradient>
        <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="3" result="blur" />
          <feComposite in="SourceGraphic" in2="blur" operator="over" />
        </filter>
        <radialGradient id="crystal-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#ef4444" stopOpacity="0.8" />
          <stop offset="100%" stopColor="#ef4444" stopOpacity="0" />
        </radialGradient>
      </defs>
      
      {/* Background Circuitry Lines */}
      <g stroke="#991b1b" strokeWidth="0.5" opacity="0.4">
        <path d="M10 20 H30 V5" />
        <path d="M90 80 H70 V95" />
        <path d="M5 50 H20 L25 45" />
        <path d="M95 50 H80 L75 55" />
      </g>
      
      {/* Stylized V - Bold Metallic */}
      <path 
        d="M15 25 L50 90 L85 25" 
        stroke="url(#metallic-red)" 
        strokeWidth="10" 
        strokeLinecap="round" 
        strokeLinejoin="round"
        filter="url(#glow)"
      />
      <path 
        d="M15 25 L50 90 L85 25" 
        stroke="white" 
        strokeWidth="1" 
        strokeLinecap="round" 
        strokeLinejoin="round"
        opacity="0.3"
      />
      
      {/* Stylized S Intertwined - Metallic */}
      <path 
        d="M30 40 C30 25, 70 25, 70 40 C70 55, 30 55, 30 70 C30 85, 70 85, 70 70" 
        stroke="url(#metallic-red)" 
        strokeWidth="6" 
        strokeLinecap="round"
        filter="url(#glow)"
      />
      <path 
        d="M30 40 C30 25, 70 25, 70 40 C70 55, 30 55, 30 70 C30 85, 70 85, 70 70" 
        stroke="white" 
        strokeWidth="0.5" 
        strokeLinecap="round"
        opacity="0.5"
      />
      
      {/* Center Crystal/Diamond */}
      <circle cx="50" cy="55" r="12" fill="url(#crystal-glow)" />
      <path 
        d="M50 42 L62 55 L50 68 L38 55 Z" 
        fill="url(#metallic-red)" 
        stroke="white"
        strokeWidth="0.5"
        filter="url(#glow)"
      />
      <path d="M50 42 V68 M38 55 H62" stroke="white" strokeWidth="0.2" opacity="0.5" />
    </svg>
  );
};
