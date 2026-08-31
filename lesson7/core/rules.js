// 增量胜负判定：只检查最后一手 (r,c) 的四个方向，≥5 连即胜（长连算胜）
import { EMPTY, inBounds } from './board.js';

const DIRECTIONS = [
  [0, 1],   // 横
  [1, 0],   // 竖
  [1, 1],   // 主对角
  [1, -1],  // 副对角
];

// 返回经过 (r,c) 的获胜连线（≥5 个连续同色点）；无胜返回 null
export function findWinLine(board, r, c) {
  const player = board[r][c];
  if (player === EMPTY) return null;
  for (const [dr, dc] of DIRECTIONS) {
    const line = [{ r, c }];
    // 沿方向正向扩展
    let nr = r + dr, nc = c + dc;
    while (inBounds(nr, nc) && board[nr][nc] === player) {
      line.push({ r: nr, c: nc });
      nr += dr; nc += dc;
    }
    // 沿方向反向扩展
    nr = r - dr; nc = c - dc;
    while (inBounds(nr, nc) && board[nr][nc] === player) {
      line.unshift({ r: nr, c: nc });
      nr -= dr; nc -= dc;
    }
    if (line.length >= 5) return line;
  }
  return null;
}

export function checkWin(board, r, c) {
  return findWinLine(board, r, c) !== null;
}
