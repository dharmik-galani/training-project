from datetime import datetime, timezone
from sqlalchemy import (
    Boolean,
    Column,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    JSON,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.orm import relationship
from app.core.database import Base


def utcnow():
    return datetime.now(timezone.utc)


class Role(Base):
    __tablename__ = "roles"

    id = Column(Integer, primary_key=True, index=True)
    slug = Column(String(64), unique=True, nullable=False, index=True)
    name = Column(String(128), nullable=False)
    description = Column(Text, default="")
    permissions = Column(JSON, default=list)

    users = relationship("User", back_populates="role")


class Department(Base):
    __tablename__ = "departments"

    id = Column(Integer, primary_key=True, index=True)
    code = Column(String(32), unique=True, nullable=False, index=True)
    name = Column(String(200), nullable=False)
    ministry = Column(String(200), default="Ministry of Statistics and Programme Implementation (Demo)")
    description = Column(Text, default="")
    created_at = Column(DateTime(timezone=True), default=utcnow)

    users = relationship("User", back_populates="department")


class Designation(Base):
    __tablename__ = "designations"

    id = Column(Integer, primary_key=True, index=True)
    code = Column(String(64), unique=True, nullable=False, index=True)
    title = Column(String(160), nullable=False)
    level_rank = Column(Integer, default=1)
    description = Column(Text, default="")

    users = relationship("User", back_populates="designation")
    required_competencies = relationship("RequiredCompetency", back_populates="designation")


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String(255), unique=True, nullable=False, index=True)
    full_name = Column(String(160), nullable=False)
    hashed_password = Column(String(255), nullable=False)
    role_id = Column(Integer, ForeignKey("roles.id"), nullable=False)
    department_id = Column(Integer, ForeignKey("departments.id"), nullable=True)
    designation_id = Column(Integer, ForeignKey("designations.id"), nullable=True)
    sso_provider = Column(String(64), default="local")
    sso_subject = Column(String(255), nullable=True)
    is_demo_account = Column(Boolean, default=False)
    is_active = Column(Boolean, default=True)
    reset_token = Column(String(255), nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow)
    last_login_at = Column(DateTime(timezone=True), nullable=True)

    role = relationship("Role", back_populates="users")
    department = relationship("Department", back_populates="users")
    designation = relationship("Designation", back_populates="users")
    profile = relationship("ProfessionalProfile", back_populates="user", uselist=False, cascade="all, delete-orphan")


class ProfessionalProfile(Base):
    __tablename__ = "professional_profiles"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), unique=True, nullable=False)
    employee_id = Column(String(64), default="")
    organization = Column(String(200), default="National Statistical System (Demo)")
    experience_years = Column(Float, default=0.0)
    educational_background = Column(String(300), default="")
    technical_skills = Column(JSON, default=list)
    previous_training = Column(JSON, default=list)
    completed_courses_text = Column(JSON, default=list)
    certifications = Column(JSON, default=list)
    areas_of_interest = Column(JSON, default=list)
    learning_preferences = Column(JSON, default=dict)
    learning_streak_days = Column(Integer, default=0)
    learning_hours = Column(Float, default=0.0)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow)

    user = relationship("User", back_populates="profile")


class Competency(Base):
    __tablename__ = "competencies"

    id = Column(Integer, primary_key=True, index=True)
    code = Column(String(64), unique=True, nullable=False, index=True)
    name = Column(String(160), nullable=False)
    category = Column(String(128), nullable=False, index=True)
    description = Column(Text, default="")
    sub_skills = Column(JSON, default=list)
    created_at = Column(DateTime(timezone=True), default=utcnow)


class RequiredCompetency(Base):
    __tablename__ = "required_competencies"
    __table_args__ = (
        UniqueConstraint("designation_id", "competency_id", name="uq_designation_competency"),
    )

    id = Column(Integer, primary_key=True, index=True)
    designation_id = Column(Integer, ForeignKey("designations.id"), nullable=False)
    competency_id = Column(Integer, ForeignKey("competencies.id"), nullable=False)
    required_level = Column(Float, nullable=False, default=75.0)
    priority = Column(String(32), default="Medium")
    recommended_action = Column(Text, default="")
    is_official_standard = Column(Boolean, default=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow)

    designation = relationship("Designation", back_populates="required_competencies")
    competency = relationship("Competency")


class Assessment(Base):
    __tablename__ = "assessments"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(220), nullable=False)
    description = Column(Text, default="")
    category = Column(String(128), nullable=False)
    difficulty = Column(String(32), default="Intermediate")
    duration_minutes = Column(Integer, default=20)
    is_timed = Column(Boolean, default=True)
    negative_marking = Column(Boolean, default=False)
    negative_mark_value = Column(Float, default=0.25)
    randomize_questions = Column(Boolean, default=False)
    status = Column(String(32), default="published")  # draft, pending_review, published
    is_ai_generated = Column(Boolean, default=False)
    source_document_id = Column(Integer, ForeignKey("uploaded_documents.id"), nullable=True)
    created_by_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    reviewed_by_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    reviewed_at = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow)

    questions = relationship("AssessmentQuestion", back_populates="assessment", cascade="all, delete-orphan")


