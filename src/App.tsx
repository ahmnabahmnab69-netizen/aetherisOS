import React, { useState, useEffect, useCallback } from 'react';
import { 
  Folder, 
  FileText, 
  Image as ImageIcon, 
  Upload,
  Sparkles,
  LayoutGrid,
  Trash2,
  Share2,
  Edit2,
  Plus
} from 'lucide-react';

import { AppId, WindowInstance, VirtualFile, FileType, SystemSettings, WallpaperPreset } from './types/os';
import { INITIAL_FILES } from './utils/initialFiles';
import { sound } from './utils/sound';

import { FluidCanvas } from './components/desktop/FluidCanvas';
import { GnomeTopBar } from './components/desktop/GnomeTopBar';
import { ActivitiesOverview } from './components/desktop/ActivitiesOverview';
import { GnomeAppGrid } from './components/desktop/GnomeAppGrid';
import { LiquidDock, DEFAULT_DOCK_APPS } from './components/desktop/LiquidDock';
import { WindowFrame } from './components/desktop/WindowFrame';
import { ControlCenter } from './components/desktop/ControlCenter';
import { SpotlightSearch } from './components/desktop/SpotlightSearch';
import { DesktopContextMenu } from './components/desktop/DesktopContextMenu';
import { HomeScreen } from './components/desktop/HomeScreen';
import { BootScreen } from './components/desktop/BootScreen';
import { 
  AppGlassIcon, 
  FolderGlassIcon,
  DocumentGlassIcon, 
  GalleryGlassIcon,
  WordGlassIcon,
  ExcelGlassIcon,
  PowerPointGlassIcon,
  NotionGlassIcon
} from './components/desktop/LiquidIcons';

import { FilesApp } from './components/apps/FilesApp';
import { NotesApp } from './components/apps/NotesApp';
import { StudioApp } from './components/apps/StudioApp';
import { AudioApp } from './components/apps/AudioApp';
import { TerminalApp } from './components/apps/TerminalApp';
import { CalculatorApp } from './components/apps/CalculatorApp';
import { SettingsApp } from './components/apps/SettingsApp';
import { GalleryApp } from './components/apps/GalleryApp';
import { WordApp } from './components/apps/WordApp';
import { ExcelApp } from './components/apps/ExcelApp';
import { PowerPointApp } from './components/apps/PowerPointApp';
import { NotionApp } from './components/apps/NotionApp';
import { MatrixApp } from './components/apps/MatrixApp';
import { CalendarApp } from './components/apps/CalendarApp';

const STORAGE_KEY_FILES = 'aetheris_gnome_files_v1';
const STORAGE_KEY_SETTINGS = 'aetheris_gnome_settings_v1';
const STORAGE_KEY_DOCK_APPS = 'aetheris_gnome_dock_apps_v1';

export default function App() {
  // 0. OS Boot Screen state (runs on initial load and on system reboot)
  const [isBooting, setIsBooting] = useState<boolean>(true);

  // 1. Files state with LocalStorage persistence
  const [files, setFiles] = useState<VirtualFile[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_FILES);
      if (saved) return JSON.parse(saved);
    } catch {}
    return INITIAL_FILES;
  });

  const handleUpdateFiles = useCallback((newFiles: VirtualFile[]) => {
    setFiles(newFiles);
    try {
      localStorage.setItem(STORAGE_KEY_FILES, JSON.stringify(newFiles));
    } catch {}
  }, []);

