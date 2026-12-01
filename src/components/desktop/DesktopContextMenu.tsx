import React, { useState } from 'react';
import { 
  FolderPlus, 
  FileText, 
  FileSpreadsheet, 
  Presentation, 
  Terminal, 
  ImageIcon, 
  Info, 
  Sparkles,
  Trash2,
  Copy,
  Edit2,
  ExternalLink,
  Bot,
  Layers,
  ChevronRight,
  Share2
} from 'lucide-react';
import { sound } from '../../utils/sound';
import { VirtualFile, AppId } from '../../types/os';
import { AppGlassIcon } from './LiquidIcons';

interface DesktopContextMenuProps {
  x: number;
  y: number;
  targetFile?: VirtualFile | null;
  onClose: () => void;
  onOpenFile?: (file: VirtualFile) => void;
  onDeleteFile?: (fileId: string) => void;
  onRenameFile?: (file: VirtualFile) => void;
  onDuplicateFile?: (file: VirtualFile) => void;
  onCreateShortcutForFile?: (file: VirtualFile) => void;
  onCreateAppShortcut?: (appId: AppId, appName: string) => void;
  onCreateFolder: () => void;
  onCreateDoc: (type: 'docx' | 'xlsx' | 'pptx' | 'md') => void;
  onOpenTerminal: () => void;
  onOpenSettings: () => void;
  onChangeWallpaper: () => void;
  onOpenHomeScreen?: () => void;
}

