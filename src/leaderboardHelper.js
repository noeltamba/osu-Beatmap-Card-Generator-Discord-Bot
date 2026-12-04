const {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  EmbedBuilder
} = require('discord.js');

const {
  getLinkedUser,
  getAllLinkedUsers,
  recordUserGuild
} = require('./database');

const {
  parseBeatmapInput,
  parseMods,
  parseModFilterString,
  isFullCombo,
  calculateLazerScore,
  getCanonicalBeatmapUrl,
  extractBeatmapFromMessage
} = require('./utils');

const { t } = require('./i18n');

const PAGE_SIZE = 15;
const MAX_CUSTOM_ID_LENGTH = 100; // Discord component custom_id limit
const GUILD_CACHE_TTL_MS = 15 * 60 * 1000; // 15 minutes

// guildId -> { expiresAt: number, discordIds: Set<string> }
const guildMemberCache = new Map();

const MODE_ALIASES = {
  osu: 'osu',
  std: 'osu',
  standard: 'osu',
  '0': 'osu',
  taiko: 'taiko',
  tko: 'taiko',
  '1': 'taiko',
  fruits: 'fruits',
  catch: 'fruits',
  ctb: 'fruits',
  '2': 'fruits',
  mania: 'mania',
  mna: 'mania',
  '3': 'mania'
};

function parseBool(val) {
  if (val == null) return null;
  const s = String(val).trim().toLowerCase();
  if (['true', '1', 'yes', 'y', 'on'].includes(s)) return true;
  if (['false', '0', 'no', 'n', 'off'].includes(s)) return false;
  return null;
}

/**
 * Invalidate cached guild member set when a user links or unlinks in a server
 * @param {string} guildId
 */
function invalidateGuildMemberCache(guildId) {
  if (!guildId) return;
  guildMemberCache.delete(String(guildId));
}

/**
 * Deduplicate linked Discord records by osuId so multiple Discord accounts
 * linked to the same osu! player never create duplicate leaderboard entries.
 */
function deduplicateLinkedByOsuId(records = []) {
  const byOsuId = new Map();
  for (const rec of records) {
    if (!rec || rec.osuId == null) continue;
    const osuId = Number(rec.osuId);
    if (isNaN(osuId) || osuId <= 0) continue;
    const prev = byOsuId.get(osuId);
    if (!prev || (rec.linkedAt && (!prev.linkedAt || rec.linkedAt > prev.linkedAt))) {
      byOsuId.set(osuId, rec);
    }
  }
  return [...byOsuId.values()];
}

/**
 * Resolve all verified linked osu! users from users.json who are members of `guild`.
 * Uses single-member REST lookups (`guild.members.fetch(discordId)`) with a 15-min TTL cache,
 * requiring zero Privileged Gateway Intents, and deduplicates by osuId.
 *
 * @param {import('discord.js').Guild} guild
 * @returns {Promise<Array<object>>} Unique osuId linked user records belonging to this guild
 */
async function resolveGuildLinkedMembers(guild) {
  if (!guild || !guild.id) return [];

  const allLinked = getAllLinkedUsers();
  if (allLinked.length === 0) return [];

  const gId = String(guild.id);
  const now = Date.now();
  const cached = guildMemberCache.get(gId);

  if (cached && now < cached.expiresAt) {
    return deduplicateLinkedByOsuId(allLinked.filter(u => cached.discordIds.has(String(u.discordId))));
  }

  const verifiedDiscordIds = new Set();
  const toFetch = [];

  for (const userRec of allLinked) {
    const dId = String(userRec.discordId);
    if (guild.members?.cache?.has(dId)) {
      verifiedDiscordIds.add(dId);
      recordUserGuild(dId, gId);
    } else {
      toFetch.push(dId);
    }
  }

  // Fetch uncached members via single-member REST lookup in small parallel batches
  const batchSize = 10;
  for (let i = 0; i < toFetch.length; i += batchSize) {
    const batch = toFetch.slice(i, i + batchSize);
    await Promise.all(batch.map(async dId => {
      try {
        const member = await guild.members.fetch(dId);
        if (member) {
          verifiedDiscordIds.add(dId);
          recordUserGuild(dId, gId);
        }
      } catch (_) {
        // 10007 Unknown Member or user left server -> ignore
      }
    }));
  }

  guildMemberCache.set(gId, {
    expiresAt: now + GUILD_CACHE_TTL_MS,
    discordIds: verifiedDiscordIds
  });

  return deduplicateLinkedByOsuId(allLinked.filter(u => verifiedDiscordIds.has(String(u.discordId))));
}

/**
 * Parse prefix arguments for `;lb`, `;slb`, and `;servertop`.
 *
 * @param {Array<string>} args
 * @param {'global'|'server'|'server_pp'} defaultScope
 */
