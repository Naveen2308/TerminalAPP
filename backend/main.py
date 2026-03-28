from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
import asyncio
import json
from terminal import TerminalManager

app = FastAPI()

# Enable CORS for frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.websocket("/terminal")
async def terminal_websocket(websocket: WebSocket):
    await websocket.accept()
    terminal = TerminalManager(rows=24, cols=80)
    terminal.start()

    async def read_from_pty():
        try:
            while True:
                if terminal.read():
                    # If data read, send current screen state
                    await websocket.send_json(terminal.get_buffer())
                await asyncio.sleep(0.01)
        except Exception as e:
            print(f"Error in read_from_pty: {e}")

    async def receive_from_client():
        try:
            while True:
                data = await websocket.receive_text()
                message = json.loads(data)
                
                if message["type"] == "input":
                    terminal.write(message["data"])
                elif message["type"] == "resize":
                    terminal.set_size(message["rows"], message["cols"])
                    await websocket.send_json(terminal.get_buffer())
        except WebSocketDisconnect:
            print("Client disconnected")
        except Exception as e:
            print(f"Error in receive_from_client: {e}")

    # Initial screen state
    await websocket.send_json(terminal.get_buffer())

    try:
        # Run both tasks concurrently
        await asyncio.gather(read_from_pty(), receive_from_client())
    finally:
        terminal.stop()

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
