# AI Job Search Agent

A small web app that looks for current AI and ML openings on LinkedIn, Naukri, and Indeed. You describe the role you want, and a LangGraph agent searches the live web with Tavily, has a Groq-hosted LLM pull the job details out of those results, and shows the listings with links back to each posting.

## What happens on a search

1. You enter a role, years of experience, a location, and a list of skills.
2. The app turns those inputs into a Boolean search string that is restricted to the three job sites.
3. A ReAct agent runs that query through Tavily's search tool and reads the results.
4. The model formats each job it finds (title, company, location, experience, skills, apply link). The system prompt forbids it from using anything outside the search results.
5. Every URL in the answer is collected and listed separately under Sources.

## Stack

- **Agent:** LangGraph's `create_react_agent`
- **LLM:** Groq, serving `openai/gpt-oss-20b` through `langchain-groq`
- **Search:** Tavily via `langchain-tavily`, using advanced depth and 5 results per query
- **Backend:** FastAPI with Uvicorn, plus Pydantic for the response model
- **Frontend:** React 18 and Vite, with `react-markdown` and `remark-gfm` for rendering results

## Interface

The page has three areas:

- **Your API Keys:** two password-style fields for Groq and Tavily keys
- **Search Criteria:** role, experience, location, and skills (prefilled with sample values)
- **Job Results and Sources:** the formatted listings, followed by the extracted links, which open in a new tab

## Getting API keys

You need one key from each service. Both have free tiers:

- Groq: https://console.groq.com
- Tavily: https://app.tavily.com

Paste the keys into the page each time you search. The app does not read them from a `.env` file.

## How the search query is built

For role "Generative AI Engineer", experience "3 to 5", location "Bengaluru, India", and skills "RAG, LLM, LangChain", the query looks like this:

```
("Generative AI Engineer" OR "AI Engineer" OR "ML Engineer" OR "Generative AI Engineer")
AND ("3 to 5 years" OR "3 to 5 yrs" OR "3-5 years")
AND ("Bengaluru, India")
AND ("RAG" OR "LLM" OR "LangChain")
AND ("job" OR "hiring" OR "opening" OR "vacancy")
AND (site:linkedin.com/jobs OR site:naukri.com OR site:indeed.com)
```

Skills are joined with `OR`, so a posting only needs to mention one of them. The "AI Engineer" and "ML Engineer" alternatives are always included, and the three site filters are always applied.

## Project layout

```
Job-Search-Agent-main/
├── app.py              # FastAPI server; serves the API and the built UI; launches the browser
├── agent.py            # Query builder, system prompt, LangGraph agent, Groq and Tavily setup
├── requirements.txt    # Python dependencies (pinned)
├── .python-version     # Python 3.12
├── .gitignore
└── frontend/
    ├── src/App.jsx     # The single React component
    ├── vite.config.js  # Dev proxy for /api to the backend
    ├── package.json
    └── dist/           # Built UI (created automatically)
```

## Running it locally

You need Python 3.12 or newer. Node.js 18 or newer is only needed if the React build has to run.

```bash
python3.12 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
python app.py
```

`python app.py` starts the server at http://127.0.0.1:8000 and opens your browser. On the first run, and any time files under `frontend/` change, it runs `npm install` (first run only) and `npm run build`. If npm is missing but a previous build exists, it serves that build instead.

With uv, you can use `uv venv && source .venv/bin/activate && uv pip install -r requirements.txt && python app.py`.

Environment variables you can set:

- `PORT` (default `8000`)
- `HOST` (default `127.0.0.1`)
- `NO_BROWSER=1` to skip opening the browser

If the UI is already built, `uvicorn app:app` also works.

### Frontend development

Run `python app.py` in one terminal, then run `npm run dev` inside `frontend/` in another. Open the Vite URL it prints. Vite forwards `/api` requests to the Python server on port 8000.

## Rate limits

Groq's free tier caps daily tokens. If you hit the limit, wait for it to reset, or change the `model=` argument in `agent.py` to a different Groq model.

## Privacy and security

- Keys are typed into masked fields and sent in the body of the `POST /api/search` request. They are passed on to Groq and Tavily only, and the code does not store or log them.
- Each search creates a new agent using the keys from that request.
- If you host this publicly, serve it over HTTPS, because the keys travel from the browser to your server.
- `agent.py` uses the operating system's trusted certificates, which helps on networks that re-sign HTTPS traffic with a company root certificate.
