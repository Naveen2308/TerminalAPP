import os
import pyte
import asyncio
import signal
import platform
from platformdirs import user_data_dir

# Conditionally import platform-specific modules
if platform.system() == 'Windows':
    from winpty import PTY
    is_windows = True
else:
    import pty
    import fcntl
    import termios
    import struct
    is_windows = False

# Setup AppData directory for TerminalApp
APP_NAME = "AntigravityTerminal"
DATA_DIR = user_data_dir(APP_NAME)
os.makedirs(DATA_DIR, exist_ok=True)
HISTORY_FILE = os.path.join(DATA_DIR, "history.log")

class TerminalManager:
    def __init__(self, rows=24, cols=80):
        self.rows = rows
        self.cols = cols
        self.screen = pyte.Screen(cols, rows)
        self.stream = pyte.Stream(self.screen)
        self.pty = None
        self.pid = None
        self.fd = None

    def start(self, shell=None):
        if is_windows:
            if shell is None:
                shell = "powershell.exe"
            print(f"DEBUG: Attempting to spawn PTY with shell: {shell}", flush=True)
            self.pty = PTY(self.cols, self.rows)
            self.pty.spawn(shell)
            print(f"DEBUG: Windows PTY spawned successfully", flush=True)
        else:
            if shell is None:
                shell = "/bin/bash"
            pid, fd = pty.fork()
            if pid == 0:  # Child process
                os.environ["TERM"] = "linux"
                os.execl(shell, shell)
            else:  # Parent process
                self.pid = pid
                self.fd = fd
                # Set non-blocking
                fl = fcntl.fcntl(fd, fcntl.F_GETFL)
                fcntl.fcntl(fd, fcntl.F_SETFL, fl | os.O_NONBLOCK)
                self.set_size(self.rows, self.cols)

    def set_size(self, rows, cols):
        self.rows = rows
        self.cols = cols
        self.screen.resize(rows, cols)
        if is_windows:
            if self.pty:
                self.pty.set_size(cols, rows)
        else:
            if self.fd:
                # Set terminal window size
                winsize = struct.pack("HHHH", rows, cols, 0, 0)
                fcntl.ioctl(self.fd, termios.TIOCSWINSZ, winsize)

    def _log_to_history(self, data):
        try:
            with open(HISTORY_FILE, "a", encoding="utf-8") as f:
                f.write(data)
        except Exception:
            pass

    def read(self):
        try:
            if is_windows:
                if self.pty:
                    # pywinpty 3.x's read(blocking=False) returns a string
                    data = self.pty.read(False) 
                    if data:
                        print(f"DEBUG: Read data: {repr(data[:50])}", flush=True)
                        self.stream.feed(data)
                        self._log_to_history(data)
                        return True
                    # else:
                    #     print("DEBUG: Read returned empty", flush=True)
            else:
                data = os.read(self.fd, 4096)
                if data:
                    self.stream.feed(data.decode("utf-8", errors="ignore"))
                    self._log_to_history(data.decode("utf-8", errors="ignore"))
                    return True
        except (BlockingIOError, EOFError):
            pass
        except Exception as e:
            print(f"DEBUG: Read error: {e}", flush=True)
            return False
        return False

    def write(self, data):
        if is_windows:
            if self.pty:
                self.pty.write(data)
        else:
            if self.fd:
                os.write(self.fd, data.encode("utf-8"))

    def get_buffer(self):
        # pyte.Screen.display returns a list of strings
        return {
            "screen": [line for line in self.screen.display],
            "cursor": {"x": self.screen.cursor.x, "y": self.screen.cursor.y}
        }

    def stop(self):
        if is_windows:
            if self.pty:
                # winpty.PTY handles cleanup on deletion; no explicit close() exists
                self.pty = None 
        else:
            if self.pid:
                try:
                    os.kill(self.pid, signal.SIGTERM)
                except OSError:
                    pass
                os.close(self.fd)

# Global singleton instance
manager = TerminalManager(rows=24, cols=80)
