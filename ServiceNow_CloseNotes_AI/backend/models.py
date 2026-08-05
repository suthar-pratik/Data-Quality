from pydantic import BaseModel, Field
from typing import List, Optional

class LLMResponse(BaseModel):
    incident_number: str
    category: str
    confidence_score: int
    quality_score: int
    recommended_close_notes: str=""
    missing_sections: List[str] = Field(default_factory=list)
    reason: List[str] = Field(default_factory=list)

class IncidentRecord(BaseModel):
    inc_number: str
    opened_date: Optional[str] = None
    closed_date: Optional[str] = None
    assignment_group: str
    resolved_by: str
    environment: Optional[str] = None
    priority: str
    description: Optional[str] = None
    root_cause: Optional[str] = None
    close_notes: str
    actual_category: Optional[str] = None
    zone: Optional[str] = ""

