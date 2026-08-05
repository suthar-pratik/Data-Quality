from llm_service import LLMService
from quality_engine import QualityEngine
from models import IncidentRecord, LLMResponse

class IncidentClassifier:
    def __init__(self):
        self.llm_service = LLMService()
        self.quality_engine = QualityEngine()

    def evaluate_incident(self, incident: IncidentRecord) -> dict:
        # Handle empty/whitespace close notes as Not Filled
        if not incident.close_notes or not incident.close_notes.strip():
            return {
                "incident_number": incident.inc_number,
                "resolved_by": incident.resolved_by,
                "assignment_group": incident.assignment_group,
                "priority": incident.priority,
                "description": incident.description,
                "root_cause": incident.root_cause,
                "close_notes": incident.close_notes,
                "zone": incident.zone,
                "original_category": "Not Filled",
                "final_category": "Not Filled",
                "confidence_score": 100,
                "quality_score": 0,
                "missing_sections": ["Analysis/Root Cause", "Resolution/Flow State", "Doc Used", "Related Records"],
                "reason": ["Close Notes is empty or whitespace"],
                "recommended_close_notes": ""
            }

        llm_response = self.llm_service.evaluate_close_notes(incident.inc_number, incident.close_notes)
        final_score = self.quality_engine.calculate_hybrid_score(incident.close_notes, llm_response)
        
        # Override category based on strict score thresholds
        final_category = self.quality_engine.determine_category(final_score)
        
        # Simplify categories for the dashboard (Excellent -> Good)
        dashboard_category = final_category
        if dashboard_category == "Excellent":
            dashboard_category = "Good"
            
        return {
            "incident_number": incident.inc_number,
            "resolved_by": incident.resolved_by,
            "assignment_group": incident.assignment_group,
            "priority": incident.priority,
            "description": incident.description,
            "root_cause": incident.root_cause,
            "close_notes": incident.close_notes,
            "zone": incident.zone,
            "original_category": llm_response.category,
            "final_category": dashboard_category,
            "confidence_score": llm_response.confidence_score,
            "quality_score": final_score,
            "missing_sections": llm_response.missing_sections,
            "reason": llm_response.reason,
            "recommended_close_notes": llm_response.recommended_close_notes
        }

