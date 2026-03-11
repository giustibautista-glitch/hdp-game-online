/**
 * Game.jsx - Main game screen
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useSocket } from '../hooks/useSocket';
import BlackCard from '../components/BlackCard';
import WhiteCard from '../components/WhiteCard';
import ScoreBoard from '../components/ScoreBoard';
import ReactionBar from '../components/ReactionBar';
import Timer from '../components/Timer';
import Toast from '../components/Toast';

// Lazy load confetti
let confetti = null;
import('canvas-confetti').then((m) => { confetti = m.default; });

function fireConfetti() {
  if (!confetti) return;
  confetti({ particleCount: 150, spread: 80, origin: { y: 0.6 }, colors: ['#f5c518', '#ffffff', '#e63946'] });
  setTimeout(() => {
    confetti({ particleCount: 80, spread: 100, origin: { y: 0.5, x: 0.2 }, colors: ['#f5c518', '#ffffff'] });
    confetti({ particleCount: 80, spread: 100, origin: { y: 0.5, x: 0.8 }, colors: ['#f5c518', '#ffffff'] });
  }, 400);
}

const PHASES = {
  WAITING: 'waiting',
  SUBMITTING: 'submitting',
  JUDGING: 'judging',
  ROUND_END: 'round_end',
  GAME_END: 'game_end',
};

export default function Game({ room: initialRoom, playerId, playerName, onLeave }) {
  const { socket } = useSocket();

  // Game state
  const [room, setRoom] = useState(initialRoom);
  const [phase, setPhase] = useState(PHASES.WAITING);
  const [blackCard, setBlackCard] = useState(null);
  const [hand, setHand] = useState([]);
  const [selectedCards, setSelectedCards] = useState([]);
  const [submissions, setSubmissions] = useState([]);
  const [roundInfo, setRoundInfo] = useState({ round: 0, maxRounds: 30, judgeId: null, judgeName: '' });
  const [roundResult, setRoundResult] = useState(null);
  const [gameResult, setGameResult] = useState(null);
  const [toast, setToast] = useState(null);
  const [showHistory, setShowHistory] = useState(false);
  const [history, setHistory] = useState([]);
  const [timerKey, setTimerKey] = useState(0);
  const [hasSubmitted, setHasSubmitted] = useState(false);
  const [reactions, setReactions] = useState({});

  const isJudge = room?.players?.find((p) => p.id === playerId)?.isJudge;
  const pickCount = blackCard?.pick || 1;

  const showToast = useCallback((message, type = 'info') => {
    setToast({ message, type });
  }, []);

  // ─── SOCKET EVENTS ──────────────────────────────────────────────────────────
  useEffect(() => {
    socket.on('roomUpdate', (updatedRoom) => {
      setRoom(updatedRoom);
    });

    socket.on('roundStart', (data) => {
      setBlackCard(data.blackCard);
      setRoundInfo({
        round: data.round,
        maxRounds: data.maxRounds,
        judgeId: data.judgeId,
        judgeName: data.judgeName,
        pointsToWin: data.pointsToWin,
      });
      setSubmissions([]);
      setSelectedCards([]);
      setHasSubmitted(false);
      setRoundResult(null);
      setReactions({});
      setTimerKey((k) => k + 1);
      setPhase(PHASES.SUBMITTING);
    });

    socket.on('cardsReceived', ({ hand }) => {
      setHand(hand);
    });

    socket.on('submissionsRevealed', ({ submissions }) => {
      setSubmissions(submissions);
      const initReactions = {};
      submissions.forEach((_, i) => {
        initReactions[i] = submissions[i].reactions || {};
      });
      setReactions(initReactions);
      setTimerKey((k) => k + 1);
      setPhase(PHASES.JUDGING);
    });

    socket.on('reactionUpdate', ({ submissionPlayerId, reactions: newReactions }) => {
      setReactions((prev) => ({ ...prev, [submissionPlayerId]: newReactions }));
    });

    socket.on('roundWinner', (data) => {
      setRoundResult(data);
      setHistory(data.history || []);
      setPhase(PHASES.ROUND_END);
      if (data.winner?.id === playerId) {
        fireConfetti();
        showToast('🏆 ¡GANASTE ESTA RONDA!', 'success');
      } else if (data.winner) {
        showToast(`🏆 ${data.winner.name} ganó la ronda`, 'info');
      }
    });

    socket.on('scoreUpdate', ({ scores }) => {
      setRoom((prev) => ({ ...prev, players: prev?.players?.map((p) => {
        const updated = scores.find((s) => s.id === p.id);
        return updated ? { ...p, score: updated.score } : p;
      }) }));
    });

    socket.on('gameEnd', (data) => {
      setGameResult(data);
      setPhase(PHASES.GAME_END);
      if (data.winner?.id === playerId || data.winners?.find((w) => w.id === playerId)) {
        fireConfetti();
        setTimeout(fireConfetti, 800);
        setTimeout(fireConfetti, 1600);
      }
    });

    socket.on('playerLeft', ({ playerName: name }) => {
      showToast(`${name} abandonó la partida`, 'warning');
    });

    return () => {
      socket.off('roomUpdate');
      socket.off('roundStart');
      socket.off('cardsReceived');
      socket.off('submissionsRevealed');
      socket.off('reactionUpdate');
      socket.off('roundWinner');
      socket.off('scoreUpdate');
      socket.off('gameEnd');
      socket.off('playerLeft');
    };
  }, [socket, playerId, showToast]);

  // ─── ACTIONS ────────────────────────────────────────────────────────────────

  const toggleCardSelection = (card) => {
    if (hasSubmitted) return;
    setSelectedCards((prev) => {
      const exists = prev.find((c) => c.id === card.id);
      if (exists) return prev.filter((c) => c.id !== card.id);
      if (prev.length >= pickCount) return [...prev.slice(1), card];
      return [...prev, card];
    });
  };

  const submitCards = () => {
    if (selectedCards.length !== pickCount) {
      return showToast(`Debes elegir ${pickCount} carta(s)`, 'error');
    }
    socket.emit('submitCard', { cardIds: selectedCards.map((c) => c.id) }, (res) => {
      if (res?.error) return showToast(res.error, 'error');
      setHasSubmitted(true);
      showToast('✅ Cartas enviadas', 'success');
    });
  };

  const pickWinner = (index) => {
    socket.emit('judgePick', { submissionIndex: index }, (res) => {
      if (res?.error) return showToast(res.error, 'error');
    });
  };

  const useRandomCard = () => {
    socket.emit('useRandomCard', {}, (res) => {
      if (res?.error) return showToast(res.error, 'error');
      else showToast('🎲 ¡Carta random aplicada!', 'info');
    });
  };

  const handleReact = (submissionIndex, emoji) => {
    const sub = submissions[submissionIndex];
    if (!sub) return;
    socket.emit('reactCard', { submissionPlayerId: sub.submissionIndex, emoji });
  };

  const handleLeave = () => {
    socket.emit('leaveRoom');
    onLeave();
  };

  // ─── RENDER: GAME END ────────────────────────────────────────────────────────
  if (phase === PHASES.GAME_END && gameResult) {
    const iWon =
      gameResult.winner?.id === playerId ||
      gameResult.winners?.find((w) => w.id === playerId);

    return (
      <div className="min-h-screen bg-brand-black flex flex-col items-center justify-center p-4">
        <div className="max-w-md w-full space-y-6 text-center animate-bounce-in">
          <div className="text-7xl">{iWon ? '🏆' : '🎮'}</div>
          <h1 className="font-display text-5xl text-yellow-400 tracking-widest">
            {gameResult.reason === 'tie' ? 'EMPATE' : 'FIN'}
          </h1>

          {gameResult.winner && (
            <div className="glass-panel p-6">
              <p className="text-gray-400 text-sm font-mono mb-1">GANADOR</p>
              <p className="font-display text-3xl text-white">
                {gameResult.winner.name}
                {gameResult.winner.id === playerId && ' (tú)'}
              </p>
            </div>
          )}

          {gameResult.winners && (
            <div className="glass-panel p-6">
              <p className="text-gray-400 text-sm font-mono mb-2">EMPATE ENTRE</p>
              {gameResult.winners.map((w) => (
                <p key={w.id} className="font-display text-2xl text-white">
                  {w.name}{w.id === playerId && ' (tú)'}
                </p>
              ))}
            </div>
          )}

          {/* Final scores */}
          <div className="glass-panel p-5 text-left">
            <h3 className="font-display text-yellow-400 text-lg tracking-wider mb-3">
              PUNTAJES FINALES
            </h3>
            {[...gameResult.scores]
              .sort((a, b) => b.score - a.score)
              .map((p, i) => (
                <div key={i} className="flex justify-between items-center py-2 border-b border-gray-800 last:border-0">
                  <span className="font-body text-gray-200">{p.name}</span>
                  <span className="font-mono text-yellow-400 font-bold">{p.score} pts</span>
                </div>
              ))}
          </div>

          <button onClick={handleLeave} className="btn-primary w-full text-lg">
            🏠 Volver al inicio
          </button>
        </div>
      </div>
    );
  }

  const myPlayer = room?.players?.find((p) => p.id === playerId);
  const submittedCount = room?.submissionCount || 0;
  const nonJudgeCount = (room?.players?.length || 1) - 1;

  return (
    <div className="min-h-screen bg-brand-black flex flex-col">
      {/* ─── HEADER ──────────────────────────────────────────────────────────── */}
      <header className="sticky top-0 z-30 bg-gray-900/95 backdrop-blur border-b border-gray-800 px-4 py-3">
        <div className="max-w-5xl mx-auto flex items-center gap-3">
          <span className="font-display text-yellow-400 text-xl tracking-widest">HDP</span>

          {/* Round info */}
          <div className="flex-1 flex items-center gap-2 justify-center">
            <span className="font-mono text-gray-400 text-sm">
              Ronda <span className="text-white font-bold">{roundInfo.round}</span>
              <span className="text-gray-600">/{roundInfo.maxRounds}</span>
            </span>
            <span className="text-gray-700">·</span>
            <span className="font-mono text-gray-400 text-sm">
              Gana con <span className="text-yellow-400 font-bold">{roundInfo.pointsToWin || 6}</span> pts
            </span>
          </div>

          {/* Judge indicator */}
          {roundInfo.judgeName && (
            <span className="text-xs font-mono bg-yellow-500/20 text-yellow-400 border border-yellow-500/30 px-2 py-1 rounded hidden sm:block">
              ⚖️ {isJudge ? 'ERES EL JUEZ' : `Juez: ${roundInfo.judgeName}`}
            </span>
          )}

          {/* History & Leave */}
          <button
            onClick={() => setShowHistory((h) => !h)}
            className="text-gray-500 hover:text-gray-300 text-xs font-mono transition-colors"
          >
            📜
          </button>
          <button onClick={handleLeave} className="btn-danger text-xs py-1.5 px-3">
            Salir
          </button>
        </div>
      </header>

      {/* ─── MAIN CONTENT ────────────────────────────────────────────────────── */}
      <main className="flex-1 max-w-5xl mx-auto w-full px-4 py-6 space-y-6">
        <div className="grid lg:grid-cols-3 gap-6">
          {/* Left column: game area */}
          <div className="lg:col-span-2 space-y-5">

            {/* Phase: Submitting */}
            {phase === PHASES.SUBMITTING && (
              <>
                {/* Black card */}
                <div>
                  <p className="text-gray-500 text-xs font-mono uppercase tracking-wider mb-2">
                    {isJudge ? 'Eres el juez — esperando respuestas' : 'Completa la frase'}
                  </p>
                  <BlackCard card={blackCard} />
                </div>

                {/* Timer + progress */}
                <div className="glass-panel p-4 flex items-center justify-between gap-4">
                  <div className="flex-1">
                    <p className="text-gray-400 text-xs font-mono mb-1">RESPUESTAS RECIBIDAS</p>
                    <div className="w-full bg-gray-700 rounded-full h-2">
                      <div
                        className="bg-yellow-400 h-2 rounded-full transition-all duration-500"
                        style={{ width: nonJudgeCount > 0 ? `${(submittedCount / nonJudgeCount) * 100}%` : '0%' }}
                      />
                    </div>
                    <p className="text-gray-500 text-xs font-mono mt-1">{submittedCount}/{nonJudgeCount}</p>
                  </div>
                  <Timer key={timerKey} seconds={40} label="seg" />
                </div>

                {/* Judge waiting view */}
                {isJudge ? (
                  <div className="glass-panel p-6 text-center">
                    <div className="text-4xl mb-3">⚖️</div>
                    <p className="font-display text-xl text-yellow-400 tracking-wider">ERES EL JUEZ</p>
                    <p className="text-gray-400 font-body text-sm mt-2">
                      Espera que los demás jugadores envíen sus cartas...
                    </p>
                  </div>
                ) : (
                  /* Player hand */
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <p className="text-gray-400 text-xs font-mono uppercase tracking-wider">
                        Tu mano · Elige {pickCount} carta{pickCount > 1 ? 's' : ''}
                        {selectedCards.length > 0 && ` (${selectedCards.length}/${pickCount})`}
                      </p>
                      {/* Random card button */}
                      {!myPlayer?.hasUsedRandom && !hasSubmitted && (
                        <button
                          onClick={useRandomCard}
                          className="text-xs font-mono bg-purple-900/40 text-purple-400 border border-purple-700/50 px-3 py-1.5 rounded-lg hover:bg-purple-900/60 transition-colors"
                        >
                          🎲 Carta random
                        </button>
                      )}
                    </div>

                    {hasSubmitted ? (
                      <div className="glass-panel p-6 text-center">
                        <div className="text-3xl mb-2">✅</div>
                        <p className="font-body text-green-400 font-medium">
                          Cartas enviadas. Esperando al resto...
                        </p>
                      </div>
                    ) : (
                      <>
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                          {hand.map((card) => (
                            <WhiteCard
                              key={card.id}
                              card={card}
                              selected={selectedCards.some((c) => c.id === card.id)}
                              onClick={() => toggleCardSelection(card)}
                            />
                          ))}
                        </div>
                        {selectedCards.length === pickCount && (
                          <button
                            onClick={submitCards}
                            className="btn-primary w-full mt-4 text-lg"
                          >
                            🚀 Enviar {pickCount > 1 ? 'cartas' : 'carta'}
                          </button>
                        )}
                      </>
                    )}
                  </div>
                )}
              </>
            )}

            {/* Phase: Judging */}
            {phase === PHASES.JUDGING && (
              <>
                <div>
                  <p className="text-gray-500 text-xs font-mono uppercase tracking-wider mb-2">
                    {isJudge ? '¡Elige la más graciosa!' : 'El juez está eligiendo...'}
                  </p>
                  <BlackCard card={blackCard} />
                </div>

                {isJudge && (
                  <div className="glass-panel p-3 flex items-center justify-between">
                    <p className="text-yellow-400 text-sm font-mono">⚖️ Tu turno de juzgar</p>
                    <Timer key={timerKey + 'j'} seconds={30} label="seg" />
                  </div>
                )}

                <div className="space-y-4">
                  <p className="text-gray-400 text-xs font-mono uppercase tracking-wider">
                    RESPUESTAS ANÓNIMAS
                  </p>
                  {submissions.map((sub, idx) => (
                    <div key={idx} className="space-y-2">
                      <div className="flex flex-wrap gap-2">
                        {sub.cards.map((card) => (
                          <div key={card.id} className="flex-1 min-w-[150px]">
                            <WhiteCard
                              card={card}
                              onClick={isJudge ? () => pickWinner(idx) : undefined}
                              disabled={!isJudge}
                            />
                          </div>
                        ))}
                      </div>
                      <ReactionBar
                        reactions={sub.reactions}
                        onReact={(emoji) => handleReact(idx, emoji)}
                        disabled={isJudge}
                      />
                    </div>
                  ))}
                </div>
              </>
            )}

            {/* Phase: Round End */}
            {phase === PHASES.ROUND_END && roundResult && (
              <div className="space-y-5 animate-fade-in">
                <div className="glass-panel p-5 text-center border border-yellow-400/30">
                  <div className="text-4xl mb-2">🏆</div>
                  <p className="font-display text-3xl text-yellow-400 tracking-wider">
                    {roundResult.winner
                      ? roundResult.winner.id === playerId
                        ? '¡GANASTE!'
                        : roundResult.winner.name
                      : 'SIN GANADOR'}
                  </p>
                  {roundResult.winner && roundResult.winner.id !== playerId && (
                    <p className="text-gray-400 text-sm font-body mt-1">ganó esta ronda</p>
                  )}
                </div>

                {/* Black card */}
                <BlackCard card={roundResult.blackCard} />

                {/* Winning cards */}
                {roundResult.winnerCards?.length > 0 && (
                  <div className="flex flex-wrap gap-3">
                    {roundResult.winnerCards.map((card, i) => (
                      <div key={i} className="flex-1 min-w-[150px]">
                        <WhiteCard card={card} isWinner />
                      </div>
                    ))}
                  </div>
                )}

                <div className="glass-panel p-4 text-center">
                  <p className="text-gray-500 text-sm font-mono animate-pulse">
                    Siguiente ronda en unos segundos...
                  </p>
                </div>
              </div>
            )}

            {/* Initial waiting state */}
            {phase === PHASES.WAITING && (
              <div className="glass-panel p-10 text-center">
                <div className="text-5xl mb-4">⏳</div>
                <p className="font-display text-2xl text-yellow-400 tracking-wider">CARGANDO</p>
                <p className="text-gray-500 font-body text-sm mt-2">Preparando la partida...</p>
              </div>
            )}
          </div>

          {/* Right column: scoreboard */}
          <div className="space-y-4">
            <ScoreBoard
              players={room?.players || []}
              pointsToWin={roundInfo.pointsToWin || 6}
              currentPlayerId={playerId}
            />

            {/* History panel */}
            {showHistory && history.length > 0 && (
              <div className="glass-panel p-4">
                <h3 className="font-display text-yellow-400 text-base tracking-wider mb-3">
                  HISTORIAL
                </h3>
                <div className="space-y-4 max-h-96 overflow-y-auto">
                  {[...history].reverse().map((entry, i) => (
                    <div key={i} className="border-b border-gray-800 pb-3 last:border-0">
                      <p className="text-gray-500 text-xs font-mono mb-1">Ronda {entry.round}</p>
                      <p className="text-white text-xs font-body mb-1 line-clamp-2">{entry.blackCard?.text}</p>
                      {entry.winnerCards?.map((c, j) => (
                        <p key={j} className="text-yellow-300 text-xs font-body">"…{c.text}"</p>
                      ))}
                      <p className="text-gray-500 text-xs font-mono mt-1">— {entry.winnerName}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </main>

      {toast && (
        <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />
      )}
    </div>
  );
}
