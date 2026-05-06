const solvedGrid = [
  [5, 3, 4, 6, 7, 8, 9, 1, 2],
  [6, 7, 2, 1, 9, 5, 3, 4, 8],
  [1, 9, 8, 3, 4, 2, 5, 6, 7],
  [8, 5, 9, 7, 6, 1, 4, 2, 3],
  [4, 2, 6, 8, 5, 3, 7, 9, 1],
  [7, 1, 3, 9, 2, 4, 8, 5, 6],
  [9, 6, 1, 5, 3, 7, 2, 8, 4],
  [2, 8, 7, 4, 1, 9, 6, 3, 5],
  [3, 4, 5, 2, 8, 6, 1, 7, 9]
];

const holesByDifficulty = {
  easy: 34,
  medium: 44,
  hard: 54
};

const board = document.querySelector("#board");
const statusText = document.querySelector("#status");
const mistakesText = document.querySelector("#mistakes");
const filledText = document.querySelector("#filled");
const difficulty = document.querySelector("#difficulty");
const numberPad = document.querySelector("#numberPad");

let solution = [];
let puzzle = [];
let selectedCell = null;
let mistakes = 0;

function copyGrid(grid) {
  return grid.map((row) => [...row]);
}

function shuffle(items) {
  const list = [...items];
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

function makeSolution() {
  const numberMap = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]);
  const rows = shuffleBands();
  const cols = shuffleBands();

  return rows.map((row) =>
    cols.map((col) => numberMap[solvedGrid[row][col] - 1])
  );
}

function shuffleBands() {
  return shuffle([0, 1, 2]).flatMap((band) =>
    shuffle([0, 1, 2]).map((offset) => band * 3 + offset)
  );
}

function makePuzzle(grid, holes) {
  const next = copyGrid(grid);
  const cells = shuffle(Array.from({ length: 81 }, (_, index) => index));

  cells.slice(0, holes).forEach((index) => {
    next[Math.floor(index / 9)][index % 9] = 0;
  });

  return next;
}

function renderBoard() {
  board.innerHTML = "";

  puzzle.flat().forEach((value, index) => {
    const row = Math.floor(index / 9);
    const col = index % 9;
    const cell = document.createElement("input");

    cell.className = "cell";
    cell.inputMode = "numeric";
    cell.maxLength = 1;
    cell.dataset.row = row;
    cell.dataset.col = col;
    cell.setAttribute("aria-label", `Row ${row + 1}, column ${col + 1}`);

    if (value) {
      cell.value = value;
      cell.disabled = true;
      cell.classList.add("given");
    }

    cell.addEventListener("focus", () => selectCell(cell));
    cell.addEventListener("input", () => handleInput(cell));
    cell.addEventListener("keydown", (event) => handleKeydown(event, cell));
    board.appendChild(cell);
  });

  updateStats();
}

function selectCell(cell) {
  selectedCell = cell;
  highlightMatches(cell.value);
}

function highlightMatches(value) {
  document.querySelectorAll(".cell").forEach((cell) => {
    cell.classList.remove("same", "selected");
    if (cell === selectedCell) {
      cell.classList.add("selected");
    } else if (value && cell.value === value) {
      cell.classList.add("same");
    }
  });
}

function handleInput(cell) {
  const value = cell.value.replace(/[^1-9]/g, "").slice(0, 1);
  cell.value = value;
  cell.classList.remove("correct", "conflict");

  if (!value) {
    setStatus("Fill the empty cells.");
    updateConflicts();
    updateStats();
    highlightMatches("");
    return;
  }

  const row = Number(cell.dataset.row);
  const col = Number(cell.dataset.col);

  if (Number(value) !== solution[row][col]) {
    mistakes += 1;
    cell.classList.add("conflict");
    setStatus("That number does not fit here.", "bad");
  } else {
    cell.classList.add("correct");
    setStatus("Nice placement.", "good");
  }

  updateConflicts();
  updateStats();
  highlightMatches(value);
  checkWin(false);
}

