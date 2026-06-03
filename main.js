// ============================================================
// main.js — Electron main process
// Hulk 3D Desktop Pet — frameless, transparent, always-on-top
// ============================================================

const { app, BrowserWindow, ipcMain, Menu, screen } = require('electron');
const path = require('path');

let win = null;

function createWindow() {
  const { width: screenWidth } = screen.getPrimaryDisplay().workAreaSize;

  win = new BrowserWindow({
    width: 420,
    height: 520,
    x: Math.floor((screenWidth - 420) / 2),
    y: 60,
    frame: false,
    transparent: true,
    alwaysOnTop: true,
    resizable: true,
    skipTaskbar: false,
    hasShadow: false,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      preload: path.join(__dirname, 'preload.js'),
      backgroundThrottling: false,
    },
  });

  win.loadFile('index.html');
  win.setIgnoreMouseEvents(false);
}

// IPC: Move window by delta
ipcMain.on('move-window', (_event, deltaX, deltaY) => {
  if (!win) return;
  const [x, y] = win.getPosition();
  win.setPosition(x + deltaX, y + deltaY);
});

// IPC: Show right-click context menu
ipcMain.on('show-context-menu', (event) => {
  const contextMenu = Menu.buildFromTemplate([
    {
      label: '退出 Hulk 桌宠',
      click: () => { app.quit(); },
    },
  ]);
  const senderWin = BrowserWindow.fromWebContents(event.sender);
  contextMenu.popup({ window: senderWin });
});

// IPC: Quit
ipcMain.on('window-close', () => { app.quit(); });

app.whenReady().then(createWindow);

app.on('window-all-closed', () => { app.quit(); });

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow();
});
