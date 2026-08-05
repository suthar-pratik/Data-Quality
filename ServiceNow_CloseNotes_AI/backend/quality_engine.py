import os
import yaml
from models import LLMResponse

class QualityEngine:
    def __init__(self, config_path="config/config.yaml"):
        base_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
        cfg_path = os.path.join(base_dir, config_path)
        with open(cfg_path, "r") as f:
            self.config = yaml.safe_load(f)
        self.weights = self.config['scoring']['weights']

    def calculate_hybrid_score(self, close_notes: str, llm_response: LLMResponse) -> int:
        # Rule-based: Template Compliance (20 points max)
        template_score = 0
        if "1. Analysis" in close_notes or "Root Cause" in close_notes:
            template_score += 5
        if "2. Resolution" in close_notes or "Flow State" in close_notes:
            template_score += 5
        if "3. Doc Used" in close_notes:
            template_score += 5
        if "4. Related Records" in close_notes:
            template_score += 5
            
        # The LLM gives a quality_score out of 100. We'll assume that includes its own template evaluation.
        # We will blend rule-based (20%) and LLM (80%).
        final_score = template_score + int(llm_response.quality_score * 0.8)
        
        if final_score > 100:
            final_score = 100
        elif final_score < 0:
            final_score = 0
            
        return final_score

    def determine_category(self, score: int) -> str:
        if score >= 90:
            return "Excellent"
        elif score >= 75:
            return "Good"
        elif score >= 50:
            return "Needs Improvement"
        else:
            return "Bad"
