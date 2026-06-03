from langchain.agents import create_agent
from pydantic import BaseModel, Field

import os

from LLM.retrieval import retrieve

OPENAI_API_KEY = os.getenv("OPENAI_API_KEY")


class Format(BaseModel):
    response: str = Field(description="Response for the query")
    sources: list[str] = Field(description="list of sources")


class AgentResult(BaseModel):
    response: str
    sources: list[str]
    confidence: float
    confidence_level: str


def _build_prompt(customer_name: str, query: str, kb: dict) -> str:
    context = kb["context"] or "No matching KB content."
    return (
        f"Customer: {customer_name}\n"
        f"Query: {query}\n\n"
        f"Retrieved context (use only this):\n{context}"
    )


def support_agent(query: str, customer_name: str = "N/A") -> AgentResult:
    agent = create_agent(
        model="openai:gpt-5.4",
        system_prompt=(
            "You draft NovaDesk support replies for a human agent to review before sending. "
            "Use only the provided context from our knowledge base: faqs.json, policies.json, "
            "sample_tickets.json, and historical_responses.json. Do not invent policies, prices, "
            "or timelines. If context is insufficient, say so and suggest escalation. "
            "Be professional and concise. Cite sources as [faq-xxx], [policy-xxx], "
            "[ticket-xxxx], or [hist-xxx]. Do not give legal advice or promise refunds "
            "unless context supports it."
        ),
        response_format=Format,
    )

    kb = retrieve(query)
    result = agent.invoke(
        {
            "messages": [
                {"role": "user", "content": _build_prompt(customer_name, query, kb)}
            ]
        }
    )
    parsed = result["structured_response"]
    sources = parsed.sources
    if not sources:
        sources = kb["ids"] if kb["ids"] else ["NA"]
    return AgentResult(
        response=parsed.response,
        sources=sources,
        confidence=kb["confidence"],
        confidence_level=kb["confidence_level"],
    )


def fallback_agent_result(query: str) -> AgentResult:
    kb = retrieve(query)
    sources = kb["ids"] if kb["ids"] else ["none"]
    return AgentResult(
        response=(
            "We couldn't generate an AI draft right now. Please use a standard macro or escalate.\n"
            f"Retrieved sources: {', '.join(sources)}"
        ),
        sources=kb["ids"] if kb["ids"] else ["NA"],
        confidence=kb["confidence"],
        confidence_level="low",
    )
