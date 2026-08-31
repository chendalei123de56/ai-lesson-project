// 棋盘数据结构：15×15 二维数组。0=空 1=黑 2=白
export const BOARD_SIZE = 15;
export const EMPTY = 0;
export const BLACK = 1;
export const WHITE = 2;

export function createBoard() {
  return Array.from({ length: BOARD_SIZE }, () => Array(BOARD_SIZE).fill(EMPTY));
}

export function inBounds(r, c) {
  return r >= 0 && r < BOARD_SIZE && c >= 0 && c < BOARD_SIZE;
}

export function get(board, r, c) {
  return board[r][c];
}

export function set(board, r, c, player) {
  board[r][c] = player;
}

export function isEmpty(board, r, c) {
  return board[r][c] === EMPTY;
}
