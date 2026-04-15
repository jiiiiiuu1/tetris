
export const COLS = 10;
export const ROWS = 20;
export const INITIAL_LEVEL = 1;
export const INITIAL_SCORE = 0;
export const LINES_PER_LEVEL = 10;

export type PieceType = 'I' | 'O' | 'T' | 'S' | 'Z' | 'J' | 'L';

export interface Piece {
  shape: number[][];
  color: string;
  type: PieceType;
}

export const TETROMINOS: Record<PieceType, Piece> = {
  I: {
    shape: [
      [0, 0, 0, 0],
      [1, 1, 1, 1],
      [0, 0, 0, 0],
      [0, 0, 0, 0],
    ],
    color: '#00f0f0', // Cyan
    type: 'I',
  },
  O: {
    shape: [
      [1, 1],
      [1, 1],
    ],
    color: '#f0f000', // Yellow
    type: 'O',
  },
  T: {
    shape: [
      [0, 1, 0],
      [1, 1, 1],
      [0, 0, 0],
    ],
    color: '#a000f0', // Purple
    type: 'T',
  },
  S: {
    shape: [
      [0, 1, 1],
      [1, 1, 0],
      [0, 0, 0],
    ],
    color: '#00f000', // Green
    type: 'S',
  },
  Z: {
    shape: [
      [1, 1, 0],
      [0, 1, 1],
      [0, 0, 0],
    ],
    color: '#f00000', // Red
    type: 'Z',
  },
  J: {
    shape: [
      [1, 0, 0],
      [1, 1, 1],
      [0, 0, 0],
    ],
    color: '#0000f0', // Blue
    type: 'J',
  },
  L: {
    shape: [
      [0, 0, 1],
      [1, 1, 1],
      [0, 0, 0],
    ],
    color: '#f0a000', // Orange
    type: 'L',
  },
};

export const COLORS = {
  background: '#0a0a0c',
  gridLine: 'rgba(255, 255, 255, 0.05)',
  ghost: 'rgba(255, 255, 255, 0.2)',
  text: '#ffffff',
  accent: '#7c3aed',
};
