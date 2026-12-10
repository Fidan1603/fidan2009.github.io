(function () {
  const canvas = document.querySelector("#game-canvas");
  const context = canvas?.getContext("2d");
  const dialog = document.querySelector("#paper-dialog");
  const dialogContent = document.querySelector("#dialog-content");
  const countDisplay = document.querySelector("#paper-count");
  const statusDisplay = document.querySelector("#game-status");
  const soundButton = document.querySelector("#sound-toggle");
  const { papers, startingPosition, isBlocked, drawWorld, paperInReach } = window.LibraryWorld;

  if (!canvas || !context || !dialog || !dialogContent || !countDisplay || !statusDisplay || !soundButton) return;

  const player = { ...startingPosition };
  const foundPapers = new Set();
  let soundEnabled = false;
  let audioContext;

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

  function render() {
    drawWorld(context, player, foundPapers);
  }

  function openNearbyPaper() {
    if (dialog.open) return;
    const paper = papers.find((item) => {
      const distance = Math.abs(player.x - item.x) + Math.abs(player.y - item.y);
      return distance <= 1 && !foundPapers.has(item.id);
    });
    if (!paper) {
      statusDisplay.textContent = "No paper in reach. Walk closer to a crumpled paper.";
      return;
    }

    foundPapers.add(paper.id);
    countDisplay.textContent = `Papers ${foundPapers.size}/${papers.length}`;
    countDisplay.classList.remove("is-flipping");
    requestAnimationFrame(() => countDisplay.classList.add("is-flipping"));
    playTone(foundPapers.size === papers.length ? 660 : 440, 0.12);
    dialogContent.innerHTML = `
      <p class="eyebrow">PAPER ${foundPapers.size} / ${papers.length}</p>
      <div class="dialog-content">
        <h2 id="dialog-title">${foundPapers.size === papers.length ? "The last paper" : "A note unfolds"}</h2>
        <p>${paper.text}</p>
        ${foundPapers.size === papers.length ? `
          <div class="gift-line" aria-label="Tulip bouquet gift">
            <span class="tulip-mark" aria-hidden="true"></span>
            <p>A tulip bouquet is waiting with the last paper.</p>
          </div>
          <a class="button button-ink" href="assets/cv.pdf" download>Download my CV (PDF)</a>` : ""}
      </div>`;
    dialog.showModal();
    render();
  }

  function move(direction) {
    if (dialog.open) return;
    const next = { ...player };
    if (direction === "up") next.y -= 1;
    if (direction === "down") next.y += 1;
    if (direction === "left") next.x -= 1;
    if (direction === "right") next.x += 1;
    if (!isBlocked(next.x, next.y)) {
      player.x = next.x;
      player.y = next.y;
      playTone(220, 0.045);
      const nearby = papers.find((paper) =>
        !foundPapers.has(paper.id) &&
        Math.abs(player.x - paper.x) + Math.abs(player.y - paper.y) <= 1
      );
      statusDisplay.textContent = nearby
        ? "A crumpled paper is nearby."
        : "Use arrow keys or WASD to walk. Touch a paper by walking into it.";
      if (paperInReach(player)) openNearbyPaper();
      render();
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

  dialog.addEventListener("close", render);

  function gameLoop() {
    render();
    requestAnimationFrame(gameLoop);
  }

  render();
  requestAnimationFrame(gameLoop);
})();
