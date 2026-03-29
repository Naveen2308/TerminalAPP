from winpty import PTY
import time

pty = PTY(80, 24)
pty.spawn("cmd.exe")
print("Waiting...")
for i in range(5):
    time.sleep(1)
    data = pty.read(False)
    print(f"Loop {i}: {len(data)} chars")
    if data:
        print(f"Data: {repr(data[:50])}...")
