const fs = require('fs');
const path = require('path');

const DEFAULT_DATA_DIR = path.join(__dirname, '..', 'data');
const DEFAULT_DB_FILE = path.join(DEFAULT_DATA_DIR, 'track_state.json');

/**
 * Trim an enriched osu! score object down to the fields required for
 * session tracking and generating the frosted-glass Session Summary Card.
 * Keeps persisted state compact across bot restarts.
 *
 * @param {object} score
 * @returns {object}
 */
function trimScoreForStorage(score) {
  if (!score || typeof score !== 'object') return {};
  const bm = score.beatmap || {};
  const set = score.beatmapset || bm.beatmapset || {};
  const covers = set.covers ? {
    cover: set.covers.cover || null,
    'cover@2x': set.covers['cover@2x'] || null,
    card: set.covers.card || null,
    'card@2x': set.covers['card@2x'] || null
  } : null;

  return {
    id: score.id ?? null,
    rank: score.rank || (score.passed === false ? 'F' : 'D'),
    passed: score.passed !== false && String(score.rank || '').toUpperCase() !== 'F',
    pp: score.pp ?? null,
    if_fc_pp: score.if_fc_pp ?? null,
    is_unranked_pp: Boolean(score.is_unranked_pp),
    fail_percent: score.fail_percent ?? null,
    accuracy: score.accuracy ?? 0,
    max_combo: score.max_combo ?? 0,
    score: score.total_score ?? score.score ?? 0,
    total_score: score.total_score ?? score.score ?? 0,
    mode: score.mode || bm.mode || 'osu',
    mods: Array.isArray(score.mods) ? score.mods : [],
    statistics: score.statistics ? { ...score.statistics } : {},
    created_at: score.ended_at || score.created_at || new Date().toISOString(),
    ended_at: score.ended_at || score.created_at || new Date().toISOString(),
    modded_difficulty_rating: score.modded_difficulty_rating ?? bm.modded_difficulty_rating ?? null,
    beatmap: {
      id: bm.id ?? null,
      beatmapset_id: bm.beatmapset_id ?? set.id ?? null,
      version: bm.version || '',
      difficulty_rating: bm.difficulty_rating ?? 0,
      modded_difficulty_rating: bm.modded_difficulty_rating ?? score.modded_difficulty_rating ?? null,
      max_combo: bm.max_combo ?? null,
      status: bm.status || set.status || 'graveyard',
      mode: bm.mode || score.mode || 'osu',
      ar: bm.ar ?? null,
      cs: bm.cs ?? null,
      accuracy: bm.accuracy ?? null,
      drain: bm.drain ?? null,
      bpm: bm.bpm ?? null,
      total_length: bm.total_length ?? null
    },
    beatmapset: {
      id: set.id ?? bm.beatmapset_id ?? null,
      title: set.title || '',
      title_unicode: set.title_unicode || '',
      artist: set.artist || '',
      artist_unicode: set.artist_unicode || '',
      creator: set.creator || '',
      status: set.status || bm.status || 'graveyard',
      covers
    }
  };
}

class TrackStore {
  constructor(dbFile = DEFAULT_DB_FILE) {
    this.dbFile = dbFile;
    this.state = {
      hubs: {},
      sessions: {},
      userThreads: {}
    };
    this.load();
  }

  ensureDir() {
    const dir = path.dirname(this.dbFile);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  }

  load() {
    try {
      this.ensureDir();
      if (fs.existsSync(this.dbFile)) {
        const raw = fs.readFileSync(this.dbFile, 'utf8');
        const parsed = JSON.parse(raw);
        this.state = {
          hubs: parsed && typeof parsed.hubs === 'object' && parsed.hubs !== null ? parsed.hubs : {},
          sessions: parsed && typeof parsed.sessions === 'object' && parsed.sessions !== null ? parsed.sessions : {},
          userThreads: parsed && typeof parsed.userThreads === 'object' && parsed.userThreads !== null ? parsed.userThreads : {}
        };
      } else {
        this.state = { hubs: {}, sessions: {}, userThreads: {} };
        this.save();
      }
    } catch (err) {
      console.error('[TrackStore] Failed to load track_state.json:', err.message);
      this.state = { hubs: {}, sessions: {}, userThreads: {} };
    }
  }

  save() {
    try {
      this.ensureDir();
      const tempFile = `${this.dbFile}.tmp`;
      fs.writeFileSync(tempFile, JSON.stringify(this.state, null, 2), 'utf8');
      fs.renameSync(tempFile, this.dbFile);
    } catch (err) {
      console.error('[TrackStore] Failed to save track_state.json:', err.message);
    }
  }

  // --- Hub Methods ---

