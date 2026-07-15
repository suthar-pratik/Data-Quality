import json
import requests
import yaml
import os

base_dir = os.path.dirname(os.path.abspath("backend"))
cfg_path = os.path.join(base_dir, "config/config.yaml")

with open(cfg_path, "r") as f:
    config = yaml.safe_load(f)

prompt_path = os.path.join(base_dir, "prompts/close_notes_quality_prompt.txt")
with open(prompt_path, "r") as f:
    system_prompt = f.read()

prompt = "Incident Number: INC0000001\n\nClose Notes:\n1. Analysis/Root Cause:\nSystem crashed.\n2. Resolution:\nRestarted.\n\nEvaluate the quality of these close notes."

payload = {
    "model": config['llm']['model'],
    "messages": [
        {"role": "system", "content": system_prompt},
        {"role": "user", "content": prompt}
    ],
    "format": "json",
    "stream": False
}

try:
    response = requests.post(f"{config['llm']['host']}/api/chat", json=payload, timeout=60)
    result = response.json()
    content = result.get('message', {}).get('content', '{}')
    print("--- RAW CONTENT ---")
    print(content)
    print("-------------------")
    parsed_json = json.loads(content)
    print("Parsed JSON successfully:", parsed_json)
except Exception as e:
    print(f"Error: {e}")
