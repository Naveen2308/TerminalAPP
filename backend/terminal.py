import os
import pty
import fcntl
import termios
import struct
import pyte
import asyncio
import signal
from platformdirs import user_data_dir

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
        self.fd = None
        self.pid = None

    def start(self, shell="/bin/bash"):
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
        # Set terminal window size
        winsize = struct.pack("HHHH", rows, cols, 0, 0)
        fcntl.ioctl(self.fd, termios.TIOCSWINSZ, winsize)

    def _log_to_history(self, data):
        try:
            with open(HISTORY_FILE, "a", encoding="utf-8") as f:
                f.write(data)
        except Exception:
            pass

    async def read_from_pty(self):
        if self.fd is None:
            return
        
        while True:
            try:
                # Use a small wait to prevent blocking the event loop entirely
                await asyncio.sleep(0.01)
                data = os.read(self.fd, 4096).decode('utf-8', errors='ignore')
                if data:
                    self.stream.feed(data)
                    self._log_to_history(data)
            except (OSError, UnicodeDecodeError):
                break

    def read(self):
        try:
            data = os.read(self.fd, 1024)
            if data:
                self.stream.feed(data.decode("utf-8", errors="ignore"))
                return True
        except BlockingIOError:
            pass
        except OSError:
            return False
        return False

    def write(self, data):
        if self.fd:
            os.write(self.fd, data.encode("utf-8"))

    def get_buffer(self):
        # pyte.Screen.display returns a list of strings
        return {
            "screen": [line for line in self.screen.display],
            "cursor": {"x": self.screen.cursor.x, "y": self.screen.cursor.y}
        }

    def stop(self):
        if self.pid:
            try:
                os.kill(self.pid, signal.SIGTERM)
            except OSError:
                pass
            os.close(self.fd)
