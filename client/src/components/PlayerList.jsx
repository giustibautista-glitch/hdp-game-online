/**
 * PlayerList.jsx - List of players in the lobby
 */

import React from 'react';

export default function PlayerList({ players = [], currentPlayerId }) {
  return (
    <div className="space-y-2">
      {players.map((player) => (
        <div
          key={player.id}
          className={`flex items-center gap-3 rounded-xl p-3 border transition-colors
            ${player.id === currentPlayerId
              ? 'bg-yellow-400/10 border-yellow-400/30'
              : 'bg-gray-800/60 border-gray-700/40'
            }
          `}
        >
          {/* Avatar */}
          <div className={`w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold shrink-0
            ${player.id === currentPlayerId ? 'bg-yellow-400 text-black' : 'bg-gray-700 text-gray-300'}`}>
            {player.name[0]?.toUpperCase()}
          </div>

          {/* Name */}
          <span className={`font-body font-medium flex-1 truncate
            ${player.id === currentPlayerId ? 'text-yellow-300' : 'text-gray-200'}`}>
            {player.name}
            {player.id === currentPlayerId && ' (tú)'}
          </span>

          {/* Badges */}
          <div className="flex gap-1.5 shrink-0">
            {player.isHost && <span className="tag-host">HOST</span>}
          </div>

          {/* Online indicator */}
          <div className="w-2 h-2 rounded-full bg-green-400 shrink-0 animate-pulse-slow" />
        </div>
      ))}
    </div>
  );
}
