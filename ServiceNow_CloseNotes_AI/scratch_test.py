import sys
import os

# Add the backend to the path
sys.path.append(os.path.abspath("backend"))
from backend.llm_service import LLMService

try:
    svc = LLMService(config_path="config/config.yaml")
    print("Testing LLMService...")
    res = svc.evaluate_close_notes("INC0000001", "1. Analysis/Root Cause:\nSystem crashed.\n2. Resolution:\nRestarted.")
    print("Response:")
    print(res)
except Exception as e:
    print(f"Error: {e}")
