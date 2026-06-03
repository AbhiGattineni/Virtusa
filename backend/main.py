from pathlib import Path

from dotenv import load_dotenv

load_dotenv(Path(__file__).resolve().parent / ".env")

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel
from enum import Enum
import uuid
import json
from datetime import datetime, timezone

from LLM.customer_support_agent import fallback_agent_result, support_agent

DATA_DIR = Path(__file__).parent / "data"
QUERIES_FILE = DATA_DIR / "queries.json"
DRAFTS_FILE = DATA_DIR / "drafts.json"
AUDIT_FILE = DATA_DIR / "audit_logs.json"

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class Status(str,Enum):
    pending = "pending"
    approved = "approved"
    rejected = "rejected"
    edited = "edited"

class Query(BaseModel):
    customer_name: str
    query_text: str

class EditLlmResponse(BaseModel):
    edited_query_text: str

def load_queries() -> list[dict]:
    if not QUERIES_FILE.exists():
        return []
    text = QUERIES_FILE.read_text(encoding="utf-8").strip()
    if not text:
        return []
    return json.loads(text)

def save_queries(queries: list[dict])-> None:
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    with QUERIES_FILE.open("w", encoding="utf-8") as f:
        json.dump(queries, f, indent=2)

def load_drafts() -> list[dict]:
    if not DRAFTS_FILE.exists():
        return []
    text = DRAFTS_FILE.read_text(encoding="utf-8").strip()
    if not text:
        return []
    return json.loads(text)

def save_drafts(drafts: list[dict]) -> None:
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    with DRAFTS_FILE.open("w", encoding="utf-8") as f:
        json.dump(drafts, f, indent=2)

def load_audit_logs() -> list[dict]:
    if not AUDIT_FILE.exists():
        return []
    text = AUDIT_FILE.read_text(encoding="utf-8").strip()
    if not text:
        return []
    return json.loads(text)

def save_audit_logs(audit_logs: list[dict]) -> None:
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    with AUDIT_FILE.open("w", encoding="utf-8") as f:
        json.dump(audit_logs, f, indent=2)

def get_draft_by_query_id(query_id: str) -> dict | None:
    for draft in load_drafts():
        if draft.get("query_id") == query_id:
            return draft
    return None

def get_audit_draft_texts(draft: dict) -> tuple[str, str]:
    original_draft = draft["ai_draft"]
    final_draft = draft.get("final_draft") or draft["ai_draft"]
    return original_draft, final_draft

