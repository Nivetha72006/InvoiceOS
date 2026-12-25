import os
import shutil
import uuid
from fastapi import APIRouter, Depends, File, HTTPException, UploadFile

from app.agents.intake_agent import compute_sha256, detect_document_type
from app.api.routes.auth import get_current_user
from app.database.queries import record_user_activity, save_upload_record

router = APIRouter()
UPLOAD_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "../../../uploads"))
os.makedirs(UPLOAD_DIR, exist_ok=True)

ALLOWED_TYPES = {"PDF", "Spreadsheet", "Image / Scanned", "Email / Text"}


@router.post("/upload")
async def upload_file(file: UploadFile = File(...), current_user: dict = Depends(get_current_user)):
    filename = file.filename or "document"
    safe_name = os.path.basename(filename)
    doc_type = detect_document_type(filename)
    if doc_type not in ALLOWED_TYPES:
        msg = f"Unsupported file type for '{safe_name}'. Upload a PDF, Excel/CSV, Image, or Text/EML invoice or timesheet."
        record_user_activity(current_user["id"], f"Rejected '{safe_name}': {msg}", "rose")
        raise HTTPException(
            status_code=400,
            detail=msg,
        )

    file_id = str(uuid.uuid4())
    file_path = os.path.abspath(os.path.join(UPLOAD_DIR, f"{file_id}_{safe_name}"))

    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    size_bytes = os.path.getsize(file_path)
    if size_bytes == 0:
        os.remove(file_path)
        msg = f"Uploaded file '{safe_name}' is empty (0 bytes)."
        record_user_activity(current_user["id"], f"Rejected '{safe_name}': {msg}", "rose")
        raise HTTPException(status_code=400, detail=msg)

    sha256 = compute_sha256(file_path)
    save_upload_record(
        file_id=file_id,
        user_id=current_user["id"],
        filename=safe_name,
        file_path=file_path,
        sha256=sha256,
        size_bytes=size_bytes,
    )

    return {
        "file_id": file_id,
        "filename": safe_name,
        "file_path": file_path,
        "sha256": sha256,
        "size_bytes": size_bytes,
        "document_type": doc_type,
        "status": "uploaded",
    }