function parseLeaderboardArgs(args = [], defaultScope = 'global') {
  const opts = {
    scope: defaultScope, // 'global' | 'server' | 'server_pp'
    beatmapInput: null,
    invalidArg: null,
    mods: null,
    modsExact: false,
    fc: null,
    sort: defaultScope === 'server_pp' ? 'pp' : 'score',
    sortExplicit: false,
    mode: null,
    page: 1
  };

  for (const rawToken of args) {
    const token = String(rawToken || '').trim();
    if (!token) continue;
    const lower = token.toLowerCase();

    // 1. Scope & subcommand keywords
    if (['server', 'srv', 'guild', 'slb'].includes(lower)) {
      if (opts.scope !== 'server_pp') opts.scope = 'server';
      continue;
    }
    if (['global', 'glb', 'world'].includes(lower)) {
      opts.scope = 'global';
      continue;
    }
    if (['pp', 'profile', 'overall', 'servertop', 'stop'].includes(lower) && (opts.scope === 'server' || defaultScope === 'server_pp' || defaultScope === 'server')) {
      opts.scope = 'server_pp';
      if (!opts.sortExplicit) opts.sort = 'pp';
      continue;
    }
    if (lower === 'fc') {
      opts.fc = true;
      continue;
    }

    // Standalone mode keywords (e.g. `;slb pp mania` or `;lb taiko`)
    if (['osu', 'std', 'standard', 'taiko', 'tko', 'fruits', 'catch', 'ctb', 'mania', 'mna'].includes(lower)) {
      opts.mode = MODE_ALIASES[lower];
      continue;
    }

    // 2. +MODS shorthand (e.g. +HDDT, +HDDT!, +NM)
    if (token.startsWith('+') && token.length >= 3) {
      const modFilter = parseModFilterString(token);
      if (modFilter) {
        opts.mods = modFilter.mods;
        opts.modsExact = modFilter.modsExact;
        continue;
      }
    }

    // 3. key=value pairs
    const eqIdx = token.indexOf('=');
    if (eqIdx > 0) {
      const key = token.slice(0, eqIdx).trim().toLowerCase();
      const val = token.slice(eqIdx + 1).trim();
      const valLower = val.toLowerCase();

      if (key === 'scope' || key === 'type') {
        if (['server', 'srv', 'guild'].includes(valLower)) opts.scope = 'server';
        else if (['global', 'glb', 'world'].includes(valLower)) opts.scope = 'global';
        else if (['server_pp', 'pp', 'profile'].includes(valLower)) {
          opts.scope = 'server_pp';
          if (!opts.sortExplicit) opts.sort = 'pp';
        }
        continue;
      }

      if (key === 'mods' || key === 'mod') {
        const modFilter = parseModFilterString(val);
        if (modFilter) {
          opts.mods = modFilter.mods;
          opts.modsExact = modFilter.modsExact;
        }
        continue;
      }

      if (key === 'fc' || key === 'perfect') {
        const b = parseBool(val);
        if (b !== null) opts.fc = b;
        continue;
      }

      if (key === 'sort' || key === 'order') {
        const sortAliases = {
          score: 'score',
          pp: 'pp',
          acc: 'acc',
          accuracy: 'acc',
          combo: 'combo',
          miss: 'miss',
          misses: 'miss',
          playcount: 'playcount',
          plays: 'playcount',
          pc: 'playcount',
          playtime: 'playtime',
          time: 'playtime',
          pt: 'playtime'
        };
        if (sortAliases[valLower]) {
          opts.sort = sortAliases[valLower];
          opts.sortExplicit = true;
        }
        continue;
      }

      if (key === 'mode' || key === 'ruleset') {
        if (MODE_ALIASES[valLower]) {
          opts.mode = MODE_ALIASES[valLower];
        }
        continue;
      }

      if (key === 'page' || key === 'p') {
        const pNum = parseInt(val, 10);
        if (!isNaN(pNum) && pNum >= 1) {
          opts.page = Math.min(20, pNum);
        }
        continue;
      }
    }

    // 4. Standalone page number on server_pp leaderboard (e.g. `;servertop 2`)
    if (opts.scope === 'server_pp' && /^\d+$/.test(token)) {
      const pNum = parseInt(token, 10);
      if (pNum >= 1 && pNum <= 20) {
        opts.page = pNum;
        continue;
      }
    }

    // 5. Beatmap link or Beatmap ID
    if (!opts.beatmapInput) {
      const parsedBm = parseBeatmapInput(token);
      if (parsedBm) {
        opts.beatmapInput = parsedBm;
        continue;
      }
    }

    // 6. Unrecognized non-option token
    if (!opts.invalidArg) {
      opts.invalidArg = token;
    }
  }

  // Ensure sort is valid for final scope
  if (opts.scope === 'server_pp') {
    if (!['pp', 'acc', 'playcount', 'playtime'].includes(opts.sort)) {
      opts.sort = 'pp';
    }
  } else {
    if (!['score', 'pp', 'acc', 'combo', 'miss'].includes(opts.sort)) {
      opts.sort = 'score';
    }
  }

  return opts;
}

