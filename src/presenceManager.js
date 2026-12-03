const fs = require('fs');
const path = require('path');
const { ActivityType } = require('discord.js');

const STATUS_STATE_FILE = path.join(__dirname, '..', 'data', 'status_state.json');
const DEFAULT_PRESENCE = ';help | osu! Image Generator ✨';
const UPDATE_PRESENCE = '✨ v1.7.2 Updated: Live Tracker Pings, Faster Cards & Parser Fixes! | ;help';
const UPDATE_WINDOW_MS = 7 * 24 * 60 * 60 * 1000; // 1 minggu (7 hari)
const MAX_TIMEOUT_MS = 2147483647; // Batas aman 32-bit signed integer untuk setTimeout (~24.8 hari)

function writeStatusState(stateFile, statusData) {
  const dataDir = path.dirname(stateFile);
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }
  fs.writeFileSync(stateFile, JSON.stringify(statusData, null, 2), 'utf-8');
}

function schedulePresenceRevert(client, statusData, options = {}) {
  const stateFile = options.stateFile || STATUS_STATE_FILE;
  const nowFn = options.now || Date.now;
  const scheduleFn = options.setTimeoutFn || setTimeout;
  const defaultPresence = options.defaultPresence || DEFAULT_PRESENCE;

  const remainingMs = (statusData.activeUntil || 0) - nowFn();
  if (remainingMs <= 0) {
    try {
      client.user.setPresence({
        activities: [{
          name: 'custom',
          type: ActivityType.Custom,
          state: statusData.defaultStatus || defaultPresence
        }],
        status: 'online'
      });
      console.log(`🔄 7-Day update status window selesai. Status bot kembali ke default: "${statusData.defaultStatus || defaultPresence}"\n`);
      statusData.activeUntil = null;
      statusData.reverted = true;
      writeStatusState(stateFile, statusData);
    } catch (err) {
      console.error('Failed to revert bot presence:', err.message);
    }
    return null;
  }

  const delay = Math.min(remainingMs, MAX_TIMEOUT_MS);
  return scheduleFn(() => schedulePresenceRevert(client, statusData, options), delay);
}

function setupBotPresence(client, options = {}) {
  const stateFile = options.stateFile || STATUS_STATE_FILE;
  const nowFn = options.now || Date.now;
  const updatePresence = options.updatePresence || UPDATE_PRESENCE;
  const defaultPresence = options.defaultPresence || DEFAULT_PRESENCE;
  const windowMs = options.windowMs ?? UPDATE_WINDOW_MS;

  let statusData = null;
  try {
    if (fs.existsSync(stateFile)) {
      statusData = JSON.parse(fs.readFileSync(stateFile, 'utf-8'));
    }
  } catch (_) { }

  const now = nowFn();

  // Only initialize a fresh 7-day window when state is missing/corrupted or updatePresence changed.
  // Keep expired state (activeUntil === null or past timestamp) across restarts so the window never resets.
  const isSameUpdate = Boolean(statusData && statusData.updateStatus === updatePresence);
  const hasValidWindowState = isSameUpdate && (statusData.activeUntil === null || Number.isFinite(statusData.activeUntil));

  if (!hasValidWindowState) {
    statusData = {
      activeUntil: now + windowMs, // 7 hari dari sekarang
      updateStatus: updatePresence,
      defaultStatus: defaultPresence,
      reverted: false
    };
    try {
      writeStatusState(stateFile, statusData);
    } catch (_) { }
  }

  if (statusData.activeUntil != null && now < statusData.activeUntil) {
    const remainingMs = statusData.activeUntil - now;
    const remainingDays = (remainingMs / (1000 * 60 * 60 * 24)).toFixed(1);

    try {
      client.user.setPresence({
        activities: [{
          name: 'custom',
          type: ActivityType.Custom,
          state: statusData.updateStatus || updatePresence
        }],
        status: 'online'
      });
      console.log(`✨ Bot presence set to UPDATE STATUS: "${statusData.updateStatus || updatePresence}" (Aktif selama ~${remainingDays} hari ke depan)\n`);
    } catch (err) {
      console.error('Failed to set bot presence:', err.message);
    }

    // Jadwalkan pengembalian otomatis ke default status setelah 1 minggu selesai
    schedulePresenceRevert(client, statusData, { ...options, stateFile, now: nowFn, defaultPresence });
  } else {
    try {
      client.user.setPresence({
        activities: [{
          name: 'custom',
          type: ActivityType.Custom,
          state: statusData?.defaultStatus || defaultPresence
        }],
        status: 'online'
      });
      console.log(`✨ Bot presence set to default: "${statusData?.defaultStatus || defaultPresence}"\n`);
      if (statusData.activeUntil !== null || !statusData.reverted) {
        statusData.activeUntil = null;
        statusData.reverted = true;
        try {
          writeStatusState(stateFile, statusData);
        } catch (_) { }
      }
    } catch (err) {
      console.error('Failed to set bot presence:', err.message);
    }
  }

  return statusData;
}

module.exports = {
  STATUS_STATE_FILE,
  DEFAULT_PRESENCE,
  UPDATE_PRESENCE,
  UPDATE_WINDOW_MS,
  MAX_TIMEOUT_MS,
  schedulePresenceRevert,
  setupBotPresence
};
