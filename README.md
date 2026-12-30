# QC Sample Tracking Dashboard

Shows live QC sample status from the SAP `PSF_DASH` API. Needs Node.js 22.9 or newer; there are no packages to install.

## Run
1. Clone the project and run `npm start`. The first run sets everything up, creates `.env` and starts the dashboard.
2. Fill in `SAP_URL`, `SAP_USER` and `SAP_PASSWORD` in `.env`.
3. Press Ctrl+C, run `npm start` again and open http://localhost:3000.

After that, `npm start` just starts the dashboard. If packages are added to the project later, it installs them automatically.

To see the design without SAP, run `npm run demo`. It uses made-up rows and shows a red "DEMO DATA" label.

## Match the table to SAP
The `LIVE_FEED` field names in `FIELDS`, at the top of `public/app.js`, are placeholders. Replace them with the real names. If they do not match, the page shows a red message listing the names SAP sent.

## Good to know
- The page refreshes every 5 seconds while SAP sends `AUTO_REF: true`. If it is `false`, reload the page to update.
- The dashboard opens only on this PC by default. `HOST=0.0.0.0` opens it to the network, and **anyone who can reach it can view the data without a login**.
- The SAP address uses plain `http`, so the login is not encrypted on the way. Use HTTPS and a read-only service user for production.
