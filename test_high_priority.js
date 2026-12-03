const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const {
  parseBeatmapInput,
  extractAllOsuUrls,
  parseScoreInput,
  detectScoreClient,
  calculateStandardScore,
  extractBeatmapFromMessage
} = require('./src/utils');
const { calculateScorePp } = require('./src/ppCalculator');
const OsuApi = require('./src/osuApi');
const {
  normalizeRecentListOptions,
  fetchFilteredRecentScores
} = require('./src/recentListFilter');
const {
  setupBotPresence,
  DEFAULT_PRESENCE,
  UPDATE_PRESENCE,
  UPDATE_WINDOW_MS
} = require('./src/presenceManager');

// Helper: minimal valid osu!standard .osu file with 20 hit objects for deterministic rosu-pp-js tests
function makeSyntheticOsuContent() {
  const lines = [
    'osu file format v14',
    '',
    '[General]',
    'AudioFilename: audio.mp3',
    'Mode: 0',
    '',
    '[Metadata]',
    'Title:Synthetic Test Map',
    'Artist:UnitTest',
    'Creator:Tester',
    'Version:Insane',
    '',
    '[Difficulty]',
    'HPDrainRate:5',
    'CircleSize:4',
    'OverallDifficulty:8',
    'ApproachRate:9',
    'SliderMultiplier:1.4',
    'SliderTickRate:1',
    '',
    '[TimingPoints]',
    '0,300,4,1,0,100,1,0',
    '',
    '[HitObjects]'
  ];
  for (let i = 0; i < 20; i++) {
    const x = 64 + ((i * 97) % 384);
    const y = 64 + ((i * 73) % 256);
    const t = 1000 + i * 220;
    lines.push(`${x},${y},${t},1,0,0:0:0:0:`);
  }
  return lines.join('\n');
}

