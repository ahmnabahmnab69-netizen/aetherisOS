import React, { useState, useEffect, useRef } from 'react';
import { 
  Play, 
  Pause, 
  SkipForward, 
  SkipBack, 
  Volume2, 
  VolumeX, 
  Disc, 
  Waves, 
  Radio, 
  Upload, 
  Repeat, 
  Shuffle, 
  Music,
  Heart,
  ListMusic
} from 'lucide-react';
import { sound, REAL_MUSIC_TRACKS, TrackMetadata } from '../../utils/sound';

export const AudioApp: React.FC = () => {
  const [playback, setPlayback] = useState(sound.getState());
  const [volume, setVolume] = useState(sound.getVolume() * 100);
  const [isMuted, setIsMuted] = useState(sound.getMuted());
  const [isRepeat, setIsRepeat] = useState(false);
  const [isShuffle, setIsShuffle] = useState(false);
  const [likedTrackIds, setLikedTrackIds] = useState<Set<string>>(new Set(['cyber-drift']));
  const [activeTab, setActiveTab] = useState<'library' | 'visualizer'>('library');

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const scrubberRef = useRef<HTMLDivElement | null>(null);
  const isDraggingScrubber = useRef(false);

  // Subscribe to real sound engine state
  useEffect(() => {
    const unsubscribe = sound.subscribe((state) => {
      setPlayback(state);
    });
    return () => unsubscribe();
  }, []);

  const currentTrack = playback.currentTrack;

  // Format seconds to mm:ss
  const formatTime = (seconds: number) => {
    if (isNaN(seconds) || seconds < 0) return '0:00';
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  const handleTogglePlay = () => {
    sound.playClick();
    sound.togglePlay();
  };

  const handleNext = () => {
    sound.playClick();
    sound.nextTrack();
  };

  const handlePrev = () => {
    sound.playClick();
    sound.prevTrack();
  };

  const handleSelectTrack = (idx: number) => {
    sound.playClick();
    sound.playTrack(idx, 0);
  };

  const handleToggleLike = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    sound.playClick();
    setLikedTrackIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleVolumeChange = (newVol: number) => {
    setVolume(newVol);
    sound.setVolume(newVol / 100);
    if (isMuted && newVol > 0) {
      setIsMuted(false);
      sound.setMuted(false);
    }
  };

  const handleToggleMute = () => {
    sound.playClick();
    const nextMute = !isMuted;
    setIsMuted(nextMute);
    sound.setMuted(nextMute);
  };

  const handleScrubberMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    isDraggingScrubber.current = true;
    updateSeekFromEvent(e.clientX);

    const onMouseMove = (moveEvent: MouseEvent) => {
      if (isDraggingScrubber.current) {
        updateSeekFromEvent(moveEvent.clientX);
      }
    };

    const onMouseUp = () => {
      isDraggingScrubber.current = false;
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
    };

    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
  };

  const updateSeekFromEvent = (clientX: number) => {
    if (!scrubberRef.current) return;
    const rect = scrubberRef.current.getBoundingClientRect();
    const pos = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    const targetTime = pos * currentTrack.duration;
    sound.seek(targetTime);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      sound.playNotification();
      sound.playCustomAudioFile(file);
    }
  };

  // Real Audio Spectrum & Oscilloscope Visualizer
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId: number;
    const freqData = new Uint8Array(32);

    const render = () => {
      sound.getFrequencyData(freqData);
      const width = canvas.width;
      const height = canvas.height;
      ctx.clearRect(0, 0, width, height);

      const isPlaying = playback.isPlaying;
      const barCount = 28;
      const barWidth = 6;
      const gap = 5;
      const totalWidth = barCount * (barWidth + gap);
      const startX = (width - totalWidth) / 2;

      for (let i = 0; i < barCount; i++) {
        // Read real audio frequency
        const freqVal = freqData[i % freqData.length] || 0;
        const normalized = isPlaying ? Math.max(0.08, freqVal / 255) : 0.05;
        const barHeight = Math.max(4, normalized * (height * 0.75));

        const x = startX + i * (barWidth + gap);
        const y = (height - barHeight) / 2;

        const grad = ctx.createLinearGradient(0, y, 0, y + barHeight);
        grad.addColorStop(0, currentTrack.color);
        grad.addColorStop(1, 'rgba(255, 255, 255, 0.25)');

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.roundRect(x, y, barWidth, barHeight, 3);
        ctx.fill();

        // Top specular reflection dot
        if (isPlaying && normalized > 0.4) {
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(x + barWidth / 2, y - 4, 1.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      animId = requestAnimationFrame(render);
    };

    render();
    return () => cancelAnimationFrame(animId);
  }, [playback.isPlaying, currentTrack]);

  const progressPercent = currentTrack.duration > 0 
    ? Math.min(100, (playback.currentTime / currentTrack.duration) * 100) 
    : 0;

  return (
    <div className="flex flex-col h-full w-full bg-slate-950/85 backdrop-blur-2xl text-slate-100 select-none overflow-hidden font-sans">
      {/* Hidden file input for custom audio import */}
      <input
        ref={fileInputRef}
        type="file"
        accept="audio/*"
        onChange={handleFileUpload}
        className="hidden"
      />

      {/* Main Track Display Area */}
      <div className="relative p-6 border-b border-white/10 flex flex-col md:flex-row items-center gap-6 bg-gradient-to-b from-white/[0.05] to-transparent">
        {/* Animated Vinyl Disc Cover */}
        <div className="relative group shrink-0">
          <div 
            className={`w-36 h-36 rounded-2xl bg-gradient-to-tr ${currentTrack.coverGradient} p-1 shadow-2xl flex items-center justify-center relative overflow-hidden transition-all duration-300 ${
              playback.isPlaying ? 'ring-2 ring-white/40 shadow-cyan-500/20' : 'opacity-90'
            }`}
          >
            {/* Vinyl record grooves simulation */}
            <div className={`w-32 h-32 rounded-full border-2 border-white/20 flex items-center justify-center ${playback.isPlaying ? 'animate-[spin_8s_linear_infinite]' : ''}`}>
              <div className="w-24 h-24 rounded-full border border-white/25 flex items-center justify-center">
                <div className="w-16 h-16 rounded-full border border-white/30 flex items-center justify-center bg-black/40 backdrop-blur-xs">
                  <div className="w-6 h-6 rounded-full bg-white/90 flex items-center justify-center shadow-inner">
                    <div className="w-2 h-2 rounded-full bg-slate-900" />
                  </div>
                </div>
              </div>
            </div>
            
            {/* Center glowing badge */}
            <div className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-md bg-black/40 backdrop-blur-md border border-white/20 text-[10px] font-mono text-white/90">
              {currentTrack.bpm} BPM
            </div>
          </div>
        </div>

        {/* Track Metadata & Live Visualizer */}
        <div className="flex-1 min-w-0 flex flex-col justify-between w-full">
          <div>
            <div className="flex items-center justify-between gap-3 mb-1">
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <span className="text-sky-400 font-medium">{currentTrack.genre}</span>
                <span aria-hidden="true">·</span>
                <span>{currentTrack.album}</span>
              </div>
              <button
                onClick={(e) => handleToggleLike(currentTrack.id, e)}
                className="p-1 rounded-full text-slate-400 hover:text-rose-400 transition-colors"
                title="Favorite Track"
              >
                <Heart className={`w-4 h-4 ${likedTrackIds.has(currentTrack.id) ? 'fill-rose-500 text-rose-500' : ''}`} />
              </button>
            </div>
            <h2 className="text-xl font-bold tracking-tight text-white truncate mb-1">
              {currentTrack.title}
            </h2>
            <p className="text-xs text-slate-300 font-medium mb-3">
              {currentTrack.artist}
            </p>
          </div>

          {/* Mini Real Spectrum Visualizer */}
          <div className="h-10 w-full bg-black/30 rounded-xl border border-white/10 overflow-hidden relative flex items-center justify-center">
            <canvas
              ref={canvasRef}
              width={340}
              height={40}
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </div>

      {/* Track Library List */}
      <div className="flex-1 overflow-y-auto p-4 space-y-1.5">
        <div className="flex items-center justify-between px-2 mb-2">
          <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
            Audio Library ({REAL_MUSIC_TRACKS.length} Real Tracks)
          </span>
          <button
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/8 hover:bg-white/15 border border-white/10 text-xs text-slate-200 hover:text-white transition-colors"
            title="Import custom audio file from your device"
          >
            <Upload className="w-3 h-3 text-sky-400" />
            <span>Import Track</span>
          </button>
        </div>

        {REAL_MUSIC_TRACKS.map((track, idx) => {
          const isSelected = track.id === currentTrack.id;
          const isLiked = likedTrackIds.has(track.id);

          return (
            <div
              key={track.id}
              onClick={() => handleSelectTrack(idx)}
              className={`w-full flex items-center justify-between p-2.5 rounded-xl border transition-all cursor-pointer ${
                isSelected
                  ? 'bg-white/15 border-white/30 shadow-md ring-1 ring-sky-400/40'
                  : 'bg-white/[0.03] border-white/6 hover:bg-white/[0.08] hover:border-white/15'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div 
                  className={`w-9 h-9 rounded-lg bg-gradient-to-tr ${track.coverGradient} flex items-center justify-center shrink-0 shadow-xs`}
                >
                  {isSelected && playback.isPlaying ? (
                    <div className="flex items-end gap-0.5 h-3.5">
                      <span className="w-0.5 h-full bg-white animate-pulse" />
                      <span className="w-0.5 h-2 bg-white animate-pulse delay-75" />
                      <span className="w-0.5 h-3 bg-white animate-pulse delay-150" />
                    </div>
                  ) : (
                    <Disc className="w-4 h-4 text-white/80" />
                  )}
                </div>
                <div className="min-w-0 text-left">
                  <h4 className="text-xs font-semibold text-white truncate">{track.title}</h4>
                  <p className="text-[11px] text-slate-400 truncate">{track.artist} · {track.genre}</p>
                </div>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <button
                  onClick={(e) => handleToggleLike(track.id, e)}
                  className="p-1 text-slate-400 hover:text-rose-400 transition-colors"
                >
                  <Heart className={`w-3.5 h-3.5 ${isLiked ? 'fill-rose-500 text-rose-500' : ''}`} />
                </button>
                <span className="text-xs font-mono tabular-nums text-slate-400">
                  {formatTime(track.duration)}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Real Interactive Scrubber & Transport Player Footer */}
      <footer className="border-t border-white/10 bg-slate-900/90 backdrop-blur-2xl p-4 flex flex-col gap-2.5">
        {/* Scrubber Progress Bar */}
        <div className="flex items-center gap-2.5 text-[11px] font-mono tabular-nums text-slate-400">
          <span className="w-9 text-right text-slate-300 font-medium">{formatTime(playback.currentTime)}</span>
          <div
            ref={scrubberRef}
            onMouseDown={handleScrubberMouseDown}
            className="flex-1 h-2 bg-white/15 rounded-full cursor-pointer relative group flex items-center"
          >
            {/* Filled Progress */}
            <div
              className="h-full bg-gradient-to-r from-sky-400 to-indigo-400 rounded-full relative transition-[width] duration-75"
              style={{ width: `${progressPercent}%` }}
            >
              {/* Scrub Handle */}
              <div className="absolute right-0 top-1/2 -translate-y-1/2 w-3.5 h-3.5 rounded-full bg-white shadow-md border border-slate-900 scale-0 group-hover:scale-100 transition-transform" />
            </div>
          </div>
          <span className="w-9 text-slate-400">-{formatTime(Math.max(0, currentTrack.duration - playback.currentTime))}</span>
        </div>

        {/* Transport Controls Row */}
        <div className="flex items-center justify-between gap-4">
          {/* Left: Mode toggles */}
          <div className="flex items-center gap-1.5 w-32">
            <button
              onClick={() => setIsShuffle(!isShuffle)}
              className={`p-1.5 rounded-lg transition-colors ${
                isShuffle ? 'bg-sky-500/20 text-sky-400' : 'text-slate-400 hover:text-white hover:bg-white/10'
              }`}
              title="Shuffle"
            >
              <Shuffle className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => setIsRepeat(!isRepeat)}
              className={`p-1.5 rounded-lg transition-colors ${
                isRepeat ? 'bg-sky-500/20 text-sky-400' : 'text-slate-400 hover:text-white hover:bg-white/10'
              }`}
              title="Repeat"
            >
              <Repeat className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Center: Play/Pause, Next, Prev */}
          <div className="flex items-center gap-3">
            <button
              onClick={handlePrev}
              className="p-2 rounded-full hover:bg-white/10 text-slate-300 hover:text-white transition-colors"
              title="Previous Track"
            >
              <SkipBack className="w-4 h-4" />
            </button>
            <button
              onClick={handleTogglePlay}
              className="p-3.5 rounded-full bg-white text-slate-950 hover:bg-slate-200 shadow-xl transition-transform active:scale-95 cursor-pointer"
              title={playback.isPlaying ? 'Pause' : 'Play'}
            >
              {playback.isPlaying ? (
                <Pause className="w-5 h-5 fill-slate-950" />
              ) : (
                <Play className="w-5 h-5 fill-slate-950 ml-0.5" />
              )}
            </button>
            <button
              onClick={handleNext}
              className="p-2 rounded-full hover:bg-white/10 text-slate-300 hover:text-white transition-colors"
              title="Next Track"
            >
              <SkipForward className="w-4 h-4" />
            </button>
          </div>

          {/* Right: Volume Bar */}
          <div className="flex items-center gap-2 w-32 justify-end">
            <button
              onClick={handleToggleMute}
              className="text-slate-400 hover:text-white transition-colors"
              title={isMuted ? 'Unmute' : 'Mute'}
            >
              {isMuted || volume === 0 ? (
                <VolumeX className="w-4 h-4 text-rose-400" />
              ) : (
                <Volume2 className="w-4 h-4" />
              )}
            </button>
            <input
              type="range"
              min="0"
              max="100"
              value={isMuted ? 0 : volume}
              onChange={(e) => handleVolumeChange(Number(e.target.value))}
              className="w-18 accent-sky-400 h-1 bg-white/20 rounded-lg cursor-pointer"
            />
          </div>
        </div>
      </footer>
    </div>
  );
};
