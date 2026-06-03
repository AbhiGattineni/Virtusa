# Customer Support AI Assistant

Human-in-the-loop support: agents review AI drafts before sending.

## Env files

**`backend/.env`**

```
OPENAI_API_KEY=your_openai_api_key
```

**`frontend/.env`**

```
VITE_API_URL=http://127.0.0.1:8000
```

`VITE_API_URL` must match the backend host/port.

---

## Backend

1. Go to the backend folder:
   ```bash
   cd backend
   ```
2. Create `backend/.env` with `OPENAI_API_KEY` (see **Env files** above).
3. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```
4. Start the API:
   ```bash
   uvicorn main:app --reload --host 127.0.0.1 --port 8000
   ```
5. Open http://127.0.0.1:8000

---

## Frontend

Run after the backend is up.

1. Go to the frontend folder:
   ```bash
   cd frontend
   ```
2. Create `frontend/.env` with `VITE_API_URL` (see **Env files** above).
3. Install dependencies:
   ```bash
   npm install
   ```
4. Start the dev server:
   ```bash
   npm run dev
   ```
5. Open http://localhost:5173
