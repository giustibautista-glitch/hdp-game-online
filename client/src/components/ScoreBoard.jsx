/**
 * ScoreBoard.jsx - Player scores display
 */

import React from 'react';

export default function ScoreBoard({ players = [], pointsToWin = 6, currentPlayerId }) {
  const sorted = [...players].sort((a, b) => b.score - a.score);

  return (
    <div className="glass-panel p-4">
      <h3 className="font-display text-yellow-400 text-lg tracking-wider mb-3">
        PUNTUACIÓN
      </h3>
      <div className="space-y-2">
        {sorted.map((player, idx) => (
          <div
            key={player.id}
            className={`flex items-center gap-3 rounded-lg p-2 transition-colors
              ${player.id === currentPlayerId ? 'bg-yellow-400/10 border border-yellow-400/30' : 'bg-gray-800/50'}
            `}
          >
            {/* Rank */}
            <span className="font-mono text-gray-500 text-sm w-5 text-center">
              {idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `${idx + 1}`}
            </span>

            {/* Name + badges */}
            <div className="flex items-center gap-1.5 flex-1 min-w-0">
              <span className={`font-body text-sm truncate ${player.id === currentPlayerId ? 'text-yellow-300 font-medium' : 'text-gray-200'}`}>
                {player.name}
              </span>
              {player.isHost && <span className="tag-host shrink-0">HOST</span>}
              {player.isJudge && <span className="tag-judge shrink-0">JUEZ</span>}
            </div>

            {/* Score bar */}
            <div className="flex items-center gap-2 shrink-0">
              <div className="flex gap-0.5">
                {Array.from({ length: pointsToWin }).map((_, i) => (
                  <div
                    key={i}
                    className={`w-2 h-3 rounded-sm transition-colors
                      ${i < player.score ? 'bg-yellow-400' : 'bg-gray-700'}
                    `}
                  />
                ))}
              </div>
              <span className="font-mono text-white font-bold text-sm w-6 text-right">
                {player.score}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
