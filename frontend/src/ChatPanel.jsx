import React, { useState, useEffect, useRef } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

// SVGs and Icons
const SendIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <line x1="22" y1="2" x2="11" y2="13"></line>
    <polygon points="22 2 15 22 11 13 2 9 22 2"></polygon>
  </svg>
);

const PlusIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <line x1="12" y1="5" x2="12" y2="19"></line>
    <line x1="5" y1="12" x2="19" y2="12"></line>
  </svg>
);

const MicIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"></path>
    <path d="M19 10v2a7 7 0 0 1-14 0v-2"></path>
    <line x1="12" y1="19" x2="12" y2="23"></line>
    <line x1="8" y1="23" x2="16" y2="23"></line>
  </svg>
);

const ChevronUpIcon = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="18 15 12 9 6 15"></polyline>
  </svg>
);

const HistoryIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="10"></circle>
    <polyline points="12 6 12 12 16 14"></polyline>
  </svg>
);

const NewChatIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
    <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
  </svg>
);

// Model and Provider Data
const PROVIDERS = {
  openai: { name: 'OpenAI', models: ['gpt-4o', 'gpt-4o-mini'] },
  anthropic: { name: 'Anthropic', models: ['claude-3-5-sonnet-latest', 'claude-3-haiku-latest'] },
  google_genai: { name: 'Google', models: ['gemini-1.5-pro', 'gemini-1.5-flash'] },
  groq: { name: 'Groq', models: ['llama-3.1-70b-versatile', 'mixtral-8x7b-32768'] },
  mistralai: { name: 'Mistral', models: ['mistral-large-latest'] },
  deepseek: { name: 'DeepSeek', models: ['deepseek-chat'] }
};

