const canvas = document.querySelector("#game");
const ctx = canvas.getContext("2d");
const scoreEl = document.querySelector("#score");
const bestEl = document.querySelector("#best");
const lengthEl = document.querySelector("#length");
const levelEl = document.querySelector("#level");
const statusEl = document.querySelector("#status");
const overlayEl = document.querySelector("#overlay");
const speedEl = document.querySelector("#speed");

const tileCount = 24;
const tileSize = canvas.width / tileCount;
const storageKey = "snake-best-score";

const state = {
  snake: [],
  direction: { x: 1, y: 0 },
  nextDirection: { x: 1, y: 0 },
  food: { x: 10, y: 10 },
  score: 0,
  best: Number(localStorage.getItem(storageKey) || 0),
  running: false,
  paused: false,
  tickId: null,
};

function resetGame() {
  state.snake = [
    { x: 8, y: 12 },
    { x: 7, y: 12 },
    { x: 6, y: 12 },
  ];
  state.direction = { x: 1, y: 0 };
  state.nextDirection = { x: 1, y: 0 };
  state.score = 0;
  state.running = false;
  state.paused = false;
  placeFood();
  updateUi("Ready");
  showOverlay("Press Start", "Use arrow keys or WASD");
  draw();
}

function startGame() {
  if (state.running && !state.paused) return;
  state.running = true;
  state.paused = false;
  hideOverlay();
  updateUi("Playing");
  scheduleTick();
}

function scheduleTick() {
  clearInterval(state.tickId);
  const baseSpeed = Number(speedEl.value);
  const levelBoost = Math.min(level() * 5, 35);
  state.tickId = setInterval(tick, Math.max(baseSpeed - levelBoost, 55));
}

function tick() {
  if (!state.running || state.paused) return;

  state.direction = state.nextDirection;
  const head = state.snake[0];
  const nextHead = {
    x: head.x + state.direction.x,
    y: head.y + state.direction.y,
  };

  if (hitWall(nextHead) || hitSelf(nextHead)) {
    gameOver();
    return;
  }

  state.snake.unshift(nextHead);

  if (nextHead.x === state.food.x && nextHead.y === state.food.y) {
    state.score += 10;
    state.best = Math.max(state.best, state.score);
    localStorage.setItem(storageKey, state.best);
    placeFood();
    scheduleTick();
  } else {
    state.snake.pop();
  }

  updateUi("Playing");
  draw();
}

function pauseGame() {
  if (!state.running) return;
  state.paused = !state.paused;
  if (state.paused) {
    updateUi("Paused");
    showOverlay("Paused", "Press Pause or Start");
  } else {
    updateUi("Playing");
    hideOverlay();
  }
}

function gameOver() {
  state.running = false;
  state.paused = false;
  clearInterval(state.tickId);
  updateUi("Game over");
  showOverlay("Game Over", "Press Restart to try again");
}

function restartGame() {
  clearInterval(state.tickId);
  resetGame();
  startGame();
}

function changeDirection(x, y) {
  const reverseX = x + state.direction.x === 0;
  const reverseY = y + state.direction.y === 0;
  if (reverseX && reverseY) return;
  state.nextDirection = { x, y };
  if (!state.running) startGame();
}

function placeFood() {
  do {
    state.food = {
      x: Math.floor(Math.random() * tileCount),
      y: Math.floor(Math.random() * tileCount),
    };
  } while (state.snake.some((segment) => segment.x === state.food.x && segment.y === state.food.y));
}

function hitWall(point) {
  return point.x < 0 || point.y < 0 || point.x >= tileCount || point.y >= tileCount;
}

function hitSelf(point) {
  return state.snake.some((segment) => segment.x === point.x && segment.y === point.y);
}

function level() {
  return Math.floor(state.score / 50) + 1;
}

function updateUi(status) {
  scoreEl.textContent = state.score;
  bestEl.textContent = state.best;
  lengthEl.textContent = state.snake.length;
  levelEl.textContent = level();
  statusEl.textContent = status;
}

function showOverlay(title, subtitle) {
  overlayEl.querySelector("strong").textContent = title;
  overlayEl.querySelector("span").textContent = subtitle;
  overlayEl.classList.remove("hidden");
}

function hideOverlay() {
  overlayEl.classList.add("hidden");
}

function draw() {
  ctx.fillStyle = "#111915";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  drawGrid();
  drawFood();
  drawSnake();
}

function drawGrid() {
  ctx.strokeStyle = "#26342e";
  ctx.lineWidth = 1;
  for (let i = 0; i <= tileCount; i += 1) {
    const pos = i * tileSize;
    ctx.beginPath();
    ctx.moveTo(pos, 0);
    ctx.lineTo(pos, canvas.height);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, pos);
    ctx.lineTo(canvas.width, pos);
    ctx.stroke();
  }
}

function drawSnake() {
  state.snake.forEach((segment, index) => {
    const inset = index === 0 ? 3 : 4;
    ctx.fillStyle = index === 0 ? "#62d36f" : "#229f55";
    roundedRect(
      segment.x * tileSize + inset,
      segment.y * tileSize + inset,
      tileSize - inset * 2,
      tileSize - inset * 2,
      6
    );
  });
}

function drawFood() {
  const centerX = state.food.x * tileSize + tileSize / 2;
  const centerY = state.food.y * tileSize + tileSize / 2;
  ctx.fillStyle = "#ff6b5f";
  ctx.beginPath();
  ctx.arc(centerX, centerY, tileSize * 0.34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#ffd0ca";
  ctx.beginPath();
  ctx.arc(centerX - tileSize * 0.12, centerY - tileSize * 0.12, tileSize * 0.08, 0, Math.PI * 2);
  ctx.fill();
}

function roundedRect(x, y, width, height, radius) {
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, radius);
  ctx.fill();
}

document.querySelector("#start").addEventListener("click", startGame);
document.querySelector("#pause").addEventListener("click", pauseGame);
document.querySelector("#restart").addEventListener("click", restartGame);
speedEl.addEventListener("change", () => {
  if (state.running) scheduleTick();
});

document.querySelector(".touch-pad").addEventListener("click", (event) => {
  const button = event.target.closest("[data-dir]");
  if (!button) return;
  const directions = {
    up: [0, -1],
    down: [0, 1],
    left: [-1, 0],
    right: [1, 0],
  };
  changeDirection(...directions[button.dataset.dir]);
});

document.addEventListener("keydown", (event) => {
  const keyMap = {
    ArrowUp: [0, -1],
    w: [0, -1],
    W: [0, -1],
    ArrowDown: [0, 1],
    s: [0, 1],
    S: [0, 1],
    ArrowLeft: [-1, 0],
    a: [-1, 0],
    A: [-1, 0],
    ArrowRight: [1, 0],
    d: [1, 0],
    D: [1, 0],
  };

  if (keyMap[event.key]) {
    event.preventDefault();
    changeDirection(...keyMap[event.key]);
  }

  if (event.key === " ") {
    event.preventDefault();
    pauseGame();
  }
});

resetGame();
