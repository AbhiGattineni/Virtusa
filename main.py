from fastapi import FastAPI
from pydantic import BaseModel
from enum import Enum

app = FastAPI()

class Status(str,Enum):
    open="open"
    closed="closed"

class Query(BaseModel):
    customer_name: str
    query_text: str

@app.get("/")
def read_root():
    return {"Hello": "World"}

@app.post("/api/query/submit")
def submit_query(data: Query):
    print(data)