// ============================================================================
// BUG 1: Unlinked users with language preferences
// ============================================================================
test('Bug 1: getLinkedUser returns null for language-only and unlinked users', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'columbina-db-test-'));
  const tmpDbPath = path.join(tmpDir, 'users.json');
  const prevEnv = process.env.OSU_USERS_DB_PATH;
  const dbModulePath = require.resolve('./src/database');

  try {
    process.env.OSU_USERS_DB_PATH = tmpDbPath;
    delete require.cache[dbModulePath];
    const db = require('./src/database');

    // 1. User sets language without ever linking
    db.setUserLanguage('discord-lang-only', 'id');
    assert.equal(db.getUserLanguage('discord-lang-only'), 'id');
    assert.equal(db.getLinkedUser('discord-lang-only'), null);
    assert.equal(db.getAllLinkedUsers().length, 0);

    // 2. User links, sets language, then unlinks
    db.linkUser('discord-linked', 7562902, 'mrekk', 'guild-1');
    db.setUserLanguage('discord-linked', 'id');
    const linked = db.getLinkedUser('discord-linked');
    assert.ok(linked);
    assert.equal(linked.osuId, 7562902);
    assert.equal(linked.osuUsername, 'mrekk');
    assert.equal(db.getAllLinkedUsers().length, 1);

    const unlinkedOk = db.unlinkUser('discord-linked');
    assert.equal(unlinkedOk, true);
    assert.equal(db.getLinkedUser('discord-linked'), null, 'Unlinked user with preserved language must return null');
    assert.equal(db.getUserLanguage('discord-linked'), 'id', 'Language preference must be preserved after unlink');
    assert.equal(db.getAllLinkedUsers().length, 0);
  } finally {
    delete require.cache[dbModulePath];
    if (prevEnv === undefined) {
      delete process.env.OSU_USERS_DB_PATH;
    } else {
      process.env.OSU_USERS_DB_PATH = prevEnv;
    }
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('Bug 1b: prefix commands show not-linked prompt instead of querying undefined for language-only users', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'columbina-prefix-db-test-'));
  const tmpDbPath = path.join(tmpDir, 'users.json');
  const prevEnv = process.env.OSU_USERS_DB_PATH;
  const dbModulePath = require.resolve('./src/database');
  const prefixModulePath = require.resolve('./src/prefixHandler');

  try {
    process.env.OSU_USERS_DB_PATH = tmpDbPath;
    delete require.cache[dbModulePath];
    delete require.cache[prefixModulePath];
    const db = require('./src/database');
    const { handlePrefixCommand } = require('./src/prefixHandler');

    db.setUserLanguage('lang-only-user', 'id');

    let apiCalledWith = [];
    const mockOsuApi = {
      async getUser(q) {
        apiCalledWith.push(q);
        throw new Error(`Should not be called! Got: ${q}`);
      }
    };

    for (const cmd of [';r', ';rl', ';t', ';p', ';m', ';c', ';vs mrekk']) {
      const replies = [];
      const mockMessage = {
        content: cmd,
        author: { id: 'lang-only-user', bot: false },
        guildId: null,
        channel: { sendTyping: async () => {} },
        async reply(payload) {
          replies.push(payload);
          return payload;
        }
      };

      await handlePrefixCommand(mockMessage, mockOsuApi);
      assert.equal(apiCalledWith.length, 0, `${cmd} must not call osuApi.getUser for unlinked user`);
      assert.equal(replies.length, 1, `${cmd} must reply with not-linked prompt`);
      assert.match(replies[0].content, /\/link|;link|belum|taut/i, `${cmd} should show Indonesian not-linked prompt`);
    }
  } finally {
    delete require.cache[prefixModulePath];
    delete require.cache[dbModulePath];
    if (prevEnv === undefined) {
      delete process.env.OSU_USERS_DB_PATH;
    } else {
      process.env.OSU_USERS_DB_PATH = prevEnv;
    }
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

// ============================================================================
// BUG 2: Strict beatmap URL parsing
// ============================================================================
test('Bug 2: parseBeatmapInput accepts genuine osu.ppy.sh URLs & raw IDs and rejects non-beatmap URLs', () => {
  // Valid beatmap / beatmapset URLs
  assert.deepEqual(parseBeatmapInput('https://osu.ppy.sh/beatmapsets/39804#osu/129891'), { type: 'beatmap', id: 129891 });
  assert.deepEqual(parseBeatmapInput('https://osu.ppy.sh/beatmapsets/39804#taiko/129891'), { type: 'beatmap', id: 129891 });
  assert.deepEqual(parseBeatmapInput('https://osu.ppy.sh/beatmapsets/39804#129891'), { type: 'beatmap', id: 129891 });
  assert.deepEqual(parseBeatmapInput('https://osu.ppy.sh/beatmapsets/39804/129891'), { type: 'beatmap', id: 129891 });
  assert.deepEqual(parseBeatmapInput('https://osu.ppy.sh/b/129891'), { type: 'beatmap', id: 129891 });
  assert.deepEqual(parseBeatmapInput('https://osu.ppy.sh/b/129891?m=0'), { type: 'beatmap', id: 129891 });
  assert.deepEqual(parseBeatmapInput('https://osu.ppy.sh/beatmaps/129891'), { type: 'beatmap', id: 129891 });
  assert.deepEqual(parseBeatmapInput('https://old.osu.ppy.sh/b/129891'), { type: 'beatmap', id: 129891 });
  assert.deepEqual(parseBeatmapInput('<https://osu.ppy.sh/b/129891>'), { type: 'beatmap', id: 129891 });
  assert.deepEqual(parseBeatmapInput('https://osu.ppy.sh/beatmapsets/39804'), { type: 'beatmapset', id: 39804 });
  assert.deepEqual(parseBeatmapInput('https://osu.ppy.sh/s/39804'), { type: 'beatmapset', id: 39804 });
  assert.deepEqual(parseBeatmapInput('129891'), { type: 'beatmap', id: 129891 });

  // Non-beatmap URLs that MUST NOT match
  assert.equal(parseBeatmapInput('https://osu.ppy.sh/users/7562902'), null);
  assert.equal(parseBeatmapInput('https://osu.ppy.sh/users/7562902/osu'), null);
  assert.equal(parseBeatmapInput('https://osu.ppy.sh/scores/7265198407'), null);
  assert.equal(parseBeatmapInput('https://osu.ppy.sh/scores/osu/7265198407'), null);
  assert.equal(parseBeatmapInput('https://beatconnect.io/b/39804'), null);
  assert.equal(parseBeatmapInput('https://example.com/b/129891'), null);
  assert.equal(parseBeatmapInput('https://example.com/s/39804'), null);
  assert.equal(parseBeatmapInput('https://evil-osu.ppy.sh/b/129891'), null);

  // Markdown URL extraction does not capture trailing ')'
  assert.deepEqual(
    extractAllOsuUrls('Check [FREEDOM DiVE](https://osu.ppy.sh/b/129891) now!'),
    ['https://osu.ppy.sh/b/129891']
  );

  // Score input parsing rejects foreign domains
  assert.deepEqual(parseScoreInput('https://osu.ppy.sh/scores/osu/7265198407'), { id: 7265198407, mode: 'osu' });
  assert.equal(parseScoreInput('https://example.com/scores/7265198407'), null);
});

test('Bug 2b: extractBeatmapFromMessage handles profile, score, Beatconnect, and Bathbot embed messages cleanly', async () => {
  // 1. Profile card message with Open Profile button -> must return null
  const profileMsg = {
    components: [{ components: [{ url: 'https://osu.ppy.sh/users/7562902' }] }]
  };
  let resolveCalls = 0;
  const mockApi = {
    async resolveBeatmap(parsed) {
      resolveCalls++;
      if (parsed.type === 'beatmapset' && parsed.id === 39804) {
        return { id: 129891 };
      }
      return null;
    },
    async getScore() {
      throw new Error('Should not call getScore when direct beatmap button exists');
    }
  };
  assert.equal(await extractBeatmapFromMessage(profileMsg, mockApi), null);
  assert.equal(resolveCalls, 0);

  // 2. Columbina score card message: [Open Score, Open Beatmap, Download (beatconnect)] -> direct beatmap ID without API calls
  const scoreCardMsg = {
    components: [{
      components: [
        { url: 'https://osu.ppy.sh/scores/7265198407' },
        { url: 'https://osu.ppy.sh/beatmapsets/39804#osu/129891' },
        { url: 'https://beatconnect.io/b/39804' }
      ]
    }]
  };
  assert.equal(await extractBeatmapFromMessage(scoreCardMsg, mockApi), 129891);
  assert.equal(resolveCalls, 0);

  // 3. Message with ONLY Beatconnect download button -> resolves setId as beatmapset (not beatmap!)
  const beatconnectOnlyMsg = {
    components: [{ components: [{ url: 'https://beatconnect.io/b/39804' }] }]
  };
  assert.equal(await extractBeatmapFromMessage(beatconnectOnlyMsg, mockApi), 129891);
  assert.equal(resolveCalls, 1);

  // 4. Bathbot-style embed with author.url pointing to user profile and beatmap link in markdown description
  const bathbotEmbedMsg = {
    embeds: [{
      author: { url: 'https://osu.ppy.sh/users/7562902' },
      description: '[FREEDOM DiVE](https://osu.ppy.sh/b/129891) +HDHR'
    }]
  };
  assert.equal(await extractBeatmapFromMessage(bathbotEmbedMsg, mockApi), 129891);

  // 5. Message with Beatconnect BEFORE Score button -> must prefer exact score difficulty over Beatconnect set fallback
  let scoreLookupArgs = null;
  const scorePriorityApi = {
    async resolveBeatmap() {
      throw new Error('Should not fall back to Beatconnect beatmapset when a direct score button exists');
    },
    async getScore(id, mode) {
      scoreLookupArgs = { id, mode };
      return { id, beatmap_id: 777777 }; // no nested beatmap object, only beatmap_id
    }
  };
  const bcBeforeScoreMsg = {
    components: [{
      components: [
        { url: 'https://beatconnect.io/b/39804' },
        { url: 'https://osu.ppy.sh/scores/taiko/987654321' }
      ]
    }]
  };
  assert.equal(await extractBeatmapFromMessage(bcBeforeScoreMsg, scorePriorityApi), 777777);
  assert.deepEqual(scoreLookupArgs, { id: 987654321, mode: 'taiko' });

  // 6. Message content with old.osu.ppy.sh score URL + mode
  scoreLookupArgs = null;
  const oldScoreContentMsg = {
    content: 'Check this play: https://old.osu.ppy.sh/scores/fruits/11223344'
  };
  assert.equal(await extractBeatmapFromMessage(oldScoreContentMsg, scorePriorityApi), 777777);
  assert.deepEqual(scoreLookupArgs, { id: 11223344, mode: 'fruits' });
});

// ============================================================================
// BUG 3: Accurate Stable vs. Lazer client detection
// ============================================================================
test('Bug 3: detectScoreClient classifies osu!stable scores with Bancho CL mod as stable', () => {
  // Stable score from Bancho x-api-version: 20240101 (attaches CL without build_id)
  const stableScoreObjMods = {
    id: 4567890123,
    legacy_score_id: 4567890123,
    build_id: null,
    mods: [{ acronym: 'CL' }, { acronym: 'HD' }, { acronym: 'DT' }],
    statistics: { great: 400, ok: 10, meh: 0, miss: 0 },
    score: 850000
  };
  assert.equal(detectScoreClient(stableScoreObjMods), 'stable');
  assert.equal(calculateStandardScore(stableScoreObjMods), 850000);

  // Stable score with CL as string or empty settings object
  const stableScoreStrMods = {
    id: 4567890124,
    legacy_score_id: 4567890124,
    build_id: null,
    mods: ['CL', 'HR'],
    statistics: { great: 200, ok: 5, meh: 0, miss: 0 }
  };
  assert.equal(detectScoreClient(stableScoreStrMods), 'stable');

  const stableScoreEmptySettings = {
    id: 4567890125,
    legacy_score_id: 4567890125,
    build_id: null,
    mods: [{ acronym: 'CL', settings: {} }]
  };
  assert.equal(detectScoreClient(stableScoreEmptySettings), 'stable');

  // Real Bancho x-api-version: 20240101 stable score with legacy_combo_increase in statistics
  const stableScoreLegacyComboIncrease = {
    id: 4567890126,
    legacy_score_id: 4567890126,
    build_id: null,
    mods: [{ acronym: 'CL' }, { acronym: 'HD' }],
    statistics: { great: 500, ok: 10, meh: 0, miss: 0, legacy_combo_increase: 4 }
  };
  assert.equal(detectScoreClient(stableScoreLegacyComboIncrease), 'stable');

  // Genuine osu!lazer score with CL mod has build_id > 0 (and/or legacy_score_id === null)
  const lazerScoreWithCl = {
    id: 7265198407,
    legacy_score_id: null,
    build_id: 7500,
    mods: [{ acronym: 'CL' }, { acronym: 'HD' }]
  };
  assert.equal(detectScoreClient(lazerScoreWithCl), 'lazer');

  // Genuine osu!lazer score with custom speed_change
  const lazerCustomSpeed = {
    id: 7265198408,
    build_id: null,
    mods: [{ acronym: 'DT', settings: { speed_change: 1.25 } }]
  };
  assert.equal(detectScoreClient(lazerCustomSpeed), 'lazer');

  // Genuine osu!lazer score with DA
  const lazerDa = {
    id: 7265198409,
    build_id: null,
    mods: [{ acronym: 'DA', settings: { circle_size: 6 } }]
  };
  assert.equal(detectScoreClient(lazerDa), 'lazer');
});

// ============================================================================
// BUG 4 & BUG 5: Beatmap/PP hydration + Accurate modded/custom SR & failed plays
// ============================================================================
test('Bug 4 & Bug 5: enrichScoreWithBeatmapAndMods hydrates from beatmap_id, preserves custom clock-rate/DA SR, and sets full-map SR on fails', async () => {
  const syntheticId = 999888777;
  const cacheDir = path.join(__dirname, 'data', 'beatmaps');
  const osuFilePath = path.join(cacheDir, `${syntheticId}.osu`);
  fs.mkdirSync(cacheDir, { recursive: true });
  fs.writeFileSync(osuFilePath, makeSyntheticOsuContent(), 'utf-8');

  try {
    const fakeBeatmap = {
      id: syntheticId,
      beatmapset_id: 111222,
      mode: 'osu',
      status: 'ranked',
      version: 'Insane',
      difficulty_rating: 1.23, // intentionally distinct base SR to verify fullStars is never discarded
      max_combo: 20,
      count_circles: 20,
      count_sliders: 0,
      count_spinners: 0,
      cs: 4,
      ar: 9,
      accuracy: 8,
      drain: 5,
      bpm: 200,
      total_length: 10,
      hit_length: 10,
      beatmapset: {
        id: 111222,
        title: 'Synthetic Test Map',
        artist: 'UnitTest',
        creator: 'Tester',
        status: 'ranked'
      }
    };

    // --- Direct calculateScorePp() checks (Bug 5) ---
    const baseScore = {
      beatmap_id: syntheticId,
      beatmap: { ...fakeBeatmap },
      mode: 'osu',
      rank: 'S',
      passed: true,
      accuracy: 0.99,
      max_combo: 20,
      mods: [],
      statistics: { great: 19, ok: 1, meh: 0, miss: 0 }
    };
    const nomodRes = await calculateScorePp(baseScore);
    assert.ok(nomodRes && nomodRes.stars > 0);

    const dt15Score = {
      ...baseScore,
      mods: [{ acronym: 'DT' }]
    };
    const dt15Res = await calculateScorePp(dt15Score);
    assert.ok(dt15Res && dt15Res.stars > nomodRes.stars, `DT 1.5x stars (${dt15Res.stars}) must exceed nomod (${nomodRes.stars})`);
    assert.notEqual(dt15Res.stars, fakeBeatmap.difficulty_rating, 'fullStars must not be discarded in favor of base difficulty_rating');

    const dt125Score = {
      ...baseScore,
      build_id: 7500,
      mods: [{ acronym: 'DT', settings: { speed_change: 1.25 } }]
    };
    const dt125Res = await calculateScorePp(dt125Score);
    assert.ok(
      dt125Res && dt125Res.stars > nomodRes.stars && dt125Res.stars < dt15Res.stars,
      `DT 1.25x stars (${dt125Res.stars}) must be strictly between nomod (${nomodRes.stars}) and DT 1.5x (${dt15Res.stars})`
    );

    const daScore = {
      ...baseScore,
      build_id: 7500,
      mods: [{ acronym: 'DA', settings: { circle_size: 8, approach_rate: 10 } }]
    };
    const daRes = await calculateScorePp(daScore);
    assert.ok(daRes && daRes.stars > nomodRes.stars, `DA CS8 stars (${daRes.stars}) must exceed nomod CS4 (${nomodRes.stars})`);

    const failedDt15Score = {
      ...dt15Score,
      passed: false,
      rank: 'F',
      max_combo: 5,
      accuracy: 0.9,
      statistics: { great: 4, ok: 1, meh: 0, miss: 1 }
    };
    const failedDt15Res = await calculateScorePp(failedDt15Score);
    assert.ok(
      failedDt15Res && Math.abs(failedDt15Res.stars - dt15Res.stars) < 0.001,
      `Failed DT score must retain full-map DT stars (${failedDt15Res.stars} vs ${dt15Res.stars})`
    );

    // --- OsuApi.enrichScoreWithBeatmapAndMods() checks (Bug 4 & Bug 5) ---
    const api = new OsuApi('test', 'test');
    let getBeatmapCalls = 0;
    let getAttrsCalls = 0;
    api.getBeatmap = async (id) => {
      getBeatmapCalls++;
      assert.equal(id, syntheticId);
      return { ...fakeBeatmap, beatmapset: { ...fakeBeatmap.beatmapset } };
    };
    api.getBeatmapAttributes = async () => {
      getAttrsCalls++;
      return { star_rating: 9.99, max_combo: 20 }; // Bogus 1.5x Bancho SR to verify custom mods ignore it
    };

    // Bug 4: Score returned by getUserBeatmapScore has ONLY beatmap_id (no score.beatmap object)
    const compareScore = {
      id: 555001,
      beatmap_id: syntheticId,
      mode: 'osu',
      rank: 'A',
      passed: true,
      accuracy: 0.95,
      max_combo: 15,
      pp: null,
      mods: ['HD'],
      statistics: { great: 18, ok: 1, meh: 0, miss: 1 }
    };
    await api.enrichScoreWithBeatmapAndMods(compareScore);
    assert.equal(getBeatmapCalls, 1, 'Should hydrate full beatmap from score.beatmap_id');
    assert.equal(compareScore.beatmap.id, syntheticId);
    assert.equal(compareScore.beatmapset.title, 'Synthetic Test Map');
    assert.ok(compareScore.pp > 0, 'Should compute PP after hydrating beatmap');
    assert.ok(compareScore.if_fc_pp > compareScore.pp, 'Should compute If-FC PP for choke score');

    // Bug 5a: Lazer custom speed_change must NOT be overwritten by standard Bancho attributes (9.99)
    const prevAttrsCalls = getAttrsCalls;
    const customLazerScore = {
      id: 555002,
      beatmap_id: syntheticId,
      build_id: 7500,
      mode: 'osu',
      rank: 'S',
      passed: true,
      accuracy: 0.99,
      max_combo: 20,
      mods: [{ acronym: 'DT', settings: { speed_change: 1.25 } }],
      statistics: { great: 19, ok: 1, meh: 0, miss: 0 }
    };
    await api.enrichScoreWithBeatmapAndMods(customLazerScore);
    assert.equal(getAttrsCalls, prevAttrsCalls, 'Should skip standard Bancho /attributes for custom speed_change');
    assert.ok(
      Math.abs(customLazerScore.beatmap.modded_difficulty_rating - dt125Res.stars) < 0.001,
      `Expected custom DT 1.25x SR (${dt125Res.stars}), got ${customLazerScore.beatmap.modded_difficulty_rating}`
    );

    // Bug 5b: Failed modded play when Bancho attributes return null must still get full-map modded SR
    api.getBeatmapAttributes = async () => null;
    const failedScore = {
      id: 555003,
      beatmap_id: syntheticId,
      mode: 'osu',
      rank: 'F',
      passed: false,
      accuracy: 0.9,
      max_combo: 5,
      mods: ['DT'],
      statistics: { great: 4, ok: 1, meh: 0, miss: 1 }
    };
    await api.enrichScoreWithBeatmapAndMods(failedScore);
    assert.equal(failedScore.pp, null);
    assert.ok(failedScore.fail_pp > 0);
    assert.ok(
      Math.abs(failedScore.beatmap.modded_difficulty_rating - dt15Res.stars) < 0.001,
      `Failed DT play must get full-map DT SR (${dt15Res.stars}), got ${failedScore.beatmap.modded_difficulty_rating}`
    );
  } finally {
    try { fs.unlinkSync(osuFilePath); } catch (_) {}
  }
});

// ============================================================================
// BUG 4b: End-to-end ;c / ;compare attaches beatmap metadata before enrichment
// ============================================================================
test('Bug 4b: ;c command attaches beatmap metadata before calling enrichScoreWithBeatmapAndMods', async () => {
  const { handlePrefixCommand } = require('./src/prefixHandler');
  const fakeBm = {
    id: 129891,
    beatmapset_id: 39804,
    mode: 'osu',
    status: 'ranked',
    version: 'FOUR DIMENSIONS',
    difficulty_rating: 7.45,
    max_combo: 2385,
    cs: 4,
    ar: 9,
    accuracy: 8,
    drain: 6,
    bpm: 222.22,
    total_length: 269,
    hit_length: 260,
    beatmapset: {
      id: 39804,
      title: 'FREEDOM DiVE',
      artist: 'xi',
      creator: 'Nakagawa-Kanon',
      status: 'ranked',
      covers: null
    }
  };

  let beatmapAttachedBeforeEnrich = false;
  let beatmapsetAttachedBeforeEnrich = false;

  const mockOsuApi = {
    async resolveBeatmap(parsed) {
      assert.deepEqual(parsed, { type: 'beatmap', id: 129891 });
      return { ...fakeBm };
    },
    async getUser(query) {
      assert.equal(query, 'mrekk');
      return { id: 7562902, username: 'mrekk', avatar_url: null, country: { code: 'AU' }, statistics: { global_rank: 1, pp: 28000 } };
    },
    async getUserBeatmapScore(bmId, uid) {
      assert.equal(bmId, 129891);
      assert.equal(uid, 7562902);
      // Simulates Bancho user-beatmap score endpoint returning only beatmap_id without nested beatmap
      return {
        id: 7777777,
        beatmap_id: 129891,
        mode: 'osu',
        rank: 'S',
        passed: true,
        pp: 812.5,
        accuracy: 0.9912,
        max_combo: 2385,
        total_score: 992000,
        mods: ['HD'],
        statistics: { great: 1900, ok: 20, meh: 0, miss: 0 },
        ended_at: new Date().toISOString()
      };
    },
    async enrichScoreWithBeatmapAndMods(sc) {
      beatmapAttachedBeforeEnrich = Boolean(sc.beatmap && sc.beatmap.id === 129891 && sc.beatmap.version === 'FOUR DIMENSIONS');
      beatmapsetAttachedBeforeEnrich = Boolean(sc.beatmapset && sc.beatmapset.title === 'FREEDOM DiVE');
      return sc;
    }
  };

  const replies = [];
  const mockMessage = {
    id: 'msg-1',
    content: ';c mrekk https://osu.ppy.sh/b/129891',
    author: { id: 'caller-1', bot: false },
    guildId: null,
    channel: { sendTyping: async () => {} },
    async reply(payload) {
      replies.push(payload);
      return payload;
    }
  };

  await handlePrefixCommand(mockMessage, mockOsuApi);
  assert.equal(beatmapAttachedBeforeEnrich, true, ';c must attach score.beatmap before enrichment');
  assert.equal(beatmapsetAttachedBeforeEnrich, true, ';c must attach score.beatmapset before enrichment');
  assert.equal(replies.length, 1);
  assert.ok(replies[0].files && replies[0].files.length === 1, ';c should reply with a rendered score card');
  assert.equal(replies[0].files[0].attachment.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
});

// ============================================================================
// BUG 6: Sort before slice on ;rl / /recentlist
// ============================================================================
test('Bug 6: fetchFilteredRecentScores sorts full pool before slicing for acc, combo, score, and miss', async () => {
  // Build 20 scores: newest 15 (indices 0..14) have worse stats, oldest 5 (indices 15..19) have best stats
  const makePool = () => Array.from({ length: 20 }, (_, i) => {
    const isBest = i >= 15;
    return {
      id: 1000 + i,
      passed: true,
      rank: isBest ? 'S' : 'B',
      accuracy: isBest ? 0.99 + (i - 15) * 0.002 : 0.85 + i * 0.001,
      max_combo: isBest ? 800 + (i - 15) * 50 : 100 + i * 5,
      total_score: isBest ? 900000 + (i - 15) * 10000 : 100000 + i * 1000,
      statistics: { great: 300, ok: 5, meh: 0, miss: isBest ? (i - 15) : 10 + i },
      beatmap: { id: 2000 + i, status: 'ranked', difficulty_rating: 5.0 },
      beatmapset: { status: 'ranked' }
    };
  });

  for (const sortMode of ['acc', 'combo', 'score', 'miss']) {
    let enrichedCount = 0;
    const mockApi = {
      async getUserRecentScore(userId, limit) {
        assert.equal(limit, 100, `sort=${sortMode} must deep-fetch up to 100 scores`);
        return makePool();
      },
      async enrichScoreWithBeatmapAndMods(sc) {
        enrichedCount++;
        return sc;
      }
    };

    const opts = normalizeRecentListOptions({ count: 5, sort: sortMode });
    const res = await fetchFilteredRecentScores(mockApi, 7562902, opts);
    assert.equal(res.scores.length, 5);
    assert.equal(enrichedCount, 5, `sort=${sortMode} without post-filters should only enrich top 5 candidates`);

    // All 5 returned scores must come from the older best pool (id >= 1015)
    const ids = res.scores.map(s => s.id);
    assert.ok(
      ids.every(id => id >= 1015),
      `sort=${sortMode} must select from the full pool before slicing, got IDs: ${ids.join(', ')}`
    );
  }

  // Verify default sort='recent' still returns the 5 newest (1000..1004)
  const recentApi = {
    async getUserRecentScore(userId, limit) {
      assert.equal(limit, 5);
      return makePool().slice(0, limit);
    },
    async enrichScoreWithBeatmapAndMods(sc) { return sc; }
  };
  const recentRes = await fetchFilteredRecentScores(recentApi, 7562902, normalizeRecentListOptions({ count: 5 }));
  assert.deepEqual(recentRes.scores.map(s => s.id), [1000, 1001, 1002, 1003, 1004]);

  // Verify unnormalized opts ({ count: 5, sort: 'acc' } with undefined filter keys) does not over-enrich 35 scores
  let unnormEnriched = 0;
  const unnormApi = {
    async getUserRecentScore(userId, limit) {
      assert.equal(limit, 100);
      return makePool();
    },
    async enrichScoreWithBeatmapAndMods(sc) {
      unnormEnriched++;
      return sc;
    }
  };
  const unnormRes = await fetchFilteredRecentScores(unnormApi, 7562902, { count: 5, sort: 'acc' });
  assert.equal(unnormRes.scores.length, 5);
  assert.equal(unnormEnriched, 5, 'Unnormalized opts without post-filters must only enrich count (5) candidates');
});

// ============================================================================
// BUG 7: Prevent 7-day update presence from resetting after expiry
// ============================================================================
test('Bug 7: 7-day update presence stays reverted across restarts after expiry', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'columbina-presence-test-'));
  const stateFile = path.join(tmpDir, 'status_state.json');

  try {
    let fakeNow = Date.parse('2026-12-01T00:00:00.000Z');
    const presences = [];
    const scheduled = [];

    const mockClient = {
      user: {
        setPresence(p) {
          presences.push(p.activities[0].state);
        }
      }
    };

    const opts = {
      stateFile,
      now: () => fakeNow,
      setTimeoutFn: (fn, delay) => {
        scheduled.push({ fn, delay });
        return scheduled.length;
      }
    };

    // 1. First boot -> initializes 7-day window and sets UPDATE_PRESENCE
    setupBotPresence(mockClient, opts);
    assert.equal(presences.at(-1), UPDATE_PRESENCE);
    assert.equal(scheduled.length, 1);
    assert.equal(scheduled[0].delay, UPDATE_WINDOW_MS);

    // 2. Advance 7 days and fire revert timer -> switches to DEFAULT_PRESENCE and clears activeUntil to null
    fakeNow += UPDATE_WINDOW_MS + 1000;
    scheduled[0].fn();
    assert.equal(presences.at(-1), DEFAULT_PRESENCE);
    const savedAfterRevert = JSON.parse(fs.readFileSync(stateFile, 'utf-8'));
    assert.equal(savedAfterRevert.activeUntil, null);
    assert.equal(savedAfterRevert.reverted, true);

    // 3. Restart bot -> MUST stay on DEFAULT_PRESENCE and MUST NOT start a fresh 7-day window!
    setupBotPresence(mockClient, opts);
    assert.equal(presences.at(-1), DEFAULT_PRESENCE);
    assert.equal(scheduled.length, 1, 'Must not schedule a new revert timer after expiry');
    const savedAfterRestart = JSON.parse(fs.readFileSync(stateFile, 'utf-8'));
    assert.equal(savedAfterRestart.activeUntil, null);

    // 4. Restart when state file had an already-expired timestamp (bot was offline during expiry)
    fs.writeFileSync(stateFile, JSON.stringify({
      activeUntil: fakeNow - 60000,
      updateStatus: UPDATE_PRESENCE,
      defaultStatus: DEFAULT_PRESENCE
    }), 'utf-8');
    setupBotPresence(mockClient, opts);
    assert.equal(presences.at(-1), DEFAULT_PRESENCE);
    assert.equal(scheduled.length, 1);

    // 5. New release changes updatePresence string -> SHOULD start a fresh 7-day window
    const newUpdateText = '✨ v1.8.0 Updated: Brand New Feature!';
    setupBotPresence(mockClient, { ...opts, updatePresence: newUpdateText });
    assert.equal(presences.at(-1), newUpdateText);
    assert.equal(scheduled.length, 2);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