/**
 * Resolve beatmap ID strictly from explicit input OR a direct reply message.
 * Does NOT scan old channel history so bare `;lb` / `;slb` without a reply or ID is rejected.
 */
async function resolveTargetBeatmapId({ beatmapInput, message, osuApi }) {
  if (beatmapInput) {
    const parsed = typeof beatmapInput === 'string' ? parseBeatmapInput(beatmapInput) : beatmapInput;
    if (parsed) {
      const resolved = await osuApi.resolveBeatmap(parsed);
      if (resolved?.id) return { beatmapId: resolved.id, beatmap: resolved };
    }
    return { beatmapId: null, beatmap: null };
  }

  // Only check direct reply target if triggered from a prefix message
  if (message && message.reference && message.reference.messageId) {
    const targetMessage = await message.channel?.messages?.fetch(message.reference.messageId).catch(() => null);
    if (targetMessage) {
      const bmId = await extractBeatmapFromMessage(targetMessage, osuApi);
      if (bmId) return { beatmapId: bmId, beatmap: null };
    }
  }

  return { beatmapId: null, beatmap: null };
}

/**
 * Determine whether a score was set on osu!stable (or with Classic mod).
 */
function isStableScore(score) {
  if (!score) return false;

  // Explicit Lazer build_id means the score was set on osu!lazer client
  if (score.build_id != null && Number(score.build_id) > 0) {
    return false;
  }

  const rawMods = parseMods(score.mods);
  if (rawMods.includes('CL')) {
    return true;
  }

  // Lazer-exclusive indicators (excluding 'CL')
  const lazerExclusiveMods = [
    'DA', 'AC', 'BL', 'MR', 'TP', 'MU', 'NS', 'MG', 'RP',
    'AT', 'DF', 'WU', 'WD', 'TC', 'BR', 'SG', 'ST', 'RD', 'AL', 'FF'
  ];
  const hasLazerExclusiveMod = (score.mods || []).some(m => {
    const acr = (typeof m === 'string' ? m : m?.acronym || '').toUpperCase();
    const hasCustomSettings = Boolean(typeof m === 'object' && m?.settings != null && Object.keys(m.settings).length > 0);
    return lazerExclusiveMods.includes(acr) || hasCustomSettings;
  });
  if (hasLazerExclusiveMod) return false;

  const stats = score.statistics || {};
  if (
    stats.slider_tail_hit != null ||
    stats.large_tick_hit != null ||
    stats.small_tick_hit != null
  ) {
    return false;
  }

  if (score.legacy_score_id === null && score.id != null) {
    return false;
  }

  return true;
}

/**
 * Get normalized mod acronyms for Leaderboard display (preserving/adding `+CL` for osu!stable scores).
 */
function getLeaderboardDisplayMods(score) {
  if (!score) return [];
  const rawMods = parseMods(score.mods);
  if (isStableScore(score) && !rawMods.includes('CL')) {
    return [...rawMods, 'CL'];
  }
  return rawMods;
}

/**
 * Get Lazer-mode standardized score (~1,000,000 scale) for Leaderboard display & sorting.
 */
function getLeaderboardLazerScore(score, beatmap = null) {
  if (!score) return 0;
  const total = Number(score.total_score ?? 0);
  if (score.total_score != null && total > 0 && total <= 1400000) {
    return Math.round(total);
  }
  const bm = beatmap || score.beatmap || {};
  const mapMaxCombo = bm.max_combo || bm.count_max_combo || null;
  const cleanMods = parseMods(score.mods).filter(m => m !== 'CL');
  return calculateLazerScore(score, mapMaxCombo, cleanMods);
}

/**
 * Check if a score matches the requested mod filter (handling `+CL` for Stable scores gracefully).
 */
function matchesModFilter(score, modsFilter, modsExact = false) {
  if (!modsFilter || modsFilter.length === 0) return true;

  const fullMods = getLeaderboardDisplayMods(score);
  const filterRequestsCl = modsFilter.includes('CL');
  const effectiveScoreMods = filterRequestsCl
    ? fullMods
    : fullMods.filter(m => m !== 'CL');

  if (modsFilter[0] === 'NM') {
    return effectiveScoreMods.length === 0;
  }

  const hasMod = (reqMod) => {
    if (reqMod === 'DT') return effectiveScoreMods.includes('DT') || effectiveScoreMods.includes('NC');
    return effectiveScoreMods.includes(reqMod);
  };

  if (!modsFilter.every(hasMod)) return false;
  if (modsExact && effectiveScoreMods.length !== modsFilter.length) return false;
  return true;
}

function isScoreEffectiveFc(score, bm = {}) {
  if (!score || score.passed === false || String(score.rank || '').toUpperCase() === 'F') return false;
  const mapMax = bm.max_combo || bm.count_max_combo || 0;
  const misses = score.statistics?.miss ?? score.statistics?.count_miss ?? 0;
  return (
    isFullCombo(score, bm, mapMax) ||
    (misses === 0 && mapMax > 0 && (score.max_combo || 0) >= mapMax - 2)
  );
}