const DEFAULT_SETTINGS: SystemSettings = {
  wallpaper: 'fluid-opaline',
  glassBlur: 28,
  glassOpacity: 0.16,
  specularSheen: 0.32,
  soundEnabled: true,
  dockMagnification: true,
  clockFormat24h: false,
  fluidInteractive: true,
  accentColor: 'sky',
  dockIconSize: 'medium',
  showDesktopIcons: true,
  showTopBarDate: true,
  showClockSeconds: false,
  windowCornerRadius: 'standard',
  reduceMotion: false,
  reduceTransparency: false,
  doNotDisturb: false,
  soundVolume: 0.55,
};

  // 2. Settings state
  const [settings, setSettings] = useState<SystemSettings>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_SETTINGS);
      if (saved) return { ...DEFAULT_SETTINGS, ...JSON.parse(saved) };
    } catch {}
    return DEFAULT_SETTINGS;
  });

  const handleUpdateSettings = useCallback((newSettings: Partial<SystemSettings>) => {
    setSettings((prev) => {
      const updated = { ...prev, ...newSettings };
      try {
        localStorage.setItem(STORAGE_KEY_SETTINGS, JSON.stringify(updated));
      } catch {}
      return updated;
    });
  }, []);

  // 2b. Pinned Dock Apps state with LocalStorage persistence
  const [dockAppIds, setDockAppIds] = useState<AppId[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_DOCK_APPS);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          const calMigrated = localStorage.getItem('aetheris_dock_cal_migrated_v1');
          if (!calMigrated) {
            localStorage.setItem('aetheris_dock_cal_migrated_v1', '1');
            if (!parsed.includes('calendar')) {
              const notesIdx = parsed.indexOf('notes');
              const updated = [...parsed];
              if (notesIdx >= 0) updated.splice(notesIdx + 1, 0, 'calendar');
              else updated.push('calendar');
              localStorage.setItem(STORAGE_KEY_DOCK_APPS, JSON.stringify(updated));
              return updated;
            }
          }
          return parsed;
        }
      }
    } catch {}
    return DEFAULT_DOCK_APPS;
  });

  const handleUpdateDockApps = useCallback((nextApps: AppId[]) => {
    setDockAppIds(nextApps);
    try {
      localStorage.setItem(STORAGE_KEY_DOCK_APPS, JSON.stringify(nextApps));
    } catch {}
  }, []);

  const handleRemoveFromDock = useCallback((appId: AppId) => {
    setDockAppIds((prev) => {
      const next = prev.filter((id) => id !== appId);
      try {
        localStorage.setItem(STORAGE_KEY_DOCK_APPS, JSON.stringify(next));
      } catch {}
      return next;
    });
  }, []);

  const handleTogglePinToDock = useCallback((appId: AppId) => {
    setDockAppIds((prev) => {
      const exists = prev.includes(appId);
      const next = exists ? prev.filter((id) => id !== appId) : [...prev, appId];
      try {
        localStorage.setItem(STORAGE_KEY_DOCK_APPS, JSON.stringify(next));
      } catch {}
      return next;
    });
  }, []);

  const handleRestoreDefaultDock = useCallback(() => {
    handleUpdateDockApps(DEFAULT_DOCK_APPS);
  }, [handleUpdateDockApps]);

  const handleCloseAppWindows = useCallback((appId: AppId) => {
    setWindows((prev) => prev.filter((w) => w.appId !== appId));
  }, []);

  useEffect(() => {
    const effectiveBlur = settings.reduceTransparency ? Math.max(8, Math.round(settings.glassBlur * 0.4)) : settings.glassBlur;
    const effectiveOpacity = settings.reduceTransparency ? Math.max(0.65, settings.glassOpacity + 0.45) : settings.glassOpacity;
    const radiusPx =
      settings.windowCornerRadius === 'compact' ? '10px' : settings.windowCornerRadius === 'rounded' ? '26px' : '16px';

    document.documentElement.style.setProperty('--glass-blur', `${effectiveBlur}px`);
    document.documentElement.style.setProperty('--glass-opacity', `${effectiveOpacity}`);
    document.documentElement.style.setProperty('--specular-opacity', `${settings.specularSheen}`);
    document.documentElement.style.setProperty('--window-radius', radiusPx);

    if (settings.reduceMotion) {
      document.documentElement.classList.add('reduce-motion');
    } else {
      document.documentElement.classList.remove('reduce-motion');
    }

    sound.setMuted(!settings.soundEnabled || Boolean(settings.doNotDisturb));
    if (typeof settings.soundVolume === 'number') {
      sound.setVolume(settings.soundVolume);
    }
  }, [
    settings.glassBlur,
    settings.glassOpacity,
    settings.specularSheen,
    settings.windowCornerRadius,
    settings.reduceMotion,
    settings.reduceTransparency,
    settings.soundEnabled,
    settings.doNotDisturb,
    settings.soundVolume,
  ]);

  // 3. GNOME Workspaces & Activities State
  const [workspaces, setWorkspaces] = useState<number[]>([0, 1]);
  const [currentWorkspace, setCurrentWorkspace] = useState<number>(0);
  const [activitiesOpen, setActivitiesOpen] = useState(false);
  const [appGridOpen, setAppGridOpen] = useState(false);
  const [homeScreenOpen, setHomeScreenOpen] = useState(false);
  const [activitiesSearch, setActivitiesSearch] = useState('');

  // 4. Window Manager State
  const [windows, setWindows] = useState<WindowInstance[]>(() => {
    const screenW = typeof window !== 'undefined' ? window.innerWidth : 1440;
    const screenH = typeof window !== 'undefined' ? window.innerHeight : 900;

    return [
      {
        id: 'win-notes-init',
        appId: 'notes',
        title: 'Welcome to Aetheris.md',
        x: Math.max(30, (screenW - 780) / 2 - 120),
        y: Math.max(50, (screenH - 520) / 2 - 40),
        width: 760,
        height: 520,
        minWidth: 460,
        minHeight: 340,
        isMinimized: false,
        isMaximized: false,
        zIndex: 10,
        glassOpacity: 0.18,
      },
      {
        id: 'win-files-init',
        appId: 'files',
        title: 'Liquid Files',
        x: Math.max(50, (screenW - 680) / 2 + 180),
        y: Math.max(70, (screenH - 460) / 2 + 30),
        width: 680,
        height: 480,
        minWidth: 460,
        minHeight: 340,
        isMinimized: false,
        isMaximized: false,
        zIndex: 11,
        glassOpacity: 0.20,
      }
    ];
  });

  const [activeWindowId, setActiveWindowId] = useState<string | null>('win-files-init');
  const [nextZ, setNextZ] = useState(12);

  // 5. Modals & Context Menus
  const [quickSettingsOpen, setQuickSettingsOpen] = useState(false);
  const [spotlightOpen, setSpotlightOpen] = useState(false);
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number; targetFile?: VirtualFile | null } | null>(null);

  // Desktop selection, renaming & drag-and-drop
  const [selectedDesktopFileId, setSelectedDesktopFileId] = useState<string | null>(null);
  const [renamingFileId, setRenamingFileId] = useState<string | null>(null);
  const [renameInputVal, setRenameInputVal] = useState<string>('');
  const [isDesktopDragOver, setIsDesktopDragOver] = useState(false);

  // Focus Window
  const focusWindow = useCallback((id: string) => {
    setActiveWindowId(id);
    setWindows((prev) =>
      prev.map((w) => (w.id === id ? { ...w, zIndex: nextZ } : w))
    );
    setNextZ((z) => z + 1);
  }, [nextZ]);

  // Launch App
  const launchApp = useCallback((appId: AppId, customData?: any) => {
    sound.playWindowOpen();
    setHomeScreenOpen(false);
    setActivitiesOpen(false);
    setAppGridOpen(false);

    const existing = windows.find((w) => w.appId === appId);
    if (existing) {
      setWindows((prev) =>
        prev.map((w) =>
          w.id === existing.id
            ? { ...w, isMinimized: false, zIndex: nextZ, customData: customData || w.customData }
            : w
        )
      );
      setActiveWindowId(existing.id);
      setNextZ((z) => z + 1);
      return;
    }

    const screenW = window.innerWidth;
    const screenH = window.innerHeight;

    let defW = 760;
    let defH = 500;
    let title = 'Application';

    switch (appId) {
      case 'matrix': defW = 760; defH = 620; title = 'Matrix AI — Cybernetic Co-Pilot'; break;
      case 'word': defW = 860; defH = 580; title = 'Liquid Word — Document Editor'; break;
      case 'excel': defW = 880; defH = 560; title = 'Liquid Excel — Spreadsheets & Formulas'; break;
      case 'powerpoint': defW = 900; defH = 580; title = 'Liquid PowerPoint — Slide Deck'; break;
      case 'notion': defW = 880; defH = 580; title = 'Liquid Workspace — Projects & Kanban'; break;
      case 'files': defW = 820; defH = 520; title = 'Liquid Files'; break;
      case 'notes': defW = 760; defH = 540; title = 'Liquid Notes'; break;
      case 'studio': defW = 920; defH = 600; title = 'Liquid Studio'; break;
      case 'audio': defW = 560; defH = 500; title = 'Ambient Flow'; break;
      case 'terminal': defW = 680; defH = 440; title = 'Liquid Shell'; break;
      case 'calc': defW = 380; defH = 520; title = 'Calculator & Converter'; break;
      case 'settings': defW = 700; defH = 540; title = 'System Preferences'; break;
      case 'gallery': defW = 860; defH = 560; title = 'Visuals Gallery'; break;
      case 'calendar': defW = 980; defH = 650; title = 'Liquid Calendar — Events & Schedule'; break;
    }

    const offset = (windows.length % 5) * 26;
    const x = Math.max(30, (screenW - defW) / 2 + offset);
    const y = Math.max(50, (screenH - defH) / 2 + offset);

    const newWin: WindowInstance = {
      id: `win-${appId}-${Date.now()}`,
      appId,
      title,
      x,
      y,
      width: defW,
      height: defH,
      minWidth: Math.min(360, defW),
      minHeight: Math.min(320, defH),
      isMinimized: false,
      isMaximized: false,
      zIndex: nextZ,
      glassOpacity: settings.glassOpacity,
      customData,
    };

    setWindows((prev) => [...prev, newWin]);
    setActiveWindowId(newWin.id);
    setNextZ((z) => z + 1);
  }, [windows, nextZ, settings.glassOpacity]);

  // Open file handler
  const openFile = useCallback((file: VirtualFile) => {
    if (file.targetAppId) {
      launchApp(file.targetAppId);
      return;
    }
    if (file.targetFileId) {
      const target = files.find(f => f.id === file.targetFileId);
      if (target) {
        openFile(target);
        return;
      }
    }
    const name = file.name.toLowerCase();
    if (file.type === 'sheet' || name.endsWith('.xlsx') || name.endsWith('.csv')) {
      launchApp('excel', { activeFile: file });
    } else if (file.type === 'presentation' || name.endsWith('.pptx') || name.endsWith('.ppt')) {
      launchApp('powerpoint', { activeFile: file });
    } else if (name.endsWith('.docx') || name.endsWith('.doc')) {
      launchApp('word', { activeFile: file });
    } else if (name.endsWith('.notion')) {
      launchApp('notion', { activeFile: file });
    } else if (file.type === 'document' || file.type === 'code') {
      launchApp('notes', { activeFile: file });
    } else if (file.type === 'image') {
      launchApp('gallery', { activeFile: file });
    } else if (file.type === 'folder') {
      launchApp('files', { folderId: file.id });
    }
  }, [launchApp, files]);

  // Window controls
  const closeWindow = useCallback((id: string) => {
    sound.playWindowClose();
    setWindows((prev) => prev.filter((w) => w.id !== id));
    if (activeWindowId === id) {
      const remaining = windows.filter((w) => w.id !== id);
      if (remaining.length > 0) {
        setActiveWindowId(remaining[remaining.length - 1].id);
      } else {
        setActiveWindowId(null);
      }
    }
  }, [activeWindowId, windows]);

  const minimizeWindow = useCallback((id: string) => {
    sound.playWindowClose();
    setWindows((prev) =>
      prev.map((w) => (w.id === id ? { ...w, isMinimized: true } : w))
    );
    if (activeWindowId === id) {
      const remaining = windows.filter((w) => w.id !== id && !w.isMinimized);
      if (remaining.length > 0) {
        setActiveWindowId(remaining[remaining.length - 1].id);
      } else {
        setActiveWindowId(null);
      }
    }
  }, [activeWindowId, windows]);

  const maximizeWindow = useCallback((id: string) => {
    sound.playClick();
    setWindows((prev) =>
      prev.map((w) => {
        if (w.id !== id) return w;
        if (w.isMaximized) {
          const prevB = w.preMaximizeBounds || { x: 100, y: 100, width: 720, height: 480 };
          return {
            ...w,
            isMaximized: false,
            x: prevB.x,
            y: prevB.y,
            width: prevB.width,
            height: prevB.height,
          };
        } else {
          return {
            ...w,
            isMaximized: true,
            preMaximizeBounds: { x: w.x, y: w.y, width: w.width, height: w.height },
            x: 8,
            y: 36,
            width: window.innerWidth - 16,
            height: window.innerHeight - 95,
          };
        }
      })
    );
  }, []);

  const updateWindowBounds = useCallback((id: string, bounds: { x: number; y: number; width: number; height: number }) => {
    setWindows((prev) =>
      prev.map((w) => (w.id === id ? { ...w, ...bounds, isMaximized: false } : w))
    );
  }, []);

  const updateWindowOpacity = useCallback((id: string, opacity: number) => {
    setWindows((prev) =>
      prev.map((w) => (w.id === id ? { ...w, glassOpacity: opacity } : w))
    );
  }, []);

  // Desktop Drag & Drop (External files from user PC)
  const handleDesktopDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDesktopDragOver(true);
  };

  const handleDesktopDragLeave = (e: React.DragEvent) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node)) {
      setIsDesktopDragOver(false);
    }
  };

  const handleDesktopDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDesktopDragOver(false);

    const internalFileId = e.dataTransfer.getData('text/plain');
    if (internalFileId) {
      sound.playClick();
      handleUpdateFiles(
        files.map(f => (f.id === internalFileId ? { ...f, parentId: null } : f))
      );
      return;
    }

    const droppedFiles = e.dataTransfer.files;
    if (!droppedFiles || droppedFiles.length === 0) return;

    sound.playNotification();
    Array.from(droppedFiles).forEach(file => {
      const reader = new FileReader();
      const isImg = file.type.startsWith('image/');
      reader.onload = () => {
        const result = reader.result as string;
        const newFile: VirtualFile = {
          id: `file-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
          name: file.name,
          type: isImg ? 'image' : file.name.endsWith('.ts') || file.name.endsWith('.js') ? 'code' : 'document',
          parentId: null,
          size: `${(file.size / 1024).toFixed(1)} KB`,
          updatedAt: 'Just now',
          content: !isImg ? result : undefined,
          previewUrl: isImg ? result : undefined,
        };
        handleUpdateFiles([...files, newFile]);
      };

      if (isImg) {
        reader.readAsDataURL(file);
      } else {
        reader.readAsText(file);
      }
    });
  };

  // File Deletion & Shortcuts Management
  const handleDeleteFile = useCallback((fileId: string) => {
    sound.playWindowClose();
    setFiles(prev => {
      const next = prev.filter(f => f.id !== fileId);
      try {
        localStorage.setItem(STORAGE_KEY_FILES, JSON.stringify(next));
      } catch {}
      return next;
    });
    setSelectedDesktopFileId(curr => (curr === fileId ? null : curr));
    setRenamingFileId(curr => (curr === fileId ? null : curr));
  }, []);

  const handleCreateShortcutForFile = useCallback((file: VirtualFile) => {
    sound.playNotification();
    const shortcutFile: VirtualFile = {
      id: `shortcut-${Date.now()}`,
      name: `${file.name} - Shortcut`,
      type: file.type,
      parentId: null,
      size: '0.1 KB',
      updatedAt: 'Just now',
      isShortcut: true,
      targetFileId: file.id,
      content: file.content,
      previewUrl: file.previewUrl,
    };
    handleUpdateFiles([...files, shortcutFile]);
  }, [files, handleUpdateFiles]);

  const handleCreateAppShortcut = useCallback((appId: AppId, appName: string) => {
    sound.playNotification();
    const shortcutFile: VirtualFile = {
      id: `app-shortcut-${appId}-${Date.now()}`,
      name: `${appName}`,
      type: 'document',
      parentId: null,
      size: '0.1 KB',
      updatedAt: 'Just now',
      isShortcut: true,
      targetAppId: appId,
    };
    handleUpdateFiles([...files, shortcutFile]);
  }, [files, handleUpdateFiles]);

  const handleDuplicateFile = useCallback((file: VirtualFile) => {
    sound.playClick();
    const dotIdx = file.name.lastIndexOf('.');
    const baseName = dotIdx !== -1 ? file.name.substring(0, dotIdx) : file.name;
    const ext = dotIdx !== -1 ? file.name.substring(dotIdx) : '';
    const dup: VirtualFile = {
      ...file,
      id: `file-copy-${Date.now()}`,
      name: `${baseName} (Copy)${ext}`,
      updatedAt: 'Just now',
    };
    handleUpdateFiles([...files, dup]);
  }, [files, handleUpdateFiles]);

  const handleCreateDoc = useCallback((docType: 'docx' | 'xlsx' | 'pptx' | 'md') => {
    sound.playClick();
    let name = 'Document.docx';
    let type: FileType = 'document';
    let tags = ['office', 'word'];

    if (docType === 'xlsx') {
      const count = files.filter(f => f.name.endsWith('.xlsx')).length;
      name = `Financial Sheet ${count + 1}.xlsx`;
      type = 'sheet';
      tags = ['office', 'excel'];
    } else if (docType === 'pptx') {
      const count = files.filter(f => f.name.endsWith('.pptx')).length;
      name = `Slide Deck ${count + 1}.pptx`;
      type = 'presentation';
      tags = ['office', 'powerpoint'];
    } else if (docType === 'docx') {
      const count = files.filter(f => f.name.endsWith('.docx')).length;
      name = `Strategy Document ${count + 1}.docx`;
      type = 'document';
      tags = ['office', 'word'];
    } else {
      const count = files.filter(f => f.name.endsWith('.md')).length;
      name = `Document ${count + 1}.md`;
      type = 'document';
      tags = ['notes'];
    }

    const newDoc: VirtualFile = {
      id: `doc-${Date.now()}`,
      name,
      type,
      parentId: null,
      size: '1.4 KB',
      updatedAt: 'Just now',
      tags,
    };
    handleUpdateFiles([...files, newDoc]);
    openFile(newDoc);
  }, [files, handleUpdateFiles, openFile]);

  const handleStartRename = useCallback((file: VirtualFile) => {
    setRenamingFileId(file.id);
    setRenameInputVal(file.name);
  }, []);

  const handleSaveRename = useCallback((fileId: string) => {
    if (renameInputVal.trim()) {
      sound.playClick();
      handleUpdateFiles(files.map(f => f.id === fileId ? { ...f, name: renameInputVal.trim() } : f));
    }
    setRenamingFileId(null);
  }, [files, handleUpdateFiles, renameInputVal]);

  // GNOME Super key / Meta key / Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Delete or Backspace key removes selected desktop document
      if ((e.key === 'Delete' || e.key === 'Backspace') && selectedDesktopFileId) {
        const activeEl = document.activeElement;
        const isInput = activeEl?.tagName === 'INPUT' || activeEl?.tagName === 'TEXTAREA' || (activeEl as HTMLElement)?.isContentEditable;
        if (!isInput) {
          e.preventDefault();
          handleDeleteFile(selectedDesktopFileId);
          return;
        }
      }

      // Home key or Ctrl+H toggles Home Screen
      if (e.key === 'Home' || ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'h')) {
        e.preventDefault();
        sound.playClick();
        setHomeScreenOpen(open => !open);
        setActivitiesOpen(false);
        setAppGridOpen(false);
      } else if (e.key === 'Meta' || e.key === 'OS' || (e.altKey && e.key === 'F1')) {
        e.preventDefault();
        sound.playClick();
        setActivitiesOpen(prev => !prev);
        setAppGridOpen(false);
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        sound.playClick();
        setSpotlightOpen(open => !open);
      } else if (e.key === 'Escape') {
        if (renamingFileId) {
          setRenamingFileId(null);
        } else if (homeScreenOpen) {
          setHomeScreenOpen(false);
        } else if (appGridOpen) {
          setAppGridOpen(false);
        } else if (activitiesOpen) {
          setActivitiesOpen(false);
        } else {
          setSpotlightOpen(false);
          setQuickSettingsOpen(false);
          setContextMenu(null);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activitiesOpen, appGridOpen, homeScreenOpen, selectedDesktopFileId, renamingFileId, handleDeleteFile]);

  const handleRebootSystem = useCallback(() => {
    setQuickSettingsOpen(false);
    setActivitiesOpen(false);
    setAppGridOpen(false);
    setHomeScreenOpen(false);
    setSpotlightOpen(false);
    setContextMenu(null);
    setIsBooting(true);
  }, []);

  const handleRestartSystem = useCallback(() => {
    sound.playNotification();
    localStorage.removeItem(STORAGE_KEY_FILES);
    localStorage.removeItem(STORAGE_KEY_SETTINGS);
    localStorage.removeItem(STORAGE_KEY_DOCK_APPS);
    setFiles(INITIAL_FILES);
    setDockAppIds(DEFAULT_DOCK_APPS);
    setSettings(DEFAULT_SETTINGS);
    setWindows([]);
    setIsBooting(true);
  }, []);

  const handleDesktopContextMenu = (e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest('.absolute.top-0.left-0')) return;
    e.preventDefault();
    sound.playClick();
    setContextMenu({ x: e.clientX, y: e.clientY });
  };

  const handleDesktopMouseDown = (e: React.MouseEvent) => {
    if (e.button !== 0) return;
    if ((e.target as HTMLElement).closest('button, header, input, .liquid-glass-dock')) return;
    setSelectedDesktopFileId(null);
    setContextMenu(null);
    setQuickSettingsOpen(false);
  };

  const renderAppContent = (win: WindowInstance) => {
    switch (win.appId) {
      case 'matrix':
        return <MatrixApp onLaunchApp={launchApp} />;
      case 'word':
        return <WordApp />;
      case 'excel':
        return <ExcelApp />;
      case 'powerpoint':
        return <PowerPointApp />;
      case 'notion':
        return <NotionApp />;
      case 'files':
        return (
          <FilesApp
            files={files}
            onUpdateFiles={handleUpdateFiles}
            onOpenFile={openFile}
          />
        );
      case 'notes':
        return (
          <NotesApp
            initialFile={win.customData?.activeFile}
            files={files}
            onUpdateFiles={handleUpdateFiles}
          />
        );
      case 'studio':
        return <StudioApp />;
      case 'audio':
        return <AudioApp />;
      case 'terminal':
        return (
          <TerminalApp
            files={files}
            onUpdateFiles={handleUpdateFiles}
            onSetWallpaper={(theme) => handleUpdateSettings({ wallpaper: theme })}
            onToggleSound={(enabled) => handleUpdateSettings({ soundEnabled: enabled })}
          />
        );
      case 'calc':
        return <CalculatorApp />;
      case 'settings':
        return (
          <SettingsApp
            settings={settings}
            onUpdateSettings={handleUpdateSettings}
            onResetSettings={() => {
              sound.playClick();
              setSettings(DEFAULT_SETTINGS);
              try {
                localStorage.setItem(STORAGE_KEY_SETTINGS, JSON.stringify(DEFAULT_SETTINGS));
              } catch {}
            }}
            onRestoreDefaultDock={handleRestoreDefaultDock}
            onRestartSystem={handleRestartSystem}
            pinnedDockCount={dockAppIds.length}
            totalFilesCount={files.length}
          />
        );
      case 'gallery':
        return <GalleryApp />;
      case 'calendar':
        return <CalendarApp />;
      default:
        return null;
    }
  };

  const getDesktopIcon = (item: VirtualFile) => {
    if (item.targetAppId) {
      return <AppGlassIcon appId={item.targetAppId} size={54} />;
    }
    const name = item.name.toLowerCase();
    if (item.type === 'folder') return <FolderGlassIcon size={54} />;
    if (item.type === 'sheet' || name.endsWith('.xlsx') || name.endsWith('.csv')) {
      return <ExcelGlassIcon size={54} />;
    }
    if (item.type === 'presentation' || name.endsWith('.pptx') || name.endsWith('.ppt')) {
      return <PowerPointGlassIcon size={54} />;
    }
    if (name.endsWith('.docx') || name.endsWith('.doc')) {
      return <WordGlassIcon size={54} />;
    }
    if (name.endsWith('.notion')) {
      return <NotionGlassIcon size={54} />;
    }
    if (item.type === 'image') return <GalleryGlassIcon size={54} />;
    return <DocumentGlassIcon size={54} />;
  };

  const activeWindow = windows.find((w) => w.id === activeWindowId) || null;
  const desktopItems = files.filter((f) => f.parentId === null);

  return (
    <div
      onContextMenu={handleDesktopContextMenu}
      onMouseDown={handleDesktopMouseDown}
      onDragOver={handleDesktopDragOver}
      onDragLeave={handleDesktopDragLeave}
      onDrop={handleDesktopDrop}
      className="relative w-screen h-screen overflow-hidden select-none bg-slate-950 font-sans"
    >
      {/* 1. Dynamic 60fps Liquid Fluid Canvas Background */}
      <FluidCanvas
        preset={settings.wallpaper}
        interactive={settings.fluidInteractive}
      />

      {/* Desktop External Drag-and-drop indicator */}
      {isDesktopDragOver && (
        <div className="absolute inset-0 z-30 bg-sky-500/15 backdrop-blur-xs border-4 border-dashed border-sky-400/60 flex flex-col items-center justify-center pointer-events-none">
          <Upload className="w-16 h-16 text-sky-300 animate-bounce mb-3" />
          <h3 className="text-xl font-bold text-white tracking-tight">Drop files onto Aetheris Desktop</h3>
          <p className="text-sm text-sky-200 mt-1">Files will be added directly into your workspace</p>
        </div>
      )}

      {/* 2. Desktop Items Grid (with deletion, shortcut badge, inline rename, and context menus) */}
      {settings.showDesktopIcons !== false && (
      <div className="absolute top-12 right-6 z-10 flex flex-col gap-3 items-end pointer-events-auto">
        {desktopItems.map((item) => {
          const isSelected = selectedDesktopFileId === item.id;
          const isRenaming = renamingFileId === item.id;

          return (
            <div
              key={item.id}
              draggable={!isRenaming}
              onDragStart={(e) => {
                e.dataTransfer.setData('text/plain', item.id);
                e.dataTransfer.effectAllowed = 'move';
              }}
              onClick={(e) => {
                e.stopPropagation();
                sound.playClick();
                setSelectedDesktopFileId(item.id);
                setContextMenu(null);
              }}
              onDoubleClick={(e) => {
                e.stopPropagation();
                openFile(item);
              }}
              onContextMenu={(e) => {
                e.preventDefault();
                e.stopPropagation();
                sound.playClick();
                setSelectedDesktopFileId(item.id);
                setContextMenu({ x: e.clientX, y: e.clientY, targetFile: item });
              }}
              className={`group relative flex flex-col items-center justify-center w-24 p-2 rounded-2xl transition-all cursor-pointer ${
                isSelected
                  ? 'bg-white/20 border border-white/30 backdrop-blur-md shadow-lg ring-1 ring-white/20'
                  : 'hover:bg-white/10 hover:border hover:border-white/15'
              }`}
            >
              {/* Quick direct Delete icon button on desktop item hover / selection */}
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handleDeleteFile(item.id);
                }}
                className={`absolute -top-1.5 -right-1.5 z-30 p-1 rounded-full bg-rose-600/95 hover:bg-rose-500 text-white shadow-xl transition-all border border-white/40 cursor-pointer ${
                  isSelected ? 'opacity-100 scale-100' : 'opacity-0 group-hover:opacity-100 group-hover:scale-100'
                }`}
                title="Delete this document (Del / Backspace)"
              >
                <Trash2 className="w-3 h-3 stroke-[2.5]" />
              </button>

              {/* Icon Container with optional shortcut arrow indicator */}
              <div className="relative w-14 h-14 flex items-center justify-center mb-1.5 drop-shadow-md">
                {getDesktopIcon(item)}

                {item.isShortcut && (
                  <div 
                    className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full bg-slate-950/95 border border-sky-400/80 flex items-center justify-center text-white shadow-md ring-1 ring-black/50"
                    title="Desktop Shortcut"
                  >
                    <Share2 className="w-2.5 h-2.5 text-sky-300" />
                  </div>
                )}
              </div>

              {/* Document title or inline rename input */}
              {isRenaming ? (
                <input
                  type="text"
                  autoFocus
                  value={renameInputVal}
                  onChange={(e) => setRenameInputVal(e.target.value)}
                  onBlur={() => handleSaveRename(item.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleSaveRename(item.id);
                    if (e.key === 'Escape') setRenamingFileId(null);
                  }}
                  onClick={(e) => e.stopPropagation()}
                  className="w-full text-xs font-medium text-white text-center bg-black/80 border border-sky-400 rounded px-1 py-0.5 focus:outline-none"
                />
              ) : (
                <span className="text-xs font-medium text-slate-100 text-center truncate max-w-full drop-shadow-md group-hover:text-white px-1">
                  {item.name}
                </span>
              )}
            </div>
          );
        })}
      </div>
      )}

      {/* 3. Windows Layer */}
      <div className={`absolute inset-0 pointer-events-none z-20 transition-all duration-200 ${activitiesOpen ? 'scale-90 opacity-0 pointer-events-none' : 'scale-100 opacity-100'}`}>
        {windows.map((win) => (
          <WindowFrame
            key={win.id}
            window={win}
            isActive={win.id === activeWindowId}
            onFocus={() => focusWindow(win.id)}
            onClose={() => closeWindow(win.id)}
            onMinimize={() => minimizeWindow(win.id)}
            onMaximize={() => maximizeWindow(win.id)}
            onUpdateBounds={(b) => updateWindowBounds(win.id, b)}
            onUpdateOpacity={(o) => updateWindowOpacity(win.id, o)}
          >
            {renderAppContent(win)}
          </WindowFrame>
        ))}
      </div>

      {/* 4. GNOME Top Bar */}
      <GnomeTopBar
        activeWindow={activeWindow}
        activitiesOpen={activitiesOpen}
        onToggleActivities={() => {
          setActivitiesOpen(open => !open);
          setHomeScreenOpen(false);
        }}
        homeScreenOpen={homeScreenOpen}
        onToggleHomeScreen={() => {
          sound.playClick();
          setHomeScreenOpen(open => !open);
          setActivitiesOpen(false);
          setAppGridOpen(false);
        }}
        onOpenApp={launchApp}
        onToggleQuickSettings={() => setQuickSettingsOpen(open => !open)}
        quickSettingsOpen={quickSettingsOpen}
        clock24h={settings.clockFormat24h}
        showDate={settings.showTopBarDate !== false}
        showSeconds={Boolean(settings.showClockSeconds)}
        doNotDisturb={Boolean(settings.doNotDisturb)}
      />

      {/* 5. GNOME Dash / Suspended Liquid Dock */}
      {!activitiesOpen && (
        <LiquidDock
          dockAppIds={dockAppIds}
          openWindows={windows}
          activeWindowId={activeWindowId}
          onLaunchApp={launchApp}
          onRestoreWindow={(winId) => {
            setWindows((prev) =>
              prev.map((w) => (w.id === winId ? { ...w, isMinimized: false } : w))
            );
            focusWindow(winId);
          }}
          onRemoveFromDock={handleRemoveFromDock}
          onRestoreDefaultDock={handleRestoreDefaultDock}
          onCloseAppWindows={handleCloseAppWindows}
          dockMagnification={settings.dockMagnification}
          dockIconSize={settings.dockIconSize || 'medium'}
          onDropToTrash={handleDeleteFile}
        />
      )}

      {/* 6. GNOME Activities Overview Overlay */}
      <ActivitiesOverview
        isOpen={activitiesOpen && !appGridOpen}
        onClose={() => setActivitiesOpen(false)}
        windows={windows}
        activeWindowId={activeWindowId}
        onSelectWindow={focusWindow}
        onCloseWindow={closeWindow}
        workspaces={workspaces}
        currentWorkspace={currentWorkspace}
        onSelectWorkspace={setCurrentWorkspace}
        onOpenAppGrid={() => setAppGridOpen(true)}
        onLaunchApp={launchApp}
        searchQuery={activitiesSearch}
        onSearchChange={setActivitiesSearch}
      />

      {/* 7. GNOME Show Applications 9-Dots Grid */}
      <GnomeAppGrid
        isOpen={appGridOpen}
        onClose={() => {
          setAppGridOpen(false);
          setActivitiesOpen(false);
        }}
        onLaunchApp={launchApp}
        dockAppIds={dockAppIds}
        onTogglePinToDock={handleTogglePinToDock}
      />

      {/* 8. GNOME Quick Settings Panel */}
      <ControlCenter
        isOpen={quickSettingsOpen}
        onClose={() => setQuickSettingsOpen(false)}
        settings={settings}
        onUpdateSettings={handleUpdateSettings}
        onOpenApp={launchApp}
        onRestartSystem={handleRestartSystem}
        onRebootSystem={handleRebootSystem}
      />

      {/* 9. Spotlight Search */}
      <SpotlightSearch
        isOpen={spotlightOpen}
        onClose={() => setSpotlightOpen(false)}
        files={files}
        onOpenApp={launchApp}
        onOpenFile={openFile}
      />

      {/* 10. Desktop Context Menu */}
      {contextMenu && (
        <DesktopContextMenu
          x={contextMenu.x}
          y={contextMenu.y}
          targetFile={contextMenu.targetFile}
          onClose={() => setContextMenu(null)}
          onOpenFile={openFile}
          onDeleteFile={handleDeleteFile}
          onRenameFile={handleStartRename}
          onDuplicateFile={handleDuplicateFile}
          onCreateShortcutForFile={handleCreateShortcutForFile}
          onCreateAppShortcut={handleCreateAppShortcut}
          onCreateFolder={() => {
            const count = files.filter((f) => f.parentId === null && f.type === 'folder').length;
            const newFolder: VirtualFile = {
              id: `folder-${Date.now()}`,
              name: `Folder ${count > 0 ? count + 1 : ''}`.trim(),
              type: 'folder',
              parentId: null,
              size: '0 items',
              updatedAt: 'Just now',
            };
            handleUpdateFiles([...files, newFolder]);
          }}
          onCreateDoc={handleCreateDoc}
          onOpenTerminal={() => launchApp('terminal')}
          onOpenSettings={() => launchApp('settings')}
          onOpenHomeScreen={() => setHomeScreenOpen(true)}
          onChangeWallpaper={() => {
            const presets: WallpaperPreset[] = [
              'fluid-opaline',
              'deep-obsidian',
              'solstice-amber',
              'boreal-emerald',
              'crystal-pearl',
            ];
            const currIdx = presets.indexOf(settings.wallpaper);
            const nextPreset = presets[(currIdx + 1) % presets.length];
            handleUpdateSettings({ wallpaper: nextPreset });
          }}
        />
      )}

      {/* 11. Liquid Home Screen Dashboard */}
      <HomeScreen
        isOpen={homeScreenOpen}
        onClose={() => setHomeScreenOpen(false)}
        onLaunchApp={launchApp}
        onOpenFile={openFile}
        files={files}
        dockAppIds={dockAppIds}
        onTogglePinToDock={handleTogglePinToDock}
        onCreateDoc={(type) => {
          if (type === 'word') handleCreateDoc('docx');
          else if (type === 'excel') handleCreateDoc('xlsx');
          else if (type === 'powerpoint') handleCreateDoc('pptx');
          else handleCreateDoc('md');
        }}
      />

      {/* 12. OS Boot Screen */}
      <BootScreen
        isVisible={isBooting}
        onBootComplete={() => setIsBooting(false)}
      />
    </div>
  );
}
