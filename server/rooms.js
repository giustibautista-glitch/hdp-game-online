/**
 * rooms.js - Room state management for HDP Online Game
 * Manages all active game rooms and their state
 */

const rooms = new Map();

/**
 * Generate a random 5-character room code
 */
function generateRoomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 5; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return rooms.has(code) ? generateRoomCode() : code;
}

/**
 * Create a new room
 */
function createRoom(hostId, hostName) {
  const code = generateRoomCode();
  const room = {
    code,
    hostId,
    players: [
      {
        id: hostId,
        name: hostName,
        score: 0,
        isHost: true,
        isJudge: false,
        hand: [],
        hasSubmitted: false,
        hasUsedRandom: false,
      },
    ],
    status: 'waiting', // waiting | playing | finished
    round: 0,
    maxRounds: 30,
    pointsToWin: 6,
    currentBlackCard: null,
    submissions: [],
    judgeIndex: 0,
    history: [],
    usedBlackCardIds: new Set(),
    usedWhiteCardIds: new Set(),
  };
  rooms.set(code, room);
  return room;
}

/**
 * Get a room by code
 */
function getRoom(code) {
  return rooms.get(code) || null;
}

/**
 * Add a player to a room
 */
function joinRoom(code, playerId, playerName) {
  const room = rooms.get(code);
  if (!room) return { error: 'Sala no encontrada' };
  if (room.status !== 'waiting') return { error: 'La partida ya comenzó' };
  if (room.players.length >= 10) return { error: 'Sala llena (máximo 10 jugadores)' };
  if (room.players.find((p) => p.name === playerName)) {
    return { error: 'Ya hay un jugador con ese nombre en la sala' };
  }

  const player = {
    id: playerId,
    name: playerName,
    score: 0,
    isHost: false,
    isJudge: false,
    hand: [],
    hasSubmitted: false,
    hasUsedRandom: false,
  };
  room.players.push(player);
  return { room, player };
}

/**
 * Remove a player from a room
 */
function removePlayer(code, playerId) {
  const room = rooms.get(code);
  if (!room) return null;

  const playerIndex = room.players.findIndex((p) => p.id === playerId);
  if (playerIndex === -1) return room;

  const wasHost = room.players[playerIndex].isHost;
  const wasJudge = room.players[playerIndex].isJudge;

  room.players.splice(playerIndex, 1);

  // If no players left, delete the room
  if (room.players.length === 0) {
    rooms.delete(code);
    return null;
  }

  // Transfer host if host left
  if (wasHost && room.players.length > 0) {
    room.players[0].isHost = true;
    room.hostId = room.players[0].id;
  }

  // Rotate judge if judge left
  if (wasJudge && room.status === 'playing' && room.players.length > 0) {
    room.judgeIndex = room.judgeIndex % room.players.length;
    room.players[room.judgeIndex].isJudge = true;
  }

  return room;
}

/**
 * Delete a room
 */
function deleteRoom(code) {
  rooms.delete(code);
}

/**
 * Get sanitized room data safe to send to clients
 */
function getRoomPublicData(room) {
  return {
    code: room.code,
    hostId: room.hostId,
    status: room.status,
    round: room.round,
    maxRounds: room.maxRounds,
    pointsToWin: room.pointsToWin,
    currentBlackCard: room.currentBlackCard,
    judgeIndex: room.judgeIndex,
    players: room.players.map((p) => ({
      id: p.id,
      name: p.name,
      score: p.score,
      isHost: p.isHost,
      isJudge: p.isJudge,
      hasSubmitted: p.hasSubmitted,
      hasUsedRandom: p.hasUsedRandom,
      cardCount: p.hand.length,
    })),
    submissionCount: room.submissions.length,
  };
}

module.exports = {
  createRoom,
  getRoom,
  joinRoom,
  removePlayer,
  deleteRoom,
  getRoomPublicData,
};
