# QC Sample Tracking Dashboard

Shows live QC sample status from the SAP `PSF_DASH` API. Needs Node.js 22.9 or newer; there are no packages to install.

## Run
1. Clone the project and run `npm start`. The first run sets everything up, creates `.env` and starts the dashboard.
2. Fill in `SAP_URL`, `SAP_USER` and `SAP_PASSWORD` in `.env`.
3. Press Ctrl+C, run `npm start` again and open http://localhost:3000.

After that, `npm start` just starts the dashboard. If packages are added to the project later, it installs them automatically.

To see the design without SAP, run `npm run demo`. It uses made-up rows and shows a red "DEMO DATA" label.

## Install on another server
1. Install [Node.js](https://nodejs.org) 22.9 or newer and [Git](https://git-scm.com). Check with `node -v` and `git --version`.
2. Download and start the dashboard. The first start creates `.env`.
   ```
   git clone -b feature/qc-dashboard https://github.com/atul2501/apar-dashboard.git
   cd apar-dashboard
   npm start
   ```
   Leave out `-b feature/qc-dashboard` once the code is merged into `main`.
3. Press Ctrl+C and fill in `.env`. Never commit this file or send it by email.
   ```
   SAP_URL=<SAP address>
   SAP_USER=<user>
   SAP_PASSWORD='<password>'
   SAP_TIMEOUT_MS=20000
   HOST=0.0.0.0
   PORT=3000
   ```
4. Open port 3000 in the firewall. There is no login, so allow only your office network.
   - Windows (PowerShell as administrator): `New-NetFirewallRule -DisplayName "QC Dashboard" -Direction Inbound -Protocol TCP -LocalPort 3000 -Action Allow`
   - Ubuntu: `sudo ufw allow 3000/tcp`
   - Cloud server: also allow port 3000 in its security group, only for your office IP address.
5. Run `npm start` again and open `http://<server-ip>:3000`.

### Keep it running (Linux)
The dashboard stops when the terminal closes. To keep it on, press Ctrl+C and use PM2:
```
sudo npm install -g pm2
pm2 start server.js --name qc-dashboard --node-args="--env-file-if-exists=.env"
pm2 save
pm2 startup
```
Then run the command that `pm2 startup` prints.

### Update to the latest code
Run `git pull`, then restart: `npm start`, or `pm2 restart qc-dashboard` if you use PM2.

### If data does not load
| Problem | What to check |
|---|---|
| Page does not open | Is the dashboard running? Is `HOST=0.0.0.0` set and port 3000 open? |
| "SAP login is not set" | Fill in `.env`, then restart |
| "SAP rejected the login (401)" | Check `SAP_USER` and `SAP_PASSWORD` |
| "SAP did not reply in time" or "Cannot reach SAP" | The server must be able to reach the SAP address and port. If it works only sometimes, ask the SAP team |
| "No samples to display" | The connection works, but SAP sent no samples |

## Where the table data comes from
| Column | SAP `LIVE_FEED` field |
|---|---|
| Source Description | `BLENDER_DESC`; if empty, `PROCESS - SUB_SMTYPE` |
| Bottle | `BOTTLE_NUMBER` |
| Grade | `GRADE` |
| Sample Drawn | `SAMPLE_DRAWN` |
| At QC Window | `AT_QC_WINDOW` |
| Testing Started | `TESTING_STARTED` |
| Testing Done | `TESTING_DONE` |
| Density | `DENSITY` |
| Remark | `REMARK` |

The names are set in `FIELDS` at the top of `public/app.js`. If SAP renames a field, the page shows a red message listing the names SAP sent. The cards show the `DAS_SUMMARY` counts, and all times are shown exactly as SAP sends them.

## Good to know
- The page refreshes every 5 seconds while SAP sends `AUTO_REF: true`. If it is `false`, reload the page to update.
- The dashboard opens only on this PC by default. `HOST=0.0.0.0` opens it to the network, and **anyone who can reach it can view the data without a login**.
- The SAP address uses plain `http`, so the login is not encrypted on the way. Use HTTPS and a read-only service user for production.
