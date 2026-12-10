// Elemen DOM
const micSelect = document.getElementById("micSelect");
const toggleMicBtn = document.getElementById("toggleMicBtn");
const muteBtn = document.getElementById("muteBtn");
const liveBadge = document.getElementById("liveBadge");
const liveStatusText = document.getElementById("liveStatusText");
const meterFill = document.getElementById("meterFill");
const levelLabel = document.getElementById("levelLabel");

const micVolume = document.getElementById("micVolume");
const micVolumeVal = document.getElementById("micVolumeVal");

const reverbType = document.getElementById("reverbType");
const reverbMix = document.getElementById("reverbMix");
const reverbMixVal = document.getElementById("reverbMixVal");

const echoMix = document.getElementById("echoMix");
const echoMixVal = document.getElementById("echoMixVal");
const echoTime = document.getElementById("echoTime");
const echoTimeVal = document.getElementById("echoTimeVal");
const echoFeedback = document.getElementById("echoFeedback");
const echoFeedbackVal = document.getElementById("echoFeedbackVal");

const bassGain = document.getElementById("bassGain");
const bassGainVal = document.getElementById("bassGainVal");
const trebleGain = document.getElementById("trebleGain");
const trebleGainVal = document.getElementById("trebleGainVal");

const agcToggle = document.getElementById("agcToggle");
const noiseToggle = document.getElementById("noiseToggle");
const aecToggle = document.getElementById("aecToggle");

const testRecordBtn = document.getElementById("testRecordBtn");
const playbackWrap = document.getElementById("playbackWrap");
const audioPlayback = document.getElementById("audioPlayback");
const presetButtons = document.querySelectorAll(".preset-btn");

// State Web Audio API
let audioCtx = null;
let currentStream = null;
let sourceNode = null;
let bassFilter = null;
let trebleFilter = null;
let compressorNode = null;
let micGainNode = null;

let dryGainNode = null;
let convolverNode = null;
let reverbWetGain = null;

let delayNode = null;
let echoToneFilter = null;
let echoFeedbackGain = null;
let echoWetGain = null;

let masterOutGain = null;
let analyserNode = null;
let recordDestNode = null;

let activeRecorder = null;
let animationId = null;
let isMicActive = false;
let isMuted = false;

// Cache Impulse Response agar pergantian ruangan instan & mulus
const irCache = {};

// Konfigurasi Preset Vokal
const PRESETS = {
  karaoke: {
    reverbType: "hall",
    reverbMix: 28,
    echoMix: 22,
    echoTime: 230,
    echoFeedback: 28,
    bassGain: 2,
    trebleGain: 3,
  },
  church: {
    reverbType: "church",
    reverbMix: 52,
    echoMix: 16,
    echoTime: 290,
    echoFeedback: 22,
    bassGain: 3,
    trebleGain: 2,
  },
  valley: {
    reverbType: "valley",
    reverbMix: 55,
    echoMix: 38,
    echoTime: 380,
    echoFeedback: 42,
    bassGain: 1,
    trebleGain: 3,
  },
  concert: {
    reverbType: "hall",
    reverbMix: 40,
    echoMix: 30,
    echoTime: 260,
    echoFeedback: 34,
    bassGain: 4,
    trebleGain: 4,
  },
  dry: {
    reverbType: "none",
    reverbMix: 0,
    echoMix: 0,
    echoTime: 200,
    echoFeedback: 0,
    bassGain: 0,
    trebleGain: 1,
  },
};

// Membuat simulasi Impulse Response (IR) akustik ruangan secara matematis
function getImpulseResponse(ctx, type) {
  if (type === "none") return null;
  const cacheKey = `${ctx.sampleRate}_${type}`;
  if (irCache[cacheKey]) return irCache[cacheKey];

  const sampleRate = ctx.sampleRate;
  let duration = 2.0;
  let decay = 2.5;
  let outputScale = 0.45;

  if (type === "studio") {
    duration = 0.75;
    decay = 3.8;
    outputScale = 0.55;
  } else if (type === "hall") {
    duration = 2.1;
    decay = 2.4;
    outputScale = 0.45;
  } else if (type === "church") {
    duration = 4.1;
    decay = 1.75;
    outputScale = 0.38;
  } else if (type === "valley") {
    duration = 5.2;
    decay = 1.45;
    outputScale = 0.42;
  }

  const length = Math.floor(sampleRate * duration);
  const impulse = ctx.createBuffer(2, length, sampleRate);

  for (let ch = 0; ch < 2; ch++) {
    const data = impulse.getChannelData(ch);
    let lpState = 0;

    for (let i = 0; i < length; i++) {
      const t = i / sampleRate;
      const progress = i / length;

      // White noise dasar
      let sample = Math.random() * 2 - 1;

      // Amplop peluruhan (decay)
      let envelope = Math.pow(1 - progress, decay);

      // Efek bloom (suara mengembang) khusus gereja
      if (type === "church" && t < 0.06) {
        envelope *= t / 0.06;
      }

      // Pantulan tebing berjarak khusus lembah (valley)
      if (type === "valley") {
        const taps = [0.14, 0.31, 0.52, 0.79, 1.12];
        let tapBoost = 0.35;
        for (let k = 0; k < taps.length; k++) {
          const dist = Math.abs(t - (taps[k] + ch * 0.018));
          if (dist < 0.035) {
            tapBoost += (1 - dist / 0.035) * (1.2 - k * 0.16);
          }
        }
        envelope *= tapBoost;
      }

      // Low-pass ringan agar gema terdengar hangat dan tidak menusuk telinga
      const raw = sample * envelope;
      lpState = lpState + 0.35 * (raw - lpState);
      data[i] = lpState * outputScale;
    }
  }

  irCache[cacheKey] = impulse;
  return impulse;
}