const ChatPanel = ({ onClose }) => {
  const [sessions, setSessions] = useState(() => {
    const saved = localStorage.getItem('chat_sessions');
    if (saved) return JSON.parse(saved);
    return [{
      id: "session_" + Date.now(),
      title: 'Initial Session',
      messages: [
        { id: 1, sender: 'System', text: 'Assistant initialization sequence complete.' },
        { id: 2, sender: 'AI', text: 'Hello! I am your AI Assistant. I have LangGraph and Deep Agents support. How can I help you?' }
      ],
      timestamp: new Date().toISOString()
    }];
  });

  const [activeSessionId, setActiveSessionId] = useState(sessions[0].id);
  const [showHistory, setShowHistory] = useState(false);
  const [inputValue, setInputValue] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [isPlanningMode, setIsPlanningMode] = useState(true);
  const [currentProvider, setCurrentProvider] = useState('openai');
  const [currentModel, setCurrentModel] = useState('gpt-4o');
  const [showModelDropdown, setShowModelDropdown] = useState(false);

  const messagesEndRef = useRef(null);
  const ws = useRef(null);
  const textareaRef = useRef(null);

  const activeSession = sessions.find(s => s.id === activeSessionId) || sessions[0];

  useEffect(() => {
    localStorage.setItem('chat_sessions', JSON.stringify(sessions));
  }, [sessions]);

  useEffect(() => {
    const connectWS = () => {
      const socket = new WebSocket('ws://127.0.0.1:8000/chat');
      socket.onopen = () => console.log('Chat WebSocket connected');
      socket.onmessage = (event) => {
        const data = JSON.parse(event.data);
        if (data.type === 'ai_response') {
          updateLastAIMessage(data.text, data.sessionId);
          setIsTyping(false);
        } else if (data.type === 'error') {
          updateLastAIMessage("Error: " + data.message, data.sessionId);
          setIsTyping(false);
        }
      };
      socket.onclose = () => {
        console.log('Chat WebSocket closed, retrying...');
        setTimeout(connectWS, 3000);
      };
      ws.current = socket;
    };
    connectWS();
    return () => ws.current?.close();
  }, []);

  const updateLastAIMessage = (text, sessionId) => {
    setSessions(prev => prev.map(s => {
      if (s.id === sessionId) {
        const messages = [...s.messages];
        const lastMsg = messages[messages.length - 1];
        if (lastMsg.sender === 'AI') {
          lastMsg.text = text;
          return { ...s, messages };
        } else {
          return { ...s, messages: [...messages, { id: Date.now(), sender: 'AI', text }] };
        }
      }
      return s;
    }));
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [activeSession.messages, showHistory, isTyping]);

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = textareaRef.current.scrollHeight + 'px';
    }
  }, [inputValue]);

  const handleSendMessage = (e) => {
    if (e) e.preventDefault();
    if (!inputValue.trim()) return;

    const newMessage = { id: Date.now(), sender: 'You', text: inputValue };
    const updatedSessions = sessions.map(s => {
      if (s.id === activeSessionId) {
        return { 
          ...s, 
          messages: [...s.messages, newMessage],
          title: s.title === 'Initial Session' || s.title === 'New Chat' ? inputValue.slice(0, 30) + (inputValue.length > 30 ? '...' : '') : s.title
        };
      }
      return s;
    });

    setSessions(updatedSessions);
    setIsTyping(true);

    if (ws.current && ws.current.readyState === WebSocket.OPEN) {
      ws.current.send(JSON.stringify({
        type: 'message',
        text: inputValue,
        sessionId: activeSessionId,
        provider: currentProvider,
        model: currentModel,
        mode: isPlanningMode ? 'plan' : 'ask'
      }));
    }
    setInputValue('');
  };

  const createNewSession = () => {
    const newSession = {
      id: "session_" + Date.now(),
      title: 'New Chat',
      messages: [
        { id: 1, sender: 'System', text: 'New conversation started.' },
        { id: 2, sender: 'AI', text: 'How can I help you in this new session?' }
      ],
      timestamp: new Date().toISOString()
    };
    setSessions([newSession, ...sessions]);
    setActiveSessionId(newSession.id);
    setShowHistory(false);
  };

  const deleteSession = (id, e) => {
    e.stopPropagation();
    if (sessions.length === 1) {
      setSessions([{
        id: "session_" + Date.now(),
        title: 'Initial Session',
        messages: [{ id: 1, sender: 'System', text: 'Chat cleared.' }],
        timestamp: new Date().toISOString()
      }]);
      return;
    }
    const filtered = sessions.filter(s => s.id !== id);
    setSessions(filtered);
    if (activeSessionId === id) setActiveSessionId(filtered[0].id);
  };

  return (
    <div className="chat-panel">
      <div className="chat-header">
        <div className="header-left"><div className="header-category">ASSISTANT</div></div>
        <div className="header-right">
          <button className={`icon-btn ${showHistory ? 'active' : ''}`} onClick={() => setShowHistory(!showHistory)} title="History"><HistoryIcon /></button>
          <button className="icon-btn" onClick={createNewSession} title="New Chat"><NewChatIcon /></button>
          <button className="icon-btn close-btn" onClick={onClose} title="Close">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
          </button>
        </div>
      </div>
      
      <div className="chat-body scroll-hide">
        {showHistory ? (
          <div className="history-view">
            <div className="history-header">Chat History</div>
            <div className="session-list">
              {sessions.map(s => (
                <div key={s.id} className={`session-item ${activeSessionId === s.id ? 'active' : ''}`} onClick={() => { setActiveSessionId(s.id); setShowHistory(false); }}>
                  <div className="session-info"><span className="session-title">{s.title}</span><span className="session-date">{new Date(s.timestamp).toLocaleDateString()}</span></div>
                  <button className="delete-session" onClick={(e) => deleteSession(s.id, e)}>
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
                  </button>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="chat-messages">
            {activeSession.messages.map((msg) => (
              <div key={msg.id} className={`message ${msg.sender.toLowerCase()}`}>
                <div className="sender-info"><span className="sender-name">{msg.sender}</span></div>
                <div className="bubble">
                  {msg.sender === 'AI' ? (
                    <div className="markdown-content"><ReactMarkdown remarkPlugins={[remarkGfm]}>{msg.text}</ReactMarkdown></div>
                  ) : (<span className="text">{msg.text}</span>)}
                </div>
              </div>
            ))}
            {isTyping && (
              <div className="message ai typing">
                <div className="sender-info"><span className="sender-name">AI</span></div>
                <div className="bubble"><span className="typing-dots"><span>.</span><span>.</span><span>.</span></span></div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {!showHistory && (
        <div className="chat-input-area">
          <div className="premium-input-container">
            <textarea 
              ref={textareaRef}
              placeholder="Ask anything, @ to mention, / for workflows" 
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSendMessage();
                }
              }}
              rows={1}
              autoFocus
            />
            
            <div className="input-actions-bar">
              <div className="actions-left">
                <button className="action-icon-btn"><PlusIcon /></button>
                
                <div className="input-pill" onClick={() => setIsPlanningMode(!isPlanningMode)}>
                  <ChevronUpIcon />
                  <span className="pill-text">{isPlanningMode ? 'Planning' : 'Ask'}</span>
                </div>

                <div className="input-pill dropdown-anchor" onClick={() => setShowModelDropdown(!showModelDropdown)}>
                  <ChevronUpIcon />
                  <span className="pill-text">{PROVIDERS[currentProvider].name} {currentModel}</span>
                  
                  {showModelDropdown && (
                    <div className="model-dropdown scroll-hide">
                      {Object.keys(PROVIDERS).map(pKey => (
                        <div key={pKey} className="dropdown-section">
                          <div className="section-label">{PROVIDERS[pKey].name}</div>
                          {PROVIDERS[pKey].models.map(mKey => (
                            <div 
                              key={mKey} 
                              className={`dropdown-item ${currentModel === mKey ? 'selected' : ''}`}
                              onClick={(e) => {
                                e.stopPropagation();
                                setCurrentProvider(pKey);
                                setCurrentModel(mKey);
                                setShowModelDropdown(false);
                              }}
                            >
                              {mKey}
                            </div>
                          ))}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="actions-right">
                <button className="action-icon-btn"><MicIcon /></button>
                <button 
                  className={`send-btn-circle ${inputValue.trim() && !isTyping ? 'active' : ''}`} 
                  disabled={!inputValue.trim() || isTyping}
                  onClick={handleSendMessage}
                >
                  <SendIcon />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <style dangerouslySetInnerHTML={{ __html: `
        .chat-panel { height: 100%; display: flex; flex-direction: column; background: #0d1117; color: #c9d1d9; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; }
        .chat-header { height: 48px; display: flex; align-items: center; justify-content: space-between; padding: 0 16px; background: #161b22; border-bottom: 1px solid #30363d; }
        .header-left { display: flex; align-items: center; }
        .header-right { display: flex; align-items: center; gap: 8px; }
        .header-category { font-size: 0.75rem; font-weight: 700; color: #8b949e; letter-spacing: 1.5px; }
        .icon-btn { background: transparent; border: none; color: #8b949e; cursor: pointer; padding: 6px; border-radius: 6px; display: flex; align-items: center; justify-content: center; transition: 0.2s; }
        .icon-btn:hover, .icon-btn.active { background: rgba(255,255,255,0.06); color: white; }
        .icon-btn.active { color: #58a6ff; }
        .close-btn:hover { color: #ff7b72; background: rgba(248, 81, 73, 0.1); }

        .chat-body { flex: 1; overflow-y: auto; display: flex; flex-direction: column; }
        .chat-messages { flex: 1; padding: 20px; display: flex; flex-direction: column; gap: 20px; }
        .message { display: flex; flex-direction: column; gap: 6px; max-width: 100%; }
        .sender-info { display: flex; align-items: center; font-size: 0.75rem; color: #8b949e; margin-bottom: 2px; }
        .bubble { padding: 12px 16px; border-radius: 12px; font-size: 0.9rem; line-height: 1.6; border: 1px solid #30363d; background: #161b22; }
        .message.you { align-self: flex-end; width: fit-content; max-width: 90%; }
        .message.you .bubble { background: #1f6feb; color: white; border: none; }
        .message.you .sender-info { justify-content: flex-end; }
        
        .markdown-content p { margin: 0 0 12px 0; }
        .markdown-content p:last-child { margin-bottom: 0; }
        .markdown-content code { background: rgba(255,255,255,0.1); padding: 2px 5px; border-radius: 4px; font-family: "SFMono-Regular", Consolas, "Liberation Mono", Menlo, monospace; font-size: 85%; }
        .markdown-content pre { background: #010409; padding: 14px; border-radius: 8px; overflow-x: auto; margin: 12px 0; border: 1px solid #30363d; }

        .chat-input-area { padding: 16px; background: #0d1117; position: relative; z-index: 10; }
        .premium-input-container {
          background: #161b22;
          border: 1px solid #30363d;
          border-radius: 12px;
          display: flex;
          flex-direction: column;
          padding: 12px;
          gap: 8px;
          transition: border-color 0.2s;
          min-height: 80px;
        }
        .premium-input-container:focus-within { border-color: #58a6ff; }
        .premium-input-container textarea {
          background: transparent;
          border: none;
          color: white;
          font-size: 0.95rem;
          resize: none;
          outline: none;
          min-height: 40px;
          max-height: 200px;
          padding: 4px;
        }

        .input-actions-bar {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-top: 4px;
        }
        .actions-left, .actions-right { display: flex; align-items: center; gap: 8px; }
        
        .action-icon-btn {
          background: transparent;
          border: none;
          color: #8b949e;
          cursor: pointer;
          display: flex;
          align-items: center;
          padding: 4px;
          border-radius: 4px;
          transition: 0.2s;
        }
        .action-icon-btn:hover { color: white; background: rgba(255,255,255,0.05); }

        .input-pill {
          display: flex;
          align-items: center;
          gap: 6px;
          padding: 6px 10px;
          background: rgba(255,255,255,0.03);
          border: 1px solid #30363d;
          border-radius: 20px;
          cursor: pointer;
          transition: 0.2s;
          position: relative;
        }
        .input-pill:hover { background: rgba(255,255,255,0.08); border-color: #8b949e; }
        .pill-text { font-size: 0.75rem; font-weight: 500; color: #c9d1d9; }

        .send-btn-circle {
          background: #30363d;
          border: none;
          color: #0d1117;
          width: 32px;
          height: 32px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          transition: 0.2s;
        }
        .send-btn-circle.active { background: #58a6ff; color: #0d1117; }
        .send-btn-circle:disabled { opacity: 0.3; cursor: not-allowed; }

        .model-dropdown {
          position: absolute;
          bottom: calc(100% + 12px);
          left: 0;
          width: 200px;
          max-height: 300px;
          background: #161b22;
          border: 1px solid #30363d;
          border-radius: 12px;
          box-shadow: 0 8px 24px rgba(0,0,0,0.5);
          z-index: 100;
          overflow-y: auto;
          padding: 8px 0;
        }
        .dropdown-section { border-bottom: 1px solid #30363d; padding-bottom: 4px; margin-bottom: 4px; }
        .dropdown-section:last-child { border-bottom: none; margin-bottom: 0; padding-bottom: 0; }
        .section-label { font-size: 0.65rem; font-weight: 700; color: #8b949e; padding: 6px 12px; text-transform: uppercase; letter-spacing: 0.5px; }
        .dropdown-item { font-size: 0.8rem; color: #c9d1d9; padding: 10px 12px; cursor: pointer; transition: 0.2s; }
        .dropdown-item:hover { background: rgba(255,255,255,0.05); color: #58a6ff; }
        .dropdown-item.selected { color: #58a6ff; background: rgba(88, 166, 255, 0.05); }

        .typing-dots span { animation: blink 1s infinite; margin: 0 1px; }
        .typing-dots span:nth-child(2) { animation-delay: 0.2s; }
        .typing-dots span:nth-child(3) { animation-delay: 0.4s; }
        @keyframes blink { 0% { opacity: 0.2; } 50% { opacity: 1; } 100% { opacity: 0.2; } }
      `}} />
    </div>
  );
};

export default ChatPanel;
