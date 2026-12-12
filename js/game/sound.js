(function () {
  const MAX_VOICES = 6;
  const MASTER_VOLUME = 0.3;
  const activeVoices = new Set();
  let audioContext = null;
  let masterGain = null;
  let noiseBuffer = null;
  let enabled = false;

  function createContext() {
    if (audioContext) return;
    const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextConstructor) throw new Error("Web Audio is not available in this browser.");
    audioContext = new AudioContextConstructor();
    masterGain = audioContext.createGain();
    masterGain.gain.value = MASTER_VOLUME;
    masterGain.connect(audioContext.destination);
    noiseBuffer = audioContext.createBuffer(1, audioContext.sampleRate, audioContext.sampleRate);
    const samples = noiseBuffer.getChannelData(0);
    for (let index = 0; index < samples.length; index += 1) {
      samples[index] = Math.random() * 2 - 1;
    }
  }

  function createVoice() {
    if (!enabled || activeVoices.size >= MAX_VOICES) return null;
    const voice = { nodes: [], sources: [], remaining: 0, released: false };
    voice.release = () => {
      if (voice.released) return;
      voice.released = true;
      voice.nodes.forEach((node) => {
        try {
          node.disconnect();
        } catch (error) {
          if (!(error instanceof DOMException)) throw error;
        }
      });
      activeVoices.delete(voice);
    };
    activeVoices.add(voice);
    return voice;
  }

  function registerSource(voice, source, nodes) {
    voice.sources.push(source);
    voice.nodes.push(...nodes, source);
    voice.remaining += 1;
    source.addEventListener("ended", () => {
      voice.remaining -= 1;
      if (voice.remaining === 0) voice.release();
    }, { once: true });
  }

  function scheduleTone(voice, frequency, start, duration, options = {}) {
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    oscillator.type = options.type || "sine";
    oscillator.frequency.setValueAtTime(frequency, start);
    if (options.endFrequency) oscillator.frequency.linearRampToValueAtTime(options.endFrequency, start + duration);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(options.volume || 0.06, start + Math.min(0.012, duration / 3));
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    oscillator.connect(gain);
    gain.connect(masterGain);
    registerSource(voice, oscillator, [gain]);
    oscillator.start(start);
    oscillator.stop(start + duration);
  }

  function scheduleNoise(voice, start, duration, options = {}) {
    const source = audioContext.createBufferSource();
    const filter = audioContext.createBiquadFilter();
    const gain = audioContext.createGain();
    source.buffer = noiseBuffer;
    filter.type = options.filter || "bandpass";
    filter.frequency.setValueAtTime(options.frequency || 900, start);
    if (options.endFrequency) filter.frequency.linearRampToValueAtTime(options.endFrequency, start + duration);
    filter.Q.value = options.q || 0.8;
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(options.volume || 0.045, start + Math.min(0.012, duration / 3));
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(masterGain);
    registerSource(voice, source, [filter, gain]);
    source.start(start);
    source.stop(start + duration);
  }

  function play(name) {
    if (!enabled || !audioContext || audioContext.state !== "running" || activeVoices.size >= MAX_VOICES) return;
    const voice = createVoice();
    if (!voice) return;
    const now = audioContext.currentTime + 0.005;

    switch (name) {
      case "toggle":
        scheduleTone(voice, 740, now, 0.07, { type: "sine", volume: 0.06 });
        break;
      case "footstep": {
        const pitch = 72 + Math.random() * 18;
        scheduleNoise(voice, now, 0.045, { filter: "lowpass", frequency: 250, volume: 0.045 });
        scheduleTone(voice, pitch, now, 0.055, { type: "triangle", volume: 0.035 });
        break;
      }
      case "paper-touch":
        scheduleNoise(voice, now, 0.13, { filter: "bandpass", frequency: 1100, endFrequency: 1800, volume: 0.055 });
        scheduleTone(voice, 390, now, 0.16, { type: "sine", endFrequency: 760, volume: 0.045 });
        break;
      case "cell-select":
        scheduleTone(voice, 440, now, 0.035, { type: "square", volume: 0.025 });
        break;
      case "digit-place":
        scheduleTone(voice, 620, now, 0.065, { type: "triangle", volume: 0.045 });
        break;
      case "conflict":
        scheduleTone(voice, 205, now, 0.11, { type: "triangle", endFrequency: 155, volume: 0.045 });
        break;
      case "card-flip":
        scheduleNoise(voice, now, 0.045, { filter: "highpass", frequency: 1500, volume: 0.025 });
        break;
      case "match":
        [659, 831, 1047].forEach((frequency, index) => scheduleTone(voice, frequency, now + index * 0.065, 0.15, { type: "sine", volume: 0.045 }));
        break;
      case "mismatch":
        scheduleTone(voice, 250, now, 0.12, { type: "triangle", endFrequency: 175, volume: 0.04 });
        break;
      case "maze-step":
        scheduleNoise(voice, now, 0.045, { filter: "highpass", frequency: 1850, volume: 0.02 });
        scheduleTone(voice, 720, now, 0.045, { type: "sine", volume: 0.035 });
        break;
      case "maze-bump":
        scheduleTone(voice, 165, now, 0.075, { type: "triangle", volume: 0.04 });
        break;
      case "jigsaw-pick":
        scheduleTone(voice, 500, now, 0.04, { type: "sine", volume: 0.03 });
        break;
      case "jigsaw-snap":
        scheduleTone(voice, 780, now, 0.055, { type: "square", volume: 0.035 });
        scheduleTone(voice, 590, now + 0.035, 0.075, { type: "triangle", volume: 0.04 });
        break;
      case "answer-select":
        scheduleTone(voice, 485, now, 0.045, { type: "square", volume: 0.03 });
        break;
      case "answer-wrong":
        scheduleTone(voice, 350, now, 0.16, { type: "triangle", endFrequency: 250, volume: 0.04 });
        break;
      case "answer-correct":
        [523, 659, 784].forEach((frequency, index) => scheduleTone(voice, frequency, now + index * 0.07, 0.15, { type: "sine", volume: 0.045 }));
        break;
      case "solve":
        [523, 659, 784, 1047].forEach((frequency, index) => scheduleTone(voice, frequency, now + index * 0.13, 0.19, { type: "triangle", volume: 0.05 }));
        break;
      case "paper-open":
        scheduleNoise(voice, now, 0.24, { filter: "bandpass", frequency: 450, endFrequency: 2100, volume: 0.055 });
        scheduleTone(voice, 520, now + 0.04, 0.18, { type: "sine", endFrequency: 790, volume: 0.035 });
        break;
      case "final-paper":
        [392, 494, 587, 698, 880, 1047, 1318, 1568].forEach((frequency, index) => {
          const start = now + index * 0.23;
          scheduleTone(voice, frequency, start, 0.32, { type: "sine", volume: 0.045 });
          scheduleTone(voice, frequency / 2, start, 0.34, { type: "triangle", volume: 0.025 });
        });
        break;
      default:
        voice.release();
    }

    if (voice.remaining === 0) voice.release();
  }

  async function setEnabled(next) {
    if (!next) {
      enabled = false;
      stopAll();
      if (audioContext && audioContext.state === "running") await audioContext.suspend();
      return;
    }
    createContext();
    await audioContext.resume();
    enabled = true;
    play("toggle");
  }

  function unlock() {
    if (!enabled || !audioContext || audioContext.state === "running") return;
    audioContext.resume().catch((error) => console.error("Unable to resume game audio:", error));
  }

  function stopAll() {
    if (!audioContext) return;
    activeVoices.forEach((voice) => {
      voice.sources.forEach((source) => {
        try {
          source.stop();
        } catch (error) {
          if (!(error instanceof DOMException)) throw error;
        }
      });
      voice.release();
    });
  }

  document.addEventListener("visibilitychange", () => {
    if (!audioContext || !enabled) return;
    if (document.hidden) {
      stopAll();
      audioContext.suspend().catch((error) => console.error("Unable to suspend game audio:", error));
    } else {
      audioContext.resume().catch((error) => console.error("Unable to resume game audio:", error));
    }
  });

  window.LibrarySound = { play, setEnabled, unlock, stopAll };
})();