function getNumericScoreValue(score, beatmap = null) {
  return getLeaderboardLazerScore(score, beatmap);
}

function sortBeatmapScores(scores = [], sortMode = 'score', beatmap = null) {
  const sorted = [...scores];
  if (sortMode === 'pp') {
    sorted.sort((a, b) => (Number(b.pp ?? -1) - Number(a.pp ?? -1)) || (getNumericScoreValue(b, beatmap) - getNumericScoreValue(a, beatmap)));
  } else if (sortMode === 'acc') {
    sorted.sort((a, b) => (Number(b.accuracy || 0) - Number(a.accuracy || 0)) || (getNumericScoreValue(b, beatmap) - getNumericScoreValue(a, beatmap)));
  } else if (sortMode === 'combo') {
    sorted.sort((a, b) => (Number(b.max_combo || 0) - Number(a.max_combo || 0)) || (getNumericScoreValue(b, beatmap) - getNumericScoreValue(a, beatmap)));
  } else if (sortMode === 'miss') {
    sorted.sort((a, b) => {
      const ma = a.statistics?.miss ?? a.statistics?.count_miss ?? 0;
      const mb = b.statistics?.miss ?? b.statistics?.count_miss ?? 0;
      if (ma !== mb) return ma - mb;
      return getNumericScoreValue(b, beatmap) - getNumericScoreValue(a, beatmap);
    });
  } else {
    // Default: Lazer standardized score order
    sorted.sort((a, b) => {
      const diff = getNumericScoreValue(b, beatmap) - getNumericScoreValue(a, beatmap);
      if (diff !== 0) return diff;
      if (a.global_position != null && b.global_position != null) {
        return a.global_position - b.global_position;
      }
      return 0;
    });
  }
  return sorted;
}

/**
 * Format active filter pills for Leaderboard card headers.
 */
function formatLeaderboardFilterTags(opts = {}, lang = 'en') {
  const isId = lang === 'id';
  const tags = [];

  if (opts.mods && opts.mods.length > 0) {
    if (opts.mods[0] === 'NM') {
      tags.push('+NM');
    } else {
      tags.push(`+${opts.mods.join('')}${opts.modsExact ? '!' : ''}`);
    }
  }

  if (opts.fc === true) tags.push(isId ? 'HANYA FC' : 'FC ONLY');
  if (opts.fc === false) tags.push(isId ? 'TANPA FC' : 'NO FC');

  const defaultSort = opts.scope === 'server_pp' ? 'pp' : 'score';
  if (opts.sort && opts.sort !== defaultSort) {
    const sortLabels = isId
      ? {
          score: 'SKOR',
          pp: 'PP',
          acc: 'AKURASI',
          combo: 'KOMBO',
          miss: 'MISS',
          playcount: 'MAIN',
          playtime: 'WAKTU'
        }
      : {
          score: 'SCORE',
          pp: 'PP',
          acc: 'ACC',
          combo: 'COMBO',
          miss: 'MISS',
          playcount: 'PLAYS',
          playtime: 'TIME'
        };
    const lbl = sortLabels[opts.sort] || opts.sort.toUpperCase();
    tags.push(isId ? `URUT: ${lbl}` : `SORT: ${lbl}`);
  }

  return tags;
}

/**
 * Fetch, filter, sort, paginate, and enrich Beatmap Leaderboard data (Global or Discord Server).
 */
