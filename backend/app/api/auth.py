import secrets
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy.orm import Session

from app.ai.skill_gap_service import recalculate_user_skill_gaps
from app.core.database import get_db
from app.core.security import (
    create_access_token,
    get_current_user,
    hash_password,
    log_audit_event,
    rate_limit_check,
    verify_password,
)
from app.integrations.igot_adapter import igot_adapter
from app.models.models import Department, Designation, ProfessionalProfile, Role, User
from app.schemas.schemas import (
    ForgotPasswordRequest,
    IGOTSSOCallbackRequest,
    LoginRequest,
    RegisterRequest,
    ResetPasswordRequest,
    TokenResponse,
)

router = APIRouter(prefix="/api/auth", tags=["Authentication"])


def serialize_user(user: User) -> dict:
    return {
        "id": user.id,
        "email": user.email,
        "full_name": user.full_name,
        "role": user.role.slug if user.role else "statistical_officer",
        "role_name": user.role.name if user.role else "Statistical Officer",
        "permissions": user.role.permissions if user.role else [],
        "department_id": user.department_id,
        "department_name": user.department.name if user.department else None,
        "department_code": user.department.code if user.department else None,
        "designation_id": user.designation_id,
        "designation_title": user.designation.title if user.designation else None,
        "sso_provider": user.sso_provider,
        "is_demo_account": user.is_demo_account,
        "is_active": user.is_active,
    }


@router.get("/meta")
def auth_metadata(db: Session = Depends(get_db)):
    departments = db.query(Department).all()
    designations = db.query(Designation).order_by(Designation.level_rank.asc()).all()
    demo_users = db.query(User).filter(User.is_demo_account.is_(True)).all()
    return {
        "sso": igot_adapter.get_sso_status(),
        "departments": [{"id": d.id, "code": d.code, "name": d.name} for d in departments],
        "designations": [{"id": d.id, "code": d.code, "title": d.title, "level_rank": d.level_rank} for d in designations],
        "demo_accounts": [
            {
                "email": u.email,
                "full_name": u.full_name,
                "role": u.role.slug if u.role else "",
                "role_name": u.role.name if u.role else "",
                "designation": u.designation.title if u.designation else "",
            }
            for u in demo_users
        ],
    }


@router.post("/register", response_model=TokenResponse, status_code=status.HTTP_201_CREATED)
def register(payload: RegisterRequest, request: Request, db: Session = Depends(get_db)):
    rate_limit_check(f"auth_register:{request.client.host if request.client else 'local'}", max_requests=20)
    existing = db.query(User).filter(User.email == payload.email.lower()).first()
    if existing:
        raise HTTPException(status_code=400, detail="An account with this email already exists.")

    allowed_self_roles = {"statistical_officer", "department_admin", "training_admin"}
    target_role_slug = payload.role_slug if payload.role_slug in allowed_self_roles else "statistical_officer"
    role = db.query(Role).filter(Role.slug == target_role_slug).first()
    if not role:
        role = db.query(Role).filter(Role.slug == "statistical_officer").first()

    dept_id = payload.department_id
    if not dept_id:
        first_dept = db.query(Department).first()
        dept_id = first_dept.id if first_dept else None

    desig_id = payload.designation_id
    if not desig_id:
        so_desig = db.query(Designation).filter(Designation.code == "SO").first()
        desig_id = so_desig.id if so_desig else None

    user = User(
        email=payload.email.lower(),
        full_name=payload.full_name.strip(),
        hashed_password=hash_password(payload.password),
        role_id=role.id,
        department_id=dept_id,
        designation_id=desig_id,
        sso_provider="local",
        is_demo_account=False,
        last_login_at=datetime.now(timezone.utc),
    )
    db.add(user)
    db.flush()

    profile = ProfessionalProfile(
        user_id=user.id,
        employee_id=f"DEMO-USR-{user.id:04d}",
        organization="Official Statistical System (Demo Workspace)",
        experience_years=1.0,
    )
    db.add(profile)
    db.commit()
    db.refresh(user)

    recalculate_user_skill_gaps(db, user)
    log_audit_event(
        db, user.id, "USER_REGISTERED", "user", str(user.id),
        {"role": role.slug}, request.client.host if request.client else None,
    )

    token = create_access_token({"sub": str(user.id), "role": role.slug})
    return TokenResponse(access_token=token, user=serialize_user(user))


@router.post("/login", response_model=TokenResponse)
def login(payload: LoginRequest, request: Request, db: Session = Depends(get_db)):
    rate_limit_check(f"auth_login:{request.client.host if request.client else 'local'}", max_requests=40)
    user = db.query(User).filter(User.email == payload.email.lower()).first()
    if not user or not verify_password(payload.password, user.hashed_password):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid email or password.")
    if not user.is_active:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="This account has been deactivated.")

    user.last_login_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(user)

    log_audit_event(
        db, user.id, "USER_LOGIN", "user", str(user.id),
        {"method": "password"}, request.client.host if request.client else None,
    )
    token = create_access_token({"sub": str(user.id), "role": user.role.slug if user.role else ""})
    return TokenResponse(access_token=token, user=serialize_user(user))


@router.post("/igot-sso-mock", response_model=TokenResponse)
def igot_sso_mock_login(payload: IGOTSSOCallbackRequest, request: Request, db: Session = Depends(get_db)):
    """
    Demonstrates iGOT Karmayogi SSO adapter flow using clearly labeled sandbox demo accounts.
    """
    user = db.query(User).filter(User.email == payload.demo_email.lower(), User.is_demo_account.is_(True)).first()
    if not user:
        raise HTTPException(status_code=404, detail="Selected demo SSO profile was not found.")
    user.last_login_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(user)

    log_audit_event(
        db, user.id, "IGOT_SSO_MOCK_LOGIN", "user", str(user.id),
        {"provider": "igot_karmayogi_mock"}, request.client.host if request.client else None,
    )
    token = create_access_token({"sub": str(user.id), "role": user.role.slug if user.role else ""})
    return TokenResponse(access_token=token, user=serialize_user(user))


@router.post("/logout")
def logout(request: Request, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    log_audit_event(
        db, current_user.id, "USER_LOGOUT", "user", str(current_user.id),
        {}, request.client.host if request.client else None,
    )
    return {"message": "Logged out successfully."}


@router.get("/me")
def get_me(current_user: User = Depends(get_current_user)):
    return serialize_user(current_user)


@router.post("/forgot-password")
def forgot_password(payload: ForgotPasswordRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == payload.email.lower()).first()
    if not user:
        return {"message": "If an account exists for this email, a demo reset token has been generated."}
    token = secrets.token_urlsafe(24)
    user.reset_token = token
    db.commit()
    return {
        "message": "Demo password reset token generated (SMTP disabled in local demo mode).",
        "demo_reset_token": token,
    }


@router.post("/reset-password")
def reset_password(payload: ResetPasswordRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.reset_token == payload.token).first()
    if not user:
        raise HTTPException(status_code=400, detail="Invalid or expired reset token.")
    user.hashed_password = hash_password(payload.new_password)
    user.reset_token = None
    db.commit()
    return {"message": "Password has been reset successfully. You may now sign in."}

