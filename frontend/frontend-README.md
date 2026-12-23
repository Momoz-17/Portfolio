# Portfolio frontend

Mohit’s portfolio is a React application built with Vite and Tailwind CSS. It includes projects, experience, skills, credential links, a contact form and the **Ask about Mohit** widget with **Portfolio Q&A** and **Job match**.

**Everything in `public\` is downloadable.** Review files for private details before publishing them. Keep private documents, credentials and chatbot drafts outside the frontend.

## Where to make an update

| What visitors should see | File to edit | Asset or follow-up |
| --- | --- | --- |
| New certificate card | `src/components/Certificates.jsx` → `certificates` | [Add a certificate](#add-a-certificate) |
| New badge under Academic Batches | `src/components/Batch.jsx` → `batchData` | [Add a badge](#add-a-badge) |
| Download Resume | `src/components/Hero.jsx` | `public/Mohit Gupta Resume.pdf` |
| Profile photo or introduction | `src/components/Hero.jsx` and `About.jsx` | `public/Me.jpeg` |
| Internship, responsibilities or letter | `src/components/Experience.jsx` | Existing link uses `public/compozent internship.jpeg` |
| Technical Toolkit | `src/components/Skills.jsx` → `skillCategories` | Edit the appropriate `skills` array |
| Featured project | `src/components/Projects.jsx` → `projects` | Copy an existing object and update `title`, `desc`, `tech`, `link`, `liveLink` and `icon` |
| Social links or contact details | `Hero.jsx`, `Footer.jsx` and `Contact.jsx` in `src/components` | Check related navigation links in `backend/ai/facts.js` |
| Navigation or page order | `src/components/Navbar.jsx` and `src/App.jsx` | Match each anchor to a section ID |
| Browser title or favicon | `index.html` | `public/my-logo.png` |
| Chat controls and API address | `src/components/ChatWidget.jsx` | [Check API targets](#check-api-targets) |
| Facts the assistant can cite | [Backend guide](../backend/README.md) | Approve the PDF separately, refresh search and restart the API |

A public certificate can be visible on the website without being used in chat. A private PDF can inform the chatbot without being publicly downloadable. Use both workflows if you want both outcomes.

## Run locally on Windows

Use Node.js 22.23.3 or a compatible newer release. Run the frontend commands in PowerShell from `Portfolio\frontend`. Install dependencies on the first run or when the lockfile changes.

```powershell
Set-Location "$HOME\OneDrive\Desktop\Portfolio\frontend"
npm ci --include=dev --include=optional
npm run dev -- --port 5173 --strictPort
```

Open [http://localhost:5173](http://localhost:5173). For later runs, just start the dev server. Leave this terminal running. Vite reloads saved changes. For visual edits you can work without a local API.

For chat, open a **second terminal**. Complete the [backend setup](../backend/README.md) once, then start the service.

```powershell
Set-Location "$HOME\OneDrive\Desktop\Portfolio\backend"
node server.js
```

Wait for MongoDB to connect. Use `localhost:5173` in the browser because the API allowlist checks the exact origin. The contact form still submits to the live backend during local development.

## Add a certificate

1. Prepare a public copy. Use a short filename such as `cloud-course.pdf` and remove any private details. In a frontend terminal, copy the file and open the component.

   ```powershell
   Copy-Item -LiteralPath "$HOME\Downloads\cloud-course.pdf" -Destination .\public\cloud-course.pdf
   code .\src\components\Certificates.jsx
   ```

2. Inside `const certificates = [`, paste this example **before the first existing object**. Replace the title and issuer with the exact credential details. `FaAward` is already imported.

   ```jsx
   {
     title: "Course name as printed on the certificate",
     issuer: "Issuing organization",
     icon: <FaAward className="text-blue-500" />,
     link: "/cloud-course.pdf",
     color: "from-blue-500/20 to-transparent"
   },
   ```

3. Save and open [the certificate section](http://localhost:5173/#certificates). Click **Verify Credential**. Confirm the new tab shows the intended file, including on a small screen. The URL should end in `/cloud-course.pdf`. Leave `public` out of the URL and match capitalization exactly.

An issuer’s public verification URL can also go directly in `link`. In that case, skip copying the PDF. To update an existing certificate, edit its object or replace the public file at the same path. Adding a file alone does not create a card.

### Also make the certificate searchable in chat

If you want both the card and an AI source, start from `frontend` and copy the PDF to the backend. Use a more descriptive filename there because the chatbot displays it as the source title.

```powershell
New-Item -ItemType Directory -Force ..\backend\private-documents\extra | Out-Null
Copy-Item -LiteralPath .\public\cloud-course.pdf -Destination "..\backend\private-documents\extra\Cloud Course.pdf"
Set-Location ..\backend
Get-ChildItem .\private-documents\extra -File -Filter *.pdf
```

**Check that all previous extra PDFs are present.** Approval replaces the complete extra collection. Follow the [backend PDF procedure](../backend/README.md#add-a-certificate-or-profile-pdf) for draft, review, approval, reindexing and testing. Return with `Set-Location ..\frontend` before running frontend commands. If the document is private, skip the public card and use only the backend procedure.

## Add a badge

Put a public image such as `course-badge.png` in `public\`. Open `src/components/Batch.jsx` and insert this object before the first entry in `batchData`. Use an unused numeric `id` and replace the example labels.

```jsx
{
  id: 3,
  title: "Badge name",
  issuer: "Issuing organization",
  badgeFile: "/course-badge.png",
  icon: <span className="font-bold text-blue-500">B</span>
},
```

Open [Academic Batches](http://localhost:5173/#batches) and click **View Badge**. For chatbot evidence, use a PDF with readable credential text. The backend’s extra-document importer skips standalone images.

## Update the resume, skills or experience

- **Public résumé.** Replace `public\Mohit Gupta Resume.pdf` with the reviewed public copy. Keeping the filename preserves the existing **Download Resume** button and chat link. If you rename it, update `Hero.jsx` and the `cv` constant in `backend/ai/facts.js`. Test both the button and “Download resume” in chat.
- **Chat résumé.** Follow [Refresh the resume](../backend/README.md#refresh-the-resume) separately. Never copy a private résumé to `public` without checking its contents.
- **Technical skills.** Update the visible skills in `Skills.jsx`. For direct skill questions, also update the primary résumé’s `SKILLS` section. An approved `Technical Skills.pdf` in backend extras can supply Job Match evidence.
- **Experience.** Update the employer, dates, description, technology list, letter URL and project URL in `Experience.jsx`. If keeping multiple roles, give each its own entry. Review the chatbot’s experience source too.
- **Projects.** Set `liveLink: null` if there is no hosted demo. Check the repository and demo buttons independently. Update the backend résumé’s `PROJECTS` section for structured project answers.

For removals, delete the card or link, search for other references to its filename, then remove the public asset if no longer used. Removing the link alone leaves the file accessible by URL. Remove outdated chatbot records separately.

## Check API targets

| Action | Where the request goes |
| --- | --- |
| Chat during `npm run dev` | `http://127.0.0.1:5000/api/chat`, fixed by `import.meta.env.DEV` |
| Chat in a build or `npm run preview` | `VITE_API_BASE_URL` plus `/api/chat`, defaulting to `https://mohit-portfolio-backend.onrender.com/api/chat` |
| Reset chat | The same chat URL plus `/forget` |
| Contact form, including local development | `https://mohit-portfolio-backend.onrender.com/api/contact`, set directly in `Contact.jsx` |

For production, set `VITE_API_BASE_URL` in the frontend build environment to the backend origin without `/api/chat`. Rebuild after changing it. Development chat ignores this variable. The contact form has its own URL and can create a real message and email during testing. Check the Network panel before submitting.

Never put database credentials, provider tokens, mail passwords or `CHAT_SECRET` in frontend environment variables. Built client values are visible to visitors.

### Test Ask about Mohit

1. Use the reset button to forget saved topics before retesting fresh answers. Choose **Auto**, **English**, **Hindi** or **Hinglish**.
2. In **Portfolio Q&A**, ask about one new credential and one older fact. Check the cited source and page. Try an unsupported employer and an unrelated request to catch misleading replies.
3. In **Job match**, enter a short list of technologies, including one absent from the approved data. The comparison uses recognized terms. “No explicit evidence” means no matching mention was found. A dash indicates an empty list.
4. Confirm the input limits of 700 characters for Q&A and 6,000 for Job match. Test the optional **Remember topics for 30 days** control and reset. Avoid pasting confidential job descriptions.

## Build and publish

Run these checks from `frontend`. Review lint findings and test the production build separately.

```powershell
npm run lint
npm run build
git branch --show-current
git status --short
```

To inspect the built site, stop the dev server and run `npm run preview -- --port 5173 --strictPort`. This uses the **built** API address, which defaults to the live backend. Use a private browser window to check PDFs after replacing files at existing URLs.

For a certificate-only change, stage the reviewed files explicitly.

```powershell
git add -- public/cloud-course.pdf src/components/Certificates.jsx
git diff --cached --stat
```

Commit and push to the intended branch. For a Render static site in a shared repository, use root directory `frontend`, build command `npm ci --include=dev --include=optional && npm run build` and publish directory `dist`. Confirm the connected branch includes the changes. If the frontend domain changes, add the exact origin to `backend/server.js` and redeploy the API.

After deployment, open the public site, click each changed link and confirm the new content loads. If chatbot records changed, deploy the backend as well and test the live widget. A frontend-only edit does not require reindexing.

## Troubleshooting

| Symptom | What to check |
| --- | --- |
| PDF opens the homepage or returns 404 | Check the committed filename, extension, capital letters and leading slash. Verify the file exists in `dist` after building. |
| Vite reports a missing Rolldown native binding | Stop Vite. From `frontend` run `npm ci --include=dev --include=optional` on Windows. Keep the lockfile and avoid copying `node_modules` from another machine. |
| Build succeeds but lint reports unused `motion` | Check `GlobalCursor.jsx` and `core/tilt.jsx` under `src/components`. Both render `<motion.div>`. Review JSX lint configuration before removing imports. |
| Browser reports CORS or connection failure | Use `http://localhost:5173`, confirm the API is listening on port 5000 and inspect the exact request URL. The default preview origin on port 4173 is outside the current allowlist. |
| Chat still shows old facts | Check the backend approval, restart, deployed branch and request URL. A public PDF change alone leaves chat knowledge unchanged. |