async function fetchBeatmapLeaderboardData({
  osuApi,
  beatmapId,
  preloadedBeatmap = null,
  scope = 'global',
  guild = null,
  callerDiscordId = null,
  opts = {}
}) {
  const beatmap = preloadedBeatmap || await osuApi.getBeatmap(beatmapId);
  const effectiveMode = opts.mode || beatmap.mode || 'osu';
  const linkedCaller = callerDiscordId ? getLinkedUser(callerDiscordId) : null;

  let rawScores = [];
  let linkedGuildMembersCount = 0;

  if (scope === 'server') {
    const guildMembers = await resolveGuildLinkedMembers(guild);
    linkedGuildMembersCount = guildMembers.length;

    if (guildMembers.length > 0) {
      const hasModOrFcFilter = Boolean((opts.mods && opts.mods.length > 0) || opts.fc !== null);
      const batchSize = 8;
      const memberBestScores = [];

      for (let i = 0; i < guildMembers.length; i += batchSize) {
        const batch = guildMembers.slice(i, i + batchSize);
        const batchRes = await Promise.all(batch.map(async memberRec => {
          try {
            if (hasModOrFcFilter) {
              const allScores = await osuApi.getUserBeatmapScoresAll(beatmap.id, memberRec.osuId, effectiveMode);
              const matching = allScores.filter(sc => {
                if (!matchesModFilter(sc, opts.mods, opts.modsExact)) return false;
                if (opts.fc === true && !isScoreEffectiveFc(sc, beatmap)) return false;
                if (opts.fc === false && isScoreEffectiveFc(sc, beatmap)) return false;
                return true;
              });
              if (matching.length === 0) return null;

              // If sorting by PP on unranked/loved maps, enrich matching plays for this user first
              if (opts.sort === 'pp' && matching.some(m => m.pp == null)) {
                await osuApi.enrichLeaderboardScores(matching, beatmap);
              }
              const bestForUser = sortBeatmapScores(matching, opts.sort || 'score', beatmap)[0];
              if (bestForUser && !bestForUser.user) {
                bestForUser.user = {
                  id: memberRec.osuId,
                  username: memberRec.osuUsername,
                  avatar_url: `https://a.ppy.sh/${memberRec.osuId}`
                };
              }
              return bestForUser;
            } else {
              const best = await osuApi.getUserBeatmapScore(beatmap.id, memberRec.osuId, effectiveMode);
              if (best && !best.user) {
                best.user = {
                  id: memberRec.osuId,
                  username: memberRec.osuUsername,
                  avatar_url: `https://a.ppy.sh/${memberRec.osuId}`
                };
              }
              return best;
            }
          } catch (_) {
            return null;
          }
        }));

        for (const sc of batchRes) {
          if (sc) memberBestScores.push(sc);
        }
      }

      // Hydrate full user objects (country flag, updated username, avatar) in one bulk call if missing country_code
      const missingUserMetaIds = memberBestScores
        .filter(sc => !sc.user?.country_code && !sc.user?.country?.code)
        .map(sc => sc.user?.id || sc.user_id)
        .filter(Boolean);

      if (missingUserMetaIds.length > 0) {
        const bulkUsers = await osuApi.getUsersBulk(missingUserMetaIds, effectiveMode).catch(() => []);
        const userMap = new Map(bulkUsers.map(u => [Number(u.id), u]));
        for (const sc of memberBestScores) {
          const uid = Number(sc.user?.id || sc.user_id);
          if (userMap.has(uid)) {
            sc.user = userMap.get(uid);
          }
        }
      }

      rawScores = memberBestScores;
    }
  } else {
    // Global Leaderboard (Top 50 from Bancho)
    rawScores = await osuApi.getBeatmapScores(beatmap.id, effectiveMode);
  }

  // Apply mod & FC filters
  const filteredScores = rawScores.filter(sc => {
    if (!matchesModFilter(sc, opts.mods, opts.modsExact)) return false;
    if (opts.fc === true && !isScoreEffectiveFc(sc, beatmap)) return false;
    if (opts.fc === false && isScoreEffectiveFc(sc, beatmap)) return false;
    return true;
  });

  // If sorting by PP and some scores lack PP (e.g. Loved/Unranked map), enrich all filtered scores before sorting
  if (opts.sort === 'pp' && filteredScores.some(sc => sc.pp == null)) {
    await osuApi.enrichLeaderboardScores(filteredScores, beatmap);
  }

  const rawSortedScores = sortBeatmapScores(filteredScores, opts.sort || 'score', beatmap);

  // Deduplicate by osu! user ID so one osu! player never appears twice on the leaderboard
  const seenUserIds = new Set();
  const sortedScores = [];
  for (const sc of rawSortedScores) {
    const uid = Number(sc?.user?.id || sc?.user_id || 0);
    if (uid > 0) {
      if (seenUserIds.has(uid)) continue;
      seenUserIds.add(uid);
    }
    sortedScores.push(sc);
  }

  // Assign display rank (1..N within current filtered leaderboard)
  sortedScores.forEach((sc, idx) => {
    sc.display_rank = idx + 1;
  });

  const totalCount = sortedScores.length;
  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));
  const currentPage = Math.min(Math.max(1, opts.page || 1), totalPages);
  const startIdx = (currentPage - 1) * PAGE_SIZE;
  const pageScores = sortedScores.slice(startIdx, startIdx + PAGE_SIZE);

  // Determine Caller's Personal Best (for highlighting or pinned footer row)
  let callerEntry = null;
  if (linkedCaller?.osuId) {
    const callerOsuId = Number(linkedCaller.osuId);
    const foundInSorted = sortedScores.find(sc => Number(sc.user?.id || sc.user_id) === callerOsuId);

    if (foundInSorted) {
      callerEntry = {
        score: foundInSorted,
        rank: foundInSorted.display_rank,
        onCurrentPage: pageScores.some(sc => Number(sc.user?.id || sc.user_id) === callerOsuId)
      };
    } else if (scope === 'global') {
      // Caller is outside Top 50 Global -> fetch their personal best on this map!
      try {
        const hasModOrFcFilter = Boolean((opts.mods && opts.mods.length > 0) || opts.fc !== null);
        let pbScore = null;
        if (hasModOrFcFilter) {
          const allMyScores = await osuApi.getUserBeatmapScoresAll(beatmap.id, callerOsuId, effectiveMode);
          const myMatching = allMyScores.filter(sc => {
            if (!matchesModFilter(sc, opts.mods, opts.modsExact)) return false;
            if (opts.fc === true && !isScoreEffectiveFc(sc, beatmap)) return false;
            if (opts.fc === false && isScoreEffectiveFc(sc, beatmap)) return false;
            return true;
          });
          if (myMatching.length > 0) {
            // Enrich missing PP (Loved/Unranked maps) before choosing the PB by PP
            if (opts.sort === 'pp' && myMatching.some(sc => sc.pp == null)) {
              await osuApi.enrichLeaderboardScores(myMatching, beatmap);
            }
            pbScore = sortBeatmapScores(myMatching, opts.sort || 'score', beatmap)[0];
          }
        } else {
          pbScore = await osuApi.getUserBeatmapScore(beatmap.id, callerOsuId, effectiveMode);
        }

        if (pbScore) {
          if (!pbScore.user || (!pbScore.user.country_code && !pbScore.user.country?.code)) {
            const fullCaller = await osuApi.getUser(callerOsuId, effectiveMode).catch(() => null);
            pbScore.user = fullCaller || {
              id: callerOsuId,
              username: linkedCaller.osuUsername,
              avatar_url: `https://a.ppy.sh/${callerOsuId}`
            };
          }
          callerEntry = {
            score: pbScore,
            rank: pbScore.leaderboard_position || null,
            onCurrentPage: false
          };
        }
      } catch (_) {}
    }
  }

  // Enrich visible page scores + pinned caller PB (if not already enriched)
  const toEnrich = [...pageScores];
  if (callerEntry?.score && !toEnrich.includes(callerEntry.score)) {
    toEnrich.push(callerEntry.score);
  }
  await osuApi.enrichLeaderboardScores(toEnrich, beatmap);

  return {
    beatmap,
    scope,
    mode: effectiveMode,
    rawCount: rawScores.length,
    linkedGuildMembersCount,
    totalCount,
    totalPages,
    currentPage,
    pageScores,
    callerOsuId: linkedCaller?.osuId ? Number(linkedCaller.osuId) : null,
    callerEntry
  };
}

