from fastapi import FastAPI, APIRouter, UploadFile, File, Form, HTTPException
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
import json
import uuid
import asyncio
import re
from datetime import datetime, timezone
from pathlib import Path
from typing import List, Optional
import PyPDF2
import io
import resend
from emergentintegrations.llm.chat import LlmChat, UserMessage

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Resend setup
resend.api_key = os.environ.get('RESEND_API_KEY', '')
SENDER_EMAIL = os.environ.get('SENDER_EMAIL', 'onboarding@resend.dev')

# Create the main app
app = FastAPI()
api_router = APIRouter(prefix="/api")

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)


def extract_pdf_text(file_bytes: bytes) -> str:
    reader = PyPDF2.PdfReader(io.BytesIO(file_bytes))
    text = ""
    for page in reader.pages:
        text += page.extract_text() or ""
    return text.strip()


async def analyze_resume_with_ai(resume_text: str, role: str) -> dict:
    role_context = f"The candidate is applying for: {role}" if role else "No specific role was provided. Evaluate using general best practices."

    system_message = "You are an expert resume analyst and career advisor. You analyze resumes with precision and provide actionable, structured feedback. Always respond with valid JSON only, no markdown formatting or code blocks."

    prompt = f"""Analyze the following resume and provide a detailed evaluation.

{role_context}

Resume Content:
---
{resume_text[:8000]}
---

Respond ONLY with a valid JSON object in this exact format (no markdown, no code blocks):
{{
    "score": <number 0-100>,
    "strengths": ["strength 1", "strength 2", "strength 3", "strength 4", "strength 5"],
    "missing_skills": ["missing skill 1", "missing skill 2", "missing skill 3"],
    "suggestions": ["suggestion 1", "suggestion 2", "suggestion 3", "suggestion 4"],
    "ats_feedback": "Detailed ATS compatibility feedback as a single paragraph...",
    "recommendation": "Final overall recommendation as a single paragraph..."
}}"""

    chat = LlmChat(
        api_key=os.environ.get('EMERGENT_LLM_KEY'),
        session_id=str(uuid.uuid4()),
        system_message=system_message
    ).with_model("anthropic", "claude-sonnet-4-5-20250929")

    response = await chat.send_message(UserMessage(text=prompt))

    try:
        response_text = response.strip()
        if response_text.startswith("```"):
            lines = response_text.split('\n')
            response_text = '\n'.join(lines[1:-1])
        result = json.loads(response_text)
    except json.JSONDecodeError:
        json_match = re.search(r'\{[\s\S]*\}', response)
        if json_match:
            result = json.loads(json_match.group())
        else:
            logger.error(f"Failed to parse AI response: {response[:500]}")
            raise HTTPException(status_code=500, detail="Failed to parse AI response")

    return result


