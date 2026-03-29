import os
import subprocess
import logging
import asyncio
from functools import lru_cache
from dotenv import load_dotenv
from typing import Literal
from langchain_core.tools import tool
from langchain.chat_models import init_chat_model
from langgraph.prebuilt import create_react_agent
from terminal import manager as terminal_manager
from deepagents import create_deep_agent

load_dotenv()
logger = logging.getLogger("AGENT")

# --- Custom Tools ---

@tool
async def execute_command(command: str) -> str:
    """Execute a shell command inside the terminal window and show it live in the UI."""
    logger.info(f"Tool Call: execute_command(command='{command}')")
    try:
        # 1. Type the command char-by-char for the "live" effect in the UI
        for char in command:
            terminal_manager.write(char)
            await asyncio.sleep(0.015) # Fast typing simulation
            
        # 2. Press Enter
        terminal_manager.write("\r") # Windows uses \r or \r\n
        
        # 3. Wait for the command to execute and the buffer to update
        # We use asyncio.sleep so the event loop can still stream the output
        await asyncio.sleep(2.0) 
        
        # 4. Read the terminal screen buffer to get the output
        buffer = terminal_manager.get_buffer()
        screen_text = "\n".join(buffer["screen"])
        
        logger.info(f"Command executed live in UI. Final buffer captured.")
        return f"Command executed in terminal UI. Current screen output:\n{screen_text}"
    except Exception as e:
        logger.error(f"Error executing command in UI: {str(e)}")
        return f"Error executing command: {str(e)}"

@tool
def read_workspace_file(file_path: str) -> str:
    """Read the content of a file at the given path in the current workspace."""
    logger.info(f"Tool Call: read_workspace_file(file_path='{file_path}')")
    try:
        with open(file_path, 'r', encoding='utf-8') as f:
            content = f.read()
            logger.info(f"File read successful. Length: {len(content)} chars.")
            return content
    except Exception as e:
        logger.error(f"Error reading file: {str(e)}")
        return f"Error reading file: {str(e)}"

@tool
def list_workspace_files(directory: str = ".") -> str:
    """List files and directories in the specified path within the workspace."""
    logger.info(f"Tool Call: list_workspace_files(directory='{directory}')")
    try:
        items = os.listdir(directory)
        logger.info(f"Found {len(items)} items in {directory}.")
        return "\n".join(items) or "Directory is empty."
    except Exception as e:
        logger.error(f"Error listing files: {str(e)}")
        return f"Error listing files: {str(e)}"

custom_tools = [execute_command, read_workspace_file, list_workspace_files]

# --- Agent Factory ---

@lru_cache(maxsize=10)
def get_agent(model_id: str, provider: str, mode: Literal["plan", "ask"]):
    """
    Dynamically creates an agent based on the requested provider, model, and mode.
    Caches the agents to avoid repeated initialization overhead.
    """
    logger.info(f"Factory: Creating/Retrieving '{mode}' agent for {provider}/{model_id}")
    model = init_chat_model(model_id, model_provider=provider)
    
    if mode == "plan":
        logger.info("Initializing Deep Agent (Autonomous Planning mode)")
        return create_deep_agent(
            model=model,
            tools=custom_tools,
            system_prompt="You are an autonomous assistant in a terminal. Plan your steps before acting."
        )
    else:
        logger.info("Initializing ReAct Agent (Direct Task mode)")
        return create_react_agent(
            model=model,
            tools=custom_tools,
            prompt="You are a direct terminal assistant. Execute tools immediately as needed."
        )
