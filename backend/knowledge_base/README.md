# Knowledge Base (Synthetic Data)

All content in this folder is **synthetic and de-identified**, created for the Customer Support AI Assistant POC. It represents a fictional B2B SaaS product called **NovaDesk** (project management & team collaboration).

## Files

| File | Purpose | Record count |
|------|---------|--------------|
| `faqs.json` | Common questions and official answers | 20 |
| `policies.json` | Refund, billing, security, SLA, and account policies | 12 |
| `sample_tickets.json` | Representative inbound support tickets | 15 |
| `historical_responses.json` | Past AI drafts vs agent-approved replies (for tone/accuracy reference) | 12 |

## Schema overview

Each file is a JSON array of objects. Shared fields where applicable:

- `id` — stable identifier for citations and audit trails
- `category` / `tags` — for keyword or semantic retrieval
- `source` — always `"synthetic"` for governance documentation

## Suggested retrieval use

1. **Validation step**: Match customer query keywords/tags against `faqs.json` and `policies.json`.
2. **Draft grounding**: Pass top-k FAQ/policy snippets + similar `sample_tickets.json` / `historical_responses.json` entries into the LLM context.
3. **Low confidence**: If no FAQ/policy match above your threshold, flag for human review rather than inventing policy details.

## Assumptions

- Company locale: US English; support hours Mon–Fri 9am–6pm ET.
- Plans: Free, Pro ($12/user/mo), Business ($24/user/mo).
- All customer names and emails in tickets are fictional.