def generate_email_html(analysis: dict, role: str) -> str:
    role_text = role if role else "General Evaluation"
    score = analysis.get('score', 0)

    if score >= 80:
        score_color = "#10B981"
    elif score >= 60:
        score_color = "#F59E0B"
    else:
        score_color = "#EF4444"

    strengths_html = "".join([f"<li style='padding:6px 0;color:#374151;'>{s}</li>" for s in analysis.get('strengths', [])])
    missing_html = "".join([f"<li style='padding:6px 0;color:#374151;'>{s}</li>" for s in analysis.get('missing_skills', [])])
    suggestions_html = "".join([f"<li style='padding:6px 0;color:#374151;'>{s}</li>" for s in analysis.get('suggestions', [])])

    return f"""<html>
<body style="margin:0;padding:0;background-color:#F4F4F5;font-family:Arial,Helvetica,sans-serif;">
<table width="100%" cellpadding="0" cellspacing="0" style="background-color:#F4F4F5;padding:40px 20px;">
<tr><td align="center">
<table width="600" cellpadding="0" cellspacing="0" style="background-color:#FFFFFF;border:1px solid #E4E4E7;">
<tr><td style="background-color:#09090B;padding:32px 40px;">
<h1 style="margin:0;color:#FFFFFF;font-size:24px;font-weight:700;">IntervifyAI</h1>
<p style="margin:8px 0 0;color:#A1A1AA;font-size:14px;">Resume Analysis Report</p>
</td></tr>
<tr><td style="padding:40px;">
<table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:32px;">
<tr>
<td><p style="margin:0 0 4px;color:#71717A;font-size:12px;text-transform:uppercase;letter-spacing:2px;">RESUME SCORE</p>
<p style="margin:0;color:{score_color};font-size:48px;font-weight:800;font-family:monospace;">{score}<span style="font-size:20px;color:#71717A;">/100</span></p></td>
<td style="text-align:right;vertical-align:top;">
<p style="margin:0 0 4px;color:#71717A;font-size:12px;text-transform:uppercase;letter-spacing:2px;">TARGET ROLE</p>
<p style="margin:0;color:#09090B;font-size:16px;font-weight:600;">{role_text}</p></td>
</tr></table>
<div style="margin-bottom:28px;">
<h2 style="margin:0 0 12px;color:#09090B;font-size:16px;font-weight:700;border-bottom:2px solid #0047FF;padding-bottom:8px;">Strengths</h2>
<ul style="margin:0;padding-left:20px;list-style-type:disc;">{strengths_html}</ul></div>
<div style="margin-bottom:28px;">
<h2 style="margin:0 0 12px;color:#09090B;font-size:16px;font-weight:700;border-bottom:2px solid #FF3366;padding-bottom:8px;">Missing Skills</h2>
<ul style="margin:0;padding-left:20px;list-style-type:disc;">{missing_html}</ul></div>
<div style="margin-bottom:28px;">
<h2 style="margin:0 0 12px;color:#09090B;font-size:16px;font-weight:700;border-bottom:2px solid #F59E0B;padding-bottom:8px;">Improvement Suggestions</h2>
<ul style="margin:0;padding-left:20px;list-style-type:disc;">{suggestions_html}</ul></div>
<div style="margin-bottom:28px;">
<h2 style="margin:0 0 12px;color:#09090B;font-size:16px;font-weight:700;border-bottom:2px solid #10B981;padding-bottom:8px;">ATS Compatibility</h2>
<p style="margin:0;color:#374151;line-height:1.6;">{analysis.get('ats_feedback', '')}</p></div>
<div style="background-color:#F4F4F5;padding:20px;margin-top:24px;">
<h2 style="margin:0 0 8px;color:#09090B;font-size:16px;font-weight:700;">Final Recommendation</h2>
<p style="margin:0;color:#374151;line-height:1.6;">{analysis.get('recommendation', '')}</p></div>
</td></tr>
<tr><td style="background-color:#F4F4F5;padding:20px 40px;text-align:center;">
<p style="margin:0;color:#71717A;font-size:12px;">Generated by IntervifyAI | AI-Powered Resume Analysis</p>
</td></tr></table>
</td></tr></table>
</body></html>"""


async def send_email_report(email: str, analysis: dict, role: str) -> bool:
    if not os.environ.get('RESEND_API_KEY') or os.environ.get('RESEND_API_KEY') == 're_your_api_key_here':
        logger.warning("RESEND_API_KEY not configured, skipping email")
        return False

    html_content = generate_email_html(analysis, role)
    score = analysis.get('score', 0)

    params = {
        "from": SENDER_EMAIL,
        "to": [email],
        "subject": f"IntervifyAI Report - Resume Score: {score}/100",
        "html": html_content
    }

    try:
        result = await asyncio.to_thread(resend.Emails.send, params)
        logger.info(f"Email sent to {email}, id: {result.get('id')}")
        return True
    except Exception as e:
        logger.error(f"Failed to send email: {str(e)}")
        return False


@api_router.get("/")
async def root():
    return {"message": "IntervifyAI API is running"}


@api_router.post("/analyze")
async def analyze_resume(
    file: UploadFile = File(...),
    role: str = Form(""),
    email: str = Form("")
):
    if not file.filename.lower().endswith('.pdf'):
        raise HTTPException(status_code=400, detail="Only PDF files are accepted")

    file_bytes = await file.read()
    
    try:
        resume_text = extract_pdf_text(file_bytes)
    except Exception as e:
        logger.error(f"PDF extraction error: {str(e)}")
        raise HTTPException(status_code=400, detail="Could not read the PDF file. Please ensure it is a valid PDF.")

    if not resume_text or len(resume_text.strip()) < 50:
        raise HTTPException(status_code=400, detail="Could not extract sufficient text from the PDF. Please ensure it contains readable text (not scanned images).")

    analysis = await analyze_resume_with_ai(resume_text, role)

    email_sent = False
    if email:
        email_sent = await send_email_report(email, analysis, role)

    analysis_record = {
        "id": str(uuid.uuid4()),
        "role": role,
        "email": email,
        "score": analysis.get('score', 0),
        "analysis": analysis,
        "email_sent": email_sent,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.analyses.insert_one(analysis_record)

    return {
        "score": analysis.get('score', 0),
        "strengths": analysis.get('strengths', []),
        "missing_skills": analysis.get('missing_skills', []),
        "suggestions": analysis.get('suggestions', []),
        "ats_feedback": analysis.get('ats_feedback', ''),
        "recommendation": analysis.get('recommendation', ''),
        "email_sent": email_sent
    }


app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
