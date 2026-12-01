import React, { useState, useEffect } from 'react';
import { 
  X, 
  Search, 
  Sparkles, 
  FileText, 
  FileSpreadsheet, 
  Presentation, 
  Folder, 
  Music, 
  Terminal, 
  Calculator, 
  Settings, 
  PenTool, 
  Play, 
  Pause, 
  SkipForward, 
  CloudSun, 
  Cpu, 
  HardDrive, 
  Battery, 
  ArrowRight, 
  Plus, 
  StickyNote,
  Maximize2,
  Pin,
  PinOff
} from 'lucide-react';
import { AppId, VirtualFile } from '../../types/os';
import { sound, TrackMetadata } from '../../utils/sound';
import { AppGlassIcon, DocumentGlassIcon } from './LiquidIcons';

interface HomeScreenProps {
  isOpen: boolean;
  onClose: () => void;
  onLaunchApp: (appId: AppId, customData?: any) => void;
  onOpenFile: (file: VirtualFile) => void;
  files: VirtualFile[];
  onCreateDoc: (type: 'word' | 'excel' | 'powerpoint' | 'notes') => void;
  dockAppIds?: AppId[];
  onTogglePinToDock?: (appId: AppId) => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  isOpen,
  onClose,
  onLaunchApp,
  onOpenFile,
  files,
  onCreateDoc,
  dockAppIds,
  onTogglePinToDock,
}) => {
  const [timeStr, setTimeStr] = useState('');
  const [dateStr, setDateStr] = useState('');
  const [greeting, setGreeting] = useState('Welcome');
  const [searchQuery, setSearchQuery] = useState('');
  const [scratchpadText, setScratchpadText] = useState(() => {
    try {
      return localStorage.getItem('aetheris_home_scratchpad') || 'Liquid OS architecture initialized.\n- Design fluid interfaces\n- Review quarterly forecast in Excel\n- Draft client deck in PowerPoint';
    } catch {
      return '';
    }
  });

  const [playbackState, setPlaybackState] = useState(sound.getState());

  useEffect(() => {
    const unsubscribe = sound.subscribe((state) => {
      setPlaybackState(state);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      const hours = now.getHours();
      if (hours < 12) setGreeting('Good Morning');
      else if (hours < 18) setGreeting('Good Afternoon');
      else setGreeting('Good Evening');

      setTimeStr(now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', second: '2-digit' }));
      setDateStr(now.toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }));
    };

    updateClock();
    const timer = setInterval(updateClock, 1000);
    return () => clearInterval(timer);
  }, []);

  // Save scratchpad
  const handleScratchpadChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const text = e.target.value;
    setScratchpadText(text);
    try {
      localStorage.setItem('aetheris_home_scratchpad', text);
    } catch {}
  };

  // Keyboard shortcut: Escape closes HomeScreen
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        sound.playClick();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const allApps: { id: AppId; name: string; category: string }[] = [
    { id: 'matrix', name: 'Matrix AI', category: 'Intelligence' },
    { id: 'word', name: 'Word', category: 'Documents' },
    { id: 'excel', name: 'Excel', category: 'Spreadsheets' },
    { id: 'powerpoint', name: 'PowerPoint', category: 'Presentations' },
    { id: 'notion', name: 'Workspace', category: 'Projects' },
    { id: 'files', name: 'Files', category: 'Storage' },
    { id: 'studio', name: 'Studio', category: 'Creative' },
    { id: 'audio', name: 'Music', category: 'Audio' },
    { id: 'notes', name: 'Notes', category: 'Productivity' },
    { id: 'calendar', name: 'Calendar', category: 'Schedule' },
    { id: 'terminal', name: 'Terminal', category: 'System' },
    { id: 'gallery', name: 'Gallery', category: 'Media' },
    { id: 'calc', name: 'Calculator', category: 'Utilities' },
    { id: 'settings', name: 'Settings', category: 'System' },
  ];

  const filteredApps = searchQuery.trim()
    ? allApps.filter(a => a.name.toLowerCase().includes(searchQuery.toLowerCase()) || a.category.toLowerCase().includes(searchQuery.toLowerCase()))
    : allApps;

  const recentDocs = files
    .filter(f => !f.isDeleted && f.type !== 'folder')
    .slice(0, 6);

  return (
    <div className="fixed inset-0 z-40 bg-slate-950/85 backdrop-blur-xl overflow-y-auto flex flex-col items-center p-6 md:p-12 transition-opacity duration-150 select-none">
      {/* Background radial gradient glow */}
      <div className="fixed inset-0 pointer-events-none bg-[radial-gradient(ellipse_80%_60%_at_50%_-20%,rgba(56,189,248,0.14),rgba(255,255,255,0))]" />

      {/* Top Header Row: Greeting & Close Button */}
      <div className="w-full max-w-6xl flex items-center justify-between mb-8 relative z-10">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-sky-400 mb-1">
            <span className="w-2 h-2 rounded-full bg-sky-400 animate-pulse" />
            <span>Aetheris Liquid OS · Dashboard</span>
          </div>
          <h1 className="text-3xl md:text-4xl font-bold tracking-tight text-white">
            {greeting}, <span className="liquid-text-shimmer">Architect</span>
          </h1>
        </div>

        {/* Close Button / Return to Desktop */}
        <button
          onClick={() => {
            sound.playClick();
            onClose();
          }}
          className="flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 text-white text-xs font-medium backdrop-blur-xl transition-all shadow-lg hover:scale-105 active:scale-95 cursor-pointer"
        >
          <span>Return to Desktop</span>
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Search Bar */}
      <div className="w-full max-w-6xl mb-8 relative z-10">
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
          <input
            type="text"
            placeholder="Search applications, documents, notes, or press Escape to return..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-12 pr-4 py-3.5 rounded-2xl bg-white/[0.08] border border-white/15 focus:border-sky-400/60 focus:bg-white/[0.12] focus:ring-2 focus:ring-sky-400/20 text-white placeholder-slate-400 text-sm backdrop-blur-2xl transition-all outline-hidden shadow-xl"
          />
        </div>
      </div>

      {/* Main Grid: Widgets & Quick Actions */}
      <div className="w-full max-w-6xl grid grid-cols-1 lg:grid-cols-3 gap-6 mb-10 relative z-10">
        {/* Left Column: Clock & Live Weather Card */}
        <div className="rounded-3xl p-6 liquid-glass flex flex-col justify-between min-h-[220px]">
          <div>
            <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
              <span>Local System Time</span>
              <span className="text-sky-400 font-mono">UTC+00:00</span>
            </div>
            <div className="text-4xl font-bold text-white tracking-tight font-mono tabular-nums mb-1">
              {timeStr}
            </div>
            <div className="text-xs text-slate-300 font-medium">
              {dateStr}
            </div>
          </div>

          {/* Mini Weather Row */}
          <div className="mt-6 pt-4 border-t border-white/10 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-400/30 flex items-center justify-center text-amber-300">
                <CloudSun className="w-5 h-5" />
              </div>
              <div>
                <div className="text-sm font-semibold text-white">21°C · Partly Cloudy</div>
                <div className="text-[11px] text-slate-400">Humidity 48% · Wind 12 km/h</div>
              </div>
            </div>
            <span className="text-xs font-mono text-slate-300">San Francisco</span>
          </div>
        </div>

        {/* Center Column: Live Music Player Widget */}
        <div 
          onClick={() => {
            sound.playWindowOpen();
            onLaunchApp('audio');
            onClose();
          }}
          className="rounded-3xl p-6 liquid-glass flex flex-col justify-between min-h-[220px] cursor-pointer group hover:border-white/30 transition-all shadow-xl"
        >
          <div className="flex items-center justify-between text-xs text-slate-400">
            <div className="flex items-center gap-1.5 text-sky-400 font-medium">
              <Music className="w-3.5 h-3.5 animate-pulse" />
              <span>Aetheris Music</span>
            </div>
            <span className="text-[10px] text-slate-400 group-hover:text-white transition-colors">Open Player →</span>
          </div>

          <div className="flex items-center gap-4 my-2">
            <div className={`w-16 h-16 rounded-2xl bg-gradient-to-tr ${playbackState.currentTrack.coverGradient} flex items-center justify-center shadow-lg shrink-0 ${playbackState.isPlaying ? 'animate-[spin_10s_linear_infinite]' : ''}`}>
              <div className="w-5 h-5 rounded-full bg-slate-950 flex items-center justify-center border border-white/40">
                <div className="w-1.5 h-1.5 rounded-full bg-white" />
              </div>
            </div>
            <div className="min-w-0">
              <h3 className="text-base font-bold text-white truncate">
                {playbackState.currentTrack.title}
              </h3>
              <p className="text-xs text-slate-300 truncate">
                {playbackState.currentTrack.artist}
              </p>
              <span className="text-[11px] font-mono text-sky-400">
                {playbackState.currentTrack.genre}
              </span>
            </div>
          </div>

          <div className="flex items-center justify-between pt-3 border-t border-white/10" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  sound.playClick();
                  sound.togglePlay();
                }}
                className="p-2.5 rounded-full bg-white/15 hover:bg-white/25 text-white shadow-md transition-transform active:scale-95"
              >
                {playbackState.isPlaying ? <Pause className="w-4 h-4 fill-white" /> : <Play className="w-4 h-4 fill-white ml-0.5" />}
              </button>
              <button
                onClick={() => {
                  sound.playClick();
                  sound.nextTrack();
                }}
                className="p-2 rounded-full hover:bg-white/10 text-slate-300 hover:text-white transition-colors"
              >
                <SkipForward className="w-4 h-4" />
              </button>
            </div>
            <div className="flex items-end gap-1 h-4">
              <span className={`w-1 rounded-full bg-sky-400 ${playbackState.isPlaying ? 'h-4 animate-pulse' : 'h-1.5'}`} />
              <span className={`w-1 rounded-full bg-indigo-400 ${playbackState.isPlaying ? 'h-3 animate-pulse delay-75' : 'h-1.5'}`} />
              <span className={`w-1 rounded-full bg-purple-400 ${playbackState.isPlaying ? 'h-4 animate-pulse delay-150' : 'h-1.5'}`} />
              <span className={`w-1 rounded-full bg-emerald-400 ${playbackState.isPlaying ? 'h-2 animate-pulse delay-100' : 'h-1.5'}`} />
            </div>
          </div>
        </div>

        {/* Right Column: Scratchpad Sticky Note */}
        <div className="rounded-3xl p-6 liquid-glass flex flex-col justify-between min-h-[220px]">
          <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
            <div className="flex items-center gap-1.5 text-amber-300 font-medium">
              <StickyNote className="w-3.5 h-3.5" />
              <span>Quick Scratchpad</span>
            </div>
            <span className="text-[10px] text-slate-500">Auto-saved</span>
          </div>

          <textarea
            value={scratchpadText}
            onChange={handleScratchpadChange}
            placeholder="Type quick thoughts, phone numbers, or code snippets..."
            className="flex-1 w-full bg-transparent resize-none text-xs text-slate-200 placeholder-slate-500 outline-hidden font-mono leading-relaxed"
            rows={4}
          />

          <div className="pt-3 border-t border-white/10 flex items-center justify-between text-[11px] text-slate-400">
            <span>{scratchpadText.length} characters</span>
            <button
              onClick={() => {
                sound.playWindowOpen();
                onLaunchApp('notes');
                onClose();
              }}
              className="text-amber-300 hover:underline cursor-pointer"
            >
              Open in Notes →
            </button>
          </div>
        </div>
      </div>

      {/* Applications Launchpad Grid */}
      <div className="w-full max-w-6xl mb-10 relative z-10">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-300">
            Applications ({filteredApps.length})
          </h2>
          <span className="text-xs text-slate-400">Click to launch application</span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
          {filteredApps.map((app) => {
            const isPinned = dockAppIds ? dockAppIds.includes(app.id) : true;
            return (
              <div key={app.id} className="relative group">
                {onTogglePinToDock && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      sound.playClick();
                      onTogglePinToDock(app.id);
                    }}
                    className={`absolute top-2.5 right-2.5 z-20 p-1.5 rounded-lg border transition-all cursor-pointer ${
                      isPinned
                        ? 'bg-sky-500/20 border-sky-400/40 text-sky-300 opacity-0 group-hover:opacity-100 hover:bg-rose-500/25 hover:border-rose-400/50 hover:text-rose-200'
                        : 'bg-white/10 border-white/20 text-slate-300 opacity-75 group-hover:opacity-100 hover:bg-emerald-500/25 hover:border-emerald-400/50 hover:text-emerald-200'
                    }`}
                    title={isPinned ? 'Remove from Dock' : 'Pin to Dock'}
                  >
                    {isPinned ? <PinOff className="w-3.5 h-3.5" /> : <Pin className="w-3.5 h-3.5" />}
                  </button>
                )}
                <button
                  onClick={() => {
                    sound.playWindowOpen();
                    onLaunchApp(app.id);
                    onClose();
                  }}
                  className="w-full p-4 rounded-2xl liquid-glass flex flex-col items-center text-center transition-all duration-200 hover:scale-105 hover:border-white/30 hover:bg-white/[0.12] active:scale-95 cursor-pointer shadow-lg"
                >
                  <div className="w-16 h-16 mb-3 flex items-center justify-center transition-transform group-hover:scale-110">
                    <AppGlassIcon appId={app.id} size={60} />
                  </div>
                  <span className="text-xs font-semibold text-white truncate max-w-full mb-0.5">
                    {app.name}
                  </span>
                  <span className="text-[10px] text-slate-400 font-medium">
                    {app.category}
                  </span>
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Recent Documents Shelf */}
      <div className="w-full max-w-6xl mb-8 relative z-10">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-300">
            Recent Documents & Projects
          </h2>
          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                sound.playClick();
                onCreateDoc('word');
                onClose();
              }}
              className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-sky-500/20 border border-sky-400/30 text-sky-300 text-xs hover:bg-sky-500/30 transition-colors"
            >
              <Plus className="w-3 h-3" />
              <span>New Doc</span>
            </button>
            <button
              onClick={() => {
                sound.playClick();
                onCreateDoc('excel');
                onClose();
              }}
              className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 text-xs hover:bg-emerald-500/30 transition-colors"
            >
              <Plus className="w-3 h-3" />
              <span>New Sheet</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {recentDocs.map((file) => (
            <div
              key={file.id}
              onClick={() => {
                sound.playClick();
                onOpenFile(file);
                onClose();
              }}
              className="p-3.5 rounded-2xl liquid-glass flex items-center justify-between group hover:border-white/30 hover:bg-white/[0.12] transition-all cursor-pointer shadow-md"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center shrink-0 border border-white/15">
                  {file.type === 'sheet' ? (
                    <FileSpreadsheet className="w-4 h-4 text-emerald-400" />
                  ) : file.type === 'presentation' ? (
                    <Presentation className="w-4 h-4 text-amber-400" />
                  ) : (
                    <DocumentGlassIcon size={22} />
                  )}
                </div>
                <div className="min-w-0">
                  <h4 className="text-xs font-semibold text-white truncate group-hover:text-sky-300 transition-colors">
                    {file.name}
                  </h4>
                  <div className="flex items-center gap-1.5 text-[10px] text-slate-400">
                    <span>{file.size}</span>
                    <span>·</span>
                    <span>{file.updatedAt}</span>
                  </div>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-slate-500 group-hover:text-white group-hover:translate-x-0.5 transition-all" />
            </div>
          ))}
        </div>
      </div>

      {/* System Vitals Summary */}
      <div className="w-full max-w-6xl pt-6 border-t border-white/10 flex flex-wrap items-center justify-between text-xs text-slate-400 gap-4 relative z-10">
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-2">
            <Cpu className="w-4 h-4 text-sky-400" />
            <span>CPU: <strong className="text-white font-mono">14%</strong></span>
          </div>
          <div className="flex items-center gap-2">
            <HardDrive className="w-4 h-4 text-emerald-400" />
            <span>RAM: <strong className="text-white font-mono">4.2 / 16 GB</strong></span>
          </div>
          <div className="flex items-center gap-2">
            <Battery className="w-4 h-4 text-amber-400" />
            <span>Battery: <strong className="text-white font-mono">98% (Charging)</strong></span>
          </div>
        </div>

        <div>
          <span>Press <kbd className="px-1.5 py-0.5 rounded bg-white/10 border border-white/15 font-mono text-[10px] text-white">Esc</kbd> or click Return to Desktop</span>
        </div>
      </div>
    </div>
  );
};
