/**
 * gameLogic.js - Core game logic for HDP Online Game
 */

const blackCards = require('./data/blackCards.json');
const whiteCards = require('./data/whiteCards.json');

const HAND_SIZE = 7;

/**
 * Shuffle an array (Fisher-Yates)
 */
function shuffle(array) {
  const arr = [...array];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Draw cards from the deck avoiding already used ones
 */
function drawWhiteCards(room, count) {
  const available = whiteCards.filter(
    (c) => !room.usedWhiteCardIds.has(c.id)
  );

  if (available.length < count) {
    // Recycle used cards if we run out
    room.usedWhiteCardIds.clear();
    return drawWhiteCards(room, count);
  }

  const drawn = shuffle(available).slice(0, count);
  drawn.forEach((c) => room.usedWhiteCardIds.add(c.id));
  return drawn;
}

/**
 * Draw a black card
 */
function drawBlackCard(room) {
  const available = blackCards.filter(
    (c) => !room.usedBlackCardIds.has(c.id)
  );

  if (available.length === 0) {
    room.usedBlackCardIds.clear();
    return drawBlackCard(room);
  }

  const card = shuffle(available)[0];
  room.usedBlackCardIds.add(card.id);
  return card;
}

/**
 * Deal initial hands to all players
 */
function dealInitialHands(room) {
  room.players.forEach((player) => {
    player.hand = drawWhiteCards(room, HAND_SIZE);
  });
}

/**
 * Refill player hands after a round
 */
function refillHands(room) {
  room.players.forEach((player) => {
    const needed = HAND_SIZE - player.hand.length;
    if (needed > 0) {
      const newCards = drawWhiteCards(room, needed);
      player.hand.push(...newCards);
    }
  });
}

/**
 * Start the game - initialize state
 */
function startGame(room) {
  room.status = 'playing';
  room.round = 0;
  room.judgeIndex = 0;
  room.history = [];
  room.usedBlackCardIds = new Set();
  room.usedWhiteCardIds = new Set();

  // Reset player state
  room.players.forEach((p, idx) => {
    p.score = 0;
    p.hand = [];
    p.hasSubmitted = false;
    p.hasUsedRandom = false;
    p.isJudge = idx === 0;
  });

  dealInitialHands(room);
}

/**
 * Start a new round
 */
function startRound(room) {
  room.round += 1;
  room.submissions = [];
  room.currentBlackCard = drawBlackCard(room);

  // Reset submission state
  room.players.forEach((p) => {
    p.hasSubmitted = false;
  });

  // Remontada bonus: give extra card to players 3+ points behind leader
  const maxScore = Math.max(...room.players.map((p) => p.score));
  room.players.forEach((player) => {
    if (maxScore - player.score >= 3 && !player.isJudge) {
      const [bonusCard] = drawWhiteCards(room, 1);
      player.hand.push(bonusCard);
    }
  });

  return room.currentBlackCard;
}

/**
 * Get the current judge player
 */
function getJudge(room) {
  return room.players[room.judgeIndex] || null;
}

/**
 * Submit a card (or cards for pick:2)
 */
function submitCards(room, playerId, cardIds) {
  const player = room.players.find((p) => p.id === playerId);
  if (!player) return { error: 'Jugador no encontrado' };
  if (player.isJudge) return { error: 'El juez no puede enviar cartas' };
  if (player.hasSubmitted) return { error: 'Ya enviaste tus cartas' };

  const pickCount = room.currentBlackCard.pick || 1;

  if (!Array.isArray(cardIds)) cardIds = [cardIds];
  if (cardIds.length !== pickCount) {
    return { error: `Debes elegir exactamente ${pickCount} carta(s)` };
  }

  // Validate cards are in player's hand
  const submittedCards = [];
  for (const cardId of cardIds) {
    const cardIndex = player.hand.findIndex((c) => c.id === cardId);
    if (cardIndex === -1) return { error: 'Carta no válida' };
    submittedCards.push(player.hand[cardIndex]);
    player.hand.splice(cardIndex, 1);
  }

  player.hasSubmitted = true;
  room.submissions.push({
    playerId,
    playerName: player.name,
    cards: submittedCards,
    reactions: { '😂': 0, '🔥': 0, '💀': 0, '🤮': 0, '👏': 0 },
  });

  return { success: true, submittedCards };
}

/**
 * Submit a random card (uses player's "random" ability)
 */
function useRandomCard(room, playerId) {
  const player = room.players.find((p) => p.id === playerId);
  if (!player) return { error: 'Jugador no encontrado' };
  if (player.hasUsedRandom) return { error: 'Ya usaste tu carta random' };
  if (player.hand.length === 0) return { error: 'No tienes cartas' };

  player.hasUsedRandom = true;

  // Replace a random card in hand with a new one
  const replaceIndex = Math.floor(Math.random() * player.hand.length);
  const [newCard] = drawWhiteCards(room, 1);
  player.hand[replaceIndex] = newCard;

  return { success: true, newCard, replaceIndex };
}

/**
 * Auto-submit for players who didn't respond in time
 */
function autoSubmitMissing(room) {
  room.players.forEach((player) => {
    if (!player.isJudge && !player.hasSubmitted) {
      const pickCount = room.currentBlackCard.pick || 1;
      if (player.hand.length >= pickCount) {
        const cardIds = player.hand.slice(0, pickCount).map((c) => c.id);
        submitCards(room, player.id, cardIds);
      }
    }
  });
}

/**
 * Get anonymized submissions for the judge
 */
function getAnonymousSubmissions(room) {
  return shuffle(room.submissions).map((sub, idx) => ({
    submissionIndex: idx,
    cards: sub.cards,
    reactions: sub.reactions,
    // No playerId/playerName for anonymous mode
  }));
}

/**
 * Judge picks a winner by submission index (in the anonymized list)
 * We need to match shuffled index back to actual submission
 */
function judgePickWinner(room, submissionIndex, anonymousList) {
  const judge = getJudge(room);
  if (!judge) return { error: 'No hay juez' };

  const winnerSub = anonymousList[submissionIndex];
  if (!winnerSub) return { error: 'Selección inválida' };

  // Find the actual submission by card ids
  const actualSub = room.submissions.find(
    (s) =>
      s.cards.length === winnerSub.cards.length &&
      s.cards.every((c, i) => c.id === winnerSub.cards[i].id)
  );

  if (!actualSub) return { error: 'Sumisión no encontrada' };

  const winner = room.players.find((p) => p.id === actualSub.playerId);
  if (!winner) return { error: 'Ganador no encontrado' };

  winner.score += 1;

  // Save to history
  room.history.push({
    round: room.round,
    blackCard: room.currentBlackCard,
    winnerCards: actualSub.cards,
    winnerName: winner.name,
  });

  return { winner, submission: actualSub };
}

/**
 * Auto-pick a random winner
 */
function autoPickWinner(room, anonymousList) {
  if (anonymousList.length === 0) return null;
  const randomIndex = Math.floor(Math.random() * anonymousList.length);
  return { index: randomIndex };
}

/**
 * Rotate judge to next player
 */
function rotateJudge(room) {
  room.players[room.judgeIndex].isJudge = false;
  room.judgeIndex = (room.judgeIndex + 1) % room.players.length;
  room.players[room.judgeIndex].isJudge = true;
}

/**
 * Check if game should end
 */
function checkGameEnd(room) {
  // Check for winner by points
  const winner = room.players.find((p) => p.score >= room.pointsToWin);
  if (winner) return { ended: true, winner, reason: 'points' };

  // Check max rounds
  if (room.round >= room.maxRounds) {
    const maxScore = Math.max(...room.players.map((p) => p.score));
    const leaders = room.players.filter((p) => p.score === maxScore);
    if (leaders.length === 1) {
      return { ended: true, winner: leaders[0], reason: 'rounds' };
    } else {
      return { ended: true, winners: leaders, reason: 'tie' };
    }
  }

  return { ended: false };
}

/**
 * Add a reaction to a submission
 */
function addReaction(room, submissionPlayerId, emoji) {
  const validEmojis = ['😂', '🔥', '💀', '🤮', '👏'];
  if (!validEmojis.includes(emoji)) return false;

  const sub = room.submissions.find((s) => s.playerId === submissionPlayerId);
  if (!sub) return false;

  sub.reactions[emoji] = (sub.reactions[emoji] || 0) + 1;
  return true;
}

module.exports = {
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
};
