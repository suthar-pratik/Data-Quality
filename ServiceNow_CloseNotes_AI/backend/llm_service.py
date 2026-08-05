import json
import logging
import requests
import yaml
import os
from models import LLMResponse
from pydantic import ValidationError

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

class LLMService:
    def __init__(self, config_path="config/config.yaml"):
        # Handle relative pathing from different entry points
        base_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
        cfg_path = os.path.join(base_dir, config_path)
        
        with open(cfg_path, "r") as f:
            self.config = yaml.safe_load(f)
        self.model = self.config['llm']['model']
        self.host = self.config['llm']['host']
        
        prompt_path = os.path.join(base_dir, "prompts/close_notes_quality_prompt.txt")
        with open(prompt_path, "r") as f:
            self.system_prompt = f.read()

    def evaluate_close_notes(self, incident_number: str, close_notes: str) -> LLMResponse:
        prompt =  f"""Incident Number: {incident_number}
                    Original Engineer Close Notes:
                    {close_notes}

                    Task:
                    1. Evaluate the quality of the engineer close notes.
                    2. Generate a NEW improved close note.
                    3. Do NOT repeat the original engineer close notes.
                    4. The recommended_close_notes field must contain only the improved version.
        """
        
        payload = {
                "model": self.model,
                "messages": [
                    {
                        "role": "system",
                        "content": self.system_prompt
                    },
                    {
                        "role": "user",
                        "content": prompt
                    }
                ],
                "format": "json",
                "keep_alive": "30m",
                "options": {
                    "temperature": 0.1
                },
                "stream": False
            }
        
        try:
            response = requests.post(f"{self.host}/api/chat", json=payload, timeout=60)
            response.raise_for_status()
            result = response.json()

            content = result.get('message', {}).get('content', '{}')

            # Remove accidental copy of original close notes from AI response
            if close_notes.strip() in content:
                content = content.replace(close_notes.strip(), "").strip()
            
            # Robustly extract JSON if LLM returns markdown or trailing text
            import re
            json_match = re.search(r'\{.*\}', content, re.DOTALL)
            if json_match:
                content = json_match.group(0)
                
            parsed_json = json.loads(content)
            if not parsed_json.get("recommended_close_notes"):

                logger.warning(
                    "AI response missing recommended_close_notes. Retrying..."
                )

                retry_payload = {
                    "model": self.model,
                    "messages": [
                        {
                            "role": "system",
                            "content": self.system_prompt
                        },
                        {
                            "role": "user",
                            "content": f"""
            The previous AI response was invalid because recommended_close_notes was missing.

            Generate ONLY JSON.

            You MUST include ALL fields:

            {{
            "incident_number": "{incident_number}",
            "category": "Good|Bad|Needs Improvement",
            "confidence_score": 0,
            "quality_score": 0,
            "missing_sections": [],
            "reason": [],
            "recommended_close_notes": ""
            }}

            IMPORTANT:

            recommended_close_notes MUST follow exactly this format:

            Analysis/Root Cause:
            <technical explanation>

            Resolution/Flow State:
            <actions performed and validation>

            Doc Used:
            <KB or documentation reference>

            Related Records:
            <INC, PRB, CHG, RITM references>

            Original Close Notes:
            {close_notes}

            Do not copy the original close notes.
            Rewrite them professionally.
            Do not omit any field.
            """
                        }
                    ],
                    "format": "json",
                    "options": {
                        "temperature": 0.1
                    },
                    "stream": False
                }


                retry_response = requests.post(
                    f"{self.host}/api/chat",
                    json=retry_payload,
                    timeout=300
                )

                retry_response.raise_for_status()

                retry_result = retry_response.json()

                retry_content = retry_result["message"]["content"]

                # Extract JSON from retry response also
                retry_match = re.search(
                    r'\{.*\}',
                    retry_content,
                    re.DOTALL
                )

                if retry_match:
                    retry_content = retry_match.group(0)

                parsed_json = json.loads(retry_content)

                if not parsed_json.get("recommended_close_notes"):
                    raise ValueError(
                        "AI failed to generate recommended_close_notes after retry"
                    )
            return LLMResponse(**parsed_json)
            
        #except requests.exceptions.RequestException as e:
        #    logger.error(f"Error calling Ollama API: {str(e)}")
        #   return self._get_fallback_response(incident_number)
        #except (json.JSONDecodeError, ValidationError) as e:
        #    logger.error(f"Error parsing LLM response: {str(e)}")
        #    return self._get_fallback_response(incident_number)
        except Exception as e:
            logger.exception(f"LLM evaluation failed: {e}")
            return self._get_fallback_response(incident_number) 
            
    def _get_fallback_response(self, incident_number: str) -> LLMResponse:
        return LLMResponse(
            incident_number=incident_number,
            category="Needs Improvement",
            confidence_score=0,
            quality_score=50,
            missing_sections=[],
            reason=["Failed to evaluate using LLM."],
            recommended_close_notes="System unavailable. Please review manually."
        )
