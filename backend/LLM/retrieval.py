import json
from pathlib import Path

KB_DIR = Path(__file__).resolve().parent.parent / "knowledge_base"
DATA_DIR = Path(__file__).resolve().parent.parent / "data"
QUERIES_FILE = DATA_DIR / "queries.json"
DRAFTS_FILE = DATA_DIR / "drafts.json"

FILE_TEXT = {
    "faqs.json": lambda item: f"{item['question']} {item['answer']}",
    "policies.json": lambda item: f"{item['title']} {item['content']}",
    "sample_tickets.json": lambda item: f"{item['subject']} {item['body']}",
    "historical_responses.json": lambda item: (
        f"{item['customer_query']} {item['approved_response']}"
    ),
}


def _read_json_list(path: Path) -> list:
    if not path.exists():
        return []
    text = path.read_text(encoding="utf-8").strip()
    if not text:
        return []
    return json.loads(text)


def _load_approved_tickets() -> list[dict]:
    """Agent-approved queries from runtime data (queries + drafts)."""
    queries = _read_json_list(QUERIES_FILE)
    drafts = _read_json_list(DRAFTS_FILE)
    draft_by_query = {draft["query_id"]: draft for draft in drafts}

    documents = []
    for query in queries:
        if query.get("status") != "approved":
            continue
        draft = draft_by_query.get(query["id"])
        if not draft:
            continue
        approved_response = (draft.get("final_draft") or draft.get("ai_draft") or "").strip()
        if not approved_response:
            continue
        customer_query = query.get("query_text", "")
        documents.append(
            {
                "id": f"ticket-{query['id']}",
                "file": "approved_tickets",
                "text": f"{customer_query} {approved_response}".lower(),
                "tags": [tag.lower() for tag in query.get("tags", [])],
            }
        )
    return documents


def _load_documents() -> list[dict]:
    documents = []
    for filename, get_text in FILE_TEXT.items():
        path = KB_DIR / filename
        if not path.exists():
            continue
        for item in json.loads(path.read_text(encoding="utf-8")):
            documents.append(
                {
                    "id": item["id"],
                    "file": filename,
                    "text": get_text(item).lower(),
                    "tags": [tag.lower() for tag in item.get("tags", [])],
                }
            )
    documents.extend(_load_approved_tickets())
    return documents


def _confidence_from_scored(words: list[str], top: list[tuple[int, dict]]) -> tuple[float, str]:
    if not words or not top:
        return 0.0, "low"

    max_score = top[0][0]
    confidence = min(1.0, max_score / (len(words) * 2))

    if max_score < 3:
        return confidence, "low"
    if confidence >= 0.6:
        return confidence, "high"
    if confidence >= 0.3:
        return confidence, "medium"
    return confidence, "low"


def retrieve(query: str, top_k: int = 5) -> dict:
    words = [word.lower() for word in query.split() if len(word) > 2]
    if not words:
        return {
            "ids": [],
            "context": "",
            "confidence": 0.0,
            "confidence_level": "low",
        }

    scored = []
    for doc in _load_documents():
        score = 0
        for word in words:
            if word in doc["text"]:
                score += 1
            if word in doc["tags"]:
                score += 2
        if score > 0:
            scored.append((score, doc))

    scored.sort(key=lambda item: item[0], reverse=True)
    top = scored[:top_k]
    confidence, confidence_level = _confidence_from_scored(words, top)

    return {
        "ids": [doc["id"] for _, doc in top],
        "context": "\n\n".join(
            f"[{doc['id']}] ({doc['file']})\n{doc['text'][:400]}"
            for _, doc in top
        ),
        "confidence": confidence,
        "confidence_level": confidence_level,
    }