// Memuat daftar perangkat mikrofon (bawaan laptop / USB / jack eksternal)
async function loadMicrophones(activeDeviceId = "") {
  const devices = await navigator.mediaDevices.enumerateDevices();
  const audioInputs = devices.filter((d) => d.kind === "audioinput");
  const currentSelected = activeDeviceId || micSelect.value;

  micSelect.innerHTML = "";
  audioInputs.forEach((device, idx) => {
    const opt = document.createElement("option");
    opt.value = device.deviceId;
    opt.textContent = device.label || `Mikrofon ${idx + 1}`;
    micSelect.appendChild(opt);
  });

  if (currentSelected) {
    micSelect.value = currentSelected;
  }
  micSelect.disabled = false;
}

// Memulai pemrosesan audio vokal real-time
async function startMic() {
  stopMic(false);

  const constraints = {
    audio: {
      deviceId: micSelect.value ? { exact: micSelect.value } : undefined,
      autoGainControl: agcToggle.checked,
      noiseSuppression: noiseToggle.checked,
      echoCancellation: aecToggle.checked,
    },
  };

  try {
    currentStream = await navigator.mediaDevices.getUserMedia(constraints);
    const track = currentStream.getAudioTracks()[0];
    const activeId = track?.getSettings()?.deviceId || "";
    await loadMicrophones(activeId);

    audioCtx = new (window.AudioContext || window.webkitAudioContext)({
      latencyHint: "interactive",
    });
    if (audioCtx.state === "suspended") {
      await audioCtx.resume();
    }

    sourceNode = audioCtx.createMediaStreamSource(currentStream);

    // 1. EQ Vokal (Bass & Treble)
    bassFilter = audioCtx.createBiquadFilter();
    bassFilter.type = "lowshelf";
    bassFilter.frequency.value = 200;

    trebleFilter = audioCtx.createBiquadFilter();
    trebleFilter.type = "highshelf";
    trebleFilter.frequency.value = 3400;

    // 2. Limiter/Compressor halus agar teriakan nada tinggi tidak pecah di sound system
    compressorNode = audioCtx.createDynamicsCompressor();
    compressorNode.threshold.value = -14;
    compressorNode.knee.value = 12;
    compressorNode.ratio.value = 4;
    compressorNode.attack.value = 0.005;
    compressorNode.release.value = 0.15;

    // 3. Gain Utama Mic
    micGainNode = audioCtx.createGain();

    // 4. Jalur Dry (Suara langsung)
    dryGainNode = audioCtx.createGain();
    dryGainNode.gain.value = 1.0;

    // 5. Jalur Gema Ruangan (Reverb Convolver)
    convolverNode = audioCtx.createConvolver();
    reverbWetGain = audioCtx.createGain();

    // 6. Jalur Echo Penyanyi (Delay + Lowpass + Feedback)
    delayNode = audioCtx.createDelay(1.5);
    echoToneFilter = audioCtx.createBiquadFilter();
    echoToneFilter.type = "lowpass";
    echoToneFilter.frequency.value = 3000;
    echoFeedbackGain = audioCtx.createGain();
    echoWetGain = audioCtx.createGain();

    // 7. Master Output ke Sound System Laptop & Meter
    masterOutGain = audioCtx.createGain();
    masterOutGain.gain.value = 1.0;

    analyserNode = audioCtx.createAnalyser();
    analyserNode.fftSize = 256;

    recordDestNode = audioCtx.createMediaStreamDestination();

    // Merangkai jalur DSP
    sourceNode.connect(bassFilter);
    bassFilter.connect(trebleFilter);
    trebleFilter.connect(compressorNode);
    compressorNode.connect(micGainNode);

    // Cabang Dry
    micGainNode.connect(dryGainNode);
    dryGainNode.connect(masterOutGain);

    // Cabang Reverb (Gema)
    micGainNode.connect(convolverNode);
    convolverNode.connect(reverbWetGain);
    reverbWetGain.connect(masterOutGain);

    // Cabang Echo
    micGainNode.connect(delayNode);
    delayNode.connect(echoToneFilter);
    echoToneFilter.connect(echoWetGain);
    echoWetGain.connect(masterOutGain);
    echoToneFilter.connect(echoFeedbackGain);
    echoFeedbackGain.connect(delayNode);

    // Output Akhir -> Speaker Laptop / Sound System
    masterOutGain.connect(analyserNode);
    masterOutGain.connect(audioCtx.destination);
    masterOutGain.connect(recordDestNode);

    // Terapkan nilai slider terkini
    applyAllParameters();

    isMicActive = true;
    isMuted = false;
    updateStatusUI();
    renderMeter();
  } catch (err) {
    alert(
      "Tidak dapat mengakses mikrofon. Pastikan izin mikrofon di browser diizinkan.\nDetail: " +
        err.message
    );
  }
}

