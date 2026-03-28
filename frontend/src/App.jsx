import React, { useState, useCallback, useEffect } from 'react'
import Terminal from './Terminal'
import ChatPanel from './ChatPanel'
import SettingsModal from './SettingsModal'
import './index.css'

// SVGs for Icons
const TerminalIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="4 17 10 11 4 5"></polyline>
    <line x1="12" y1="19" x2="20" y2="19"></line>
  </svg>
);

const ChatIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
  </svg>
);

const SettingsIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="3"></circle>
    <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path>
  </svg>
);

function App() {
  const [isChatVisible, setIsChatVisible] = useState(true);
  const [chatWidth, setChatWidth] = useState(400);
  const [isResizing, setIsResizing] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('terminal');
  const [settings, setSettings] = useState({
    fontSize: 14,
    themeColor: '#238636',
    fontFamily: 'Fira Code',
    cursorStyle: 'block', // block, underline, bar
    blinkMode: 'normal', // normal, fast, none
  });

  const startResizing = useCallback(() => setIsResizing(true), []);
  const stopResizing = useCallback(() => setIsResizing(false), []);

  const handleGlobalKeyDown = useCallback((e) => {
    // Ctrl + K to focus/toggle chat
    if (e.ctrlKey && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      setIsChatVisible(prev => !prev);
    }
  }, []);

  useEffect(() => {
    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, [handleGlobalKeyDown]);

  const resize = useCallback((mouseMoveEvent) => {
    if (isResizing) {
      const newWidth = window.innerWidth - mouseMoveEvent.clientX;
      if (newWidth > 300 && newWidth < 800) {
        setChatWidth(newWidth);
      }
    }
  }, [isResizing]);

  useEffect(() => {
    window.addEventListener("mousemove", resize);
    window.addEventListener("mouseup", stopResizing);
    return () => {
      window.removeEventListener("mousemove", resize);
      window.removeEventListener("mouseup", stopResizing);
    };
  }, [resize, stopResizing]);

  return (
    <div className="app-container">
      {/* 1. Activity Bar */}
      <aside className="activity-bar">
        <button 
          className={`activity-btn ${activeTab === 'terminal' ? 'active' : ''}`}
          onClick={() => setActiveTab('terminal')}
        >
          <TerminalIcon />
        </button>
        <button 
          className={`activity-btn ${isChatVisible ? 'active' : ''}`}
          onClick={() => setIsChatVisible(!isChatVisible)}
        >
          <ChatIcon />
        </button>
        <div style={{ flex: 1 }}></div>
        <button className="activity-btn" onClick={() => setIsSettingsOpen(true)}>
          <SettingsIcon />
        </button>
      </aside>

      {/* 2. Main Terminal Area */}
      <main className="main-area">
        <header className="main-header">
          <div className="breadcrumb">
            <span className="folder">TerminalEmulator</span>
            <span className="separator">/</span>
            <span className="folder">backend</span>
            <span className="separator">/</span>
            <span>bash</span>
          </div>
          <div className="header-actions">
            {/* Any actions like clear, close, etc. */}
          </div>
        </header>

        <div className="terminal-wrapper">
          <Terminal 
            fontSize={settings.fontSize} 
            fontFamily={settings.fontFamily}
            cursorStyle={settings.cursorStyle}
            blinkMode={settings.blinkMode}
          />
        </div>

      </main>

      {/* 3. Assistant Chat sidebar */}
      {isChatVisible && (
        <>
          <div className={`v-resizer ${isResizing ? 'active' : ''}`} onMouseDown={startResizing} />
          <aside className="chat-sidebar" style={{ width: chatWidth }}>
            <ChatPanel onClose={() => setIsChatVisible(false)} />
          </aside>
        </>
      )}

      <SettingsModal 
        isOpen={isSettingsOpen} 
        onClose={() => setIsSettingsOpen(false)} 
        settings={settings}
        setSettings={setSettings}
      />
    </div>
  )
}

export default App
