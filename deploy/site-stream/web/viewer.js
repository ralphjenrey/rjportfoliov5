import RFB from '@novnc/novnc';

const joinButton = document.querySelector('#join');
const leaveButton = document.querySelector('#leave');
const count = document.querySelector('#count');
const availability = document.querySelector('#availability');
const statusLabel = document.querySelector('#session-status');
const screen = document.querySelector('#screen');
const sitePicker = document.querySelector('#site-picker');
const siteSelect = document.querySelector('#site');
const siteTitle = document.querySelector('#site-title');
const sessionKey = 'site-stream-joined';
let status = null;
let failures = 0;
let viewer = null;
let joined = false;
let connected = false;
let startupUntil = 0;
let retryUntil = 0;
let retry;
let requested = false;

function setText(element, text) {
  if (element.textContent !== text) element.textContent = text;
}

function render() {
  setText(count, status ? `${status.activeViewers} / ${status.maxViewers} viewers`
    : failures >= 2 ? 'Viewer count unavailable' : 'Checking viewer count…');
  setText(availability, status && !status.canJoin
    ? status.activeViewers === status.maxViewers
      ? 'All 5 viewer slots are in use. Please try again when a slot opens.'
      : 'All demo slots are currently reserved.'
    : '');
  joinButton.disabled = requested || !status?.canJoin || !siteSelect.value;
  siteSelect.disabled = requested || joined;
  joinButton.hidden = joined;
  leaveButton.hidden = !joined;
}

async function refresh() {
  try {
    const response = await fetch('/api/demo/status', { cache: 'no-store' });
    if (!response.ok) throw new Error();
    status = await response.json();
    failures = 0;
  } catch {
    if (++failures >= 2) status = null;
  }
  render();
}

function reset() {
  joined = false;
  connected = false;
  clearTimeout(retry);
  const old = viewer;
  viewer = null;
  old?.disconnect();
  screen.hidden = true;
  sessionStorage.removeItem(sessionKey);
}

function connect() {
  if (!joined) return;
  const url = new URL('/demo/stream', location.href);
  url.protocol = 'wss:';
  const connection = new RFB(screen, url.href, { shared: true });
  viewer = connection;
  connection.scaleViewport = true;
  connection.resizeSession = false;
  connection.addEventListener('connect', () => {
    if (viewer !== connection || !joined) return;
    connected = true;
    screen.hidden = false;
    // noVNC calculates scale using the now-visible container.
    connection.scaleViewport = false;
    connection.scaleViewport = true;
    setText(statusLabel, '');
    refresh();
  });
  connection.addEventListener('disconnect', () => {
    if (viewer !== connection || !joined) return;
    viewer = null;
    if (connected) {
      connected = false;
      startupUntil = 0;
      retryUntil = Date.now() + 15000;
      setText(statusLabel, 'Reconnecting…');
      refresh();
    }
    if (Date.now() < Math.max(startupUntil, retryUntil)) {
      retry = setTimeout(connect, 900);
      return;
    }
    reset();
    setText(statusLabel, 'Your session ended. Try the demo again when a slot is available.');
    refresh();
  });
}

async function admit(resume = false) {
  if (requested || joined || !siteSelect.value) return;
  requested = true;
  render();
  try {
    const response = await fetch('/api/demo/sessions', {
      method: 'POST',
      headers: { 'X-Demo-Site': siteSelect.value, ...(resume ? { 'X-Demo-Resume': '1' } : {}) },
    });
    const body = await response.json();
    if (Number.isInteger(body.activeViewers)) status = body;
    if (!response.ok) {
      if (response.status === 429) setText(statusLabel, 'Too many attempts. Please wait a minute.');
      if (body.code === 'SESSION_ACTIVE') setText(statusLabel, 'Leave your other preview before opening this one.');
      if (resume) sessionStorage.removeItem(sessionKey);
      return;
    }
    joined = true;
    siteSelect.value = body.site;
    setText(siteTitle, siteSelect.selectedOptions[0]?.textContent ?? 'Website previews');
    sessionStorage.setItem(sessionKey, '1');
    startupUntil = Date.now() + (resume ? 15000 : 30000);
    retryUntil = 0;
    setText(statusLabel, resume ? 'Reconnecting…' : 'Starting your demo…');
    connect();
  } catch {
    setText(statusLabel, 'Unable to start the demo. Please try again.');
  } finally {
    requested = false;
    render();
  }
}

async function leave() {
  leaveButton.disabled = true;
  try {
    const response = await fetch('/api/demo/sessions/current', { method: 'DELETE' });
    if (!response.ok) throw new Error();
    status = await response.json();
    reset();
    setText(statusLabel, 'You left the demo.');
    render();
    if (!joinButton.disabled) joinButton.focus();
  } catch {
    setText(statusLabel, 'Unable to leave the demo. Please try again.');
  } finally {
    leaveButton.disabled = false;
    refresh();
  }
}

joinButton.addEventListener('click', () => admit());
leaveButton.addEventListener('click', leave);
window.addEventListener('focus', refresh);
setInterval(refresh, 5000);
refresh();

function selectSite() {
  setText(siteTitle, siteSelect.selectedOptions[0]?.textContent ?? 'Website previews');
  render();
}

siteSelect.addEventListener('change', selectSite);

async function loadSites() {
  try {
    const response = await fetch('/api/demo/sites', { cache: 'no-store' });
    if (!response.ok) throw new Error();
    const { sites } = await response.json();
    for (const { id, title } of sites) siteSelect.add(new Option(title, id));
    const selected = new URL(location.href).searchParams.get('site');
    if (sites.some(site => site.id === selected)) siteSelect.value = selected;
    sitePicker.hidden = sites.length < 2;
    selectSite();
    if (sessionStorage.getItem(sessionKey)) await admit(true);
  } catch {
    setText(statusLabel, 'Website previews are unavailable.');
  }
}

loadSites();
