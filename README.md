# Spa supply log

A tap-only supply log for the back room. Staff tap the item they opened, tap their name, set how many are left, and press Done. Low and out items show up on a reorder list. Data lives in a Google Sheet you own.

```
phone / tablet  ->  Vercel (page + /api, PIN check)  ->  Google Apps Script  ->  your Google Sheet
```

## Setup (about 20 minutes, once)

### 1. Google Sheet and script

1. Create a new Google Sheet. Name it "Spa supplies".
2. Open **Extensions > Apps Script**. Delete the starter code and paste in everything from `apps-script/Code.gs`. Save.
3. In the function dropdown pick `setup`, press **Run**, and approve the permission prompts. (Google warns the app is unverified because you wrote it. Choose Advanced, then continue.)
4. Open **Execution log**. Copy the long value after `SCRIPT_SECRET =`. You need it in step 3.
5. Optional: run `loadSampleData` to fill the tabs with sample items and history. When you go live, clear the rows under the headers on all three tabs and add your own items from the Setup tab of the app.
6. **Deploy > New deployment > Web app**. Execute as: **Me**. Who has access: **Anyone**. Deploy and copy the **Web app URL** (ends in `/exec`).

The URL alone does nothing without the secret, and the secret never leaves Vercel.

### 2. Put the code on Vercel

1. Push this folder to a private GitHub repository.
2. In Vercel choose **Add New > Project**, import the repository, framework preset **Other**. Leave build settings empty.

### 3. Environment variables

In Vercel, **Project > Settings > Environment Variables**, add all three for Production:

| Name | Value |
| --- | --- |
| `TEAM_PIN` | The code staff type. Use 6 or more characters. |
| `SCRIPT_SECRET` | The value from the Apps Script execution log. |
| `APPS_SCRIPT_URL` | The Web app URL from step 1. |

Redeploy after saving them (Deployments > the latest one > Redeploy).

### 4. Hand it to the team

Open the Vercel address on a phone or tablet, type the PIN, then **Add to Home Screen** so it opens like an app. Print one QR code of the address and stick it by the supply shelf.

## Everyday notes

- **Change the PIN:** edit `TEAM_PIN` in Vercel and redeploy. Every device is signed out and asks for the new PIN.
- **See or fix data:** open the Google Sheet. Each log entry is a row on the `Logs` tab. Do not rename the tabs or the header row.
- **Reorder levels, items, names:** use the Setup tab in the app.
- **Changing the script later:** after editing Apps Script use **Deploy > Manage deployments > Edit > New version** so the same URL keeps working.

## Files

- `public/` the page (`index.html`, `app.js`), home screen icons
- `api/auth.js` checks the PIN. `api/data.js` checks the sign-in, validates every request, and talks to the script
- `apps-script/Code.gs` runs inside the Google Sheet
- `vercel.json` security headers
