import React, { useState, useEffect, useRef } from 'react';

// SVGs for Icons
const UserIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="black" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
    <circle cx="12" cy="7" r="4"></circle>
  </svg>
);

const AIIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2zm0 18a8 8 0 1 1 8-8 8 8 0 0 1-8 8z"></path>
    <path d="M12 6a6 6 0 1 0 6 6 6 6 0 0 0-6-6zm0 10a4 4 0 1 1 4-4 4 4 0 0 1-4 4z"></path>
  </svg>
);

const SendIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <line x1="22" y1="2" x2="11" y2="13"></line>
    <polygon points="22 2 15 22 11 13 2 9 22 2"></polygon>
  </svg>
);

const NewChatIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
    <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
  </svg>
);

const HistoryIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="10"></circle>
    <polyline points="12 6 12 12 16 14"></polyline>
  </svg>
);

const ChatPanel = ({ onClose }) => {
  const [sessions, setSessions] = useState(() => {
    const saved = localStorage.getItem('chat_sessions');
    if (saved) return JSON.parse(saved);
    return [{
      id: Date.now(),
      title: 'Initial Session',
      messages: [
        { id: 1, sender: 'System', text: 'Assistant initialization sequence complete.' },
        { id: 2, sender: 'AI', text: 'Hello! I am your Antigravity Assistant. How can I help you today?' }
      ],
      timestamp: new Date().toISOString()
    }];
  });

  const [activeSessionId, setActiveSessionId] = useState(sessions[0].id);
  const [showHistory, setShowHistory] = useState(false);
  const [inputValue, setInputValue] = useState('');
  const messagesEndRef = useRef(null);

  // Active session helper
  const activeSession = sessions.find(s => s.id === activeSessionId) || sessions[0];

  useEffect(() => {
    localStorage.setItem('chat_sessions', JSON.stringify(sessions));
  }, [sessions]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [activeSession.messages, showHistory]);

  const handleSendMessage = (e) => {
    e.preventDefault();
    if (!inputValue.trim()) return;

    const newMessage = {
      id: Date.now(),
      sender: 'You',
      text: inputValue
    };

    const updatedSessions = sessions.map(s => {
      if (s.id === activeSessionId) {
        return { 
          ...s, 
          messages: [...s.messages, newMessage],
          // Update title if it's the first non-system/AI message
          title: s.title === 'Initial Session' || s.title === 'New Chat' ? inputValue.slice(0, 30) + (inputValue.length > 30 ? '...' : '') : s.title
        };
      }
      return s;
    });

    setSessions(updatedSessions);
    setInputValue('');
  };

  const createNewSession = () => {
    const newSession = {
      id: Date.now(),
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
      // Don't delete last session, just clear it
      setSessions([{
        id: Date.now(),
        title: 'Initial Session',
        messages: [{ id: 1, sender: 'System', text: 'Chat cleared.' }],
        timestamp: new Date().toISOString()
      }]);
      return;
    }
    const filtered = sessions.filter(s => s.id !== id);
    setSessions(filtered);
    if (activeSessionId === id) {
      setActiveSessionId(filtered[0].id);
    }
  };

  return (
    <div className="chat-panel">
      <div className="chat-header">
        <div className="header-left">
          <div className="header-category">ASSISTANT</div>
        </div>
        <div className="header-right">
          <button className={`icon-btn ${showHistory ? 'active' : ''}`} onClick={() => setShowHistory(!showHistory)} title="History">
            <HistoryIcon />
          </button>
          <button className="icon-btn" onClick={createNewSession} title="New Chat">
            <NewChatIcon />
          </button>
          <button className="icon-btn close-btn" onClick={onClose} title="Close">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
        </div>
      </div>
      
      <div className="chat-body scroll-hide">
        {showHistory ? (
          <div className="history-view">
            <div className="history-header">Chat History</div>
            <div className="session-list">
              {sessions.map(s => (
                <div 
                  key={s.id} 
                  className={`session-item ${activeSessionId === s.id ? 'active' : ''}`}
                  onClick={() => { setActiveSessionId(s.id); setShowHistory(false); }}
                >
                  <div className="session-info">
                    <span className="session-title">{s.title}</span>
                    <span className="session-date">{new Date(s.timestamp).toLocaleDateString()}</span>
                  </div>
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
                <div className="sender-info">
                  <span className="sender-name">{msg.sender}</span>
                </div>
                <div className="bubble">
                  <span className="text">{msg.text}</span>
                </div>
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {!showHistory && (
        <div className="chat-input-area">
          <form className="input-container" onSubmit={handleSendMessage}>
            <input 
              type="text" 
              placeholder="Ask anything..." 
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
            />
            <button type="submit" className="send-btn" disabled={!inputValue.trim()}>
              <SendIcon />
            </button>
          </form>
        </div>
      )}

      <style dangerouslySetInnerHTML={{ __html: `
        .chat-panel {
          height: 100%;
          display: flex;
          flex-direction: column;
          background: #0d1117;
        }
        .chat-header {
          height: 48px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 0 12px;
          background: #161b22;
          border-bottom: 1px solid #30363d;
        }
        .header-left, .header-right { display: flex; align-items: center; gap: 8px; }
        .header-category {
          font-size: 0.7rem;
          font-weight: 700;
          color: #8b949e;
          letter-spacing: 1.5px;
          margin-left: 4px;
        }
        .icon-btn {
          background: transparent;
          border: none;
          color: #8b949e;
          cursor: pointer;
          padding: 6px;
          border-radius: 4px;
          display: flex;
          align-items: center;
          justify-content: center;
          transition: 0.2s;
        }
        .icon-btn:hover, .icon-btn.active { background: rgba(255,255,255,0.05); color: white; }
        .icon-btn.active { color: #58a6ff; }
        .close-btn:hover { color: #ff7b72; }

        .chat-body { flex: 1; overflow-y: auto; display: flex; flex-direction: column; }
        
        .history-view { padding: 16px; display: flex; flex-direction: column; gap: 16px; height: 100%; }
        .history-header { font-size: 0.85rem; font-weight: 600; color: #c9d1d9; border-bottom: 1px solid #30363d; padding-bottom: 10px; }
        .session-list { display: flex; flex-direction: column; gap: 8px; }
        .session-item {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 12px;
          background: #161b22;
          border: 1px solid #30363d;
          border-radius: 8px;
          cursor: pointer;
          transition: 0.2s;
        }
        .session-item:hover { border-color: #58a6ff; background: rgba(88, 166, 255, 0.05); }
        .session-item.active { border-color: #58a6ff; box-shadow: 0 0 0 1px #58a6ff; }
        .session-info { display: flex; flex-direction: column; gap: 2px; }
        .session-title { font-size: 0.85rem; color: #c9d1d9; font-weight: 500; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 200px; }
        .session-date { font-size: 0.7rem; color: #8b949e; }
        .delete-session { background: transparent; border: none; color: #8b949e; cursor: pointer; padding: 4px; border-radius: 4px; opacity: 0; transition: 0.2s; }
        .session-item:hover .delete-session { opacity: 1; }
        .delete-session:hover { color: #ff7b72; background: rgba(255, 123, 114, 0.1); }

        .chat-messages {
          flex: 1;
          padding: 16px;
          display: flex;
          flex-direction: column;
          gap: 16px;
        }
        .message { display: flex; flex-direction: column; gap: 4px; max-width: 100%; }
        .sender-info { display: flex; align-items: center; gap: 6px; font-size: 0.75rem; color: #8b949e; margin-bottom: 2px; }
        .sender-name { font-weight: 500; }
        .bubble { padding: 10px 14px; border-radius: 8px; font-size: 0.85rem; line-height: 1.5; border: 1px solid #30363d; }
        .message.ai .bubble { background: #161b22; color: #c9d1d9; }
        .message.you .bubble { background: white; color: black; border: none; }
        .message.you .sender-info { justify-content: flex-end; }
        .message.you { align-self: flex-end; width: fit-content; max-width: 92%; }
        .message.system .bubble { background: transparent; border: 1px dashed #30363d; font-style: italic; color: #8b949e; font-size: 0.8rem; }
        
        .chat-input-area { padding: 16px; border-top: 1px solid #30363d; background: #0d1117; }
        .input-container { display: flex; background: #161b22; border: 1px solid #30363d; border-radius: 6px; padding: 4px; transition: border-color 0.2s; }
        .input-container:focus-within { border-color: #58a6ff; }
        .input-container input { flex: 1; background: transparent; border: none; color: white; padding: 8px 12px; font-size: 0.85rem; outline: none; }
        .send-btn { background: transparent; border: none; color: #58a6ff; cursor: pointer; opacity: 0.7; padding-right: 8px; }
        .send-btn:disabled { opacity: 0.2; }
      `}} />
    </div>
  );
};

export default ChatPanel;
