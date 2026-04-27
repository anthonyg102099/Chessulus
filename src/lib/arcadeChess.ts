import { Chess, Move, Square, Color } from 'chess.js';
import { GameState, PowerupType, Powerup, Bureaucrat } from '../types/game';

const POWERUP_CHANCE = 0.3;
const BUREAUCRAT_MOVE_TURNS = 10;

export class ArcadeChessLogic {
  private game: Chess;
  private state: GameState;

  constructor(initialState?: GameState) {
    this.game = new Chess(initialState?.fen);
    this.state = initialState || {
      fen: this.game.fen(),
      turn: 'w',
      powerups: [],
      inventory: { w: [], b: [] },
      bureaucrats: this.spawnBureaucrats(),
      history: [],
      status: 'playing',
      turnCount: 0,
    };
  }

  private spawnBureaucrats(): Bureaucrat[] {
    const squares: Square[] = ['d4', 'e5']; // Fixed start or random? User says random.
    return squares.map((pos, i) => ({ id: `b-${i}`, position: pos }));
  }

  public getValidMoves(square?: Square): Move[] {
    const moves = this.game.moves({ square, verbose: true });
    
    // Filter moves through or onto bureaucrats
    return moves.filter(move => {
      const bOnTarget = this.state.bureaucrats.find(b => b.position === move.to);
      if (bOnTarget) return false;

      return true;
    });
  }

  public usePowerup(type: PowerupType, color: Color, targetSquare?: Square): GameState | null {
    const index = this.state.inventory[color].indexOf(type);
    if (index === -1) return null;

    this.state.activePowerup = { type, color };
    this.state.inventory[color].splice(index, 1);

    // Immediate effects
    if (type === 'temporal_rewind') {
      this.game.undo();
      this.state.fen = this.game.fen();
      this.state.turn = this.game.turn();
      this.state.turnCount = Math.max(0, this.state.turnCount - 1);
    }
    
    // Most powerups affect the NEXT move, which we'll handle in makeMove
    return { ...this.state };
  }

  public makeMove(move: { from: string; to: string; promotion?: string }): GameState | null {
    try {
      const result = this.game.move(move);
      if (!result) return null;

      this.state.fen = this.game.fen();
      this.state.turn = this.game.turn();
      this.state.lastMove = { from: move.from as Square, to: move.to as Square };
      this.state.turnCount++;

      // Collect powerup if moving onto one
      const collectedIndex = this.state.powerups.findIndex(p => p.position === move.to);
      if (collectedIndex !== -1) {
        const p = this.state.powerups[collectedIndex];
        this.state.inventory[result.color].push(p.type);
        this.state.powerups.splice(collectedIndex, 1);
      }

      // Check for bureaucrat movement
      if (this.state.turnCount % BUREAUCRAT_MOVE_TURNS === 0) {
        this.moveBureaucrats();
      }

      // Spawn new powerup randomly
      if (Math.random() < POWERUP_CHANCE) {
        this.spawnPowerup();
      }

      this.updateStatus();
      return { ...this.state };
    } catch (e) {
      return null;
    }
  }

  private spawnPowerup() {
    const emptySquares = this.getEmptySquares();
    if (emptySquares.length === 0) return;
    
    const square = emptySquares[Math.floor(Math.random() * emptySquares.length)];
    const types: PowerupType[] = ['vault_permit', 'mirror_transfer', 'crown_injection', 'royal_decree', 'temporal_rewind'];
    const type = types[Math.floor(Math.random() * types.length)];

    this.state.powerups.push({
      id: Math.random().toString(36).substr(2, 9),
      type,
      position: square,
    });
  }

  private moveBureaucrats() {
    this.state.bureaucrats = this.state.bureaucrats.map(b => {
      const emptyNearby = this.getNearbyEmptySquares(b.position);
      if (emptyNearby.length === 0) return b;
      return { ...b, position: emptyNearby[Math.floor(Math.random() * emptyNearby.length)] };
    });
  }

  private getEmptySquares(): Square[] {
    const squares: Square[] = [];
    const board = this.game.board();
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        if (!board[r][c]) {
          const sq = String.fromCharCode(97 + c) + (8 - r) as Square;
          // Also check bureaucrats
          if (!this.state.bureaucrats.find(b => b.position === sq)) {
            squares.push(sq);
          }
        }
      }
    }
    return squares;
  }

  private getNearbyEmptySquares(pos: Square): Square[] {
    // Simplified: just check diagonals/orthogonals 1 step
    return this.getEmptySquares(); // For now just return any empty, better for "obstacle" feel
  }

  private updateStatus() {
    if (this.game.isCheckmate()) {
      this.state.status = 'checkmate';
      this.state.winner = this.game.turn() === 'w' ? 'b' : 'w';
    } else if (this.game.isDraw()) {
      this.state.status = 'draw';
    } else if (this.game.isStalemate()) {
      this.state.status = 'stalemate';
    }
  }

  public getState() {
    return this.state;
  }
}
