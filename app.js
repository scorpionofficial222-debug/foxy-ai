/**
 * FOXY AI // Prototype v0.1
 * Modular Architecture for Easy Future Expansion:
 *   1. OrbController      - Visual states for the central glowing AI orb
 *   2. FoxyBrain          - Friendly assistant personality & intent router (ready for LLM API)
 *   3. VoiceController    - Web Speech API voice input + optional speech synthesis
 *   4. ChatUI             - Message rendering, typing indicator & quick prompts
 *   5. WellbeingModule    - Focus timer & placeholder digital wellbeing telemetry
 *   6. AppRouter          - Desktop & Mobile view switching
 */

(() => {
  "use strict";

  const state = {
    voiceOutputEnabled: false,
    isListening: false,
    focusSecondsLeft: 25 * 60,
    focusInterval: null,
  };

  /* -------------------------------------------------------
     1. ORB CONTROLLER
     ------------------------------------------------------- */
  const OrbController = {
    orbEl: document.getElementById("foxyOrbButton"),
    badgeText: document.getElementById("orbStateText"),
    hintText: document.getElementById("orbPromptHint"),

    setState(mode, customHint) {
      this.orbEl.dataset.state = mode;
      const labels = {
        idle: "NOMINAL",
        listening: "LISTENING",
        thinking: "PROCESSING",
        speaking: "RESPONDING",
      };
      this.badgeText.textContent = labels[mode] || "NOMINAL";

      if (customHint) {
        this.hintText.textContent = customHint;
      } else if (mode === "idle") {
        this.hintText.textContent = "Tap core to ping · Ready for voice or text";
      }
    },

    init() {
      this.orbEl.addEventListener("click", () => {
        if (state.isListening) return;
        this.setState("speaking", "Core ping acknowledged");
        ChatUI.addMessage(
          "assistant",
          "Systems are calibrated and I'm right here! Need help planning your day, checking your wellbeing, or starting a focus sprint?"
        );
        setTimeout(() => this.setState("idle"), 1600);
      });
    },
  };

  /* -------------------------------------------------------
     2. FOXY BRAIN (Friendly Personality + API Hook Point)
     ------------------------------------------------------- */
  const FoxyBrain = {
    /**
     * Replace or extend this async method to connect OpenAI, Gemini,
     * or a local Ollama server while keeping the UI unchanged.
     */
    async generateReply(rawInput) {
      const text = rawInput.trim().toLowerCase();
      const now = new Date();
      const timeStr = now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
      const dateStr = now.toLocaleDateString([], { weekday: "long", month: "short", day: "numeric" });

      // Simulate realistic neural processing pause
      await new Promise((r) => setTimeout(r, 650 + Math.random() * 450));

      if (/^(hi|hello|hey|yo|good morning|good evening)/.test(text)) {
        return `Hey there! Good to see you. It's ${timeStr} on ${dateStr}. All orbital systems are running smoothly—what's on your mind?`;
      }

      if (text.includes("who are you") || text.includes("about yourself") || text.includes("foxy")) {
        return "I'm FOXY AI—your personal orbital assistant. Right now I'm running Prototype v0.1 with voice input, a friendly core engine, and a Digital Wellbeing module. Think of me as your calm mission control.";
      }

      if (text.includes("briefing") || text.includes("status") || text.includes("time") || text.includes("date")) {
        return `Here is your quick briefing:\n• Local Time: ${timeStr} (${dateStr})\n• Core Status: Nominal & responsive\n• Digital Wellbeing: 3h 24m logged today (under your 5h target)\n\nWant to start a 25-minute focus block?`;
      }

      if (text.includes("wellbeing") || text.includes("screen time") || text.includes("break")) {
        AppRouter.switchView("wellbeing");
        return "I've opened your Digital Wellbeing telemetry! You're at 3h 24m today—14% lighter than your weekly average. Let me know if you want to trigger Focus Shield.";
      }

      if (text.includes("focus") || text.includes("timer") || text.includes("pomodoro")) {
        AppRouter.switchView("wellbeing");
        WellbeingModule.startFocus();
        return "Focus Shield engaged for 25 minutes. I've switched to the Wellbeing dashboard so you can track your countdown. You've got this!";
      }

      if (text.includes("thank")) {
        return "Anytime! I'm always just a tap or voice command away.";
      }

      return `Got it—"${rawInput.trim()}". I'm currently running in local prototype mode, so my deep web/LLM engine isn't wired up yet, but my architecture in FoxyBrain.generateReply() is ready whenever you want to plug in an API key!`;
    },
  };

  /* -------------------------------------------------------
     3. VOICE CONTROLLER (Web Speech API)
     ------------------------------------------------------- */
  const VoiceController = {
    micBtn: document.getElementById("micBtn"),
    voiceToggleBtn: document.getElementById("voiceReplyToggle"),
    recognition: null,

    init() {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

      if (SpeechRecognition) {
        this.recognition = new SpeechRecognition();
        this.recognition.lang = "en-US";
        this.recognition.interimResults = false;
        this.recognition.maxAlternatives = 1;

        this.recognition.onstart = () => {
          state.isListening = true;
          this.micBtn.classList.add("recording");
          OrbController.setState("listening", "Listening... speak clearly");
        };

        this.recognition.onresult = (event) => {
          const transcript = event.results[0][0].transcript;
          ChatUI.handleUserSubmission(transcript);
        };

        this.recognition.onerror = (event) => {
          ChatUI.addMessage(
            "assistant",
            `Voice capture paused (${event.error}). You can type below or retry the microphone on Chrome over HTTPS or localhost.`
          );
        };

        this.recognition.onend = () => {
          state.isListening = false;
          this.micBtn.classList.remove("recording");
          if (OrbController.orbEl.dataset.state === "listening") {
            OrbController.setState("idle");
          }
        };
      }

      this.micBtn.addEventListener("click", () => this.toggleMic());
      this.voiceToggleBtn.addEventListener("click", () => this.toggleSpeechOutput());
    },

    toggleMic() {
      if (!this.recognition) {
        ChatUI.addMessage(
          "assistant",
          "Voice recognition isn't available in this viewer. Open FOXY AI inside Chrome (via a local preview server) or type your message right here!"
        );
        return;
      }
      if (state.isListening) {
        this.recognition.stop();
      } else {
        this.recognition.start();
      }
    },

    toggleSpeechOutput() {
      state.voiceOutputEnabled = !state.voiceOutputEnabled;
      this.voiceToggleBtn.setAttribute("aria-pressed", String(state.voiceOutputEnabled));
      this.voiceToggleBtn.querySelector(".pill-label").textContent = state.voiceOutputEnabled
        ? "AUDIO ON"
        : "AUDIO OFF";
      document.getElementById("voiceWave").style.opacity = state.voiceOutputEnabled ? "1" : "0.35";
      if (!state.voiceOutputEnabled && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    },

    speak(text) {
      if (!state.voiceOutputEnabled || !("speechSynthesis" in window)) return;
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text.replace(/[•]/g, ""));
      utterance.rate = 1.03;
      utterance.pitch = 1.05;
      utterance.onstart = () => OrbController.setState("speaking", "Speaking...");
      utterance.onend = () => OrbController.setState("idle");
      window.speechSynthesis.speak(utterance);
    },
  };

  /* -------------------------------------------------------
     4. CHAT UI
     ------------------------------------------------------- */
  const ChatUI = {
    messagesEl: document.getElementById("chatMessages"),
    formEl: document.getElementById("chatForm"),
    inputEl: document.getElementById("chatInput"),
    clearBtn: document.getElementById("clearChatBtn"),

    init() {
      this.greet();

      this.formEl.addEventListener("submit", (e) => {
        e.preventDefault();
        const value = this.inputEl.value.trim();
        if (!value) return;
        this.inputEl.value = "";
        this.handleUserSubmission(value);
      });

      document.querySelectorAll(".chip").forEach((chip) => {
        chip.addEventListener("click", () => {
          this.handleUserSubmission(chip.dataset.prompt);
        });
      });

      this.clearBtn.addEventListener("click", () => {
        this.messagesEl.innerHTML = "";
        this.greet();
      });
    },

    greet() {
      this.addMessage(
        "assistant",
        "Welcome back! I'm FOXY AI. Orbital telemetry is green—ask me a question, tap a quick prompt, or hit the mic to talk."
      );
    },

    addMessage(role, text) {
      const wrapper = document.createElement("div");
      wrapper.className = `msg ${role}`;

      const meta = document.createElement("span");
      meta.className = "msg-meta";
      const time = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
      meta.textContent = `${role === "user" ? "YOU" : "FOXY // CORE"} · ${time}`;

      const bubble = document.createElement("div");
      bubble.className = "msg-bubble";
      bubble.textContent = text;

      wrapper.appendChild(meta);
      wrapper.appendChild(bubble);
      this.messagesEl.appendChild(wrapper);
      this.messagesEl.scrollTop = this.messagesEl.scrollHeight;
    },

    showTyping() {
      const loader = document.createElement("div");
      loader.className = "msg assistant";
      loader.id = "typingIndicator";
      loader.innerHTML = `
        <span class="msg-meta">FOXY // SYNTHESIZING</span>
        <div class="msg-bubble">
          <div class="typing-dots"><span></span><span></span><span></span></div>
        </div>`;
      this.messagesEl.appendChild(loader);
      this.messagesEl.scrollTop = this.messagesEl.scrollHeight;
    },

    removeTyping() {
      const el = document.getElementById("typingIndicator");
      if (el) el.remove();
    },

    async handleUserSubmission(text) {
      this.addMessage("user", text);
      OrbController.setState("thinking", "Synthesizing response...");
      this.showTyping();

      const reply = await FoxyBrain.generateReply(text);

      this.removeTyping();
      this.addMessage("assistant", reply);

      if (state.voiceOutputEnabled) {
        VoiceController.speak(reply);
      } else {
        OrbController.setState("speaking", "Response delivered");
        setTimeout(() => OrbController.setState("idle"), 1100);
      }
    },
  };

  /* -------------------------------------------------------
     5. DIGITAL WELLBEING DASHBOARD MODULE
     ------------------------------------------------------- */
  const WellbeingModule = {
    displayEl: document.getElementById("focusTimerDisplay"),
    statusEl: document.getElementById("focusStatusLabel"),
    toggleBtn: document.getElementById("toggleFocusBtn"),
    resetBtn: document.getElementById("resetFocusBtn"),
    tipBtn: document.getElementById("askWellbeingTipBtn"),

    init() {
      this.renderTimer();
      this.toggleBtn.addEventListener("click", () => {
        if (state.focusInterval) {
          this.pauseFocus();
        } else {
          this.startFocus();
        }
      });

      this.resetBtn.addEventListener("click", () => this.resetFocus());

      this.tipBtn.addEventListener("click", () => {
        AppRouter.switchView("assistant");
        ChatUI.handleUserSubmission("Give me a quick 5-minute break plan");
      });
    },

    renderTimer() {
      const mins = String(Math.floor(state.focusSecondsLeft / 60)).padStart(2, "0");
      const secs = String(state.focusSecondsLeft % 60).padStart(2, "0");
      this.displayEl.textContent = `${mins}:${secs}`;
    },

    startFocus() {
      if (state.focusInterval) return;
      this.statusEl.textContent = "ACTIVE";
      this.toggleBtn.textContent = "PAUSE FOCUS";
      state.focusInterval = setInterval(() => {
        if (state.focusSecondsLeft <= 0) {
          this.resetFocus();
          ChatUI.addMessage("assistant", "Focus session complete! Great work—take a 5-minute stretch break.");
          return;
        }
        state.focusSecondsLeft -= 1;
        this.renderTimer();
      }, 1000);
    },

    pauseFocus() {
      clearInterval(state.focusInterval);
      state.focusInterval = null;
      this.statusEl.textContent = "PAUSED";
      this.toggleBtn.textContent = "RESUME FOCUS";
    },

    resetFocus() {
      clearInterval(state.focusInterval);
      state.focusInterval = null;
      state.focusSecondsLeft = 25 * 60;
      this.statusEl.textContent = "STANDBY";
      this.toggleBtn.textContent = "INITIATE FOCUS";
      this.renderTimer();
    },
  };

  /* -------------------------------------------------------
     6. ROUTER & LIVE HUD CLOCK
     ------------------------------------------------------- */
  const AppRouter = {
    switchView(viewName) {
      document.querySelectorAll(".view").forEach((v) => v.classList.remove("active"));
      document.getElementById(`view-${viewName}`).classList.add("active");

      document.querySelectorAll("[data-view]").forEach((btn) => {
        btn.classList.toggle("active", btn.dataset.view === viewName);
      });
    },

    init() {
      document.querySelectorAll("[data-view]").forEach((btn) => {
        btn.addEventListener("click", () => this.switchView(btn.dataset.view));
      });

      const clockEl = document.getElementById("clockReadout");
      const updateClock = () => {
        clockEl.textContent = new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
          hour12: false,
        });
      };
      updateClock();
      setInterval(updateClock