def add_audit_log(
    query_id: str,
    status: str,
    original_draft,
    final_draft,
) -> dict:
    audit_log = {
        "id": str(uuid.uuid4()),
        "query_id": query_id,
        "status": status,
        "original_draft": original_draft,
        "final_draft": final_draft,
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    audit_logs = load_audit_logs()
    audit_logs.append(audit_log)
    save_audit_logs(audit_logs)
    return audit_log

@app.post("/api/query/submit")
def submit_query(data: Query):
    if data.query_text is None:
        return JSONResponse(
            status_code=400,
            content={"message": "Query text cannot be empty"}
        )
    
    record = {
        "id": str(uuid.uuid4()),
        "customer_name": data.customer_name or "N/A",
        "query_text": data.query_text,
        "status": Status.pending.value,
        "created_at": datetime.now(timezone.utc).isoformat(),
    }

    queries = load_queries()
    queries.append(record)
    save_queries(queries)

    try:
        llm_response = support_agent(data.query_text, data.customer_name)
        draft_status = "generated"
        llm_error = False
    except Exception:
        llm_response = fallback_agent_result(data.query_text)
        draft_status = "fallback"
        llm_error = True

    drafts = load_drafts()
    drafts.append({
        "id": str(uuid.uuid4()),
        "query_id": record["id"],
        "ai_draft": llm_response.response,
        "source_ref": llm_response.sources,
        "confidence": llm_response.confidence,
        "confidence_level": llm_response.confidence_level,
        "draft_status": draft_status,
        "llm_error": llm_error,
        "created_at": datetime.now(timezone.utc).isoformat(),
    })

    save_drafts(drafts)

    add_audit_log(
        query_id=record["id"],
        status=Status.pending.value,
        original_draft= llm_response.response,
        final_draft= llm_response.response
    )

    return JSONResponse(
            status_code=200,
            content=record,
        )

@app.get("/api/query/list")
def get_query_list():
    queries = load_queries()

    return JSONResponse(
        status_code=200,
        content=queries
    )

@app.post("/api/query/{id}/approved")
def approve_query(id: str):
    draft = get_draft_by_query_id(id)
    if not draft:
        return JSONResponse(
            status_code=404,
            content={"message": "Draft not found for this query"},
        )

    original_draft, final_draft = get_audit_draft_texts(draft)
    queries = load_queries()
    data = {}

    for query in queries:
        if query.get("id") == id:
            query["status"] = Status.approved.value
            data = query

            add_audit_log(
                query_id=query["id"],
                status=Status.approved.value,
                original_draft=original_draft,
                final_draft=final_draft,
            )
            break
    
    if not data:
        return JSONResponse(
            status_code=404,
            content={"message": "Query id not found"}
        )
    
    save_queries(queries)

    return JSONResponse(
        status_code=200,
        content=data
    )

@app.post("/api/query/{id}/reject")
def reject_query(id: str):
    draft = get_draft_by_query_id(id)
    if not draft:
        return JSONResponse(
            status_code=404,
            content={"message": "Draft not found for this query"},
        )

    original_draft, final_draft = get_audit_draft_texts(draft)
    queries = load_queries()
    data = {}

    for query in queries:
        if query.get("id") == id:
            query["status"] = Status.rejected.value
            data = query

            add_audit_log(
                query_id=query["id"],
                status=Status.rejected.value,
                original_draft=original_draft,
                final_draft=final_draft,
            )
            break
    
    if not data:
        return JSONResponse(
            status_code=404,
            content={"message": "Query id not found"}
        )
    
    save_queries(queries)

    return JSONResponse(
        status_code=200,
        content=data
    )

@app.put("/api/query/{id}/edit")
def edit_query(id: str, body: EditLlmResponse):
    data = None
    original = None
    
    if not body.edited_query_text:
        return JSONResponse(
            status_code=404,
            content={"message": "Query id not found"}
        )

    drafts = load_drafts()
    
    for draft in drafts:
        if draft.get("query_id") == id:
            original = draft.get("final_draft") or draft.get("ai_draft")
            draft["final_draft"] = body.edited_query_text
            draft["updated_at"] = datetime.now(timezone.utc).isoformat()
            break
    
    save_drafts(drafts)
    queries = load_queries()

    for query in queries:
        if query.get("id") == id:
            query["status"] = Status.edited.value
            data = query

            add_audit_log(
                query_id=query["id"],
                status=Status.edited.value,
                original_draft= original,
                final_draft= body.edited_query_text
            )
            break

    if data is None:
        return JSONResponse(
            status_code=404,
            content={"message": "Query with this Id not found"}
        )

    save_queries(queries)

    return JSONResponse(
            status_code=200,
            content={"message": "Query updated successful"}
        )

@app.get("/api/audit/log")
def get_logs():
    audit_logs = load_audit_logs()

    return JSONResponse(
        status_code=200,
        content=audit_logs
    )

@app.get("/api/query/{id}/draft")
def get_query_draft(id: str):
    draft = get_draft_by_query_id(id)
    if not draft:
        return JSONResponse(
            status_code=404,
            content={"message": "Draft not found for this query"},
        )

    return JSONResponse(
        status_code=200,
        content={
            "query_id": id,
            "ai_draft": draft.get("ai_draft", ""),
            "final_draft": draft.get("final_draft"),
            "source_ref": draft.get("source_ref") or [],
            "confidence": draft.get("confidence", 0.0),
            "confidence_level": draft.get("confidence_level", "low"),
            "draft_status": draft.get("draft_status", "generated"),
            "llm_error": draft.get("llm_error", False),
        },
    )


@app.get("/api/query/{id}")
def get_query(id: str):
     queries = load_queries()

     for query in queries:
        if query.get("id") == id:
            return JSONResponse(
                status_code=200,
                content=query
            )

     return JSONResponse(
        status_code=404,
        content={"message":"No record found"}
     )

    