/**
 * Fetch, sort, and paginate Discord Server Overall PP Leaderboard (`/servertop` / `;slb pp`).
 */
async function fetchServerPpLeaderboardData({
  osuApi,
  guild,
  callerDiscordId = null,
  opts = {}
}) {
  const effectiveMode = opts.mode || 'osu';
  const sortMode = ['pp', 'acc', 'playcount', 'playtime'].includes(opts.sort) ? opts.sort : 'pp';
  const linkedCaller = callerDiscordId ? getLinkedUser(callerDiscordId) : null;

  const guildMembers = await resolveGuildLinkedMembers(guild);
  if (guildMembers.length === 0) {
    return {
      mode: effectiveMode,
      sort: sortMode,
      linkedGuildMembersCount: 0,
      totalCount: 0,
      totalPages: 1,
      currentPage: 1,
      pageUsers: [],
      callerOsuId: linkedCaller?.osuId ? Number(linkedCaller.osuId) : null,
      callerEntry: null
    };
  }

  const osuIds = guildMembers.map(m => m.osuId);
  const users = await osuApi.getUsersBulk(osuIds, effectiveMode);

  const uniqueUsersMap = new Map();
  for (const u of users) {
    if (u && u.id != null && !uniqueUsersMap.has(Number(u.id))) {
      uniqueUsersMap.set(Number(u.id), u);
    }
  }

  const sortedUsers = [...uniqueUsersMap.values()].sort((a, b) => {
    const sa = a.statistics || {};
    const sb = b.statistics || {};
    if (sortMode === 'acc') {
      return (Number(sb.hit_accuracy || 0) - Number(sa.hit_accuracy || 0)) || (Number(sb.pp || 0) - Number(sa.pp || 0));
    }
    if (sortMode === 'playcount') {
      return (Number(sb.play_count || 0) - Number(sa.play_count || 0)) || (Number(sb.pp || 0) - Number(sa.pp || 0));
    }
    if (sortMode === 'playtime') {
      return (Number(sb.play_time || 0) - Number(sa.play_time || 0)) || (Number(sb.pp || 0) - Number(sa.pp || 0));
    }
    // Default: Total PP
    return (Number(sb.pp || 0) - Number(sa.pp || 0)) ||
      ((sa.global_rank || 999999999) - (sb.global_rank || 999999999));
  });

  sortedUsers.forEach((u, idx) => {
    u.server_rank = idx + 1;
  });

  const totalCount = sortedUsers.length;
  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));
  const currentPage = Math.min(Math.max(1, opts.page || 1), totalPages);
  const startIdx = (currentPage - 1) * PAGE_SIZE;
  const pageUsers = sortedUsers.slice(startIdx, startIdx + PAGE_SIZE);

  let callerEntry = null;
  if (linkedCaller?.osuId) {
    const callerOsuId = Number(linkedCaller.osuId);
    const found = sortedUsers.find(u => Number(u.id) === callerOsuId);
    if (found) {
      callerEntry = {
        user: found,
        rank: found.server_rank,
        onCurrentPage: pageUsers.some(u => Number(u.id) === callerOsuId)
      };
    }
  }

  return {
    mode: effectiveMode,
    sort: sortMode,
    linkedGuildMembersCount: guildMembers.length,
    totalCount,
    totalPages,
    currentPage,
    pageUsers,
    callerOsuId: linkedCaller?.osuId ? Number(linkedCaller.osuId) : null,
    callerEntry
  };
}

