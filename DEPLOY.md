# QC Dashboard: deploy and run

**You need:** Node.js 22.9 or newer, Git, access to the GitHub repository, and a server that can reach the SAP address on port 8010.

Get the SAP address, username and password from the project owner.

## 1. Download and start
```
git clone -b feature/qc-dashboard https://github.com/atul2501/apar-dashboard.git
cd apar-dashboard
npm start
```
The first start creates a file named `.env`. Press **Ctrl+C** to stop.

## 2. Fill in `.env`
Open it with `notepad .env` (Windows) or `nano .env` (Linux):
```
SAP_URL=<SAP address>
SAP_USER=<SAP username>
SAP_PASSWORD='<SAP password>'
SAP_TIMEOUT_MS=20000
HOST=0.0.0.0
PORT=3000
```
Keep the single quotes around the password. **Never commit `.env` or share it in chat or email.**

## 3. Run
```
npm start
```
Open `http://<server-ip>:3000`. Allow port 3000 in the firewall for the office network only, because the dashboard has no login.

The dashboard stops when the terminal closes. To keep it running on Linux, see [README.md](README.md#keep-it-running-linux).

## Update later
Press **Ctrl+C**, then:
```
git pull
npm start
```
Your `.env` stays as it is. After any change to `.env`, restart the dashboard.

## If something is wrong
| You see | Do this |
|---|---|
| Page does not open | Check that it is running, `HOST=0.0.0.0` is set and port 3000 is open |
| "SAP login is not set" | Fill in `.env` and restart |
| "SAP rejected the login (401)" | Check the username and password |
| "Cannot reach SAP" or "SAP did not reply in time" | Check that the server can reach SAP on port 8010 |
| "No samples to display" | The connection works, but SAP sent no samples |
