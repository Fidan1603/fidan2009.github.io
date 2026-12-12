(function () {
  const canvas = document.querySelector("#game-canvas");
  const context = canvas?.getContext("2d");
  const paperDialog = document.querySelector("#paper-dialog");
  const sudokuDialog = document.querySelector("#sudoku-dialog");
  const dialogContent = document.querySelector("#dialog-content");
  const gridElement = document.querySelector("#sudoku-grid");
  const sudokuMessage = document.querySelector("#sudoku-message");
  const countDisplay = document.querySelector("#paper-count");
  const statusDisplay = document.querySelector("#game-status");
  const soundButton = document.querySelector("#sound-toggle");
  const world = window.LibraryWorld;
  const bouquetMarkup = window.LibraryUI?.bouquetMarkup?.() || "";

  if (!canvas || !context || !paperDialog || !sudokuDialog || !world) return;

  canvas.width = world.WIDTH * world.PIXEL_RATIO;
  canvas.height = world.HEIGHT * world.PIXEL_RATIO;
  context.setTransform(world.PIXEL_RATIO, 0, 0, world.PIXEL_RATIO, 0, 0);

  const solutions = [
    [[1,2,3,4],[3,4,1,2],[2,1,4,3],[4,3,2,1]],
    [[2,1,4,3],[4,3,2,1],[1,2,3,4],[3,4,1,2]],
    [[3,4,1,2],[1,2,3,4],[4,3,2,1],[2,1,4,3]],
    [[4,3,2,1],[2,1,4,3],[3,4,1,2],[1,2,3,4]],
    [[1,3,2,4],[4,2,3,1],[2,4,1,3],[3,1,4,2]]
  ];
  const givens = [
    [[1,0,0,4],[3,0,1,0],[0,1,0,3],[4,0,2,0]],
    [[2,0,4,0],[0,3,0,1],[1,0,3,0],[0,4,0,2]],
    [[0,4,0,2],[1,0,3,0],[0,3,0,1],[2,0,4,0]],
    [[4,0,0,1],[0,1,4,0],[3,0,1,0],[0,2,0,4]],
    [[1,0,2,0],[0,2,0,1],[2,0,1,0],[0,1,0,2]]
  ];

  const player = {
    ...world.startingPosition,
    ...world.resolvePosition(world.startingPosition.x, world.startingPosition.y)
  };
  const keys = new Set();
  const pointerDirections = new Map();
  const touchDirections = new Map();
  const foundPapers = new Set();
  let activePaper = null;
  let pendingPaper = null;
  let activeValues = [];
  let selectedCell = null;
  let soundEnabled = false;
  let audioContext = null;
  let lastTime = 0;
  let frameRequest = 0;
  let lastFacing = player.facing;

  try {
    JSON.parse(localStorage.getItem("fidan-five-papers") || "[]").forEach((id) => foundPapers.add(id));
  } catch (_) {}

  function saveProgress() {
    try { localStorage.setItem("fidan-five-papers", JSON.stringify([...foundPapers])); } catch (_) {}
  }

  function playTone(frequency, duration = 0.08) {
    if (!soundEnabled) return;
    const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextConstructor) return;
    if (!audioContext) audioContext = new AudioContextConstructor();
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    oscillator.type = "sine";
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0.035, audioContext.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + duration);
    oscillator.connect(gain); gain.connect(audioContext.destination);
    oscillator.start(); oscillator.stop(audioContext.currentTime + duration);
  }

  function updateCounter() {
    countDisplay.textContent = `Papers ${foundPapers.size}/5`;
  }

  function clearInputs() {
    keys.clear();
    pointerDirections.clear();
    touchDirections.clear();
    player.vx = 0;
    player.vy = 0;
    player.moving = false;
  }

  function stopLoop() {
    if (frameRequest) cancelAnimationFrame(frameRequest);
    frameRequest = 0;
  }

  function canRun() {
    return !document.hidden && !paperDialog.open && !sudokuDialog.open;
  }

  function startLoop() {
    if (frameRequest || !canRun()) return;
    lastTime = performance.now();
    frameRequest = requestAnimationFrame(gameLoop);
  }

  function resumeGame() {
    if (paperDialog.open || sudokuDialog.open) return;
    clearInputs();
    canvas.focus({ preventScroll: true });
    startLoop();
  }

  function openPaper(paper) {
    if (paperDialog.open || sudokuDialog.open) return;
    clearInputs();
    stopLoop();
    const final = paper.number === 5;
    const contactParagraphs = final
      ? paper.text.split("\n").map((paragraph) => `<p>${paragraph}</p>`).join("")
      : `<p>${paper.text}</p>`;
    dialogContent.innerHTML = `
      <div class="unfolded-paper">
        <div class="dialog-close-row"><button class="dialog-close" type="button" aria-label="Close paper">Close</button></div>
        <p class="paper-number-label">${final ? "PAPER 05 / LOOKING AHEAD" : `Paper ${paper.number} of 5`}</p>
        <div class="paper-copy">
          <h2 id="dialog-title">${final ? "Let's Connect" : "A note unfolds"}</h2>
          ${contactParagraphs}
          ${final ? `
            <a class="paper-github-link" href="https://github.com/Fidan1603" target="_blank" rel="noopener noreferrer">
              <svg aria-hidden="true" viewBox="0 0 24 24" focusable="false"><path d="M12 .9a11.1 11.1 0 0 0-3.51 21.63c.56.1.76-.24.76-.54v-2.1c-3.1.68-3.76-1.31-3.76-1.31-.51-1.3-1.24-1.65-1.24-1.65-1.01-.7.08-.69.08-.69 1.12.08 1.71 1.15 1.71 1.15 1 1.7 2.62 1.21 3.26.92.1-.72.39-1.21.71-1.49-2.48-.28-5.09-1.24-5.09-5.52 0-1.22.44-2.22 1.15-3-.12-.29-.5-1.43.11-2.97 0 0 .94-.3 3.05 1.15a10.6 10.6 0 0 1 5.55 0c2.11-1.45 3.05-1.15 3.05-1.15.61 1.54.23 2.68.11 2.97.72.78 1.15 1.78 1.15 3 0 4.29-2.61 5.23-5.1 5.51.4.35.76 1.02.76 2.06v3.12c0 .3.2.65.77.54A11.1 11.1 0 0 0 12 .9Z"/></svg>
              GitHub Profile
            </a>
            ${bouquetMarkup}
            <p class="congratulations">Congratulations! You've discovered all five pieces of my story. Thank you for exploring my resume!</p>
            <a class="button button-ink cv-download" href="assets/cv.pdf" download>Download my CV</a>` : ""}
        </div>
      </div>`;
    paperDialog.showModal();
    paperDialog.querySelector(".dialog-close").focus();
  }

  function openSudoku(paper) {
    if (sudokuDialog.open || paperDialog.open) return;
    clearInputs();
    stopLoop();
    activePaper = paper;
    activeValues = givens[paper.number - 1].map((row) => [...row]);
    sudokuMessage.textContent = "";
    selectedCell = null;
    renderSudoku();
    sudokuDialog.showModal();
    document.querySelector("#close-sudoku").focus();
  }

  function renderSudoku() {
    const puzzle = givens[activePaper.number - 1];
    gridElement.innerHTML = "";
    activeValues.forEach((row, r) => {
      row.forEach((value, c) => {
        const cell = document.createElement("button");
        cell.type = "button";
        cell.className = "sudoku-cell";
        cell.setAttribute("role", "gridcell");
        cell.dataset.row = r;
        cell.dataset.col = c;
        if (puzzle[r][c]) {
          cell.classList.add("fixed");
          cell.textContent = puzzle[r][c];
          cell.disabled = true;
        } else {
          cell.textContent = value || "";
        }
        if (selectedCell?.[0] === r && selectedCell?.[1] === c) cell.classList.add("selected");
        gridElement.appendChild(cell);
      });
    });
  }

  function setSelectedNumber(number) {
    if (!selectedCell) {
      sudokuMessage.textContent = "Choose an empty square first.";
      return;
    }
    const [r, c] = selectedCell;
    if (givens[activePaper.number - 1][r][c]) return;
    activeValues[r][c] = number;
    renderSudoku();
  }

  function checkSudoku() {
    const solution = solutions[activePaper.number - 1];
    let wrong = null;
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        if (!givens[activePaper.number - 1][r][c] && activeValues[r][c] !== solution[r][c]) {
          wrong = [r, c];
          break;
        }
      }
      if (wrong) break;
    }
    if (wrong) {
      selectedCell = wrong;
      sudokuMessage.textContent = "Almost there! Here's a little hint.";
      renderSudoku();
      const cell = gridElement.querySelector(`[data-row="${wrong[0]}"][data-col="${wrong[1]}"]`);
      cell?.classList.add("incorrect");
      playTone(180, 0.08);
      return;
    }
    sudokuMessage.textContent = "Well done! You unlocked a paper!";
    playTone(660, 0.18);
    pendingPaper = activePaper;
    sudokuDialog.close();
  }

  function giveHint() {
    const solution = solutions[activePaper.number - 1];
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        if (!givens[activePaper.number - 1][r][c] && activeValues[r][c] !== solution[r][c]) {
          selectedCell = [r, c];
          sudokuMessage.textContent = `Try ${solution[r][c]} in row ${r + 1}, column ${c + 1}.`;
          renderSudoku();
          gridElement.querySelector(`[data-row="${r}"][data-col="${c}"]`)?.classList.add("selected");
          return;
        }
      }
    }
  }

  function closeSudoku() {
    if (sudokuDialog.open) sudokuDialog.close();
  }

  gridElement.addEventListener("click", (event) => {
    const cell = event.target.closest(".sudoku-cell");
    if (!cell || cell.disabled) return;
    selectedCell = [Number(cell.dataset.row), Number(cell.dataset.col)];
    renderSudoku();
  });

  document.querySelectorAll("[data-number]").forEach((button) => {
    button.addEventListener("click", () => setSelectedNumber(Number(button.dataset.number)));
  });
  document.querySelector("#check-sudoku")?.addEventListener("click", checkSudoku);
  document.querySelector("#hint-sudoku")?.addEventListener("click", giveHint);
  document.querySelector("#reset-sudoku")?.addEventListener("click", () => {
    activeValues = givens[activePaper.number - 1].map((row) => [...row]);
    selectedCell = null;
    sudokuMessage.textContent = "";
    renderSudoku();
  });
  document.querySelector("#close-sudoku")?.addEventListener("click", closeSudoku);

  sudokuDialog.addEventListener("close", () => {
    if (pendingPaper) {
      const paper = pendingPaper;
      pendingPaper = null;
      foundPapers.add(paper.id);
      saveProgress();
      updateCounter();
      if (foundPapers.size === world.papers.length) {
        statusDisplay.textContent = "Congratulations! You've discovered all five pieces of my story.";
      }
      openPaper(paper);
      return;
    }
    resumeGame();
  });
  sudokuDialog.addEventListener("cancel", clearInputs);
  sudokuDialog.addEventListener("click", (event) => {
    if (event.target === sudokuDialog) closeSudoku();
  });
  sudokuDialog.addEventListener("keydown", (event) => {
    if (/^[1-4]$/.test(event.key)) setSelectedNumber(Number(event.key));
    if (event.key === "Backspace" && selectedCell) setSelectedNumber(0);
  });

  paperDialog.addEventListener("close", resumeGame);
  paperDialog.addEventListener("cancel", clearInputs);
  paperDialog.addEventListener("click", (event) => {
    if (event.target === paperDialog) {
      paperDialog.close();
    } else if (event.target.closest(".dialog-close")) {
      paperDialog.close();
    }
  });

  let lastLockedPaper = null;
  function tryTouchPaper() {
    const touched = world.paperAt(player);
    if (!touched) {
      lastLockedPaper = null;
      return;
    }
    if (foundPapers.has(touched.id)) return;
    if (touched.number > foundPapers.size + 1) {
      if (lastLockedPaper !== touched.id) {
        statusDisplay.textContent = `Find paper ${foundPapers.size + 1} first.`;
        lastLockedPaper = touched.id;
      }
      return;
    }
    lastLockedPaper = null;
    openSudoku(touched);
  }

  const keyDirections = {
    arrowup: "up", w: "up",
    arrowdown: "down", s: "down",
    arrowleft: "left", a: "left",
    arrowright: "right", d: "right"
  };
  const directionKeys = new Set(Object.keys(keyDirections));

  function isDirectionPressed(direction) {
    for (const key of keys) {
      if (keyDirections[key] === direction) return true;
    }
    for (const activeDirection of pointerDirections.values()) {
      if (activeDirection === direction) return true;
    }
    for (const activeDirection of touchDirections.values()) {
      if (activeDirection === direction) return true;
    }
    return false;
  }

  function currentDirection() {
    const x = Number(isDirectionPressed("right")) - Number(isDirectionPressed("left"));
    const y = Number(isDirectionPressed("down")) - Number(isDirectionPressed("up"));
    if (!x && !y) return { x: 0, y: 0 };
    const length = Math.hypot(x, y);
    return { x: x / length, y: y / length };
  }

  function updatePlayer(delta) {
    const direction = currentDirection();
    const acceleration = 1 - Math.exp(-delta / 0.1);
    const maxSpeed = 132;
    player.vx += (direction.x * maxSpeed - player.vx) * acceleration;
    player.vy += (direction.y * maxSpeed - player.vy) * acceleration;

    const proposedX = player.x + player.vx * delta;
    const nextX = world.clampPosition(proposedX, player.y).x;
    if (nextX !== proposedX || world.isBlocked(nextX, player.y)) {
      player.vx = 0;
    } else {
      player.x = nextX;
    }

    const proposedY = player.y + player.vy * delta;
    const nextY = world.clampPosition(player.x, proposedY).y;
    if (nextY !== proposedY || world.isBlocked(player.x, nextY)) {
      player.vy = 0;
    } else {
      player.y = nextY;
    }

    const speed = Math.hypot(player.vx, player.vy);
    player.moving = speed > 8;
    if (!direction.x && !direction.y && !player.moving) {
      player.vx = 0;
      player.vy = 0;
    }
    if (player.moving) player.walkTime += delta;
    if (direction.x || direction.y) {
      if (Math.abs(direction.x) > Math.abs(direction.y)) {
        player.facing = direction.x < 0 ? "left" : "right";
      } else if (Math.abs(direction.y) > Math.abs(direction.x)) {
        player.facing = direction.y < 0 ? "up" : "down";
      } else {
        player.facing = lastFacing;
      }
      lastFacing = player.facing;
    }
    tryTouchPaper();
  }

  function gameLoop(time) {
    frameRequest = 0;
    if (!canRun()) return;
    const delta = lastTime ? Math.min((time - lastTime) / 1000, 0.05) : 0;
    lastTime = time;
    updatePlayer(delta);
    world.drawWorld(context, player, foundPapers, time);
    if (canRun()) frameRequest = requestAnimationFrame(gameLoop);
  }

  document.addEventListener("keydown", (event) => {
    const key = event.key.toLowerCase();
    if (event.key === "Escape") {
      clearInputs();
      if (paperDialog.open || sudokuDialog.open) {
        event.preventDefault();
        if (paperDialog.open) paperDialog.close();
        if (sudokuDialog.open) sudokuDialog.close();
      }
      return;
    }
    if (directionKeys.has(key)) {
      if (!paperDialog.open && !sudokuDialog.open) event.preventDefault();
      if (event.repeat || paperDialog.open || sudokuDialog.open) return;
      keys.add(key);
      lastFacing = keyDirections[key];
    } else if (event.code === "Space" && document.activeElement === canvas) {
      event.preventDefault();
    }
  });

  document.addEventListener("keyup", (event) => {
    keys.delete(event.key.toLowerCase());
  });

  function releasePointer(pointerId) {
    pointerDirections.delete(pointerId);
  }

  function releaseTouch(touchId) {
    touchDirections.delete(touchId);
  }

  document.querySelectorAll("[data-move]").forEach((button) => {
    const direction = button.dataset.move;
    button.addEventListener("pointerdown", (event) => {
      event.preventDefault();
      pointerDirections.set(event.pointerId, direction);
      lastFacing = direction;
    });
    button.addEventListener("pointerup", (event) => releasePointer(event.pointerId));
    button.addEventListener("pointerleave", (event) => releasePointer(event.pointerId));
    button.addEventListener("pointercancel", (event) => releasePointer(event.pointerId));
    button.addEventListener("touchstart", (event) => {
      event.preventDefault();
      for (const touch of event.changedTouches) touchDirections.set(touch.identifier, direction);
      lastFacing = direction;
    }, { passive: false });
    button.addEventListener("touchend", (event) => {
      for (const touch of event.changedTouches) releaseTouch(touch.identifier);
    });
    button.addEventListener("touchcancel", (event) => {
      for (const touch of event.changedTouches) releaseTouch(touch.identifier);
    });
    button.addEventListener("touchmove", (event) => {
      const rect = button.getBoundingClientRect();
      for (const touch of event.changedTouches) {
        if (touch.clientX < rect.left || touch.clientX > rect.right || touch.clientY < rect.top || touch.clientY > rect.bottom) {
          releaseTouch(touch.identifier);
        }
      }
    }, { passive: false });
    button.addEventListener("contextmenu", (event) => event.preventDefault());
  });

  window.addEventListener("blur", clearInputs);
  document.addEventListener("visibilitychange", () => {
    clearInputs();
    if (document.hidden) {
      stopLoop();
    } else {
      startLoop();
    }
  });
  document.addEventListener("focusin", (event) => {
    const button = event.target.closest("button");
    if (!button) return;
    if (button.id === "sound-toggle" || !button.matches("[data-move]") ||
      (!pointerDirections.size && !touchDirections.size)) clearInputs();
  });
  canvas.addEventListener("pointerdown", () => canvas.focus({ preventScroll: true }));
  window.addEventListener("resize", () => {
    const position = world.resolvePosition(player.x, player.y);
    player.x = position.x;
    player.y = position.y;
    player.vx = 0;
    player.vy = 0;
  });

  soundButton.addEventListener("click", () => {
    clearInputs();
    soundEnabled = !soundEnabled;
    soundButton.setAttribute("aria-pressed", String(soundEnabled));
    soundButton.textContent = soundEnabled ? "Sound: on" : "Sound: off";
    if (soundEnabled) playTone(523, 0.09);
  });

  document.querySelector("#restart-game")?.addEventListener("click", () => {
    clearInputs();
    foundPapers.clear();
    saveProgress();
    Object.assign(player, world.startingPosition);
    const position = world.resolvePosition(player.x, player.y);
    player.x = position.x;
    player.y = position.y;
    lastFacing = player.facing;
    updateCounter();
    statusDisplay.textContent = "Game restarted. Touch paper 1 to begin.";
    world.drawWorld(context, player, foundPapers, performance.now());
    startLoop();
  });

  updateCounter();
  world.drawWorld(context, player, foundPapers, 0);
  startLoop();
})();
