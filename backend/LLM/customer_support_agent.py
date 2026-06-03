from langchain.agents import create_agent
from pydantic import BaseModel, Field

from dotenv import load_dotenv
from pathlib import Path
import os

load_dotenv(Path(__file__).resolve().parent.parent / ".env")

OPENAI_API_KEY = os.getenv("OPENAI_API_KEY")

class Format(BaseModel):
    response: str = Field(description="Response for the query")
    sources: list[str] = Field(description="list of sources")

def support_agent(prompt: str):
    agent = create_agent(
        model="openai:gpt-5.4",
        system_prompt="You draft NovaDesk support replies for a human agent to review before sending. Use only the provided context from our knowledge base: faqs.json, policies.json, sample_tickets.json, and historical_responses.json. Do not invent policies, prices, or timelines. If context is insufficient, say so and suggest escalation. Be professional and concise. Cite sources as [faq-xxx], [policy-xxx], [ticket-xxxx], or [hist-xxx]. Do not give legal advice or promise refunds unless context supports it.",
        response_format=Format,
    )

    result = agent.invoke(
        {"messages": [{"role": "user", "content": prompt}]}
    )
    print(result["structured_response"])
    return(result["structured_response"])