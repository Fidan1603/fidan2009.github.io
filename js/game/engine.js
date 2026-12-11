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

  const player = { ...world.startingPosition };
  const keys = new Set();
  const foundPapers = new Set();
  let activePaper = null;
  let activeValues = [];
  let selectedCell = null;
  let soundEnabled = false;
  let audioContext = null;
  let returnFocus = null;
  let lastTime = performance.now();
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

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

  function openPaper(paper) {
    if (paperDialog.open) return;
    returnFocus = document.activeElement;
    const final = paper.number === 5;
    dialogContent.innerHTML = `
      <div class="unfolded-paper">
        <form method="dialog" class="dialog-close-row"><button class="dialog-close" aria-label="Close paper">Close</button></form>
        <p class="paper-number-label">Paper ${paper.number} of 5</p>
        <div class="paper-copy">
          <h2 id="dialog-title">${final ? "A note, and a little gift" : "A note unfolds"}</h2>
          <p>${paper.text}</p>
          ${final ? `
            ${bouquetMarkup}
            <p class="congratulations">Congratulations! You've discovered all five pieces of my story. Thank you for exploring my resume!</p>
            <a class="button button-ink cv-download" href="assets/cv.pdf" download>Download my CV</a>` : ""}
        </div>
      </div>`;
    paperDialog.showModal();
    paperDialog.querySelector(".dialog-close")?.focus();
  }

  function openSudoku(paper) {
    if (sudokuDialog.open) return;
    activePaper = paper;
    returnFocus = document.activeElement;
    activeValues = givens[paper.number - 1].map((row) => [...row]);
    sudokuMessage.textContent = "";
    selectedCell = null;
    renderSudoku();
    sudokuDialog.showModal();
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
        cell.addEventListener("click", () => {
          selectedCell = [r, c];
          renderSudoku();
        });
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
    setTimeout(() => {
      sudokuDialog.close();
      foundPapers.add(activePaper.id);
      saveProgress();
      updateCounter();
      openPaper(activePaper);
      if (foundPapers.size === world.papers.length) statusDisplay.textContent = "Congratulations! You've discovered all five pieces of my story.";
    }, reduceMotion.matches ? 80 : 700);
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
    if (returnFocus?.isConnected) returnFocus.focus({ preventScroll: true });
  });
  sudokuDialog.addEventListener("click", (event) => {
    if (event.target === sudokuDialog) closeSudoku();
  });

  sudokuDialog.addEventListener("keydown", (event) => {
    if (/^[1-4]$/.test(event.key)) setSelectedNumber(Number(event.key));
    if (event.key === "Backspace" && selectedCell) setSelectedNumber(0);
  });

  paperDialog.addEventListener("close", () => {
    if (returnFocus?.isConnected) returnFocus.focus({ preventScroll: true });
  });
  paperDialog.addEventListener("click", (event) => {
    if (event.target === paperDialog) paperDialog.close();
  });

  function tryTouchPaper() {
    const touched = world.paperAt(player);
    if (!touched) return;
    if (touched.number > foundPapers.size + 1) {
      statusDisplay.textContent = `Find paper ${foundPapers.size + 1} first.`;
      return;
    }
    if (foundPapers.has(touched.id)) {
      openPaper(touched);
    } else {
      openSudoku(touched);
    }
  }

  function move(direction) {
    if (paperDialog.open || sudokuDialog.open) return;
    const speed = 1.7;
    const next = { ...player };
    if (direction === "up") next.y -= speed;
    if (direction === "down") next.y += speed;
    if (direction === "left") next.x -= speed;
    if (direction === "right") next.x += speed;
    player.facing = direction;
    player.moving = true;
    if (!world.isBlocked(next.x, next.y)) {
      player.x = next.x; player.y = next.y;
    }
    tryTouchPaper();
  }

  document.addEventListener("keydown", (event) => {
    if (paperDialog.open || sudokuDialog.open) return;
    const key = event.key.toLowerCase();
    if (["arrowup","arrowdown","arrowleft","arrowright","w","a","s","d"].includes(key)) {
      event.preventDefault();
      keys.add(key);
    }
  });

  document.querySelectorAll("[data-move]").forEach((button) => {
    button.addEventListener("pointerdown", (event) => {
      event.preventDefault();
      keys.add(`touch-${button.dataset.move}`);
    });
    button.addEventListener("pointerup", () => keys.delete(`touch-${button.dataset.move}`));
    button.addEventListener("pointerleave", () => keys.delete(`touch-${button.dataset.move}`));
  });

  soundButton.addEventListener("click", () => {
    soundEnabled = !soundEnabled;
    soundButton.setAttribute("aria-pressed", String(soundEnabled));
    soundButton.textContent = soundEnabled ? "Sound: on" : "Sound: off";
    if (soundEnabled) playTone(523, 0.09);
  });

  document.querySelector("#restart-game")?.addEventListener("click", () => {
    foundPapers.clear();
    saveProgress();
    Object.assign(player, world.startingPosition);
    updateCounter();
    statusDisplay.textContent = "Game restarted. Touch paper 1 to begin.";
  });

  function gameLoop(time) {
    const delta = Math.min((time - lastTime) / 16.67, 2);
    lastTime = time;
    let moving = false;
    if (!paperDialog.open && !sudokuDialog.open) {
      if (keys.has("arrowup") || keys.has("w") || keys.has("touch-up")) { move("up"); moving = true; }
      if (keys.has("arrowdown") || keys.has("s") || keys.has("touch-down")) { move("down"); moving = true; }
      if (keys.has("arrowleft") || keys.has("a") || keys.has("touch-left")) { move("left"); moving = true; }
      if (keys.has("arrowright") || keys.has("d") || keys.has("touch-right")) { move("right"); moving = true; }
      player.moving = moving;
    }
    world.drawWorld(context, player, foundPapers, time);
    requestAnimationFrame(gameLoop);
  }

  updateCounter();
  world.drawWorld(context, player, foundPapers, 0);
  requestAnimationFrame(gameLoop);
})();
