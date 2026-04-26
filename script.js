const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const scoreEl = document.getElementById("score");
const statusEl = document.getElementById("status");

const COLS = 10;
const ROWS = 20;
const BLOCK = 30;
const DROP_INTERVAL_MS = 600;

canvas.width = COLS * BLOCK;
canvas.height = ROWS * BLOCK;

const TETROMINOES = {
  I: [[1, 1, 1, 1]],
  O: [
    [1, 1],
    [1, 1],
  ],
  T: [
    [0, 1, 0],
    [1, 1, 1],
  ],
  S: [
    [0, 1, 1],
    [1, 1, 0],
  ],
  Z: [
    [1, 1, 0],
    [0, 1, 1],
  ],
  J: [
    [1, 0, 0],
    [1, 1, 1],
  ],
  L: [
    [0, 0, 1],
    [1, 1, 1],
  ],
};

const COLORS = {
  I: "#00e5ff",
  O: "#ffd740",
  T: "#b388ff",
  S: "#69f0ae",
  Z: "#ff5252",
  J: "#448aff",
  L: "#ffab40",
};

const PIECE_TYPES = Object.keys(TETROMINOES);

let board = createBoard();
let activePiece = spawnPiece();
let score = 0;
let gameOver = false;
let lastTime = 0;
let dropCounter = 0;

function createBoard() {
  return Array.from({ length: ROWS }, () => Array(COLS).fill(null));
}

function cloneMatrix(matrix) {
  return matrix.map((row) => [...row]);
}

function rotateMatrix(matrix) {
  const rows = matrix.length;
  const cols = matrix[0].length;
  const rotated = Array.from({ length: cols }, () => Array(rows).fill(0));

  for (let y = 0; y < rows; y += 1) {
    for (let x = 0; x < cols; x += 1) {
      rotated[x][rows - 1 - y] = matrix[y][x];
    }
  }

  return rotated;
}

function spawnPiece() {
  const type = PIECE_TYPES[Math.floor(Math.random() * PIECE_TYPES.length)];
  const shape = cloneMatrix(TETROMINOES[type]);
  const x = Math.floor((COLS - shape[0].length) / 2);
  const y = 0;
  return { type, shape, x, y };
}

function collides(shape, offsetX, offsetY) {
  for (let y = 0; y < shape.length; y += 1) {
    for (let x = 0; x < shape[y].length; x += 1) {
      if (!shape[y][x]) {
        continue;
      }

      const boardX = offsetX + x;
      const boardY = offsetY + y;

      if (boardX < 0 || boardX >= COLS || boardY >= ROWS) {
        return true;
      }

      if (boardY >= 0 && board[boardY][boardX]) {
        return true;
      }
    }
  }

  return false;
}

function lockPiece() {
  const { shape, x: pieceX, y: pieceY, type } = activePiece;

  for (let y = 0; y < shape.length; y += 1) {
    for (let x = 0; x < shape[y].length; x += 1) {
      if (!shape[y][x]) {
        continue;
      }
      const boardY = pieceY + y;
      if (boardY >= 0) {
        board[boardY][pieceX + x] = type;
      }
    }
  }

  clearLines();
  activePiece = spawnPiece();

  if (collides(activePiece.shape, activePiece.x, activePiece.y)) {
    gameOver = true;
    statusEl.textContent = "Game Over";
  }
}

function clearLines() {
  let linesCleared = 0;

  for (let y = ROWS - 1; y >= 0; y -= 1) {
    if (board[y].every((cell) => cell !== null)) {
      board.splice(y, 1);
      board.unshift(Array(COLS).fill(null));
      linesCleared += 1;
      y += 1;
    }
  }

  if (linesCleared > 0) {
    score += linesCleared * 100;
    scoreEl.textContent = String(score);
  }
}

function movePiece(deltaX) {
  const nextX = activePiece.x + deltaX;
  if (!collides(activePiece.shape, nextX, activePiece.y)) {
    activePiece.x = nextX;
  }
}

function rotatePiece() {
  const rotated = rotateMatrix(activePiece.shape);
  if (!collides(rotated, activePiece.x, activePiece.y)) {
    activePiece.shape = rotated;
  }
}

function softDrop() {
  if (!gameOver) {
    dropPiece();
  }
}

function dropPiece() {
  const nextY = activePiece.y + 1;
  if (!collides(activePiece.shape, activePiece.x, nextY)) {
    activePiece.y = nextY;
  } else {
    lockPiece();
  }
}

function drawCell(x, y, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x * BLOCK, y * BLOCK, BLOCK, BLOCK);
  ctx.strokeStyle = "#111";
  ctx.strokeRect(x * BLOCK, y * BLOCK, BLOCK, BLOCK);
}

function drawBoard() {
  for (let y = 0; y < ROWS; y += 1) {
    for (let x = 0; x < COLS; x += 1) {
      const cell = board[y][x];
      if (cell) {
        drawCell(x, y, COLORS[cell]);
      } else {
        drawCell(x, y, "#1a1a1a");
      }
    }
  }
}

function drawActivePiece() {
  const { shape, x: pieceX, y: pieceY, type } = activePiece;
  for (let y = 0; y < shape.length; y += 1) {
    for (let x = 0; x < shape[y].length; x += 1) {
      if (shape[y][x]) {
        drawCell(pieceX + x, pieceY + y, COLORS[type]);
      }
    }
  }
}

function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  drawBoard();
  drawActivePiece();
}

function update(time = 0) {
  if (gameOver) {
    draw();
    return;
  }

  const deltaTime = time - lastTime;
  lastTime = time;
  dropCounter += deltaTime;

  if (dropCounter >= DROP_INTERVAL_MS) {
    dropPiece();
    dropCounter = 0;
  }

  draw();
  requestAnimationFrame(update);
}

document.addEventListener("keydown", (event) => {
  if (gameOver) {
    return;
  }

  if (event.key === "ArrowLeft") {
    movePiece(-1);
  } else if (event.key === "ArrowRight") {
    movePiece(1);
  } else if (event.key === "ArrowDown") {
    softDrop();
  } else if (event.key === "ArrowUp") {
    rotatePiece();
  }
});

draw();
requestAnimationFrame(update);
