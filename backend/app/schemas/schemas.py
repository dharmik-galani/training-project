from datetime import datetime
from typing import Any, Dict, List, Optional
from pydantic import BaseModel, EmailStr, Field


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: Dict[str, Any]


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=6)


class RegisterRequest(BaseModel):
    email: EmailStr
    full_name: str = Field(min_length=2, max_length=160)
    password: str = Field(min_length=6, max_length=128)
    role_slug: str = "statistical_officer"
    department_id: Optional[int] = None
    designation_id: Optional[int] = None


class ForgotPasswordRequest(BaseModel):
    email: EmailStr


class ResetPasswordRequest(BaseModel):
    token: str
    new_password: str = Field(min_length=6, max_length=128)


class IGOTSSOCallbackRequest(BaseModel):
    demo_email: EmailStr


class ProfileUpdateRequest(BaseModel):
    full_name: Optional[str] = None
    department_id: Optional[int] = None
    designation_id: Optional[int] = None
    employee_id: Optional[str] = None
    organization: Optional[str] = None
    experience_years: Optional[float] = Field(default=None, ge=0, le=60)
    educational_background: Optional[str] = None
    technical_skills: Optional[List[str]] = None
    previous_training: Optional[List[str]] = None
    completed_courses_text: Optional[List[str]] = None
    certifications: Optional[List[str]] = None
    areas_of_interest: Optional[List[str]] = None
    learning_preferences: Optional[Dict[str, Any]] = None


class AssessmentQuestionCreate(BaseModel):
    question_type: str = "single_mcq"
    prompt: str
    options: List[str] = Field(default_factory=list)
    correct_answer: Any
    explanation: str = ""
    hint: str = ""
    difficulty: str = "Intermediate"
    topic: str = "General"
    competency_id: Optional[int] = None
    marks: float = 1.0
    source_reference: Optional[str] = None
    needs_review: bool = False
    review_flag_reason: Optional[str] = None


class AssessmentCreateRequest(BaseModel):
    title: str = Field(min_length=3, max_length=220)
    description: str = ""
    category: str
    difficulty: str = "Intermediate"
    duration_minutes: int = Field(default=20, ge=1, le=180)
    is_timed: bool = True
    negative_marking: bool = False
    negative_mark_value: float = 0.25
    randomize_questions: bool = False
    questions: List[AssessmentQuestionCreate] = Field(default_factory=list)


class AssessmentSubmitAnswer(BaseModel):
    question_id: int
    selected_answer: Any


class AssessmentSubmitRequest(BaseModel):
    answers: List[AssessmentSubmitAnswer]
    is_re_evaluation: bool = False


class RequiredCompetencyUpdate(BaseModel):
    designation_id: int
    competency_id: int
    required_level: float = Field(ge=0, le=100)
    priority: str = "Medium"
    recommended_action: str = ""
    is_official_standard: bool = False


class EnrollmentCreateRequest(BaseModel):
    course_id: int
    status: str = "in_progress"
    is_in_plan: bool = True


class EnrollmentProgressUpdate(BaseModel):
    progress_percent: float = Field(ge=0, le=100)
    current_module: Optional[str] = None
    status: Optional[str] = None


class GenerateAssessmentRequest(BaseModel):
    document_id: int
    title: Optional[str] = None
    num_questions: int = Field(default=6, ge=2, le=20)
    difficulty: str = "Intermediate"
    topic: Optional[str] = None
    question_types: List[str] = Field(default_factory=lambda: ["single_mcq", "true_false", "scenario"])
    marks_per_question: float = 2.0
    duration_minutes: int = 15
    randomize_questions: bool = False
    negative_marking: bool = False
    negative_mark_value: float = 0.25


class AssessmentReviewUpdateRequest(BaseModel):
    title: Optional[str] = None
    status: Optional[str] = None  # draft, pending_review, published
    questions: Optional[List[Dict[str, Any]]] = None


class MentorChatRequest(BaseModel):
    conversation_id: Optional[int] = None
    message: str = Field(min_length=1, max_length=4000)


class MentorFeedbackRequest(BaseModel):
    message_id: int
    feedback: str = Field(pattern="^(up|down)$")
    feedback_note: Optional[str] = None


class CourseCreateRequest(BaseModel):
    code: str
    title: str
    provider: str = "Internal"
    description: str = ""
    skill_category: str
    competency_id: Optional[int] = None
    difficulty: str = "Intermediate"
    duration_hours: float = 8.0
    weeks: int = 3
    external_url: str = "https://igotkarmayogi.gov.in"
    learning_objectives: List[str] = Field(default_factory=list)
    modules: List[str] = Field(default_factory=list)


class UserAdminUpdateRequest(BaseModel):
    role_slug: Optional[str] = None
    department_id: Optional[int] = None
    designation_id: Optional[int] = None
    is_active: Optional[bool] = None


class IntegrationUpdateRequest(BaseModel):
    mode: str
    endpoint_url: str = ""
    is_enabled: bool = True
    config_json: Dict[str, Any] = Field(default_factory=dict)

