/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { ChessBoard } from './components/ChessBoard';
import { GameHUD } from './components/GameHUD';
import { ArcadeChessLogic } from './lib/arcadeChess';
import { MultiplayerManager } from './lib/multiplayer';
import { GameState, PeerMessage } from './types/game';
import { Square as ChessSquare, Color } from 'chess.js';
import { motion, AnimatePresence } from 'motion/react';
import confetti from 'canvas-confetti';

export default function App() {
  const [logic] = useState(() => new ArcadeChessLogic());
  const [state, setState] = useState<GameState>(logic.getState());
  const [myColor, setMyColor] = useState<Color | 'observer'>('observer');
  const [status, setStatus] = useState<string>('INITIALIZING PIECES...');
  const [selectedSquare, setSelectedSquare] = useState<ChessSquare | null>(null);

  const multiplayer = useMemo(() => {
    return new MultiplayerManager(
      (data: PeerMessage) => {
        if (data.type === 'MOVE') {
          const newState = logic.makeMove(data.payload);
          if (newState) setState(newState);
        } else if (data.type === 'POWERUP_USE') {
          const newState = logic.usePowerup(data.payload.type, data.payload.color);
          if (newState) setState(newState);
        } else if (data.type === 'SYNC') {
          // logic.setState(data.payload); // Needs implementation in logic
          setState(data.payload);
          logic.getState().fen = data.payload.fen; // Hack to sync inner chess object
        }
      },
      (newStatus) => setStatus(newStatus)
    );
  }, [logic]);

  useEffect(() => {
    if (state.status === 'checkmate') {
      confetti({
        particleCount: 150,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#8b5cf6', '#3b82f6', '#ffffff']
      });
    }
  }, [state.status]);

  const handleMove = useCallback((from: string, to: string) => {
    if (state.turn !== myColor) return;

    const newState = logic.makeMove({ from, to });
    if (newState) {
      setState(newState);
      multiplayer.send({ type: 'MOVE', payload: { from, to } });
      setSelectedSquare(null);
    }
  }, [state.turn, myColor, logic, multiplayer]);

  const handleSelectSquare = (square: ChessSquare | null) => {
    if (state.turn !== myColor) return;

    if (selectedSquare) {
      const moves = logic.getValidMoves(selectedSquare);
      const move = moves.find(m => m.to === square);
      if (move) {
        handleMove(selectedSquare, square!);
      } else {
        setSelectedSquare(square);
      }
    } else {
      setSelectedSquare(square);
    }
  };

  const validMoves = useMemo(() => {
    if (!selectedSquare) return [];
    return logic.getValidMoves(selectedSquare);
  }, [selectedSquare, state.fen, logic]);

  const hostGame = () => {
    setMyColor('w');
    const id = multiplayer.getPeerId();
    const url = new URL(window.location.href);
    url.searchParams.set('game', id);
    window.history.pushState({}, '', url);
    setStatus('WAITING FOR CHALLENGER...');
    
    // Copy to clipboard
    navigator.clipboard.writeText(url.toString());
  };

  const joinGame = () => {
    const peerId = prompt("Enter Game ID:");
    if (peerId) {
      multiplayer.connectToPeer(peerId);
      setMyColor('b');
    }
  };

  // Auto-join from URL
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const gameId = params.get('game');
    if (gameId && myColor === 'observer') {
      multiplayer.connectToPeer(gameId);
      setMyColor('b');
    }
  }, []);

  const handleUsePowerup = (type: any) => {
    if (state.turn !== myColor) return;
    const newState = logic.usePowerup(type, myColor as Color);
    if (newState) {
      setState(newState);
      multiplayer.send({ type: 'POWERUP_USE', payload: { type, color: myColor } });
    }
  };

  return (
    <div className="relative min-h-screen arcade-grid flex items-center justify-center p-4">
      <div className="absolute top-0 left-0 p-6 flex items-center gap-2">
         <div className="w-8 h-8 bg-purple-600 flex items-center justify-center font-mono font-bold italic rotate-12 shadow-[0_0_15px_rgba(168,85,247,0.8)]">
          C
         </div>
         <h1 className="font-sans font-bold text-xl tracking-[0.2em] uppercase">Arcade Chess</h1>
         <div className="text-[10px] text-gray-500 font-mono ml-4 opacity-50">VER 1.0.42_STABLE</div>
      </div>

      <main className="flex flex-col lg:flex-row gap-12 max-w-7xl w-full items-start justify-center">
        <ChessBoard 
          state={state}
          myColor={myColor}
          onMove={handleMove}
          validMoves={validMoves}
          onSelectSquare={handleSelectSquare}
          selectedSquare={selectedSquare}
        />
        
        <GameHUD 
          state={state}
          myColor={myColor}
          status={status}
          onHost={hostGame}
          onJoin={joinGame}
          onUsePowerup={handleUsePowerup}
        />
      </main>

      <div className="fixed bottom-0 left-0 right-0 p-4 flex justify-center pointer-events-none">
        <AnimatePresence>
          {state.status === 'playing' && state.turn === myColor && (
            <motion.div 
              initial={{ y: 50, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 50, opacity: 0 }}
              className="bg-white text-black px-6 py-2 rounded-full font-bold text-sm tracking-widest shadow-2xl uppercase"
            >
              YOUR TURN
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