class AssessmentQuestion(Base):
    __tablename__ = "assessment_questions"

    id = Column(Integer, primary_key=True, index=True)
    assessment_id = Column(Integer, ForeignKey("assessments.id"), nullable=False, index=True)
    question_type = Column(String(32), default="single_mcq")  # single_mcq, multi_select, true_false, short_answer, scenario
    prompt = Column(Text, nullable=False)
    options = Column(JSON, default=list)
    correct_answer = Column(JSON, nullable=False)
    explanation = Column(Text, default="")
    hint = Column(Text, default="")
    difficulty = Column(String(32), default="Intermediate")
    topic = Column(String(128), default="General")
    competency_id = Column(Integer, ForeignKey("competencies.id"), nullable=True)
    marks = Column(Float, default=1.0)
    source_reference = Column(String(255), nullable=True)
    needs_review = Column(Boolean, default=False)
    review_flag_reason = Column(Text, nullable=True)

    assessment = relationship("Assessment", back_populates="questions")
    competency = relationship("Competency")


class AssessmentAttempt(Base):
    __tablename__ = "assessment_attempts"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    assessment_id = Column(Integer, ForeignKey("assessments.id"), nullable=False, index=True)
    is_re_evaluation = Column(Boolean, default=False)
    started_at = Column(DateTime(timezone=True), default=utcnow)
    submitted_at = Column(DateTime(timezone=True), default=utcnow)
    score_percent = Column(Float, default=0.0)
    total_marks = Column(Float, default=0.0)
    obtained_marks = Column(Float, default=0.0)
    competency_scores = Column(JSON, default=dict)
    is_sample_seed = Column(Boolean, default=False)

    assessment = relationship("Assessment")
    answers = relationship("AssessmentAnswer", back_populates="attempt", cascade="all, delete-orphan")


class AssessmentAnswer(Base):
    __tablename__ = "assessment_answers"

    id = Column(Integer, primary_key=True, index=True)
    attempt_id = Column(Integer, ForeignKey("assessment_attempts.id"), nullable=False, index=True)
    question_id = Column(Integer, ForeignKey("assessment_questions.id"), nullable=False)
    selected_answer = Column(JSON, nullable=True)
    is_correct = Column(Boolean, default=False)
    marks_awarded = Column(Float, default=0.0)

    attempt = relationship("AssessmentAttempt", back_populates="answers")
    question = relationship("AssessmentQuestion")


class SkillGapRecord(Base):
    __tablename__ = "skill_gap_records"
    __table_args__ = (
        UniqueConstraint("user_id", "competency_id", name="uq_user_competency_gap"),
    )

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    competency_id = Column(Integer, ForeignKey("competencies.id"), nullable=False)
    initial_score = Column(Float, nullable=True)
    current_score = Column(Float, nullable=True)
    required_score = Column(Float, nullable=False)
    gap_score = Column(Float, nullable=True)
    priority = Column(String(32), default="Medium")
    data_sufficiency = Column(String(32), default="unassessed")  # assessed, sample_seeded, unassessed
    calculation_explanation = Column(Text, default="")
    last_assessed_at = Column(DateTime(timezone=True), nullable=True)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow)

    competency = relationship("Competency")


class Course(Base):
    __tablename__ = "courses"

    id = Column(Integer, primary_key=True, index=True)
    code = Column(String(64), unique=True, nullable=False, index=True)
    title = Column(String(220), nullable=False)
    provider = Column(String(64), nullable=False)  # iGOT Karmayogi, NSSTA, TPAC, Internal
    description = Column(Text, default="")
    skill_category = Column(String(128), nullable=False)
    competency_id = Column(Integer, ForeignKey("competencies.id"), nullable=True)
    difficulty = Column(String(32), default="Intermediate")
    duration_hours = Column(Float, default=12.0)
    weeks = Column(Integer, default=4)
    rating = Column(Float, default=4.6)
    learning_objectives = Column(JSON, default=list)
    modules = Column(JSON, default=list)
    external_url = Column(String(500), default="https://igotkarmayogi.gov.in")
    is_mock_catalog = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), default=utcnow)

    competency = relationship("Competency")


