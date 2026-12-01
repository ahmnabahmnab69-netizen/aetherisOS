/**
 * Complete Web Audio Sound & Music Synthesizer Engine for Aetheris OS.
 * Features:
 * - UI tactile sound effects (clicks, window open/close, alerts)
 * - Real multi-track polyphonic music synthesis (drums, bass, chords, melodies)
 * - Real AnalyserNode for audio visualization
 * - Precise time tracking, seeking, scrubbing, and custom audio file playback
 */

export interface TrackMetadata {
  id: string;
  title: string;
  artist: string;
  album: string;
  genre: string;
  duration: number; // in seconds
  color: string;
  bpm: number;
  description: string;
  coverGradient: string;
}

export const REAL_MUSIC_TRACKS: TrackMetadata[] = [
  {
    id: 'cyber-drift',
    title: 'Midnight Cyber Drift',
    artist: 'Aetheris Synth Lab',
    album: 'Neon Horizons',
    genre: 'Synthwave / Retrowave',
    duration: 204, // 3:24
    color: '#38bdf8',
    bpm: 120,
    description: 'Nostalgic 80s analog supersaws, driving bass arpeggios, and crisp punchy drums.',
    coverGradient: 'from-cyan-500 via-indigo-600 to-purple-800',
  },
  {
    id: 'lofi-rain',
    title: 'Lo-Fi Rain & Warm Coffee',
    artist: 'Komorebi Chill',
    album: 'Midnight Tokyo Sessions',
    genre: 'Lo-Fi Chillhop',
    duration: 172, // 2:52
    color: '#fbbf24',
    bpm: 76,
    description: 'Mellow Rhodes piano jazz chords, subtle vinyl tape saturation, and lazy boom-bap rhythm.',
    coverGradient: 'from-amber-500 via-orange-600 to-rose-800',
  },
  {
    id: 'starlight-piano',
    title: 'Starlight Piano Odyssey',
    artist: 'Elysian Ensemble',
    album: 'Constellations in Glass',
    genre: 'Neo-Classical / Ambient',
    duration: 228, // 3:48
    color: '#818cf8',
    bpm: 92,
    description: 'Resonant acoustic piano harmonics paired with sweeping cello pads and ethereal air.',
    coverGradient: 'from-violet-500 via-purple-700 to-slate-900',
  },
  {
    id: 'neon-groove',
    title: 'Liquid Neon Groove',
    artist: 'Solaris Beats',
    album: 'Prismatic Funk',
    genre: 'Future Funk / Nu-Disco',
    duration: 195, // 3:15
    color: '#f43f5e',
    bpm: 118,
    description: 'Slap basslines, bright disco brass chops, sparkling bells, and infectious four-on-the-floor energy.',
    coverGradient: 'from-rose-500 via-pink-600 to-indigo-900',
  },
  {
    id: 'boreal-aurora',
    title: 'Boreal Aurora Ambient',
    artist: 'Nordic Shimmer',
    album: 'Polar Whispers',
    genre: 'Ambient / Chillstep',
    duration: 240, // 4:00
    color: '#34d399',
    bpm: 84,
    description: 'Deep sub-bass swells, celestial harmonic resonance, and crystalline high-frequency chimes.',
    coverGradient: 'from-emerald-400 via-teal-600 to-blue-900',
  },
];

type SoundStateListener = (state: {
  isPlaying: boolean;
  currentTrack: TrackMetadata;
  currentTime: number;
  duration: number;
  volume: number;
}) => void;

class SoundEngine {
  private ctx: AudioContext | null = null;
  private isMuted: boolean = false;
  private masterVolume: number = 0.8;

  // Music state
  private isMusicPlaying: boolean = false;
  private currentTrackIndex: number = 0;
  private playbackStartTime: number = 0;
  private playbackOffsetSec: number = 0;
  private musicMasterGain: GainNode | null = null;
  private analyser: AnalyserNode | null = null;

