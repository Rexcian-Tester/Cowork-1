# Handoff for any AI helping with this project

Hi! You're helping the owner of **MIST Revision**, a personal revision website for the MIST Unit-A admission exam (full HSC syllabus: Physics, Chemistry, Higher Math). The exam is on **6 February 2027**. The owner's study materials are mostly in Bengali. Read this whole file before changing anything.

## Where things are
- **Live site:** https://1-revision.pages.dev/ (Cloudflare Pages). The root `_redirects` file sends `/` to `/site/`.
- **Code:** GitHub repo `Rexcian-Tester/Cowork-1`, branch `main`. The repo is public.
- **Deploys:** every push to `main` rebuilds the site automatically. Each build takes about 2–3 minutes, and Cloudflare runs builds one at a time, so several commits close together queue up. Cloudflare's build output folder is the repo root.
- **Tech:** a plain static site with no framework and no build step. Everything is in `site/`:
  - `index.html`: loads every script. Each script has a `?v=` cache-buster; **raise the number on every one of them whenever you change JS or CSS.**
  - `app.js`: hash router (`#/`, `#/s/<Subject>`, `#/c/<chapterId>`, `#/bank`, `#/map`, `#/files`) plus all pages. The exam countdown is the `EXAM` constant.
  - `data/data.js`: `window.DATA`. Has `subjects.{Phy,Chem,Math}.chapters[]` (all 51 chapters, ids like `Math:Integration`) and `rev{}` (revision-sheet cards). `data/data.json` is a copy of it.
  - `data/extra.js`, `data/extra2.js`: theory notes and weak spots. `data/qs.js`: typed past-paper questions.
  - `rev/<key>/`: cropped question and solution images. `pdf/`: revision-sheet PDFs. `theory/`: theory-note HTML pages.
  - `mat.js` and `data/materials.json`: the self-service uploads (next section).

## How the owner adds material themselves (the main workflow now)
- The owner uses **📎 আমার ফাইল** (`#/files`), or the **＋ যোগ করো** box under any chapter, to upload a PDF (up to 24 MB) or add a link such as Google Drive.
- `mat.js` calls the **GitHub REST contents API** straight from the browser. It authenticates with a fine-grained token saved in the browser's localStorage under `mist.ghtoken`. The token is scoped to Cowork-1 only, with Contents: Read and write, and it **expires on 1 March 2027**. It's saved only on the owner's iPad.
- Each upload makes two commits:
  1. The file goes to `site/uploads/<phy|chem|math|misc>/<chapter-slug>-<timestamp>.<ext>`.
  2. An entry is added to `site/data/materials.json`:
     ```json
     {"items":[{"id","ch","title","type":"file|link","url","path","added"}],"updated":<ms>}
     ```
- **Reading the list:** a device with the token reads it from the GitHub API, so it's instant. Other devices read both the site's copy of `materials.json` and the `raw.githubusercontent.com` copy, then use whichever has the newer `updated` value. Either way, a new upload reaches every device within about 5 minutes.
- **Opening a file:** a tap first sends a HEAD request to the file on the site. If the site returns 404 (not deployed yet), the file opens in GitHub's blob viewer instead.
- **Where uploads show up:**
  - in the chapter's box, right under the chapter header
  - on the subject page's **রিভিশন ম্যাটেরিয়াল** grid, where chapters that only have uploads get their own card
  - as a "📎 ফাইল আছে" badge in the "সব অধ্যায় দেখো" list
- **Common errors:**
  - 401: the token has expired or is wrong. The owner should regenerate it on GitHub (Settings → Developer settings → Fine-grained tokens → Regenerate) and paste the new one on the site.
  - 403 or 404: the token is missing the right permission or repo access.
  - Never ask for the token, and never type it anywhere yourself. The owner pastes it into the site.

## Rules for your own changes
1. Pull first: `git pull --rebase origin main`. The owner's uploads commit straight to `main` from the iPad.
2. Keep it a static site. Don't add frameworks, build steps or a backend.
3. Test locally (`python3 -m http.server --directory site`) and check the page in a browser before you commit.
4. Use clear commit messages. Push to `main` only after the owner has seen the change or said yes. Then confirm it's live by checking that the new `?v=` number appears at https://1-revision.pages.dev/site/.
5. Don't put files over 25 MiB in the repo; Cloudflare Pages rejects them.
6. The owner prefers worked examples, airy spacing and English section names in theory notes. Text that faces the student is in Bengali.
7. There's an older manual workflow for turning a revision-sheet PDF into cropped question cards (`DATA.rev` and `site/rev/<key>/`). It's documented in `.claude/skills/add-revision-sheet/SKILL.md`. Only use it if the owner asks for cards; normally they just upload the PDF themselves.

Be efficient and careful: the owner is preparing for an exam and has little time.
