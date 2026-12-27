/* ==========================================================================
   ECO - MIND — Single-Window Voice, Entity Visuals & Botpress v3.7 Bridge
   Zero mutation of window.botpress.init (compatible with frozen v3.7 objects)
   ========================================================================== */

(function () {
  "use strict";

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

  const escapeHtml = (str) =>
    String(str).replace(/[&<>"']/g, (ch) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
    }[ch]));

  const stripHtml = (html) => {
    const d = document.createElement("div");
    d.innerHTML = html;
    return (d.textContent || d.innerText || "").replace(/\s+/g, " ").trim();
  };

  /* ------------------------------------------------------------------------
     EventBus Stream
     ------------------------------------------------------------------------ */
  const EventBus = {
    el: $("#eventLog"),
    emit(type, msg) {
      if (!this.el) return;
      const t = new Date().toTimeString().slice(0, 8);
      const row = document.createElement("div");
      row.className = "ev";
      row.innerHTML = `<span class="t">${t}</span> <span class="${type}">[${type}]</span> ${escapeHtml(msg)}`;
      this.el.appendChild(row);
      while (this.el.children.length > 50) this.el.removeChild(this.el.firstChild);
      this.el.scrollTop = this.el.scrollHeight;
    },
  };

  /* ------------------------------------------------------------------------
     Sync Botpress v3.7 DOM node + Entity Overlay to #ecoMindStage rect
     (Uses fixed positioning — NEVER reparents iframe, so ZERO reloads!)
     ------------------------------------------------------------------------ */
  const stageEl = $("#ecoMindStage");
  const embedHost = $("#bp-embedded-webchat");
  const overlayEl = $("#entityOverlay");
  const stageLoading = $("#stageLoading");
  let dockedNodes = [];

  function findBotpressFloatingNodes() {
    // Only touch nodes floating outside #bp-embedded-webchat (e.g. if old cached config fires)
    const candidates = [
      document.querySelector("#bp-web-widget-container"),
      ...document.querySelectorAll(".bpWebchat"),
      ...document.querySelectorAll('body > iframe[title*="Botpress" i]'),
      ...document.querySelectorAll('body > iframe[src*="botpress" i]'),
      ...document.querySelectorAll('body > iframe[src*="bpcontent" i]'),
      ...document.querySelectorAll('body > div[id*="bp-webchat"]'),
    ].filter((el) => el && (!embedHost || !embedHost.contains(el)) && el !== embedHost);
    return [...new Set(candidates)];
  }

  function hideBotpressFabs() {
    document.querySelectorAll(
      ".bpFab, [class*='bpFab'], [id*='bp-web-widget-fab'], button[aria-label*='Open chat' i], button[aria-label*='chat' i][style*='position: fixed']"
    ).forEach((el) => {
      if (embedHost && embedHost.contains(el)) return;
      el.style.setProperty("display", "none", "important");
      el.style.setProperty("visibility", "hidden", "important");
      el.style.setProperty("pointer-events", "none", "important");
    });
  }

  function syncStageRect() {
    const r = stageEl.getBoundingClientRect();
    // Keep Entity Overlay locked perfectly over the single ECO - MIND window
    overlayEl.style.left = `${r.left}px`;
    overlayEl.style.top = `${r.top}px`;
    overlayEl.style.width = `${r.width}px`;
    overlayEl.style.height = `${r.height}px`;

    hideBotpressFabs();

    // Check if Botpress mounted natively inside #bp-embedded-webchat
    const mountedInline = Boolean(embedHost && embedHost.children.length > 0);
    if (mountedInline && stageLoading) {
      stageLoading.style.display = "none";
    }

    // Also dock any floating Botpress popup/iframe flush inside the exact same window
    dockedNodes = findBotpressFloatingNodes();
    dockedNodes.forEach((node) => {
      node.style.setProperty("position", "fixed", "important");
      node.style.setProperty("left", `${r.left}px`, "important");
      node.style.setProperty("top", `${r.top}px`, "important");
      node.style.setProperty("width", `${r.width}px`, "important");
      node.style.setProperty("height", `${r.height}px`, "important");
      node.style.setProperty("right", "auto", "important");
      node.style.setProperty("bottom", "auto", "important");
      node.style.setProperty("max-width", "none", "important");
      node.style.setProperty("max-height", "none", "important");
      node.style.setProperty("margin", "0", "important");
      node.style.setProperty("border-radius", "0", "important");
      node.style.setProperty("box-shadow", "none", "important");
      node.style.setProperty("z-index", "15", "important");

      if (node.tagName !== "IFRAME") {
        node.querySelectorAll("iframe, .bpWebchat").forEach((inner) => {
          inner.style.setProperty("position", "absolute", "important");
          inner.style.setProperty("inset", "0", "important");
          inner.style.setProperty("width", "100%", "important");
          inner.style.setProperty("height", "100%", "important");
          inner.style.setProperty("max-width", "none", "important");
          inner.style.setProperty("max-height", "none", "important");
          inner.style.setProperty("border-radius", "0", "important");
          inner.style.setProperty("border", "0", "important");
          inner.style.setProperty("box-shadow", "none", "important");
        });
      }
    });

    if (dockedNodes.length > 0 && stageLoading) {
      stageLoading.style.display = "none";
    }
  }

  /* ------------------------------------------------------------------------
     Luminous 60fps Center Entity Core (appears when talking/thinking/speaking)
     ------------------------------------------------------------------------ */
  const Entity = {
    canvas: $("#ecoMindEntityCanvas"),
    badge: $("#entityStateBadge"),
    caption: $("#entityCaption"),
    ctx: null,
    state: "idle", // "idle" | "listening" | "thinking" | "speaking"
    time: 0,
    amp: 0,
    targetAmp: 0,
    audioStream: null,
    audioCtx: null,
    analyser: null,
    freqData: null,

    init() {
      this.ctx = this.canvas.getContext("2d");
      this.loop = this.loop.bind(this);
      requestAnimationFrame(this.loop);
    },

    setState(next, text) {
      this.state = next;
      overlayEl.dataset.state = next;
      stageEl.dataset.state = next;
      const visible = next !== "idle";
      overlayEl.classList.toggle("visible", visible);

      const labels = {
        listening: "LISTENING",
        thinking: "THINKING",
        speaking: "SPEAKING",
        idle: "READY",
      };
      this.badge.textContent = labels[next] || "READY";
      if (text) this.caption.textContent = text;
      syncStageRect();
    },

    async attachMic() {
      if (this.analyser || !navigator.mediaDevices?.getUserMedia) return;
      try {
        this.audioStream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const Ctx = window.AudioContext || window.webkitAudioContext;
        this.audioCtx = this.audioCtx || new Ctx();
        const src = this.audioCtx.createMediaStreamSource(this.audioStream);
        this.analyser = this.audioCtx.createAnalyser();
        this.analyser.fftSize = 128;
        src.connect(this.analyser);
        this.freqData = new Uint8Array(this.analyser.frequencyBinCount);
      } catch { /* graceful organic pulse fallback */ }
    },

    detachMic() {
      if (this.audioStream) {
        this.audioStream.getTracks().forEach((t) => t.stop());
        this.audioStream = null;
      }
      this.analyser = null;
      this.freqData = null;
    },

    palette() {
      if (this.state === "listening") return { c1: [251, 113, 133], c2: [30, 185, 128], core: "rgba(255,224,230,0.95)" };
      if (this.state === "thinking") return { c1: [245, 158, 11], c2: [34, 211, 238], core: "rgba(255,244,214,0.95)" };
      if (this.state === "speaking") return { c1: [34, 211, 238], c2: [30, 185, 128], core: "rgba(220,252,255,0.95)" };
      return { c1: [30, 185, 128], c2: [34, 211, 238], core: "rgba(218,253,239,0.9)" };
    },

    loop() {
      const ctx = this.ctx;
      const W = this.canvas.width;
      const H = this.canvas.height;
      const cx = W / 2;
      const cy = H / 2;

      if (this.state !== "idle") {
        const speed = this.state === "thinking" ? 0.048 : this.state === "listening" ? 0.036 : 0.032;
        this.time += speed;

        if (this.state === "listening" && this.analyser && this.freqData) {
          this.analyser.getByteFrequencyData(this.freqData);
          let sum = 0;
          for (let i = 0; i < this.freqData.length; i++) sum += this.freqData[i];
          this.targetAmp = Math.min(1, sum / this.freqData.length / 80);
        } else if (this.state === "speaking") {
          this.targetAmp = 0.45 + 0.35 * Math.abs(Math.sin(this.time * 2.5)) + 0.14 * Math.sin(this.time * 6.1);
        } else {
          this.targetAmp = 0.3 + 0.16 * Math.sin(this.time * 3);
        }
        this.amp += (this.targetAmp - this.amp) * 0.18;

        ctx.clearRect(0, 0, W, H);
        const { c1, c2, core } = this.palette();
        const baseR = 92 + this.amp * 30;

        // Soft glowing aura
        const aura = ctx.createRadialGradient(cx, cy, baseR * 0.15, cx, cy, baseR * 1.9);
        aura.addColorStop(0, `rgba(${c1[0]},${c1[1]},${c1[2]},${0.35 + this.amp * 0.25})`);
        aura.addColorStop(0.55, `rgba(${c2[0]},${c2[1]},${c2[2]},${0.14 + this.amp * 0.12})`);
        aura.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = aura;
        ctx.beginPath();
        ctx.arc(cx, cy, baseR * 1.9, 0, Math.PI * 2);
        ctx.fill();

        // 3 harmonic plasma ribbons
        for (let layer = 0; layer < 3; layer++) {
          const pts = 96;
          const color = layer % 2 === 0 ? c1 : c2;
          ctx.beginPath();
          for (let i = 0; i <= pts; i++) {
            const ang = (i / pts) * Math.PI * 2;
            const wave =
              Math.sin(ang * (3 + layer) + this.time * (1.8 + layer * 0.6)) * (6 + this.amp * 22) +
              Math.cos(ang * (5 - layer) - this.time * 1.4) * (3 + this.amp * 12);
            const r = baseR + layer * 9 + wave;
            const x = cx + Math.cos(ang) * r;
            const y = cy + Math.sin(ang) * r;
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.closePath();
          ctx.strokeStyle = `rgba(${color[0]},${color[1]},${color[2]},${0.72 - layer * 0.18})`;
          ctx.lineWidth = 2.5 - layer * 0.5;
          ctx.stroke();
        }

        // Orbiting energy particles
        for (let i = 0; i < 30; i++) {
          const ang = (i / 30) * Math.PI * 2 + this.time * (i % 2 === 0 ? 0.58 : -0.46);
          const wobble = Math.sin(this.time * 2.1 + i) * (8 + this.amp * 18);
          const r = baseR + 28 + wobble;
          ctx.fillStyle = `rgba(${i % 2 === 0 ? c1.join(",") : c2.join(",")},0.82)`;
          ctx.beginPath();
          ctx.arc(cx + Math.cos(ang) * r, cy + Math.sin(ang) * r, 1.6 + (i % 3) * 0.7 + this.amp * 1.5, 0, Math.PI * 2);
          ctx.fill();
        }

        // Inner luminous sphere
        const sphere = ctx.createRadialGradient(cx - 18, cy - 22, 8, cx, cy, baseR * 0.74);
        sphere.addColorStop(0, core);
        sphere.addColorStop(0.36, `rgba(${c2[0]},${c2[1]},${c2[2]},0.65)`);
        sphere.addColorStop(0.75, `rgba(${c1[0]},${c1[1]},${c1[2]},0.28)`);
        sphere.addColorStop(1, "rgba(5,16,18,0.08)");
        ctx.fillStyle = sphere;
        ctx.beginPath();
        ctx.arc(cx, cy, baseR * 0.72, 0, Math.PI * 2);
        ctx.fill();
      }

      requestAnimationFrame(this.loop);
    },
  };

  /* ------------------------------------------------------------------------
     Extract plain text from Botpress v3.7 message event payloads
     ------------------------------------------------------------------------ */
  function extractBotpressText(evt) {
    if (!evt) return "";
    if (typeof evt === "string") return evt;
    if (evt.payload?.text) return evt.payload.text;
    if (evt.block?.text) return evt.block.text;
    if (evt.message?.payload?.text) return evt.message.payload.text;
    if (evt.text) return evt.text;
    return "";
  }

  /* ------------------------------------------------------------------------
     Main Controller
     ------------------------------------------------------------------------ */
  function main() {
    Entity.init();
    EventBus.emit("sys", "ECO - MIND unified window initialized");

    const layout = $("#emLayout");
    const modeStatusText = $("#modeStatusText");
    const primVoice = $("#primVoice");
    const primTts = $("#primTts");
    const teleTurns = $("#teleTurns");
    const micBtn = $("#micBtn");
    const micBtnLabel = $("#micBtnLabel");
    const wakeToggleBtn = $("#wakeToggleBtn");
    const ttsToggleBtn = $("#ttsToggleBtn");
    const ttsLabel = $("#ttsLabel");
    const entityWrap = $("#entityWrap");
    const entityDismissBtn = $("#entityDismissBtn");

    let bpReady = false;
    let bpBound = false;
    let turns = 0;
    let ttsEnabled = true;
    let wakeEnabled = false;
    let isListening = false;
    let isWakeLoop = false;
    let manualStop = false;
    let recognition = null;
    let audioCtx = null;
    let lastUserSent = "";
    let thinkingTimer = null;
    const pendingPrompts = [];

    // Observe layout size & Botpress DOM injection
    const ro = new ResizeObserver(syncStageRect);
    ro.observe(stageEl);
    window.addEventListener("resize", syncStageRect);
    const mo = new MutationObserver(() => syncStageRect());
    mo.observe(document.body, { childList: true, subtree: false });
    if (embedHost) mo.observe(embedHost, { childList: true, subtree: true });
    syncStageRect();

    $("#toggleRailBtn").addEventListener("click", () => {
      layout.classList.toggle("rail-collapsed");
      setTimeout(syncStageRect, 220);
    });

    const playChime = (kind = "start") => {
      try {
        const Ctx = window.AudioContext || window.webkitAudioContext;
        if (!Ctx) return;
        audioCtx = audioCtx || new Ctx();
        if (audioCtx.state === "suspended") audioCtx.resume();
        const osc = audioCtx.createOscillator();
        const g = audioCtx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(kind === "start" ? 520 : 720, audioCtx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(kind === "start" ? 880 : 480, audioCtx.currentTime + 0.11);
        g.gain.setValueAtTime(0.055, audioCtx.currentTime);
        g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.14);
        osc.connect(g);
        g.connect(audioCtx.destination);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.15);
      } catch { /* ignore */ }
    };

    const speak = (rawText, showEntity = true, onDone) => {
      const clean = stripHtml(rawText).slice(0, 420);
      if (!("speechSynthesis" in window) || !ttsEnabled || !clean) {
        if (Entity.state === "thinking" || Entity.state === "speaking") Entity.setState("idle");
        if (onDone) onDone();
        return;
      }
      try {
        window.speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(clean);
        u.rate = 1.02;
        const voices = window.speechSynthesis.getVoices();
        const pref = voices.find((v) => /en-(IN|GB|US)/i.test(v.lang)) || voices.find((v) => /^en/i.test(v.lang));
        if (pref) u.voice = pref;
        u.onstart = () => {
          if (showEntity) Entity.setState("speaking", clean.slice(0, 180) + (clean.length > 180 ? "…" : ""));
        };
        u.onend = () => {
          if (Entity.state === "speaking") Entity.setState("idle");
          if (onDone) onDone();
        };
        u.onerror = () => {
          if (Entity.state === "speaking") Entity.setState("idle");
          if (onDone) onDone();
        };
        window.speechSynthesis.speak(u);
      } catch {
        Entity.setState("idle");
        if (onDone) onDone();
      }
    };

    /* --------------------------------------------------------------------
       Navigation & Control Voice Commands
       -------------------------------------------------------------------- */
    const tryControlCommand = (raw) => {
      const q = raw.toLowerCase().trim();
      const navMap = [
        [/(open|show|go to|take me to).*(energy|power|modelling|model)/, "index.html#energy", "Opening the energy audit."],
        [/(open|show|go to|take me to).*(water|waste|plastic|rainwater)/, "index.html#waste-water", "Opening waste and the water plan."],
        [/(open|show|go to|take me to).*(campus|green corner|oasis|blueprint|map)/, "index.html#campus", "Opening the campus master plan."],
        [/(open|show|go to|take me to).*(mindful|4r|survey)/, "index.html#mindfulness", "Opening the 4R mindfulness section."],
        [/(open|show|go to|take me to).*(formula|commitment|calculator)/, "index.html#commitments", "Opening the formula lab."],
        [/(open|show|go to|take me to).*(team|members)/, "index.html#team", "Opening Team EcoPulse."],
        [/(back to|go to|open)\s*(home|main|ecopulse)/, "index.html", "Returning to EcoPulse home."],
      ];
      if (/\b(clear|reset|new|restart)\s*(chat|session|conversation)\b/.test(q)) {
        $("#resetBtn").click();
        return true;
      }
      if (/\b(mute|voice off|silence|stop talking)\b/.test(q)) {
        ttsEnabled = false;
        ttsToggleBtn.classList.remove("active");
        ttsToggleBtn.setAttribute("aria-pressed", "false");
        ttsLabel.textContent = "Voice Reply: Off";
        primTts.textContent = "Off";
        window.speechSynthesis?.cancel();
        Entity.setState("idle");
        EventBus.emit("voice", "Voice reply muted");
        return true;
      }
      if (/\b(unmute|voice on)\b/.test(q)) {
        ttsEnabled = true;
        ttsToggleBtn.classList.add("active");
        ttsToggleBtn.setAttribute("aria-pressed", "true");
        ttsLabel.textContent = "Voice Reply: On";
        primTts.textContent = "On";
        speak("Voice replies are enabled.");
        EventBus.emit("voice", "Voice reply unmuted");
        return true;
      }
      for (const [rx, href, say] of navMap) {
        if (rx.test(q)) {
          EventBus.emit("voice", `navigate -> ${href}`);
          if (ttsEnabled) speak(say, true, () => { window.location.href = href; });
          else window.location.href = href;
          return true;
        }
      }
      return false;
    };

    /* --------------------------------------------------------------------
       Dispatch Voice / Quick Command directly to live Botpress v3.7 chat
       -------------------------------------------------------------------- */
    const sendToBotpress = async (raw, showThinkingEntity = true) => {
      const clean = raw.trim();
      if (!clean) return;
      if (tryControlCommand(clean)) return;

      lastUserSent = clean;
      turns++;
      teleTurns.textContent = String(turns);

      if (showThinkingEntity) {
        Entity.setState("thinking", `“${clean}”`);
        clearTimeout(thinkingTimer);
        thinkingTimer = setTimeout(() => {
          if (Entity.state === "thinking") Entity.setState("idle");
        }, 7000);
      }

      if (bpReady && window.botpress?.sendMessage) {
        EventBus.emit("bp", `send: "${clean.slice(0, 48)}"`);
        try {
          window.botpress.open?.();
          await window.botpress.sendMessage(clean);
        } catch (err) {
          EventBus.emit("sys", `sendMessage note: ${err.message}`);
          Entity.setState("idle");
        }
      } else {
        pendingPrompts.push(clean);
        EventBus.emit("bp", `queued (${pendingPrompts.length}) — waiting for webchat:ready`);
      }
    };

    /* --------------------------------------------------------------------
       Safely attach listeners to the hard-coded Botpress v3.7 instance
       (NO overwriting of window.botpress.init!)
       -------------------------------------------------------------------- */
    const bindBotpress = () => {
      if (bpBound || !window.botpress || typeof window.botpress.on !== "function") return false;
      bpBound = true;
      EventBus.emit("bp", "Attached listeners to Botpress v3.7 runtime");

      window.botpress.on("webchat:initialized", () => {
        EventBus.emit("bp", "webchat:initialized");
        window.botpress.open?.();
        setTimeout(syncStageRect, 120);
      });

      window.botpress.on("webchat:ready", () => {
        bpReady = true;
        modeStatusText.textContent = "Live · Botpress v3.7";
        EventBus.emit("bp", "webchat:ready — ECO - MIND online");
        window.botpress.open?.();
        setTimeout(syncStageRect, 150);
        setTimeout(syncStageRect, 600);
        while (pendingPrompts.length > 0) {
          const p = pendingPrompts.shift();
          EventBus.emit("bp", `flushing queued: "${p.slice(0, 38)}"`);
          window.botpress.sendMessage?.(p);
        }
      });

      window.botpress.on("webchat:opened", () => {
        syncStageRect();
      });

      window.botpress.on("message", (evt) => {
        const text = extractBotpressText(evt);
        const dir = evt?.direction || "";
        if (dir === "outgoing" || evt?.isUser) return;
        if (!text || text.trim() === lastUserSent.trim()) return;
        clearTimeout(thinkingTimer);
        turns++;
        teleTurns.textContent = String(turns);
        EventBus.emit("bp", `reply: "${text.slice(0, 52)}"`);
        // Speak every ECO - MIND reply aloud & pulse the Entity Core in the center!
        if (ttsEnabled) {
          speak(text, true);
        } else if (Entity.state === "thinking") {
          Entity.setState("idle");
        }
      });

      window.botpress.on("messageSent", () => {
        EventBus.emit("bp", "outbound message dispatched");
      });

      // Register event listeners FIRST, then call init() directly with embeddedChatId
      // (Exact credentials extracted from 20261220072525-W0UAATD2.js — zero stale cache, zero bubble!)
      if (!window.__ecoMindBpInitDone && typeof window.botpress.init === "function") {
        window.__ecoMindBpInitDone = true;
        try {
          window.botpress.init({
            botId: "332be8d7-624b-49df-8f72-0e3682228562",
            clientId: "2964cb07-acd3-46f8-8347-4dc63a8522b0",
            configuration: {
              version: "v2",
              botName: "ECO - MIND",
              color: "#1EB980",
              variant: "solid",
              headerVariant: "solid",
              themeMode: "dark",
              fontFamily: "inter",
              radius: 2,
              feedbackEnabled: false,
              soundEnabled: false,
              embeddedChatId: "bp-embedded-webchat",
              proactiveMessageEnabled: false,
              conversationHistory: false,
              homePageEnabled: false,
              mainCardEnabled: false,
              conversationStartersEnabled: false,
            },
          });
          EventBus.emit("bp", "Initialized embeddedChatId='bp-embedded-webchat'");
        } catch (err) {
          EventBus.emit("sys", `init note: ${err.message}`);
        }
      }

      // Open immediately if ready
      try { window.botpress.open?.(); } catch { /* ignore */ }
      setTimeout(syncStageRect, 200);
      return true;
    };

    // Poll briefly until hard-coded inject.js + bpcontent.cloud finish loading
    let polls = 0;
    const waitTimer = setInterval(() => {
      polls++;
      syncStageRect();
      if (bindBotpress() || polls > 80) {
        clearInterval(waitTimer);
        if (!bpBound) {
          modeStatusText.textContent = "Offline / Blocked";
          if (stageLoading) {
            $("#stageLoadingText").textContent = "Botpress v3.7 script did not load — check internet connection or ad-blocker.";
          }
          EventBus.emit("sys", "Botpress v3.7 global did not initialize within 20s");
        }
      }
    }, 250);

    // Keep docked position tight during the first few seconds as Botpress finishes animating
    [500, 1200, 2500, 4500].forEach((ms) => setTimeout(syncStageRect, ms));

    /* --------------------------------------------------------------------
       Web Speech API — Push-to-Talk & "Hey Eco Mind" Wake Word
       -------------------------------------------------------------------- */
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) primVoice.textContent = "Unsupported";

    const stopVoice = (disableWake = false) => {
      manualStop = true;
      if (disableWake) {
        wakeEnabled = false;
        wakeToggleBtn.classList.remove("active");
        wakeToggleBtn.setAttribute("aria-pressed", "false");
      }
      if (recognition) {
        try { recognition.stop(); } catch { /* ignore */ }
      }
      isListening = false;
      micBtn.classList.remove("listening");
      micBtn.setAttribute("aria-pressed", "false");
      micBtnLabel.textContent = "Voice";
      Entity.detachMic();
      if (Entity.state === "listening") Entity.setState("idle");
      primVoice.textContent = SpeechRec ? (wakeEnabled ? "Wake On" : "Ready") : "Unsupported";
    };

    const startVoice = async (continuousWake = false) => {
      if (!SpeechRec) {
        primVoice.textContent = "Unsupported";
        Entity.setState("listening", "Voice commands require Chrome, Edge, or Safari.");
        EventBus.emit("voice", "SpeechRecognition unsupported in this browser");
        return;
      }

      window.speechSynthesis?.cancel();
      if (recognition) {
        manualStop = true;
        try { recognition.abort(); } catch { /* ignore */ }
      }

      manualStop = false;
      isWakeLoop = continuousWake;
      recognition = new SpeechRec();
      recognition.lang = "en-IN";
      recognition.interimResults = true;
      recognition.continuous = continuousWake;
      recognition.maxAlternatives = 1;

      if (!continuousWake) await Entity.attachMic();

      recognition.onstart = () => {
        isListening = true;
        if (!continuousWake) {
          playChime("start");
          micBtn.classList.add("listening");
          micBtn.setAttribute("aria-pressed", "true");
          micBtnLabel.textContent = "Listening";
          primVoice.textContent = "Listening…";
          Entity.setState("listening", "Speak your command to ECO - MIND…");
          EventBus.emit("voice", "mic listening (en-IN)");
        } else {
          primVoice.textContent = "Wake On";
          EventBus.emit("voice", 'wake-word armed: "Hey Eco Mind"');
        }
      };

      recognition.onresult = (event) => {
        let interim = "";
        let finalText = "";
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const piece = event.results[i][0].transcript;
          if (event.results[i].isFinal) finalText += piece;
          else interim += piece;
        }
        if (interim.trim() && !continuousWake) {
          Entity.caption.textContent = `“${interim.trim()}”`;
        }
        if (finalText.trim()) {
          const text = finalText.trim();
          if (continuousWake) {
            // Wake word: "Hey Eco Mind", "Ok Eco Mind", or "Eco Mind"
            const m = text.match(/(?:hey\s+|ok\s+|okay\s+)?eco[\s\-]*mind[,\s:]*(.+)/i);
            if (m && m[1].trim()) {
              playChime("start");
              EventBus.emit("voice", `wake word matched: "${m[1].trim()}"`);
              sendToBotpress(m[1].trim(), true);
            } else if (/^(?:hey\s+|ok\s+|okay\s+)?eco[\s\-]*mind$/i.test(text)) {
              playChime("start");
              Entity.setState("listening", "Yes? Listening…");
              speak("Yes, I'm listening.", true, () => startVoice(false));
            }
          } else {
            playChime("done");
            EventBus.emit("voice", `transcript: "${text}"`);
            stopVoice(false);
            sendToBotpress(text, true);
          }
        }
      };

      recognition.onerror = (e) => {
        if (e.error === "no-speech" || e.error === "aborted") return;
        EventBus.emit("voice", `error: ${e.error}`);
        if (e.error === "not-allowed") {
          stopVoice(true);
          Entity.setState("listening", "Microphone blocked — allow mic permission in the address bar and try again.");
        }
      };

      recognition.onend = () => {
        isListening = false;
        micBtn.classList.remove("listening");
        micBtnLabel.textContent = "Voice";
        if (wakeEnabled && !manualStop) {
          setTimeout(() => { if (wakeEnabled && !manualStop) startVoice(true); }, 300);
          return;
        }
        Entity.detachMic();
        if (Entity.state === "listening") Entity.setState("idle");
        primVoice.textContent = SpeechRec ? (wakeEnabled ? "Wake On" : "Ready") : "Unsupported";
      };

      try { recognition.start(); } catch (err) { EventBus.emit("voice", err.message); }
    };

    const toggleTalk = () => {
      if (Entity.state === "speaking" || Entity.state === "thinking") {
        clearTimeout(thinkingTimer);
        window.speechSynthesis?.cancel();
        Entity.setState("idle");
        return;
      }
      if (isListening && !isWakeLoop) {
        stopVoice(false);
        if (wakeEnabled) startVoice(true);
      } else {
        startVoice(false);
      }
    };

    /* --------------------------------------------------------------------
       Wire UI Buttons & Shortcuts
       -------------------------------------------------------------------- */
    micBtn.addEventListener("click", toggleTalk);
    $("#testEntityBtn").addEventListener("click", toggleTalk);
    entityWrap.addEventListener("click", toggleTalk);
    entityWrap.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggleTalk(); }
    });
    entityDismissBtn.addEventListener("click", () => {
      clearTimeout(thinkingTimer);
      window.speechSynthesis?.cancel();
      stopVoice(false);
      Entity.setState("idle");
    });

    document.addEventListener("keydown", (e) => {
      if (e.altKey && e.code === "Space") {
        e.preventDefault();
        toggleTalk();
      }
      if (e.key === "Escape" && Entity.state !== "idle") {
        clearTimeout(thinkingTimer);
        window.speechSynthesis?.cancel();
        stopVoice(false);
        Entity.setState("idle");
      }
    });

    wakeToggleBtn.addEventListener("click", () => {
      wakeEnabled = !wakeEnabled;
      wakeToggleBtn.classList.toggle("active", wakeEnabled);
      wakeToggleBtn.setAttribute("aria-pressed", String(wakeEnabled));
      if (wakeEnabled) startVoice(true);
      else stopVoice(true);
    });

    ttsToggleBtn.addEventListener("click", () => {
      ttsEnabled = !ttsEnabled;
      ttsToggleBtn.classList.toggle("active", ttsEnabled);
      ttsToggleBtn.setAttribute("aria-pressed", String(ttsEnabled));
      ttsLabel.textContent = ttsEnabled ? "Voice Reply: On" : "Voice Reply: Off";
      primTts.textContent = ttsEnabled ? "On" : "Off";
      if (!ttsEnabled) window.speechSynthesis?.cancel();
      EventBus.emit("voice", `Voice replies ${ttsEnabled ? "enabled" : "muted"}`);
    });

    $$(".q-chip").forEach((chip) => {
      chip.addEventListener("click", () => sendToBotpress(chip.dataset.prompt, true));
    });

    $("#resetBtn").addEventListener("click", () => {
      clearTimeout(thinkingTimer);
      window.speechSynthesis?.cancel();
      Entity.setState("idle");
      turns = 0;
      teleTurns.textContent = "0";
      try { window.botpress?.restartConversation?.(); } catch { /* ignore */ }
      EventBus.emit("bp", "Conversation restarted");
    });

    // Auto-start voice if launched via floating mic button (?voice=1)
    if (new URLSearchParams(window.location.search).get("voice") === "1") {
      setTimeout(() => startVoice(false), 400);
    }
  }

  document.addEventListener("DOMContentLoaded", main);
})();
