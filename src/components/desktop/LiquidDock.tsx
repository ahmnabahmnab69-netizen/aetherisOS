import React, { useState, useRef, useEffect } from 'react';
import { X, Trash2, RotateCcw, ExternalLink, XCircle } from 'lucide-react';
import { AppId, WindowInstance, DockIconSize } from '../../types/os';
import { sound } from '../../utils/sound';
import { AppGlassIcon, TrashGlassIcon } from './LiquidIcons';

export const DEFAULT_DOCK_APPS: AppId[] = [
  'matrix',
  'files',
  'word',
  'excel',
  'powerpoint',
  'notion',
  'studio',
  'notes',
  'calendar',
  'audio',
  'terminal',
  'calc',
  'gallery',
  'settings',
];

const DOCK_APP_NAMES: Record<AppId, string> = {
  matrix: 'Matrix AI Co-Pilot',
  files: 'Liquid Files',
  word: 'Liquid Docs (Word)',
  excel: 'Liquid Sheets (Excel)',
  powerpoint: 'Liquid Slides (PowerPoint)',
  notion: 'Liquid Workspace (Notion)',
  studio: 'Liquid Studio',
  notes: 'Liquid Notes',
  calendar: 'Liquid Calendar',
  audio: 'Ambient Sound',
  terminal: 'Liquid Shell',
  calc: 'Calculator',
  gallery: 'Visuals Gallery',
  settings: 'Preferences',
};

interface DockProps {
  dockAppIds?: AppId[];
  openWindows: WindowInstance[];
  activeWindowId: string | null;
  onLaunchApp: (appId: AppId) => void;
  onRestoreWindow: (windowId: string) => void;
  onRemoveFromDock?: (appId: AppId) => void;
  onRestoreDefaultDock?: () => void;
  onCloseAppWindows?: (appId: AppId) => void;
  dockMagnification?: boolean;
  dockIconSize?: DockIconSize;
  onDropToTrash?: (fileId: string) => void;
}

interface DockContextMenuState {
  appId: AppId | null;
  x: number;
  y: number;
}

