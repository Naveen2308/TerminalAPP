const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const { spawn } = require('child_process');
const waitOn = require('wait-on');

let mainWindow;
let backendProcess;

function createMainWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    title: "Antigravity Terminal",
    backgroundColor: '#0d1117',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true
    },
    show: false // Show only when ready
  });

  // In production, load the built index.html
  // In development, you could load from vite dev server
  const indexPath = path.join(__dirname, '..', 'frontend', 'dist', 'index.html');
  mainWindow.loadFile(indexPath);

  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

function startBackend() {
  const isProd = app.isPackaged;
  let backendPath;
  let args = [];

  if (isProd) {
    // In production, backend is in the 'bin' folder within resources
    backendPath = path.join(process.resourcesPath, 'bin', 'backend');
  } else {
    // In development, use the python venv
    const isWindows = process.platform === 'win32';
    backendPath = isWindows 
      ? path.join(__dirname, '..', 'backend', 'venv', 'Scripts', 'python.exe')
      : path.join(__dirname, '..', 'backend', 'venv', 'bin', 'python3');
    args = [path.join(__dirname, '..', 'backend', 'main.py')];
  }

  console.log(`Starting backend: ${backendPath} ${args.join(' ')}`);
  
  backendProcess = spawn(backendPath, args, {
    cwd: isProd ? process.resourcesPath : path.join(__dirname, '..', 'backend')
  });

  backendProcess.stdout.on('data', (data) => console.log(`Backend: ${data}`));
  backendProcess.stderr.on('data', (data) => console.error(`Backend Error: ${data}`));
}

app.whenReady().then(() => {
  startBackend();
  createMainWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createMainWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('will-quit', () => {
  if (backendProcess) {
    console.log('Killing backend process...');
    backendProcess.kill();
  }
});

// IPC communication examples
ipcMain.handle('get-app-path', () => app.getAppPath());
ipcMain.handle('get-user-data-path', () => app.getPath('userData'));