/**
 * Encode stateless Beatmap Leaderboard button customId (always < 80 chars).
 * Format: lb|<action>|<scopeChar>|<beatmapId>|<targetPage>|<sort>|<modsToken>|<fcToken>|<modeToken>
 */
function encodeBeatmapLbCustomId(action, state) {
  const scopeChar = state.scope === 'server' ? 's' : 'g';
  const bmId = state.beatmapId;
  const page = state.page || 1;
  const sort = state.sort || 'score';
  const modsToken = (state.mods && state.mods.length > 0)
    ? `${state.mods.join('')}${state.modsExact ? '!' : ''}`
    : '-';
  const fcToken = state.fc === true ? '1' : (state.fc === false ? '0' : '-');
  const modeToken = state.mode || '-';
  const build = mods => `lb|${action}|${scopeChar}|${bmId}|${page}|${sort}|${mods}|${fcToken}|${modeToken}`;

  let customId = build(modsToken);
  if (customId.length > MAX_CUSTOM_ID_LENGTH && modsToken !== '-') {
    // Drop trailing 2-char mod acronyms (keeping the exact '!' marker) until it fits Discord's limit
    const exactMark = modsToken.endsWith('!') ? '!' : '';
    let modsBody = exactMark ? modsToken.slice(0, -1) : modsToken;
    while (modsBody.length > 0 && customId.length > MAX_CUSTOM_ID_LENGTH) {
      modsBody = modsBody.slice(0, -2);
      customId = build(modsBody ? `${modsBody}${exactMark}` : '-');
    }
  }
  return customId.slice(0, MAX_CUSTOM_ID_LENGTH);
}

function decodeBeatmapLbCustomId(customId) {
  if (!customId || !customId.startsWith('lb|')) return null;
  const parts = customId.split('|');
  if (parts.length < 9) return null;

  const [, action, scopeChar, bmIdStr, pageStr, sort, modsToken, fcToken, modeToken] = parts;
  const beatmapId = parseInt(bmIdStr, 10);
  if (isNaN(beatmapId)) return null;

  let mods = null;
  let modsExact = false;
  if (modsToken && modsToken !== '-') {
    modsExact = modsToken.endsWith('!');
    const cleaned = modsExact ? modsToken.slice(0, -1) : modsToken;
    mods = cleaned === 'NM' ? ['NM'] : parseMods(cleaned);
    if (cleaned === 'NM') modsExact = true;
  }

  const fc = fcToken === '1' ? true : (fcToken === '0' ? false : null);
  const mode = modeToken && modeToken !== '-' ? modeToken : null;

  return {
    action,
    scope: scopeChar === 's' ? 'server' : 'global',
    beatmapId,
    page: Math.max(1, parseInt(pageStr, 10) || 1),
    sort: sort || 'score',
    mods,
    modsExact,
    fc,
    mode
  };
}

/**
 * Build interactive ActionRows for Beatmap Leaderboard messages:
 * - Row 1: Scope Toggle (Global <-> Server) + Prev / Page X/Y / Next
 * - Row 2: Open Beatmap on osu! + Beatconnect Download
 */
