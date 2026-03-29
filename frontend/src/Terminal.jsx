import React, { useState, useEffect, useRef } from 'react';

const Terminal = ({ fontSize = 14, fontFamily = 'Fira Code', cursorStyle = 'block', blinkMode = 'normal' }) => {
  const [screen, setScreen] = useState([]);
  const [cursor, setCursor] = useState({ x: 0, y: 0 });
  const [status, setStatus] = useState('Initializing...');
  const [error, setError] = useState(null);
  const [connected, setConnected] = useState(false);
  const ws = useRef(null);
  const terminalRef = useRef(null);
  const screenRef = useRef(null);

  useEffect(() => {
    let connectTimer;
    
    const connect = () => {
      setStatus('Connecting to 127.0.0.1:8000...');
      // Try 127.0.0.1 as default
      ws.current = new WebSocket('ws://127.0.0.1:8000/terminal');

      ws.current.onopen = () => {
        setConnected(true);
        setStatus('Connected');
        setError(null);
        console.log('Connected to terminal backend');
      };

      ws.current.onmessage = (event) => {
        const data = JSON.parse(event.data);
        setScreen(data.screen || []);
        setCursor(data.cursor || { x: 0, y: 0 });
        if (!connected) setConnected(true);
      };

      ws.current.onerror = (e) => {
        console.error('Terminal WebSocket Error:', e);
        setError('WebSocket Error');
        setStatus('Failed to reach backend');
      };

      ws.current.onclose = () => {
        setConnected(false);
        setStatus('Disconnected');
        // Try to reconnect after 3 seconds
        connectTimer = setTimeout(connect, 3000);
      };
    };

    // Initial delay to ensure backend is ready
    connectTimer = setTimeout(connect, 500);

    return () => {
      clearTimeout(connectTimer);
      if (ws.current) ws.current.close();
    };
  }, []); // Only on mount

  useEffect(() => {
    if (!terminalRef.current) return;

    const resizeObserver = new ResizeObserver((entries) => {
      if (!entries || entries.length === 0) return;
      const entry = entries[0];
      const { width, height } = entry.contentRect;

      // Estimate character size based on font-family and font-size
      const canvas = document.createElement('canvas');
      const context = canvas.getContext('2d');
      context.font = `${fontSize}px ${fontFamily}`;
      const charWidth = context.measureText('M').width || fontSize * 0.6;
      const lineHeight = fontSize * 1.5;

      const cols = Math.floor(width / charWidth);
      const rows = Math.floor(height / lineHeight);

      if (ws.current && ws.current.readyState === WebSocket.OPEN) {
        ws.current.send(JSON.stringify({ type: 'resize', rows, cols }));
      }
    });

    resizeObserver.observe(terminalRef.current);

    return () => {
      resizeObserver.disconnect();
    };
  }, [connected, fontSize, fontFamily]);

  const handleKeyDown = (e) => {
    if (!ws.current || ws.current.readyState !== WebSocket.OPEN) return;

    // Handle Shortcuts
    if (e.ctrlKey) {
        // Ctrl + L (Clear Terminal)
        if (e.key.toLowerCase() === 'l') {
            ws.current.send(JSON.stringify({ type: 'input', data: '\f' }));
            e.preventDefault();
            return;
        }
        // Ctrl + Shift + C (Copy)
        if (e.shiftKey && e.key.toLowerCase() === 'c') {
            const selection = window.getSelection().toString();
            if (selection) {
                navigator.clipboard.writeText(selection);
                e.preventDefault();
            }
            return;
        }
        // Ctrl + Shift + V (Paste)
        if (e.shiftKey && e.key.toLowerCase() === 'v') {
            navigator.clipboard.readText().then(text => {
                ws.current.send(JSON.stringify({ type: 'input', data: text }));
            });
            e.preventDefault();
            return;
        }
    }

    let input = e.key;

    if (e.key === 'Enter') input = '\r';
    else if (e.key === 'Backspace') input = '\x7f';
    else if (e.key === 'Tab') input = '\t';
    else if (e.key === 'Escape') input = '\x1b';
    else if (e.key === 'ArrowUp') input = '\x1b[A';
    else if (e.key === 'ArrowDown') input = '\x1b[B';
    else if (e.key === 'ArrowRight') input = '\x1b[C';
    else if (e.key === 'ArrowLeft') input = '\x1b[D';
    else if (e.ctrlKey) {
        const code = e.key.toLowerCase().charCodeAt(0) - 96;
        if (code >= 1 && code <= 26) {
            input = String.fromCharCode(code);
        } else {
            return;
        }
    } else if (input.length > 1) {
      return;
    }

    ws.current.send(JSON.stringify({ type: 'input', data: input }));
    e.preventDefault();
  };

  useEffect(() => {
    if (terminalRef.current) {
      terminalRef.current.focus();
    }
  }, []);

  const getBlinkClass = () => {
    if (blinkMode === 'none') return '';
    return blinkMode === 'fast' ? 'blink-fast' : 'blink-normal';
  };

  return (
    <div 
      ref={terminalRef}
      className={`terminal-container cursor-${cursorStyle}`}
      tabIndex="0"
      onKeyDown={handleKeyDown}
      style={{ 
        fontSize: `${fontSize}px`,
        fontFamily: fontFamily
      }}
    >
      <div className="terminal-screen" ref={screenRef}>
        {screen.map((line, y) => (
          <div key={y} className="terminal-line">
            {line.split('').map((char, x) => (
              <span 
                key={x} 
                className={`terminal-char ${cursor.x === x && cursor.y === y ? `cursor ${getBlinkClass()}` : ''}`}
              >
                {char === ' ' ? '\u00A0' : char}
              </span>
            ))}
            {cursor.y === y && cursor.x >= line.length && (
                <span className={`terminal-char cursor ${getBlinkClass()}`}>&nbsp;</span>
            )}
          </div>
        ))}
      </div>
      {(!connected || screen.length === 0) && (
        <div className="status-overlay">
          <div style={{ color: error ? '#ff4444' : 'inherit' }}>{status} (Build V2.0)</div>
          {error && <div style={{ fontSize: '10px', marginTop: '5px', opacity: 0.7 }}>Check if backend is running on 127.0.0.1:8000</div>}
        </div>
      )}
      <style dangerouslySetInnerHTML={{ __html: `
        .cursor-block .terminal-char.cursor { background: var(--terminal-green); color: black; }
        .cursor-underline .terminal-char.cursor { border-bottom: 2px solid var(--terminal-green); }
        .cursor-bar .terminal-char.cursor { border-left: 2px solid var(--terminal-green); }
        
        @keyframes blink { 50% { opacity: 0; } }
        .blink-normal { animation: blink 1s step-end infinite; }
        .blink-fast { animation: blink 0.5s step-end infinite; }
        
        .status-overlay {
          position: absolute;
          top: 50%; left: 50%;
          transform: translate(-50%, -50%);
          background: rgba(0,0,0,0.8);
          padding: 10px 20px;
          border-radius: 8px;
          border: 1px solid var(--border-color);
          color: var(--text-muted);
        }
      `}} />
    </div>
  );
};

export default Terminal;
