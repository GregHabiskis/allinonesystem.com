# All In One System — affiliate landing page

Static HTML + pre-compiled Tailwind CSS v4 (`src/input.css` → `dist/output.css`). JavaScript package management is **pnpm only**.

![Preview](preview.png)

## Current deployment: Cloudflare Worker (`allinonesystem.com`)

> Puck + Payload were explicitly opted out for this project on 2026-12-10 (single-purpose static affiliate page; Payload would require a separate Next.js backend + Postgres). Do not add them without a new explicit decision.

- **Worker:** `allinonesystem` — Workers Static Assets only (no Worker script logic, no bindings, no Pages).
- **Custom domain:** `allinonesystem.com` (apex). This replaced the previous Netlify apex `A` records (`75.2.60.5`, `99.83.231.61`); Netlify no longer serves this domain.
- **Build:** `pnpm install` then `pnpm run build:site` — rebuilds `dist/output.css` and stages `index.html`, `privacy/`, `terms/`, `contact/`, `systeme-io-favicon.svg`, and `dist/output.css` into `public/` (gitignored).
- **Publish (guarded REST helper, account-pinned; the local management token never enters this repo):**
  - First publish created the Worker with `deploy.py --publish --create-worker --assets public` attesting the exact repository, branch, and full commit SHA.
  - Later publishes: capture the rollback baseline with `deploy.py --inspect`, then `deploy.py --publish --assets public --metadata worker.metadata.json --baseline <fingerprint>` plus the same source attestation for the new commit. Verify afterwards with `inspect_cloudflare.py live allinonesystem` and live HTTPS checks of `/`, `/privacy/`, `/terms/`, `/contact/`.
  - Known quirk (observed 2026-12-10): the baseline fingerprint includes volatile worker fields, so an upload can abort with `Rollback baseline changed before publish; uploaded version remains undeployed`. The prior version keeps serving. Verify the uploaded version's `workers/commit_sha` annotation matches the intended commit, then deploy that exact version — and re-capture `--inspect` before the next publish.
