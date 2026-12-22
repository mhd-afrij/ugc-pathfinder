from __future__ import annotations

import os
import tempfile
from dataclasses import asdict
from pathlib import Path
from typing import Any

from fastapi import FastAPI, File, Form, Header, HTTPException, UploadFile
from pydantic import BaseModel

from app.extractor import extract_ugc_handbook

app = FastAPI(
    title="UGC Pathfinder PDF Extraction Service",
    version="1.0.0",
    description="Extracts UGC Sri Lanka Student Handbook metadata, Uni-Codes, and Section 9 district cut-off tables.",
)

API_KEY = os.getenv("PDF_SERVICE_API_KEY", "dev-internal-pdf-service-key")
MAX_UPLOAD_BYTES = int(os.getenv("MAX_UPLOAD_SIZE_MB", "25")) * 1024 * 1024


class ExtractPathRequest(BaseModel):
    file_path: str
    admission_year_hint: str | None = None


def _verify_key(x_api_key: str | None) -> None:
    if API_KEY and x_api_key != API_KEY:
        raise HTTPException(status_code=401, detail="Invalid PDF service API key")


@app.get("/health")
def health() -> dict[str, Any]:
    return {"status": "ok", "service": "ugc-pdf-service"}


@app.post("/extract/by-path")
def extract_by_path(
    payload: ExtractPathRequest,
    x_api_key: str | None = Header(default=None),
) -> dict[str, Any]:
    _verify_key(x_api_key)
    target = Path(payload.file_path)
    if not target.exists() or target.suffix.lower() != ".pdf":
        raise HTTPException(status_code=400, detail="Valid PDF file_path is required")
    res = extract_ugc_handbook(target, admission_year_hint=payload.admission_year_hint)
    return asdict(res)


@app.post("/extract/upload")
async def extract_upload(
    file: UploadFile = File(...),
    admission_year_hint: str | None = Form(default=None),
    x_api_key: str | None = Header(default=None),
) -> dict[str, Any]:
    _verify_key(x_api_key)
    if not file.filename or not file.filename.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Only PDF files are supported")
    if file.content_type not in ("application/pdf", "application/octet-stream"):
        raise HTTPException(status_code=400, detail="Invalid MIME type; expected application/pdf")

    content = await file.read()
    if len(content) > MAX_UPLOAD_BYTES:
        raise HTTPException(status_code=413, detail="PDF exceeds maximum allowed upload size")

    with tempfile.NamedTemporaryFile(suffix=".pdf", delete=False) as tmp:
        tmp.write(content)
        tmp_path = Path(tmp.name)

    try:
        res = extract_ugc_handbook(tmp_path, admission_year_hint=admission_year_hint)
        data = asdict(res)
        data["file_name"] = file.filename
        return data
    finally:
        if tmp_path.exists():
            tmp_path.unlink()
