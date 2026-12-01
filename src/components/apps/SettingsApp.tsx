import React, { useState, useMemo } from 'react';
import {
  Sliders,
  Sparkles,
  Volume2,
  Layers,
  Info,
  Monitor,
  Check,
  Clock,
  LayoutGrid,
  Keyboard,
  HardDrive,
  RotateCcw,
  Download,
  BellOff,
  Search,
  Eye,
  Power,
  Palette,
  AppWindow,
} from 'lucide-react';
import {
  SystemSettings,
  WallpaperPreset,
  AccentColor,
  DockIconSize,
  WindowCornerRadius,
} from '../../types/os';
import { sound } from '../../utils/sound';

interface SettingsAppProps {
  settings: SystemSettings;
  onUpdateSettings: (newSettings: Partial<SystemSettings>) => void;
  onResetSettings?: () => void;
  onRestoreDefaultDock?: () => void;
  onRestartSystem?: () => void;
  pinnedDockCount?: number;
  totalFilesCount?: number;
}

type SettingsTab = 'appearance' | 'glass' | 'dock' | 'time' | 'sound' | 'system';

const ACCENT_PRESETS: { id: AccentColor; name: string; swatch: string }[] = [
  { id: 'sky', name: 'Aether Sky', swatch: 'bg-sky-400' },
  { id: 'violet', name: 'Nebula Violet', swatch: 'bg-violet-400' },
  { id: 'emerald', name: 'Boreal Emerald', swatch: 'bg-emerald-400' },
  { id: 'rose', name: 'Coral Rose', swatch: 'bg-rose-400' },
  { id: 'amber', name: 'Solstice Amber', swatch: 'bg-amber-400' },
];

