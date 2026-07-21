from fastapi import APIRouter, Depends, HTTPException
from sqlmodel import Session
from app.database import get_session
from app.models import CompanyProfile
from app.schemas import CompanyProfileBase, CompanyProfileResponse

router = APIRouter(prefix="/api/company-profile", tags=["Company"])

@router.get("/", response_model=CompanyProfileResponse)
def get_profile(session: Session = Depends(get_session)):
    profile = session.get(CompanyProfile, 1)
    if not profile:
        raise HTTPException(status_code=404, detail="Company profile not found")
    return profile

@router.put("/", response_model=CompanyProfileResponse)
def update_profile(data: CompanyProfileBase, session: Session = Depends(get_session)):
    profile = session.get(CompanyProfile, 1)
    if not profile:
        profile = CompanyProfile(id=1, **data.model_dump())
        session.add(profile)
    else:
        for key, value in data.model_dump().items():
            setattr(profile, key, value)
    session.commit()
    session.refresh(profile)
    return profile