// Menghentikan mikrofon dan membersihkan node
function stopMic(resetUI = true) {
  if (activeRecorder && activeRecorder.state === "recording") {
    activeRecorder.stop();
  }
  activeRecorder = null;

  if (animationId) {
    cancelAnimationFrame(animationId);
    animationId = null;
  }
  if (currentStream) {
    currentStream.getTracks().forEach((t) => t.stop());
    currentStream = null;
  }
  if (audioCtx) {
    audioCtx.close();
    audioCtx = null;
  }

  if (resetUI) {
    isMicActive = false;
    isMuted = false;
    updateStatusUI();
    meterFill.style.width = "0%";
    levelLabel.textContent = "Siap";
  }
}

// Sinkronisasi seluruh parameter slider ke Web Audio nodes
function applyAllParameters() {
  const vol = Number(micVolume.value);
  const revType = reverbType.value;
  const revMix = Number(reverbMix.value);
  const eMix = Number(echoMix.value);
  const eTime = Number(echoTime.value);
  const eFeed = Number(echoFeedback.value);
  const bass = Number(bassGain.value);
  const treble = Number(trebleGain.value);

  micVolumeVal.textContent = `${vol}%`;
  reverbMixVal.textContent = `${revMix}%`;
  echoMixVal.textContent = `${eMix}%`;
  echoTimeVal.textContent = `${eTime} ms`;
  echoFeedbackVal.textContent = `${eFeed}%`;
  bassGainVal.textContent = `${bass >= 0 ? "+" : ""}${bass} dB`;
  trebleGainVal.textContent = `${treble >= 0 ? "+" : ""}${treble} dB`;

  if (!audioCtx) return;
  const now = audioCtx.currentTime;

  const targetMicGain = isMuted ? 0 : vol / 100;
  micGainNode.gain.setTargetAtTime(targetMicGain, now, 0.015);

  bassFilter.gain.setTargetAtTime(bass, now, 0.02);
  trebleFilter.gain.setTargetAtTime(treble, now, 0.02);

  // Update Impulse Response Reverb
  if (revType === "none") {
    convolverNode.buffer = null;
    reverbWetGain.gain.setTargetAtTime(0, now, 0.02);
  } else {
    const ir = getImpulseResponse(audioCtx, revType);
    if (convolverNode.buffer !== ir) {
      convolverNode.buffer = ir;
    }
    reverbWetGain.gain.setTargetAtTime((revMix / 100) * 1.4, now, 0.02);
  }

  // Update Echo
  delayNode.delayTime.setTargetAtTime(eTime / 1000, now, 0.02);
  echoWetGain.gain.setTargetAtTime((eMix / 100) * 1.1, now, 0.02);
  echoFeedbackGain.gain.setTargetAtTime(eFeed / 100, now, 0.02);
}

// Perbarui tampilan tombol & badge status
function updateStatusUI() {
  toggleMicBtn.textContent = isMicActive ? "Matikan Mic" : "Nyalakan Mic";
  toggleMicBtn.classList.toggle("active", isMicActive);

  muteBtn.disabled = !isMicActive;
  muteBtn.textContent = isMuted ? "Unmute (M)" : "Mute (M)";
  muteBtn.classList.toggle("is-muted", isMuted);

  testRecordBtn.disabled = !isMicActive;

  liveBadge.classList.remove("live", "muted");
  if (!isMicActive) {
    liveStatusText.textContent = "Mic Mati";
  } else if (isMuted) {
    liveBadge.classList.add("muted");
    liveStatusText.textContent = "Mic Di-Mute";
  } else {
    liveBadge.classList.add("live");
    liveStatusText.textContent = "Live ke Output Audio";
  }
}

