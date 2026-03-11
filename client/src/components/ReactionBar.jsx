/**
 * ReactionBar.jsx - Emoji reaction bar for cards
 */

import React from 'react';

const EMOJIS = ['😂', '🔥', '💀', '🤮', '👏'];

export default function ReactionBar({ reactions = {}, onReact, disabled = false }) {
  return (
    <div className="flex items-center gap-1.5 flex-wrap">
      {EMOJIS.map((emoji) => {
        const count = reactions[emoji] || 0;
        return (
          <button
            key={emoji}
            onClick={() => !disabled && onReact?.(emoji)}
            disabled={disabled}
            className={`flex items-center gap-1 rounded-full px-2.5 py-1 text-sm border
              transition-all duration-150 
              ${count > 0 ? 'bg-gray-700 border-gray-500' : 'bg-gray-800/60 border-gray-700/50'}
              ${!disabled ? 'hover:bg-gray-700 hover:border-gray-500 active:scale-95' : 'opacity-60 cursor-default'}
            `}
          >
            <span>{emoji}</span>
            {count > 0 && (
              <span className="font-mono text-xs text-gray-300">{count}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}
