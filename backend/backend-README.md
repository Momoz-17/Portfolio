# Portfolio backend

Node.js and Express serve the contact form and Mohit’s portfolio assistant. LangGraph for JavaScript routes questions to local answers, LangChain tools, document search and optional model generation. MongoDB stores messages, chat limits, topic memory and usage counts. No Python service is required.

**Run all commands in PowerShell from `Portfolio\backend`.** Open a separate terminal for the frontend. Use `code` to open a file in VS Code or open it manually.

```powershell
Set-Location "$HOME\OneDrive\Desktop\Portfolio\backend"
```

## Choose the right update

| Goal | Where to make the change | Next step |
| --- | --- | --- |
| Add a certificate, internship letter, technical skills sheet or profile PDF to chat | `private-documents\extra\` | [Review extra PDFs](#add-a-certificate-or-profile-pdf) |
| Correct an OCR mistake or remove private text from approved records | `node admin.js edit` | [Edit or restore records](#edit-remove-or-restore-evidence) |
| Update the primary résumé, skills list or project details | `private-documents\resume.pdf` | [Refresh the résumé](#refresh-the-resume) |
| Show a certificate, badge or résumé download on the website | `frontend\public` and its React component | [Frontend guide](../frontend/README.md) |
| Update a public link returned by chat | `ai\facts.js` and the corresponding frontend link | Restart and test both links |

The chatbot reads **`ai/resume.json` and `ai/documents.json`**. Copying a PDF to a folder alone changes no answers. The frontend and backend use separate copies. Complete both workflows when a document should appear on the website and inform chat.

## First local setup

Use Node.js 22.23.3 or a compatible newer release, npm and a MongoDB database. With both approved JSON files present, a fresh clone can run without the private PDF originals.

```powershell
node --version
npm ci --include=optional
node smoke.js
```

Keep your existing `.env` if already configured. For a new installation, create `backend\.env` using the following keys. Fill in your own values locally.

```dotenv
PORT=5000
MONGO_URI=
CHAT_SECRET=
EMAIL_USER=
EMAIL_PASS=
AI_PROVIDER=off
CLOUDFLARE_ACCOUNT_ID=
CLOUDFLARE_API_TOKEN=
GROQ_API_KEY=
AI_DEBUG=false
```

- **Database and chat.** Set `MONGO_URI` to the database connection string. Generate a secret once with the command below, paste its output into `CHAT_SECRET` and keep it stable. The route requires at least 32 characters. Use separate secrets and databases for development and production.
- **Mail.** `EMAIL_USER` and `EMAIL_PASS` authenticate the Gmail sender. Check the fixed recipient in `routes/contact.js`. A successful contact response confirms database storage. Mail delivery runs separately.
- **Model.** Choose `off` for local rules and keyword retrieval, `cloudflare` for Cloudflare generation, or `groq` for Groq generation. Set the corresponding provider credentials. Semantic search uses Cloudflare credentials with either generation provider. Keep debug logging off in production.

```powershell
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Start the API with `node server.js`. Wait for **MongoDB Connected...** as well as the port message. Use `Ctrl+C` to stop it. There is no backend `npm start` script. For document maintenance, leave the server in its own terminal and run the following steps in another backend terminal.

## Add a certificate or profile PDF

### 1. Gather the complete collection

```powershell
New-Item -ItemType Directory -Force .\private-documents\extra | Out-Null
Get-ChildItem .\private-documents\extra -File -Filter *.pdf
```

Put the new file directly inside that folder. For example, copy a file from Downloads, then confirm the list.

```powershell
Copy-Item -LiteralPath "$HOME\Downloads\Technical Skills.pdf" -Destination .\private-documents\extra\
Get-ChildItem .\private-documents\extra -File -Filter *.pdf
```

**Approval replaces the entire extra collection.** Restore every PDF you want to keep before drafting, especially after a fresh clone. The folder is ignored by Git. A draft made from only the new file will drop previously approved extras when approved. If older originals are missing, recover them from private storage before rebuilding. Subfolders and standalone images are skipped.