// Visualisasi VU Meter Real-time
function renderMeter() {
  if (!analyserNode) return;
  const bufferLength = analyserNode.fftSize;
  const dataArray = new Uint8Array(bufferLength);

  const loop = () => {
    analyserNode.getByteTimeDomainData(dataArray);
    let sum = 0;
    for (let i = 0; i < bufferLength; i++) {
      const n = (dataArray[i] - 128) / 128;
      sum += n * n;
    }
    const rms = Math.sqrt(sum / bufferLength);
    const pct = isMuted ? 0 : Math.min(100, Math.round(rms * 360));

    meterFill.style.width = `${pct}%`;

    if (isMuted) {
      meterFill.style.backgroundColor = "#f59e0b";
      levelLabel.textContent = "Senyap (Mute)";
    } else if (pct > 88) {
      meterFill.style.backgroundColor = "#ef4444";
      levelLabel.textContent = "Terlalu Keras! Kecilkan Volume Mic";
    } else if (pct > 62) {
      meterFill.style.backgroundColor = "#f59e0b";
      levelLabel.textContent = "Vokal Lantang (Optimal)";
    } else {
      meterFill.style.backgroundColor = "#22c55e";
      levelLabel.textContent = pct > 3 ? "Normal" : "Menunggu Suara...";
    }

    animationId = requestAnimationFrame(loop);
  };

  loop();
}

// Terapkan preset vokal
function applyPreset(presetKey) {
  const cfg = PRESETS[presetKey];
  if (!cfg) return;

  reverbType.value = cfg.reverbType;
  reverbMix.value = cfg.reverbMix;
  echoMix.value = cfg.echoMix;
  echoTime.value = cfg.echoTime;
  echoFeedback.value = cfg.echoFeedback;
  bassGain.value = cfg.bassGain;
  trebleGain.value = cfg.trebleGain;

  presetButtons.forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.preset === presetKey);
  });

  applyAllParameters();
}

// Event Listeners
toggleMicBtn.addEventListener("click", () => {
  if (isMicActive) {
    stopMic(true);
  } else {
    startMic();
  }
});

muteBtn.addEventListener("click", () => {
  if (!isMicActive) return;
  isMuted = !isMuted;
  applyAllParameters();
  updateStatusUI();
});

// Pintasan keyboard 'M' untuk Mute cepat saat bernyanyi
document.addEventListener("keydown", (e) => {
  if (e.target.tagName === "INPUT" || e.target.tagName === "SELECT") return;
  if (e.key.toLowerCase() === "m" && isMicActive) {
    isMuted = !isMuted;
    applyAllParameters();
    updateStatusUI();
  }
});

// Update semua slider secara real-time
[micVolume, reverbType, reverbMix, echoMix, echoTime, echoFeedback, bassGain, trebleGain].forEach(
  (el) => {
    el.addEventListener("input", () => {
      // Hapus highlight preset jika user mengubah parameter manual
      if (el !== micVolume) {
        presetButtons.forEach((b) => b.classList.remove("active"));
      }
      applyAllParameters();
    });
  }
);

presetButtons.forEach((btn) => {
  btn.addEventListener("click", () => applyPreset(btn.dataset.preset));
});

// Restart mic saat ganti perangkat atau toggle pemrosesan browser
[micSelect, agcToggle, noiseToggle, aecToggle].forEach((el) => {
  el.addEventListener("change", () => {
    if (isMicActive) startMic();
  });
});

// Rekam cek suara 5 detik
testRecordBtn.addEventListener("click", () => {
  if (!recordDestNode) return;

  const chunks = [];
  activeRecorder = new MediaRecorder(recordDestNode.stream);

  activeRecorder.ondataavailable = (e) => {
    if (e.data.size > 0) chunks.push(e.data);
  };

  activeRecorder.onstop = () => {
    if (chunks.length > 0) {
      const blob = new Blob(chunks, { type: "audio/webm" });
      audioPlayback.src = URL.createObjectURL(blob);
      playbackWrap.classList.remove("hidden");
    }
    testRecordBtn.disabled = !isMicActive;
    testRecordBtn.textContent = "🎧 Rekam Cek Suara (5 Detik)";
    activeRecorder = null;
  };

  activeRecorder.start();
  testRecordBtn.disabled = true;
  testRecordBtn.textContent = "Merekam 5 detik...";

  setTimeout(() => {
    if (activeRecorder && activeRecorder.state === "recording") {
      activeRecorder.stop();
    }
  }, 5000);
});
