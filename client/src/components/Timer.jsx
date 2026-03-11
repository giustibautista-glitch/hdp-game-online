/**
 * Timer.jsx - Countdown timer component
 */

import React, { useEffect, useState } from 'react';

export default function Timer({ seconds, onExpire, label = '' }) {
  const [remaining, setRemaining] = useState(seconds);

  useEffect(() => {
    setRemaining(seconds);
    const interval = setInterval(() => {
      setRemaining((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          onExpire?.();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [seconds]);

  const pct = (remaining / seconds) * 100;
  const isUrgent = remaining <= 10;

  const color = isUrgent
    ? 'border-red-500 text-red-400'
    : remaining <= 20
    ? 'border-yellow-500 text-yellow-400'
    : 'border-green-500 text-green-400';

  return (
    <div className="flex flex-col items-center gap-1">
      <div className={`timer-ring ${color} transition-colors duration-500 ${isUrgent ? 'animate-pulse' : ''}`}>
        {remaining}
      </div>
      {label && (
        <span className="text-xs text-gray-500 font-mono">{label}</span>
      )}
      {/* Progress bar */}
      <div className="w-20 h-1 bg-gray-700 rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-1000 ease-linear
            ${isUrgent ? 'bg-red-500' : remaining <= 20 ? 'bg-yellow-500' : 'bg-green-500'}
          `}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
