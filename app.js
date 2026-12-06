/**
 * FOXY AI // Prototype v0.1 (Local Demo Engine)
 * Fixed & Complete Build for Android Chrome & Desktop Browsers
 */

(() => {
  "use strict";

  const state = {
    voiceOutputEnabled: false,
    isListening: false,
    isResponding: false,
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
      if (!this.orbEl) return;
      this.orbEl.dataset.state = mode;

      const labels = {
        idle: "NOMINAL",
        listening: "LISTENING",
        thinking: "PROCESSING",
        speaking: "RESPONDING",
      };

      if (this.badgeText) {
        this.badgeText.textContent = labels[mode] || "NOMINAL";
      }

      if (this.hintText) {
        if (customHint) {
          this.hintText.textContent = customHint;
        } else if (mode === "idle") {
          this.hintText.textContent = "Tap core to ping · Ready for voice or text";
        }
      }
    },

    init() {
      if (!this.orbEl) return;
      this.orbEl.addEventListener("click", () => {
        if (state.isListening || state.isResponding) return;
        this.setState("speaking", "Core ping acknowledged");
        ChatUI.addMessage(
          "assistant",
          "Hello! I'm Foxy AI. All orbital systems are nominal—ask me anything below!"
        );
        setTimeout(() => this.setState("idle"), 1500);
      });
    },
  };

  /* -------------------------------------------------------
     2. FOXY DEMO BRAIN (No API Key Required)
     ------------------------------------------------------- */
  const FoxyBrain = {
    async generateReply(rawInput) {
      const text = rawInput.trim().toLowerCase();
      const now = new Date();
      const timeStr = now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
      const dateStr = now.toLocaleDateString([], { weekday: "long", month: "short", day: "numeric" });

      // Typing animation delay (700ms - 1050ms)
      await new Promise((resolve) => setTimeout(resolve, 700 + Math.random() * 350));

      if (/^(hi|hello|hey|yo|good morning|good afternoon|good evening)\b/.test(text)) {
        return "Hello! I'm Foxy AI. How can I help you?";
      }

      if (text.includes("who are you") || text.includes("about yourself") || text.includes("what are you")) {
        return "I'm Foxy AI, your futuristic personal assistant prototype. I run locally in your browser with orbital animations, chat responses, voice input, and a Digital Wellbeing dashboard.";
      }

      if (text.includes("how are you")) {
        return "Orbital telemetry is smooth and steady! How are you doing today, and what can I help you with?";
      }

      if (text.includes("time") || text.includes("date") || text.includes("briefing") || text.includes("status")) {
        return `Here is your quick briefing:\n• Local Time: ${timeStr} (${dateStr})\n• Core Status: Nominal & ready\n• Digital Wellbeing: 3h 24m logged today\n\nWould you like to start a 25-minute focus session?`;
      }

      if (text.includes("wellbeing") || text.includes("screen time") || text.includes("break")) {
        AppRouter.switchView("wellbeing");
        return "I've opened your Digital Wellbeing dashboard! Your demo screen exposure is 3h 24m today. Remember to stretch and rest your eyes every 20 minutes.";
      }

      if (text.includes("focus") || text.includes("timer") || text.includes("pomodoro")) {
        AppRouter.switchView("wellbeing");
        WellbeingModule.startFocus();
        return "Focus Shield activated for 25 minutes! I switched to the Wellbeing tab so you can watch the timer.";
      }

      if (text.includes("thank")) {
        return "You're very welcome! Ask anytime if you need anything else.";
      }

      return `Hello! I'm Foxy AI (local demo mode). You asked: "${rawInput.trim()}". How else can I help you today?`;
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
            `Voice input paused (${event.error}). You can type your message below anytime.`
          );
        };

        this.recognition.onend = () => {
          state.isListening = false;
          this.micBtn.classList.remove("recording");
          if (OrbController.orbEl && OrbController.orbEl.dataset.state === "listening") {
            OrbController.setState("idle");
          }
        };
      }

      if (this.micBtn) {
        this.micBtn.addEventListener("click", () => this.toggleMic());
      }

      if (this.voiceToggleBtn) {
        this.voiceToggleBtn.addEventListener("click", () => this.toggleSpeechOutput());
      }
    },

    toggleMic() {
      if (!this.recognition) {
        ChatUI.addMessage(
          "assistant",
          "Voice recognition requires Chrome over HTTPS or localhost. Type your message in the box below to chat!"
        );
        return;
      }

      if (state.isListening) {
        this.recognition.stop();
      } else {
        try {
          this.recognition.start();
        } catch (_err) {
          this.recognition.stop();
        }
      }
    },

    toggleSpeechOutput() {
      state.voiceOutputEnabled = !state.voiceOutputEnabled;
      this.voiceToggleBtn.setAttribute("aria-pressed", String(state.voiceOutputEnabled));

      const labelEl = this.voiceToggleBtn.querySelector(".pill-label");
      if (labelEl) {
        labelEl.textContent = state.voiceOutputEnabled ? "AUDIO ON" : "AUDIO OFF";
      }

      const waveEl = document.getElementById("voiceWave");
      if (waveEl) {
        waveEl.style.opacity = state.voiceOutputEnabled ? "1" : "0.35";
      }

      if (!state.voiceOutputEnabled && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    },

    speak(text) {
      if (!state.voiceOutputEnabled || !("speechSynthesis" in window)) return;
      try {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text.replace(/[•]/g, ""));
        utterance.rate = 1.02;
        utterance.pitch = 1.05;
        utterance.onstart = () => OrbController.setState("speaking", "Speaking...");
        utterance.onend = () => OrbController.setState("idle");
        window.speechSynthesis.speak(utterance);
      } catch (_err) {
        OrbController.setState("idle");
      }
    },
  };

  /* -------------------------------------------------------
     4. CHAT UI & MESSAGE HANDLING
     ------------------------------------------------------- */
  const ChatUI = {
    messagesEl: document.getElementById("chatMessages"),
    formEl: document.getElementById("chatForm"),
    inputEl: document.getElementById("chatInput"),
    sendBtn: document.getElementById("sendBtn"),
    clearBtn: document.getElementById("clearChatBtn"),

    init() {
      this.greet();

      const submitCurrentInput = () => {
        if (!this.inputEl) return;
        const value = this.inputEl.value.trim();
        if (!value || state.isResponding) return;
        this.inputEl.value = "";
        this.handleUserSubmission(value);
      };

      if (this.formEl) {
        this.formEl.addEventListener("submit", (e) => {
          e.preventDefault();
          submitCurrentInput();
        });
      }

      // Explicit Enter key support for Android Chrome & Desktop keyboards
      if (this.inputEl) {
        this.inputEl.addEventListener("keydown", (e) => {
          if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            submitCurrentInput();
          }
        });
      }

      document.querySelectorAll(".chip").forEach((chip) => {
        chip.addEventListener("click", () => {
          if (state.isResponding) return;
          const prompt = chip.dataset.prompt;
          if (prompt) this.handleUserSubmission(prompt);
        });
      });

      if (this.clearBtn) {
        this.clearBtn.addEventListener("click", () => {
          if (!this.messagesEl) return;
          this.messagesEl.innerHTML = "";
          this.greet();
        });
      }
    },

    greet() {
      this.addMessage(
        "assistant",
        "Hello! I'm Foxy AI. How can I help you today? Type a message below or tap one of the quick prompts."
      );
    },

    scrollToBottom() {
      if (!this.messagesEl) return;
      requestAnimationFrame(() => {
        this.messagesEl.scrollTop = this.messagesEl.scrollHeight;
      });
    },

    addMessage(role, text) {
      if (!this.messagesEl) return;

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
      this.scrollToBottom();
    },

    showTyping() {
      if (!this.messagesEl) return null;

      const loader = document.createElement("div");
      loader.className = "msg assistant typing-msg";
      loader.innerHTML = `
        <span class="msg-meta">FOXY // SYNTHESIZING</span>
        <div class="msg-bubble">
          <div class="typing-dots"><span></span><span></span><span></span></div>
        </div>`;
      this.messagesEl.appendChild(loader);
      this.scrollToBottom();
      return loader;
    },

    removeTyping(loaderEl) {
      if (loaderEl && loaderEl.parentNode) {
        loaderEl.parentNode.removeChild(loaderEl);
      }
    },

    async handleUserSubmission(text) {
      const cleanText = text.trim();
      if (!cleanText || state.isResponding) return;

      state.isResponding = true;
      if (this.sendBtn) this.sendBtn.disabled = true;

      // 1. Immediately display user's message
      this.addMessage("user", cleanText);

      // 2. Show Orb thinking state + typing animation
      OrbController.setState("thinking", "Synthesizing response...");
      const typingEl = this.showTyping();

      try {
        // 3. Generate local demo response
        const reply = await FoxyBrain.generateReply(cleanText);
        this.removeTyping(typingEl);
        this.addMessage("assistant", reply);

        if (state.voiceOutputEnabled) {
          VoiceController.speak(reply);
        } else {
          OrbController.setState("speaking", "Response delivered");
          setTimeout(() => {
            if (!state.isResponding && !state.isListening) {
              OrbController.setState("idle");
            }
          }, 1100);
        }
      } catch (_error) {
        this.removeTyping(typingEl);
        this.addMessage("assistant", "Hello! I'm Foxy AI. Something glitched briefly—please try sending that again.");
        OrbController.setState("idle");
      } finally {
        state.isResponding = false;
        if (this.sendBtn) this.sendBtn.disabled = false;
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

      if (this.toggleBtn) {
        this.toggleBtn.addEventListener("click", () => {
          if (state.focusInterval) {
            this.pauseFocus();
          } else {
            this.startFocus();
          }
        });
      }

      if (this.resetBtn) {
        this.resetBtn.addEventListener("click", () => this.resetFocus());
      }

      if (this.tipBtn) {
        this.tipBtn.addEventListener("click", () => {
          AppRouter.switchView("assistant");
          ChatUI.handleUserSubmission("Give me a quick 5-minute break plan");
        });
      }
    },

    renderTimer() {
      if (!this.displayEl) return;
      const mins = String(Math.floor(state.focusSecondsLeft / 60)).padStart(2, "0");
      const secs = String(state.focusSecondsLeft % 60).padStart(2, "0");
      this.displayEl.textContent = `${mins}:${secs}`;
    },

    startFocus() {
      if (state.focusInterval) return;
      if (this.statusEl) this.statusEl.textContent = "ACTIVE";
      if (this.toggleBtn) this.toggleBtn.textContent = "PAUSE FOCUS";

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
      if (this.statusEl) this.statusEl.textContent = "PAUSED";
      if (this.toggleBtn) this.toggleBtn.textContent = "RESUME FOCUS";
    },

    resetFocus() {
      clearInterval(state.focusInterval);
      state.focusInterval = null;
      state.focusSecondsLeft = 25 * 60;
      if (this.statusEl) this.statusEl.textContent = "STANDBY";
      if (this.toggleBtn) this.toggleBtn.textContent = "INITIATE FOCUS";
      this.renderTimer();
    },
  };

  /* -------------------------------------------------------
     6. ROUTER & LIVE HUD CLOCK
     ------------------------------------------------------- */
  const AppRouter = {
    switchView(viewName) {
      document.querySelectorAll(".view").forEach((v) => v.classList.remove("active"));
      const target = document.getElementById(`view-${viewName}`);
      if (target) target.classList.add("active");

      document.querySelectorAll("[data-view]").forEach((btn) => {
        btn.classList.toggle("active", btn.dataset.view === viewName);
      });
    },

    init() {
      document.querySelectorAll("[data-view]").forEach((btn) => {
        btn.addEventListener("click", () => this.switchView(btn.dataset.view));
      });

      const clockEl = document.getElementById("clockReadout");
      if (clockEl) {
        const updateClock = () => {
          clockEl.textContent = new Date().toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
            hour12: false,
          });
        };
        updateClock();
        setInterval(updateClock, 1000);
      }
    },
  };

  /* -------------------------------------------------------
     BOOT FOXY AI PROTOTYPE
     ------------------------------------------------------- */
  document.addEventListener("DOMContentLoaded", () => {
    AppRouter.init();
    OrbController.init();
    VoiceController.init();
    ChatUI.init();
    WellbeingModule.init();
  });
})();