  getHub(guildId) {
    if (!guildId) return null;
    return this.state.hubs[String(guildId)] || null;
  }

  setHub(guildId, hubData) {
    if (!guildId) return null;
    const gId = String(guildId);
    const record = {
      guildId: gId,
      channelId: String(hubData.channelId),
      messageId: hubData.messageId ? String(hubData.messageId) : null,
      setupBy: hubData.setupBy ? String(hubData.setupBy) : null,
      lang: hubData.lang === 'id' ? 'id' : 'en',
      setupAt: hubData.setupAt || new Date().toISOString()
    };
    this.state.hubs[gId] = record;
    this.save();
    return record;
  }

  removeHub(guildId) {
    if (!guildId) return null;
    const gId = String(guildId);
    const existing = this.state.hubs[gId] || null;
    if (existing) {
      delete this.state.hubs[gId];
      this.save();
    }
    return existing;
  }

  // --- Session Methods ---

  getSession(threadId) {
    if (!threadId) return null;
    return this.state.sessions[String(threadId)] || null;
  }

  getActiveSessionByUser(discordUserId) {
    if (!discordUserId) return null;
    const uId = String(discordUserId);
    return Object.values(this.state.sessions).find(
      s => s && s.discordUserId === uId && s.status === 'active'
    ) || null;
  }

  getActiveSessionsByGuild(guildId) {
    if (!guildId) return [];
    const gId = String(guildId);
    return Object.values(this.state.sessions).filter(
      s => s && s.guildId === gId && s.status === 'active'
    );
  }

  getAllActiveSessions() {
    return Object.values(this.state.sessions).filter(
      s => s && s.status === 'active'
    );
  }

  saveSession(session) {
    if (!session || !session.threadId) return null;
    const tId = String(session.threadId);
    this.state.sessions[tId] = session;
    this.save();
    return session;
  }

  deleteSession(threadId) {
    if (!threadId) return false;
    const tId = String(threadId);
    if (this.state.sessions[tId]) {
      delete this.state.sessions[tId];
      this.save();
      return true;
    }
    return false;
  }

  // --- Per-User Persistent Thread & Privacy Methods ---

  getUserThreadKey(guildId, discordUserId) {
    return `${String(guildId)}:${String(discordUserId)}`;
  }

  getUserThread(guildId, discordUserId) {
    if (!guildId || !discordUserId) return null;
    return this.state.userThreads[this.getUserThreadKey(guildId, discordUserId)] || null;
  }

  getUserThreadByThreadId(threadId) {
    if (!threadId) return null;
    const tId = String(threadId);
    return Object.values(this.state.userThreads).find(
      r => r && r.threadId === tId
    ) || null;
  }

  setUserThread(guildId, discordUserId, data = {}) {
    if (!guildId || !discordUserId) return null;
    const gId = String(guildId);
    const uId = String(discordUserId);
    const key = this.getUserThreadKey(gId, uId);
    const existing = this.state.userThreads[key] || {};

    const rawInvited = data.invitedUserIds !== undefined
      ? data.invitedUserIds
      : (existing.invitedUserIds || []);
    const invitedUserIds = [...new Set(
      (Array.isArray(rawInvited) ? rawInvited : [])
        .map(id => String(id))
        .filter(id => id && id !== uId)
    )];

    const visibility = (data.visibility ?? existing.visibility) === 'private' ? 'private' : 'public';

    const record = {
      guildId: gId,
      discordUserId: uId,
      hubChannelId: data.hubChannelId !== undefined
        ? (data.hubChannelId ? String(data.hubChannelId) : null)
        : (existing.hubChannelId || null),
      threadId: data.threadId !== undefined
        ? (data.threadId ? String(data.threadId) : null)
        : (existing.threadId || null),
      osuUsername: data.osuUsername !== undefined
        ? (data.osuUsername ? String(data.osuUsername) : null)
        : (existing.osuUsername || null),
      visibility,
      invitedUserIds,
      updatedAt: new Date().toISOString()
    };

    this.state.userThreads[key] = record;
    this.save();
    return record;
  }

  clearUserThreadId(guildId, discordUserId) {
    const existing = this.getUserThread(guildId, discordUserId);
    if (!existing || !existing.threadId) return false;
    existing.threadId = null;
    existing.updatedAt = new Date().toISOString();
    this.save();
    return true;
  }

  clearUserThreadByThreadId(threadId) {
    const existing = this.getUserThreadByThreadId(threadId);
    if (!existing) return false;
    existing.threadId = null;
    existing.updatedAt = new Date().toISOString();
    this.save();
    return true;
  }
}

module.exports = {
  TrackStore,
  trimScoreForStorage,
  DEFAULT_DB_FILE
};
