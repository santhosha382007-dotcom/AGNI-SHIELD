// Web Audio API Emergency Siren Synthesizer
// Uses dual-oscillator pitch modulation (LFO + Sawtooth) to produce an authentic emergency siren wail
// Works 100% offline and cross-browser without requiring external audio files

class SirenPlayer {
  constructor() {
    this.audioCtx = null;
    this.osc = null;
    this.lfo = null;
    this.lfoGain = null;
    this.masterGain = null;
    this.hiLoTimer = null;
    this.isPlaying = false;
    this.currentType = null;
    this.isMuted = false;
    this.isUnlocked = false;
    this.autoStopTimeout = null;

    // Auto-unlock AudioContext on any interaction or movement without prompting
    if (typeof window !== 'undefined') {
      const unlock = () => {
        this.unlock();
      };
      ['click', 'keydown', 'touchstart', 'pointerdown', 'mousemove', 'scroll'].forEach(evt => {
        window.addEventListener(evt, unlock, { once: true, passive: true });
      });
    }
  }

  unlock() {
    try {
      if (!this.audioCtx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) this.audioCtx = new AudioCtx();
      }
      if (this.audioCtx && this.audioCtx.state === 'suspended') {
        this.audioCtx.resume();
      }
      this.isUnlocked = true;
    } catch (e) {
      console.warn('AudioContext unlock failed:', e);
    }
  }

  /**
   * Start Siren with 3 distinct acoustic types for 10 seconds:
   * 1. 'TEMP' -> Thermal Alarm: Smooth, powerful classic continuous fire wail
   * 2. 'LDR'  -> Light / Flame Alarm: Rapid piercing warble strobe siren
   * 3. 'DUAL' -> Compound Hazard: Alternating European Hi-Lo evacuation horn
   */
  start(alarmType = 'TEMP', durationSeconds = 10) {
    if (this.isMuted) return;

    this.unlock();
    if (!this.audioCtx) return;

    // If already playing this exact alarm type, let it continue
    if (this.isPlaying && this.currentType === alarmType) return;

    // If upgrading (e.g. from TEMP to DUAL), switch immediately
    if (this.isPlaying) {
      this.stop();
    }

    try {
      const now = this.audioCtx.currentTime;
      this.currentType = alarmType;
      this.isPlaying = true;

      // Master volume gain
      this.masterGain = this.audioCtx.createGain();
      this.masterGain.gain.setValueAtTime(0.35, now);
      this.masterGain.connect(this.audioCtx.destination);

      if (alarmType === 'DUAL') {
        // TYPE 3: BOTH LIMITS EXCEEDED (Dual Hazard)
        // Alternating European Hi-Lo evacuation horn (960Hz <-> 680Hz every 350ms)
        this.osc = this.audioCtx.createOscillator();
        this.osc.type = 'sawtooth';
        this.osc.frequency.setValueAtTime(960, now);
        this.osc.connect(this.masterGain);
        this.osc.start(now);

        let isHighTone = true;
        this.hiLoTimer = setInterval(() => {
          if (!this.osc || !this.audioCtx) return;
          try {
            isHighTone = !isHighTone;
            const t = this.audioCtx.currentTime;
            this.osc.frequency.setValueAtTime(isHighTone ? 960 : 680, t);
          } catch (e) {}
        }, 350);

      } else if (alarmType === 'LDR') {
        // TYPE 2: LDR EXCEEDED (Light / Flame Flash Alert)
        // Rapid piercing warble modulation (700Hz - 1400Hz at 3.5Hz rate)
        this.osc = this.audioCtx.createOscillator();
        this.osc.type = 'sawtooth';
        this.osc.frequency.setValueAtTime(1050, now);

        this.lfo = this.audioCtx.createOscillator();
        this.lfo.type = 'triangle';
        this.lfo.frequency.setValueAtTime(3.5, now);

        this.lfoGain = this.audioCtx.createGain();
        this.lfoGain.gain.setValueAtTime(350, now);

        this.lfo.connect(this.lfoGain);
        this.lfoGain.connect(this.osc.frequency);

        this.osc.connect(this.masterGain);
        this.lfo.start(now);
        this.osc.start(now);

      } else {
        // TYPE 1: TEMPERATURE EXCEEDED (Thermal / Heat Alert)
        // Classic continuous wail sweeping 500Hz to 1100Hz at 0.85Hz rate
        this.osc = this.audioCtx.createOscillator();
        this.osc.type = 'sawtooth';
        this.osc.frequency.setValueAtTime(800, now);

        this.lfo = this.audioCtx.createOscillator();
        this.lfo.type = 'sine';
        this.lfo.frequency.setValueAtTime(0.85, now);

        this.lfoGain = this.audioCtx.createGain();
        this.lfoGain.gain.setValueAtTime(300, now);

        this.lfo.connect(this.lfoGain);
        this.lfoGain.connect(this.osc.frequency);

        this.osc.connect(this.masterGain);
        this.lfo.start(now);
        this.osc.start(now);
      }

      // Enforce 10-second automatic shutoff
      if (this.autoStopTimeout) {
        clearTimeout(this.autoStopTimeout);
        this.autoStopTimeout = null;
      }
      if (durationSeconds && durationSeconds > 0) {
        this.autoStopTimeout = setTimeout(() => {
          this.stop();
        }, durationSeconds * 1000);
      }
    } catch (err) {
      console.warn('Failed to start siren:', err);
    }
  }

  stop() {
    if (this.autoStopTimeout) {
      clearTimeout(this.autoStopTimeout);
      this.autoStopTimeout = null;
    }
    if (this.hiLoTimer) {
      clearInterval(this.hiLoTimer);
      this.hiLoTimer = null;
    }
    if (!this.isPlaying) return;
    try {
      this.isPlaying = false;
      this.currentType = null;
      if (this.lfo) {
        try { this.lfo.stop(); } catch (e) {}
        try { this.lfo.disconnect(); } catch (e) {}
        this.lfo = null;
      }
      if (this.osc) {
        try { this.osc.stop(); } catch (e) {}
        try { this.osc.disconnect(); } catch (e) {}
        this.osc = null;
      }
      if (this.lfoGain) {
        try { this.lfoGain.disconnect(); } catch (e) {}
        this.lfoGain = null;
      }
      if (this.masterGain) {
        try { this.masterGain.disconnect(); } catch (e) {}
        this.masterGain = null;
      }
    } catch (err) {
      console.warn('Error stopping siren:', err);
    }
  }

  setMuted(muted) {
    this.isMuted = muted;
    if (muted) {
      this.stop();
    }
  }
}

export const sirenPlayer = new SirenPlayer();
