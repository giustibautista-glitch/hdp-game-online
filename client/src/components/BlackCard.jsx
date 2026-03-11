/**
 * BlackCard.jsx - The black prompt card
 */

import React from 'react';

export default function BlackCard({ card, className = '', small = false }) {
  if (!card) return null;

  return (
    <div
      className={`
        card-black relative 
        ${small ? 'p-4 min-h-[140px] text-sm' : 'p-6 min-h-[180px] text-base md:text-lg'}
        ${className}
      `}
    >
      {/* Card logo watermark */}
      <div className="absolute top-3 right-3 opacity-20">
        <span className="font-display text-3xl text-white">🃏</span>
      </div>

      {/* Pick indicator */}
      {card.pick > 1 && (
        <div className="absolute bottom-3 right-3">
          <span className="bg-white text-black text-xs font-mono font-bold px-2 py-1 rounded">
            ELEGIR {card.pick}
          </span>
        </div>
      )}

      {/* Card text */}
      <p className="font-body font-bold leading-relaxed text-white pr-8">
        {card.text}
      </p>

      {/* Bottom brand */}
      <div className="absolute bottom-3 left-4">
        <span className="text-gray-600 text-xs font-mono">HDP Online™</span>
      </div>
    </div>
  );
}
