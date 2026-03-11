/**
 * Home.jsx - Landing page: create or join a room
 */

import React, { useState } from 'react';
import { useSocket } from '../hooks/useSocket';
import Toast from '../components/Toast';

export default function Home({ onJoined }) {
  const { socket, connected } = useSocket();
  const [mode, setMode] = useState(null); // 'create' | 'join'
  const [playerName, setPlayerName] = useState('');
  const [roomCode, setRoomCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState(null);

  const showToast = (message, type = 'error') => {
    setToast({ message, type });
  };

  const handleCreate = () => {
    if (!playerName.trim()) return showToast('Ingresa tu nombre');
    setLoading(true);

    socket.emit('createRoom', { playerName: playerName.trim() }, (res) => {
      setLoading(false);
      if (res.error) return showToast(res.error);
      onJoined({
        room: res.room,
        playerId: socket.id,
        playerName: playerName.trim(),
      });
    });
  };

  const handleJoin = () => {
    if (!playerName.trim()) return showToast('Ingresa tu nombre');
    if (!roomCode.trim() || roomCode.trim().length !== 5) {
      return showToast('El código debe tener 5 caracteres');
    }
    setLoading(true);

    socket.emit(
      'joinRoom',
      { roomCode: roomCode.trim().toUpperCase(), playerName: playerName.trim() },
      (res) => {
        setLoading(false);
        if (res.error) return showToast(res.error);
        onJoined({
          room: res.room,
          playerId: socket.id,
          playerName: playerName.trim(),
        });
      }
    );
  };

  return (
    <div className="min-h-screen bg-brand-black flex flex-col items-center justify-center p-4 relative overflow-hidden">
      {/* Background decoration */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-32 -left-32 w-96 h-96 rounded-full bg-yellow-400/5 blur-3xl" />
        <div className="absolute -bottom-32 -right-32 w-96 h-96 rounded-full bg-yellow-400/5 blur-3xl" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full bg-yellow-400/3 blur-3xl" />
      </div>

      <div className="relative z-10 w-full max-w-md">
        {/* Logo */}
        <div className="text-center mb-10">
          <div className="text-8xl mb-3">🃏</div>
          <h1 className="font-display text-6xl text-white tracking-widest">HDP</h1>
          <h2 className="font-display text-2xl text-yellow-400 tracking-[0.3em]">ONLINE</h2>
          <p className="text-gray-400 font-body text-sm mt-2">
            El juego de cartas más irreverente
          </p>

          {/* Connection status */}
          <div className="flex items-center justify-center gap-2 mt-3">
            <div className={`w-2 h-2 rounded-full ${connected ? 'bg-green-400 animate-pulse' : 'bg-red-400'}`} />
            <span className="text-xs font-mono text-gray-500">
              {connected ? 'Conectado' : 'Conectando...'}
            </span>
          </div>
        </div>

        {/* Main card */}
        <div className="glass-panel p-6 space-y-4">
          {!mode ? (
            <>
              <p className="text-center text-gray-400 text-sm font-body mb-2">
                ¿Qué quieres hacer?
              </p>
              <button
                onClick={() => setMode('create')}
                className="btn-primary w-full text-lg"
                disabled={!connected}
              >
                ✨ Crear sala
              </button>
              <button
                onClick={() => setMode('join')}
                className="btn-secondary w-full text-lg"
                disabled={!connected}
              >
                🔗 Unirse a sala
              </button>
            </>
          ) : (
            <>
              <button
                onClick={() => { setMode(null); setPlayerName(''); setRoomCode(''); }}
                className="text-gray-500 hover:text-gray-300 text-sm font-mono flex items-center gap-1 transition-colors"
              >
                ← Volver
              </button>

              <h3 className="font-display text-xl text-yellow-400 tracking-wider">
                {mode === 'create' ? 'CREAR SALA' : 'UNIRSE A SALA'}
              </h3>

              {/* Player name */}
              <div>
                <label className="block text-gray-400 text-xs font-mono mb-1.5 uppercase tracking-wider">
                  Tu nombre
                </label>
                <input
                  type="text"
                  className="input-field"
                  placeholder="¿Cómo te llamas?"
                  value={playerName}
                  onChange={(e) => setPlayerName(e.target.value)}
                  maxLength={20}
                  onKeyDown={(e) => e.key === 'Enter' && (mode === 'create' ? handleCreate() : handleJoin())}
                  autoFocus
                />
              </div>

              {/* Room code (join only) */}
              {mode === 'join' && (
                <div>
                  <label className="block text-gray-400 text-xs font-mono mb-1.5 uppercase tracking-wider">
                    Código de sala
                  </label>
                  <input
                    type="text"
                    className="input-field font-mono text-xl tracking-[0.3em] uppercase text-center"
                    placeholder="ABXRT"
                    value={roomCode}
                    onChange={(e) => setRoomCode(e.target.value.toUpperCase().slice(0, 5))}
                    maxLength={5}
                    onKeyDown={(e) => e.key === 'Enter' && handleJoin()}
                  />
                </div>
              )}

              <button
                onClick={mode === 'create' ? handleCreate : handleJoin}
                className="btn-primary w-full mt-2"
                disabled={loading || !connected}
              >
                {loading ? '⏳ Cargando...' : mode === 'create' ? '🎮 Crear sala' : '🚀 Entrar'}
              </button>
            </>
          )}
        </div>

        {/* Footer */}
        <p className="text-center text-gray-600 text-xs font-mono mt-6">
          Inspirado en Cards Against Humanity · Solo para adultos
        </p>
      </div>

      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}
    </div>
  );
}
