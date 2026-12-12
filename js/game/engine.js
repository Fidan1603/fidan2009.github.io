(function () {
  const canvas = document.querySelector("#game-canvas");
  const context = canvas?.getContext("2d");
  const dialog = document.querySelector("#paper-dialog");
  const dialogContent = document.querySelector("#dialog-content");
  const closeButton = dialog?.querySelector(".dialog-close");
  const countDisplay = document.querySelector("#paper-count");
  const statusDisplay = document.querySelector("#game-status");
  const summaryList = document.querySelector("#paper-summary-list");
  const soundButton = document.querySelector("#sound-toggle");
  const restartButton = document.querySelector("#restart-game");
  const world = window.LibraryWorld;
  const sound = window.LibrarySound;
  const bouquetMarkup = window.LibraryUI?.bouquetMarkup?.() || "";

  if (!canvas || !context || !dialog || !dialogContent || !world || !summaryList || !soundButton || !sound) return;

  canvas.width = world.WIDTH * world.PIXEL_RATIO;
  canvas.height = world.HEIGHT * world.PIXEL_RATIO;
  context.setTransform(world.PIXEL_RATIO, 0, 0, world.PIXEL_RATIO, 0, 0);
  context.imageSmoothingEnabled = false;

  const progressKey = "fidan-toy-yard-papers-v2";
  const player = {
    ...world.startingPosition,
    ...world.resolvePosition(world.startingPosition.x, world.startingPosition.y)
  };
  const keyDirections = {
    arrowup: "up", w: "up",
    arrowdown: "down", s: "down",
    arrowleft: "left", a: "left",
    arrowright: "right", d: "right"
  };
  const keys = new Set();
  const pointerDirections = new Map();
  const foundPapers = new Set();
  const paperStates = new Map(world.papers.map((paper) => [paper.id, { status: "untouched", game: null }]));
  const mazePath = new Set([
    "0,0", "1,0", "2,0", "2,1", "2,2", "3,2", "4,2", "5,2",
    "5,3", "5,4", "5,5", "6,5", "6,6",
    "1,1", "4,3", "4,4", "6,4"
  ]);
  const mazeGoal = { x: 6, y: 6 };
  const memoryCards = ["book", "flower", "computer", "flower", "computer", "book"];
  const startingJigsawPieces = [4, 0, 5, 2, 1, 3];
  const dogPicture = `
    <path d="M37 89h126v27H37z" fill="#A06A45" stroke="#6E1E3B" stroke-width="4"/>
    <path d="M147 69h51v47h-51z" fill="#C08B5C" stroke="#6E1E3B" stroke-width="4"/>
    <path d="M179 67 191 39 205 72z" fill="#8D5B3D" stroke="#6E1E3B" stroke-width="4"/>
    <path d="M151 68 142 44 168 62z" fill="#8D5B3D" stroke="#6E1E3B" stroke-width="4"/>
    <path d="M49 111h18v27H49zm88 0h18v27h-18zm38 0h18v27h-18z" fill="#A06A45" stroke="#6E1E3B" stroke-width="4"/>
    <path d="M197 91q25-7 24-26" fill="none" stroke="#6E1E3B" stroke-width="6"/>
    <path d="M194 89q18-4 18-21" fill="none" stroke="#C08B5C" stroke-width="3"/>
    <circle cx="187" cy="83" r="3" fill="#6E1E3B"/>
    <path d="M208 97q9 7 19 0" fill="none" stroke="#6E1E3B" stroke-width="3"/>
    <path d="M148 110h51v8h-51z" fill="#A5BDE1" stroke="#6E1E3B" stroke-width="3"/>`;
  const icons = {
    book: '<svg viewBox="0 0 48 40" aria-hidden="true"><path d="M5 8h14c4 0 5 2 5 5v21c0-3-2-5-5-5H5z" fill="#A5BDE1" stroke="#6E1E3B" stroke-width="2"/><path d="M43 8H29c-4 0-5 2-5 5v21c0-3 2-5 5-5h14z" fill="#F9DD8A" stroke="#6E1E3B" stroke-width="2"/><path d="M10 14h9M10 19h9M29 14h9M29 19h9" stroke="#6E1E3B" stroke-width="2"/></svg>',
    flower: '<svg viewBox="0 0 48 40" aria-hidden="true"><path d="M24 20v17M24 29l-8 5m8-1 8 4" stroke="#4F794A" stroke-width="3"/><g fill="#A5BDE1" stroke="#6E1E3B" stroke-width="1.5"><circle cx="24" cy="8" r="6"/><circle cx="34" cy="15" r="6"/><circle cx="30" cy="26" r="6"/><circle cx="18" cy="26" r="6"/><circle cx="14" cy="15" r="6"/></g><circle cx="24" cy="17" r="5" fill="#F9DD8A" stroke="#6E1E3B" stroke-width="2"/></svg>',
    computer: '<svg viewBox="0 0 48 40" aria-hidden="true"><path d="M8 5h31v23H8z" fill="#A5BDE1" stroke="#6E1E3B" stroke-width="2"/><path d="M4 31h40l-5 5H9z" fill="#F9DD8A" stroke="#6E1E3B" stroke-width="2"/><path d="M13 10h21v13H13z" fill="#F7F6D7" stroke="#6E1E3B" stroke-width="1.5"/><path d="M18 16h11m-11 4h7" stroke="#6E1E3B" stroke-width="2"/></svg>'
  };
  const sudokuSolutions = [
    [[1, 2, 3, 4], [3, 4, 1, 2], [2, 1, 4, 3], [4, 3, 2, 1]],
    [[1, 2, 3, 4], [3, 4, 1, 2], [2, 1, 4, 3], [4, 3, 2, 1]],
    [[1, 2, 3, 4], [3, 4, 1, 2], [2, 1, 4, 3], [4, 3, 2, 1]]
  ];
  const sudokuPuzzles = [
    [[1, 0, 0, 4], [0, 0, 1, 2], [2, 0, 4, 0], [4, 0, 0, 1]],
    [[0, 2, 0, 4], [0, 0, 1, 2], [0, 1, 0, 0], [0, 3, 2, 1]],
    [[1, 0, 0, 4], [3, 0, 1, 0], [2, 0, 0, 3], [4, 0, 0, 1]]
  ];

  let activePaper = null;
  let activeGame = null;
  let activeMode = null;
  let triggerLock = null;
  let lastTime = 0;
  let rafId = 0;
  let closing = false;
  let closeTimer = 0;
  let contentTimer = 0;
  let mismatchTimer = 0;
  let footstepTime = 0;
  let puzzleDragSlot = null;
  let puzzleDragPointerId = null;
  let puzzleDragStart = null;
  let puzzleDragMoved = false;
  let suppressedPuzzleClickSlot = null;
  let puzzleClickTimer = 0;

  function setStatus(message) {
    statusDisplay.textContent = message;
  }

  function countSudokuSolutions(grid, limit = 2) {
    const board = grid.map((row) => row.slice());
    function canPlace(row, column, value) {
      if (board[row].includes(value)) return false;
      if (board.some((line) => line[column] === value)) return false;
      const boxRow = Math.floor(row / 2) * 2;
      const boxColumn = Math.floor(column / 2) * 2;
      for (let r = boxRow; r < boxRow + 2; r += 1) {
        for (let c = boxColumn; c < boxColumn + 2; c += 1) {
          if (board[r][c] === value) return false;
        }
      }
      return true;
    }
    function search() {
      for (let row = 0; row < 4; row += 1) {
        for (let column = 0; column < 4; column += 1) {
          if (board[row][column] !== 0) continue;
          let solutions = 0;
          for (let value = 1; value <= 4; value += 1) {
            if (!canPlace(row, column, value)) continue;
            board[row][column] = value;
            solutions += search();
            board[row][column] = 0;
            if (solutions >= limit) return solutions;
          }
          return solutions;
        }
      }
      return 1;
    }
    return search();
  }

  function isValidSudokuSolution(grid) {
    const target = "1,2,3,4";
    const validGroup = (values) => [...values].sort().join(",") === target;
    if (!grid.every(validGroup)) return false;
    for (let column = 0; column < 4; column += 1) {
      if (!validGroup(grid.map((row) => row[column]))) return false;
    }
    for (let boxRow = 0; boxRow < 4; boxRow += 2) {
      for (let boxColumn = 0; boxColumn < 4; boxColumn += 2) {
        const values = [];
        for (let row = boxRow; row < boxRow + 2; row += 1) {
          for (let column = boxColumn; column < boxColumn + 2; column += 1) values.push(grid[row][column]);
        }
        if (!validGroup(values)) return false;
      }
    }
    return true;
  }

  function validateSudokuPuzzles() {
    sudokuPuzzles.forEach((puzzle, index) => {
      const solution = sudokuSolutions[index];
      const clueCount = puzzle.flat().filter(Boolean).length;
      if (clueCount < 8 || clueCount > 10 || !isValidSudokuSolution(solution) || countSudokuSolutions(puzzle) !== 1) {
        throw new Error(`Sudoku puzzle ${index + 1} must have 8–10 clues and exactly one valid solution.`);
      }
      if (puzzle.some((row, rowIndex) => row.some((value, columnIndex) => value && value !== solution[rowIndex][columnIndex]))) {
        throw new Error(`Sudoku puzzle ${index + 1} contains a clue that disagrees with its solution.`);
      }
      if (puzzle.every((row, rowIndex) => row.every((value, columnIndex) => value === solution[rowIndex][columnIndex]))) {
        throw new Error(`Sudoku puzzle ${index + 1} must not start solved.`);
      }
    });
  }

  function validateMiniGames() {
    const pairCounts = new Map();
    memoryCards.forEach((card) => pairCounts.set(card, (pairCounts.get(card) || 0) + 1));
    if ([...pairCounts.values()].some((count) => count !== 2)) {
      throw new Error("Every memory-game symbol must have exactly one matching card.");
    }

    if (startingJigsawPieces.length !== 6 || new Set(startingJigsawPieces).size !== 6 ||
        startingJigsawPieces.some((piece) => piece < 0 || piece > 5) ||
        startingJigsawPieces.every((piece, index) => piece === index)) {
      throw new Error("The jigsaw must start scrambled and contain every piece exactly once.");
    }

    const open = new Set(["0,0"]);
    const queue = [{ x: 0, y: 0 }];
    const directions = [[0, -1], [1, 0], [0, 1], [-1, 0]];
    for (let index = 0; index < queue.length; index += 1) {
      const current = queue[index];
      directions.forEach(([dx, dy]) => {
        const next = { x: current.x + dx, y: current.y + dy };
        const key = `${next.x},${next.y}`;
        if (mazePath.has(key) && !open.has(key)) {
          open.add(key);
          queue.push(next);
        }
      });
    }
    if (!mazePath.has(`${mazeGoal.x},${mazeGoal.y}`) || !open.has(`${mazeGoal.x},${mazeGoal.y}`)) {
      throw new Error("The butterfly maze must have an open route from start to flower.");
    }
  }

  function loadProgress() {
    try {
      const saved = JSON.parse(localStorage.getItem(progressKey) || "[]");
      if (!Array.isArray(saved)) throw new TypeError("Saved paper progress must be a list.");
      world.papers.forEach((paper) => {
        if (!saved.includes(paper.id)) return;
        foundPapers.add(paper.id);
        paperStates.get(paper.id).status = "viewed";
      });
    } catch (error) {
      setStatus("Saved progress could not be read. You can still play and restart normally.");
      console.warn("Unable to read game progress:", error);
    }
  }

  function saveProgress() {
    try {
      localStorage.setItem(progressKey, JSON.stringify([...foundPapers]));
    } catch (error) {
      setStatus("Progress is saved for this visit, but browser storage is unavailable.");
      console.warn("Unable to save game progress:", error);
    }
  }

  function updateCounter() {
    countDisplay.textContent = `Papers ${foundPapers.size}/5`;
    countDisplay.classList.remove("is-flipping");
    void countDisplay.offsetWidth;
    countDisplay.classList.add("is-flipping");
  }

  function updateSummaries() {
    world.papers.forEach((paper) => {
      const item = summaryList.querySelector(`[data-paper-summary="${paper.number}"]`);
      const summary = item?.querySelector("span");
      if (summary) summary.textContent = foundPapers.has(paper.id) ? paper.summary : "Not collected yet";
      if (item) item.classList.toggle("is-collected", foundPapers.has(paper.id));
    });
  }

  function clearInputs() {
    keys.clear();
    pointerDirections.clear();
    player.vx = 0;
    player.vy = 0;
    player.moving = false;
    footstepTime = 0;
  }

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, (character) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      "\"": "&quot;",
      "'": "&#39;"
    })[character]);
  }

  function paperTextMarkup(paper) {
    return paper.text.split(/\n\n+/).map((part) => {
      const colon = part.indexOf(": ");
      if (colon > 0) {
        return `<p><strong>${escapeHtml(part.slice(0, colon + 1))}</strong>${escapeHtml(part.slice(colon + 1))}</p>`;
      }
      return `<p>${escapeHtml(part)}</p>`;
    }).join("");
  }

  function githubProfileMarkup() {
    return `<a class="paper-github-link" href="https://github.com/Fidan1603" target="_blank" rel="noopener noreferrer">
      <svg aria-hidden="true" viewBox="0 0 24 24" focusable="false"><path d="M12 .9a11.1 11.1 0 0 0-3.51 21.63c.56.1.76-.24.76-.54v-2.1c-3.1.68-3.76-1.31-3.76-1.31-.51-1.3-1.24-1.65-1.24-1.65-1.01-.7.08-.69.08-.69 1.12.08 1.71 1.15 1.71 1.15 1 1.7 2.62 1.21 3.26.92.1-.72.39-1.21.71-1.49-2.48-.28-5.09-1.24-5.09-5.52 0-1.22.44-2.22 1.15-3-.12-.29-.5-1.43.11-2.97 0 0 .94-.3 3.05 1.15a10.6 10.6 0 0 1 5.55 0c2.11-1.45 3.05-1.15 3.05-1.15.61 1.54.23 2.68.11 2.97.72.78 1.15 1.78 1.15 3 0 4.29-2.61 5.23-5.1 5.51.4.35.76 1.02.76 2.06v3.12c0 .3.2.65.77.54A11.1 11.1 0 0 0 12 .9Z"/></svg>
      GitHub Profile
    </a>`;
  }

  function renderNote(paper) {
    const finalPaper = paper.number === 5;
    dialogContent.innerHTML = `
      <div class="paper-content">
        <p class="paper-number-label">${escapeHtml(paper.label)}</p>
        <h2 id="dialog-title" tabindex="-1">${finalPaper ? "Let's Connect" : "A note unfolds"}</h2>
        <div class="paper-copy">${paperTextMarkup(paper)}</div>
        ${finalPaper ? `<div class="final-paper-details">${githubProfileMarkup()}${bouquetMarkup}
          <p class="congratulations">Congratulations! You've discovered all five pieces of my story. Thank you for exploring my resume!</p>
          <a class="button button-ink cv-download" href="assets/cv.pdf" download>Download my CV</a>
        </div>` : ""}
      </div>`;
  }

  function modalTitle(paper, title, instruction) {
    return `<section class="mini-game" data-mini-game="${paper.number}">
      <p class="paper-number-label">${escapeHtml(paper.label)}</p>
      <h2 id="dialog-title">${escapeHtml(title)}</h2>
      <p class="mini-game-instruction">${escapeHtml(instruction)}</p>
      <div class="mini-game-body">`;
  }

  function openPaper(paper) {
    if (dialog.open || closing || paperStates.get(paper.id).status === "viewed") return;
    sound.stopAll();
    activePaper = paper;
    const record = paperStates.get(paper.id);
    activeGame = record.game;
    clearInputs();
    if (record.status === "solved") {
      activeMode = "result";
      renderResult(paper, activeGame);
    } else {
      record.status = "game";
      activeMode = "game";
      if (!activeGame) {
        activeGame = createGame(paper);
        record.game = activeGame;
      }
      renderGame(paper, activeGame);
    }
    dialog.classList.remove("is-closing");
    dialog.showModal();
    closeButton.focus({ preventScroll: true });
    sound.play("paper-touch");
  }

  function closeModal() {
    if (!dialog.open || closing) return;
    closing = true;
    sound.stopAll();
    clearInputs();
    window.clearTimeout(mismatchTimer);
    mismatchTimer = 0;
    if (activeGame?.kind === "memory" && activeGame.locked) {
      activeGame.openCards = [];
      activeGame.locked = false;
    }
    dialog.classList.add("is-closing");
    closeTimer = window.setTimeout(() => {
      if (dialog.open) dialog.close();
    }, 180);
  }

  function onDialogClosed() {
    window.clearTimeout(closeTimer);
    window.clearTimeout(mismatchTimer);
    window.clearTimeout(contentTimer);
    const closedPaper = activePaper;
    activePaper = null;
    activeGame = null;
    activeMode = null;
    puzzleDragSlot = null;
    puzzleDragPointerId = null;
    puzzleDragStart = null;
    puzzleDragMoved = false;
    suppressedPuzzleClickSlot = null;
    window.clearTimeout(puzzleClickTimer);
    puzzleClickTimer = 0;
    closing = false;
    dialog.classList.remove("is-closing");
    dialogContent.classList.remove("is-switching");
    clearInputs();
    sound.stopAll();
    if (closedPaper) {
      const viewed = paperStates.get(closedPaper.id).status === "viewed";
      setStatus(viewed ? `Paper ${closedPaper.number} read.` : `Paper ${closedPaper.number} is ready whenever you are.`);
    }
    canvas.focus({ preventScroll: true });
  }

  function viewPaper() {
    if (!activePaper || activeMode !== "result") return;
    const paper = activePaper;
    const record = paperStates.get(paper.id);
    record.status = "viewed";
    foundPapers.add(paper.id);
    saveProgress();
    updateCounter();
    updateSummaries();
    if (foundPapers.size === world.papers.length) {
      setStatus("Congratulations! You've discovered all five pieces of my story.");
      sound.play("final-paper");
    } else {
      setStatus(`Paper ${paper.number} collected. Find paper ${foundPapers.size + 1}.`);
      sound.play("paper-open");
    }
    activeMode = "note";
    dialogContent.classList.add("is-switching");
    window.clearTimeout(contentTimer);
    contentTimer = window.setTimeout(() => {
      if (!dialog.open || activePaper !== paper || activeMode !== "note") return;
      renderNote(paper);
      dialogContent.classList.remove("is-switching");
      dialogContent.querySelector("#dialog-title")?.focus({ preventScroll: true });
    }, 180);
  }

  function setGameResult(paper, message) {
    const record = paperStates.get(paper.id);
    if (!record || record.status === "solved" || record.status === "viewed") return;
    record.status = "solved";
    record.game.resultMessage = message;
    activeGame = record.game;
    activeMode = "result";
    clearInputs();
    sound.play("solve");
    renderResult(paper, activeGame);
    dialogContent.querySelector("[data-action='see-paper']")?.focus({ preventScroll: true });
  }

  function formatTime(milliseconds) {
    const seconds = Math.max(0, Math.floor(milliseconds / 1000));
    const minutes = Math.floor(seconds / 60);
    return `${minutes}:${String(seconds % 60).padStart(2, "0")}`;
  }

  function renderSudokuBoard(game, readOnly = false) {
    const conflicts = getSudokuConflicts(game.grid);
    const cells = [];
    for (let row = 0; row < 4; row += 1) {
      for (let column = 0; column < 4; column += 1) {
        const key = `${row},${column}`;
        const value = game.grid[row][column];
        const given = game.givens[row][column] !== 0;
        const conflict = conflicts.has(key);
        const selected = game.selected.row === row && game.selected.column === column;
        const label = `Row ${row + 1}, column ${column + 1}, ${value ? `digit ${value}` : "empty"}${given ? ", given" : ""}${conflict ? ", conflict: repeated digit" : ""}`;
        cells.push(`<${readOnly ? "div" : "button"} class="sudoku-cell${given ? " is-given" : " is-player"}${selected && !readOnly ? " is-selected" : ""}${conflict ? " is-conflict" : ""}"${readOnly ? "" : ` type="button" data-sudoku-cell="${key}" aria-label="${label}" aria-pressed="${selected}"`}${readOnly ? ` aria-label="${label}"` : ""}>
          <span>${value || ""}</span><small class="sudoku-conflict-marker" aria-hidden="true"${conflict ? "" : " hidden"}>!</small>
        </${readOnly ? "div" : "button"}>`);
      }
    }
    return cells.join("");
  }

  function getSudokuConflicts(grid) {
    const conflicts = new Set();
    for (let row = 0; row < 4; row += 1) {
      for (let column = 0; column < 4; column += 1) {
        const value = grid[row][column];
        if (!value) continue;
        for (let index = 0; index < 4; index += 1) {
          if (index !== column && grid[row][index] === value) {
            conflicts.add(`${row},${column}`);
            conflicts.add(`${row},${index}`);
          }
          if (index !== row && grid[index][column] === value) {
            conflicts.add(`${row},${column}`);
            conflicts.add(`${index},${column}`);
          }
        }
        const boxRow = Math.floor(row / 2) * 2;
        const boxColumn = Math.floor(column / 2) * 2;
        for (let otherRow = boxRow; otherRow < boxRow + 2; otherRow += 1) {
          for (let otherColumn = boxColumn; otherColumn < boxColumn + 2; otherColumn += 1) {
            if ((otherRow !== row || otherColumn !== column) && grid[otherRow][otherColumn] === value) {
              conflicts.add(`${row},${column}`);
              conflicts.add(`${otherRow},${otherColumn}`);
            }
          }
        }
      }
    }
    return conflicts;
  }

  function renderSudoku(paper, game) {
    dialogContent.innerHTML = `${modalTitle(paper, "Easy 4×4 Sudoku", "Fill every row, column, and 2 × 2 box with 1–4. Select a cell, then choose a number.")}<div class="sudoku-game">
      <div class="sudoku-board" role="grid" aria-label="4 by 4 Sudoku board">${renderSudokuBoard(game)}</div>
      <div class="sudoku-keypad" role="group" aria-label="Choose a number">
        ${[1, 2, 3, 4].map((number) => `<button type="button" data-sudoku-value="${number}" aria-label="Enter ${number}">${number}</button>`).join("")}
        <button type="button" data-sudoku-erase>Erase</button>
      </div>
      <p class="sudoku-moves">Moves: <strong data-sudoku-moves>${game.moves}</strong></p>
      <p class="sudoku-feedback" role="status" aria-live="polite">${game.feedback || ""}</p>
      <button type="button" class="puzzle-reset" data-action="reset-game">Reset puzzle</button>
    </div></div></section>`;
  }

  function renderMemoryBoard(game) {
    return game.cards.map((name, index) => {
      const shown = game.matched.has(index) || game.openCards.includes(index);
      const classes = ["memory-card"];
      if (shown) classes.push("is-flipped");
      if (game.matched.has(index)) classes.push("is-matched");
      const face = `<span class="memory-card-inner"><span class="memory-card-back" aria-hidden="true">?</span><span class="memory-card-front" aria-hidden="true">${icons[name]}</span></span>`;
      return `<button class="${classes.join(" ")}" type="button" data-memory-card="${index}" data-pair="${name}" aria-label="${shown ? `${name} card` : `Face-down card ${index + 1}`}">${face}</button>`;
    }).join("");
  }

  function renderMemoryResultBoard(game) {
    const cardNumbers = new Map();
    const cards = game.cards.map((name) => {
      const cardNumber = (cardNumbers.get(name) || 0) + 1;
      cardNumbers.set(name, cardNumber);
      const label = `${name[0].toUpperCase()}${name.slice(1)} matched card ${cardNumber} of 2`;
      return `<div class="memory-result-card" role="listitem" aria-label="${label}">${icons[name]}</div>`;
    }).join("");
    return `<div class="memory-result-board" role="list" aria-label="Completed memory board">${cards}</div>`;
  }

  function renderMemory(paper, game) {
    dialogContent.innerHTML = `${modalTitle(paper, "Match the tools", "Turn over the three matching pairs: a book, a flower, and a computer.")}<p class="moves-count">Moves: <strong data-moves>${game.moves}</strong></p>
      <div class="memory-grid">${renderMemoryBoard(game)}</div>
      <button type="button" class="puzzle-reset" data-action="reset-game">Restart memory game</button>
    </div></section>`;
  }

  function renderMazeBoard(game, result = false) {
    const cells = [];
    const route = new Map();
    game.path.forEach((position, index) => route.set(`${position.x},${position.y}`, index + 1));
    for (let y = 0; y < 7; y += 1) {
      for (let x = 0; x < 7; x += 1) {
        const key = `${x},${y}`;
        const open = mazePath.has(key);
        const step = route.get(key);
        const isCurrent = !result && game.x === x && game.y === y;
        const goal = x === mazeGoal.x && y === mazeGoal.y;
        const accessibleName = isCurrent
          ? ` aria-label="Butterfly at column ${x + 1}, row ${y + 1}"`
          : goal ? ' aria-label="Flower at the exit"' : "";
        cells.push(`<div class="maze-cell ${open ? "maze-path" : "maze-hedge"}${result && step ? " is-result-route" : ""}${isCurrent ? " is-current" : ""}${result && goal ? " is-result-goal" : ""}" data-maze-cell="${key}"${open ? ` role="gridcell"${accessibleName}` : ' aria-hidden="true"'}>
          ${result && step ? `<span class="maze-route-number" aria-hidden="true">${step}</span>` : ""}
          ${isCurrent ? '<span class="butterfly" aria-label="Butterfly"></span>' : ""}
          ${goal ? '<span class="maze-flower" aria-hidden="true"><i></i></span>' : ""}
        </div>`);
      }
    }
    return cells.join("");
  }

  function renderMaze(paper, game) {
    dialogContent.innerHTML = `${modalTitle(paper, "Guide the butterfly", "Move through the hedge maze to reach the flower.")}<div class="maze-layout">
      <div id="maze-board" class="maze-board" role="grid" aria-label="Seven by seven hedge maze" tabindex="0">${renderMazeBoard(game)}</div>
      <div class="maze-controls" role="group" aria-label="Maze movement controls">
        <button type="button" data-maze-move="up" aria-label="Move up">↑</button><button type="button" data-maze-move="left" aria-label="Move left">←</button><button type="button" data-maze-move="right" aria-label="Move right">→</button><button type="button" data-maze-move="down" aria-label="Move down">↓</button>
      </div>
    </div>
    <p class="moves-count">Steps: <strong>${game.steps}</strong></p>
    <button type="button" class="puzzle-reset" data-action="reset-game">Restart maze</button>
    </div></section>`;
  }

  function puzzlePieceSvg(piece) {
    const x = (piece % 3) * 80;
    const y = Math.floor(piece / 3) * 70;
    return `<svg viewBox="${x} ${y} 80 70" role="img" aria-label="Part of the dog picture">${dogPicture}</svg>`;
  }

  function renderPuzzleBoard(game) {
    const board = dialogContent.querySelector(".jigsaw-grid");
    if (!board) return;
    board.innerHTML = game.pieces.map((piece, slot) => `
      <button type="button" class="jigsaw-piece${game.selected === slot ? " is-selected" : ""}" data-puzzle-slot="${slot}" aria-label="Dog picture piece ${piece + 1}, position ${slot + 1}">
        ${puzzlePieceSvg(piece)}
      </button>`).join("");
  }

  function renderJigsaw(paper, game) {
    dialogContent.innerHTML = `${modalTitle(paper, "Put the picture together", "Select two pieces to swap, or drag one piece onto another.")}<div class="jigsaw-grid" role="group" aria-label="Six dog picture pieces"></div>
      <p class="moves-count">Swaps: <strong data-swaps>${game.swaps}</strong></p>
      <button type="button" class="puzzle-reset" data-action="reset-game">Restart picture</button>
    </div></section>`;
    renderPuzzleBoard(game);
  }

  function renderCodePuzzle(paper, game) {
    dialogContent.innerHTML = `${modalTitle(paper, "A tiny code question", "What will this Python code print?")}
      <pre class="code-sample"><code>name = "Ada"
print("Hi " + name)</code></pre>
      <div class="code-answers" role="group" aria-label="Choose the program output">
        <button type="button" data-code-answer="Hi Ada">Hi Ada</button>
        <button type="button" data-code-answer="Hi name">Hi name</button>
        <button type="button" data-code-answer="Ada">Ada</button>
      </div>
      <p class="code-feedback" role="status" aria-live="polite">${escapeHtml(game.feedback || "")}</p>
      <button type="button" class="hint-button" data-action="show-hint">Hint</button>
      <p class="code-hint" hidden>A variable is a name that holds a value. The print instruction displays the text it is given.</p>
      <button type="button" class="puzzle-reset" data-action="reset-game">Reset challenge</button>
      </div></section>`;
  }

  function renderGame(paper, game) {
    if (game.kind === "sudoku") renderSudoku(paper, game);
    else if (game.kind === "memory") renderMemory(paper, game);
    else if (game.kind === "maze") renderMaze(paper, game);
    else if (game.kind === "jigsaw") renderJigsaw(paper, game);
    else renderCodePuzzle(paper, game);
  }

  function createGame(paper) {
    const now = performance.now();
    if (paper.number === 1) {
      const puzzleIndex = Math.floor(Math.random() * sudokuPuzzles.length);
      const givens = sudokuPuzzles[puzzleIndex].map((row) => row.slice());
      return {
        kind: "sudoku",
        puzzleIndex,
        givens,
        grid: givens.map((row) => row.slice()),
        solution: sudokuSolutions[puzzleIndex].map((row) => row.slice()),
        selected: { row: 0, column: 0 },
        moves: 0,
        startedAt: now,
        elapsedMs: 0,
        feedback: ""
      };
    }
    if (paper.number === 2) {
      return { kind: "memory", cards: memoryCards.slice(), moves: 0, openCards: [], matched: new Set(), locked: false };
    }
    if (paper.number === 3) return { kind: "maze", x: 0, y: 0, steps: 0, path: [{ x: 0, y: 0 }] };
    if (paper.number === 4) return { kind: "jigsaw", pieces: startingJigsawPieces.slice(), selected: null, swaps: 0 };
    return { kind: "python", selectedAnswer: "", feedback: "" };
  }

  function renderResult(paper, game) {
    let resultMarkup = "";
    if (game.kind === "sudoku") {
      resultMarkup = `<p class="result-metric">Moves: <strong>${game.moves}</strong> <span>/</span> Time: <strong>${formatTime(game.elapsedMs)}</strong></p>
        <div class="sudoku-board sudoku-result-board" role="grid" aria-label="Completed 4 by 4 Sudoku board">${renderSudokuBoard(game, true)}</div>`;
    } else if (game.kind === "memory") {
      resultMarkup = `<p class="result-metric">Final moves: <strong>${game.moves}</strong></p>${renderMemoryResultBoard(game)}`;
    } else if (game.kind === "maze") {
      resultMarkup = `<p class="result-metric">Steps: <strong>${game.steps}</strong></p><div class="maze-result-board" role="img" aria-label="Complete hedge maze with the butterfly's route marked from the start to the flower">${renderMazeBoard(game, true)}</div>`;
    } else if (game.kind === "jigsaw") {
      resultMarkup = `<p class="result-metric">Swaps: <strong>${game.swaps}</strong></p><svg class="dog-result-picture" viewBox="0 0 240 145" role="img" aria-label="Completed blocky dog picture">${dogPicture}</svg>`;
    } else {
      resultMarkup = `<pre class="code-sample result-code"><code>name = "Ada"
print("Hi " + name)</code></pre>
        <p><strong>Your answer:</strong> ${escapeHtml(game.selectedAnswer)}</p>
        <p><strong>Program output:</strong> Hi Ada</p>
        <p><strong>Why:</strong> The variable name stores "Ada", so the printed text is "Hi Ada".</p>`;
    }
    dialogContent.innerHTML = `<section class="game-success" role="status" aria-live="polite" aria-atomic="true">
      <p class="paper-number-label">${escapeHtml(paper.label)}</p>
      <h2 id="dialog-title">You did it!</h2>
      ${game.resultMessage ? `<p class="success-extra">${escapeHtml(game.resultMessage)}</p>` : ""}
      <div class="game-result-content">${resultMarkup}</div>
      <button type="button" class="see-paper-button" data-action="see-paper">See the paper</button>
    </section>`;
  }

  function isFullSudoku(grid) {
    return grid.every((row) => row.every((value) => value >= 1 && value <= 4));
  }

  function refreshSudokuBoard(game, focusCell = false) {
    const board = dialogContent.querySelector(".sudoku-board");
    if (!board) return;
    board.innerHTML = renderSudokuBoard(game);
    dialogContent.querySelector("[data-sudoku-moves]").textContent = String(game.moves);
    if (focusCell) {
      dialogContent.querySelector(`[data-sudoku-cell="${game.selected.row},${game.selected.column}"]`)?.focus({ preventScroll: true });
    }
  }

  function applySudokuValue(value) {
    if (activeMode !== "game" || activeGame?.kind !== "sudoku") return;
    const { row, column } = activeGame.selected;
    if (activeGame.givens[row][column]) {
      activeGame.feedback = "Given cells are locked.";
      dialogContent.querySelector(".sudoku-feedback").textContent = activeGame.feedback;
      sound.play("conflict");
      return;
    }
    const nextValue = value === 0 ? 0 : value;
    if (activeGame.grid[row][column] === nextValue) return;
    activeGame.grid[row][column] = nextValue;
    activeGame.moves += 1;
    activeGame.feedback = "";
    const conflicts = getSudokuConflicts(activeGame.grid);
    refreshSudokuBoard(activeGame, true);
    dialogContent.querySelector(".sudoku-feedback").textContent = "";
    if (conflicts.size) sound.play("conflict");
    else sound.play(value === 0 ? "cell-select" : "digit-place");
    if (isFullSudoku(activeGame.grid) && conflicts.size === 0 && isValidSudokuSolution(activeGame.grid)) {
      activeGame.elapsedMs = performance.now() - activeGame.startedAt;
      setGameResult(activePaper, "Every row, column, and 2 × 2 box is complete.");
    }
  }

  function moveSudokuSelection(key) {
    const game = activeGame;
    if (activeMode !== "game" || game?.kind !== "sudoku") return false;
    const delta = {
      ArrowUp: [-1, 0],
      ArrowDown: [1, 0],
      ArrowLeft: [0, -1],
      ArrowRight: [0, 1]
    }[key];
    if (!delta) return false;
    game.selected.row = Math.max(0, Math.min(3, game.selected.row + delta[0]));
    game.selected.column = Math.max(0, Math.min(3, game.selected.column + delta[1]));
    game.feedback = "";
    sound.play("cell-select");
    refreshSudokuBoard(game, true);
    dialogContent.querySelector(".sudoku-feedback").textContent = "";
    return true;
  }

  function selectSudokuCell(row, column) {
    if (activeMode !== "game" || activeGame?.kind !== "sudoku") return;
    activeGame.selected = { row, column };
    activeGame.feedback = "";
    sound.play("cell-select");
    refreshSudokuBoard(activeGame, true);
    dialogContent.querySelector(".sudoku-feedback").textContent = "";
  }

  function resetActiveGame() {
    if (!activePaper || activeMode !== "game") return;
    window.clearTimeout(mismatchTimer);
    mismatchTimer = 0;
    const freshGame = createGame(activePaper);
    if (freshGame.kind === "sudoku") {
      freshGame.puzzleIndex = activeGame.puzzleIndex;
      freshGame.givens = activeGame.givens.map((row) => row.slice());
      freshGame.solution = activeGame.solution.map((row) => row.slice());
      freshGame.grid = freshGame.givens.map((row) => row.slice());
    }
    paperStates.get(activePaper.id).game = freshGame;
    activeGame = freshGame;
    renderGame(activePaper, activeGame);
    dialogContent.querySelector(".sudoku-board [data-sudoku-cell]")?.focus({ preventScroll: true });
    dialogContent.querySelector("#maze-board")?.focus({ preventScroll: true });
  }

  function showMemoryCard(button) {
    if (!activeGame || activeGame.locked) return;
    const index = Number(button.dataset.memoryCard);
    if (activeGame.matched.has(index) || activeGame.openCards.includes(index)) return;
    activeGame.openCards.push(index);
    button.classList.add("is-flipped");
    button.setAttribute("aria-label", `${button.dataset.pair} card`);
    sound.play("card-flip");
    if (activeGame.openCards.length < 2) return;
    activeGame.moves += 1;
    dialogContent.querySelector("[data-moves]").textContent = String(activeGame.moves);
    const [first, second] = activeGame.openCards;
    const firstButton = dialogContent.querySelector(`[data-memory-card="${first}"]`);
    const secondButton = dialogContent.querySelector(`[data-memory-card="${second}"]`);
    if (firstButton.dataset.pair === secondButton.dataset.pair) {
      activeGame.matched.add(first);
      activeGame.matched.add(second);
      firstButton.classList.add("is-matched");
      secondButton.classList.add("is-matched");
      firstButton.setAttribute("aria-label", `Matched ${firstButton.dataset.pair} card`);
      secondButton.setAttribute("aria-label", `Matched ${secondButton.dataset.pair} card`);
      activeGame.openCards = [];
      sound.play("match");
      if (activeGame.matched.size === 6) setGameResult(activePaper, `You matched all three pairs in ${activeGame.moves} moves.`);
      return;
    }
    sound.play("mismatch");
    activeGame.locked = true;
    mismatchTimer = window.setTimeout(() => {
      [firstButton, secondButton].forEach((card, cardIndex) => {
        card.classList.remove("is-flipped");
        card.setAttribute("aria-label", `Face-down card ${cardIndex === 0 ? first + 1 : second + 1}`);
      });
      activeGame.openCards = [];
      activeGame.locked = false;
      mismatchTimer = 0;
    }, 700);
  }

  function moveMaze(direction) {
    if (activeMode !== "game" || activeGame?.kind !== "maze") return;
    const delta = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[direction];
    if (!delta) return;
    const next = { x: activeGame.x + delta[0], y: activeGame.y + delta[1] };
    if (!mazePath.has(`${next.x},${next.y}`)) {
      sound.play("maze-bump");
      return;
    }
    activeGame.x = next.x;
    activeGame.y = next.y;
    activeGame.steps += 1;
    activeGame.path.push(next);
    sound.play("maze-step");
    const board = dialogContent.querySelector("#maze-board");
    if (board) board.innerHTML = renderMazeBoard(activeGame);
    if (next.x === mazeGoal.x && next.y === mazeGoal.y) setGameResult(activePaper, "You guided the butterfly to the flower.");
  }

  function swapPuzzlePieces(first, second) {
    if (first === second) return;
    [activeGame.pieces[first], activeGame.pieces[second]] = [activeGame.pieces[second], activeGame.pieces[first]];
    activeGame.selected = null;
    activeGame.swaps += 1;
    sound.play("jigsaw-snap");
    renderPuzzleBoard(activeGame);
    dialogContent.querySelector("[data-swaps]").textContent = String(activeGame.swaps);
    if (activeGame.pieces.every((piece, slot) => piece === slot)) {
      setGameResult(activePaper, "The six pieces now make one complete dog picture.");
    }
  }

  function selectOrSwapPiece(slot) {
    if (activeGame.selected === null) {
      activeGame.selected = slot;
      sound.play("jigsaw-pick");
      renderPuzzleBoard(activeGame);
    } else if (activeGame.selected === slot) {
      activeGame.selected = null;
      renderPuzzleBoard(activeGame);
    } else {
      swapPuzzlePieces(activeGame.selected, slot);
    }
  }

  function answerCodeQuestion(answer) {
    if (activeMode !== "game" || activeGame?.kind !== "python") return;
    activeGame.selectedAnswer = answer;
    sound.play("answer-select");
    if (answer === "Hi Ada") {
      sound.play("answer-correct");
      setGameResult(activePaper, "The variable name stores the text Ada.");
    } else {
      activeGame.feedback = "Try again. Check what is stored in name.";
      dialogContent.querySelector(".code-feedback").textContent = activeGame.feedback;
      sound.play("answer-wrong");
    }
  }

  function onDialogClick(event) {
    if (event.target === dialog) {
      closeModal();
      return;
    }
    if (event.target.closest(".dialog-close")) {
      closeModal();
      return;
    }
    const action = event.target.closest("[data-action]")?.dataset.action;
    if (action === "see-paper") {
      viewPaper();
      return;
    }
    if (action === "reset-game") {
      resetActiveGame();
      return;
    }
    const sudokuCell = event.target.closest("[data-sudoku-cell]");
    if (sudokuCell) {
      const [row, column] = sudokuCell.dataset.sudokuCell.split(",").map(Number);
      selectSudokuCell(row, column);
      return;
    }
    const sudokuValue = event.target.closest("[data-sudoku-value]");
    if (sudokuValue) {
      applySudokuValue(Number(sudokuValue.dataset.sudokuValue));
      return;
    }
    if (event.target.closest("[data-sudoku-erase]")) {
      applySudokuValue(0);
      return;
    }
    if (action === "show-hint") {
      const hint = dialogContent.querySelector(".code-hint");
      if (hint) hint.hidden = false;
      return;
    }
    const card = event.target.closest("[data-memory-card]");
    if (card && activeGame?.kind === "memory") {
      showMemoryCard(card);
      return;
    }
    const mazeButton = event.target.closest("[data-maze-move]");
    if (mazeButton) {
      moveMaze(mazeButton.dataset.mazeMove);
      return;
    }
    const puzzleButton = event.target.closest("[data-puzzle-slot]");
    if (puzzleButton && activeGame?.kind === "jigsaw") {
      const slot = Number(puzzleButton.dataset.puzzleSlot);
      if (event.detail > 0 && suppressedPuzzleClickSlot === slot) {
        suppressedPuzzleClickSlot = null;
        window.clearTimeout(puzzleClickTimer);
        return;
      }
      selectOrSwapPiece(slot);
      return;
    }
    const answer = event.target.closest("[data-code-answer]");
    if (answer) answerCodeQuestion(answer.dataset.codeAnswer);
  }

  dialog.addEventListener("cancel", (event) => {
    event.preventDefault();
    closeModal();
  });
  dialog.addEventListener("close", onDialogClosed);
  dialog.addEventListener("click", onDialogClick);
  closeButton.addEventListener("click", closeModal);
  dialog.addEventListener("pointerdown", (event) => {
    sound.unlock();
    if (event.target === dialog) {
      closeModal();
      return;
    }
    const piece = event.target.closest("[data-puzzle-slot]");
    if (!piece || activeGame?.kind !== "jigsaw" || activeMode !== "game") return;
    puzzleDragSlot = Number(piece.dataset.puzzleSlot);
    puzzleDragPointerId = event.pointerId;
    puzzleDragStart = { x: event.clientX, y: event.clientY };
    puzzleDragMoved = false;
    piece.classList.add("is-dragging");
    if (piece.setPointerCapture) piece.setPointerCapture(event.pointerId);
  });
  dialog.addEventListener("pointermove", (event) => {
    if (event.pointerId !== puzzleDragPointerId || !puzzleDragStart) return;
    puzzleDragMoved = puzzleDragMoved || Math.hypot(event.clientX - puzzleDragStart.x, event.clientY - puzzleDragStart.y) > 8;
  });
  dialog.addEventListener("pointerup", (event) => {
    if (puzzleDragSlot === null) return;
    const source = puzzleDragSlot;
    const wasDragged = puzzleDragMoved;
    puzzleDragSlot = null;
    puzzleDragPointerId = null;
    puzzleDragStart = null;
    puzzleDragMoved = false;
    dialogContent.querySelectorAll(".is-dragging").forEach((piece) => piece.classList.remove("is-dragging"));
    const target = document.elementFromPoint(event.clientX, event.clientY)?.closest("[data-puzzle-slot]");
    if (!target || activeGame?.kind !== "jigsaw" || activeMode !== "game") return;
    const destination = Number(target.dataset.puzzleSlot);
    if (wasDragged && destination !== source) {
      swapPuzzlePieces(source, destination);
      suppressedPuzzleClickSlot = destination;
      window.clearTimeout(puzzleClickTimer);
      puzzleClickTimer = window.setTimeout(() => {
        suppressedPuzzleClickSlot = null;
        puzzleClickTimer = 0;
      }, 0);
    }
  });
  dialog.addEventListener("pointercancel", () => {
    puzzleDragSlot = null;
    puzzleDragPointerId = null;
    puzzleDragStart = null;
    puzzleDragMoved = false;
    dialogContent.querySelectorAll(".is-dragging").forEach((piece) => piece.classList.remove("is-dragging"));
  });

  function pressed(direction) {
    if ([...keys].some((key) => keyDirections[key] === direction)) return true;
    return [...pointerDirections.values()].some((value) => value === direction);
  }

  function currentDirection() {
    const x = Number(pressed("right")) - Number(pressed("left"));
    const y = Number(pressed("down")) - Number(pressed("up"));
    if (!x && !y) return { x: 0, y: 0 };
    const magnitude = Math.hypot(x, y);
    return { x: x / magnitude, y: y / magnitude };
  }

  function updatePlayer(delta) {
    const direction = currentDirection();
    const acceleration = 1 - Math.exp(-delta / 0.095);
    const maxSpeed = 138;
    player.vx += (direction.x * maxSpeed - player.vx) * acceleration;
    player.vy += (direction.y * maxSpeed - player.vy) * acceleration;
    const nextX = world.clampPosition(player.x + player.vx * delta, player.y).x;
    if (world.isBlocked(nextX, player.y)) player.vx = 0;
    else player.x = nextX;
    const nextY = world.clampPosition(player.x, player.y + player.vy * delta).y;
    if (world.isBlocked(player.x, nextY)) player.vy = 0;
    else player.y = nextY;
    const speed = Math.hypot(player.vx, player.vy);
    player.moving = speed > 5;
    if (!direction.x && !direction.y && !player.moving) {
      player.vx = 0;
      player.vy = 0;
    }
    if (player.moving) {
      player.walkTime += delta;
      footstepTime += delta;
      if (footstepTime >= 0.3) {
        footstepTime %= 0.3;
        sound.play("footstep");
      }
    } else {
      footstepTime = 0;
    }
    if (direction.x || direction.y) {
      if (Math.abs(direction.x) > Math.abs(direction.y)) player.facing = direction.x < 0 ? "left" : "right";
      else if (Math.abs(direction.y) > Math.abs(direction.x)) player.facing = direction.y < 0 ? "back" : "front";
    }
    updatePaperTrigger();
  }

  function updatePaperTrigger() {
    const paper = world.paperAt(player);
    if (!paper) {
      triggerLock = null;
      return;
    }
    if (triggerLock === paper.id) return;
    triggerLock = paper.id;
    if (paperStates.get(paper.id).status === "viewed") return;
    if (paper.number !== foundPapers.size + 1) {
      setStatus(`Find paper ${foundPapers.size + 1} first.`);
      return;
    }
    openPaper(paper);
  }

  function gameLoop(time) {
    const delta = lastTime ? Math.min((time - lastTime) / 1000, 0.05) : 0;
    lastTime = time;
    if (!document.hidden) {
      if (!dialog.open) updatePlayer(delta);
      world.drawWorld(context, player, foundPapers, time);
    }
    rafId = requestAnimationFrame(gameLoop);
  }

  function handleSudokuKey(event) {
    if (event.key.startsWith("Arrow")) {
      event.preventDefault();
      moveSudokuSelection(event.key);
      return true;
    }
    if (/^[1-4]$/.test(event.key)) {
      event.preventDefault();
      applySudokuValue(Number(event.key));
      return true;
    }
    if (["Backspace", "Delete", "0"].includes(event.key)) {
      event.preventDefault();
      applySudokuValue(0);
      return true;
    }
    return false;
  }

  document.addEventListener("keydown", (event) => {
    const key = event.key.toLowerCase();
    if (soundButton.getAttribute("aria-pressed") === "true") sound.unlock();
    if (dialog.open) {
      if (key === "escape") {
        event.preventDefault();
        closeModal();
        return;
      }
      if (activeGame?.kind === "sudoku" && activeMode === "game" && handleSudokuKey(event)) return;
      if (activeGame?.kind === "maze" && activeMode === "game" && keyDirections[key]) {
        event.preventDefault();
        moveMaze(keyDirections[key]);
      }
      return;
    }
    if (!keyDirections[key]) return;
    const gameShell = document.querySelector(".game-shell");
    const activeElement = document.activeElement;
    const gameHasFocus = activeElement === document.body || gameShell.contains(activeElement);
    if (!gameHasFocus) return;
    event.preventDefault();
    if (event.repeat) return;
    keys.add(key);
  });
  document.addEventListener("keyup", (event) => keys.delete(event.key.toLowerCase()));
  document.addEventListener("pointerdown", () => sound.unlock());

  document.querySelectorAll("[data-move]").forEach((button) => {
    const direction = button.dataset.move;
    button.addEventListener("pointerdown", (event) => {
      event.preventDefault();
      sound.unlock();
      pointerDirections.set(event.pointerId, direction);
    });
    const release = (event) => pointerDirections.delete(event.pointerId);
    button.addEventListener("pointerup", release);
    button.addEventListener("pointerleave", release);
    button.addEventListener("pointercancel", release);
    button.addEventListener("lostpointercapture", release);
    button.addEventListener("contextmenu", (event) => event.preventDefault());
  });

  window.addEventListener("blur", clearInputs);
  document.addEventListener("visibilitychange", () => {
    clearInputs();
    lastTime = 0;
  });
  canvas.addEventListener("pointerdown", () => canvas.focus({ preventScroll: true }));
  window.addEventListener("resize", () => {
    const position = world.resolvePosition(player.x, player.y);
    player.x = position.x;
    player.y = position.y;
    clearInputs();
  });

  soundButton.addEventListener("click", async () => {
    clearInputs();
    const enableSound = soundButton.getAttribute("aria-pressed") !== "true";
    try {
      await sound.setEnabled(enableSound);
      soundButton.setAttribute("aria-pressed", String(enableSound));
      soundButton.textContent = enableSound ? "Sound: on" : "Sound: off";
    } catch (error) {
      setStatus("Sound could not be enabled. The game is still playable.");
      console.warn("Unable to update game sound:", error);
    }
  });

  restartButton?.addEventListener("click", () => {
    clearInputs();
    sound.stopAll();
    window.clearTimeout(mismatchTimer);
    window.clearTimeout(contentTimer);
    paperStates.forEach((record) => {
      record.status = "untouched";
      record.game = null;
    });
    foundPapers.clear();
    triggerLock = null;
    saveProgress();
    Object.assign(player, world.startingPosition);
    const position = world.resolvePosition(player.x, player.y);
    player.x = position.x;
    player.y = position.y;
    updateCounter();
    updateSummaries();
    setStatus("Game restarted. Walk to paper 1 to begin.");
    canvas.focus({ preventScroll: true });
  });

  validateSudokuPuzzles();
  validateMiniGames();
  loadProgress();
  updateCounter();
  updateSummaries();
  world.drawWorld(context, player, foundPapers, 0);
  canvas.focus({ preventScroll: true });
  lastTime = performance.now();
  rafId = requestAnimationFrame(gameLoop);
  window.addEventListener("pagehide", () => {
    if (rafId) cancelAnimationFrame(rafId);
    clearInputs();
    sound.stopAll();
  }, { once: true });
})();