  // Custom uploaded audio element
  private customAudio: HTMLAudioElement | null = null;
  private customAudioSource: MediaElementAudioSourceNode | null = null;
  private isCustomAudioActive: boolean = false;

  // Sequencer loop
  private sequencerTimer: number | null = null;
  private nextBeatTime: number = 0;
  private currentStep: number = 0;

  // Listeners
  private stateListeners: Set<SoundStateListener> = new Set();
  private tickerInterval: number | null = null;

  constructor() {
    // Start ticker for live second updates
    if (typeof window !== 'undefined') {
      this.tickerInterval = window.setInterval(() => {
        if (this.isMusicPlaying) {
          this.notifyState();
        }
      }, 250);
    }
  }

  public getAudioContext(): AudioContext | null {
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private initMusicGraph() {
    const ctx = this.getAudioContext();
    if (!ctx) return;

    if (!this.musicMasterGain) {
      this.musicMasterGain = ctx.createGain();
      this.musicMasterGain.gain.setValueAtTime(this.isMuted ? 0 : this.masterVolume, ctx.currentTime);

      this.analyser = ctx.createAnalyser();
      this.analyser.fftSize = 64;
      this.analyser.smoothingTimeConstant = 0.8;

      this.musicMasterGain.connect(this.analyser);
      this.analyser.connect(ctx.destination);
    }
  }

  // --- UI Sound Effects ---
  public playClick() {
    if (this.isMuted) return;
    try {
      const ctx = this.getAudioContext();
      if (!ctx) return;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(850, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(320, ctx.currentTime + 0.035);

      gain.gain.setValueAtTime(0.06, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.035);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start();
      osc.stop(ctx.currentTime + 0.035);
    } catch {}
  }

  public playWindowOpen() {
    if (this.isMuted) return;
    try {
      const ctx = this.getAudioContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const freqs = [523.25, 659.25, 783.99]; // C5, E5, G5
      freqs.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + i * 0.03);

        gain.gain.setValueAtTime(0.04, now + i * 0.03);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.3 + i * 0.03);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + i * 0.03);
        osc.stop(now + 0.35 + i * 0.03);
      });
    } catch {}
  }

  public playWindowClose() {
    if (this.isMuted) return;
    try {
      const ctx = this.getAudioContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(580, now);
      osc.frequency.exponentialRampToValueAtTime(160, now + 0.16);

      gain.gain.setValueAtTime(0.05, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.16);
    } catch {}
  }

  public playNotification() {
    if (this.isMuted) return;
    try {
      const ctx = this.getAudioContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1046.5, now);
      gain.gain.setValueAtTime(0.09, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.55);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.6);
    } catch {}
  }

  // --- Real Music Playback & Multi-Track Synthesis ---

  public getTracks(): TrackMetadata[] {
    return REAL_MUSIC_TRACKS;
  }

  public getCurrentTrack(): TrackMetadata {
    return REAL_MUSIC_TRACKS[this.currentTrackIndex];
  }

  public isPlaying(): boolean {
    return this.isMusicPlaying;
  }

  // Compatibility for GnomeTopBar legacy check
  public isPlayingAmbient(): boolean {
    return this.isMusicPlaying;
  }

  public startAmbient(trackTitleOrName?: string) {
    if (trackTitleOrName) {
      const foundIdx = REAL_MUSIC_TRACKS.findIndex(
        t => t.title.toLowerCase().includes(trackTitleOrName.toLowerCase()) ||
             t.id.toLowerCase().includes(trackTitleOrName.toLowerCase())
      );
      if (foundIdx !== -1) {
        this.playTrack(foundIdx);
        return;
      }
    }
    this.playTrack(this.currentTrackIndex);
  }

  public stopAmbient() {
    this.pauseMusic();
  }

  public toggleAmbient(trackName?: string) {
    if (this.isMusicPlaying) {
      this.pauseMusic();
    } else {
      this.startAmbient(trackName);
    }
    return this.isMusicPlaying;
  }

  public getCurrentTime(): number {
    if (this.isCustomAudioActive && this.customAudio) {
      return this.customAudio.currentTime;
    }
    if (!this.isMusicPlaying) {
      return this.playbackOffsetSec;
    }
    const ctx = this.getAudioContext();
    if (!ctx) return this.playbackOffsetSec;
    const elapsed = ctx.currentTime - this.playbackStartTime;
    const current = (this.playbackOffsetSec + elapsed) % this.getCurrentTrack().duration;
    return current;
  }

  public playTrack(index: number, seekSec: number = 0) {
    this.stopPlaybackInternal();
    this.initMusicGraph();

    const normalizedIndex = Math.max(0, Math.min(REAL_MUSIC_TRACKS.length - 1, index));
    this.currentTrackIndex = normalizedIndex;
    this.isCustomAudioActive = false;

    const ctx = this.getAudioContext();
    if (!ctx) return;

    this.isMusicPlaying = true;
    this.playbackOffsetSec = seekSec;
    this.playbackStartTime = ctx.currentTime;
    this.currentStep = 0;
    this.nextBeatTime = ctx.currentTime + 0.05;

    // Start rhythmic synthesizer clock
    this.scheduleNotes();
    this.notifyState();
  }

  public pauseMusic() {
    if (this.isCustomAudioActive && this.customAudio) {
      this.customAudio.pause();
    }
    this.playbackOffsetSec = this.getCurrentTime();
    this.stopPlaybackInternal();
    this.isMusicPlaying = false;
    this.notifyState();
  }

  public resumeMusic() {
    if (this.isCustomAudioActive && this.customAudio) {
      this.customAudio.play().catch(() => {});
      this.isMusicPlaying = true;
      this.notifyState();
      return;
    }
    this.playTrack(this.currentTrackIndex, this.playbackOffsetSec);
  }

  public togglePlay() {
    if (this.isMusicPlaying) {
      this.pauseMusic();
    } else {
      this.resumeMusic();
    }
  }

  public nextTrack() {
    const nextIdx = (this.currentTrackIndex + 1) % REAL_MUSIC_TRACKS.length;
    this.playTrack(nextIdx, 0);
  }

  public prevTrack() {
    if (this.getCurrentTime() > 4) {
      // If played more than 4 seconds, restart current track
      this.seek(0);
      return;
    }
    const prevIdx = (this.currentTrackIndex - 1 + REAL_MUSIC_TRACKS.length) % REAL_MUSIC_TRACKS.length;
    this.playTrack(prevIdx, 0);
  }

  public seek(seconds: number) {
    const track = this.getCurrentTrack();
    const clamped = Math.max(0, Math.min(track.duration, seconds));
    if (this.isCustomAudioActive && this.customAudio) {
      this.customAudio.currentTime = clamped;
    }
    this.playbackOffsetSec = clamped;
    if (this.ctx) {
      this.playbackStartTime = this.ctx.currentTime;
    }
    this.notifyState();
  }

  public setVolume(vol: number) {
    this.masterVolume = Math.max(0, Math.min(1, vol));
    if (this.musicMasterGain && this.ctx) {
      this.musicMasterGain.gain.setValueAtTime(this.isMuted ? 0 : this.masterVolume, this.ctx.currentTime);
    }
    if (this.customAudio) {
      this.customAudio.volume = this.isMuted ? 0 : this.masterVolume;
    }
    this.notifyState();
  }

  public getVolume(): number {
    return this.masterVolume;
  }

  public setMuted(muted: boolean) {
    this.isMuted = muted;
    this.setVolume(this.masterVolume);
  }

  public getMuted(): boolean {
    return this.isMuted;
  }

  // Custom User File Playback
  public playCustomAudioFile(file: File) {
    this.stopPlaybackInternal();
    this.initMusicGraph();

    const ctx = this.getAudioContext();
    if (!ctx) return;

    if (this.customAudio) {
      this.customAudio.pause();
      this.customAudio.src = '';
    }

    const audioUrl = URL.createObjectURL(file);
    const audioEl = new Audio(audioUrl);
    audioEl.crossOrigin = 'anonymous';
    audioEl.volume = this.isMuted ? 0 : this.masterVolume;

    const source = ctx.createMediaElementSource(audioEl);
    if (this.musicMasterGain) {
      source.connect(this.musicMasterGain);
    } else {
      source.connect(ctx.destination);
    }

    audioEl.onended = () => {
      this.nextTrack();
    };

    audioEl.play().then(() => {
      this.customAudio = audioEl;
      this.customAudioSource = source;
      this.isCustomAudioActive = true;
      this.isMusicPlaying = true;
      this.notifyState();
    }).catch(() => {});
  }

  // Real Multi-Track Music Sequencer
  private scheduleNotes = () => {
    if (!this.isMusicPlaying) return;
    const ctx = this.getAudioContext();
    if (!ctx || !this.musicMasterGain) return;

    const track = this.getCurrentTrack();
    const bpm = track.bpm || 110;
    const beatDuration = 60 / bpm; // duration of a quarter note
    const stepDuration = beatDuration / 2; // eighth notes
    const lookahead = 0.12; // lookahead window in seconds

    while (this.nextBeatTime < ctx.currentTime + lookahead) {
      this.playSequencerStep(track.id, this.currentStep, this.nextBeatTime, stepDuration);
      this.nextBeatTime += stepDuration;
      this.currentStep = (this.currentStep + 1) % 32;
    }

    this.sequencerTimer = window.setTimeout(this.scheduleNotes, 40);
  };

  private playSequencerStep(trackId: string, step: number, time: number, stepDuration: number) {
    const ctx = this.ctx;
    if (!ctx || !this.musicMasterGain) return;

    const isQuarterBeat = step % 2 === 0;
    const beatIndex = Math.floor(step / 2) % 4; // 0, 1, 2, 3

    // 1. Kick Drum (Beats 0 & 2 in 4/4)
    if (trackId === 'cyber-drift' || trackId === 'neon-groove') {
      if (isQuarterBeat && (beatIndex === 0 || beatIndex === 2)) {
        this.triggerKick(time);
      }
    } else if (trackId === 'lofi-rain') {
      if (isQuarterBeat && (beatIndex === 0 || step === 10)) {
        this.triggerKick(time, 0.4);
      }
    } else if (trackId === 'boreal-aurora') {
      if (step === 0 || step === 18) {
        this.triggerSubBass(time, 45, 1.2);
      }
    }

    // 2. Snare / Clap (Beats 1 & 3)
    if (isQuarterBeat && (beatIndex === 1 || beatIndex === 3)) {
      if (trackId === 'cyber-drift' || trackId === 'neon-groove') {
        this.triggerSnare(time);
      } else if (trackId === 'lofi-rain') {
        this.triggerRimshot(time);
      }
    }

    // 3. Hi-Hats (every step with groove)
    if (trackId === 'cyber-drift' || trackId === 'neon-groove') {
      const velocity = isQuarterBeat ? 0.08 : 0.04;
      this.triggerHiHat(time, velocity);
    } else if (trackId === 'lofi-rain' && step % 4 === 2) {
      this.triggerHiHat(time, 0.025);
    }

    // 4. Melodic Bass & Chords per track
    if (trackId === 'cyber-drift') {
      // 80s Synthwave bassline in A-Minor (A1 -> F1 -> C2 -> G1)
      const bassRoots = [55, 55, 43.65, 43.65, 65.41, 65.41, 48.99, 48.99]; // A1, F1, C2, G1
      const root = bassRoots[Math.floor(step / 4) % bassRoots.length];
      const oct = (step % 2 === 1) ? 2 : 1;
      this.triggerSynthLead(time, root * oct, 'sawtooth', 0.12, stepDuration * 0.9, 1400);

      // Lead Arpeggio
      const arpNotes = [440, 523.25, 659.25, 783.99, 880, 659.25, 523.25, 440];
      const note = arpNotes[step % arpNotes.length];
      if (step % 2 === 0) {
        this.triggerSynthLead(time, note, 'triangle', 0.07, stepDuration * 1.4, 2800);
      }
    } else if (trackId === 'lofi-rain') {
      // Jazzy Rhodes chords on step 0, 8, 16, 24
      if (step === 0) {
        this.triggerChord(time, [293.66, 349.23, 440, 523.25], 1.8, 'sine'); // Dm9
      } else if (step === 8) {
        this.triggerChord(time, [196.00, 246.94, 349.23, 440], 1.8, 'sine'); // G13
      } else if (step === 16) {
        this.triggerChord(time, [261.63, 329.63, 392.00, 493.88], 1.8, 'sine'); // Cmaj9
      } else if (step === 24) {
        this.triggerChord(time, [220.00, 261.63, 329.63, 392.00], 1.8, 'sine'); // Am7
      }
    } else if (trackId === 'starlight-piano') {
      // Neo-Classical piano arpeggios
      const pianoScale = [261.63, 329.63, 392.00, 523.25, 587.33, 659.25, 783.99, 1046.5];
      const pNote = pianoScale[(step * 3) % pianoScale.length];
      this.triggerAcousticPiano(time, pNote, 0.08, stepDuration * 2);

      if (step === 0 || step === 16) {
        this.triggerCelloPad(time, step === 0 ? 130.81 : 110.0, 3.8); // C3 or A2
      }
    } else if (trackId === 'neon-groove') {
      // Funky slap bass & bright disco chords
      const discoBass = [82.41, 82.41, 164.81, 146.83, 110.00, 123.47, 146.83, 164.81];
      const bassPitch = discoBass[Math.floor(step / 2) % discoBass.length];
      this.triggerSynthLead(time, bassPitch, 'square', 0.1, stepDuration * 0.7, 900);

      if (isQuarterBeat && (beatIndex === 1 || beatIndex === 3)) {
        this.triggerChord(time, [329.63, 392.00, 493.88, 659.25], 0.25, 'triangle'); // Disco stab
      }
    } else if (trackId === 'boreal-aurora') {
      // Ethereal ambient choir swells
      if (step % 8 === 0) {
        const chordRoots = [
          [174.61, 220.00, 261.63, 329.63], // Fmaj7
          [220.00, 261.63, 329.63, 392.00], // Am7
          [196.00, 246.94, 293.66, 392.00], // G
          [146.83, 174.61, 220.00, 293.66], // Dm
        ];
        const chord = chordRoots[Math.floor(step / 8) % chordRoots.length];
        this.triggerChord(time, chord, 3.2, 'sine');
      }
    }
  }

  // Synthesis instruments
  private triggerKick(time: number, vol = 0.7) {
    const ctx = this.ctx;
    if (!ctx || !this.musicMasterGain) return;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.frequency.setValueAtTime(150, time);
    osc.frequency.exponentialRampToValueAtTime(38, time + 0.12);

    gain.gain.setValueAtTime(vol * 0.45, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.18);

    osc.connect(gain);
    gain.connect(this.musicMasterGain);

    osc.start(time);
    osc.stop(time + 0.18);
  }

  private triggerSnare(time: number) {
    const ctx = this.ctx;
    if (!ctx || !this.musicMasterGain) return;

    // Tone body
    const osc = ctx.createOscillator();
    const oscGain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(220, time);
    osc.frequency.exponentialRampToValueAtTime(90, time + 0.08);
    oscGain.gain.setValueAtTime(0.2, time);
    oscGain.gain.exponentialRampToValueAtTime(0.001, time + 0.12);
    osc.connect(oscGain);
    oscGain.connect(this.musicMasterGain);
    osc.start(time);
    osc.stop(time + 0.12);

    // Noise snap
    this.triggerNoiseBurst(time, 0.14, 0.12, 1200);
  }

  private triggerRimshot(time: number) {
    const ctx = this.ctx;
    if (!ctx || !this.musicMasterGain) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(480, time);
    osc.frequency.exponentialRampToValueAtTime(240, time + 0.04);
    gain.gain.setValueAtTime(0.12, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.05);
    osc.connect(gain);
    gain.connect(this.musicMasterGain);
    osc.start(time);
    osc.stop(time + 0.05);
  }

  private triggerHiHat(time: number, vol = 0.06) {
    this.triggerNoiseBurst(time, 0.035, vol, 7000);
  }

  private triggerNoiseBurst(time: number, duration: number, vol: number, highpassFreq: number) {
    const ctx = this.ctx;
    if (!ctx || !this.musicMasterGain) return;

    const bufferSize = ctx.sampleRate * duration;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(highpassFreq, time);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, time);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicMasterGain);

    noise.start(time);
  }

  private triggerSubBass(time: number, freq: number, duration: number) {
    const ctx = this.ctx;
    if (!ctx || !this.musicMasterGain) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, time);
    gain.gain.setValueAtTime(0.35, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + duration);
    osc.connect(gain);
    gain.connect(this.musicMasterGain);
    osc.start(time);
    osc.stop(time + duration);
  }

  private triggerSynthLead(time: number, freq: number, type: OscillatorType, vol: number, duration: number, filterFreq: number) {
    const ctx = this.ctx;
    if (!ctx || !this.musicMasterGain) return;

    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, time);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(filterFreq, time);
    filter.frequency.exponentialRampToValueAtTime(Math.max(200, filterFreq * 0.4), time + duration);

    gain.gain.setValueAtTime(vol, time);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicMasterGain);

    osc.start(time);
    osc.stop(time + duration);
  }

  private triggerChord(time: number, freqs: number[], duration: number, type: OscillatorType = 'sine') {
    const ctx = this.ctx;
    if (!ctx || !this.musicMasterGain) return;

    freqs.forEach((freq) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, time);

      gain.gain.setValueAtTime(0.05, time);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);

      osc.connect(gain);
      gain.connect(this.musicMasterGain!);

      osc.start(time);
      osc.stop(time + duration);
    });
  }

  private triggerAcousticPiano(time: number, freq: number, vol: number, duration: number) {
    const ctx = this.ctx;
    if (!ctx || !this.musicMasterGain) return;

    // Fundamental + gentle harmonic
    [1, 2].forEach((harmonic, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq * harmonic, time);

      const hVol = idx === 0 ? vol : vol * 0.35;
      gain.gain.setValueAtTime(hVol, time);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);

      osc.connect(gain);
      gain.connect(this.musicMasterGain!);

      osc.start(time);
      osc.stop(time + duration);
    });
  }

  private triggerCelloPad(time: number, freq: number, duration: number) {
    const ctx = this.ctx;
    if (!ctx || !this.musicMasterGain) return;

    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, time);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(420, time);

    gain.gain.setValueAtTime(0.01, time);
    gain.gain.linearRampToValueAtTime(0.08, time + 0.4);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicMasterGain);

    osc.start(time);
    osc.stop(time + duration);
  }

  private stopPlaybackInternal() {
    if (this.sequencerTimer !== null) {
      clearTimeout(this.sequencerTimer);
      this.sequencerTimer = null;
    }
  }

  // Live Analyser Data for Visualizer
  public getFrequencyData(array: Uint8Array): void {
    if (this.analyser) {
      this.analyser.getByteFrequencyData(array as any);
    } else {
      array.fill(0);
    }
  }

  // Observer Subscriptions
  public subscribe(listener: SoundStateListener): () => void {
    this.stateListeners.add(listener);
    listener(this.getState());
    return () => {
      this.stateListeners.delete(listener);
    };
  }

  public getState() {
    return {
      isPlaying: this.isMusicPlaying,
      currentTrack: this.getCurrentTrack(),
      currentTime: this.getCurrentTime(),
      duration: this.getCurrentTrack().duration,
      volume: this.masterVolume,
    };
  }

  private notifyState() {
    const state = this.getState();
    this.stateListeners.forEach((listener) => {
      try {
        listener(state);
      } catch {}
    });
  }
}

export const sound = new SoundEngine();