export const SettingsApp: React.FC<SettingsAppProps> = ({
  settings,
  onUpdateSettings,
  onResetSettings,
  onRestoreDefaultDock,
  onRestartSystem,
  pinnedDockCount = 14,
  totalFilesCount = 0,
}) => {
  const [activeTab, setActiveTab] = useState<SettingsTab>('appearance');
  const [searchQuery, setSearchQuery] = useState('');
  const [confirmFactoryReset, setConfirmFactoryReset] = useState(false);

  const presets: { id: WallpaperPreset; name: string; gradient: string }[] = [
    { id: 'fluid-opaline', name: 'Opaline Glass', gradient: 'from-indigo-600 via-sky-500 to-rose-400' },
    { id: 'deep-obsidian', name: 'Deep Obsidian', gradient: 'from-slate-900 via-slate-800 to-slate-700' },
    { id: 'solstice-amber', name: 'Solstice Amber', gradient: 'from-amber-600 via-orange-500 to-rose-600' },
    { id: 'boreal-emerald', name: 'Boreal Emerald', gradient: 'from-emerald-700 via-teal-500 to-cyan-500' },
    { id: 'crystal-pearl', name: 'Crystal Pearl', gradient: 'from-sky-300 via-indigo-200 to-slate-400' },
  ];

  const navItems: { id: SettingsTab; label: string; icon: React.ReactNode; keywords: string }[] = [
    { id: 'appearance', label: 'Appearance', icon: <Monitor className="w-4 h-4" />, keywords: 'wallpaper theme color motion transparency' },
    { id: 'glass', label: 'Glass & Windows', icon: <Layers className="w-4 h-4" />, keywords: 'blur opacity specular radius corners window' },
    { id: 'dock', label: 'Dock & Desktop', icon: <LayoutGrid className="w-4 h-4" />, keywords: 'dock magnification icon size desktop shortcuts' },
    { id: 'time', label: 'Time & Top Bar', icon: <Clock className="w-4 h-4" />, keywords: 'clock 24h seconds date timezone' },
    { id: 'sound', label: 'Sound & Focus', icon: <Volume2 className="w-4 h-4" />, keywords: 'audio volume mute notifications do not disturb' },
    { id: 'system', label: 'Storage & System', icon: <Info className="w-4 h-4" />, keywords: 'storage memory shortcuts backup reset about' },
  ];

  const storageStats = useMemo(() => {
    let totalBytes = 0;
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i) || '';
        const val = localStorage.getItem(key) || '';
        totalBytes += (key.length + val.length) * 2;
      }
    } catch {}
    const kb = (totalBytes / 1024).toFixed(1);
    const pct = Math.min(100, Math.max(2, Math.round((totalBytes / (5 * 1024 * 1024)) * 100)));
    return { kb, pct };
  }, [settings, totalFilesCount, pinnedDockCount]);

  const detectedTimezone = useMemo(() => {
    try {
      return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
    } catch {
      return 'Local Time';
    }
  }, []);

  const handleExportSettings = () => {
    sound.playClick();
    const blob = new Blob([JSON.stringify(settings, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'aetheris-preferences.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const filteredNav = searchQuery.trim()
    ? navItems.filter(
        (n) =>
          n.label.toLowerCase().includes(searchQuery.toLowerCase()) ||
          n.keywords.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : navItems;

  return (
    <div className="flex h-full w-full bg-slate-950/80 backdrop-blur-xl text-slate-100 select-none overflow-hidden">
      {/* Left Navigation Sidebar */}
      <aside className="w-56 border-r border-white/10 bg-white/[0.02] flex flex-col p-3 shrink-0">
        <div className="px-2 py-1.5 mb-2">
          <div className="text-xs font-bold text-white tracking-tight flex items-center gap-2">
            <Sliders className="w-4 h-4 text-sky-400" />
            System Preferences
          </div>
          <p className="text-[10px] text-slate-400 mt-0.5">Aetheris Liquid OS Control</p>
        </div>

        <div className="relative mb-3">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              const val = e.target.value;
              setSearchQuery(val);
              const match = navItems.find(
                (n) =>
                  n.label.toLowerCase().includes(val.toLowerCase()) ||
                  n.keywords.toLowerCase().includes(val.toLowerCase())
              );
              if (val.trim() && match) setActiveTab(match.id);
            }}
            placeholder="Find a setting..."
            className="w-full bg-white/5 border border-white/10 rounded-xl pl-8 pr-2.5 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-sky-400/60"
          />
        </div>

        <nav className="space-y-1 flex-1 overflow-y-auto">
          {filteredNav.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  sound.playClick();
                  setActiveTab(item.id);
                }}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium transition-all cursor-pointer ${
                  active
                    ? 'bg-sky-500/20 text-white border border-sky-400/40 shadow-sm'
                    : 'text-slate-300 hover:bg-white/[0.07] hover:text-white border border-transparent'
                }`}
              >
                <span className={active ? 'text-sky-400' : 'text-slate-400'}>{item.icon}</span>
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {onResetSettings && (
          <button
            onClick={onResetSettings}
            className="mt-3 w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-[11px] font-medium text-slate-300 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5 text-amber-400" />
            Reset Preferences
          </button>
        )}
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 overflow-y-auto p-6">
        <div className="max-w-2xl mx-auto space-y-5">
          {/* 1. APPEARANCE */}
          {activeTab === 'appearance' && (
            <>
              <div>
                <h2 className="text-lg font-bold text-white tracking-tight">Appearance & Wallpaper</h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Personalize dynamic fluid wallpapers, accent highlights, and visual comfort.
                </p>
              </div>

              <section className="p-4 rounded-2xl bg-white/5 border border-white/10 space-y-3">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-200">
                  <Monitor className="w-4 h-4 text-sky-400" />
                  <span>Liquid Canvas Wallpaper</span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {presets.map((p) => {
                    const isSelected = settings.wallpaper === p.id;
                    return (
                      <button
                        key={p.id}
                        onClick={() => {
                          sound.playClick();
                          onUpdateSettings({ wallpaper: p.id });
                        }}
                        className={`group relative p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                          isSelected
                            ? 'bg-white/15 border-white/30 ring-2 ring-sky-400/50'
                            : 'bg-white/[0.03] border-white/10 hover:bg-white/[0.08]'
                        }`}
                      >
                        <div className={`h-14 rounded-lg bg-gradient-to-br ${p.gradient} mb-2 flex items-center justify-center shadow-inner`}>
                          {isSelected && (
                            <div className="w-5 h-5 rounded-full bg-white/90 text-slate-900 flex items-center justify-center shadow">
                              <Check className="w-3 h-3 stroke-[3]" />
                            </div>
                          )}
                        </div>
                        <span className="text-xs font-medium text-slate-200 group-hover:text-white block truncate">
                          {p.name}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="pt-2 border-t border-white/10 space-y-2.5 text-xs">
                  <label className="flex items-center justify-between text-slate-300 cursor-pointer">
                    <span>Interactive Fluid Physics (Cursor ripple)</span>
                    <input
                      type="checkbox"
                      checked={settings.fluidInteractive}
                      onChange={(e) => onUpdateSettings({ fluidInteractive: e.target.checked })}
                      className="accent-sky-400 w-4 h-4 rounded cursor-pointer"
                    />
                  </label>
                </div>
              </section>

              <section className="p-4 rounded-2xl bg-white/5 border border-white/10 space-y-3">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-200">
                  <Palette className="w-4 h-4 text-sky-400" />
                  <span>System Accent & Accessibility</span>
                </div>

                <div>
                  <span className="block text-[11px] text-slate-400 mb-2">Accent Color</span>
                  <div className="flex flex-wrap gap-2">
                    {ACCENT_PRESETS.map((ac) => {
                      const active = (settings.accentColor || 'sky') === ac.id;
                      return (
                        <button
                          key={ac.id}
                          onClick={() => {
                            sound.playClick();
                            onUpdateSettings({ accentColor: ac.id });
                          }}
                          className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs transition-all cursor-pointer ${
                            active
                              ? 'bg-white/15 border-white/30 text-white font-semibold'
                              : 'bg-white/[0.03] border-white/10 text-slate-300 hover:bg-white/10'
                          }`}
                        >
                          <span className={`w-3 h-3 rounded-full ${ac.swatch}`} />
                          <span>{ac.name}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="pt-2 border-t border-white/10 space-y-2.5 text-xs">
                  <label className="flex items-center justify-between text-slate-300 cursor-pointer">
                    <div>
                      <span className="block font-medium text-slate-200">Reduce Transparency</span>
                      <span className="text-[10px] text-slate-400">Increases window contrast and reduces background bleed</span>
                    </div>
                    <input
                      type="checkbox"
                      checked={Boolean(settings.reduceTransparency)}
                      onChange={(e) => onUpdateSettings({ reduceTransparency: e.target.checked })}
                      className="accent-sky-400 w-4 h-4 rounded cursor-pointer"
                    />
                  </label>

                  <label className="flex items-center justify-between text-slate-300 cursor-pointer">
                    <div>
                      <span className="block font-medium text-slate-200">Reduce Motion</span>
                      <span className="text-[10px] text-slate-400">Minimizes UI transitions and window opening animations</span>
                    </div>
                    <input
                      type="checkbox"
                      checked={Boolean(settings.reduceMotion)}
                      onChange={(e) => onUpdateSettings({ reduceMotion: e.target.checked })}
                      className="accent-sky-400 w-4 h-4 rounded cursor-pointer"
                    />
                  </label>
                </div>
              </section>
            </>
          )}

          {/* 2. GLASS & WINDOWS */}
          {activeTab === 'glass' && (
            <>
              <div>
                <h2 className="text-lg font-bold text-white tracking-tight">Liquid Glass & Windows</h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Fine-tune backdrop refraction, translucency, specular rims, and window geometry.
                </p>
              </div>

              <section className="p-4 rounded-2xl bg-white/5 border border-white/10 space-y-4">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-200">
                  <Sparkles className="w-4 h-4 text-sky-400" />
                  <span>Optical Compositor Tuning</span>
                </div>

                <div className="space-y-4 text-xs">
                  <div>
                    <div className="flex justify-between text-slate-300 mb-1">
                      <span>Backdrop Diffusion Blur</span>
                      <span className="font-mono tabular-nums text-slate-400">{settings.glassBlur}px</span>
                    </div>
                    <input
                      type="range"
                      min="12"
                      max="48"
                      value={settings.glassBlur}
                      onChange={(e) => onUpdateSettings({ glassBlur: Number(e.target.value) })}
                      className="w-full accent-sky-400 h-1.5 bg-white/20 rounded cursor-pointer"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between text-slate-300 mb-1">
                      <span>Glass Translucency Opacity</span>
                      <span className="font-mono tabular-nums text-slate-400">
                        {Math.round(settings.glassOpacity * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min="5"
                      max="35"
                      value={settings.glassOpacity * 100}
                      onChange={(e) => onUpdateSettings({ glassOpacity: Number(e.target.value) / 100 })}
                      className="w-full accent-sky-400 h-1.5 bg-white/20 rounded cursor-pointer"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between text-slate-300 mb-1">
                      <span>Specular Rim Reflection</span>
                      <span className="font-mono tabular-nums text-slate-400">
                        {Math.round(settings.specularSheen * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min="10"
                      max="60"
                      value={settings.specularSheen * 100}
                      onChange={(e) => onUpdateSettings({ specularSheen: Number(e.target.value) / 100 })}
                      className="w-full accent-sky-400 h-1.5 bg-white/20 rounded cursor-pointer"
                    />
                  </div>
                </div>
              </section>

              <section className="p-4 rounded-2xl bg-white/5 border border-white/10 space-y-3">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-200">
                  <AppWindow className="w-4 h-4 text-sky-400" />
                  <span>Window Corner Radius</span>
                </div>

                <div className="grid grid-cols-3 gap-2.5 text-xs">
                  {(
                    [
                      { id: 'compact', label: 'Sharp (10px)' },
                      { id: 'standard', label: 'Standard (16px)' },
                      { id: 'rounded', label: 'Soft (26px)' },
                    ] as { id: WindowCornerRadius; label: string }[]
                  ).map((opt) => {
                    const active = (settings.windowCornerRadius || 'standard') === opt.id;
                    return (
                      <button
                        key={opt.id}
                        onClick={() => {
                          sound.playClick();
                          onUpdateSettings({ windowCornerRadius: opt.id });
                        }}
                        className={`p-3 rounded-xl border font-medium transition-all cursor-pointer ${
                          active
                            ? 'bg-sky-500/20 border-sky-400/50 text-white'
                            : 'bg-white/[0.03] border-white/10 text-slate-300 hover:bg-white/[0.08]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </section>
            </>
          )}

          {/* 3. DOCK & DESKTOP */}
          {activeTab === 'dock' && (
            <>
              <div>
                <h2 className="text-lg font-bold text-white tracking-tight">Dock & Desktop</h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Configure Dock scaling, icon sizing, desktop item visibility, and pinned apps.
                </p>
              </div>

              <section className="p-4 rounded-2xl bg-white/5 border border-white/10 space-y-4 text-xs">
                <div>
                  <span className="block text-slate-300 font-semibold mb-2">Dock Icon Size</span>
                  <div className="grid grid-cols-3 gap-2.5">
                    {(
                      [
                        { id: 'compact', label: 'Compact (40px)' },
                        { id: 'medium', label: 'Medium (48px)' },
                        { id: 'large', label: 'Large (56px)' },
                      ] as { id: DockIconSize; label: string }[]
                    ).map((sz) => {
                      const active = (settings.dockIconSize || 'medium') === sz.id;
                      return (
                        <button
                          key={sz.id}
                          onClick={() => {
                            sound.playClick();
                            onUpdateSettings({ dockIconSize: sz.id });
                          }}
                          className={`p-2.5 rounded-xl border font-medium transition-all cursor-pointer ${
                            active
                              ? 'bg-sky-500/20 border-sky-400/50 text-white'
                              : 'bg-white/[0.03] border-white/10 text-slate-300 hover:bg-white/[0.08]'
                          }`}
                        >
                          {sz.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <label className="flex items-center justify-between text-slate-300 cursor-pointer pt-2 border-t border-white/10">
                  <div>
                    <span className="block font-medium text-slate-200">Dock Proximity Magnification</span>
                    <span className="text-[10px] text-slate-400">Smooth wave zoom when hovering Dock icons</span>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.dockMagnification}
                    onChange={(e) => onUpdateSettings({ dockMagnification: e.target.checked })}
                    className="accent-sky-400 w-4 h-4 rounded cursor-pointer"
                  />
                </label>

                <label className="flex items-center justify-between text-slate-300 cursor-pointer pt-2 border-t border-white/10">
                  <div className="flex items-center gap-2">
                    <Eye className="w-4 h-4 text-sky-400" />
                    <div>
                      <span className="block font-medium text-slate-200">Show Desktop Icons</span>
                      <span className="text-[10px] text-slate-400">Display folders, documents, and shortcuts on Desktop</span>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.showDesktopIcons !== false}
                    onChange={(e) => onUpdateSettings({ showDesktopIcons: e.target.checked })}
                    className="accent-sky-400 w-4 h-4 rounded cursor-pointer"
                  />
                </label>

                {onRestoreDefaultDock && (
                  <div className="pt-2 border-t border-white/10 flex items-center justify-between">
                    <div>
                      <span className="block font-medium text-slate-200">Pinned Dock Applications</span>
                      <span className="text-[10px] text-slate-400">Currently showing {pinnedDockCount} apps in Dock</span>
                    </div>
                    <button
                      onClick={() => {
                        sound.playClick();
                        onRestoreDefaultDock();
                      }}
                      className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-medium text-white cursor-pointer"
                    >
                      Restore Default Dock
                    </button>
                  </div>
                )}
              </section>
            </>
          )}

          {/* 4. TIME & TOP BAR */}
          {activeTab === 'time' && (
            <>
              <div>
                <h2 className="text-lg font-bold text-white tracking-tight">Time, Date & Top Bar</h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Customize the top status bar clock, seconds precision, and date display.
                </p>
              </div>

              <section className="p-4 rounded-2xl bg-white/5 border border-white/10 space-y-3 text-xs">
                <div className="p-3 rounded-xl bg-slate-900/80 border border-white/10 flex items-center justify-between">
                  <div>
                    <span className="text-[10px] uppercase tracking-wider text-slate-400">Detected Timezone</span>
                    <div className="text-sm font-bold text-white font-mono mt-0.5">{detectedTimezone}</div>
                  </div>
                  <Clock className="w-5 h-5 text-sky-400" />
                </div>

                <label className="flex items-center justify-between text-slate-300 cursor-pointer pt-1">
                  <span>24-Hour Clock Format</span>
                  <input
                    type="checkbox"
                    checked={settings.clockFormat24h}
                    onChange={(e) => onUpdateSettings({ clockFormat24h: e.target.checked })}
                    className="accent-sky-400 w-4 h-4 rounded cursor-pointer"
                  />
                </label>

                <label className="flex items-center justify-between text-slate-300 cursor-pointer pt-2 border-t border-white/10">
                  <span>Show Seconds in Top Bar Clock</span>
                  <input
                    type="checkbox"
                    checked={Boolean(settings.showClockSeconds)}
                    onChange={(e) => onUpdateSettings({ showClockSeconds: e.target.checked })}
                    className="accent-sky-400 w-4 h-4 rounded cursor-pointer"
                  />
                </label>

                <label className="flex items-center justify-between text-slate-300 cursor-pointer pt-2 border-t border-white/10">
                  <span>Show Date Next to Clock</span>
                  <input
                    type="checkbox"
                    checked={settings.showTopBarDate !== false}
                    onChange={(e) => onUpdateSettings({ showTopBarDate: e.target.checked })}
                    className="accent-sky-400 w-4 h-4 rounded cursor-pointer"
                  />
                </label>
              </section>
            </>
          )}

          {/* 5. SOUND & FOCUS */}
          {activeTab === 'sound' && (
            <>
              <div>
                <h2 className="text-lg font-bold text-white tracking-tight">Sound & Focus Mode</h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Control audio feedback, master synthesizer volume, and Do Not Disturb mode.
                </p>
              </div>

              <section className="p-4 rounded-2xl bg-white/5 border border-white/10 space-y-4 text-xs">
                <label className="flex items-center justify-between text-slate-300 cursor-pointer">
                  <span>Tactile UI Sound Effects</span>
                  <input
                    type="checkbox"
                    checked={settings.soundEnabled}
                    onChange={(e) => {
                      sound.setMuted(!e.target.checked);
                      onUpdateSettings({ soundEnabled: e.target.checked });
                    }}
                    className="accent-sky-400 w-4 h-4 rounded cursor-pointer"
                  />
                </label>

                <div className="pt-2 border-t border-white/10">
                  <div className="flex justify-between text-slate-300 mb-1">
                    <span>Master Volume</span>
                    <span className="font-mono tabular-nums text-slate-400">
                      {Math.round((settings.soundVolume ?? 0.55) * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={Math.round((settings.soundVolume ?? 0.55) * 100)}
                    onChange={(e) => {
                      const vol = Number(e.target.value) / 100;
                      sound.setVolume(vol);
                      onUpdateSettings({ soundVolume: vol });
                    }}
                    className="w-full accent-sky-400 h-1.5 bg-white/20 rounded cursor-pointer"
                  />
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <button
                    onClick={() => sound.playClick()}
                    className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-medium text-white cursor-pointer"
                  >
                    Test Click
                  </button>
                  <button
                    onClick={() => sound.playNotification()}
                    className="px-3 py-1.5 rounded-xl bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/30 text-xs font-medium text-sky-200 cursor-pointer"
                  >
                    Test Chime
                  </button>
                </div>

                <label className="flex items-center justify-between text-slate-300 cursor-pointer pt-3 border-t border-white/10">
                  <div className="flex items-center gap-2">
                    <BellOff className="w-4 h-4 text-indigo-400" />
                    <div>
                      <span className="block font-medium text-slate-200">Do Not Disturb</span>
                      <span className="text-[10px] text-slate-400">Silences chimes and displays quiet indicator in Top Bar</span>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={Boolean(settings.doNotDisturb)}
                    onChange={(e) => onUpdateSettings({ doNotDisturb: e.target.checked })}
                    className="accent-indigo-400 w-4 h-4 rounded cursor-pointer"
                  />
                </label>
              </section>
            </>
          )}

          {/* 6. STORAGE & SYSTEM */}
          {activeTab === 'system' && (
            <>
              <div>
                <h2 className="text-lg font-bold text-white tracking-tight">Storage, Shortcuts & System</h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Inspect local browser persistence, shortcuts, backups, and system specifications.
                </p>
              </div>

              <section className="p-4 rounded-2xl bg-white/5 border border-white/10 space-y-3 text-xs">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 font-semibold text-slate-200">
                    <HardDrive className="w-4 h-4 text-sky-400" />
                    <span>Workspace Local Storage</span>
                  </div>
                  <span className="font-mono text-slate-400">{storageStats.kb} KB / 5120 KB</span>
                </div>
                <div className="w-full h-2 rounded-full bg-white/10 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-sky-500 to-indigo-400 rounded-full"
                    style={{ width: `${storageStats.pct}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-[11px] text-slate-400">
                  <span>{totalFilesCount} Virtual File System items</span>
                  <span>{pinnedDockCount} Dock apps pinned</span>
                </div>
              </section>

              <section className="p-4 rounded-2xl bg-white/5 border border-white/10 space-y-2.5 text-xs">
                <div className="flex items-center gap-2 font-semibold text-slate-200 mb-1">
                  <Keyboard className="w-4 h-4 text-sky-400" />
                  <span>Keyboard Shortcuts</span>
                </div>
                {[
                  { keys: 'Alt + Space', desc: 'Open Spotlight Search' },
                  { keys: 'Del / Backspace', desc: 'Move selected desktop file to Trash' },
                  { keys: 'F2', desc: 'Rename selected desktop item' },
                  { keys: 'Esc', desc: 'Close overlays, Home Screen, or menus' },
                ].map((sc) => (
                  <div key={sc.keys} className="flex items-center justify-between py-1 border-b border-white/5 last:border-b-0">
                    <span className="text-slate-300">{sc.desc}</span>
                    <kbd className="px-2 py-0.5 rounded-md bg-white/10 border border-white/15 font-mono text-[10px] text-sky-300">
                      {sc.keys}
                    </kbd>
                  </div>
                ))}
              </section>

              <section className="p-4 rounded-2xl bg-white/5 border border-white/10 space-y-3 text-xs">
                <div className="flex items-center gap-2 font-semibold text-slate-200">
                  <Info className="w-4 h-4 text-sky-400" />
                  <span>System Information</span>
                </div>

                <div className="grid grid-cols-2 gap-3 text-slate-400">
                  <div className="p-3 rounded-xl bg-white/[0.03] border border-white/5">
                    <span className="block text-slate-300 font-medium mb-1">Architecture</span>
                    <span className="font-mono">Aetheris Vitreous 64-bit</span>
                  </div>
                  <div className="p-3 rounded-xl bg-white/[0.03] border border-white/5">
                    <span className="block text-slate-300 font-medium mb-1">Window Compositor</span>
                    <span className="font-mono">Liquid Refraction 60 FPS</span>
                  </div>
                  <div className="p-3 rounded-xl bg-white/[0.03] border border-white/5">
                    <span className="block text-slate-300 font-medium mb-1">Display Viewport</span>
                    <span className="font-mono">
                      {typeof window !== 'undefined' ? `${window.innerWidth}×${window.innerHeight}` : '1440×900'} ·{' '}
                      {typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1}x
                    </span>
                  </div>
                  <div className="p-3 rounded-xl bg-white/[0.03] border border-white/5">
                    <span className="block text-slate-300 font-medium mb-1">Calendar & Files Sync</span>
                    <span className="font-mono text-emerald-400">LocalStorage Active</span>
                  </div>
                </div>

                <div className="pt-2 border-t border-white/10 flex flex-wrap items-center justify-between gap-2">
                  <button
                    onClick={handleExportSettings}
                    className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-medium flex items-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5 text-sky-400" />
                    Export Settings JSON
                  </button>

                  {onRestartSystem && (
                    confirmFactoryReset ? (
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] text-rose-300">Reset all files & settings?</span>
                        <button
                          onClick={() => {
                            setConfirmFactoryReset(false);
                            onRestartSystem();
                          }}
                          className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-semibold cursor-pointer"
                        >
                          Confirm Reset
                        </button>
                        <button
                          onClick={() => setConfirmFactoryReset(false)}
                          className="px-2.5 py-1.5 rounded-xl bg-white/10 text-slate-300 cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => {
                          sound.playClick();
                          setConfirmFactoryReset(true);
                        }}
                        className="px-3 py-1.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/30 text-rose-200 font-medium flex items-center gap-1.5 cursor-pointer"
                      >
                        <Power className="w-3.5 h-3.5" />
                        Factory Reset OS
                      </button>
                    )
                  )}
                </div>
              </section>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
