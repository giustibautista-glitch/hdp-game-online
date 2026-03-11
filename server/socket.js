/**
 * socket.js - Socket.io event handlers for HDP Online Game
 */

const {
  createRoom,
  getRoom,
  joinRoom,
  removePlayer,
  getRoomPublicData,
} = require('./rooms');

const {
  startGame,
  startRound,
  submitCards,
  useRandomCard,
  autoSubmitMissing,
  getAnonymousSubmissions,
  judgePickWinner,
  autoPickWinner,
  rotateJudge,
  checkGameEnd,
  refillHands,
  getJudge,
  addReaction,
} = require('./gameLogic');

// Store anonymous submission lists per room (for judge picks)
const roomAnonymousLists = new Map();
// Timers per room
const roomTimers = new Map();

function clearRoomTimer(roomCode) {
  const timer = roomTimers.get(roomCode);
  if (timer) {
    clearTimeout(timer);
    roomTimers.delete(roomCode);
  }
}

function setupSocket(io) {
  io.on('connection', (socket) => {
    console.log(`[Socket] Connected: ${socket.id}`);

    // Track which room this socket is in
    let currentRoomCode = null;

    // ─── CREATE ROOM ────────────────────────────────────────────────────────────
    socket.on('createRoom', ({ playerName }, callback) => {
      try {
        if (!playerName || playerName.trim().length < 1) {
          return callback({ error: 'Nombre requerido' });
        }
        const room = createRoom(socket.id, playerName.trim().slice(0, 20));
        currentRoomCode = room.code;
        socket.join(room.code);
        console.log(`[Room] Created: ${room.code} by ${playerName}`);
        callback({ room: getRoomPublicData(room) });
        io.to(room.code).emit('roomUpdate', getRoomPublicData(room));
      } catch (err) {
        console.error('[createRoom] Error:', err);
        callback({ error: 'Error creando sala' });
      }
    });

    // ─── JOIN ROOM ───────────────────────────────────────────────────────────────
    socket.on('joinRoom', ({ roomCode, playerName }, callback) => {
      try {
        if (!playerName || playerName.trim().length < 1) {
          return callback({ error: 'Nombre requerido' });
        }
        if (!roomCode || roomCode.length !== 5) {
          return callback({ error: 'Código de sala inválido' });
        }

        const result = joinRoom(
          roomCode.toUpperCase(),
          socket.id,
          playerName.trim().slice(0, 20)
        );

        if (result.error) return callback({ error: result.error });

        currentRoomCode = roomCode.toUpperCase();
        socket.join(currentRoomCode);
        console.log(`[Room] ${playerName} joined ${currentRoomCode}`);

        callback({ room: getRoomPublicData(result.room) });
        io.to(currentRoomCode).emit('roomUpdate', getRoomPublicData(result.room));
      } catch (err) {
        console.error('[joinRoom] Error:', err);
        callback({ error: 'Error uniéndose a la sala' });
      }
    });

    // ─── LEAVE ROOM ─────────────────────────────────────────────────────────────
    socket.on('leaveRoom', () => {
      handleLeave(socket, io, currentRoomCode);
      currentRoomCode = null;
    });

    // ─── START GAME ─────────────────────────────────────────────────────────────
    socket.on('startGame', (_, callback) => {
      try {
        const room = getRoom(currentRoomCode);
        if (!room) return callback?.({ error: 'Sala no encontrada' });
        if (room.hostId !== socket.id) return callback?.({ error: 'Solo el host puede iniciar' });
        if (room.players.length < 2) return callback?.({ error: 'Se necesitan al menos 2 jugadores' });
        if (room.status !== 'waiting') return callback?.({ error: 'La partida ya comenzó' });

        startGame(room);
        io.to(currentRoomCode).emit('gameStart', { message: '¡La partida comenzó!' });

        setTimeout(() => beginRound(io, currentRoomCode), 500);
        callback?.({ success: true });
      } catch (err) {
        console.error('[startGame] Error:', err);
        callback?.({ error: 'Error iniciando partida' });
      }
    });

    // ─── SUBMIT CARD ─────────────────────────────────────────────────────────────
    socket.on('submitCard', ({ cardIds }, callback) => {
      try {
        const room = getRoom(currentRoomCode);
        if (!room) return callback?.({ error: 'Sala no encontrada' });
        if (room.status !== 'playing') return callback?.({ error: 'No hay partida activa' });

        const result = submitCards(room, socket.id, cardIds);
        if (result.error) return callback?.({ error: result.error });

        callback?.({ success: true });

        // Notify all players of submission count update
        io.to(currentRoomCode).emit('roomUpdate', getRoomPublicData(room));

        // Check if all non-judges have submitted
        checkAllSubmitted(io, currentRoomCode);
      } catch (err) {
        console.error('[submitCard] Error:', err);
        callback?.({ error: 'Error enviando carta' });
      }
    });

    // ─── USE RANDOM CARD ─────────────────────────────────────────────────────────
    socket.on('useRandomCard', (_, callback) => {
      try {
        const room = getRoom(currentRoomCode);
        if (!room) return callback?.({ error: 'Sala no encontrada' });

        const result = useRandomCard(room, socket.id);
        if (result.error) return callback?.({ error: result.error });

        // Send updated hand to the player
        const player = room.players.find((p) => p.id === socket.id);
        socket.emit('cardsReceived', { hand: player.hand });
        callback?.({ success: true });
      } catch (err) {
        console.error('[useRandomCard] Error:', err);
        callback?.({ error: 'Error usando carta random' });
      }
    });

    // ─── JUDGE PICK ───────────────────────────────────────────────────────────────
    socket.on('judgePick', ({ submissionIndex }, callback) => {
      try {
        const room = getRoom(currentRoomCode);
        if (!room) return callback?.({ error: 'Sala no encontrada' });

        const judge = getJudge(room);
        if (!judge || judge.id !== socket.id) {
          return callback?.({ error: 'Solo el juez puede elegir' });
        }

        const anonList = roomAnonymousLists.get(currentRoomCode);
        if (!anonList) return callback?.({ error: 'No hay cartas para juzgar' });

        const result = judgePickWinner(room, submissionIndex, anonList);
        if (result.error) return callback?.({ error: result.error });

        clearRoomTimer(currentRoomCode);
        callback?.({ success: true });

        handleRoundEnd(io, currentRoomCode, result.winner, result.submission);
      } catch (err) {
        console.error('[judgePick] Error:', err);
        callback?.({ error: 'Error al elegir ganador' });
      }
    });

    // ─── REACT TO CARD ────────────────────────────────────────────────────────────
    socket.on('reactCard', ({ submissionPlayerId, emoji }) => {
      const room = getRoom(currentRoomCode);
      if (!room) return;

      const added = addReaction(room, submissionPlayerId, emoji);
      if (added) {
        const sub = room.submissions.find((s) => s.playerId === submissionPlayerId);
        io.to(currentRoomCode).emit('reactionUpdate', {
          submissionPlayerId,
          reactions: sub.reactions,
        });
      }
    });

    // ─── DISCONNECT ───────────────────────────────────────────────────────────────
    socket.on('disconnect', () => {
      console.log(`[Socket] Disconnected: ${socket.id}`);
      if (currentRoomCode) {
        handleLeave(socket, io, currentRoomCode);
      }
    });
  });
}