class CourseEnrollment(Base):
    __tablename__ = "course_enrollments"
    __table_args__ = (
        UniqueConstraint("user_id", "course_id", name="uq_user_course_enrollment"),
    )

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    course_id = Column(Integer, ForeignKey("courses.id"), nullable=False)
    status = Column(String(32), default="in_progress")  # saved, in_progress, completed
    progress_percent = Column(Float, default=0.0)
    current_module = Column(String(200), default="Module 1")
    is_in_plan = Column(Boolean, default=True)
    due_date_label = Column(String(64), default="")
    started_at = Column(DateTime(timezone=True), default=utcnow)
    completed_at = Column(DateTime(timezone=True), nullable=True)

    course = relationship("Course")


class LearningPathway(Base):
    __tablename__ = "learning_pathways"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    title = Column(String(220), nullable=False)
    summary = Column(Text, default="")
    weeks_plan = Column(JSON, default=list)
    created_at = Column(DateTime(timezone=True), default=utcnow)


class Certificate(Base):
    __tablename__ = "certificates"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    course_id = Column(Integer, ForeignKey("courses.id"), nullable=True)
    assessment_attempt_id = Column(Integer, ForeignKey("assessment_attempts.id"), nullable=True)
    title = Column(String(220), nullable=False)
    issuer = Column(String(128), default="ALGOX / iGOT Karmayogi (Demo)")
    certificate_code = Column(String(64), unique=True, nullable=False)
    issued_at = Column(DateTime(timezone=True), default=utcnow)


class UploadedDocument(Base):
    __tablename__ = "uploaded_documents"

    id = Column(Integer, primary_key=True, index=True)
    uploaded_by_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    filename = Column(String(255), nullable=False)
    file_type = Column(String(32), nullable=False)
    file_size_bytes = Column(Integer, default=0)
    storage_path = Column(String(500), nullable=False)
    status = Column(String(32), default="processing")  # processing, ready, failed
    extracted_text = Column(Text, default="")
    extracted_text_preview = Column(Text, default="")
    chunk_count = Column(Integer, default=0)
    error_message = Column(Text, nullable=True)
    is_approved_rag_source = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), default=utcnow)


class DocumentChunk(Base):
    __tablename__ = "document_chunks"

    id = Column(Integer, primary_key=True, index=True)
    document_id = Column(Integer, ForeignKey("uploaded_documents.id"), nullable=False, index=True)
    chunk_index = Column(Integer, nullable=False)
    content = Column(Text, nullable=False)
    metadata_json = Column(JSON, default=dict)
    embedding = Column(JSON, default=list)


class AIConversation(Base):
    __tablename__ = "ai_conversations"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    title = Column(String(220), default="ALGOX AI Mentor Session")
    created_at = Column(DateTime(timezone=True), default=utcnow)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow)

    messages = relationship("AIMessage", back_populates="conversation", cascade="all, delete-orphan")


class AIMessage(Base):
    __tablename__ = "ai_messages"

    id = Column(Integer, primary_key=True, index=True)
    conversation_id = Column(Integer, ForeignKey("ai_conversations.id"), nullable=False, index=True)
    role = Column(String(32), nullable=False)  # user, assistant
    content = Column(Text, nullable=False)
    citations = Column(JSON, default=list)
    recommended_course_ids = Column(JSON, default=list)
    is_ai_generated = Column(Boolean, default=True)
    feedback = Column(String(16), nullable=True)  # up, down
    feedback_note = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow)

    conversation = relationship("AIConversation", back_populates="messages")


class AuditLog(Base):
    __tablename__ = "audit_logs"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    action = Column(String(128), nullable=False, index=True)
    resource_type = Column(String(64), nullable=False)
    resource_id = Column(String(64), nullable=True)
    details = Column(JSON, default=dict)
    ip_address = Column(String(64), nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow, index=True)


class Notification(Base):
    __tablename__ = "notifications"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    title = Column(String(160), nullable=False)
    message = Column(Text, nullable=False)
    type = Column(String(32), default="info")
    is_read = Column(Boolean, default=False)
    link = Column(String(255), nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow)


class SystemIntegrationConfig(Base):
    __tablename__ = "system_integration_configs"

    id = Column(Integer, primary_key=True, index=True)
    key = Column(String(64), unique=True, nullable=False)
    name = Column(String(160), nullable=False)
    mode = Column(String(32), default="mock")
    endpoint_url = Column(String(300), default="")
    is_enabled = Column(Boolean, default=True)
    config_json = Column(JSON, default=dict)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow)


class FutureSkillPriority(Base):
    __tablename__ = "future_skill_priorities"

    id = Column(Integer, primary_key=True, index=True)
    skill_name = Column(String(160), nullable=False)
    category = Column(String(128), nullable=False)
    horizon_months = Column(Integer, default=12)
    relevance_score = Column(Float, default=85.0)
    description = Column(Text, default="")
    evidence_notes = Column(Text, default="")
    department_scope = Column(String(128), default="All Statistical Cadres")

