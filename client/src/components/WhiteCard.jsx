/**
 * WhiteCard.jsx - White answer card component
 */

import React from 'react';

export default function WhiteCard({
  card,
  selected = false,
  onClick,
  disabled = false,
  isWinner = false,
  className = '',
  showReactions = false,
  reactions = {},
  onReact,
  small = false,
}) {
  const EMOJIS = ['😂', '🔥', '💀', '🤮', '👏'];

  return (
    <div className="flex flex-col gap-1">
      <div
        onClick={!disabled ? onClick : undefined}
        className={`
          card-white relative
          ${small ? 'p-3 min-h-[100px] text-sm' : 'p-4 min-h-[130px]'}
          ${selected ? 'selected' : ''}
          ${isWinner ? 'winner-card border-yellow-400 bg-yellow-50' : ''}
          ${disabled ? 'cursor-default opacity-80' : ''}
          ${className}
        `}
      >
        {/* Selected indicator */}
        {selected && (
          <div className="absolute top-2 right-2 w-5 h-5 rounded-full bg-yellow-400 flex items-center justify-center">
            <span className="text-black text-xs font-bold">✓</span>
          </div>
        )}

        {/* Winner badge */}
        {isWinner && (
          <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-yellow-400 text-black text-xs font-bold px-3 py-1 rounded-full whitespace-nowrap shadow-lg">
            🏆 GANADORA
          </div>
        )}

        {/* Card text */}
        <p className="font-body font-medium text-black leading-snug pr-6">
          {card?.text || ''}
        </p>

        {/* Bottom brand */}
        <div className="absolute bottom-2 left-3">
          <span className="text-gray-300 text-xs font-mono">HDP™</span>
        </div>
      </div>

      {/* Reactions bar */}
      {showReactions && (
        <div className="flex items-center gap-1 flex-wrap px-1">
          {EMOJIS.map((emoji) => (
            <button
              key={emoji}
              onClick={() => onReact?.(emoji)}
              className="flex items-center gap-0.5 bg-gray-800 hover:bg-gray-700 border border-gray-700
                         text-xs rounded-full px-2 py-0.5 transition-colors duration-150"
            >
              <span>{emoji}</span>
              {reactions[emoji] > 0 && (
                <span className="text-gray-300 font-mono">{reactions[emoji]}</span>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
