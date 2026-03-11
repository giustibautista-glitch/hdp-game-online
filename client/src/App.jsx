/**
 * App.jsx - Application root with page routing
 */

import React, { useState, useEffect } from 'react';
import Home from './pages/Home';
import Lobby from './pages/Lobby';
import Game from './pages/Game';
import { useSocket } from './hooks/useSocket';

const VIEWS = {
  HOME: 'home',
  LOBBY: 'lobby',
  GAME: 'game',
};

export default function App() {
  const { socket } = useSocket();
  const [view, setView] = useState(VIEWS.HOME);
  const [room, setRoom] = useState(null);
  const [playerId, setPlayerId] = useState(null);
  const [playerName, setPlayerName] = useState('');

  // Listen for room/game updates
  useEffect(() => {
    // Room update (lobby state)
    socket.on('roomUpdate', (updatedRoom) => {
      setRoom(updatedRoom);
    });

    // Game started - transition from lobby to game
    socket.on('gameStart', () => {
      setView(VIEWS.GAME);
    });

    // Player forced out (e.g. room deleted)
    socket.on('playerLeft', ({ room: updatedRoom }) => {
      if (updatedRoom) {
        setRoom(updatedRoom);
      }
    });

    return () => {
      socket.off('roomUpdate');
      socket.off('gameStart');
      socket.off('playerLeft');
    };
  }, [socket]);

  const handleJoined = ({ room, playerId, playerName }) => {
    setRoom(room);
    setPlayerId(playerId);
    setPlayerName(playerName);
    setView(VIEWS.LOBBY);
  };

  const handleGameStart = () => {
    setView(VIEWS.GAME);
  };

  const handleLeave = () => {
    setRoom(null);
    setPlayerId(null);
    setPlayerName('');
    setView(VIEWS.HOME);
  };

  if (view === VIEWS.HOME) {
    return <Home onJoined={handleJoined} />;
  }

  if (view === VIEWS.LOBBY) {
    return (
      <Lobby
        room={room}
        playerId={playerId}
        playerName={playerName}
        onGameStart={handleGameStart}
        onLeave={handleLeave}
      />
    );
  }

  if (view === VIEWS.GAME) {
    return (
      <Game
        room={room}
        playerId={playerId}
        playerName={playerName}
        onLeave={handleLeave}
      />
    );
  }

  return null;
}