function updateConflicts() {
  const cells = [...document.querySelectorAll(".cell:not(.given)")];
  cells.forEach((cell) => {
    const value = cell.value;
    if (!value) {
      cell.classList.remove("conflict");
      return;
    }

    const row = Number(cell.dataset.row);
    const col = Number(cell.dataset.col);
    const duplicate = hasDuplicate(row, col, value);
    const wrong = Number(value) !== solution[row][col];
    cell.classList.toggle("conflict", duplicate || wrong);
  });
}

function hasDuplicate(row, col, value) {
  const cells = [...document.querySelectorAll(".cell")];
  return cells.some((cell) => {
    if (!cell.value || cell.value !== value) return false;
    const otherRow = Number(cell.dataset.row);
    const otherCol = Number(cell.dataset.col);
    if (otherRow === row && otherCol === col) return false;

    const sameRow = otherRow === row;
    const sameCol = otherCol === col;
    const sameBox =
      Math.floor(otherRow / 3) === Math.floor(row / 3) &&
      Math.floor(otherCol / 3) === Math.floor(col / 3);

    return sameRow || sameCol || sameBox;
  });
}

function handleKeydown(event, cell) {
  const row = Number(cell.dataset.row);
  const col = Number(cell.dataset.col);
  const moves = {
    ArrowUp: [row - 1, col],
    ArrowDown: [row + 1, col],
    ArrowLeft: [row, col - 1],
    ArrowRight: [row, col + 1]
  };

  if (!moves[event.key]) return;
  event.preventDefault();

  const [nextRow, nextCol] = moves[event.key];
  const nextCell = document.querySelector(
    `.cell[data-row="${nextRow}"][data-col="${nextCol}"]`
  );

  if (nextCell) nextCell.focus();
}

function updateStats() {
  const filled = [...document.querySelectorAll(".cell")].filter((cell) => cell.value).length;
  mistakesText.textContent = mistakes;
  filledText.textContent = `${filled}/81`;
}

function setStatus(message, tone = "") {
  statusText.textContent = message;
  statusText.className = `status ${tone}`.trim();
}

function checkWin(showMessage = true) {
  const cells = [...document.querySelectorAll(".cell")];
  const complete = cells.every((cell) => cell.value);
  const valid = cells.every((cell) => {
    const row = Number(cell.dataset.row);
    const col = Number(cell.dataset.col);
    return Number(cell.value) === solution[row][col];
  });
  const currentEntriesValid = cells.every((cell) => {
    if (!cell.value) return true;
    const row = Number(cell.dataset.row);
    const col = Number(cell.dataset.col);
    return Number(cell.value) === solution[row][col] && !hasDuplicate(row, col, cell.value);
  });

  if (complete && valid) {
    setStatus("Solved. Beautiful work.", "good");
    cells.forEach((cell) => cell.classList.add("correct"));
    return true;
  }

  if (showMessage) {
    setStatus(
      currentEntriesValid ? "No mistakes so far." : "Some cells need another look.",
      currentEntriesValid ? "good" : "bad"
    );
  }

  return false;
}

function resetBoard() {
  document.querySelectorAll(".cell:not(.given)").forEach((cell) => {
    cell.value = "";
    cell.classList.remove("correct", "conflict", "same", "selected");
  });
  mistakes = 0;
  setStatus("Board reset.");
  updateStats();
}

function startGame() {
  solution = makeSolution();
  puzzle = makePuzzle(solution, holesByDifficulty[difficulty.value]);
  mistakes = 0;
  selectedCell = null;
  setStatus("Fill the empty cells.");
  renderBoard();
}

function buildNumberPad() {
  for (let value = 1; value <= 9; value++) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = value;
    button.addEventListener("click", () => {
      if (!selectedCell || selectedCell.disabled) return;
      selectedCell.value = value;
      handleInput(selectedCell);
      selectedCell.focus();
    });
    numberPad.appendChild(button);
  }
}

document.querySelector("#newGame").addEventListener("click", startGame);
document.querySelector("#checkBoard").addEventListener("click", () => checkWin(true));
document.querySelector("#resetBoard").addEventListener("click", resetBoard);
difficulty.addEventListener("change", startGame);

buildNumberPad();
startGame();
