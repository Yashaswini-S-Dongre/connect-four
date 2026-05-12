// ── Constants ──────────────────────────────────────────────
const ROWS   = 6;
const COLS   = 7;
const HUMAN  = 1;
const AI     = 2;

// ── State ──────────────────────────────────────────────────
let board, gameOver, aiThinking;
let scores = { human: 0, ai: 0, draw: 0 };

// ── Board helpers ──────────────────────────────────────────
function emptyBoard() {
  return Array.from({ length: ROWS }, () => Array(COLS).fill(0));
}

/** Drop a piece into column col. Returns row index, or -1 if full. */
function dropPiece(b, col, player) {
  for (let r = ROWS - 1; r >= 0; r--) {
    if (b[r][col] === 0) { b[r][col] = player; return r; }
  }
  return -1;
}

/** Returns list of columns that still have an empty cell. */
function getValidCols(b) {
  return Array.from({ length: COLS }, (_, i) => i).filter(c => b[0][c] === 0);
}

/**
 * Check if `player` has four in a row anywhere on board `b`.
 * Returns the winning cells [[r,c], …] or null.
 */
function checkWin(b, player) {
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      // Horizontal
      if (c + 3 < COLS && [0,1,2,3].every(i => b[r][c+i] === player))
        return [[r,c],[r,c+1],[r,c+2],[r,c+3]];
      // Vertical
      if (r + 3 < ROWS && [0,1,2,3].every(i => b[r+i][c] === player))
        return [[r,c],[r+1,c],[r+2,c],[r+3,c]];
      // Diagonal down-right
      if (r + 3 < ROWS && c + 3 < COLS && [0,1,2,3].every(i => b[r+i][c+i] === player))
        return [[r,c],[r+1,c+1],[r+2,c+2],[r+3,c+3]];
      // Diagonal down-left
      if (r + 3 < ROWS && c - 3 >= 0 && [0,1,2,3].every(i => b[r+i][c-i] === player))
        return [[r,c],[r+1,c-1],[r+2,c-2],[r+3,c-3]];
    }
  }
  return null;
}

// ── Minimax scoring ────────────────────────────────────────
function scoreWindow(win, player) {
  const opp  = player === HUMAN ? AI : HUMAN;
  const pc   = win.filter(x => x === player).length;
  const ec   = win.filter(x => x === 0).length;
  const oc   = win.filter(x => x === opp).length;
  if (oc > 0) return 0;
  if (pc === 4) return 100;
  if (pc === 3 && ec === 1) return 5;
  if (pc === 2 && ec === 2) return 2;
  return 0;
}

function scoreBoard(b, player) {
  let score = 0;
  const centre = Array.from({ length: ROWS }, (_, r) => b[r][Math.floor(COLS / 2)]);
  score += centre.filter(x => x === player).length * 3;

  for (let r = 0; r < ROWS; r++)
    for (let c = 0; c <= COLS - 4; c++)
      score += scoreWindow(b[r].slice(c, c + 4), player);

  for (let c = 0; c < COLS; c++)
    for (let r = 0; r <= ROWS - 4; r++)
      score += scoreWindow([0,1,2,3].map(i => b[r+i][c]), player);

  for (let r = 0; r <= ROWS - 4; r++)
    for (let c = 0; c <= COLS - 4; c++)
      score += scoreWindow([0,1,2,3].map(i => b[r+i][c+i]), player);

  for (let r = 3; r < ROWS; r++)
    for (let c = 0; c <= COLS - 4; c++)
      score += scoreWindow([0,1,2,3].map(i => b[r-i][c+i]), player);

  return score;
}

function isTerminal(b) {
  return checkWin(b, HUMAN) || checkWin(b, AI) || getValidCols(b).length === 0;
}

