/**
 * Lobby.jsx - Waiting room before game starts
 */

import React, { useState } from 'react';
import PlayerList from '../components/PlayerList';
import Toast from '../components/Toast';
import { useSocket } from '../hooks/useSocket';

export default function Lobby({ room, playerId, playerName, onGameStart, onLeave }) {
  const { socket } = useSocket();
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState(null);

  const isHost = room?.hostId === playerId;
  const canStart = room?.players?.length >= 2;

  const handleStart = () => {
    setLoading(true);
    socket.emit('startGame', {}, (res) => {
      setLoading(false);
      if (res?.error) {
        setToast({ message: res.error, type: 'error' });
      }
    });
  };

  const handleLeave = () => {
    socket.emit('leaveRoom');
    onLeave();
  };

  const copyCode = () => {
    navigator.clipboard.writeText(room?.code || '');
    setToast({ message: '¡Código copiado!', type: 'success' });
  };

  return (
    <div className="min-h-screen bg-brand-black flex flex-col items-center justify-center p-4">
      {/* Background */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-32 -right-32 w-80 h-80 rounded-full bg-yellow-400/5 blur-3xl" />
        <div className="absolute -bottom-32 -left-32 w-80 h-80 rounded-full bg-yellow-400/5 blur-3xl" />
      </div>

      <div className="relative z-10 w-full max-w-md space-y-5">
        {/* Header */}
        <div className="text-center">
          <h1 className="font-display text-4xl text-white tracking-widest">SALA DE ESPERA</h1>
          <p className="text-gray-500 font-body text-sm mt-1">
            Comparte el código con tus amigos
          </p>
        </div>

        {/* Room code */}
        <div className="glass-panel p-5 text-center">
          <p className="text-gray-500 text-xs font-mono uppercase tracking-wider mb-2">
            Código de sala
          </p>
          <button
            onClick={copyCode}
            className="font-display text-5xl text-yellow-400 tracking-[0.3em] hover:text-yellow-300 transition-colors"
          >
            {room?.code}
          </button>
          <p className="text-gray-600 text-xs font-mono mt-2">toca para copiar</p>
        </div>

        {/* Players */}
        <div className="glass-panel p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display text-yellow-400 text-lg tracking-wider">
              JUGADORES
            </h3>
            <span className="font-mono text-gray-500 text-sm">
              {room?.players?.length || 0}/10
            </span>
          </div>
          <PlayerList players={room?.players || []} currentPlayerId={playerId} />
        </div>

        {/* Rules preview */}
        <div className="glass-panel p-4">
          <div className="grid grid-cols-2 gap-3 text-center">
            <div>
              <p className="font-mono text-yellow-400 text-2xl font-bold">6</p>
              <p className="text-gray-500 text-xs font-body">puntos para ganar</p>
            </div>
            <div>
              <p className="font-mono text-yellow-400 text-2xl font-bold">30</p>
              <p className="text-gray-500 text-xs font-body">rondas máximo</p>
            </div>
          </div>
        </div>

        {/* Actions */}
        {isHost ? (
          <div className="space-y-3">
            <button
              onClick={handleStart}
              disabled={!canStart || loading}
              className="btn-primary w-full text-lg"
            >
              {loading ? '⏳ Iniciando...' : canStart ? '🎮 Iniciar partida' : '⏳ Esperando jugadores...'}
            </button>
            {!canStart && (
              <p className="text-center text-gray-500 text-xs font-mono">
                Se necesitan al menos 2 jugadores
              </p>
            )}
          </div>
        ) : (
          <div className="glass-panel p-4 text-center">
            <div className="flex items-center justify-center gap-2">
              <div className="w-2 h-2 rounded-full bg-yellow-400 animate-pulse" />
              <p className="text-gray-400 font-body text-sm">
                Esperando que el host inicie la partida...
              </p>
            </div>
          </div>
        )}

        {/* Leave button */}
        <button onClick={handleLeave} className="btn-danger w-full">
          🚪 Salir de la sala
        </button>
      </div>

      {toast && (
        <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />
      )}
    </div>
  );
}
