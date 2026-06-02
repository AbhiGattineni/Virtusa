from fastapi import FastAPI
from fastapi.responses import JSONResponse
from pydantic import BaseModel
from enum import Enum
import uuid
import json
from datetime import datetime, timezone
from pathlib import Path

DATA_DIR = Path(__file__).parent / "data"
QUERIES_FILE = DATA_DIR / "queries.json"
DRAFTS_FILE = DATA_DIR / "drafts.json"

app = FastAPI()

class Status(str,Enum):
    pending = "pending"
    approved = "approved"
    rejected = "rejected"
    edited = "edited"

class Query(BaseModel):
    customer_name: str
    query_text: str

class EditQuery(BaseModel):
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

@app.get("/")
def read_root():
    return {"Hello": "World"}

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

    drafts = load_drafts()
    drafts.append({
        "id": str(uuid.uuid4()),
        "query_id": record["id"],
        "ai_draft": "LLM IS NOT INITIATED YET",
        "source_ref": "LLM IS NOT INITIATED YET",
        "created_at": datetime.now(timezone.utc).isoformat(),
    })

    save_drafts(drafts)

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
    queries = load_queries()
    data = {}

    for query in queries:
        if query.get("id") == id:
            query["status"] = Status.approved.value
            data = query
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
    queries = load_queries()
    data = {}

    for query in queries:
        if query.get("id") == id:
            query["status"] = Status.rejected.value
            data = query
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
def edit_query(id: str, body: EditQuery):

    if not body.edited_query_text:
        return JSONResponse(
            status_code=404,
            content={"message": "Query id not found"}
        )

    drafts = load_drafts()
    
    for draft in drafts:
        if draft.get("query_id") == id:
            draft["final_draft"] = body.edited_query_text
            draft["updated_at"] = datetime.now(timezone.utc).isoformat()
            break
    
    save_drafts(drafts)
    queries = load_queries()

    for query in queries:
        if query.get("id") == id:
            query["status"] = Status.edited.value
            data = query
            break

    save_queries(queries)
    
    return JSONResponse(
            status_code=200,
            content={"message": "Query updated successful"}
        )