// ─── HELPER FUNCTIONS ─────────────────────────────────────────────────────────

function handleLeave(socket, io, roomCode) {
  if (!roomCode) return;
  const room = getRoom(roomCode);
  if (!room) return;

  const playerName = room.players.find((p) => p.id === socket.id)?.name || 'Alguien';
  socket.leave(roomCode);

  const updatedRoom = removePlayer(roomCode, socket.id);

  if (!updatedRoom) {
    // Room deleted
    clearRoomTimer(roomCode);
    return;
  }

  io.to(roomCode).emit('playerLeft', { playerName, room: getRoomPublicData(updatedRoom) });
  io.to(roomCode).emit('roomUpdate', getRoomPublicData(updatedRoom));

  // If game was in progress and only 1 player left, end game
  if (updatedRoom.status === 'playing' && updatedRoom.players.length < 2) {
    updatedRoom.status = 'finished';
    clearRoomTimer(roomCode);
    const lastPlayer = updatedRoom.players[0];
    io.to(roomCode).emit('gameEnd', {
      winner: lastPlayer,
      reason: 'Solo queda un jugador',
      scores: updatedRoom.players.map((p) => ({ name: p.name, score: p.score })),
      history: updatedRoom.history,
    });
  }
}

function beginRound(io, roomCode) {
  const room = getRoom(roomCode);
  if (!room || room.status !== 'playing') return;

  const blackCard = startRound(room);
  const judge = getJudge(room);

  // Send round start to everyone
  io.to(roomCode).emit('roundStart', {
    round: room.round,
    maxRounds: room.maxRounds,
    blackCard,
    judgeId: judge?.id,
    judgeName: judge?.name,
    pointsToWin: room.pointsToWin,
  });

  // Send each player their hand
  room.players.forEach((player) => {
    io.to(player.id).emit('cardsReceived', { hand: player.hand });
  });

  // Start timer for card submission (40 seconds)
  clearRoomTimer(roomCode);
  const timer = setTimeout(() => {
    autoSubmitMissing(room);
    io.to(roomCode).emit('roomUpdate', getRoomPublicData(room));
    revealSubmissions(io, roomCode);
  }, 40000);

  roomTimers.set(roomCode, timer);
}

