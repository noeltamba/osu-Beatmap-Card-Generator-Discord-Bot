const fs = require('fs');
const path = require('path');

const dataDir = path.join(__dirname, '..', 'data');
const dbFile = process.env.OSU_USERS_DB_PATH
  ? path.resolve(process.env.OSU_USERS_DB_PATH)
  : path.join(dataDir, 'users.json');
const dbDir = path.dirname(dbFile);

// Ensure database directory exists
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

// In-memory cache for fast lookups
let usersCache = {};

function loadUsers() {
  try {
    if (fs.existsSync(dbFile)) {
      const data = fs.readFileSync(dbFile, 'utf8');
      usersCache = JSON.parse(data);
    } else {
      usersCache = {};
      saveUsers();
    }
  } catch (err) {
    console.error('Error membaca database users.json:', err.message);
    usersCache = {};
  }
}

function saveUsers() {
  try {
    const tempFile = `${dbFile}.tmp`;
    fs.writeFileSync(tempFile, JSON.stringify(usersCache, null, 2), 'utf8');
    fs.renameSync(tempFile, dbFile);
  } catch (err) {
    console.error('Error menyimpan database users.json:', err.message);
  }
}

// Initialize on module load
loadUsers();

/**
 * Get linked osu! user for a Discord ID
 * @param {string} discordId 
 * @returns {object|null} { discordId, osuId, osuUsername, linkedAt }
 */
function getLinkedUser(discordId) {
  if (!discordId) return null;
  const user = usersCache[String(discordId)];
  return (user && user.osuId != null) ? user : null;
}

/**
 * Link a Discord ID to an osu! user
 * @param {string} discordId 
 * @param {number} osuId 
 * @param {string} osuUsername 
 * @param {string|null} [guildId]
 * @returns {object}
 */
function linkUser(discordId, osuId, osuUsername, guildId = null) {
  const id = String(discordId);
  const existing = usersCache[id] || {};
  const guilds = Array.isArray(existing.guilds) ? [...existing.guilds] : [];
  if (guildId && !guilds.includes(String(guildId))) {
    guilds.push(String(guildId));
  }

  const record = {
    ...existing,
    discordId: id,
    osuId: parseInt(osuId, 10),
    osuUsername: String(osuUsername),
    guilds,
    linkedAt: new Date().toISOString()
  };
  usersCache[id] = record;
  saveUsers();
  return record;
}

/**
 * Record that a linked Discord user belongs to a specific guild
 * @param {string} discordId
 * @param {string} guildId
 */
function recordUserGuild(discordId, guildId) {
  if (!discordId || !guildId) return;
  const id = String(discordId);
  const gId = String(guildId);
  const user = usersCache[id];
  if (!user || !user.osuId) return;

  if (!Array.isArray(user.guilds)) {
    user.guilds = [gId];
    saveUsers();
  } else if (!user.guilds.includes(gId)) {
    user.guilds.push(gId);
    saveUsers();
  }
}

/**
 * Get all linked osu! user records
 * @returns {Array<object>}
 */
function getAllLinkedUsers() {
  return Object.values(usersCache).filter(u => u && u.osuId != null);
}

/**
 * Get user's preferred language (defaults to 'en')
 * @param {string} discordId 
 * @returns {'en'|'id'}
 */
function getUserLanguage(discordId) {
  if (!discordId) return 'en';
  const user = usersCache[String(discordId)];
  return (user && user.language === 'id') ? 'id' : 'en';
}

/**
 * Set user's preferred language ('en' or 'id')
 * @param {string} discordId 
 * @param {'en'|'id'} language 
 * @returns {'en'|'id'}
 */
function setUserLanguage(discordId, language) {
  const id = String(discordId);
  const lang = (language === 'id') ? 'id' : 'en';
  if (usersCache[id]) {
    usersCache[id].language = lang;
  } else {
    usersCache[id] = {
      discordId: id,
      language: lang,
      updatedAt: new Date().toISOString()
    };
  }
  saveUsers();
  return lang;
}

/**
 * Unlink an osu! account from a Discord ID (preserves language preference if set)
 * @param {string} discordId 
 * @returns {boolean}
 */
function unlinkUser(discordId) {
  const id = String(discordId);
  if (usersCache[id] && usersCache[id].osuId != null) {
    const preservedLang = usersCache[id].language;
    if (preservedLang) {
      usersCache[id] = {
        discordId: id,
        language: preservedLang,
        updatedAt: new Date().toISOString()
      };
    } else {
      delete usersCache[id];
    }
    saveUsers();
    return true;
  }
  return false;
}

module.exports = {
  getLinkedUser,
  getAllLinkedUsers,
  linkUser,
  recordUserGuild,
  unlinkUser,
  getUserLanguage,
  setUserLanguage
};