function minimax(b, depth, alpha, beta, maximizing) {
  const valid = getValidCols(b);

  if (depth === 0 || isTerminal(b)) {
    if (checkWin(b, AI))    return { score:  10000 + depth };
    if (checkWin(b, HUMAN)) return { score: -10000 - depth };
    if (valid.length === 0)  return { score: 0 };
    return { score: scoreBoard(b, AI) - scoreBoard(b, HUMAN) };
  }

  if (maximizing) {
    let best = { score: -Infinity, col: valid[0] };
    for (const c of valid) {
      const nb = b.map(r => [...r]);
      dropPiece(nb, c, AI);
      const s = minimax(nb, depth - 1, alpha, beta, false).score;
      if (s > best.score) best = { score: s, col: c };
      alpha = Math.max(alpha, best.score);
      if (alpha >= beta) break;
    }
    return best;
  } else {
    let best = { score: Infinity, col: valid[0] };
    for (const c of valid) {
      const nb = b.map(r => [...r]);
      dropPiece(nb, c, HUMAN);
      const s = minimax(nb, depth - 1, alpha, beta, true).score;
      if (s < best.score) best = { score: s, col: c };
      beta = Math.min(beta, best.score);
      if (alpha >= beta) break;
    }
    return best;
  }
}

// ── Rendering ──────────────────────────────────────────────
function renderBoard() {
  const tbl = document.getElementById('board');
  tbl.innerHTML = '';
  for (let r = 0; r < ROWS; r++) {
    const tr = document.createElement('tr');
    for (let c = 0; c < COLS; c++) {
      const td = document.createElement('td');
      const v  = board[r][c];
      td.className = v === 0 ? 'empty' : v === HUMAN ? 'p1' : 'p2';
      if (v === 0 && !gameOver && !aiThinking) {
        td.onclick = () => humanMove(c);
        if (r === 0) {
          const hint = document.createElement('div');
          hint.className = 'hover-hint';
          td.appendChild(hint);
        }
      }
      tr.appendChild(td);
    }
    tbl.appendChild(tr);
  }
}

function setStatus(msg) {
  document.getElementById('status').textContent = msg;
}

function updateScores() {
  document.getElementById('sc-human').textContent = scores.human;
  document.getElementById('sc-ai').textContent    = scores.ai;
  document.getElementById('sc-draw').textContent  = scores.draw;
}

function highlightWin(cells) {
  const tbl = document.getElementById('board');
  cells.forEach(([r, c]) => tbl.rows[r].cells[c].classList.add('win'));
}

// ── Game flow ──────────────────────────────────────────────
function resetGame() {
  board      = emptyBoard();
  gameOver   = false;
  aiThinking = false;
  renderBoard();
  setStatus('Your turn — click a column');
}

function humanMove(col) {
  if (gameOver || aiThinking) return;
  if (board[0][col] !== 0) { setStatus('Column full — try another'); return; }

  dropPiece(board, col, HUMAN);
  renderBoard();

  const w = checkWin(board, HUMAN);
  if (w) {
    gameOver = true;
    scores.human++;
    updateScores();
    renderBoard();
    highlightWin(w);
    setStatus('🎉 You win! Well played.');
    return;
  }

  if (getValidCols(board).length === 0) {
    gameOver = true;
    scores.draw++;
    updateScores();
    setStatus("It's a draw!");
    return;
  }

  aiThinking = true;
  setStatus('AI is thinking…');
  renderBoard();

  setTimeout(() => {
    const depth = parseInt(document.getElementById('diff').value, 10);
    const { col: aiCol } = minimax(board, depth, -Infinity, Infinity, true);
    dropPiece(board, aiCol, AI);
    aiThinking = false;
    renderBoard();

    const w2 = checkWin(board, AI);
    if (w2) {
      gameOver = true;
      scores.ai++;
      updateScores();
      renderBoard();
      highlightWin(w2);
      setStatus('AI wins! Better luck next time.');
      return;
    }

    if (getValidCols(board).length === 0) {
      gameOver = true;
      scores.draw++;
      updateScores();
      setStatus("It's a draw!");
      return;
    }

    setStatus('Your turn — click a column');
  }, 120);
}

// ── Start ──────────────────────────────────────────────────
document.getElementById('reset-btn').addEventListener('click', resetGame);
resetGame();