import React, { useState, useEffect } from 'react';

const SettingsModal = ({ isOpen, onClose, settings, setSettings }) => {
  const [activeCategory, setActiveCategory] = useState('Terminal');
  const [keyStatus, setKeyStatus] = useState({});
  const [providerKeys, setProviderKeys] = useState({});
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (activeCategory === 'Models' && isOpen) {
      fetchKeyStatus();
    }
  }, [activeCategory, isOpen]);

  const fetchKeyStatus = async () => {
    setLoading(true);
    try {
      const response = await fetch('http://localhost:8000/api/keys-status');
      const data = await response.json();
      setKeyStatus(data);
    } catch (err) {
      console.error('Failed to fetch key status:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveKey = async (provider) => {
    const keyValue = providerKeys[provider];
    if (!keyValue) {
      alert("Please enter a key before saving.");
      return;
    }

    setLoading(true);
    try {
      const response = await fetch('http://localhost:8000/api/save-key', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ provider, key: keyValue })
      });
      const data = await response.json();
      if (data.status === 'success') {
        alert(data.message);
        setProviderKeys(prev => ({ ...prev, [provider]: '' })); // Clear input
        fetchKeyStatus(); // Refresh status badges
      } else {
        alert("Error: " + data.message);
      }
    } catch (err) {
      alert("Failed to save key. Ensure backend is running.");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  const categories = [
    { name: 'Terminal' },
    { name: 'Models' },
    { name: 'Appearance' },
    { name: 'Shortcuts' },
  ];

  const toggleSetting = (key) => {
    setSettings(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const providers = [
    { id: 'openai', name: 'OpenAI', desc: 'Required for GPT-4o and GPT-4o-mini' },
    { id: 'anthropic', name: 'Anthropic', desc: 'Required for Claude 3.5 Sonnet' },
    { id: 'google_genai', name: 'Google Gemini', desc: 'Required for Gemini 1.5 Pro/Flash' },
    { id: 'groq', name: 'Groq', desc: 'Required for Llama 3.1 and Mixtral' },
    { id: 'mistralai', name: 'Mistral', desc: 'Required for Mistral Large' },
    { id: 'deepseek', name: 'DeepSeek', desc: 'Required for DeepSeek V3/R1' },
  ];

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="settings-window" onClick={(e) => e.stopPropagation()}>
        <div className="settings-header">
          <div className="window-title">Settings - {activeCategory}</div>
          <div className="window-controls">
            <button className="control-btn" onClick={onClose}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
            </button>
          </div>
        </div>
        
        <div className="settings-container">
          {/* Sidebar */}
          <aside className="settings-sidebar">
            <nav className="sidebar-nav">
              {categories.map(cat => (
                <button 
                  key={cat.name}
                  className={`sidebar-item ${activeCategory === cat.name ? 'active' : ''}`}
                  onClick={() => setActiveCategory(cat.name)}
                >
                  <span className="item-name">{cat.name}</span>
                </button>
              ))}
            </nav>
            <div className="sidebar-footer">
              <button className="feedback-btn" onClick={() => window.open('https://github.com/lavanya/TerminalEmulator/issues', '_blank')}>Provide Feedback</button>
            </div>
          </aside>

          {/* Main Content Area */}
          <main className="settings-main scroll-hide">
            {activeCategory === 'Terminal' && (
              <div className="settings-content">
                <section className="settings-group">
                  <header className="group-header">BEHAVIOR</header>
                  <div className="setting-card">
                    <div className="setting-info">
                      <h4>Strict Mode</h4>
                      <p>When enabled, terminal actions require explicit confirmation, preventing unintentional autonomous command execution.</p>
                    </div>
                    <div className="setting-control">
                      <label className="toggle-switch">
                        <input 
                          type="checkbox" 
                          checked={settings.strictMode || false} 
                          onChange={() => toggleSetting('strictMode')}
                        />
                        <span className="slider"></span>
                      </label>
                    </div>
                  </div>
                </section>

                <section className="settings-group">
                  <header className="group-header">EXECUTION</header>
                  <div className="setting-card">
                    <div className="setting-info">
                      <h4>Command Review Policy</h4>
                      <p>Determine how the terminal handles incoming commands from the specialized assistant.</p>
                    </div>
                    <div className="setting-control">
                      <select className="professional-select">
                        <option>Request Review</option>
                        <option>Always Proceed</option>
                        <option>Blocked</option>
                      </select>
                    </div>
                  </div>
                </section>
                
                <section className="settings-group">
                  <header className="group-header">SHELL</header>
                  <div className="setting-card">
                    <div className="setting-info">
                      <h4>Shell Path</h4>
                      <p>The default shell used when spawning new terminal sessions.</p>
                    </div>
                    <div className="setting-control">
                       <input 
                          type="text" 
                          value="/bin/bash" 
                          readOnly
                          className="professional-input"
                          style={{ width: '120px', opacity: 0.6 }}
                        />
                    </div>
                  </div>
                </section>
              </div>
            )}

            {activeCategory === 'Models' && (
              <div className="settings-content">
                <section className="settings-group">
                  <div className="group-header-row" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                    <header className="group-header">API CONFIGURATION</header>
                    <button className="refresh-btn" onClick={fetchKeyStatus} disabled={loading}>
                      {loading ? 'Checking...' : 'Refresh Status'}
                    </button>
                  </div>
                  
                  <div className="provider-grid" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                    {providers.map(p => (
                      <div key={p.id} className="setting-card">
                        <div className="setting-info">
                          <h4>{p.name}</h4>
                          <p>{p.desc}</p>
                        </div>
                        <div className="setting-control" style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                          <input 
                            type="password"
                            placeholder="Enter key"
                            value={providerKeys[p.id] || ''}
                            onChange={(e) => setProviderKeys(prev => ({ ...prev, [p.id]: e.target.value }))}
                            className="professional-input"
                            style={{ width: '160px' }}
                          />
                          <button 
                            className="save-btn"
                            onClick={() => handleSaveKey(p.id)}
                            disabled={loading}
                          >
                            Save
                          </button>
                          <div className={`status-badge ${keyStatus[p.id] ? 'active' : 'missing'}`} style={{ minWidth: '80px' }}>
                            {keyStatus[p.id] ? 'Configured' : 'Missing'}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>

                <section className="settings-group" style={{ marginTop: '20px' }}>
                  <div className="info-box">
                    <p>API keys are saved securely to your local <code>.env</code> file. Changes take effect immediately in the backend environment.</p>
                  </div>
                </section>
              </div>
            )}

            {activeCategory === 'Appearance' && (
              <div className="settings-content">
                <section className="settings-group">
                  <header className="group-header">TYPOGRAPHY</header>
                  <div className="setting-card">
                    <div className="setting-info">
                      <h4>Font Family</h4>
                      <p>Select the typeface for the terminal. Fira Code and JetBrains Mono are recommended for readability.</p>
                    </div>
                    <div className="setting-control">
                      <select 
                        value={settings.fontFamily} 
                        onChange={(e) => setSettings({ ...settings, fontFamily: e.target.value })}
                        className="professional-select"
                      >
                        <option value="Fira Code">Fira Code</option>
                        <option value="'JetBrains Mono', monospace">JetBrains Mono</option>
                        <option value="'Roboto Mono', monospace">Roboto Mono</option>
                      </select>
                    </div>
                  </div>

                  <div className="setting-card">
                    <div className="setting-info">
                      <h4>Font Size</h4>
                      <p>Adjust the text size for the terminal screen.</p>
                    </div>
                    <div className="setting-control">
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                            <input 
                                type="range" min="10" max="24" 
                                value={settings.fontSize} 
                                onChange={(e) => setSettings({ ...settings, fontSize: parseInt(e.target.value) })}
                                className="professional-slider"
                            />
                            <span className="value-label">{settings.fontSize}px</span>
                        </div>
                    </div>
                  </div>
                </section>

                <section className="settings-group">
                  <header className="group-header">CURSOR</header>
                  <div className="setting-card">
                    <div className="setting-info">
                      <h4>Cursor Style</h4>
                      <p>Change how the terminal cursor is displayed.</p>
                    </div>
                    <div className="setting-control">
                      <select 
                        value={settings.cursorStyle} 
                        onChange={(e) => setSettings({ ...settings, cursorStyle: e.target.value })}
                        className="professional-select"
                      >
                        <option value="block">Block</option>
                        <option value="underline">Underline</option>
                        <option value="bar">Bar</option>
                      </select>
                    </div>
                  </div>

                  <div className="setting-card">
                    <div className="setting-info">
                      <h4>Blink Mode</h4>
                      <p>Set the cursor animation speed.</p>
                    </div>
                    <div className="setting-control">
                      <select 
                        value={settings.blinkMode || 'normal'} 
                        onChange={(e) => setSettings({ ...settings, blinkMode: e.target.value })}
                        className="professional-select"
                      >
                        <option value="normal">Normal</option>
                        <option value="fast">Fast</option>
                        <option value="none">None</option>
                      </select>
                    </div>
                  </div>
                </section>
              </div>
            )}

            {activeCategory === 'Shortcuts' && (
                <div className="settings-content">
                    <section className="settings-group">
                        <header className="group-header">KEYBOARD SHORTCUTS</header>
                        <div className="shortcut-table">
                            <div className="shortcut-row">
                                <span className="action">Clear Screen</span>
                                <kbd>Ctrl + L</kbd>
                            </div>
                            <div className="shortcut-row">
                                <span className="action">Toggle Assistant Chat</span>
                                <kbd>Ctrl + K</kbd>
                            </div>
                            <div className="shortcut-row">
                                <span className="action">Copy to Clipboard</span>
                                <kbd>Ctrl + Shift + C</kbd>
                            </div>
                            <div className="shortcut-row">
                                <span className="action">Paste from Clipboard</span>
                                <kbd>Ctrl + Shift + V</kbd>
                            </div>
                            <div className="shortcut-row">
                                <span className="action">Open Settings</span>
                                <span className="hint">Activity Bar Icon</span>
                            </div>
                        </div>
                    </section>
                    
                    <section className="settings-group" style={{ marginTop: '20px' }}>
                        <div className="info-box">
                            <p>Global shortcuts are available across the entire specialized terminal application. Custom keybindings will be available in a future update.</p>
                        </div>
                    </section>
                </div>
            )}
          </main>
        </div>
      </div>
      
      <style dangerouslySetInnerHTML={{ __html: `
        .modal-overlay {
          position: fixed; top: 0; left: 0; width: 100vw; height: 100vh;
          background: rgba(0, 0, 0, 0.7); display: flex; align-items: center; justify-content: center; z-index: 10000;
        }

        .settings-window {
          background: #0d1117; width: 900px; height: 650px; border-radius: 12px; border: 1px solid #30363d;
          display: flex; flex-direction: column; overflow: hidden; box-shadow: 0 40px 100px rgba(0,0,0,0.8);
          animation: popIn 0.3s cubic-bezier(0.16, 1, 0.3, 1);
        }

        @keyframes popIn { from { transform: scale(0.96); opacity: 0; } to { transform: scale(1); opacity: 1; } }

        .settings-header {
          height: 48px; background: #161b22; border-bottom: 1px solid #30363d;
          display: flex; align-items: center; justify-content: space-between; padding: 0 20px;
        }

        .window-title { font-size: 0.85rem; color: #c9d1d9; font-weight: 600; text-transform: uppercase; letter-spacing: 0.5px; }
        .control-btn { background: transparent; border: none; color: #8b949e; cursor: pointer; padding: 6px; border-radius: 4px; transition: 0.2s; }
        .control-btn:hover { background: rgba(255,255,255,0.05); color: white; }

        .settings-container { display: flex; flex: 1; min-height: 0; background: #0d1117; }
        .settings-sidebar { width: 220px; background: #0d1117; border-right: 1px solid #30363d; display: flex; flex-direction: column; padding: 20px 0; }
        .sidebar-nav { flex: 1; display: flex; flex-direction: column; gap: 4px; padding: 0 10px; }
        .sidebar-item {
          background: transparent; border: none; display: flex; align-items: center; padding: 10px 16px;
          width: 100%; border-radius: 6px; text-align: left; color: #8b949e; font-size: 0.85rem; cursor: pointer; transition: 0.2s;
        }
        .sidebar-item:hover { color: white; background: rgba(255,255,255,0.03); }
        .sidebar-item.active { color: white; background: rgba(255,255,255,0.06); font-weight: 600; }

        .sidebar-footer { padding: 20px; border-top: 1px solid #30363d; margin: 0 10px; }
        .feedback-btn { background: transparent; border: none; font-size: 0.75rem; color: #8b949e; cursor: pointer; opacity: 0.7; }
        .feedback-btn:hover { opacity: 1; color: #58a6ff; }

        .settings-main { flex: 1; padding: 40px; overflow-y: auto; background: #0d1117; }
        .settings-content { max-width: 600px; margin: 0 auto; display: flex; flex-direction: column; gap: 40px; }
        .settings-group { display: flex; flex-direction: column; gap: 16px; }
        .group-header { font-size: 0.7rem; font-weight: 700; color: #8b949e; letter-spacing: 1.5px; opacity: 0.8; }

        .setting-card {
          background: #161b22; border: 1px solid #30363d; border-radius: 10px;
          padding: 18px 22px; display: flex; align-items: center; justify-content: space-between; gap: 30px; transition: 0.2s;
        }
        .setting-card:hover { border-color: #444c56; }
        .setting-info { flex: 1; }
        .setting-info h4 { margin: 0 0 6px 0; font-size: 0.95rem; color: #c9d1d9; font-weight: 500; }
        .setting-info p { margin: 0; font-size: 0.8rem; color: #8b949e; line-height: 1.5; }

        .status-badge {
          padding: 6px 12px; border-radius: 20px; font-size: 0.75rem; font-weight: 600;
          min-width: 100px; text-align: center;
        }
        .status-badge.active { background: rgba(35, 134, 54, 0.15); color: #3fb950; border: 1px solid rgba(63, 185, 80, 0.3); }
        .status-badge.missing { background: rgba(248, 81, 73, 0.1); color: #f85149; border: 1px solid rgba(248, 81, 73, 0.2); }

        .refresh-btn {
          background: transparent; border: 1px solid #30363d; color: #c9d1d9;
          padding: 6px 12px; border-radius: 6px; font-size: 0.75rem; cursor: pointer; transition: 0.2s;
        }
        .refresh-btn:hover { background: #30363d; border-color: #8b949e; }
        .refresh-btn:disabled { opacity: 0.5; cursor: not-allowed; }

        .save-btn {
          background: #238636; border: 1px solid rgba(255,255,255,0.1); color: white;
          padding: 6px 14px; border-radius: 6px; font-size: 0.75rem; font-weight: 600;
          cursor: pointer; transition: 0.2s;
        }
        .save-btn:hover { background: #2ea043; }
        .save-btn:disabled { opacity: 0.5; cursor: not-allowed; }

        .professional-select, .professional-input {
          background: #21262d; border: 1px solid #30363d; color: #c9d1d9;
          padding: 8px 14px; border-radius: 6px; font-size: 0.85rem; outline: none; transition: 0.2s;
        }
        .professional-select { min-width: 160px; cursor: pointer; }

        .toggle-switch { position: relative; display: inline-block; width: 44px; height: 22px; }
        .toggle-switch input { opacity: 0; width: 0; height: 0; }
        .slider {
          position: absolute; cursor: pointer; top: 0; left: 0; right: 0; bottom: 0;
          background-color: #30363d; transition: .4s; border-radius: 34px;
        }
        .slider:before {
          position: absolute; content: ""; height: 18px; width: 18px; left: 2px; bottom: 2px;
          background-color: white; transition: .4s; border-radius: 50%;
        }
        input:checked + .slider { background-color: #238636; }
        input:checked + .slider:before { transform: translateX(22px); }

        .professional-slider { width: 140px; accent-color: #58a6ff; cursor: pointer; }
        .value-label { font-size: 0.8rem; color: #c9d1d9; min-width: 35px; }

        .shortcut-table { display: flex; flex-direction: column; gap: 8px; }
        .shortcut-row {
          display: flex; justify-content: space-between; align-items: center;
          padding: 12px 20px; background: #161b22; border: 1px solid #30363d; border-radius: 10px;
        }
        .action { font-size: 0.9rem; color: #c9d1d9; }
        kbd {
          background: #21262d; border: 1px solid #444c56; border-radius: 4px;
          padding: 3px 8px; font-family: monospace; font-size: 0.75rem; color: #58a6ff;
          box-shadow: 0 2px 0 rgba(0,0,0,0.5);
        }
        .hint { font-size: 0.8rem; color: #8b949e; font-style: italic; }

        .info-box {
          padding: 16px; background: rgba(88, 166, 255, 0.05); border-left: 4px solid #58a6ff;
          border-radius: 4px; font-size: 0.8rem; color: #8b949e; line-height: 1.5;
        }
        .info-box code { background: rgba(255,255,255,0.1); padding: 2px 4px; border-radius: 4px; }
      `}} />
    </div>
  );
};

export default SettingsModal;