- **Git auto-deploy is ENABLED via Workers Builds** (linked to `GregHabiskis/allinonesystem.com` @ `main`): build command `pnpm run build`, deploy command `pnpm dlx wrangler deploy`, using `wrangler.jsonc` (static assets from `./public`, `workers_dev: false`). Every push to `main` builds and deploys automatically — verify with `inspect_cloudflare.py live allinonesystem` (serving version's `commit_hash` should match `main` HEAD). The guarded REST publish commands above remain the manual fallback/rollback path. (History: Builds was linked without a `wrangler.jsonc`, so Wrangler fell into interactive Vite auto-setup and every build failed at the deploy step; adding `wrangler.jsonc` on 2026-12-10 fixed it — first successful build `ac6de585` for commit `7b7881a`.)

---

## Part 1: Local Build & Version Control

Because this workflow uses pre-compiled Tailwind CSS for maximum performance, you must build the CSS file locally before pushing your code. This ensures the hosting platform can serve the site instantly without complex build pipelines.

### Step 1: Build the CSS Locally
*   Before committing your code, run the Tailwind build command in your terminal to generate the final CSS file:
    ```bash
    pnpm install
    pnpm run build:css   # tailwindcss -i ./src/input.css -o ./dist/output.css --minify
    ```
*   *(Note: Ensure `dist/` is removed from your `.gitignore` so this compiled CSS file is successfully pushed to your repository)*.

### Step 2: Push your code to GitHub
*   Initialize a Git repository locally and commit your files:
    ```bash
    git init
    git add .
    git commit -m "Initial commit: Landing page with compiled CSS"
    ```
*   Link your local repository to GitHub and push your code:
    ```bash
    git branch -M main
    git remote add origin [https://github.com/YOUR_USERNAME/YOUR_REPO_NAME.git](https://github.com/YOUR_USERNAME/YOUR_REPO_NAME.git)
    git push -u origin main
    ```

---

## Part 2: Hosting Options (superseded — see Cloudflare Worker above)

The Netlify/GitHub Pages options below are historical. The site is hosted on the Cloudflare Worker described at the top of this file.

### Option A: Host on Netlify (Recommended for Custom Domains)
*   Netlify is the most reliable way to host static landing pages and offers easier custom domain management.
*   Log in to Netlify, click **Add new site** > **Import an existing project**, and select **GitHub** to authorize access to your repository.
*   Since the CSS is pre-built, leave the **Base directory** and **Build command** blank.
*   Set the **Publish directory** to `/` (or `.`), and click **Deploy site**.
*   Go to **Domain management**, click **Add custom domain**, enter your domain, and update your DNS records at your registrar.

### Option B: Enable GitHub Pages
*   If you prefer GitHub Pages, go to your repository on GitHub and click **Settings** > **Pages**.
*   Under **Build and deployment**, select **Deploy from a branch**.
*   Select the `main` branch and the `/ (root)` folder, then click **Save**.
*   Your site will be live at your GitHub `.io` URL within a few minutes.

---

## Part 3: Server-Side Tracking Setup (GTM + Stape.io)

Server-Side Tracking (SST) moves your tracking tags from the user's browser to a private server, making your data more secure and accurate.

### Step 1: Create Google Tag Manager (GTM) Containers
*   You need two containers in GTM.
*   **Web Container:** Create a new container, select **Web**, and copy the GTM ID.
*   **Server Container:** Create another container, select **Server**, choose **Manually provision tagging server**, and copy the **Container Config** base64 string. This is a long base64 string that tells Stape how to run your specific GTM instance. Keep this handy for the next phase.

### Step 2: Set up Stape.io Infrastructure

Stape.io acts as the private server that processes your tracking data, keeping it away from browser-based ad-blockers.

*   Create an account at [Stape.io](https://stape.io/), click **Create Container**, and give it a name.
*   Paste the **Container Config** string you copied from the GTM Server Container.
*   Select your **Server location** closest to your target audience. 
*   **Crucial:** Set up a Custom Domain (e.g., `gtm.yourdomain.com`). Using a subdomain of your own site is vital for first-party data collection, which is much harder for browsers to block.
*   Add the provided DNS records **(CNAME or A record)** in your domain registrar's **DNS Management** section. 
*   Wait for the DNS to propagate until it shows green in Stape. Stape will also provide a **Tagging Server URL**.

### Step 3: Connect GTM Server to Stape
*   In your **GTM Server Container**, go to **Admin** > **Container Settings**.
*   Paste your **Tagging Server URL** from Stape into the "Server container URL" field and save the changes.

### Step 4: The Invisibility Cloak (Custom Loader)
*   To ensure your tracking is truly invisible to ad-blockers, go to the **Power-ups** section in your Stape dashboard and enable the **Custom Loader**.
*   This generates a randomized filename for your GTM script (e.g., `xyz123.js` instead of `gtm.js`).
*   Copy this newly generated tracking code snippet.

### Step 5: Install & Configure GTM on your Website
*   Open your `index.html` file and replace any old GTM or Analytics snippets with the new code generated by the Stape Custom Loader. *(If you skipped Step 4, use the standard install scripts from the GTM Web Container's Admin panel)*.
*   In your **GTM Web Container**, create a new Google Tag (or update your GA4 config) and set the **Server Container URL** to your Stape URL. 
*   Now, the browser sends data to your Stape server first instead of directly to Google/Meta.
*   Commit and push these final HTML changes to GitHub.

---

## Summary of Workflow
1.  **User visits site** (Hosted on Netlify or GitHub Pages).
2.  **GTM Web Tag fires** and sends data to your custom **Stape.io Server**.
3.  **GTM Server Container** receives the data silently in the background and sends it to **Meta Pixel / Google Analytics**.

This setup is compliant, stealthy, and provides the best possible data for your marketing campaigns!
