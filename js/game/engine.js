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
  const bouquetMarkup = window.LibraryUI?.bouquetMarkup?.() || "";

  if (!canvas || !context || !dialog || !dialogContent || !world || !summaryList || !soundButton) return;

  canvas.width = world.WIDTH * world.PIXEL_RATIO;
  canvas.height = world.HEIGHT * world.PIXEL_RATIO;
  context.setTransform(world.PIXEL_RATIO, 0, 0, world.PIXEL_RATIO, 0, 0);
  context.imageSmoothingEnabled = false;

  const progressKey = "fidan-toy-yard-papers";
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
  let activePaper = null;
  let activeMode = null;
  let triggerLock = null;
  let lastTime = 0;
  let rafId = 0;
  let closing = false;
  let closeTimer = 0;
  let soundEnabled = false;
  let audioContext = null;
  let gameState = null;
  let mismatchTimer = 0;
  let puzzleDragSlot = null;
  let puzzleDragPointerId = null;
  let puzzleDragStart = null;
  let puzzleDragMoved = false;
  let suppressedPuzzleClickSlot = null;
  let puzzleClickTimer = 0;

  function setStatus(message) {
    statusDisplay.textContent = message;
  }

  function loadProgress() {
    try {
      const saved = JSON.parse(localStorage.getItem(progressKey) || "[]");
      if (!Array.isArray(saved)) throw new TypeError("Saved paper progress must be a list.");
      world.papers.forEach((paper) => {
        if (saved.includes(paper.id)) foundPapers.add(paper.id);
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

  function playTone(frequency, duration = 0.08) {
    if (!soundEnabled || !audioContext) return;
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    oscillator.type = "square";
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0.025, audioContext.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + duration);
    oscillator.connect(gain);
    gain.connect(audioContext.destination);
    oscillator.start();
    oscillator.stop(audioContext.currentTime + duration);
  }

  function clearInputs() {
    keys.clear();
    pointerDirections.clear();
    player.vx = 0;
    player.vy = 0;
    player.moving = false;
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
        <h2 id="dialog-title">${finalPaper ? "Let's Connect" : "A note unfolds"}</h2>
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

  function openModal(paper, mode) {
    if (dialog.open || closing || foundPapers.has(paper.id)) return;
    activePaper = paper;
    activeMode = mode;
    gameState = null;
    clearInputs();
    if (mode === "note") {
      renderNote(paper);
    } else {
      renderMiniGame(paper);
    }
    dialog.classList.remove("is-closing");
    dialog.showModal();
    closeButton.focus({ preventScroll: true });
  }

  function closeModal() {
    if (!dialog.open || closing) return;
    closing = true;
    clearInputs();
    dialog.classList.add("is-closing");
    window.clearTimeout(mismatchTimer);
    closeTimer = window.setTimeout(() => {
      if (dialog.open) dialog.close();
    }, 180);
  }

  function onDialogClosed() {
    window.clearTimeout(closeTimer);
    window.clearTimeout(mismatchTimer);
    const closedPaper = activePaper;
    const closedMode = activeMode;
    activePaper = null;
    activeMode = null;
    gameState = null;
    puzzleDragSlot = null;
    puzzleDragPointerId = null;
    puzzleDragStart = null;
    puzzleDragMoved = false;
    suppressedPuzzleClickSlot = null;
    window.clearTimeout(puzzleClickTimer);
    puzzleClickTimer = 0;
    closing = false;
    dialog.classList.remove("is-closing");
    clearInputs();
    if (closedPaper?.number === 1 && closedMode === "note") collectPaper(closedPaper);
    canvas.focus({ preventScroll: true });
  }

  function collectPaper(paper) {
    if (foundPapers.has(paper.id)) return;
    foundPapers.add(paper.id);
    saveProgress();
    updateCounter();
    updateSummaries();
    if (foundPapers.size === world.papers.length) {
      setStatus("Congratulations! You've discovered all five pieces of my story.");
    } else {
      setStatus(`Paper ${paper.number} collected. Find paper ${foundPapers.size + 1}.`);
    }
    playTone(660, 0.14);
  }

  function renderSuccess(paper, extraMessage = "") {
    const finalPaper = paper.number === 5;
    dialogContent.innerHTML = `
      <section class="game-success">
        <p class="paper-number-label">${escapeHtml(paper.label)}</p>
        <h2 id="dialog-title">You did it!</h2>
        ${extraMessage ? `<p class="success-extra">${escapeHtml(extraMessage)}</p>` : ""}
        <div class="paper-copy">${paperTextMarkup(paper)}</div>
        ${finalPaper ? `<div class="final-paper-details">${githubProfileMarkup()}${bouquetMarkup}
          <p class="congratulations">Congratulations! You've discovered all five pieces of my story. Thank you for exploring my resume!</p>
          <a class="button button-ink cv-download" href="assets/cv.pdf" download>Download my CV</a>
        </div>` : ""}
      </section>`;
  }

  function finishMiniGame(paper, extraMessage = "") {
    collectPaper(paper);
    activeMode = "success";
    playTone(784, 0.18);
    renderSuccess(paper, extraMessage);
  }

  function makeSkipButton() {
    return '<button class="mini-game-skip" type="button" data-action="skip-puzzle">Skip this puzzle</button>';
  }

  const icons = {
    book: '<svg viewBox="0 0 48 40" aria-hidden="true"><path d="M5 8h14c4 0 5 2 5 5v21c0-3-2-5-5-5H5z" fill="#A5BDE1" stroke="#6E1E3B" stroke-width="2"/><path d="M43 8H29c-4 0-5 2-5 5v21c0-3 2-5 5-5h14z" fill="#F9DD8A" stroke="#6E1E3B" stroke-width="2"/><path d="M10 14h9M10 19h9M29 14h9M29 19h9" stroke="#6E1E3B" stroke-width="2"/></svg>',
    flower: '<svg viewBox="0 0 48 40" aria-hidden="true"><path d="M24 20v17M24 29l-8 5m8-1 8 4" stroke="#4F794A" stroke-width="3"/><g fill="#A5BDE1" stroke="#6E1E3B" stroke-width="1.5"><circle cx="24" cy="8" r="6"/><circle cx="34" cy="15" r="6"/><circle cx="30" cy="26" r="6"/><circle cx="18" cy="26" r="6"/><circle cx="14" cy="15" r="6"/></g><circle cx="24" cy="17" r="5" fill="#F9DD8A" stroke="#6E1E3B" stroke-width="2"/></svg>',
    computer: '<svg viewBox="0 0 48 40" aria-hidden="true"><path d="M8 5h31v23H8z" fill="#A5BDE1" stroke="#6E1E3B" stroke-width="2"/><path d="M4 31h40l-5 5H9z" fill="#F9DD8A" stroke="#6E1E3B" stroke-width="2"/><path d="M13 10h21v13H13z" fill="#F7F6D7" stroke="#6E1E3B" stroke-width="1.5"/><path d="M18 16h11m-11 4h7" stroke="#6E1E3B" stroke-width="2"/></svg>'
  };

  function renderMemoryGame(paper) {
    const cards = ["book", "flower", "computer", "flower", "computer", "book"];
    gameState = { moves: 0, openCards: [], matched: new Set(), locked: false };
    const cardMarkup = cards.map((name, index) => `
      <button class="memory-card" type="button" data-memory-card="${index}" data-pair="${name}" aria-label="Face-down card ${index + 1}">
        <span class="memory-card-inner">
          <span class="memory-card-back" aria-hidden="true">?</span>
          <span class="memory-card-front" aria-hidden="true">${icons[name]}</span>
        </span>
      </button>`).join("");
    dialogContent.innerHTML = `${modalTitle(paper, "Match the tools", "Turn over the three matching pairs: a book, a flower, and a computer.")}<p class="moves-count">Moves: <strong data-moves>0</strong></p><div class="memory-grid">${cardMarkup}</div>${makeSkipButton()}</div></section>`;
  }

  const mazePath = new Set([
    "0,0", "1,0", "2,0", "2,1", "2,2", "3,2", "4,2", "5,2",
    "5,3", "5,4", "5,5", "6,5", "6,6",
    "1,1", "4,3", "4,4", "6,4"
  ]);
  const mazeGoal = { x: 6, y: 6 };

  function renderMaze(paper) {
    gameState = { x: 0, y: 0 };
    const cells = [];
    for (let y = 0; y < 7; y++) {
      for (let x = 0; x < 7; x++) {
        const key = `${x},${y}`;
        const open = mazePath.has(key);
        const start = x === 0 && y === 0;
        const goal = x === mazeGoal.x && y === mazeGoal.y;
        cells.push(`<div class="maze-cell ${open ? "maze-path" : "maze-hedge"}" data-maze-cell="${key}"${open ? "" : ' aria-hidden="true"'}>
          ${start && x === gameState.x && y === gameState.y ? '<span class="butterfly" aria-label="Butterfly"></span>' : ""}
          ${goal ? '<span class="maze-flower" aria-label="Flower at the exit"><i></i></span>' : ""}
        </div>`);
      }
    }
    dialogContent.innerHTML = `${modalTitle(paper, "Guide the butterfly", "Move through the hedge maze to reach the flower.")}<div class="maze-layout"><div id="maze-board" class="maze-board" role="grid" aria-label="Seven by seven hedge maze" tabindex="0">${cells.join("")}</div><div class="maze-controls" role="group" aria-label="Maze movement controls"><button type="button" data-maze-move="up" aria-label="Move up">↑</button><button type="button" data-maze-move="left" aria-label="Move left">←</button><button type="button" data-maze-move="right" aria-label="Move right">→</button><button type="button" data-maze-move="down" aria-label="Move down">↓</button></div></div>${makeSkipButton()}</div></section>`;
    dialogContent.querySelector("#maze-board").focus({ preventScroll: true });
  }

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

  function puzzlePieceSvg(piece) {
    const x = (piece % 3) * 80;
    const y = Math.floor(piece / 3) * 70;
    return `<svg viewBox="${x} ${y} 80 70" role="img" aria-label="Part of the dog picture">${dogPicture}</svg>`;
  }

  function renderPuzzleBoard() {
    const board = dialogContent.querySelector(".jigsaw-grid");
    if (!board) return;
    board.innerHTML = gameState.pieces.map((piece, slot) => `
      <button type="button" class="jigsaw-piece${gameState.selected === slot ? " is-selected" : ""}" data-puzzle-slot="${slot}" aria-label="Dog picture piece ${piece + 1}, position ${slot + 1}">
        ${puzzlePieceSvg(piece)}
      </button>`).join("");
  }

  function renderJigsaw(paper) {
    gameState = { pieces: [4, 0, 5, 2, 1, 3], selected: null };
    dialogContent.innerHTML = `${modalTitle(paper, "Put the picture together", "Select two pieces to swap, or drag one piece onto another.")}<div class="jigsaw-grid" role="group" aria-label="Six dog picture pieces"></div>${makeSkipButton()}</div></section>`;
    renderPuzzleBoard();
  }

  function renderCodePuzzle(paper) {
    gameState = { hintVisible: false };
    dialogContent.innerHTML = `${modalTitle(paper, "A tiny code question", "What will this Python code print?")}
      <pre class="code-sample"><code>name = "Ada"
print("Hi " + name)</code></pre>
      <div class="code-answers" role="group" aria-label="Choose the program output">
        <button type="button" data-code-answer="0">Hi Ada</button>
        <button type="button" data-code-answer="1">Hi name</button>
        <button type="button" data-code-answer="2">Ada</button>
      </div>
      <p class="code-feedback" role="status" aria-live="polite"></p>
      <button type="button" class="hint-button" data-action="show-hint">Hint</button>
      <p class="code-hint" hidden>A variable is a name that holds a value. The print instruction displays the text it is given.</p>
      ${makeSkipButton()}</div></section>`;
  }

  function renderMiniGame(paper) {
    if (paper.number === 2) renderMemoryGame(paper);
    else if (paper.number === 3) renderMaze(paper);
    else if (paper.number === 4) renderJigsaw(paper);
    else renderCodePuzzle(paper);
  }

  function swapPuzzlePieces(first, second) {
    if (first === second) return;
    [gameState.pieces[first], gameState.pieces[second]] = [gameState.pieces[second], gameState.pieces[first]];
    gameState.selected = null;
    renderPuzzleBoard();
    if (gameState.pieces.every((piece, slot) => piece === slot)) {
      finishMiniGame(activePaper, "The six pieces now make one complete dog picture.");
    }
  }

  function selectOrSwapPiece(slot) {
    if (gameState.selected === null) {
      gameState.selected = slot;
      renderPuzzleBoard();
    } else if (gameState.selected === slot) {
      gameState.selected = null;
      renderPuzzleBoard();
    } else {
      swapPuzzlePieces(gameState.selected, slot);
    }
  }

  function showMemoryCard(button) {
    if (!gameState || gameState.locked) return;
    const index = Number(button.dataset.memoryCard);
    if (gameState.matched.has(index) || gameState.openCards.includes(index)) return;
    gameState.openCards.push(index);
    button.classList.add("is-flipped");
    button.setAttribute("aria-label", `${button.dataset.pair} card`);
    if (gameState.openCards.length < 2) return;

    gameState.moves += 1;
    dialogContent.querySelector("[data-moves]").textContent = String(gameState.moves);
    const [first, second] = gameState.openCards;
    const firstButton = dialogContent.querySelector(`[data-memory-card="${first}"]`);
    const secondButton = dialogContent.querySelector(`[data-memory-card="${second}"]`);
    if (firstButton.dataset.pair === secondButton.dataset.pair) {
      gameState.matched.add(first);
      gameState.matched.add(second);
      firstButton.classList.add("is-matched");
      secondButton.classList.add("is-matched");
      firstButton.setAttribute("aria-label", `Matched ${firstButton.dataset.pair} card`);
      secondButton.setAttribute("aria-label", `Matched ${secondButton.dataset.pair} card`);
      gameState.openCards = [];
      if (gameState.matched.size === 6) finishMiniGame(activePaper, `You matched all three pairs in ${gameState.moves} moves.`);
      return;
    }
    gameState.locked = true;
    mismatchTimer = window.setTimeout(() => {
      [firstButton, secondButton].forEach((card, cardIndex) => {
        card.classList.remove("is-flipped");
        card.setAttribute("aria-label", `Face-down card ${cardIndex === 0 ? first + 1 : second + 1}`);
      });
      gameState.openCards = [];
      gameState.locked = false;
      mismatchTimer = 0;
    }, 700);
  }

  function moveMaze(direction) {
    if (activeMode !== "mini" || activePaper?.number !== 3 || !gameState) return;
    const delta = {
      up: [0, -1],
      down: [0, 1],
      left: [-1, 0],
      right: [1, 0]
    }[direction];
    if (!delta) return;
    const next = { x: gameState.x + delta[0], y: gameState.y + delta[1] };
    if (!mazePath.has(`${next.x},${next.y}`)) return;
    gameState.x = next.x;
    gameState.y = next.y;
    dialogContent.querySelectorAll(".butterfly").forEach((butterfly) => butterfly.remove());
    const cell = dialogContent.querySelector(`[data-maze-cell="${next.x},${next.y}"]`);
    const butterfly = document.createElement("span");
    butterfly.className = "butterfly";
    butterfly.setAttribute("aria-label", "Butterfly");
    cell?.appendChild(butterfly);
    cell?.setAttribute("aria-label", `Butterfly at column ${next.x + 1}, row ${next.y + 1}`);
    if (next.x === mazeGoal.x && next.y === mazeGoal.y) finishMiniGame(activePaper, "You guided the butterfly to the flower.");
  }

  function resetMiniGameState() {
    window.clearTimeout(mismatchTimer);
    mismatchTimer = 0;
    window.clearTimeout(puzzleClickTimer);
    puzzleClickTimer = 0;
    gameState = null;
    puzzleDragSlot = null;
    puzzleDragPointerId = null;
    puzzleDragStart = null;
    puzzleDragMoved = false;
    suppressedPuzzleClickSlot = null;
  }

  dialog.addEventListener("cancel", (event) => {
    event.preventDefault();
    closeModal();
  });
  dialog.addEventListener("close", onDialogClosed);
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) {
      closeModal();
      return;
    }
    if (event.target.closest(".dialog-close")) {
      closeModal();
      return;
    }
    const action = event.target.closest("[data-action]")?.dataset.action;
    if (action === "skip-puzzle" && activePaper && activeMode === "mini") {
      finishMiniGame(activePaper, "You skipped the puzzle and collected this paper.");
    } else if (action === "show-hint") {
      const hint = dialogContent.querySelector(".code-hint");
      if (hint) hint.hidden = false;
    }

    const card = event.target.closest("[data-memory-card]");
    if (card && activeMode === "mini" && activePaper?.number === 2) showMemoryCard(card);

    const mazeButton = event.target.closest("[data-maze-move]");
    if (mazeButton) moveMaze(mazeButton.dataset.mazeMove);

    const puzzleButton = event.target.closest("[data-puzzle-slot]");
    if (puzzleButton && activePaper?.number === 4 && activeMode === "mini") {
      const slot = Number(puzzleButton.dataset.puzzleSlot);
      if (event.detail > 0 && suppressedPuzzleClickSlot === slot) {
        suppressedPuzzleClickSlot = null;
        window.clearTimeout(puzzleClickTimer);
        return;
      }
      selectOrSwapPiece(slot);
    }

    const answer = event.target.closest("[data-code-answer]");
    if (answer && activePaper?.number === 5 && activeMode === "mini") {
      const feedback = dialogContent.querySelector(".code-feedback");
      if (answer.dataset.codeAnswer === "0") {
        finishMiniGame(activePaper, 'The variable name holds "Ada", so print displays "Hi Ada".');
      } else if (feedback) {
        feedback.textContent = "Try again. Check what is stored in name.";
      }
    }
  });
  closeButton.addEventListener("click", closeModal);
  dialog.addEventListener("pointerdown", (event) => {
    if (event.target === dialog) closeModal();
    const piece = event.target.closest("[data-puzzle-slot]");
    if (!piece || activePaper?.number !== 4 || activeMode !== "mini") return;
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
    if (!target || activePaper?.number !== 4 || activeMode !== "mini") return;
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
    if (player.moving) player.walkTime += delta;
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
    if (foundPapers.has(paper.id)) return;
    if (paper.number !== foundPapers.size + 1) {
      setStatus(`Find paper ${foundPapers.size + 1} first.`);
      return;
    }
    openModal(paper, paper.number === 1 ? "note" : "mini");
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

  document.addEventListener("keydown", (event) => {
    const key = event.key.toLowerCase();
    if (dialog.open) {
      if (key === "escape") {
        event.preventDefault();
        closeModal();
        return;
      }
      if (activePaper?.number === 3 && activeMode === "mini" && keyDirections[key]) {
        event.preventDefault();
        moveMaze(keyDirections[key]);
      }
      return;
    }
    if (!keyDirections[key]) return;
    const activeElement = document.activeElement;
    const gameHasFocus = activeElement === document.body || document.querySelector(".game-shell").contains(activeElement);
    if (!gameHasFocus) return;
    event.preventDefault();
    if (event.repeat) return;
    keys.add(key);
  });
  document.addEventListener("keyup", (event) => keys.delete(event.key.toLowerCase()));

  document.querySelectorAll("[data-move]").forEach((button) => {
    const direction = button.dataset.move;
    button.addEventListener("pointerdown", (event) => {
      event.preventDefault();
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
    const enableSound = !soundEnabled;
    if (enableSound) {
      const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextConstructor) {
        setStatus("Sound is not available in this browser.");
        return;
      }
      try {
        if (!audioContext) audioContext = new AudioContextConstructor();
        if (audioContext.state === "suspended") await audioContext.resume();
      } catch (error) {
        setStatus("Sound could not be enabled. The game is still playable.");
        console.warn("Unable to enable game sound:", error);
        return;
      }
    }
    soundEnabled = enableSound;
    soundButton.setAttribute("aria-pressed", String(soundEnabled));
    soundButton.textContent = soundEnabled ? "Sound: on" : "Sound: off";
    if (soundEnabled) playTone(523, 0.09);
  });

  restartButton?.addEventListener("click", () => {
    clearInputs();
    resetMiniGameState();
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
  }, { once: true });
})();
