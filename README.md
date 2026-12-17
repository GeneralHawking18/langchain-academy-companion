# LangChain Academy Companion

My study workspace for [LangChain Academy](https://academy.langchain.com/) courses. It has three parts:

1. **A scraping pipeline** (Python + Playwright) that collects lesson lists, Wistia video IDs and timestamped captions from a course you are enrolled in.
2. **A bilingual (English/Vietnamese) video player** that shows a lesson's video next to a transcript that scrolls with playback. It exists in two equivalent versions, React and Vue.
3. **Course notebooks**: the *Introduction to LangGraph* notebooks, partial Vietnamese translations, and my own re-implementations.

## Features

- **Course outline extraction.** Parses the course player sidebar HTML into a module → lesson → URL list.
- **Authenticated video discovery.** A headless Chromium (Playwright), logged in with your own browser cookies, opens each lesson and captures its Wistia media ID.
- **Transcript download.** Fetches Wistia captions with start and end timestamps and saves one JSON file per lesson plus module indexes.
- **Bilingual viewer:**
  - Wistia player with the transcript in a side panel (Side layout) or a bottom strip (Cinema layout)
  - Subtitles overlaid on the video
  - EN / VI / both toggle
  - Click a line to jump to that point in the video
  - The current line is highlighted and auto-scrolled
  - Collapsible module/lesson sidebar and a mobile layout
- **Notes and notebooks.** LangGraph course notebooks and LangGraph Studio graphs, Vietnamese translations, and lesson notes in `docs/summary_notes/`.

## Architecture

```
 course player HTML ─▶ extract_video_urls.py ─▶ langgraph-docs/course_data.json
                                                        │
 browser cookies ───▶ extract_jsonp_playwright.py ◀─────┘
                                │
                                ▼
                  langgraph-docs/transcript_url.json
                                │
                                ▼
                    download_transcripts.py ─▶ langgraph-docs/transcripts/      (EN)
                                                        │  translated by hand
                                                        ▼
                    verify_translations.py ──▶ langgraph-docs/transcripts_vi/   (EN + VI)
                                                        │
                    generate_course_data.py ◀───────────┘
                                │
                                ▼
          frontend/public/course_data.json ─▶ React viewer  (frontend/)
                                           ─▶ Vue viewer    (frontend-vue/)
```

| Path | Contents |
|---|---|
| `src/extract_video_urls.py` | Course sidebar HTML (`langgraph-docs/dom.xml`) → `langgraph-docs/course_data.json` |
| `src/extract_jsonp_playwright.py` | Logged-in Playwright crawl → Wistia IDs and caption URLs (`langgraph-docs/transcript_url.json`) |
| `src/download_transcripts.py` | Wistia captions → `langgraph-docs/transcripts/<module>/<lesson>.json` |
| `src/verify_translations.py` | Checks that every transcript in `transcripts_vi/` has its `*_vi` fields |
| `src/generate_course_data.py` | Merges `transcripts_vi/` into the single `course_data.json` the viewers load |
| `src/course_data.py` | Lesson list of *Introduction to LangChain (Python)*, kept as a reference snapshot |
| `frontend/` | React 18 + Vite + Tailwind viewer (`react-player`, `lucide-react`, `clsx`) |
| `frontend-vue/` | Vue 3 + Vite + Tailwind port of the same viewer (`lucide-vue-next`) |
| `src/en_notebooks/` | *Introduction to LangGraph* notebooks, modules 0–6, with `studio/` graphs |
| `src/vi_notebooks/` | Vietnamese translations of modules 0–1 and part of module 2 |
| `src/redo/` | My own re-implementations of the module 1 exercises (Gemini via `langchain-google-genai`) |
| `docs/` | Project report (Vietnamese), lesson notes, extracted video lists |

The scraped data (`langgraph-docs/`, `course_data.json`) is gitignored. It is personal, and the course content belongs to LangChain.

## Quick start

Requirements: Python 3.11+ with [`uv`](https://docs.astral.sh/uv/), and Node.js 18+ for the viewers.

```bash
uv sync                                  # Python deps (LangChain/LangGraph, Playwright, requests)
uv run playwright install chromium       # browser used by the scraper
cp .env.example .env                     # then fill in what you need
```

### 1. Build the course data

Run every step from the repository root. You must be enrolled in the course.

1. **Lesson list.** Open the course player, copy the HTML of the chapters sidebar, and save it as `langgraph-docs/dom.xml`. Then run:

   ```bash
   uv run python src/extract_video_urls.py
   ```

2. **Video IDs.**
   1. Export your `academy.langchain.com` cookies as a JSON array, for example with a cookie-editor browser extension.
   2. Save them to `data/cookies.txt`, or put them anywhere and set `ACADEMY_COOKIES_FILE`. Both locations stay out of git.
   3. Run:

      ```bash
      uv run --env-file .env python src/extract_jsonp_playwright.py
      ```

3. **Transcripts:**

   ```bash
   uv run python src/download_transcripts.py
   ```

4. **Translation.** This step is manual; no script does the translating.
   1. Copy `langgraph-docs/transcripts/` to `langgraph-docs/transcripts_vi/`.
   2. Add `name_vi`, `title_vi`, `module_name_vi` and per-line `text_vi` fields.
   3. Check the result:

      ```bash
      uv run python src/verify_translations.py
      ```

5. **Viewer data:**

   ```bash
   uv run python src/generate_course_data.py                                  # → frontend/public/course_data.json
   uv run python src/generate_course_data.py frontend-vue/public/course_data.json
   ```

### 2. Run a viewer

> **Status:** the `package.json` files for `frontend/` and `frontend-vue/` are not in the repository yet. An old `.gitignore` rule excluded every `*.json` file. Until they are restored, the two viewers can't be installed from a fresh clone.

```bash
cd frontend          # or: cd frontend-vue
npm install
npm run dev          # http://localhost:5173
```

Both viewers read `/course_data.json` from their `public/` folder and stream the videos from Wistia. A video only plays if your browser can access it.

### 3. Course notebooks

```bash
uv sync
# Open src/en_notebooks/... in Jupyter / VS Code with the .venv kernel.
# Notebooks ask for OPENAI_API_KEY / LANGSMITH_API_KEY / TAVILY_API_KEY, or read them from the environment.
```

## Configuration

All settings live in `.env`; see [`.env.example`](.env.example).

| Variable | Used by | Purpose |
|---|---|---|
| `ACADEMY_COOKIES_FILE` | `extract_jsonp_playwright.py` | Path to the exported cookie JSON. Defaults to `data/cookies.txt` |
| `OPENAI_API_KEY` | notebooks | LLM calls |
| `LANGSMITH_API_KEY`, `LANGSMITH_TRACING`, `LANGSMITH_PROJECT` | notebooks | LangSmith tracing |
| `TAVILY_API_KEY` | module 0 and module 4 notebooks | Web search tool |
| `GOOGLE_API_KEY` | `src/redo` notebooks | Gemini models |

Treat the cookie file like a password: it holds a live login session. It is gitignored. Delete it once the scrape is finished.

## Credits and license notes

- Course content belongs to **[LangChain Academy](https://academy.langchain.com/)** by LangChain, Inc. This includes the videos, captions and the *Introduction to LangGraph* notebooks.
- The notebooks in `src/en_notebooks/` are copied from the official [langchain-ai/langchain-academy](https://github.com/langchain-ai/langchain-academy) repository. `src/vi_notebooks/` holds translations of them. Both stay under the upstream repository's license; check it before you reuse them.
- This project is a personal learning tool. It does not redistribute videos or transcripts. Use the scraper only for courses you are enrolled in, and follow LangChain Academy's terms of use.
