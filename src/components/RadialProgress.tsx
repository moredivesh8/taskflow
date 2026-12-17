import React from 'react';

interface RadialProgressProps {
  percent: number;
  size?: number;
  strokeWidth?: number;
  accent?: 'sage' | 'champagne';
}

export const RadialProgress: React.FC<RadialProgressProps> = ({
  percent,
  size = 44,
  strokeWidth = 3.5,
  accent,
}) => {
  const clamped = Math.max(0, Math.min(100, Math.round(percent)));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  const strokeColor =
    accent === 'sage' || (!accent && clamped >= 70) ? '#A9B58A' : '#C5B889';

  return (
    <div
      className="relative inline-flex items-center justify-center shrink-0"
      style={{ width: size, height: size }}
      aria-label={`${clamped}% complete`}
    >
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="transparent"
          stroke="rgba(234, 232, 221, 0.1)"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="transparent"
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          className="transition-all duration-300 ease-out"
        />
      </svg>
      <span className="absolute text-[10px] font-mono font-medium text-[#EAE8DD]">
        {clamped}%
      </span>
    </div>
  );
};
