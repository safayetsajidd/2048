const SIZE = 4;

const boardEl = document.getElementById("board");
const scoreEl = document.getElementById("score");
const bestEl = document.getElementById("best");
const overlayEl = document.getElementById("overlay");
const overlayText = document.getElementById("overlay-text");
const keepGoingBtn = document.getElementById("keep-going");

let grid, score, best, won, keepPlaying, newTile;

best = readBest();

// ---------- Setup ----------
function newGame() {
  grid = Array.from({ length: SIZE }, () => Array(SIZE).fill(0));
  score = 0;
  won = false;
  keepPlaying = false;
  overlayEl.classList.add("hidden");
  addRandomTile();
  addRandomTile();
  render();
}

function addRandomTile() {
  const empty = [];
  for (let r = 0; r < SIZE; r++)
    for (let c = 0; c < SIZE; c++)
      if (grid[r][c] === 0) empty.push([r, c]);
  if (!empty.length) return;
  const [r, c] = empty[Math.floor(Math.random() * empty.length)];
  grid[r][c] = Math.random() < 0.9 ? 2 : 4;
  newTile = [r, c];
}

// ---------- Movement ----------
// Slide one line to the left, merging equal neighbours once.
function slideLine(line) {
  const tiles = line.filter(Boolean);
  const out = [];
  let gained = 0;
  for (let i = 0; i < tiles.length; i++) {
    if (tiles[i] === tiles[i + 1]) {
      const merged = tiles[i] * 2;
      out.push(merged);
      gained += merged;
      i++;
    } else {
      out.push(tiles[i]);
    }
  }
  while (out.length < SIZE) out.push(0);
  return { line: out, gained };
}

function getLine(i, dir) {
  const line = [];
  for (let j = 0; j < SIZE; j++) {
    if (dir === "left") line.push(grid[i][j]);
    if (dir === "right") line.push(grid[i][SIZE - 1 - j]);
    if (dir === "up") line.push(grid[j][i]);
    if (dir === "down") line.push(grid[SIZE - 1 - j][i]);
  }
  return line;
}

function setLine(i, dir, line) {
  for (let j = 0; j < SIZE; j++) {
    if (dir === "left") grid[i][j] = line[j];
    if (dir === "right") grid[i][SIZE - 1 - j] = line[j];
    if (dir === "up") grid[j][i] = line[j];
    if (dir === "down") grid[SIZE - 1 - j][i] = line[j];
  }
}

function move(dir) {
  if (!overlayEl.classList.contains("hidden")) return;

  let moved = false;
  for (let i = 0; i < SIZE; i++) {
    const before = getLine(i, dir);
    const { line, gained } = slideLine(before);
    if (line.some((v, k) => v !== before[k])) moved = true;
    score += gained;
    setLine(i, dir, line);
  }
  if (!moved) return;

  addRandomTile();
  if (score > best) {
    best = score;
    saveBest();
  }
  render();
  checkState();
}

// ---------- Win / lose ----------
function checkState() {
  if (!won && !keepPlaying && grid.flat().some((v) => v >= 2048)) {
    won = true;
    showOverlay("You win!", true);
  } else if (!canMove()) {
    showOverlay("Game over!", false);
  }
}

function canMove() {
  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      if (grid[r][c] === 0) return true;
      if (c < SIZE - 1 && grid[r][c] === grid[r][c + 1]) return true;
      if (r < SIZE - 1 && grid[r][c] === grid[r + 1][c]) return true;
    }
  }
  return false;
}

function showOverlay(text, canKeepGoing) {
  overlayText.textContent = text;
  keepGoingBtn.classList.toggle("hidden", !canKeepGoing);
  overlayEl.classList.remove("hidden");
}

// ---------- Rendering ----------
function render() {
  boardEl.innerHTML = "";
  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      const value = grid[r][c];
      const tile = document.createElement("div");
      tile.className = "tile";
      if (value) {
        tile.textContent = value;
        tile.classList.add(value > 2048 ? "vbig" : "v" + value);
        if (newTile && newTile[0] === r && newTile[1] === c) tile.classList.add("new");
      }
      boardEl.appendChild(tile);
    }
  }
  scoreEl.textContent = score;
  bestEl.textContent = best;
  newTile = null;
}

// ---------- Best score storage ----------
function readBest() {
  try {
    return Number(localStorage.getItem("best2048")) || 0;
  } catch {
    return 0;
  }
}

function saveBest() {
  try {
    localStorage.setItem("best2048", best);
  } catch {
    /* storage unavailable, ignore */
  }
}

// ---------- Input ----------
const keyMap = {
  ArrowLeft: "left", ArrowRight: "right", ArrowUp: "up", ArrowDown: "down",
  a: "left", d: "right", w: "up", s: "down",
};

document.addEventListener("keydown", (e) => {
  const dir = keyMap[e.key];
  if (!dir) return;
  e.preventDefault();
  move(dir);
});

let touchStart = null;

boardEl.addEventListener("touchstart", (e) => {
  const t = e.touches[0];
  touchStart = { x: t.clientX, y: t.clientY };
}, { passive: true });

boardEl.addEventListener("touchend", (e) => {
  if (!touchStart) return;
  const t = e.changedTouches[0];
  const dx = t.clientX - touchStart.x;
  const dy = t.clientY - touchStart.y;
  touchStart = null;
  if (Math.max(Math.abs(dx), Math.abs(dy)) < 30) return;
  if (Math.abs(dx) > Math.abs(dy)) move(dx > 0 ? "right" : "left");
  else move(dy > 0 ? "down" : "up");
});

document.getElementById("new-game").addEventListener("click", newGame);
document.getElementById("try-again").addEventListener("click", newGame);
keepGoingBtn.addEventListener("click", () => {
  keepPlaying = true;
  overlayEl.classList.add("hidden");
});

newGame();