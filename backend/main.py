import os
import logging
from dotenv import set_key
from fastapi import FastAPI, WebSocket, WebSocketDisconnect, Request
from fastapi.middleware.cors import CORSMiddleware
import asyncio
import json
import uvicorn
from terminal import manager as terminal_manager
from agent import get_agent
from langchain_core.messages import HumanMessage, AIMessage, SystemMessage

from contextlib import asynccontextmanager
import threading

# --- Logging Setup ---
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - [%(name)s] - %(levelname)s - %(message)s',
    datefmt='%H:%M:%S'
)
logger = logging.getLogger("BACKEND")

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Start the shared terminal manager in a background thread
    def start_bg():
        try:
            logger.info("Lifespan: Starting terminal manager in background thread...")
            terminal_manager.start()
            logger.info("Lifespan: Terminal manager started successfully.")
        except Exception as e:
            logger.error(f"Lifespan: Failed to start terminal manager: {e}")

    thread = threading.Thread(target=start_bg, daemon=True)
    thread.start()
    
    yield
    
    # Shutdown logic
    logger.info("Lifespan: Stopping terminal manager...")
    terminal_manager.stop()

app = FastAPI(lifespan=lifespan)

# Enable CORS for frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configuration mapping
PROVIDER_ENV_MAP = {
    "openai": "OPENAI_API_KEY",
    "anthropic": "ANTHROPIC_API_KEY",
    "google_genai": "GOOGLE_API_KEY",
    "groq": "GROQ_API_KEY",
    "mistralai": "MISTRAL_API_KEY",
    "deepseek": "DEEPSEEK_API_KEY"
}

# In-memory session store for chat history
chat_sessions = {}

@app.on_event("shutdown")
def shutdown_event():
    logger.info("Stopping terminal manager...")
    terminal_manager.stop()

@app.get("/api/keys-status")
async def get_keys_status():
    """
    Check which provider API keys are configured in the environment.
    Only returns boolean presence, never the actual keys.
    """
    return {key: bool(os.getenv(env_var)) for key, env_var in PROVIDER_ENV_MAP.items()}

@app.post("/api/save-key")
async def save_key(request: Request):
    """
    Save an API key for a specific provider to the local .env file.
    """
    data = await request.json()
    provider = data.get("provider")
    key_value = data.get("key")
    
    if provider in PROVIDER_ENV_MAP:
        env_var = PROVIDER_ENV_MAP[provider]
        env_path = os.path.join(os.getcwd(), ".env")
        
        # Ensure the .env file exists or use set_key which handles it
        set_key(env_path, env_var, key_value)
        
        # Update current process environment so the agent can use it immediately
        os.environ[env_var] = key_value
        
        return {"status": "success", "message": f"Key for {provider} saved successfully."}
    
    return {"status": "error", "message": "Invalid provider"}

@app.websocket("/terminal")
async def terminal_websocket(websocket: WebSocket):
    logger.info("RECEIVED Terminal WebSocket handshake request")
    await websocket.accept()
    logger.info("Terminal WebSocket connection established.")

    async def read_from_pty():
        try:
            while True:
                if terminal_manager.read():
                    await websocket.send_json(terminal_manager.get_buffer())
                await asyncio.sleep(0.01)
        except Exception as e:
            logger.error(f"Error in read_from_pty: {e}")

    async def receive_from_client():
        try:
            while True:
                data = await websocket.receive_text()
                message = json.loads(data)
                
                if message["type"] == "input":
                    terminal_manager.write(message["data"])
                elif message["type"] == "resize":
                    terminal_manager.set_size(message["rows"], message["cols"])
                    await websocket.send_json(terminal_manager.get_buffer())
        except WebSocketDisconnect:
            logger.info("Terminal client disconnected")
        except Exception as e:
            logger.error(f"Error in receive_from_client: {e}")

    # Send initial terminal state
    await websocket.send_json(terminal_manager.get_buffer())

    try:
        await asyncio.gather(read_from_pty(), receive_from_client())
    except Exception as e:
        logger.error(f"Terminal WebSocket task failed: {e}")

@app.websocket("/chat")
async def chat_websocket(websocket: WebSocket):
    await websocket.accept()
    logger.info("Chat WebSocket connection established.")
    
    session_id = None
    
    try:
        while True:
            data = await websocket.receive_text()
            message = json.loads(data)
            
            if message["type"] == "message":
                user_text = message["text"]
                session_id = message.get("sessionId", "default")
                provider = message.get("provider", "openai")
                model_id = message.get("model", "gpt-4o")
                mode = message.get("mode", "plan")
                
                logger.info(f"Received message from session {session_id}: '{user_text[:50]}...'")
                logger.info(f"Config: provider={provider}, model={model_id}, mode={mode}")
                
                if session_id not in chat_sessions:
                    chat_sessions[session_id] = [
                        SystemMessage(content="You are a helpful AI assistant integrated into a Terminal application.")
                    ]
                
                # Dynamically get the agent based on user selection
                logger.info("Retrieving agent from factory...")
                agent = get_agent(model_id, provider, mode)
                
                initial_state = {"messages": chat_sessions[session_id] + [HumanMessage(content=user_text)]}
                
                logger.info(f"Starting AI stream in '{mode}' mode...")
                combined_response = ""
                # Stream the response from the selected agent
                async for event in agent.astream(initial_state, stream_mode="updates"):
                    # Event is usually {node_name: state_updates_dict}
                    for node, data_chunk in event.items():
                        # data_chunk can sometimes be a special Metadata/Overwrite object in some graph versions
                        if not isinstance(data_chunk, dict):
                            logger.debug(f"Skipping non-dict data_chunk from node '{node}': {type(data_chunk)}")
                            continue
                            
                        if "messages" in data_chunk:
                            messages = data_chunk["messages"]
                            if not isinstance(messages, list) or len(messages) == 0:
                                continue
                                
                            ai_msg = messages[-1]
                            # Only stream the real AIMessages back to the UI
                            if isinstance(ai_msg, AIMessage) and not ai_msg.tool_calls:
                                combined_response = ai_msg.content
                                await websocket.send_json({
                                    "type": "ai_response",
                                    "text": combined_response,
                                    "sessionId": session_id
                                })
                        
                logger.info(f"AI response completed. Length: {len(combined_response)} chars.")
                # Update session history
                chat_sessions[session_id].append(HumanMessage(content=user_text))
                chat_sessions[session_id].append(AIMessage(content=combined_response))

    except WebSocketDisconnect:
        logger.info(f"Chat WebSocket disconnected for session: {session_id}")
    except Exception as e:
        logger.error(f"Chat error in session {session_id}: {str(e)}", exc_info=True)
        await websocket.send_json({"type": "error", "message": str(e)})

if __name__ == "__main__":
    import uvicorn
    logger.info("Starting Backend Server on port 8000...")
    uvicorn.run(app, host="0.0.0.0", port=8000)
