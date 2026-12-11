(function () {
  const canvas = document.querySelector("#game-canvas");
  const context = canvas?.getContext("2d");
  const dialog = document.querySelector("#paper-dialog");
  const dialogContent = document.querySelector("#dialog-content");
  const countDisplay = document.querySelector("#paper-count");
  const statusDisplay = document.querySelector("#game-status");
  const soundButton = document.querySelector("#sound-toggle");
  const { bouquetMarkup } = window.LibraryUI;
  const { papers, startingPosition, isBlocked, drawWorld, paperAt } = window.LibraryWorld;

  if (!canvas || !context || !dialog || !dialogContent || !countDisplay || !statusDisplay || !soundButton) return;

  const player = { ...startingPosition, facing: "down", walkingUntil: 0 };
  const foundPapers = new Set();
  let soundEnabled = false;
  let audioContext;
  let returnFocus = null;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  function playTone(frequency, duration = 0.08) {
    if (!soundEnabled) return;
    const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextConstructor) return;
    if (!audioContext) audioContext = new AudioContextConstructor();
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    oscillator.type = "square";
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0.04, audioContext.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + duration);
    oscillator.connect(gain);
    gain.connect(audioContext.destination);
    oscillator.start();
    oscillator.stop(audioContext.currentTime + duration);
  }

  function openPaper(paper) {
    if (dialog.open) return;
    const index = papers.indexOf(paper);
    const isFinalPaper = index === papers.length - 1;
    returnFocus = document.activeElement;
    if (!returnFocus || returnFocus === document.body) {
      canvas.focus({ preventScroll: true });
      returnFocus = canvas;
    }

    dialogContent.innerHTML = `
      <div class="unfolded-paper">
        <form method="dialog" class="dialog-close-row"><button class="dialog-close" aria-label="Close paper">Close</button></form>
        <p class="paper-number-label">Paper ${paper.number} of ${papers.length}</p>
        <div class="paper-copy">
          <h2 id="dialog-title">${isFinalPaper ? "A note, and a little gift" : "A note unfolds"}</h2>
          <p>${paper.text}</p>
          ${isFinalPaper ? `
            <div class="bonus-note">
              <span class="bonus-label">HIDDEN ROBOTICS NOTE</span>
              <p>For our LEGO Mindstorms EV3 project, we lost two of our three lab sessions and got most of the robot working in the last 15 minutes.</p>
            </div>
            ${bouquetMarkup()}
            <p class="congratulations">You found all five papers. I hope the tulips brighten your day.</p>
            <!-- TODO: Replace assets/cv.pdf when the final CV is ready. -->
            <a class="button button-ink cv-download" href="assets/cv.pdf" download>Download my CV</a>` : ""}
        </div>
      </div>`;
    dialog.showModal();
    const closeButton = dialog.querySelector(".dialog-close");
    closeButton?.focus({ preventScroll: true });
  }

  function tryCollectPaper() {
    const touchedPaper = paperAt(player);
    if (!touchedPaper || foundPapers.has(touchedPaper.id)) return false;
    if (touchedPaper.number !== foundPapers.size + 1) {
      statusDisplay.textContent = `Find paper ${foundPapers.size + 1} first.`;
      return true;
    }
    foundPapers.add(touchedPaper.id);
    countDisplay.textContent = `Papers ${foundPapers.size}/${papers.length}`;
    countDisplay.classList.remove("is-flipping");
    if (!reduceMotion.matches) requestAnimationFrame(() => countDisplay.classList.add("is-flipping"));
    playTone(foundPapers.size === papers.length ? 660 : 440, 0.12);
    openPaper(touchedPaper);
    return true;
  }

  function move(direction) {
    if (dialog.open) return;
    const next = { ...player };
    if (direction === "up") next.y -= 1;
    if (direction === "down") next.y += 1;
    if (direction === "left") next.x -= 1;
    if (direction === "right") next.x += 1;
    player.facing = direction;
    if (isBlocked(next.x, next.y)) return;
    player.x = next.x;
    player.y = next.y;
    player.walkingUntil = performance.now() + (reduceMotion.matches ? 0 : 240);
    playTone(220, 0.045);
    if (!tryCollectPaper()) {
      statusDisplay.textContent = "Use arrow keys or WASD to walk. Touch the next numbered paper.";
    }
  }

  document.addEventListener("keydown", (event) => {
    const key = event.key.toLowerCase();
    if (key === "escape" && dialog.open) {
      event.preventDefault();
      dialog.close();
      return;
    }
    const directions = {
      arrowup: "up", w: "up",
      arrowdown: "down", s: "down",
      arrowleft: "left", a: "left",
      arrowright: "right", d: "right"
    };
    if (directions[key]) {
      event.preventDefault();
      move(directions[key]);
    }
  });

  document.querySelectorAll("[data-move]").forEach((button) => {
    button.addEventListener("click", () => move(button.dataset.move));
  });

  soundButton.addEventListener("click", () => {
    soundEnabled = !soundEnabled;
    soundButton.setAttribute("aria-pressed", String(soundEnabled));
    soundButton.textContent = soundEnabled ? "Sound: on" : "Sound: off";
    if (soundEnabled) playTone(523, 0.09);
  });

  dialog.addEventListener("click", (event) => {
    if (event.target !== dialog) return;
    const bounds = dialog.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right ||
        event.clientY < bounds.top || event.clientY > bounds.bottom) {
      dialog.close();
    }
  });

  dialog.addEventListener("close", () => {
    render();
    if (returnFocus?.isConnected && typeof returnFocus.focus === "function") {
      returnFocus.focus({ preventScroll: true });
    }
    returnFocus = null;
  });

  function render(time = 0) {
    drawWorld(context, player, foundPapers, time);
  }

  function gameLoop(time) {
    render(time);
    requestAnimationFrame(gameLoop);
  }

  render();
  requestAnimationFrame(gameLoop);
})();
