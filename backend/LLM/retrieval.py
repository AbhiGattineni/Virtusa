import json
from pathlib import Path

KB_DIR = Path(__file__).resolve().parent.parent / "knowledge_base"

FILE_TEXT = {
    "faqs.json": lambda item: f"{item['question']} {item['answer']}",
    "policies.json": lambda item: f"{item['title']} {item['content']}",
    "sample_tickets.json": lambda item: f"{item['subject']} {item['body']}",
    "historical_responses.json": lambda item: (
        f"{item['customer_query']} {item['approved_response']}"
    ),
}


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
    return documents


def retrieve(query: str, top_k: int = 5) -> dict:
    words = [word.lower() for word in query.split() if len(word) > 2]
    if not words:
        return {"ids": [], "context": ""}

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

    return {
        "ids": [doc["id"] for _, doc in top],
        "context": "\n\n".join(
            f"[{doc['id']}] ({doc['file']})\n{doc['text'][:400]}"
            for _, doc in top
        ),
    }