Use descriptive filenames such as `Technical Skills.pdf`. The filename becomes the source title. Use clear, selectable text. Include the issuer, credential name, date and specific work or technologies you can confirm. See [how matching works](#how-job-match-uses-evidence).

### 2. Generate and inspect the draft

```powershell
node admin.js draft
code .\private-documents\extra\review.json
```

Review **every** record, including older documents. Compare the text to the PDF. Fix OCR mistakes and remove phone numbers, emails, addresses, signatures, credential IDs and any other details unsuitable for public answers. Check titles too. A fresh draft extracts the originals again, so previous manual redactions can reappear.

Pages are split into chunks of up to 900 characters with 100 characters of overlap. Sensitive text can appear twice. Keep each generated `id` unchanged and unique, `title` within 120 characters, `page` a positive integer and `text` between 1 and 1,200 characters. The array allows up to 500 records. Remove empty or irrelevant records. Save as UTF-8 JSON.

**For scanned pages** the script checks for a manual transcript when it extracts no text. Otherwise it tries Tesseract with English data. The executable can be on PATH or at `C:\Program Files\Tesseract-OCR\tesseract.exe`. For an image-only page, create a UTF-8 file beside the PDF, using the full filename and page number, for example `Technical Skills.pdf.page-1.txt`. Enter only the reviewed content, save and rerun the draft step. If the PDF already has garbled selectable text, correct the draft directly. A transcript is used only for empty extraction.

### 3. Check and approve

```powershell
node admin.js check
```

Read the output and **run the exact `node admin.js approve …` command it prints** in the same terminal. The final argument is specific to that draft. If the draft changes, review it and run `check` again. Checking alone leaves the active records unchanged.

Approval backs up the previous `ai/documents.json` as `backup-*.json` in `private-documents\extra`, writes the approved records and archives the draft as `approved-*.json`. Continue to [rebuild and test](#rebuild-and-test).

## Edit, remove or restore evidence

- **Edit without re-extracting.** Run `node admin.js edit` instead of `draft`. Open `private-documents\extra\review.json`, correct or redact the records, then check and approve as above. This works even if private originals are unavailable.
- **Remove a document.** Move its PDF and any transcripts outside `extra` into private storage. Use `edit` and remove all of its chunks. To clear the last extra document, save `[]` as the draft. Check, approve and rebuild. Keep `ai/documents.json` present.
- **Restore a backup.** With no pending draft, copy the chosen `backup-*.json` to `private-documents\extra\review.json`. Inspect it, check, approve and rebuild. Backups may contain older sensitive information.
- **`EEXIST`.** Both `draft` and `edit` protect the same pending review file. Finish it first, or move it to a new private filename before starting over. Never approve an unwanted draft to clear the error.

## Refresh the resume

Use the primary résumé for structured skills, experience, education and project answers. Save the latest text-based PDF as `backend\private-documents\resume.pdf`. This path uses a separate parser and approval process.

```powershell
New-Item -ItemType Directory -Force .\private-documents | Out-Null
Copy-Item -LiteralPath "$HOME\Downloads\Mohit Gupta Resume.pdf" -Destination .\private-documents\resume.pdf
node ingest.mjs
code .\private-documents\review.json
```

The parser expects headings on their own lines named `SUMMARY`, `EXPERIENCE`, `SKILLS`, `PROJECTS`, `EDUCATION` and `ADDITIONAL INFORMATION`. Include `(Link)` on each project heading. Export selectable text because this parser has no OCR fallback. Running it again overwrites the résumé draft.

Check all sections, page numbers, dates, skills, project names, `project: true` flags and private details. Preserve the generated record IDs. Only after a successful extraction and review, back up the active records and publish the draft locally.

```powershell
Copy-Item .\ai\resume.json ".\private-documents\resume-backup-$(Get-Date -Format yyyyMMdd-HHmmss).json"
Copy-Item -LiteralPath .\private-documents\review.json -Destination .\ai\resume.json -Force
```

`admin.js approve` handles extras only. The public résumé download needs a separate [frontend update](../frontend/README.md).

## Rebuild and test

1. For hybrid search, run the indexer **only after redaction and approval**. It sends the approved titles and text to Cloudflare for embeddings, even if `AI_PROVIDER=off`. It writes `ai/vectors.json`. Skip this command for a fully offline, keyword-only update.

   ```powershell
   node ai/search.js
   ```

   The indexed count should equal the total number of records across both approved files. An absent or stale vector index falls back to keyword search. If you removed sensitive content, replace or remove the old index before publishing.

2. Check the counts and run offline tests.

   ```powershell
   node -e "for (const f of ['resume','documents']) console.log(f,require('./ai/'+f+'.json').length)"
   node smoke.js
   ```

   The current suite prints `9 resume checks passed`. It checks specific résumé facts. If a legitimate update changes a fact, compare the new document with the assertion before updating `smoke.js`. These checks do not test live AI, OCR, MongoDB or every new certificate.

3. Stop the old server with `Ctrl+C`, then run `node server.js`. Open a second PowerShell terminal for the HTTP checks. Replace the examples with terms from your new document.

   ```powershell
   $uri = 'http://127.0.0.1:5000/api/chat'
   $body = @{ message = 'Does Mohit know Docker?'; mode = 'chat'; locale = 'en' } | ConvertTo-Json
   Invoke-RestMethod -Uri $uri -Method Post -ContentType 'application/json' -Body $body | Format-List

   $body = @{ message = 'Java, Firebase, Python, SQL'; mode = 'job'; locale = 'en' } | ConvertTo-Json
   Invoke-RestMethod -Uri $uri -Method Post -ContentType 'application/json' -Body $body | Format-List
   ```

4. In the widget, reset the conversation. Ask about the new credential and an older one. Check the source title and page, then test a skill absent from the approved collection. Verify the assistant stays within the available evidence.

## How Job Match uses evidence

Job Match compares recognized technology names in the request with **titles and text** from both approved sets. It uses the dictionary in `ai/tools.js` and selects the first matching record per technology. A résumé citation may appear even when the same term exists in another PDF. A certificate is optional. A truthful skills sheet or project description can provide evidence.

- Write exact technology names in context. For example, use `Misty Bakers used Firebase for Google sign-in.` A technology mention alone does not establish employment, certification, project use or expertise.
- Avoid lists of tools you have never used. The matcher counts even a negated mention. `JavaScript` and `Java` are distinct, as are `MySQL` and `SQL`. A term outside the dictionary may be skipped entirely.
- “No explicit evidence” means no matching approved mention was found. A dash means the list is empty. The comparison produces no hiring score.
- Direct questions such as “Does Mohit know Java?” take a different path in `ai/replies.js`. The quick answer looks for an exact item in the résumé’s `SKILLS` record. A skill mentioned only in an extra PDF may match in Job Match and still get an uncertain answer in Q&A. For confirmed skills, use a comma-separated list in the primary résumé and refresh it above.

## Operations and deployment

| Item | Current behavior |
| --- | --- |
| `POST /api/chat` | `message` up to 700 characters for `chat` or 6,000 for `job`. Locales are `auto`, `en`, `hi` and `hg`. The widget requests `application/x-ndjson` for streaming. |
| `POST /api/chat/forget` | Send the returned `sessionId` as JSON to forget saved topics. Topic memory expires after 30 minutes by default or 30 days with `remember: true`. |
| `POST /api/contact` | Accepts `name`, `email` and `msg`. A submission stores a message and attempts email delivery. |
| `node admin.js stats` | Reads up to 14 recent daily summaries from MongoDB. |
| Visitor limits | Per session, 5 per minute and 30 per day. Per IP, 40 per minute and 150 per day. |
| Runtime AI budgets | 400 Cloudflare generation calls, 75 Groq generation calls and 1,500 embedding calls per UTC day. These are app limits. A single answer can require multiple calls. Manual indexing bypasses the app counter. |

**Before pushing**, review the changes locally. A public repository exposes approved JSON directly. Keep `.env`, `private-documents\`, transcripts, review files and backups private. Git ignores do not protect previously tracked files or manually created ZIPs.

```powershell
git branch --show-current
git ls-files -- .env private-documents private-draft.txt
git status --short
git diff -- ai/resume.json ai/documents.json
```

The `git ls-files` check should print nothing. If credentials have been exposed, rotate them. Stage only reviewed changes. For example, after adding an extra PDF and rebuilding vectors, use `git add -- ai/documents.json ai/vectors.json`. Include `ai/resume.json` for a résumé update. Verify with `git diff --cached --stat` and commit to the intended branch.

**Render web service.** For a shared repository set the root to `backend`, build with `npm ci --include=optional` and start with `node server.js`. Set server secrets in the service environment and use Render’s assigned `PORT`. Keep the deployed frontend origin in `allowedOrigins` in `server.js`. Deploy the branch containing the reviewed records and verify the live widget. Pushing a different feature branch will not update a service tracking another branch. Private PDFs and OCR tools are unnecessary on the hosted server when shipping approved records.

## Troubleshooting

| Symptom | What to check |
| --- | --- |
| `Cannot find module './resume.json'` | Restore the approved JSON from Git or a backup, or complete the résumé workflow. Both approved arrays must exist at startup. |
| `AI HTTP 401` during indexing | Check the Cloudflare account ID, token and access to Workers AI. A Groq key alone cannot index documents. |
| `bad auth` or MongoDB code `8000` | Check the MongoDB database user, password encoding and cluster in `MONGO_URI`. Also verify network access if the connection times out. |
| HTTP `503` | Check MongoDB connectivity, index permissions and `CHAT_SECRET` length. HTTP `429` indicates a visitor limit. |
| Old answer or missing source | Check the approved JSON locally, restart the process, reset chat, verify the request URL and confirm the deployed branch. |
| Correct source but `fallback` reply | The model may be disabled, unavailable, over budget or rejected by verification. Inspect server logs locally with `AI_DEBUG=true` and turn it off afterward. |
