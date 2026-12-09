const {
  stations,
  bonusItem,
  startingPosition,
  isBlocked,
  drawWorld,
  stationInReach
} = window.LibraryWorld;
const { showStation, showBonus, showCertificate } = window.LibraryUI;

const canvas = document.querySelector("#game-canvas");
const context = canvas?.getContext("2d");
const dialog = document.querySelector("#station-dialog");
const dialogContent = document.querySelector("#dialog-content");
const countDisplay = document.querySelector("#stamp-count");
const statusDisplay = document.querySelector("#game-status");
const soundButton = document.querySelector("#sound-toggle");

const player = { ...startingPosition };
const stamps = new Set();
let foundBonus = false;
let soundEnabled = false;
let audioContext;
let certificateShown = false;
const interactButton = document.querySelector("#interact-button");

if (canvas && context && dialog && dialogContent && countDisplay && statusDisplay && soundButton && interactButton) {
  function playTone(frequency, duration = 0.07) {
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
    drawWorld(context, player, stamps, foundBonus);
  }

  function updateNearby() {
    const station = stationInReach(player);
    statusDisplay.textContent = station
      ? `${station.label} nearby — press E to open it.`
      : "Use arrow keys or WASD to walk. Stand beside a station and press E.";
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
      if (!foundBonus && player.x === bonusItem.x && player.y === bonusItem.y) {
        foundBonus = true;
        playTone(660, 0.14);
        statusDisplay.textContent = "You found the tucked-away note.";
        showBonus(dialog, dialogContent, updateNearby);
      } else {
        updateNearby();
      }
      render();
    }
  }

  function openNearbyStation() {
    const station = stationInReach(player);
    if (!station) {
      statusDisplay.textContent = "No station in reach. Walk closer to a desk, toolbox, bookshelf, noticeboard, or telephone.";
      return;
    }

    if (!stamps.has(station.id)) {
      stamps.add(station.id);
      countDisplay.textContent = `${stamps.size}/5`;
      countDisplay.classList.remove("is-flipping");
      requestAnimationFrame(() => countDisplay.classList.add("is-flipping"));
      playTone(440, 0.12);
    }

    showStation(dialog, dialogContent, station.id, updateNearby);
    render();

    if (stamps.size === stations.length && !certificateShown) {
      certificateShown = true;
      dialog.addEventListener("close", () => {
        if (stamps.size === stations.length) {
          showCertificate(dialog, dialogContent, updateNearby);
        }
      }, { once: true });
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
      arrowup: "up",
      w: "up",
      arrowdown: "down",
      s: "down",
      arrowleft: "left",
      a: "left",
      arrowright: "right",
      d: "right"
    };

    if (directions[key]) {
      event.preventDefault();
      move(directions[key]);
    } else if (key === "e" && !dialog.open) {
      event.preventDefault();
      openNearbyStation();
    }
  });

  document.querySelectorAll("[data-move]").forEach((button) => {
    button.addEventListener("click", () => move(button.dataset.move));
  });

  interactButton.addEventListener("click", openNearbyStation);

  soundButton.addEventListener("click", () => {
    soundEnabled = !soundEnabled;
    soundButton.setAttribute("aria-pressed", String(soundEnabled));
    soundButton.textContent = soundEnabled ? "Sound: on" : "Sound: off";
    if (soundEnabled) playTone(523, 0.09);
  });

  dialog.addEventListener("click", (event) => {
    if (event.target instanceof HTMLAnchorElement && event.target.href) {
      dialog.close();
    }
  });

  dialog.addEventListener("close", updateNearby);

  function gameLoop() {
    render();
    requestAnimationFrame(gameLoop);
  }

  updateNearby();
  requestAnimationFrame(gameLoop);
}