function createBeatmapLeaderboardComponents({
  beatmap,
  scope = 'global',
  currentPage = 1,
  totalPages = 1,
  opts = {},
  inGuild = true,
  originalInput = null,
  lang = 'en'
}) {
  const rows = [];
  const baseState = {
    scope,
    beatmapId: beatmap.id,
    page: currentPage,
    sort: opts.sort || 'score',
    mods: opts.mods || null,
    modsExact: Boolean(opts.modsExact),
    fc: opts.fc ?? null,
    mode: opts.mode || beatmap.mode || 'osu'
  };

  const navRow = new ActionRowBuilder();

  // Toggle button between Global and Server (when inside a Discord server)
  if (inGuild) {
    const nextScope = scope === 'server' ? 'global' : 'server';
    const toggleLabel = scope === 'server'
      ? t(lang, 'btn_lb_switch_global')
      : t(lang, 'btn_lb_switch_server');

    navRow.addComponents(
      new ButtonBuilder()
        .setCustomId(encodeBeatmapLbCustomId('sw', { ...baseState, scope: nextScope, page: 1 }))
        .setLabel(toggleLabel)
        .setEmoji(scope === 'server' ? '🌐' : '🏠')
        .setStyle(ButtonStyle.Primary)
    );
  }

  if (totalPages > 1) {
    navRow.addComponents(
      new ButtonBuilder()
        .setCustomId(encodeBeatmapLbCustomId('pv', { ...baseState, page: Math.max(1, currentPage - 1) }))
        .setLabel('◀')
        .setStyle(ButtonStyle.Secondary)
        .setDisabled(currentPage <= 1),
      new ButtonBuilder()
        .setCustomId(`lb|noop|${beatmap.id}|${currentPage}`)
        .setLabel(`${currentPage} / ${totalPages}`)
        .setStyle(ButtonStyle.Secondary)
        .setDisabled(true),
      new ButtonBuilder()
        .setCustomId(encodeBeatmapLbCustomId('nx', { ...baseState, page: Math.min(totalPages, currentPage + 1) }))
        .setLabel('▶')
        .setStyle(ButtonStyle.Secondary)
        .setDisabled(currentPage >= totalPages)
    );
  }

  if (navRow.components.length > 0) {
    rows.push(navRow);
  }

  // External Links Row
  const linkRow = new ActionRowBuilder();
  const setId = beatmap.beatmapset_id || beatmap.beatmapset?.id;
  const beatmapUrl = getCanonicalBeatmapUrl(beatmap, originalInput);

  linkRow.addComponents(
    new ButtonBuilder()
      .setLabel(t(lang, 'btn_open_beatmap'))
      .setStyle(ButtonStyle.Link)
      .setURL(beatmapUrl)
      .setEmoji('1572543237615386655')
  );

  if (setId) {
    linkRow.addComponents(
      new ButtonBuilder()
        .setLabel(t(lang, 'btn_download'))
        .setStyle(ButtonStyle.Link)
        .setURL(`https://beatconnect.io/b/${setId}`)
        .setEmoji('📥')
    );
  }

  rows.push(linkRow);
  return rows;
}

/**
 * Stateless encoding for Server Overall PP Leaderboard pagination buttons.
 * Format: slbpp|<action>|<targetPage>|<sort>|<mode>
 */
function encodeServerPpCustomId(action, { page = 1, sort = 'pp', mode = 'osu' }) {
  return `slbpp|${action}|${page}|${sort}|${mode || 'osu'}`;
}

function decodeServerPpCustomId(customId) {
  if (!customId || !customId.startsWith('slbpp|')) return null;
  const parts = customId.split('|');
  if (parts.length < 5) return null;
  const [, action, pageStr, sort, mode] = parts;
  return {
    action,
    page: Math.max(1, parseInt(pageStr, 10) || 1),
    sort: sort || 'pp',
    mode: mode || 'osu'
  };
}

function createServerPpLeaderboardComponents({
  currentPage = 1,
  totalPages = 1,
  sort = 'pp',
  mode = 'osu'
}) {
  if (totalPages <= 1) return [];

  const row = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId(encodeServerPpCustomId('pv', { page: Math.max(1, currentPage - 1), sort, mode }))
      .setLabel('◀')
      .setStyle(ButtonStyle.Secondary)
      .setDisabled(currentPage <= 1),
    new ButtonBuilder()
      .setCustomId(`slbpp|noop|${currentPage}|${sort}|${mode}`)
      .setLabel(`${currentPage} / ${totalPages}`)
      .setStyle(ButtonStyle.Secondary)
      .setDisabled(true),
    new ButtonBuilder()
      .setCustomId(encodeServerPpCustomId('nx', { page: Math.min(totalPages, currentPage + 1), sort, mode }))
      .setLabel('▶')
      .setStyle(ButtonStyle.Secondary)
      .setDisabled(currentPage >= totalPages)
  );

  return [row];
}

/**
 * Build compact Discord Embed callout inviting unlinked server members to link their osu! account.
 */
function createServerTopCalloutEmbed(lang = 'en') {
  return new EmbedBuilder()
    .setColor('#fbbf24')
    .setDescription(t(lang, 'servertop_callout_desc'));
}

module.exports = {
  PAGE_SIZE,
  invalidateGuildMemberCache,
  resolveGuildLinkedMembers,
  parseLeaderboardArgs,
  resolveTargetBeatmapId,
  isStableScore,
  getLeaderboardDisplayMods,
  getLeaderboardLazerScore,
  matchesModFilter,
  formatLeaderboardFilterTags,
  fetchBeatmapLeaderboardData,
  fetchServerPpLeaderboardData,
  encodeBeatmapLbCustomId,
  decodeBeatmapLbCustomId,
  createBeatmapLeaderboardComponents,
  encodeServerPpCustomId,
  decodeServerPpCustomId,
  createServerPpLeaderboardComponents,
  createServerTopCalloutEmbed
};
