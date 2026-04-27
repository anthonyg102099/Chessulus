import { Color, PieceSymbol, Square } from 'chess.js';

export type PowerupType = 
  | 'vault_permit'     // Move through pieces
  | 'mirror_transfer'  // Swap same-type pieces
  | 'crown_injection'  // Queen for a turn
  | 'royal_decree'     // King shield
  | 'temporal_rewind'; // Undo (request)

export interface Powerup {
  id: string;
  type: PowerupType;
  position: Square;
}

export interface Bureaucrat {
  id: string;
  position: Square;
}

export interface GameState {
  fen: string;
  turn: Color;
  powerups: Powerup[];
  inventory: Record<Color, PowerupType[]>;
  bureaucrats: Bureaucrat[];
  history: string[];
  lastMove?: { from: Square; to: Square };
  status: 'playing' | 'checkmate' | 'draw' | 'stalemate';
  winner?: Color;
  activePowerup?: { type: PowerupType; color: Color };
  turnCount: number;
}

export interface PeerMessage {
  type: 'MOVE' | 'POWERUP_COLLECT' | 'POWERUP_USE' | 'UNDO_REQUEST' | 'SYNC';
  payload: any;
}
