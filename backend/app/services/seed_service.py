"""
Database seeder for ALGOX demonstration environment.
Creates roles, departments, designations, competency taxonomy, configurable required competencies,
sample courses (iGOT/NSSTA/TPAC mock entries), assessments, demo accounts, and realistic officer history.
"""
from datetime import datetime, timedelta, timezone
from sqlalchemy.orm import Session

from app.core.security import hash_password
from app.models.models import (
    AIConversation,
    AIMessage,
    Assessment,
    AssessmentAttempt,
    AssessmentQuestion,
    AuditLog,
    Certificate,
    Competency,
    Course,
    CourseEnrollment,
    Department,
    Designation,
    DocumentChunk,
    FutureSkillPriority,
    LearningPathway,
    Notification,
    ProfessionalProfile,
    RequiredCompetency,
    Role,
    SkillGapRecord,
    SystemIntegrationConfig,
    UploadedDocument,
    User,
)


def seed_database(db: Session) -> None:
    if db.query(Role).count() > 0:
        return

    # 1. Roles
    roles = [
        Role(
            slug="statistical_officer",
            name="Statistical Officer",
            description="Field & ministry statistical officers taking assessments and adaptive learning pathways.",
            permissions=["profile:self", "assessment:take", "learning:self", "ai:mentor", "ai:generate_draft"],
        ),
        Role(
            slug="department_admin",
            name="Department Administrator",
            description="Department head overseeing division skill gaps, workforce analytics, and training compliance.",
            permissions=["analytics:department", "users:read_department", "reports:export", "framework:read"],
        ),
        Role(
            slug="training_admin",
            name="Training Administrator",
            description="NSSTA/TPAC faculty & training coordinator managing courses, assessments, and document reviews.",
            permissions=["courses:manage", "assessments:manage", "assessments:publish", "analytics:training"],
        ),
        Role(
            slug="super_admin",
            name="Super Administrator",
            description="Platform administrator managing RBAC, competency frameworks, integrations, and audit logs.",
            permissions=["*"],
        ),
    ]
    db.add_all(roles)
    db.flush()
    role_map = {r.slug: r for r in roles}

    # 2. Departments
    departments = [
        Department(
            code="NSSO-FOD",
            name="National Sample Survey Office (FOD)",
            ministry="Ministry of Statistics & Programme Implementation (Demo)",
            description="Field operations, household & enterprise socio-economic surveys.",
        ),
        Department(
            code="CSO-NAD",
            name="National Accounts Division",
            ministry="Ministry of Statistics & Programme Implementation (Demo)",
            description="GDP estimation, macroeconomic aggregates, and supply-use tables.",
        ),
        Department(
            code="PSD",
            name="Price Statistics Division",
            ministry="Ministry of Statistics & Programme Implementation (Demo)",
            description="CPI, WPI index compilation, price collection, and seasonal adjustment.",
        ),
        Department(
            code="ESD",
            name="Economic & SDG Statistics Division",
            ministry="Ministry of Statistics & Programme Implementation (Demo)",
            description="Industrial production, SDG indicator monitoring, and metadata governance.",
        ),
        Department(
            code="NSSTA",
            name="National Statistical Systems Training Academy",
            ministry="Ministry of Statistics & Programme Implementation (Demo)",
            description="Capacity building, TPAC coordination, and statistical workforce training.",
        ),
    ]
    db.add_all(departments)
    db.flush()
    dept_map = {d.code: d for d in departments}

    # 3. Designations
    designations = [
        Designation(code="JSO", title="Junior Statistical Officer", level_rank=1, description="Entry-level field & data compilation officer."),
        Designation(code="SO", title="Statistical Officer", level_rank=2, description="Core statistical analysis, survey supervision, and validation officer."),
        Designation(code="SSO", title="Senior Statistical Officer", level_rank=3, description="Senior survey design, methodology, and division coordination lead."),
        Designation(code="DD", title="Deputy Director (ISS)", level_rank=4, description="Policy-level statistical leadership and inter-agency governance."),
    ]
    db.add_all(designations)
    db.flush()
    desig_map = {d.code: d for d in designations}

    # 4. Competencies (aligned with PDF Page 6 Skill Gap Overview)
    competencies = [
        Competency(
            code="STAT_COMP",
            name="Statistical Competencies",
            category="Statistical Competencies",
            description="Survey design, sampling techniques, national accounts, price & labour statistics, SDG indicators, metadata & data quality frameworks.",
            sub_skills=["Survey Design", "Sampling", "National Accounts", "Price Statistics", "Labour Statistics", "SDG Indicators", "Metadata Standards", "Data Quality Frameworks"],
        ),
        Competency(
            code="TECH_COMP",
            name="Technical Competencies",
            category="Technical Competencies",
            description="Python, R, SQL, Stata/SPSS/SAS, GIS spatial analysis, data visualization, AI/ML fundamentals, APIs & open data.",
            sub_skills=["Python", "R", "SQL", "Stata", "GIS", "Data Visualization", "AI/ML", "APIs & Open Data"],
        ),
        Competency(
            code="DIG_GOV",
            name="Digital Governance",
            category="Digital Governance",
            description="Cybersecurity hygiene, data privacy & anonymization, digital signatures, government cloud & digital public infrastructure.",
            sub_skills=["Cybersecurity", "Data Privacy", "Digital Signatures", "Government Cloud", "Digital Public Infrastructure"],
        ),
        Competency(
            code="BEHAV_MGT",
            name="Behavioural & Managerial Competencies",
            category="Behavioural & Managerial Competencies",
            description="Leadership, institutional communication, project management, public ethics, evidence-based decision making, change management.",
            sub_skills=["Leadership", "Communication", "Project Management", "Ethics", "Decision Making", "Change Management"],
        ),
        Competency(
            code="PYTHON_STATS",
            name="Python for Official Statistics",
            category="Technical Competencies",
            description="Pandas, NumPy, survey weight calibration, reproducible pipelines, and statistical testing in Python.",
            sub_skills=["Pandas", "NumPy", "Survey Weights", "Data Cleaning", "Jupyter Pipelines"],
        ),
        Competency(
            code="SURVEY_METH",
            name="Survey Methodology & Sampling",
            category="Statistical Competencies",
            description="Stratified multi-stage sampling, non-response adjustment, CAPI validation, and estimation variance.",
            sub_skills=["Stratified Sampling", "Multi-stage Design", "CAPI Validation", "Variance Estimation"],
        ),
        Competency(
            code="DATA_VIZ",
            name="Data Visualization & Dissemination",
            category="Technical Competencies",
            description="Accessible statistical dashboards, SDMX open data storytelling, and executive policy briefs.",
            sub_skills=["Dashboard Design", "Chart Selection", "SDMX", "Policy Briefs"],
        ),
    ]
    db.add_all(competencies)
    db.flush()
    comp_map = {c.code: c for c in competencies}

    # 5. Configurable Required Competencies (illustrative/non-official until validated)
    req_specs = [
        ("JSO", "STAT_COMP", 70, "High", "Complete foundational survey & sampling modules."),
        ("JSO", "TECH_COMP", 65, "High", "Build core Python/SQL and spreadsheet automation skills."),
        ("JSO", "DIG_GOV", 65, "Medium", "Complete data privacy and CAPI security orientation."),
        ("JSO", "BEHAV_MGT", 65, "Low", "Focus on field communication and reporting etiquette."),
        ("SO", "STAT_COMP", 85, "High", "Master multi-stage sampling & data quality assurance."),
        ("SO", "TECH_COMP", 80, "High", "Advance Python, SQL, and visualization workflows."),
        ("SO", "DIG_GOV", 75, "Medium", "Strengthen data anonymization and DPI standards."),
        ("SO", "BEHAV_MGT", 80, "Medium", "Develop division project coordination and leadership."),
        ("SO", "PYTHON_STATS", 85, "High", "Automate survey validation & imputation in Python."),
        ("SO", "SURVEY_METH", 85, "High", "Lead sample design reviews and error diagnostics."),
        ("SO", "DATA_VIZ", 80, "Low", "Publish interactive indicators and SDMX bulletins."),
        ("SSO", "STAT_COMP", 90, "High", "Lead national-level methodology and quality audits."),
        ("SSO", "TECH_COMP", 85, "High", "Adopt scalable analytics, GIS, and AI-assisted validation."),
        ("SSO", "DIG_GOV", 85, "Medium", "Govern cross-ministry data sharing and privacy compliance."),
        ("SSO", "BEHAV_MGT", 88, "High", "Mentor junior officers and lead multi-team programmes."),
        ("DD", "STAT_COMP", 92, "High", "Oversee international statistical standards (UNFPOS/SDMX)."),
        ("DD", "TECH_COMP", 80, "Medium", "Direct modernization & AI adoption strategy."),
        ("DD", "DIG_GOV", 90, "High", "Lead institutional cyber resilience and data governance."),
        ("DD", "BEHAV_MGT", 92, "High", "Strategic leadership and inter-ministerial decision making."),
    ]
    for desig_code, comp_code, req_lvl, prio, action in req_specs:
        db.add(
            RequiredCompetency(
                designation_id=desig_map[desig_code].id,
                competency_id=comp_map[comp_code].id,
                required_level=req_lvl,
                priority=prio,
                recommended_action=action,
                is_official_standard=False,
            )
        )
    db.flush()

    # 6. Demo Accounts (clearly marked as demo accounts)
    demo_pw = hash_password("AlgoX@2026")
    users = [
        User(
            email="officer@algox.demo",
            full_name="Rajesh Sharma",
            hashed_password=demo_pw,
            role_id=role_map["statistical_officer"].id,
            department_id=dept_map["NSSO-FOD"].id,
            designation_id=desig_map["SO"].id,
            sso_provider="igot_mock",
            is_demo_account=True,
        ),
        User(
            email="rohit.verma@algox.demo",
            full_name="Rohit Verma",
            hashed_password=demo_pw,
            role_id=role_map["statistical_officer"].id,
            department_id=dept_map["CSO-NAD"].id,
            designation_id=desig_map["JSO"].id,
            sso_provider="local",
            is_demo_account=True,
        ),
        User(
            email="ananya.iyer@algox.demo",
            full_name="Ananya Iyer",
            hashed_password=demo_pw,
            role_id=role_map["statistical_officer"].id,
            department_id=dept_map["PSD"].id,
            designation_id=desig_map["SSO"].id,
            sso_provider="local",
            is_demo_account=True,
        ),
        User(
            email="deptadmin@algox.demo",
            full_name="Dr. Meera Nair",
            hashed_password=demo_pw,
            role_id=role_map["department_admin"].id,
            department_id=dept_map["NSSO-FOD"].id,
            designation_id=desig_map["DD"].id,
            sso_provider="igot_mock",
            is_demo_account=True,
        ),
        User(
            email="trainingadmin@algox.demo",
            full_name="Prof. Vikram Kulkarni",
            hashed_password=demo_pw,
            role_id=role_map["training_admin"].id,
            department_id=dept_map["NSSTA"].id,
            designation_id=desig_map["DD"].id,
            sso_provider="igot_mock",
            is_demo_account=True,
        ),
        User(
            email="superadmin@algox.demo",
            full_name="Arvind Deshmukh",
            hashed_password=demo_pw,
            role_id=role_map["super_admin"].id,
            department_id=dept_map["NSSTA"].id,
            designation_id=desig_map["DD"].id,
            sso_provider="local",
            is_demo_account=True,
        ),
    ]
    db.add_all(users)
    db.flush()
    user_map = {u.email: u for u in users}

    # Profiles
    profiles = [
        ProfessionalProfile(
            user_id=user_map["officer@algox.demo"].id,
            employee_id="DEMO-ISS-2041",
            organization="NSSO Field Operations Division (Demo)",
            experience_years=6.5,
            educational_background="M.Sc. in Statistics, University of Delhi",
            technical_skills=["Survey Sampling", "Excel", "SPSS", "Basic Python", "SQL"],
            previous_training=["NSSTA Foundation Induction", "CAPI Field Supervision Workshop"],
            completed_courses_text=["Official Statistics & UNFPOS Orientation", "Data Quality Assurance Basics"],
            certifications=["iGOT Mission Karmayogi Foundation (Demo)"],
            areas_of_interest=["Python for Survey Analytics", "Small Area Estimation", "GIS Mapping"],
            learning_preferences={"format": "Interactive + Hands-on Notebooks", "weekly_hours": 6},
            learning_streak_days=5,
            learning_hours=24.5,
        ),
        ProfessionalProfile(
            user_id=user_map["rohit.verma@algox.demo"].id,
            employee_id="DEMO-ISS-2198",
            organization="National Accounts Division (Demo)",
            experience_years=2.5,
            educational_background="B.Stat, ISI Kolkata",
            technical_skills=["R", "SQL", "Macroeconomic Indicators"],
            previous_training=["SNA 2008 Primer"],
            completed_courses_text=["GDP Compilation Intro"],
            certifications=[],
            areas_of_interest=["Python", "Time Series", "Open Data APIs"],
            learning_preferences={"format": "Video + Quizzes", "weekly_hours": 5},
            learning_streak_days=3,
            learning_hours=12.0,
        ),
        ProfessionalProfile(
            user_id=user_map["ananya.iyer@algox.demo"].id,
            employee_id="DEMO-ISS-1874",
            organization="Price Statistics Division (Demo)",
            experience_years=9.0,
            educational_background="M.A. Econometrics, Madras School of Economics",
            technical_skills=["Stata", "R", "Index Numbers", "Python", "Data Governance"],
            previous_training=["Advanced CPI Methodology", "SDMX Dissemination"],
            completed_courses_text=["Seasonal Adjustment with X-13", "Cybersecurity for Officials"],
            certifications=["NSSTA Advanced Econometrics (Demo)"],
            areas_of_interest=["AI/ML for Price Imputation", "Web Scraping Official Prices"],
            learning_preferences={"format": "Case Studies", "weekly_hours": 4},
            learning_streak_days=9,
            learning_hours=41.0,
        ),
        ProfessionalProfile(
            user_id=user_map["deptadmin@algox.demo"].id,
            employee_id="DEMO-ADM-1012",
            organization="NSSO Directorate (Demo)",
            experience_years=15.0,
            educational_background="Ph.D. Applied Statistics",
            technical_skills=["Survey Governance", "Policy Analytics", "Quality Frameworks"],
            previous_training=["Senior Leadership Programme"],
            certifications=["Public Policy Analytics Fellow (Demo)"],
            areas_of_interest=["Workforce Readiness", "AI Governance"],
            learning_streak_days=7,
            learning_hours=18.0,
        ),
        ProfessionalProfile(
            user_id=user_map["trainingadmin@algox.demo"].id,
            employee_id="DEMO-TRG-1005",
            organization="NSSTA Training Faculty (Demo)",
            experience_years=14.0,
            educational_background="Ph.D. Quantitative Economics",
            technical_skills=["Curriculum Design", "TPAC Coordination", "Psychometrics"],
            areas_of_interest=["Adaptive Learning", "Automated Assessment"],
            learning_streak_days=12,
            learning_hours=32.0,
        ),
        ProfessionalProfile(
            user_id=user_map["superadmin@algox.demo"].id,
            employee_id="DEMO-SYS-0001",
            organization="ALGOX Platform Governance (Demo)",
            experience_years=12.0,
            educational_background="M.Tech Computer Science & Public Systems",
            technical_skills=["Cloud Architecture", "IAM/RBAC", "RAG Systems"],
            areas_of_interest=["NIC Cloud Security", "Explainable AI"],
            learning_streak_days=4,
            learning_hours=15.0,
        ),
    ]
    db.add_all(profiles)
    db.flush()

    # 7. Courses (iGOT Karmayogi, NSSTA, TPAC mock catalog + verified portal links)
    courses = [
        Course(
            code="IGOT-PY-101",
            title="Python Programming for Official Statistics",
            provider="iGOT Karmayogi",
            description="Hands-on Python fundamentals, control flow, Pandas data frames, and reproducible cleaning pipelines tailored for survey microdata.",
            skill_category="Technical Competencies",
            competency_id=comp_map["PYTHON_STATS"].id,
            difficulty="Beginner",
            duration_hours=24,
            weeks=6,
            rating=4.8,
            learning_objectives=[
                "Write clean control-flow and vectorized Pandas transformations",
                "Clean and validate large household survey microdata files",
                "Export reproducible summary tables with survey weights",
            ],
            modules=[
                "Chapter 1: Python Environment & Syntax",
                "Chapter 2: Data Structures for Tabular Data",
                "Chapter 3: Control Flow & Validation Rules",
                "Chapter 4: Pandas & NumPy Data Wrangling",
                "Chapter 5: Survey Weighting & Aggregation",
                "Chapter 6: Capstone Statistical Pipeline",
            ],
            external_url="https://igotkarmayogi.gov.in",
            is_mock_catalog=True,
        ),
        Course(
            code="NSSTA-SURV-202",
            title="Advanced Survey Methodology & Multi-Stage Sampling",
            provider="NSSTA",
            description="Design stratified multi-stage household and enterprise surveys, compute design effects, and handle unit/item non-response.",
            skill_category="Statistical Competencies",
            competency_id=comp_map["SURVEY_METH"].id,
            difficulty="Intermediate",
            duration_hours=20,
            weeks=4,
            rating=4.9,
            learning_objectives=[
                "Calculate optimal sample sizes across strata",
                "Apply post-stratification and calibration weights",
                "Audit CAPI paradata for enumerator quality assurance",
            ],
            modules=[
                "Module 1: Frame Construction & Stratification",
                "Module 2: Multi-Stage Probability Proportional to Size",
                "Module 3: Variance Estimation & Jackknife Methods",
                "Module 4: Non-response Imputation Case Study",
            ],
            external_url="https://nssta.gov.in",
            is_mock_catalog=True,
        ),
        Course(
            code="TPAC-SQL-105",
            title="SQL & Statistical Data Warehousing",
            provider="TPAC",
            description="Master relational querying, window functions, and analytical views over large census and administrative registries.",
            skill_category="Technical Competencies",
            competency_id=comp_map["TECH_COMP"].id,
            difficulty="Intermediate",
            duration_hours=16,
            weeks=4,
            rating=4.7,
            learning_objectives=[
                "Write complex joins, CTEs, and window aggregations",
                "Optimize queries on multi-million row microdata tables",
                "Build data quality audit views",
            ],
            modules=[
                "Module 1: Relational Modeling for Surveys",
                "Module 2: Aggregations & Window Functions",
                "Module 3: Indexing & Query Optimization",
                "Module 4: Analytical Reporting Views",
            ],
            external_url="https://nssta.gov.in",
            is_mock_catalog=True,
        ),
        Course(
            code="IGOT-GOV-204",
            title="Digital Governance, Data Privacy & Cybersecurity",
            provider="iGOT Karmayogi",
            description="Essential safeguards for official statistical repositories: statistical disclosure control, anonymization, and cyber hygiene.",
            skill_category="Digital Governance",
            competency_id=comp_map["DIG_GOV"].id,
            difficulty="Intermediate",
            duration_hours=12,
            weeks=3,
            rating=4.6,
            learning_objectives=[
                "Apply k-anonymity and disclosure control to microdata",
                "Implement secure credential & API handling practices",
                "Understand Digital Public Infrastructure governance",
            ],
            modules=[
                "Module 1: Statistical Confidentiality & Ethics",
                "Module 2: Microdata Anonymization Techniques",
                "Module 3: Cyber Hygiene & NIC Cloud Readiness",
            ],
            external_url="https://igotkarmayogi.gov.in",
            is_mock_catalog=True,
        ),
        Course(
            code="NSSTA-VIZ-210",
            title="Data Visualization & SDMX Dissemination",
            provider="NSSTA",
            description="Communicate official indicators clearly with accessible charts, executive dashboards, and SDMX open data standards.",
            skill_category="Technical Competencies",
            competency_id=comp_map["DATA_VIZ"].id,
            difficulty="Intermediate",
            duration_hours=14,
            weeks=3,
            rating=4.7,
            learning_objectives=[
                "Select accurate visual encodings for time-series and regional indicators",
                "Structure metadata using SDMX conventions",
                "Design decision-ready policy briefs",
            ],
            modules=[
                "Module 1: Visual Perception & Chart Integrity",
                "Module 2: Interactive Dashboards for Policy Makers",
                "Module 3: SDMX & Open Data Publishing",
            ],
            external_url="https://nssta.gov.in",
            is_mock_catalog=True,
        ),
        Course(
            code="IGOT-MGT-301",
            title="Leadership & Statistical Project Management",
            provider="iGOT Karmayogi",
            description="Manage multi-state survey timelines, field teams, stakeholder communication, and mission-critical statistical releases.",
            skill_category="Behavioural & Managerial Competencies",
            competency_id=comp_map["BEHAV_MGT"].id,
            difficulty="Advanced",
            duration_hours=18,
            weeks=4,
            rating=4.5,
            learning_objectives=[
                "Coordinate field operations milestones and risk registers",
                "Communicate uncertainty and methodology transparently",
                "Coach junior statistical staff effectively",
            ],
            modules=[
                "Module 1: Survey Programme Governance",
                "Module 2: Stakeholder & Inter-Agency Communication",
                "Module 3: Ethical Decision Making in Official Data",
                "Module 4: Change Management & Digital Adoption",
            ],
            external_url="https://igotkarmayogi.gov.in",
            is_mock_catalog=True,
        ),
        Course(
            code="TPAC-GIS-302",
            title="GIS & Spatial Econometrics for Official Statistics",
            provider="TPAC",
            description="Leverage geospatial boundaries, satellite covariates, and small-area estimation for district-level indicators.",
            skill_category="Technical Competencies",
            competency_id=comp_map["TECH_COMP"].id,
            difficulty="Advanced",
            duration_hours=22,
            weeks=5,
            rating=4.8,
            learning_objectives=[
                "Integrate shapefile boundaries with survey clusters",
                "Produce choropleth and spatial autocorrelation diagnostics",
                "Combine administrative and survey layers safely",
            ],
            modules=[
                "Module 1: Spatial Reference Systems & Census Frames",
                "Module 2: Vector & Raster Processing in Python/QGIS",
                "Module 3: Small Area Estimation Overview",
            ],
            external_url="https://nssta.gov.in",
            is_mock_catalog=True,
        ),
    ]
    db.add_all(courses)
    db.flush()
    course_map = {c.code: c for c in courses}

    # 8. Assessments + Questions
    assess_python = Assessment(
        title="Python Programming — Control Flow & Survey Data",
        description="Evaluates foundational Python syntax, loops, data structures, and survey microdata validation logic.",
        category="Technical Competencies",
        difficulty="Intermediate",
        duration_minutes=15,
        is_timed=True,
        status="published",
        is_ai_generated=False,
        created_by_id=user_map["trainingadmin@algox.demo"].id,
    )
    assess_stat = Assessment(
        title="Official Statistical Methods & Sampling Diagnostic",
        description="Evaluates survey design, stratified sampling, data quality frameworks, and SDG metadata standards.",
        category="Statistical Competencies",
        difficulty="Intermediate",
        duration_minutes=20,
        is_timed=True,
        status="published",
        is_ai_generated=False,
        created_by_id=user_map["trainingadmin@algox.demo"].id,
    )
    assess_gov = Assessment(
        title="Digital Governance, Privacy & Statistical Ethics",
        description="Scenario-based evaluation on microdata anonymization, cybersecurity awareness, and leadership decisions.",
        category="Digital Governance",
        difficulty="Intermediate",
        duration_minutes=15,
        is_timed=False,
        status="published",
        is_ai_generated=False,
        created_by_id=user_map["trainingadmin@algox.demo"].id,
    )
    db.add_all([assess_python, assess_stat, assess_gov])
    db.flush()

    python_qs = [
        AssessmentQuestion(
            assessment_id=assess_python.id,
            question_type="single_mcq",
            prompt="Which of the following keywords is used to terminate a loop prematurely in Python?",
            options=["break", "continue", "exit", "end"],
            correct_answer="break",
            explanation="`break` immediately exits the innermost `for` or `while` loop, whereas `continue` skips to the next iteration.",
            hint="Think of the keyword that stops execution inside a loop block.",
            difficulty="Beginner",
            topic="Control Flow",
            competency_id=comp_map["PYTHON_STATS"].id,
            marks=2.0,
        ),
        AssessmentQuestion(
            assessment_id=assess_python.id,
            question_type="single_mcq",
            prompt="In Pandas, which method returns summary statistics (count, mean, std, quartiles) for numeric survey columns?",
            options=["df.describe()", "df.summary()", "df.profile()", "df.aggregate_all()"],
            correct_answer="df.describe()",
            explanation="`DataFrame.describe()` generates descriptive statistics summarizing central tendency and dispersion.",
            hint="It is an 8-letter verb describing the dataset.",
            difficulty="Beginner",
            topic="Pandas Analytics",
            competency_id=comp_map["PYTHON_STATS"].id,
            marks=2.0,
        ),
        AssessmentQuestion(
            assessment_id=assess_python.id,
            question_type="single_mcq",
            prompt="How should missing household income values coded as -999 in raw CAPI exports be handled before computing a weighted mean in Python?",
            options=[
                "Replace -999 with numpy.nan before applying weighted calculations",
                "Leave -999 in the column so sample size remains unchanged",
                "Convert -999 to 0 automatically",
                "Delete the entire survey dataset",
            ],
            correct_answer="Replace -999 with numpy.nan before applying weighted calculations",
            explanation="Sentinel missing codes like -999 distort means and variances if not converted to `NaN` prior to imputation or filtering.",
            hint="Sentinel values must become proper missing markers (`NaN`).",
            difficulty="Intermediate",
            topic="Data Cleaning",
            competency_id=comp_map["TECH_COMP"].id,
            marks=2.0,
        ),
        AssessmentQuestion(
            assessment_id=assess_python.id,
            question_type="true_false",
            prompt="True or False: In Python, list comprehensions are generally faster and more readable than appending inside a standard `for` loop for simple transformations.",
            options=["True", "False"],
            correct_answer="True",
            explanation="List comprehensions execute iteration in optimized C-level bytecode and express mapping/filtering concisely.",
            hint="Think about Pythonic idiomatic expressions.",
            difficulty="Beginner",
            topic="Python Idioms",
            competency_id=comp_map["PYTHON_STATS"].id,
            marks=2.0,
        ),
        AssessmentQuestion(
            assessment_id=assess_python.id,
            question_type="scenario",
            prompt="Scenario: A state survey file has 1.2 million rows and joins household metadata with person records. Memory spikes when using nested Python loops. What is the best practice?",
            options=[
                "Use vectorized `pd.merge()` on indexed keys with explicit column dtypes",
                "Use triple nested `for` loops over DataFrame `.iterrows()`",
                "Duplicate the CSV file 10 times for parallel reading",
                "Store every row in global string variables",
            ],
            correct_answer="Use vectorized `pd.merge()` on indexed keys with explicit column dtypes",
            explanation="Vectorized joins in Pandas (`pd.merge`) with compact dtypes avoid Python-loop overhead and drastically cut memory usage.",
            hint="Avoid row-by-row `.iterrows()` on large datasets.",
            difficulty="Intermediate",
            topic="Performance",
            competency_id=comp_map["TECH_COMP"].id,
            marks=2.0,
        ),
    ]

    stat_qs = [
        AssessmentQuestion(
            assessment_id=assess_stat.id,
            question_type="single_mcq",
            prompt="Why is stratification used before drawing First Stage Units (FSUs) in large-scale household surveys?",
            options=[
                "To reduce sampling variance by grouping homogeneous populations",
                "To eliminate the need for any survey weights",
                "To guarantee zero non-response in urban blocks",
                "To avoid creating a sampling frame",
            ],
            correct_answer="To reduce sampling variance by grouping homogeneous populations",
            explanation="Stratification ensures representation across key sub-populations and reduces within-stratum variance.",
            hint="Think about homogeneity within strata.",
            difficulty="Intermediate",
            topic="Sampling Techniques",
            competency_id=comp_map["SURVEY_METH"].id,
            marks=2.0,
        ),
        AssessmentQuestion(
            assessment_id=assess_stat.id,
            question_type="single_mcq",
            prompt="What does the Design Effect (DEFF) measure in complex survey sampling?",
            options=[
                "Ratio of the variance under the complex design to the variance under Simple Random Sampling of the same size",
                "Percentage of forms rejected during CAPI upload",
                "Total field cost divided by number of districts",
                "Ratio of CPI weights to WPI weights",
            ],
            correct_answer="Ratio of the variance under the complex design to the variance under Simple Random Sampling of the same size",
            explanation="DEFF > 1 indicates clustering/weighting increased variance relative to SRS, guiding effective sample size planning.",
            hint="It compares complex design variance against SRS variance.",
            difficulty="Intermediate",
            topic="Survey Methodology",
            competency_id=comp_map["STAT_COMP"].id,
            marks=2.0,
        ),
        AssessmentQuestion(
            assessment_id=assess_stat.id,
            question_type="single_mcq",
            prompt="Which UN Fundamental Principle of Official Statistics emphasizes professional independence and transparent methodology?",
            options=[
                "Scientific principles and professional ethics in methods and procedures",
                "Publishing raw identifiable citizen records openly",
                "Adjusting inflation figures without documentation",
                "Replacing metadata with internal memos",
            ],
            correct_answer="Scientific principles and professional ethics in methods and procedures",
            explanation="Official statistics rely on strictly professional, scientific, and documented methodologies to preserve public trust.",
            hint="Focus on transparency and scientific rigor.",
            difficulty="Beginner",
            topic="Quality Assurance",
            competency_id=comp_map["STAT_COMP"].id,
            marks=2.0,
        ),
        AssessmentQuestion(
            assessment_id=assess_stat.id,
            question_type="scenario",
            prompt="Scenario: During quarterly CPI validation, one rural market reports a 400% spike in vegetable prices due to a typing error (extra zero). Which quality control step catches this before index compilation?",
            options=[
                "Automated range & inter-temporal outlier checks with field verification flags",
                "Publishing the index immediately and revising next year",
                "Dropping the entire state from national CPI",
                "Averaging the typo with unrelated fuel prices",
            ],
            correct_answer="Automated range & inter-temporal outlier checks with field verification flags",
            explanation="Statistical quality assurance combines automated edit checks (ratio/IQR bounds) with supervisory re-verification.",
            hint="Edit and imputation rules flag implausible month-on-month jumps.",
            difficulty="Intermediate",
            topic="Data Quality",
            competency_id=comp_map["STAT_COMP"].id,
            marks=2.0,
        ),
    ]

    gov_qs = [
        AssessmentQuestion(
            assessment_id=assess_gov.id,
            question_type="single_mcq",
            prompt="Before releasing public-use survey microdata, what is the primary goal of Statistical Disclosure Control (SDC)?",
            options=[
                "Prevent re-identification of individual respondents or enterprises while preserving analytical utility",
                "Remove all numerical variables from the dataset",
                "Publish respondent mobile numbers for verification",
                "Disable metadata documentation",
            ],
            correct_answer="Prevent re-identification of individual respondents or enterprises while preserving analytical utility",
            explanation="SDC balances confidentiality protection (removing direct/indirect identifiers, top-coding) with statistical usefulness.",
            hint="Confidentiality + analytical utility.",
            difficulty="Intermediate",
            topic="Data Privacy",
            competency_id=comp_map["DIG_GOV"].id,
            marks=2.0,
        ),
        AssessmentQuestion(
            assessment_id=assess_gov.id,
            question_type="single_mcq",
            prompt="Which practice best supports ethical leadership and project accountability during a multi-state survey delay?",
            options=[
                "Document root causes transparently, revise milestone buffers, and escalate mitigation options early",
                "Omit delayed districts silently from release notes",
                "Skip supervisor sign-off to meet the calendar date",
                "Share unencrypted spreadsheets over public personal chat apps",
            ],
            correct_answer="Document root causes transparently, revise milestone buffers, and escalate mitigation options early",
            explanation="Transparent governance, timely escalation, and adherence to quality protocols uphold institutional integrity.",
            hint="Transparency and structured risk mitigation.",
            difficulty="Intermediate",
            topic="Leadership & Ethics",
            competency_id=comp_map["BEHAV_MGT"].id,
            marks=2.0,
        ),
        AssessmentQuestion(
            assessment_id=assess_gov.id,
            question_type="true_false",
            prompt="True or False: Role-Based Access Control (RBAC) and audit logging help enforce the principle of least privilege on sensitive workforce analytics.",
            options=["True", "False"],
            correct_answer="True",
            explanation="RBAC restricts users to authorized scopes while audit logs establish verifiable accountability.",
            hint="Least privilege + traceability.",
            difficulty="Beginner",
            topic="Cybersecurity",
            competency_id=comp_map["DIG_GOV"].id,
            marks=2.0,
        ),
    ]
    db.add_all(python_qs + stat_qs + gov_qs)
    db.flush()

    # 9. Seeded Skill Gap Records & Initial Sample Attempts for Rajesh (clearly tagged as sample_seeded)
    now = datetime.now(timezone.utc)
    rajesh = user_map["officer@algox.demo"]
    rohit = user_map["rohit.verma@algox.demo"]
    ananya = user_map["ananya.iyer@algox.demo"]

    rajesh_gaps = [
        SkillGapRecord(
            user_id=rajesh.id,
            competency_id=comp_map["STAT_COMP"].id,
            initial_score=56.0,
            current_score=56.0,
            required_score=85.0,
            gap_score=29.0,
            priority="High",
            data_sufficiency="sample_seeded",
            calculation_explanation="Gap = Required (85%) - Current (56%) = 29 percentage points. Seeded baseline from diagnostic survey assessment.",
            last_assessed_at=now - timedelta(days=12),
        ),
        SkillGapRecord(
            user_id=rajesh.id,
            competency_id=comp_map["TECH_COMP"].id,
            initial_score=48.0,
            current_score=48.0,
            required_score=80.0,
            gap_score=32.0,
            priority="High",
            data_sufficiency="sample_seeded",
            calculation_explanation="Gap = Required (80%) - Current (48%) = 32 percentage points. Seeded baseline from Python & SQL screening.",
            last_assessed_at=now - timedelta(days=10),
        ),
        SkillGapRecord(
            user_id=rajesh.id,
            competency_id=comp_map["DIG_GOV"].id,
            initial_score=62.0,
            current_score=62.0,
            required_score=75.0,
            gap_score=13.0,
            priority="Medium",
            data_sufficiency="sample_seeded",
            calculation_explanation="Gap = Required (75%) - Current (62%) = 13 percentage points. Moderate gap in data privacy & cloud security.",
            last_assessed_at=now - timedelta(days=8),
        ),
        SkillGapRecord(
            user_id=rajesh.id,
            competency_id=comp_map["BEHAV_MGT"].id,
            initial_score=70.0,
            current_score=70.0,
            required_score=80.0,
            gap_score=10.0,
            priority="Low",
            data_sufficiency="sample_seeded",
            calculation_explanation="Gap = Required (80%) - Current (70%) = 10 percentage points. Near target proficiency.",
            last_assessed_at=now - timedelta(days=7),
        ),
        SkillGapRecord(
            user_id=rajesh.id,
            competency_id=comp_map["PYTHON_STATS"].id,
            initial_score=45.0,
            current_score=45.0,
            required_score=85.0,
            gap_score=40.0,
            priority="High",
            data_sufficiency="sample_seeded",
            calculation_explanation="Gap = Required (85%) - Current (45%) = 40 percentage points. Priority technical upskilling area.",
            last_assessed_at=now - timedelta(days=10),
        ),
        SkillGapRecord(
            user_id=rajesh.id,
            competency_id=comp_map["SURVEY_METH"].id,
            initial_score=70.0,
            current_score=70.0,
            required_score=85.0,
            gap_score=15.0,
            priority="Medium",
            data_sufficiency="sample_seeded",
            calculation_explanation="Gap = Required (85%) - Current (70%) = 15 percentage points.",
            last_assessed_at=now - timedelta(days=12),
        ),
        SkillGapRecord(
            user_id=rajesh.id,
            competency_id=comp_map["DATA_VIZ"].id,
            initial_score=75.0,
            current_score=75.0,
            required_score=80.0,
            gap_score=5.0,
            priority="Low",
            data_sufficiency="sample_seeded",
            calculation_explanation="Gap = Required (80%) - Current (75%) = 5 percentage points. Within low-gap threshold.",
            last_assessed_at=now - timedelta(days=6),
        ),
    ]
    # Seed gaps for Rohit and Ananya too so department analytics look rich
    other_gaps = [
        SkillGapRecord(user_id=rohit.id, competency_id=comp_map["STAT_COMP"].id, initial_score=60, current_score=64, required_score=70, gap_score=6, priority="Low", data_sufficiency="sample_seeded", calculation_explanation="Sample seeded record."),
        SkillGapRecord(user_id=rohit.id, competency_id=comp_map["TECH_COMP"].id, initial_score=42, current_score=48, required_score=65, gap_score=17, priority="Medium", data_sufficiency="sample_seeded", calculation_explanation="Sample seeded record."),
        SkillGapRecord(user_id=rohit.id, competency_id=comp_map["DIG_GOV"].id, initial_score=50, current_score=52, required_score=65, gap_score=13, priority="Medium", data_sufficiency="sample_seeded", calculation_explanation="Sample seeded record."),
        SkillGapRecord(user_id=rohit.id, competency_id=comp_map["BEHAV_MGT"].id, initial_score=58, current_score=60, required_score=65, gap_score=5, priority="Low", data_sufficiency="sample_seeded", calculation_explanation="Sample seeded record."),
        SkillGapRecord(user_id=ananya.id, competency_id=comp_map["STAT_COMP"].id, initial_score=78, current_score=84, required_score=90, gap_score=6, priority="Low", data_sufficiency="sample_seeded", calculation_explanation="Sample seeded record."),
        SkillGapRecord(user_id=ananya.id, competency_id=comp_map["TECH_COMP"].id, initial_score=65, current_score=74, required_score=85, gap_score=11, priority="Medium", data_sufficiency="sample_seeded", calculation_explanation="Sample seeded record."),
        SkillGapRecord(user_id=ananya.id, competency_id=comp_map["DIG_GOV"].id, initial_score=70, current_score=76, required_score=85, gap_score=9, priority="Low", data_sufficiency="sample_seeded", calculation_explanation="Sample seeded record."),
        SkillGapRecord(user_id=ananya.id, competency_id=comp_map["BEHAV_MGT"].id, initial_score=76, current_score=82, required_score=88, gap_score=6, priority="Low", data_sufficiency="sample_seeded", calculation_explanation="Sample seeded record."),
    ]
    db.add_all(rajesh_gaps + other_gaps)

    # Seed sample attempt history for Rajesh
    db.add(
        AssessmentAttempt(
            user_id=rajesh.id,
            assessment_id=assess_python.id,
            is_re_evaluation=False,
            started_at=now - timedelta(days=10),
            submitted_at=now - timedelta(days=10),
            score_percent=45.0,
            total_marks=10.0,
            obtained_marks=4.5,
            competency_scores={"Python for Official Statistics": 45.0, "Technical Competencies": 48.0},
            is_sample_seed=True,
        )
    )
    db.add(
        AssessmentAttempt(
            user_id=rajesh.id,
            assessment_id=assess_stat.id,
            is_re_evaluation=False,
            started_at=now - timedelta(days=12),
            submitted_at=now - timedelta(days=12),
            score_percent=56.0,
            total_marks=8.0,
            obtained_marks=4.5,
            competency_scores={"Statistical Competencies": 56.0, "Survey Methodology & Sampling": 70.0},
            is_sample_seed=True,
        )
    )

    # 10. Course Enrollments & Learning Pathway for Rajesh (matching PDF Page 6 UI)
    db.add_all([
        CourseEnrollment(
            user_id=rajesh.id,
            course_id=course_map["IGOT-PY-101"].id,
            status="in_progress",
            progress_percent=65.0,
            current_module="Chapter 3: Control Flow & Validation Rules",
            is_in_plan=True,
            due_date_label="Tomorrow",
            started_at=now - timedelta(days=9),
        ),
        CourseEnrollment(
            user_id=rajesh.id,
            course_id=course_map["NSSTA-SURV-202"].id,
            status="in_progress",
            progress_percent=40.0,
            current_module="Module 2: Multi-Stage Probability Proportional to Size",
            is_in_plan=True,
            due_date_label="In 5 days",
            started_at=now - timedelta(days=6),
        ),
        CourseEnrollment(
            user_id=rajesh.id,
            course_id=course_map["TPAC-SQL-105"].id,
            status="in_progress",
            progress_percent=30.0,
            current_module="Module 1: Relational Modeling for Surveys",
            is_in_plan=True,
            due_date_label="Next Week",
            started_at=now - timedelta(days=4),
        ),
        CourseEnrollment(
            user_id=rajesh.id,
            course_id=course_map["IGOT-GOV-204"].id,
            status="completed",
            progress_percent=100.0,
            current_module="Completed",
            is_in_plan=True,
            started_at=now - timedelta(days=20),
            completed_at=now - timedelta(days=14),
        ),
        CourseEnrollment(
            user_id=rajesh.id,
            course_id=course_map["NSSTA-VIZ-210"].id,
            status="saved",
            progress_percent=0.0,
            current_module="Not started",
            is_in_plan=False,
        ),
    ])

    db.add(
        LearningPathway(
            user_id=rajesh.id,
            title="Adaptive 4-Week Statistical & Python Bridging Pathway",
            summary="Generated from your top skill gaps: Python for Official Statistics (40 pt gap) and Statistical Competencies (29 pt gap).",
            weeks_plan=[
                {
                    "week": 1,
                    "focus": "Fundamentals of Python for Statistics",
                    "course_code": "IGOT-PY-101",
                    "course_title": "Python Programming for Official Statistics",
                    "provider": "iGOT Karmayogi",
                    "action": "Complete Chapters 1-3 & Control Flow Quiz",
                    "status": "in_progress",
                },
                {
                    "week": 2,
                    "focus": "Data Cleaning, Imputation & Survey Weighting",
                    "course_code": "IGOT-PY-101",
                    "course_title": "Python Programming for Official Statistics",
                    "provider": "iGOT Karmayogi",
                    "action": "Complete Pandas Wrangling & Re-evaluation Assessment",
                    "status": "upcoming",
                },
                {
                    "week": 3,
                    "focus": "Multi-Stage Sampling & Variance Diagnostics",
                    "course_code": "NSSTA-SURV-202",
                    "course_title": "Advanced Survey Methodology & Multi-Stage Sampling",
                    "provider": "NSSTA",
                    "action": "Complete Modules 1-4 & Sampling Case Study",
                    "status": "upcoming",
                },
                {
                    "week": 4,
                    "focus": "SQL Warehousing & Visual Dissemination",
                    "course_code": "TPAC-SQL-105",
                    "course_title": "SQL & Statistical Data Warehousing",
                    "provider": "TPAC",
                    "action": "Complete Analytical Views & Competency Re-evaluation",
                    "status": "upcoming",
                },
            ],
        )
    )

    db.add(
        Certificate(
            user_id=rajesh.id,
            course_id=course_map["IGOT-GOV-204"].id,
            title="Digital Governance, Data Privacy & Cybersecurity",
            issuer="iGOT Karmayogi / ALGOX (Demo Certificate)",
            certificate_code="ALGOX-DEMO-2026-8841",
        )
    )

    # 11. Sample Approved Institutional RAG Document
    sample_doc_text = (
        "NSSTA & MoSPI Statistical Methodology Reference (Demo Knowledge Base)\n\n"
        "1. Stratified Multi-Stage Sampling: In large-scale socio-economic surveys conducted by NSSO, "
        "First Stage Units (FSUs) such as Census villages or Urban Frame Survey (UFS) blocks are selected "
        "using Probability Proportional to Size With Replacement (PPSWR) after geographic and socio-economic stratification. "
        "Stratification minimizes within-stratum variance and ensures representative sub-national estimates.\n\n"
        "2. Statistical Disclosure Control (SDC): Before releasing public-use microdata, direct identifiers "
        "(names, exact addresses, Aadhaar/phone numbers) must be stripped and quasi-identifiers checked for k-anonymity. "
        "Top-coding extreme incomes and geographic aggregation protect respondent confidentiality under official statistical ethics.\n\n"
        "3. Python & Reproducible Survey Pipelines: Officers processing CAPI exports should convert sentinel missing codes "
        "(-999, 9999) into NaN prior to computing weighted aggregates using survey multipliers. Vectorized Pandas merges "
        "and automated validation assertions prevent manual transcription errors.\n\n"
        "4. Design Effect (DEFF): DEFF equals the variance of an estimator under a complex survey design divided by "
        "the variance under a Simple Random Sample (SRS) of identical size. Values above 1.0 reflect clustering effects."
    )
    sample_doc = UploadedDocument(
        uploaded_by_id=user_map["trainingadmin@algox.demo"].id,
        filename="NSSTA_Official_Survey_Methodology_Guide_Demo.txt",
        file_type="txt",
        file_size_bytes=len(sample_doc_text.encode("utf-8")),
        storage_path="seed://NSSTA_Official_Survey_Methodology_Guide_Demo.txt",
        status="ready",
        extracted_text=sample_doc_text,
        extracted_text_preview=sample_doc_text[:450],
        chunk_count=4,
        is_approved_rag_source=True,
    )
    db.add(sample_doc)
    db.flush()

    from app.ai.rag_service import compute_local_embedding
    chunks = [p.strip() for p in sample_doc_text.split("\n\n") if p.strip()]
    for idx, ch in enumerate(chunks):
        db.add(
            DocumentChunk(
                document_id=sample_doc.id,
                chunk_index=idx,
                content=ch,
                metadata_json={"source": sample_doc.filename, "section": idx + 1},
                embedding=compute_local_embedding(ch),
            )
        )

    # 12. Sample AI Mentor Conversation
    conv = AIConversation(user_id=rajesh.id, title="Skill Gap & Python Study Plan")
    db.add(conv)
    db.flush()
    db.add_all([
        AIMessage(
            conversation_id=conv.id,
            role="user",
            content="What skills should I improve based on my current progress?",
            is_ai_generated=False,
        ),
        AIMessage(
            conversation_id=conv.id,
            role="assistant",
            content=(
                "Based on your current assessment baseline and Statistical Officer competency targets, "
                "your highest-priority focus areas are:\n\n"
                "1. **Python for Official Statistics** (Current: 45% → Target: 85%, **40 pt gap**)\n"
                "2. **Technical Competencies (SQL & Pipelines)** (Current: 48% → Target: 80%, **32 pt gap**)\n"
                "3. **Statistical Competencies & Sampling** (Current: 56% → Target: 85%, **29 pt gap**)\n\n"
                "Recommended next action: Complete Chapter 3 of *Python Programming for Official Statistics* on iGOT Karmayogi, "
                "then take the **Python Control Flow & Survey Data** MCQ assessment to verify improvement."
            ),
            citations=[{"source": "Officer Skill Gap Engine (Deterministic)", "snippet": "Python 45% vs 85% target"}],
            recommended_course_ids=[course_map["IGOT-PY-101"].id, course_map["NSSTA-SURV-202"].id],
            is_ai_generated=True,
        ),
    ])

    # 13. Future Skill Priorities
    db.add_all([
        FutureSkillPriority(
            skill_name="Applied AI & ML for Official Statistics",
            category="Artificial Intelligence & Machine Learning",
            horizon_months=18,
            relevance_score=92.0,
            description="Automated outlier detection, NLP coding of occupation/industry classifications (NIC/NCO), and predictive imputation.",
            evidence_notes="Estimated priority based on global NSO modernization trends and NSSO CAPI automation needs.",
            department_scope="NSSO-FOD, CSO-NAD, PSD",
        ),
        FutureSkillPriority(
            skill_name="GIS & Small Area Estimation (SAE)",
            category="Geospatial Analytics",
            horizon_months=12,
            relevance_score=88.0,
            description="Linking household survey clusters with satellite covariates and district boundaries for granular SDG monitoring.",
            evidence_notes="Estimated priority driven by sub-district SDG indicator disaggregation demand.",
            department_scope="NSSO-FOD, ESD",
        ),
        FutureSkillPriority(
            skill_name="Big Data & Administrative Data Engineering",
            category="Data Engineering",
            horizon_months=18,
            relevance_score=86.0,
            description="Integrating GST, scanner, and mobile mobility feeds with probability survey frames via scalable pipelines.",
            evidence_notes="Estimated priority aligned with modern CPI & economic indicator compilation.",
            department_scope="CSO-NAD, PSD, ESD",
        ),
        FutureSkillPriority(
            skill_name="Privacy-Enhancing Technologies & Data Governance",
            category="Data Governance",
            horizon_months=12,
            relevance_score=90.0,
            description="Differential privacy, synthetic microdata testing, and federated inter-ministry analytics.",
            evidence_notes="Estimated priority supporting secure national data sharing architectures.",
            department_scope="All Statistical Cadres",
        ),
    ])

    # 14. Notifications & Integration Configs
    db.add_all([
        Notification(
            user_id=rajesh.id,
            title="Python Chapter 3 Quiz Due Tomorrow",
            message="Complete your Python Control Flow quiz to boost your Technical Competency score.",
            type="reminder",
            link="/assessments",
        ),
        Notification(
            user_id=rajesh.id,
            title="New NSSTA Course Recommended",
            message="Advanced Survey Methodology matches your 29-point Statistical Competency gap.",
            type="recommendation",
            link="/recommendations",
        ),
    ])

    db.add_all([
        SystemIntegrationConfig(
            key="igot_karmayogi_sso",
            name="iGOT Karmayogi SSO & Catalog Adapter",
            mode="mock",
            endpoint_url="https://igotkarmayogi.gov.in",
            is_enabled=True,
            config_json={"demo_banner": True, "sync_interval_hours": 24},
        ),
        SystemIntegrationConfig(
            key="nssta_tpac_catalog",
            name="NSSTA & TPAC Training Programme Adapter",
            mode="mock",
            endpoint_url="https://nssta.gov.in",
            is_enabled=True,
            config_json={"auto_tag_competencies": True},
        ),
        SystemIntegrationConfig(
            key="llm_provider",
            name="AI / LLM Orchestration Provider",
            mode="mock",
            endpoint_url="local://deterministic-rag-engine",
            is_enabled=True,
            config_json={"model": "algox-grounded-local-v1", "strict_rag_grounding": True},
        ),
    ])

    db.add(
        AuditLog(
            user_id=user_map["superadmin@algox.demo"].id,
            action="SYSTEM_SEEDED",
            resource_type="database",
            resource_id="init",
            details={"environment": "SIH 2026 Demo", "note": "Seeded sample accounts and illustrative competency framework."},
        )
    )
    db.commit()

