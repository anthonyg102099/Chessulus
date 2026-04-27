import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Square as ChessSquare, PieceSymbol, Color, Move } from 'chess.js';
import { 
  Crown, 
  Zap, 
  Shield, 
  ArrowLeftRight as Swap, 
  History as Undo, 
  Circle, 
  Square as RookIcon,
  Triangle as BishopIcon,
  Ghost as KnightIcon,
  Box,
  Cpu
} from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { GameState, Powerup, Bureaucrat } from '../types/game';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const PIECE_ICONS: Record<PieceSymbol, any> = {
  p: Circle,
  r: RookIcon,
  n: KnightIcon,
  b: BishopIcon,
  q: Zap,
  k: Crown,
};

const GhostIcon = Cpu;

const POWERUP_ICONS: Record<string, any> = {
  vault_permit: GhostIcon, // Custom one needed
  mirror_transfer: Swap,
  crown_injection: Crown,
  royal_decree: Shield,
  temporal_rewind: Undo,
};

interface ChessBoardProps {
  state: GameState;
  myColor: Color | 'observer';
  onMove: (from: string, to: string) => void;
  validMoves: Move[];
  onSelectSquare: (square: ChessSquare | null) => void;
  selectedSquare: ChessSquare | null;
}

export const ChessBoard: React.FC<ChessBoardProps> = ({
  state,
  myColor,
  onMove,
  validMoves,
  onSelectSquare,
  selectedSquare,
}) => {
  const board = useMemo(() => {
    // Generate board grid 8x8
    const grid = [];
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const square = String.fromCharCode(97 + c) + (8 - r) as ChessSquare;
        grid.push(square);
      }
    }
    return grid;
  }, []);

  const getPieceAt = (square: ChessSquare) => {
    const r = 8 - parseInt(square[1]);
    const c = square.charCodeAt(0) - 97;
    // We need to parse FEN or use a helper. 
    // For now we assume we check the logic state if we had it, 
    // but better to just look at the FEN board representation.
    // To simplify, let's assume we pass the board array too.
    // But since we only have FEN, let's use a small helper or just rely on parent.
    return null; // This will actually be handled by the mapping inside piece components
  };

  const isMoveTarget = (square: ChessSquare) => validMoves.some(m => m.to === square);

  // Parse FEN into pieces for rendering
  const pieces = useMemo(() => {
    const list: { square: ChessSquare; type: PieceSymbol; color: Color }[] = [];
    const rows = state.fen.split(' ')[0].split('/');
    rows.forEach((row, r) => {
      let c = 0;
      for (const char of row) {
        if (isNaN(parseInt(char))) {
          const square = String.fromCharCode(97 + c) + (8 - r) as ChessSquare;
          list.push({
            square,
            type: char.toLowerCase() as PieceSymbol,
            color: char === char.toUpperCase() ? 'w' : 'b',
          });
          c++;
        } else {
          c += parseInt(char);
        }
      }
    });
    return list;
  }, [state.fen]);

  return (
    <div className="relative aspect-square w-full max-w-[600px] border-4 border-[#1A1A1A] bg-[#0A0A0A] shadow-2xl">
      {/* Squares */}
      <div className="grid grid-cols-8 grid-rows-8 h-full">
        {board.map((square, i) => {
          const r = Math.floor(i / 8);
          const c = i % 8;
          const isDark = (r + c) % 2 === 1;
          const isTarget = isMoveTarget(square);
          const isSelected = selectedSquare === square;

          return (
            <div
              key={square}
              onClick={() => onSelectSquare(square)}
              className={cn(
                "board-square relative flex items-center justify-center cursor-pointer",
                isDark ? "bg-[#111111]" : "bg-[#1A1A1A]",
                isSelected && "bg-white/10",
                isTarget && "ring-2 ring-inset ring-blue-500/50"
              )}
            >
              {isTarget && !pieces.find(p => p.square === square) && (
                <div className="w-3 h-3 rounded-full bg-blue-400 opacity-50" />
              )}
              
              {/* Bureaucrats */}
              {state.bureaucrats.find(b => b.position === square) && (
                <motion.div 
                  layoutId={state.bureaucrats.find(b => b.position === square)?.id}
                  className="z-20 text-yellow-500"
                >
                  <Box size={32} />
                </motion.div>
              )}

              {/* Powerups */}
              {state.powerups.find(p => p.position === square) && (
                <motion.div 
                  initial={{ scale: 0, rotate: -45 }}
                  animate={{ scale: 1, rotate: 0 }}
                  className="z-10 text-purple-400 filter drop-shadow-[0_0_8px_rgba(168,85,247,0.5)]"
                >
                  {React.createElement(POWERUP_ICONS[state.powerups.find(p => p.position === square)!.type] || Zap, { size: 24 })}
                </motion.div>
              )}
            </div>
          );
        })}
      </div>

      {/* Pieces Overlay */}
      <div className="absolute inset-0 piece-layer pointer-events-none">
        <div className="grid grid-cols-8 grid-rows-8 h-full">
          <AnimatePresence>
            {pieces.map((p) => {
              const Icon = PIECE_ICONS[p.type];
              const r = 8 - parseInt(p.square[1]);
              const c = p.square.charCodeAt(0) - 97;
              
              return (
                <motion.div
                  key={`${p.color}-${p.type}-${p.square}`}
                  layoutId={`${p.color}-${p.type}-${p.square}`}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0, scale: 0.8 }}
                  transition={{ type: 'spring', stiffness: 300, damping: 25 }}
                  style={{
                    gridRowStart: r + 1,
                    gridColumnStart: c + 1,
                  }}
                  className={cn(
                    "flex items-center justify-center p-2",
                    p.color === 'w' ? "text-white" : "text-gray-500"
                  )}
                >
                  <Icon size={40} strokeWidth={1.5} className="filter drop-shadow-lg" />
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      </div>

      {/* Last Move Indicator */}
      {state.lastMove && (
        <div className="absolute inset-0 pointer-events-none">
          {/* We could draw an arrow or highlights here */}
        </div>
      )}
    </div>
  );
};
