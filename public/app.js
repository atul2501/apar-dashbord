// Table column -> SAP LIVE_FEED field name.
const FIELDS = {
  source: 'BLENDER_DESC',
  process: 'PROCESS', // process and type are shown when BLENDER_DESC is empty
  type: 'SUB_SMTYPE',
  bottle: 'BOTTLE_NUMBER',
  grade: 'GRADE',
  sampleDrawn: 'SAMPLE_DRAWN',
  atQcWindow: 'AT_QC_WINDOW',
  testingStarted: 'TESTING_STARTED',
  testingDone: 'TESTING_DONE',
  density: 'DENSITY',
  remark: 'REMARK',
};

const REFRESH_MS = 5000;
const DASH = '–';
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const $ = (id) => document.getElementById(id);
const pad = (n) => String(n).padStart(2, '0');

// Accepts 24.12.2026, 2026-12-24 or 20261224. Returns null for blank SAP dates.
function parseDate(text) {
  let m = /^(\d{2})[.\/-](\d{2})[.\/-](\d{4})/.exec(text);
  let y, mo, d;
  if (m) [, d, mo, y] = m.map(Number);
  else if ((m = /^(\d{4})-?(\d{2})-?(\d{2})/.exec(text))) [, y, mo, d] = m.map(Number);
  return y && d && MONTHS[mo - 1] ? { y, mo, d } : null;
}

// Accepts 21:00:12 or 210012.
function parseTime(text) {
  const m = /^(\d{2}):?(\d{2}):?(\d{2})?/.exec(text);
  return m ? { h: +m[1], mi: +m[2], s: +(m[3] || 0) } : null;
}

const formatDate = ({ y, mo, d }) => `${pad(d)} ${MONTHS[mo - 1]} ${y}`;
const formatTime = ({ h, mi, s }) => `${pad(h % 12 || 12)}:${pad(mi)}:${pad(s)} ${h < 12 ? 'AM' : 'PM'}`;

const read = (row, name) => String(row[name] ?? '').trim();

function sourceText(row) {
  return read(row, FIELDS.source)
    || [read(row, FIELDS.process), read(row, FIELDS.type)].filter(Boolean).join(' - ')
    || DASH;
}

// Splits "29.12.2026 13:24:50" into a date line and a time line.
function dateTimeText(row, field) {
  const raw = read(row, field);
  const m = /^(\d{8}|\S{10})[T ]*(.*)$/.exec(raw);
  const [date, time] = m ? [m[1], m[2]] : [raw, ''];
  const d = parseDate(date);
  // Blank SAP dates contain only zeros and separators. Show anything else unknown as sent.
  if (!d) return /[1-9a-z]/i.test(date) ? `${date} ${time}`.trim() : DASH;
  const t = parseTime(time);
  return formatDate(d) + (t ? `\n${formatTime(t)}` : '');
}

function cell(text, className) {
  const td = document.createElement('td');
  td.textContent = text;
  if (className) td.className = className;
  return td;
}

function renderRows(feed) {
  if (!feed.length) {
    const td = cell('No samples to display', 'empty');
    td.colSpan = 9;
    const tr = document.createElement('tr');
    tr.append(td);
    $('rows').replaceChildren(tr);
    return;
  }
  $('rows').replaceChildren(...feed.map((row) => {
    const text = (key) => read(row, FIELDS[key]) || DASH;
    const time = (key) => cell(dateTimeText(row, FIELDS[key]), 'time');
    const tr = document.createElement('tr');
    tr.append(
      cell(sourceText(row)), cell(text('bottle'), 'mono'), cell(text('grade')),
      time('sampleDrawn'), time('atQcWindow'), time('testingStarted'), time('testingDone'),
      cell(text('density'), 'mono'), cell(text('remark')),
    );
    return tr;
  }));
}

// Without this, a wrong field name would silently look like an empty column.
function mappingWarning(feed) {
  if (!feed.length) return '';
  const received = new Set(feed.flatMap(Object.keys));
  const missing = Object.values(FIELDS).filter((name) => !received.has(name));
  return missing.length
    ? `Field names need updating in app.js. Not found: ${missing.join(', ')}. SAP sent: ${[...received].join(', ')}.`
    : '';
}

let clock = null; // SAP time at the last refresh, plus the moment it was received
function tick() {
  if (!clock) return;
  const now = new Date(clock.sap + performance.now() - clock.at);
  $('date').textContent = formatDate({ y: now.getUTCFullYear(), mo: now.getUTCMonth() + 1, d: now.getUTCDate() });
  $('time').textContent = formatTime({ h: now.getUTCHours(), mi: now.getUTCMinutes(), s: now.getUTCSeconds() });
}

function syncClock(meta) {
  const d = parseDate(String(meta.DAS_DATE ?? ''));
  const t = parseTime(String(meta.DAS_TIME ?? ''));
  if (!d || !t) return;
  // UTC is used only for arithmetic, so the PC's time zone never shifts SAP's time.
  clock = { sap: Date.UTC(d.y, d.mo - 1, d.d, t.h, t.mi, t.s), at: performance.now() };
  tick();
}

function showAlert(message) {
  if ($('alert').textContent !== message) $('alert').textContent = message;
  $('alert').hidden = !message;
}

let lastUpdate = '';
async function refresh() {
  let again = true;
  try {
    const res = await fetch('api/dashboard', { cache: 'no-store' });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error);

    const meta = data.METADATA ?? {};
    document.querySelectorAll('[data-count]').forEach((el) => {
      el.textContent = data.DAS_SUMMARY[el.dataset.count] ?? DASH;
    });
    renderRows(data.LIVE_FEED);
    syncClock(meta);
    $('demo').hidden = !data.DEMO;
    showAlert(mappingWarning(data.LIVE_FEED));
    lastUpdate = `${$('date').textContent} ${$('time').textContent}`;
    again = meta.AUTO_REF !== false;
  } catch (err) {
    const reason = err instanceof TypeError ? 'Cannot reach the dashboard server.' : err.message;
    showAlert(`${reason} ${lastUpdate ? `Data not updated since ${lastUpdate}.` : 'No data loaded yet.'} Retrying automatically.`);
    if (!lastUpdate) $('rows').firstElementChild.firstElementChild.textContent = 'No data loaded';
  }
  if (again) setTimeout(refresh, REFRESH_MS);
}

setInterval(tick, 1000);
refresh();
