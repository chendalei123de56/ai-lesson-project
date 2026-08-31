import { test } from 'node:test';
import assert from 'node:assert/strict';
import { findWinLine, checkWin } from '../core/rules.js';
import { createBoard, set, BLACK, WHITE } from '../core/board.js';

// 铺子助手：在指定点落指定颜色
function makeBoard(stones) {
  const board = createBoard();
  for (const [r, c, player] of stones) set(board, r, c, player);
  return board;
}

test('横方向恰好五连', () => {
  const board = makeBoard([[7, 3, BLACK], [7, 4, BLACK], [7, 5, BLACK], [7, 6, BLACK], [7, 7, BLACK]]);
  assert.equal(checkWin(board, 7, 7), true);
});

test('竖方向五连', () => {
  const board = makeBoard([[3, 7, BLACK], [4, 7, BLACK], [5, 7, BLACK], [6, 7, BLACK], [7, 7, BLACK]]);
  assert.equal(checkWin(board, 7, 7), true);
});

test('主对角五连', () => {
  const board = makeBoard([[3, 3, BLACK], [4, 4, BLACK], [5, 5, BLACK], [6, 6, BLACK], [7, 7, BLACK]]);
  assert.equal(checkWin(board, 7, 7), true);
});

test('副对角五连', () => {
  const board = makeBoard([[3, 11, BLACK], [4, 10, BLACK], [5, 9, BLACK], [6, 8, BLACK], [7, 7, BLACK]]);
  assert.equal(checkWin(board, 7, 7), true);
});

test('六连以上算胜（长连）', () => {
  const board = makeBoard([
    [7, 0, BLACK], [7, 1, BLACK], [7, 2, BLACK], [7, 3, BLACK], [7, 4, BLACK], [7, 5, BLACK],
  ]);
  assert.equal(checkWin(board, 7, 5), true);
});

test('四连不判胜', () => {
  const board = makeBoard([[7, 3, BLACK], [7, 4, BLACK], [7, 5, BLACK], [7, 6, BLACK]]);
  assert.equal(checkWin(board, 7, 6), false);
});

test('四连+断子不判胜', () => {
  const board = makeBoard([[7, 2, BLACK], [7, 3, BLACK], [7, 4, BLACK], [7, 5, BLACK]]);
  assert.equal(checkWin(board, 7, 5), false);
});

test('黑白交错阻断', () => {
  const board = makeBoard([
    [7, 2, BLACK], [7, 3, BLACK], [7, 4, WHITE], [7, 5, BLACK], [7, 6, BLACK],
  ]);
  assert.equal(checkWin(board, 7, 6), false);
});

test('成五落点在棋盘角落（越界 bug 高发区）', () => {
  const board = makeBoard([[0, 0, BLACK], [0, 1, BLACK], [0, 2, BLACK], [0, 3, BLACK], [0, 4, BLACK]]);
  assert.equal(checkWin(board, 0, 0), true);
});

test('成五落点在棋盘下边缘', () => {
  const board = makeBoard([[14, 3, BLACK], [14, 4, BLACK], [14, 5, BLACK], [14, 6, BLACK], [14, 7, BLACK]]);
  assert.equal(checkWin(board, 14, 7), true);
});

test('空点不判胜', () => {
  const board = createBoard();
  assert.equal(checkWin(board, 7, 7), false);
});

test('findWinLine 返回完整获胜连线', () => {
  const board = makeBoard([[7, 3, BLACK], [7, 4, BLACK], [7, 5, BLACK], [7, 6, BLACK], [7, 7, BLACK]]);
  const line = findWinLine(board, 7, 7);
  assert.deepEqual(line, [{ r: 7, c: 3 }, { r: 7, c: 4 }, { r: 7, c: 5 }, { r: 7, c: 6 }, { r: 7, c: 7 }]);
});

test('findWinLine 无胜返回 null', () => {
  const board = makeBoard([[7, 3, BLACK], [7, 4, BLACK], [7, 5, BLACK]]);
  assert.equal(findWinLine(board, 7, 5), null);
});