function checkAllSubmitted(io, roomCode) {
  const room = getRoom(roomCode);
  if (!room) return;

  const nonJudges = room.players.filter((p) => !p.isJudge);
  const allSubmitted = nonJudges.every((p) => p.hasSubmitted);

  if (allSubmitted && nonJudges.length > 0) {
    clearRoomTimer(roomCode);
    revealSubmissions(io, roomCode);
  }
}

function revealSubmissions(io, roomCode) {
  const room = getRoom(roomCode);
  if (!room) return;

  if (room.submissions.length === 0) {
    // No submissions, skip round
    handleRoundEnd(io, roomCode, null, null);
    return;
  }

  const anonList = getAnonymousSubmissions(room);
  roomAnonymousLists.set(roomCode, anonList);

  io.to(roomCode).emit('submissionsRevealed', {
    submissions: anonList,
    blackCard: room.currentBlackCard,
  });

  // Judge timer: 30 seconds
  const timer = setTimeout(() => {
    const room = getRoom(roomCode);
    if (!room) return;

    const anonList = roomAnonymousLists.get(roomCode);
    const autoResult = autoPickWinner(room, anonList);
    if (autoResult) {
      const result = judgePickWinner(room, autoResult.index, anonList);
      if (!result.error) {
        handleRoundEnd(io, roomCode, result.winner, result.submission);
      }
    }
  }, 30000);

  roomTimers.set(roomCode, timer);
}

function handleRoundEnd(io, roomCode, winner, submission) {
  const room = getRoom(roomCode);
  if (!room) return;

  clearRoomTimer(roomCode);

  // Emit round winner
  io.to(roomCode).emit('roundWinner', {
    winner: winner ? { id: winner.id, name: winner.name } : null,
    winnerCards: submission?.cards || [],
    blackCard: room.currentBlackCard,
    scores: room.players.map((p) => ({ id: p.id, name: p.name, score: p.score })),
    history: room.history,
  });

  io.to(roomCode).emit('scoreUpdate', {
    scores: room.players.map((p) => ({ id: p.id, name: p.name, score: p.score })),
  });

  // Check game end
  const gameResult = checkGameEnd(room);
  if (gameResult.ended) {
    room.status = 'finished';
    setTimeout(() => {
      io.to(roomCode).emit('gameEnd', {
        winner: gameResult.winner || null,
        winners: gameResult.winners || null,
        reason: gameResult.reason,
        scores: room.players.map((p) => ({ name: p.name, score: p.score })),
        history: room.history,
      });
    }, 4000);
    return;
  }

  // Continue to next round
  rotateJudge(room);
  refillHands(room);
  roomAnonymousLists.delete(roomCode);

  setTimeout(() => beginRound(io, roomCode), 5000);
}

module.exports = { setupSocket };