export const DesktopContextMenu: React.FC<DesktopContextMenuProps> = ({
  x,
  y,
  targetFile,
  onClose,
  onOpenFile,
  onDeleteFile,
  onRenameFile,
  onDuplicateFile,
  onCreateShortcutForFile,
  onCreateAppShortcut,
  onCreateFolder,
  onCreateDoc,
  onOpenTerminal,
  onOpenSettings,
  onChangeWallpaper,
  onOpenHomeScreen,
}) => {
  const [showShortcutSubmenu, setShowShortcutSubmenu] = useState(false);

  // Constrain menu within screen viewport
  const clampedX = Math.min(x, window.innerWidth - 240);
  const clampedY = Math.min(y, window.innerHeight - 340);

  const availableApps: { id: AppId; name: string }[] = [
    { id: 'matrix', name: 'Matrix AI Co-Pilot' },
    { id: 'word', name: 'Liquid Word' },
    { id: 'excel', name: 'Liquid Excel' },
    { id: 'powerpoint', name: 'Liquid Slides' },
    { id: 'notion', name: 'Liquid Notion' },
    { id: 'studio', name: 'Liquid Studio' },
    { id: 'terminal', name: 'Liquid Shell' },
    { id: 'calc', name: 'Calculator' },
    { id: 'notes', name: 'Liquid Notes' },
    { id: 'calendar', name: 'Liquid Calendar' },
  ];

  return (
    <>
      <div 
        className="fixed inset-0 z-50 bg-transparent" 
        onClick={onClose} 
        onContextMenu={(e) => { e.preventDefault(); onClose(); }} 
      />

      <div
        style={{ left: `${clampedX}px`, top: `${clampedY}px` }}
        className="fixed z-50 w-56 rounded-2xl liquid-glass-panel py-1.5 text-xs text-slate-200 shadow-2xl border border-white/20 select-none animate-in fade-in zoom-in-95 duration-100 backdrop-blur-2xl bg-slate-900/90"
      >
        {targetFile ? (
          // ================= Context Menu For Specific Desktop Item =================
          <>
            <div className="px-3 py-1.5 text-[11px] font-semibold text-sky-300 border-b border-white/10 flex items-center justify-between">
              <span className="truncate max-w-[180px]">{targetFile.name}</span>
            </div>

            <button
              onClick={() => {
                sound.playClick();
                onOpenFile?.(targetFile);
                onClose();
              }}
              className="w-full text-left px-3.5 py-1.5 hover:bg-white/10 flex items-center gap-2.5 text-slate-200 hover:text-white transition-colors"
            >
              <ExternalLink className="w-4 h-4 text-sky-400" />
              <span>Open</span>
            </button>

            <button
              onClick={() => {
                sound.playClick();
                onCreateShortcutForFile?.(targetFile);
                onClose();
              }}
              className="w-full text-left px-3.5 py-1.5 hover:bg-white/10 flex items-center gap-2.5 text-slate-200 hover:text-white transition-colors"
            >
              <Share2 className="w-4 h-4 text-violet-400" />
              <span>Create Shortcut</span>
            </button>

            <button
              onClick={() => {
                sound.playClick();
                onDuplicateFile?.(targetFile);
                onClose();
              }}
              className="w-full text-left px-3.5 py-1.5 hover:bg-white/10 flex items-center gap-2.5 text-slate-200 hover:text-white transition-colors"
            >
              <Copy className="w-4 h-4 text-emerald-400" />
              <span>Duplicate</span>
            </button>

            <button
              onClick={() => {
                sound.playClick();
                onRenameFile?.(targetFile);
                onClose();
              }}
              className="w-full text-left px-3.5 py-1.5 hover:bg-white/10 flex items-center gap-2.5 text-slate-200 hover:text-white transition-colors"
            >
              <Edit2 className="w-4 h-4 text-amber-300" />
              <span>Rename...</span>
            </button>

            <div className="h-[1px] bg-white/10 my-1" />

            <button
              onClick={() => {
                sound.playClick();
                onDeleteFile?.(targetFile.id);
                onClose();
              }}
              className="w-full text-left px-3.5 py-1.5 hover:bg-rose-500/25 flex items-center gap-2.5 text-rose-300 hover:text-rose-100 transition-colors font-medium"
            >
              <Trash2 className="w-4 h-4 text-rose-400" />
              <span>Move to Trash (Delete)</span>
            </button>
          </>
        ) : (
          // ================= Context Menu For Empty Desktop =================
          <>
            <button
              onClick={() => { sound.playClick(); onCreateFolder(); onClose(); }}
              className="w-full text-left px-3.5 py-1.5 hover:bg-white/10 flex items-center gap-2.5 text-slate-200 hover:text-white transition-colors"
            >
              <FolderPlus className="w-4 h-4 text-sky-400" />
              <span>New Folder</span>
            </button>

            <button
              onClick={() => { sound.playClick(); onCreateDoc('docx'); onClose(); }}
              className="w-full text-left px-3.5 py-1.5 hover:bg-white/10 flex items-center gap-2.5 text-slate-200 hover:text-white transition-colors"
            >
              <FileText className="w-4 h-4 text-sky-400" />
              <span>New Word Document (.docx)</span>
            </button>

            <button
              onClick={() => { sound.playClick(); onCreateDoc('xlsx'); onClose(); }}
              className="w-full text-left px-3.5 py-1.5 hover:bg-white/10 flex items-center gap-2.5 text-slate-200 hover:text-white transition-colors"
            >
              <FileSpreadsheet className="w-4 h-4 text-emerald-400" />
              <span>New Spreadsheet (.xlsx)</span>
            </button>

            <button
              onClick={() => { sound.playClick(); onCreateDoc('pptx'); onClose(); }}
              className="w-full text-left px-3.5 py-1.5 hover:bg-white/10 flex items-center gap-2.5 text-slate-200 hover:text-white transition-colors"
            >
              <Presentation className="w-4 h-4 text-amber-400" />
              <span>New Slide Deck (.pptx)</span>
            </button>

            {/* Submenu for creating App Shortcuts on Desktop */}
            <div className="relative">
              <button
                onMouseEnter={() => setShowShortcutSubmenu(true)}
                onClick={() => setShowShortcutSubmenu(!showShortcutSubmenu)}
                className="w-full text-left px-3.5 py-1.5 hover:bg-white/10 flex items-center justify-between text-slate-200 hover:text-white transition-colors"
              >
                <div className="flex items-center gap-2.5">
                  <Share2 className="w-4 h-4 text-violet-400" />
                  <span>Create App Shortcut</span>
                </div>
                <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
              </button>

              {showShortcutSubmenu && (
                <div 
                  onMouseLeave={() => setShowShortcutSubmenu(false)}
                  className="absolute left-full top-0 ml-1 w-48 rounded-2xl liquid-glass-panel py-1 text-xs text-slate-200 shadow-2xl border border-white/20 bg-slate-900/95 backdrop-blur-2xl space-y-0.5"
                >
                  <div className="px-3 py-1 text-[10px] font-mono text-slate-400 border-b border-white/10 uppercase tracking-wider">
                    Add to Desktop
                  </div>
                  {availableApps.map((app) => (
                    <button
                      key={app.id}
                      onClick={() => {
                        sound.playClick();
                        onCreateAppShortcut?.(app.id, app.name);
                        onClose();
                      }}
                      className="w-full text-left px-3 py-1.5 hover:bg-white/10 flex items-center gap-2 text-slate-200 hover:text-white transition-colors"
                    >
                      <div className="w-4 h-4 shrink-0">
                        <AppGlassIcon appId={app.id} size={16} />
                      </div>
                      <span className="truncate">{app.name}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="h-[1px] bg-white/10 my-1" />

            {onOpenHomeScreen && (
              <button
                onClick={() => { sound.playClick(); onOpenHomeScreen(); onClose(); }}
                className="w-full text-left px-3.5 py-1.5 hover:bg-white/10 flex items-center gap-2.5 text-slate-200 hover:text-white transition-colors"
              >
                <Layers className="w-4 h-4 text-sky-400" />
                <span>Show Home Screen</span>
              </button>
            )}

            <button
              onClick={() => { sound.playClick(); onOpenTerminal(); onClose(); }}
              className="w-full text-left px-3.5 py-1.5 hover:bg-white/10 flex items-center gap-2.5 text-slate-200 hover:text-white transition-colors"
            >
              <Terminal className="w-4 h-4 text-emerald-400" />
              <span>Open Liquid Shell</span>
            </button>

            <button
              onClick={() => { sound.playClick(); onChangeWallpaper(); onClose(); }}
              className="w-full text-left px-3.5 py-1.5 hover:bg-white/10 flex items-center gap-2.5 text-slate-200 hover:text-white transition-colors"
            >
              <Sparkles className="w-4 h-4 text-violet-400" />
              <span>Cycle Fluid Wallpaper</span>
            </button>

            <button
              onClick={() => { sound.playClick(); onOpenSettings(); onClose(); }}
              className="w-full text-left px-3.5 py-1.5 hover:bg-white/10 flex items-center gap-2.5 text-slate-200 hover:text-white transition-colors"
            >
              <ImageIcon className="w-4 h-4 text-rose-400" />
              <span>System Preferences...</span>
            </button>
          </>
        )}
      </div>
    </>
  );
};