export const LiquidDock: React.FC<DockProps> = ({
  dockAppIds = DEFAULT_DOCK_APPS,
  openWindows,
  activeWindowId,
  onLaunchApp,
  onRestoreWindow,
  onRemoveFromDock,
  onRestoreDefaultDock,
  onCloseAppWindows,
  dockMagnification = true,
  dockIconSize = 'medium',
  onDropToTrash,
}) => {
  const iconPx = dockIconSize === 'compact' ? 40 : dockIconSize === 'large' ? 56 : 48;
  const btnSizeClass =
    dockIconSize === 'compact' ? 'w-10 h-10' : dockIconSize === 'large' ? 'w-14 h-14' : 'w-12 h-12';
  const [mouseX, setMouseX] = useState<number | null>(null);
  const [isTrashHovered, setIsTrashHovered] = useState(false);
  const [draggingAppId, setDraggingAppId] = useState<AppId | null>(null);
  const [contextMenu, setContextMenu] = useState<DockContextMenuState | null>(null);
  const dockRef = useRef<HTMLDivElement | null>(null);

  const dockApps = dockAppIds.map((id) => ({
    id,
    name: DOCK_APP_NAMES[id] || id,
  }));

  const hasRemovedApps = dockAppIds.length < DEFAULT_DOCK_APPS.length;

  useEffect(() => {
    if (!contextMenu) return;
    const handleDismiss = () => setContextMenu(null);
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setContextMenu(null);
    };
    window.addEventListener('mousedown', handleDismiss);
    window.addEventListener('keydown', handleKey);
    return () => {
      window.removeEventListener('mousedown', handleDismiss);
      window.removeEventListener('keydown', handleKey);
    };
  }, [contextMenu]);

  const calculateScale = (itemIndex: number, totalItems: number) => {
    if (!dockMagnification || mouseX === null || !dockRef.current || contextMenu) return 1;
    const rect = dockRef.current.getBoundingClientRect();
    const itemWidth = rect.width / totalItems;
    const itemCenter = itemIndex * itemWidth + itemWidth / 2;
    const dist = Math.abs(mouseX - itemCenter);
    const maxDist = 110;
    if (dist < maxDist) {
      return 1 + (1 - dist / maxDist) * 0.35;
    }
    return 1;
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (dockRef.current) {
      const rect = dockRef.current.getBoundingClientRect();
      setMouseX(e.clientX - rect.left);
    }
  };

  const handleMouseLeave = () => {
    setMouseX(null);
  };

  const handleRemoveApp = (appId: AppId) => {
    sound.playWindowClose();
    onRemoveFromDock?.(appId);
    setContextMenu(null);
  };

  return (
    <>
      <div className="fixed bottom-3 left-1/2 -translate-x-1/2 z-50 select-none max-w-[95vw]">
        <div
          ref={dockRef}
          onMouseMove={handleMouseMove}
          onMouseLeave={handleMouseLeave}
          onContextMenu={(e) => {
            if (e.target === e.currentTarget && hasRemovedApps && onRestoreDefaultDock) {
              e.preventDefault();
              e.stopPropagation();
              sound.playClick();
              setContextMenu({ appId: null, x: e.clientX, y: e.clientY });
            }
          }}
          className="liquid-glass-dock px-3 py-1.5 rounded-2xl flex items-center gap-1.5 shadow-2xl relative overflow-x-auto sm:overflow-visible"
        >
          <div className="absolute inset-x-3 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-white/50 to-transparent pointer-events-none" />

          {dockApps.length === 0 && (
            <button
              onClick={() => {
                sound.playClick();
                onRestoreDefaultDock?.();
              }}
              className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-medium text-slate-200 flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
              title="Restore default Dock apps"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Restore Dock
            </button>
          )}

          {dockApps.map((item, idx) => {
            const isOpen = openWindows.some(w => w.appId === item.id);
            const isActive = openWindows.some(w => w.appId === item.id && w.id === activeWindowId);
            const scale = calculateScale(idx, dockApps.length + 1);

            return (
              <div
                key={item.id}
                draggable={Boolean(onRemoveFromDock)}
                onDragStart={(e) => {
                  e.dataTransfer.setData('application/x-dock-app', item.id);
                  e.dataTransfer.effectAllowed = 'move';
                  setDraggingAppId(item.id);
                  setContextMenu(null);
                }}
                onDragEnd={() => {
                  setDraggingAppId(null);
                  setIsTrashHovered(false);
                }}
                onContextMenu={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  sound.playClick();
                  setContextMenu({ appId: item.id, x: e.clientX, y: e.clientY });
                }}
                className={`relative group/dock flex flex-col items-center shrink-0 transition-opacity ${
                  draggingAppId === item.id ? 'opacity-45' : 'opacity-100'
                }`}
              >
                <div className="absolute -top-10 px-2.5 py-1 rounded-lg bg-slate-950/90 text-white text-[11px] font-medium border border-white/20 opacity-0 group-hover/dock:opacity-100 transition-opacity pointer-events-none whitespace-nowrap shadow-xl backdrop-blur-md z-50">
                  {item.name}
                </div>

                {/* Quick hover remove button */}
                {onRemoveFromDock && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleRemoveApp(item.id);
                    }}
                    onMouseDown={(e) => e.stopPropagation()}
                    className="absolute -top-1.5 -right-1.5 z-40 w-4 h-4 rounded-full bg-rose-600/95 hover:bg-rose-500 text-white flex items-center justify-center shadow-lg border border-white/40 opacity-0 scale-75 group-hover/dock:opacity-100 group-hover/dock:scale-100 transition-all cursor-pointer"
                    title={`Remove ${item.name} from Dock`}
                    aria-label={`Remove ${item.name} from Dock`}
                  >
                    <X className="w-2.5 h-2.5 stroke-[3]" />
                  </button>
                )}

                <button
                  onClick={() => {
                    sound.playClick();
                    const minWin = openWindows.find(w => w.appId === item.id && w.isMinimized);
                    if (minWin) {
                      onRestoreWindow(minWin.id);
                    } else {
                      onLaunchApp(item.id);
                    }
                  }}
                  style={{
                    transform: `scale(${scale})`,
                    transition: mouseX !== null ? 'transform 0.08s ease-out' : 'transform 0.25s cubic-bezier(0.16, 1, 0.3, 1)',
                  }}
                  className={`${btnSizeClass} flex items-center justify-center cursor-pointer active:scale-90 transition-all rounded-xl focus:outline-none`}
                >
                  <AppGlassIcon appId={item.id} size={iconPx} />
                </button>

                <div className="h-1 flex items-center justify-center mt-0.5">
                  {isOpen && (
                    <span
                      className={`w-1.5 h-1.5 rounded-full transition-all ${
                        isActive ? 'bg-sky-400 shadow-[0_0_8px_rgba(56,189,248,0.9)]' : 'bg-white/40'
                      }`}
                    />
                  )}
                </div>
              </div>
            );
          })}

          <div className="w-[1px] h-7 bg-white/15 mx-1 shrink-0" />

          <div 
            onDragOver={(e) => {
              e.preventDefault();
              e.dataTransfer.dropEffect = 'move';
              setIsTrashHovered(true);
            }}
            onDragLeave={() => setIsTrashHovered(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsTrashHovered(false);
              const dockAppId = e.dataTransfer.getData('application/x-dock-app') as AppId;
              if (dockAppId && onRemoveFromDock) {
                handleRemoveApp(dockAppId);
                setDraggingAppId(null);
                return;
              }
              const fileId = e.dataTransfer.getData('text/plain');
              if (fileId && onDropToTrash) {
                sound.playWindowClose();
                onDropToTrash(fileId);
              }
            }}
            onContextMenu={(e) => {
              if (hasRemovedApps && onRestoreDefaultDock) {
                e.preventDefault();
                e.stopPropagation();
                sound.playClick();
                setContextMenu({ appId: null, x: e.clientX, y: e.clientY });
              }
            }}
            className={`relative group/dock flex flex-col items-center shrink-0 rounded-2xl transition-all ${
              isTrashHovered ? 'scale-125 ring-2 ring-rose-400/80 bg-rose-500/25 shadow-[0_0_15px_rgba(244,63,94,0.6)]' : ''
            }`}
          >
            <div className="absolute -top-10 px-2.5 py-1 rounded-lg bg-slate-950/90 text-white text-[11px] font-medium border border-white/20 opacity-0 group-hover/dock:opacity-100 transition-opacity pointer-events-none whitespace-nowrap shadow-xl backdrop-blur-md">
              {isTrashHovered ? (draggingAppId ? 'Drop to Remove from Dock' : 'Drop to Delete') : 'Trash'}
            </div>
            <button
              onClick={() => {
                sound.playClick();
                onLaunchApp('files');
              }}
              className={`${btnSizeClass} flex items-center justify-center cursor-pointer active:scale-90 transition-all rounded-xl`}
              title="Trash (Drop files or Dock apps here to remove)"
            >
              <TrashGlassIcon size={iconPx} />
            </button>
            <div className="h-1 mt-0.5" />
          </div>
        </div>
      </div>

      {/* Dock Icon Context Menu */}
      {contextMenu && (
        <div
          onMouseDown={(e) => e.stopPropagation()}
          style={{
            left: Math.min(Math.max(12, contextMenu.x - 95), (typeof window !== 'undefined' ? window.innerWidth : 1200) - 210),
            bottom: 84,
          }}
          className="fixed z-[70] w-52 rounded-2xl bg-slate-950/90 backdrop-blur-2xl border border-white/20 shadow-2xl p-1.5 text-xs text-slate-100 select-none animate-in fade-in zoom-in-95 duration-150"
        >
          {contextMenu.appId ? (
            <>
              <div className="px-2.5 py-1.5 text-[11px] font-semibold text-slate-400 border-b border-white/10 mb-1 truncate">
                {DOCK_APP_NAMES[contextMenu.appId] || contextMenu.appId}
              </div>

              <button
                onClick={() => {
                  const id = contextMenu.appId!;
                  sound.playClick();
                  const minWin = openWindows.find(w => w.appId === id && w.isMinimized);
                  if (minWin) onRestoreWindow(minWin.id);
                  else onLaunchApp(id);
                  setContextMenu(null);
                }}
                className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl hover:bg-white/10 transition-colors cursor-pointer text-left"
              >
                <ExternalLink className="w-3.5 h-3.5 text-sky-400" />
                <span>Open App</span>
              </button>

              {openWindows.some(w => w.appId === contextMenu.appId) && onCloseAppWindows && (
                <button
                  onClick={() => {
                    sound.playWindowClose();
                    onCloseAppWindows(contextMenu.appId!);
                    setContextMenu(null);
                  }}
                  className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl hover:bg-white/10 transition-colors cursor-pointer text-left"
                >
                  <XCircle className="w-3.5 h-3.5 text-amber-400" />
                  <span>Close Window</span>
                </button>
              )}

              {onRemoveFromDock && (
                <button
                  onClick={() => handleRemoveApp(contextMenu.appId!)}
                  className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl hover:bg-rose-500/20 text-rose-300 hover:text-rose-200 transition-colors cursor-pointer text-left"
                >
                  <Trash2 className="w-3.5 h-3.5 text-rose-400" />
                  <span>Remove from Dock</span>
                </button>
              )}

              {hasRemovedApps && onRestoreDefaultDock && (
                <>
                  <div className="my-1 border-t border-white/10" />
                  <button
                    onClick={() => {
                      sound.playClick();
                      onRestoreDefaultDock();
                      setContextMenu(null);
                    }}
                    className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl hover:bg-white/10 text-slate-300 transition-colors cursor-pointer text-left"
                  >
                    <RotateCcw className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Restore Default Dock</span>
                  </button>
                </>
              )}
            </>
          ) : (
            onRestoreDefaultDock && (
              <button
                onClick={() => {
                  sound.playClick();
                  onRestoreDefaultDock();
                  setContextMenu(null);
                }}
                className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl hover:bg-white/10 text-slate-200 transition-colors cursor-pointer text-left"
              >
                <RotateCcw className="w-3.5 h-3.5 text-emerald-400" />
                <span>Restore Default Dock</span>
              </button>
            )
          )}
        </div>
      )}
    </>
  );
};
