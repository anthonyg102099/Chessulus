import React from 'react';
import { motion } from 'motion/react';
import { Color, PieceSymbol } from 'chess.js';
import { 
  Crown, 
  Zap, 
  Shield, 
  ArrowLeftRight as Swap, 
  History as Undo,
  User,
  Cpu,
  Clock,
  Terminal
} from 'lucide-react';
import { GameState, PowerupType } from '../types/game';

import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface GameHUDProps {
  state: GameState;
  myColor: Color | 'observer';
  status: string;
  onJoin: () => void;
  onHost: () => void;
  onUsePowerup: (type: PowerupType) => void;
}

const POWERUP_DETAILS: Record<PowerupType, { name: string; desc: string; icon: any }> = {
  vault_permit: { name: 'Vault Permit', desc: 'Pass through obstacles', icon: Cpu },
  mirror_transfer: { name: 'Mirror Transfer', desc: 'Swap same pieces', icon: Swap },
  crown_injection: { name: 'Crown Injection', desc: 'Become a Queen', icon: Crown },
  royal_decree: { name: 'Royal Decree', desc: 'Protect your King', icon: Shield },
  temporal_rewind: { name: 'Temporal Rewind', desc: 'Undo last move', icon: Undo },
};

export const GameHUD: React.FC<GameHUDProps> = ({ state, myColor, status, onJoin, onHost, onUsePowerup }) => {
  const isMyTurn = state.turn === myColor;

  return (
    <div className="flex flex-col gap-6 w-full max-w-[400px] font-sans">
      {/* Match Status */}
      <div className="bg-[#111] border border-[#222] p-4 rounded-lg">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs uppercase tracking-widest text-gray-500">Connection</span>
          <div className="flex items-center gap-2">
            <div className={`w-2 h-2 rounded-full ${status.includes('CONNECTED') ? 'bg-green-500' : 'bg-red-500 animate-pulse'}`} />
            <span className="text-[10px] font-mono">{status}</span>
          </div>
        </div>
        
        {status.includes('ID:') && (
          <div className="flex gap-2">
            <button 
              onClick={onHost}
              className="flex-1 bg-white text-black py-2 rounded font-bold hover:bg-gray-200 transition-colors"
            >
              HOST GAME
            </button>
            <button 
              onClick={onJoin}
              className="flex-1 border border-white text-white py-2 rounded font-bold hover:bg-white/10 transition-colors"
            >
              JOIN GAME
            </button>
          </div>
        )}
      </div>

      {/* Players */}
      <div className="grid grid-cols-2 gap-4">
        <PlayerCard color="w" isActive={state.turn === 'w'} isMe={myColor === 'w'} />
        <PlayerCard color="b" isActive={state.turn === 'b'} isMe={myColor === 'b'} />
      </div>

      {/* Inventory */}
      <div className="bg-[#0A0A0A] border border-[#222] p-4 rounded-lg flex-1">
        <h3 className="text-xs uppercase tracking-[0.2em] mb-4 text-gray-400 flex items-center gap-2">
          <Terminal size={14} /> Active Powerups
        </h3>
        <div className="space-y-3">
          {myColor !== 'observer' && state.inventory[myColor as Color].length === 0 && (
            <p className="text-xs text-gray-600 italic">No powerups collected. Move onto purple hexes.</p>
          )}
          {myColor !== 'observer' && state.inventory[myColor as Color].map((type, i) => (
            <motion.div
              initial={{ x: -20, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              key={`${type}-${i}`}
              className="flex items-center gap-3 bg-[#161616] p-3 rounded border border-purple-500/20 hover:border-purple-500/50 cursor-pointer transition-all"
            >
              <div className="text-purple-400">
                {React.createElement(POWERUP_DETAILS[type].icon, { size: 20 })}
              </div>
              <div className="flex-1">
                <div className="text-xs font-bold">{POWERUP_DETAILS[type].name}</div>
                <div className="text-[10px] text-gray-400">{POWERUP_DETAILS[type].desc}</div>
              </div>
              <button 
                onClick={(e) => { e.stopPropagation(); onUsePowerup(type); }}
                className="bg-purple-600 hover:bg-purple-500 text-white text-[10px] font-bold px-2 py-1 rounded shadow-[0_0_10px_rgba(168,85,247,0.4)]"
              >
                USE
              </button>
            </motion.div>
          ))}
        </div>
      </div>

      {/* Game State */}
      <div className="bg-blue-900/10 border border-blue-500/20 p-4 rounded-lg">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-mono">
            <Clock size={14} /> TURN {state.turnCount + 1}
          </div>
          {state.status !== 'playing' && (
            <div className="text-sm font-bold text-yellow-400 uppercase tracking-widest">
              {state.status === 'checkmate' ? `CHECKMATE - ${state.winner === 'w' ? 'WHITE' : 'BLACK'} WINS` : state.status}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const PlayerCard = ({ color, isActive, isMe }: { color: Color; isActive: boolean; isMe: boolean }) => (
  <div className={cn(
    "flex items-center gap-3 p-3 rounded-lg border transition-all",
    isActive ? "bg-white/5 border-white/20" : "bg-black border-white/5 opacity-50"
  )}>
    <div className={cn(
      "w-8 h-8 rounded flex items-center justify-center",
      color === 'w' ? "bg-white text-black" : "bg-gray-800 text-white"
    )}>
      <User size={16} />
    </div>
    <div className="flex-1">
      <div className="text-[10px] uppercase font-bold text-gray-500">
        {color === 'w' ? 'White' : 'Black'} {isMe && '(YOU)'}
      </div>
      <div className={cn("text-xs font-bold", isActive && "text-blue-400 animate-pulse")}>
        {isActive ? 'THINKING...' : 'WAITING'}
      </div>
    </div>
  </div>
);
