import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createBoard, inBounds, get, set, isEmpty, BOARD_SIZE, EMPTY, BLACK, WHITE } from '../core/board.js';

test('createBoard 返回 15×15 全空棋盘', () => {
  const board = createBoard();
  assert.equal(board.length, BOARD_SIZE);
  for (const row of board) {
    assert.equal(row.length, BOARD_SIZE);
    assert.ok(row.every((cell) => cell === EMPTY));
  }
});

test('inBounds 边界判断', () => {
  assert.equal(inBounds(0, 0), true);
  assert.equal(inBounds(14, 14), true);
  assert.equal(inBounds(-1, 0), false);
  assert.equal(inBounds(0, 15), false);
  assert.equal(inBounds(15, 0), false);
});

test('set/get/isEmpty 往返', () => {
  const board = createBoard();
  assert.equal(isEmpty(board, 7, 7), true);
  set(board, 7, 7, BLACK);
  assert.equal(get(board, 7, 7), BLACK);
  assert.equal(isEmpty(board, 7, 7), false);
  set(board, 7, 7, EMPTY);
  assert.equal(get(board, 7, 7), EMPTY);
});

test('常量值正确', () => {
  assert.equal(BOARD_SIZE, 15);
  assert.equal(EMPTY, 0);
  assert.equal(BLACK, 1);
  assert.equal(WHITE, 2);
});
