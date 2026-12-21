# CLSC Ticket Form: static site + Google Sheets backend
Files: index.html, style.css, script.js (the form, host anywhere) and Code.gs (the backend, runs free on Google).

## Setup (about 5 minutes)
1. Create a Google Sheet (use the CLSC account). Open Extensions > Apps Script.
2. Delete the sample code, paste in Code.gs. Set MAX_TICKETS at the top. Save.
3. Deploy > New deployment > type "Web app". Execute as: **Me**. Who has access: **Anyone**. Deploy and approve permissions
   (sheet + email access). Copy the Web app URL.
4. Open script.js and paste that URL into SCRIPT_URL on line 2.
5. Upload index.html, style.css and script.js to any static host (GitHub Pages, Netlify, school website).
6. Submit a test order, then check the "Responses" tab. Delete test rows before launch.

## Notes
- The script re-checks every rule, blocks duplicate Family IDs, and enforces capacity with a lock.
- After editing Code.gs, use Deploy > Manage deployments > Edit > New version (the URL stays the same).
- Confirmation emails use MailApp (about 100/day on Gmail, 1,500/day on Workspace). Set SEND_CONFIRMATION to false to turn off.
- Prices are in Code.gs and in script.js (live total). Change both.
