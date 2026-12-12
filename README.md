# Journey 60 | Germany-first job tracker

A static personal planner for 13 December 2026 through 10 February 2027.
No build step, npm install, server, API keys or GitHub tokens. The blank template is public.
A local username and passphrase unlock the encrypted data on one browser profile.
This is **not** a server account or automatic cloud sync.

## Publish today

1. Extract this ZIP. Open the folder containing this README and the docs folder.
2. On GitHub, create an empty repository such as **europe-job-tracker**. Do not initialize it with another README. Choose a repository visibility supported by your Pages plan. Never add a CV, identity document, backup or password to the repository.
3. In a terminal inside the extracted folder, replace YOUR-USERNAME and run the following.

~~~sh
git init -b main
git add .gitignore README.md docs tests
git status --short
git commit -m "Start 60-day European job tracker"
git remote add origin https://github.com/YOUR-USERNAME/europe-job-tracker.git
git push -u origin main
~~~

Alternatively upload the extracted docs folder and README to the repository root using GitHub's web interface. Verify docs/index.html is present. Do not upload just the ZIP.

4. Open the repository's **Settings → Pages → Build and deployment**. Choose **Deploy from a branch**, then **main** and **/docs**. Click **Save**. Use the HTTPS link shown in Pages once the deployment finishes. It will usually be https://YOUR-USERNAME.github.io/europe-job-tracker/ .
5. On the first device, choose a username and a unique password of at least 12 characters. Prefer a long random passphrase saved in a password manager. Do not use your GitHub password. Usernames are case-insensitive. There is one local workspace per browser profile and site path. Different visitors can create separate, empty local workspaces.
6. Add a test note and a small practice file, export a backup, lock and unlock. Verify recovery in a fresh browser profile using **Open an encrypted backup** before relying on this for important records.

## Start on Day 1

- Open **Calendar → 01**. Read five German job descriptions and keep the two most promising links in **Materials**. Record a 90-second introduction privately and attach it under English.
- Use **Daily** to log minutes, confidence, a blocker and the next action. Click a date in the journal history to revise it. The calendar uses Dhaka dates. Reload after midnight.
- Add submitted roles in **Job log**. Record actual interviews separately from invitations. Update the next action date manually.
- Follow the Friday mock prompts. Use Reviews on days 15, 30, 45 and 60. There are no background reminders or automatic submissions.
- **Materials** takes notes, HTTPS links and file attachments of any type. Choose Edit to revise a note or replace its file. Download only files you trust. Downloads are ordinary unencrypted files. Limits are 20 MiB per file and 50 MiB total before encoding. Available browser quota may be smaller.
- To bring in a JSON export from the earlier Germany-60-Days.html, unlock the app, select Backup and expand the earlier tracker import. This replaces checklist, job and mock data. Keep your old JSON private.
- Day-to-day changes save in the browser. No git commit is necessary. Commit only code or public template changes.

## Office to home and back

1. Wait for the saved message. Under Backup click **Export encrypted backup**. The .journey snapshot includes tasks, journal entries, jobs, scores, study notes and all attachments.
2. Save the newest snapshot to a private location you control. Never put it in the repository. Click Lock before leaving. The page attempts to lock after 15 idle minutes. If a save fails, export a backup before closing the tab.
3. On the other computer, visit the same URL. If already unlocked, export anything you need and lock it. On the welcome screen select **Open an encrypted backup**, choose the newest .journey file and enter the original credentials. If a workspace already exists, confirm replacement only after checking your backup.
4. Export again after working. Snapshots replace data rather than merging it. Work from one tab and one device at a time. Never keep the only copy on an office device. Use an authorized personal device for private information.

## Data and security boundaries

- GitHub serves the HTML, CSS and JavaScript. Static plan text, dates and links are inspectable. Personal examples have been generalized. Keep personal details in the encrypted workspace, not in code.
- The vault uses native Web Crypto with PBKDF2-SHA-256 (600,000 iterations and a random salt), AES-256-GCM and fresh 96-bit nonces. Attachments are encrypted separately. IndexedDB stores ciphertext, random IDs and metadata such as approximate file sizes. The password is never transmitted. There are no third-party scripts, analytics or external sync calls. Following a link opens the destination website.
- Losing your credentials makes recovery impossible. Clearing site data, a changed hostname or repository path, switching browsers, private browsing or storage eviction can make a local workspace disappear. Keep multiple verified encrypted backups outside this repository.
- This cannot protect an unlocked browser, compromised computer, malicious extension, compromised deployment or weak passphrase. Other GitHub Pages projects under the same hostname share a browser origin. Use a trusted origin and protect the publishing account. Keep passports, credentials, banking data and employer-confidential materials in a dedicated secure document service.
- If you need shared accounts, site-wide access control or automatic multi-device writes, use a separate authenticated backend. A frontend-only password cannot restrict access to public Pages assets.

## Local development and tests

Serve over localhost rather than opening the file directly.

~~~sh
python3 -m http.server 8000 --bind 127.0.0.1 --directory docs
~~~

Visit http://localhost:8000/ . This is a different storage location from the deployed site. Transfer via an encrypted backup.

From the project root, using Python 3 and Node.js 22 or newer, run

~~~sh
python3 tests/check.py
node --check docs/app.js
node tests/vault.cjs
node tests/smoke.cjs
~~~

The smoke test uses simulated DOM and database objects. Verify real browser storage and transfer before use.

[Pages publishing settings](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site) · [Pages limits](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits)
# lifting
