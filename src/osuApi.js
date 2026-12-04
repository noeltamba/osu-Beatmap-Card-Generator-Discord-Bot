const { calculateScorePp, getBeatmapOsuContent } = require('./ppCalculator');
const { t } = require('./i18n');

function createApiError(i18nKey, i18nParams = {}) {
  const err = new Error(t('en', i18nKey, i18nParams));
  err.i18nKey = i18nKey;
  err.i18nParams = i18nParams;
  return err;
}

/**
 * osu! API v2 Client with automatic OAuth token management
 */

class OsuApi {
  constructor(clientId, clientSecret) {
    this.clientId = clientId;
    this.clientSecret = clientSecret;
    this.token = null;
    this.tokenExpiresAt = 0;
    this.beatmapCache = new Map();
    this.attributesCache = new Map();
  }

  async getAccessToken() {
    // If token exists and is valid for at least 60 more seconds, reuse it
    if (this.token && Date.now() < this.tokenExpiresAt - 60000) {
      return this.token;
    }

    if (!this.clientId || this.clientId === 'your_osu_client_id_here' || !this.clientSecret || this.clientSecret === 'your_osu_client_secret_here' || this.clientSecret === 'ISI_CLIENT_SECRET_KAMU_DISINI') {
      throw createApiError('api_err_missing_creds');
    }

    const response = await fetch('https://osu.ppy.sh/oauth/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify({
        client_id: parseInt(this.clientId, 10),
        client_secret: this.clientSecret,
        grant_type: 'client_credentials',
        scope: 'public'
      })
    });

    if (!response.ok) {
      throw createApiError('api_err_auth_failed', { status: response.status });
    }

    const data = await response.json();
    this.token = data.access_token;
    this.tokenExpiresAt = Date.now() + (data.expires_in * 1000);
    return this.token;
  }

  getDefaultHeaders(token) {
    return {
      'Authorization': `Bearer ${token}`,
      'Accept': 'application/json',
      'x-api-version': '20240101'
    };
  }

  async getBeatmap(beatmapId) {
    if (this.beatmapCache.has(beatmapId)) {
      return this.beatmapCache.get(beatmapId);
    }

    const token = await this.getAccessToken();

    const response = await fetch(`https://osu.ppy.sh/api/v2/beatmaps/${beatmapId}`, {
      headers: this.getDefaultHeaders(token)
    });

    if (response.status === 404) {
      throw createApiError('api_err_beatmap_not_found', { id: beatmapId });
    }

    if (!response.ok) {
      throw createApiError('api_err_beatmap_fetch', { status: response.status });
    }

    const data = await response.json();
    this.beatmapCache.set(beatmapId, data);
    return data;
  }

  async getBeatmapset(setId) {
    const token = await this.getAccessToken();

    const response = await fetch(`https://osu.ppy.sh/api/v2/beatmapsets/${setId}`, {
      headers: this.getDefaultHeaders(token)
    });

    if (response.status === 404) {
      throw createApiError('api_err_beatmapset_not_found', { id: setId });
    }

    if (!response.ok) {
      throw createApiError('api_err_beatmapset_fetch', { status: response.status });
    }

    return await response.json();
  }

  async getBeatmapAttributes(beatmapId, mods = [], ruleset = 'osu') {
    const cleanMods = (mods || []).map(m => typeof m === 'string' ? m.toUpperCase() : (m.acronym || '').toUpperCase()).filter(Boolean);
    const cacheKey = `${beatmapId}:${cleanMods.sort().join('')}:${ruleset}`;

    if (this.attributesCache.has(cacheKey)) {
      return this.attributesCache.get(cacheKey);
    }

    try {
      const token = await this.getAccessToken();
      const response = await fetch(`https://osu.ppy.sh/api/v2/beatmaps/${beatmapId}/attributes`, {
        method: 'POST',
        headers: {
          ...this.getDefaultHeaders(token),
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          mods: cleanMods,
          ruleset: ruleset || 'osu'
        })
      });

      if (!response.ok) {
        return null;
      }

      const data = await response.json();
      const result = data?.attributes || null;
      if (result) {
        this.attributesCache.set(cacheKey, result);
      }
      return result;
    } catch (e) {
      console.warn(`Gagal mengambil attributes untuk beatmap ${beatmapId}:`, e.message);
      return null;
    }
  }

  async resolveBeatmap(parsed) {
    if (!parsed) {
      throw createApiError('api_err_invalid_beatmap');
    }

    if (parsed.type === 'beatmap') {
      return await this.getBeatmap(parsed.id);
    }

    if (parsed.type === 'beatmapset') {
      const set = await this.getBeatmapset(parsed.id);
      if (!set.beatmaps || set.beatmaps.length === 0) {
        throw createApiError('api_err_beatmapset_empty');
      }
      // Sort to get the highest star rating difficulty
      const sorted = [...set.beatmaps].sort((a, b) => (b.difficulty_rating || 0) - (a.difficulty_rating || 0));
      const chosen = sorted[0];
      chosen.beatmapset = set;
      return chosen;
    }

    throw createApiError('api_err_beatmap_unsupported');
  }

  async getUser(usernameOrId, mode = 'osu') {
    const token = await this.getAccessToken();
    const cleanUser = String(usernameOrId).trim();
    const isId = /^\d+$/.test(cleanUser);
    const query = isId ? '' : '?key=username';
    const cleanMode = ['osu', 'taiko', 'fruits', 'mania'].includes(mode) ? mode : 'osu';

    const response = await fetch(`https://osu.ppy.sh/api/v2/users/${encodeURIComponent(cleanUser)}/${cleanMode}${query}`, {
      headers: this.getDefaultHeaders(token)
    });

    if (response.status === 404) {
      throw createApiError('api_err_user_not_found', { user: usernameOrId });
    }

    if (!response.ok) {
      throw createApiError('api_err_user_fetch', { status: response.status });
    }

    return await response.json();
  }

  async getUserRecentScore(userId, limit = 1, includeFails = 1, mode = null) {
    const token = await this.getAccessToken();
    const modeQuery = mode && ['osu', 'taiko', 'fruits', 'mania'].includes(mode) ? `&mode=${mode}` : '';

    const response = await fetch(`https://osu.ppy.sh/api/v2/users/${userId}/scores/recent?include_fails=${includeFails}&limit=${limit}${modeQuery}`, {
      headers: this.getDefaultHeaders(token)
    });

    if (!response.ok) {
      throw createApiError('api_err_recent_fetch', { status: response.status });
    }

    const data = await response.json();
    if (Array.isArray(data)) {
      for (const score of data) {
        if (score.passed === false) {
          score.fail_rank = score.rank;
          score.rank = 'F';
        }
      }
    }
    return data;
  }

  async getUserBestScore(userId, limit = 5) {
    const token = await this.getAccessToken();

    const response = await fetch(`https://osu.ppy.sh/api/v2/users/${userId}/scores/best?limit=${limit}`, {
      headers: this.getDefaultHeaders(token)
    });

    if (!response.ok) {
      throw createApiError('api_err_top_fetch', { status: response.status });
    }

    return await response.json();
  }

  async getUserBeatmapScore(beatmapId, userId, mode = null) {
    const token = await this.getAccessToken();
    const cleanUser = String(userId).trim();
    const query = mode && ['osu', 'taiko', 'fruits', 'mania'].includes(mode) ? `?mode=${mode}&ruleset=${mode}` : '';

    try {
      const response = await fetch(`https://osu.ppy.sh/api/v2/beatmaps/${beatmapId}/scores/users/${encodeURIComponent(cleanUser)}${query}`, {
        headers: this.getDefaultHeaders(token)
      });

      if (response.status === 404) {
        return null;
      }

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const data = await response.json();
      if (data?.score && data.position != null) {
        data.score.leaderboard_position = data.position;
      }
      return data?.score || null;
    } catch (err) {
      if (err.message?.includes('404')) return null;
      throw err;
    }
  }

  async getUserBeatmapScoresAll(beatmapId, userId, mode = null) {
    const token = await this.getAccessToken();
    const cleanUser = String(userId).trim();
    const validMode = mode && ['osu', 'taiko', 'fruits', 'mania'].includes(mode) ? mode : null;
    const query = validMode ? `?ruleset=${validMode}&mode=${validMode}` : '';

    try {
      const response = await fetch(`https://osu.ppy.sh/api/v2/beatmaps/${beatmapId}/scores/users/${encodeURIComponent(cleanUser)}/all${query}`, {
        headers: this.getDefaultHeaders(token)
      });

      if (response.status === 404) {
        return [];
      }

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const data = await response.json();
      return Array.isArray(data?.scores) ? data.scores : [];
    } catch (err) {
      if (err.message?.includes('404')) return [];
      throw err;
    }
  }

  async getBeatmapScores(beatmapId, mode = null) {
    const token = await this.getAccessToken();
    const validMode = mode && ['osu', 'taiko', 'fruits', 'mania'].includes(mode) ? mode : null;
    const query = validMode ? `?mode=${validMode}&ruleset=${validMode}` : '';

    const response = await fetch(`https://osu.ppy.sh/api/v2/beatmaps/${beatmapId}/scores${query}`, {
      headers: this.getDefaultHeaders(token)
    });

    if (response.status === 404) {
      return [];
    }

    if (!response.ok) {
      throw createApiError('api_err_lb_fetch', { status: response.status });
    }

    const data = await response.json();
    const scores = Array.isArray(data?.scores) ? data.scores : [];
    scores.forEach((sc, idx) => {
      sc.global_position = idx + 1;
    });
    return scores;
  }

  async getUsersBulk(userIds = [], mode = 'osu') {
    const cleanMode = ['osu', 'taiko', 'fruits', 'mania'].includes(mode) ? mode : 'osu';
    const uniqueIds = [...new Set(userIds.map(id => parseInt(id, 10)).filter(id => !isNaN(id) && id > 0))];
    if (uniqueIds.length === 0) return [];

    const token = await this.getAccessToken();
    const results = [];
    const batchSize = 50;

    for (let i = 0; i < uniqueIds.length; i += batchSize) {
      const batch = uniqueIds.slice(i, i + batchSize);
      const query = batch.map(id => `ids[]=${encodeURIComponent(id)}`).join('&');

      try {
        const response = await fetch(`https://osu.ppy.sh/api/v2/users?${query}`, {
          headers: this.getDefaultHeaders(token)
        });

        if (response.ok) {
          const data = await response.json();
          const users = Array.isArray(data?.users) ? data.users : [];

          const missingModeStats = [];
          for (const u of users) {
            const modeStats = u.statistics_rulesets?.[cleanMode];
            if (modeStats) {
              u.statistics = modeStats;
              results.push(u);
            } else if (cleanMode === 'osu' && u.statistics) {
              results.push(u);
            } else {
              missingModeStats.push(u.id);
            }
          }

          if (missingModeStats.length > 0) {
            const fallbackUsers = await Promise.all(
              missingModeStats.map(uid => this.getUser(uid, cleanMode).catch(() => null))
            );
            for (const fu of fallbackUsers) {
              if (fu) results.push(fu);
            }
          }
          continue;
        }
      } catch (_) {}

      // Fallback to individual lookups if bulk endpoint fails
      const fallbackBatch = await Promise.all(
        batch.map(uid => this.getUser(uid, cleanMode).catch(() => null))
      );
      for (const fu of fallbackBatch) {
        if (fu) results.push(fu);
      }
    }

    return results;
  }

  async enrichLeaderboardScores(scores = [], beatmap = null) {
    if (!Array.isArray(scores) || scores.length === 0) return scores;
    if (beatmap?.id) {
      await getBeatmapOsuContent(beatmap.id).catch(() => null);
    }

    await Promise.all(scores.map(async sc => {
      if (!sc) return;
      if (beatmap) {
        sc.beatmap = {
          ...beatmap,
          ...(sc.beatmap || {}),
          id: beatmap.id,
          max_combo: beatmap.max_combo || sc.beatmap?.max_combo,
          difficulty_rating: beatmap.difficulty_rating || sc.beatmap?.difficulty_rating,
          status: beatmap.status || sc.beatmap?.status
        };
        if (!sc.beatmapset && beatmap.beatmapset) {
          sc.beatmapset = beatmap.beatmapset;
        }
      }
      await this.enrichScoreWithBeatmapAndMods(sc);
    }));

    return scores;
  }

  async getScore(scoreId, mode = null) {
    const token = await this.getAccessToken();
    const modernHeaders = this.getDefaultHeaders(token);

    // Try modern score lookup:
    // If mode is specified, try /scores/{mode}/{scoreId} first, then /scores/{scoreId}
    // If mode not specified, try /scores/{scoreId} first, then iterate fallback modes
    const endpointsToTry = [];
    if (mode) {
      endpointsToTry.push(`https://osu.ppy.sh/api/v2/scores/${mode}/${scoreId}`);
      endpointsToTry.push(`https://osu.ppy.sh/api/v2/scores/${scoreId}`);
    } else {
      endpointsToTry.push(`https://osu.ppy.sh/api/v2/scores/${scoreId}`);
      for (const fallbackMode of ['osu', 'taiko', 'fruits', 'mania']) {
        endpointsToTry.push(`https://osu.ppy.sh/api/v2/scores/${fallbackMode}/${scoreId}`);
      }
    }

    for (const ep of endpointsToTry) {
      try {
        const response = await fetch(ep, { headers: modernHeaders });
        if (response.ok) {
          const data = await response.json();
          if (data && data.passed === false) {
            data.fail_rank = data.rank;
            data.rank = 'F';
          }
          return data;
        }
      } catch (_) {}
    }

    // Fallback without x-api-version header if modern lookup failed (legacy score fallback)
    const legacyHeaders = {
      'Authorization': `Bearer ${token}`,
      'Accept': 'application/json'
    };
    for (const ep of endpointsToTry) {
      try {
        const response = await fetch(ep, { headers: legacyHeaders });
        if (response.ok) {
          const data = await response.json();
          if (data && data.passed === false) {
            data.fail_rank = data.rank;
            data.rank = 'F';
          }
          return data;
        }
      } catch (_) {}
    }

    throw createApiError('api_err_score_not_found', { id: scoreId });
  }

  async enrichScoreWithBeatmapAndMods(score) {
    if (!score) return score;

    // 0. Normalize failed scores: in modern osu! API v2, failed plays can have rank: 'A'/'B' etc. while passed: false
    const isFailed = score.passed === false || String(score.rank || '').toUpperCase() === 'F';
    if (isFailed) {
      score.passed = false;
      if (score.rank && score.rank !== 'F') {
        score.fail_rank = score.rank;
      }
      score.rank = 'F';
    }

    // 1. Ensure full beatmap details exist (especially max_combo and base stats)
    // Hydrate from score.beatmap?.id OR score.beatmap_id (user-beatmap score endpoint may only return beatmap_id)
    const beatmapId = score.beatmap?.id || score.beatmap_id;
    if (beatmapId) {
      if (!score.beatmapset && score.beatmap?.beatmapset) {
        score.beatmapset = score.beatmap.beatmapset;
      }
      if (!score.beatmap || !score.beatmap.max_combo || !score.beatmap.difficulty_rating || score.beatmap.count_circles == null || !score.beatmapset) {
        try {
          const fullBm = await this.getBeatmap(beatmapId);
          const existingBm = score.beatmap || {};
          score.beatmap = {
            ...fullBm,
            ...existingBm,
            id: fullBm.id || existingBm.id || beatmapId,
            max_combo: fullBm.max_combo || existingBm.max_combo,
            difficulty_rating: fullBm.difficulty_rating || existingBm.difficulty_rating,
            count_circles: fullBm.count_circles ?? existingBm.count_circles,
            count_sliders: fullBm.count_sliders ?? existingBm.count_sliders,
            count_spinners: fullBm.count_spinners ?? existingBm.count_spinners
          };
          if (!score.beatmapset && fullBm.beatmapset) {
            score.beatmapset = fullBm.beatmapset;
          }
          if (!score.beatmap.beatmapset && fullBm.beatmapset) {
            score.beatmap.beatmapset = fullBm.beatmapset;
          }
        } catch (_) {
          if (!score.beatmap) {
            score.beatmap = { id: beatmapId };
          }
        }
      }
    }

    // Calculate fail progress percentage if score failed
    if (isFailed && score.beatmap) {
      const stats = score.statistics || {};
      const passedObjects = (stats.great ?? stats.count_300 ?? 0) +
                            (stats.ok ?? stats.count_100 ?? 0) +
                            (stats.meh ?? stats.count_50 ?? 0) +
                            (stats.miss ?? stats.count_miss ?? 0);
      const totalObjects = (score.beatmap.count_circles || 0) +
                           (score.beatmap.count_sliders || 0) +
                           (score.beatmap.count_spinners || 0);
      if (totalObjects > 0 && passedObjects > 0) {
        score.fail_percent = Math.min(100, Math.max(1, Math.round((passedObjects / totalObjects) * 100)));
      }
    }

    // 2. Fetch official modded attributes (star rating & max combo) if mods exist
    const mods = score.mods || [];
    const cleanMods = (mods || []).map(m => typeof m === 'string' ? m.toUpperCase() : (m.acronym || '').toUpperCase()).filter(Boolean);
    const hasCustomDifficultyMods = Array.isArray(mods) && mods.some(m => {
      if (typeof m === 'string') return m.toUpperCase() === 'DA';
      if (typeof m === 'object' && m !== null) {
        const acr = (m.acronym || '').toUpperCase();
        if (acr === 'DA') return true;
        if (m.settings?.speed_change != null) {
          const speed = Number(m.settings.speed_change);
          const defaultSpeed = (acr === 'DT' || acr === 'NC') ? 1.5 : ((acr === 'HT' || acr === 'DC') ? 0.75 : 1.0);
          if (!isNaN(speed) && Math.abs(speed - defaultSpeed) > 1e-6) return true;
        }
      }
      return false;
    });
    const mode = score.mode || score.beatmap?.mode || 'osu';
    if (score.beatmap?.id) {
      if (cleanMods.length > 0 && !hasCustomDifficultyMods) {
        try {
          const attrs = await this.getBeatmapAttributes(score.beatmap.id, cleanMods, mode);
          if (attrs) {
            if (attrs.star_rating) {
              score.beatmap.modded_difficulty_rating = attrs.star_rating;
            }
            if (!score.beatmap.max_combo && attrs.max_combo > 0) {
              score.beatmap.max_combo = attrs.max_combo;
            }
          }
        } catch (_) {}
      } else if (cleanMods.length === 0 && score.beatmap.difficulty_rating) {
        // Nomod: use official base difficulty rating directly
        score.beatmap.modded_difficulty_rating = score.beatmap.difficulty_rating;
      }
    }

    // 3. Calculate PP, If FC PP, and PP Breakdown locally
    const mapStatus = String(score.beatmap?.status || '').toLowerCase();
    const isRanked = mapStatus === 'ranked' || mapStatus === 'approved';

    if (score.beatmap?.id) {
      try {
        const ppResult = await calculateScorePp(score);
        if (ppResult) {
          // Mark as calculated so card generators don't re-run rosu-pp-js
          // (e.g. Full Combo scores legitimately keep if_fc_pp = null).
          score._ppCalculated = true;
          if (isFailed) {
            // Failed scores do not have valid play PP, If FC PP, or PP breakdown
            score.pp = null;
            score.fail_pp = ppResult.failPp;
            score.potential_pp = ppResult.potentialPp;
            score.if_fc_pp = null;
            score.pp_breakdown = null;
          } else {
            if (ppResult.pp != null && (!score.pp || !isRanked)) {
              score.pp = ppResult.pp;
            }
            score.is_unranked_pp = ppResult.isUnranked;
            if (ppResult.ifFcPp != null) {
              score.if_fc_pp = ppResult.ifFcPp;
            }
            if (ppResult.breakdown) {
              score.pp_breakdown = ppResult.breakdown;
            }
          }

          // Use computed full-map modded star rating for custom Lazer speed/DA mods,
          // or as fallback (including failed plays, since calculateScorePp computes fullStars).
          if (ppResult.stars && (hasCustomDifficultyMods || !score.beatmap.modded_difficulty_rating)) {
            score.beatmap.modded_difficulty_rating = ppResult.stars;
          }
        }
      } catch (err) {
        console.warn(`[osuApi] Tidak dapat mengkalkulasi PP:`, err.message);
      }
    }

    return score;
  }
}

module.exports = OsuApi;
