const test = require('node:test');
const assert = require('node:assert/strict');
const os = require('os');
const path = require('path');

// Isolate the users database so tests never touch data/users.json
process.env.OSU_USERS_DB_PATH = path.join(os.tmpdir(), `columbina_low_priority_${process.pid}.json`);

// ---- Offline stubs (must run before the card generators are required) ----
// Keep card rendering offline: every remote image load fails fast and falls back.
const canvasModule = require('@napi-rs/canvas');
canvasModule.loadImage = async () => { throw new Error('offline test'); };

// Count rosu-pp-js calculations by stubbing ppCalculator in the require cache.
const ppPath = require.resolve('./src/ppCalculator');
const realPp = require('./src/ppCalculator');
let ppCalls = 0;
require.cache[ppPath].exports = {
  ...realPp,
  calculateScorePp: async () => {
    ppCalls++;
    return { pp: 321, stars: 6.5, isUnranked: false, ifFcPp: null, breakdown: { aim: 1 }, failPp: null, potentialPp: null };
  },
  getBeatmapOsuContent: async () => null
};

const OsuApi = require('./src/osuApi');
const { generateMiniScoreCard } = require('./src/miniScoreCardGenerator');
const { generateScoreCard } = require('./src/scoreCardGenerator');
const {
  encodeBeatmapLbCustomId,
  decodeBeatmapLbCustomId,
  fetchBeatmapLeaderboardData
} = require('./src/leaderboardHelper');
const {
  createScoreButtons,
  createBeatmapButtons,
  normalizeLanguageInput,
  createLanguagePicker,
  parseLanguageButtonId
} = require('./src/components');
const { t } = require('./src/i18n');
const database = require('./src/database');

function makeFcScore() {
  return {
    id: 4242,
    rank: 'S',
    passed: true,
    pp: null,
    accuracy: 0.99,
    max_combo: 500,
    mods: [],
    mode: 'osu',
    statistics: { great: 400, ok: 2, meh: 0, miss: 0 },
    total_score: 900000,
    ended_at: new Date().toISOString(),
    beatmap: {
      id: 1001,
      beatmapset_id: 2002,
      version: 'Insane',
      status: 'loved',
      max_combo: 500,
      difficulty_rating: 5.5,
      count_circles: 300,
      count_sliders: 100,
      count_spinners: 2,
      bpm: 180,
      ar: 9, cs: 4, accuracy: 8, drain: 6, total_length: 120,
      mode: 'osu'
    },
    beatmapset: { id: 2002, title: 'Test Song', artist: 'Tester', creator: 'Mapper', covers: {} }
  };
}

const testUser = { id: 7, username: 'tester', avatar_url: 'offline://avatar' };

test('#15 enrichScoreWithBeatmapAndMods marks score as PP-calculated', async () => {
  const api = new OsuApi('id', 'secret');
  const score = makeFcScore();
  ppCalls = 0;
  await api.enrichScoreWithBeatmapAndMods(score);
  assert.equal(ppCalls, 1);
  assert.equal(score._ppCalculated, true);
  // Full Combo: if_fc_pp legitimately stays null
  assert.equal(score.if_fc_pp ?? null, null);
});

test('#15 FC score cards do not recalculate PP after enrichment', async () => {
  const api = new OsuApi('id', 'secret');

  const fullScore = makeFcScore();
  await api.enrichScoreWithBeatmapAndMods(fullScore);
  ppCalls = 0;
  const fullBuf = await generateScoreCard(fullScore, testUser, { lang: 'en' });
  assert.ok(Buffer.isBuffer(fullBuf));
  assert.equal(ppCalls, 0, 'full score card should reuse enriched PP');

  const miniScore = makeFcScore();
  await api.enrichScoreWithBeatmapAndMods(miniScore);
  ppCalls = 0;
  const miniBuf = await generateMiniScoreCard(miniScore, testUser, { lang: 'en' });
  assert.ok(Buffer.isBuffer(miniBuf));
  assert.equal(ppCalls, 0, 'mini score card should reuse enriched PP');

  // Un-enriched scores still get calculated once by the card itself
  const rawScore = makeFcScore();
  ppCalls = 0;
  await generateMiniScoreCard(rawScore, testUser, { lang: 'en' });
  assert.equal(ppCalls, 1);
  assert.equal(rawScore._ppCalculated, true);
});

test('#17 encodeBeatmapLbCustomId stays within Discord 100-char limit and round-trips', () => {
  const normal = encodeBeatmapLbCustomId('nx', {
    scope: 'global', beatmapId: 129891, page: 2, sort: 'pp', mods: ['HD', 'DT'], modsExact: true, fc: true, mode: 'osu'
  });
  assert.equal(normal, 'lb|nx|g|129891|2|pp|HDDT!|1|osu');
  const dec = decodeBeatmapLbCustomId(normal);
  assert.deepEqual(dec.mods, ['HD', 'DT']);
  assert.equal(dec.modsExact, true);
  assert.equal(dec.fc, true);

  const manyMods = ['HD', 'HR', 'DT', 'FL', 'NF', 'SO', 'EZ', 'HT', 'NC', 'PF', 'SD', 'TD', 'MR', 'DA', 'BL', 'AC', 'TC', 'WU', 'WD', 'DF', 'TP', 'CN', 'CL', 'RD', 'AL', 'SG', 'ST', 'MG', 'RP', 'AS', 'FR', 'BU', 'SY', 'DP', 'BM', 'NS', 'MU', 'AD', 'GR'];
  const long = encodeBeatmapLbCustomId('sw', {
    scope: 'server', beatmapId: 4999999, page: 12, sort: 'combo', mods: manyMods, modsExact: true, fc: false, mode: 'mania'
  });
  assert.ok(long.length <= 100, `custom_id length ${long.length} exceeds 100`);
  const decLong = decodeBeatmapLbCustomId(long);
  assert.ok(decLong, 'trimmed custom_id should still decode');
  assert.equal(decLong.beatmapId, 4999999);
  assert.equal(decLong.page, 12);
  assert.equal(decLong.mode, 'mania');
  assert.equal(decLong.modsExact, true, 'exact marker is preserved');
  assert.ok(long.split('|')[6].endsWith('!'));
});

test('#17 global caller PB is enriched before PP sorting', async () => {
  const callerOsuId = 555;
  const beatmap = { id: 1001, mode: 'osu', status: 'loved', max_combo: 500 };

  const pbLowScore = { id: 1, user_id: callerOsuId, pp: null, total_score: 900000, mods: [{ acronym: 'HD' }], max_combo: 500, statistics: { miss: 0 } };
  const pbHighPp = { id: 2, user_id: callerOsuId, pp: null, total_score: 800000, mods: [{ acronym: 'HD' }], max_combo: 500, statistics: { miss: 0 } };
  let enrichCalledWithPb = false;

  const fakeApi = {
    getBeatmap: async () => beatmap,
    getBeatmapScores: async () => [],
    getUserBeatmapScoresAll: async () => [pbLowScore, pbHighPp],
    getUser: async () => ({ id: callerOsuId, username: 'caller', country_code: 'ID' }),
    enrichLeaderboardScores: async (scores) => {
      for (const sc of scores) {
        if (sc === pbLowScore) { sc.pp = 100; enrichCalledWithPb = true; }
        if (sc === pbHighPp) { sc.pp = 250; enrichCalledWithPb = true; }
      }
      return scores;
    }
  };

  // Link a fake Discord user to the caller osu! id (temp database)
  const discordId = '100000000000000001';
  database.linkUser(discordId, callerOsuId, 'caller');
  try {
    const data = await fetchBeatmapLeaderboardData({
      osuApi: fakeApi,
      beatmapId: beatmap.id,
      preloadedBeatmap: beatmap,
      scope: 'global',
      callerDiscordId: discordId,
      opts: { mods: ['HD'], modsExact: false, fc: null, sort: 'pp', page: 1 }
    });
    assert.ok(enrichCalledWithPb);
    assert.ok(data.callerEntry);
    assert.equal(data.callerEntry.score.id, 2, 'highest-PP PB should be pinned after enrichment');
  } finally {
    database.unlinkUser(discordId);
    try { require('fs').unlinkSync(process.env.OSU_USERS_DB_PATH); } catch (_) {}
  }
});

test('#18 shared button helpers build expected link rows', () => {
  const score = makeFcScore();
  const scoreRow = createScoreButtons(score, null, 'en').toJSON();
  assert.equal(scoreRow.components.length, 3);
  assert.equal(scoreRow.components[0].label, t('en', 'btn_open_score'));
  assert.equal(scoreRow.components[2].url, 'https://beatconnect.io/b/2002');

  const noIdRow = createScoreButtons({ beatmap: score.beatmap }, null, 'id').toJSON();
  assert.equal(noIdRow.components.length, 2);
  assert.equal(noIdRow.components[0].label, t('id', 'btn_open_beatmap'));

  const bmRow = createBeatmapButtons(score.beatmap, null, 'en').toJSON();
  assert.equal(bmRow.components.length, 2);
  assert.equal(bmRow.components[0].label, t('en', 'btn_open_on_osu'));

  // All three modules now share the same helper
  const fs = require('fs');
  for (const f of ['src/index.js', 'src/prefixHandler.js', 'src/trackManager.js']) {
    const src = fs.readFileSync(f, 'utf8');
    assert.ok(!/function\s+(default)?[cC]reateScoreButtons\s*\(/.test(src), `${f} still defines createScoreButtons`);
    assert.ok(src.includes("require('./components')"), `${f} should import ./components`);
  }
});

test('#18 ;lang helpers: input normalization, owner-scoped picker, button parsing', () => {
  assert.equal(normalizeLanguageInput('en'), 'en');
  assert.equal(normalizeLanguageInput('English'), 'en');
  assert.equal(normalizeLanguageInput('ID'), 'id');
  assert.equal(normalizeLanguageInput('indonesia'), 'id');
  assert.equal(normalizeLanguageInput('fr'), null);
  assert.equal(normalizeLanguageInput(undefined), null);

  const slashPicker = createLanguagePicker('en');
  const slashIds = slashPicker.components[0].toJSON().components.map(c => c.custom_id);
  assert.deepEqual(slashIds, ['set_lang_en', 'set_lang_id']);

  const prefixPicker = createLanguagePicker('id', '123456789');
  const prefixIds = prefixPicker.components[0].toJSON().components.map(c => c.custom_id);
  assert.deepEqual(prefixIds, ['set_lang_en|123456789', 'set_lang_id|123456789']);
  assert.equal(prefixPicker.embeds[0].toJSON().title, t('id', 'lang_embed_title'));

  assert.deepEqual(parseLanguageButtonId('set_lang_en'), { lang: 'en', ownerId: null });
  assert.deepEqual(parseLanguageButtonId('set_lang_id|987'), { lang: 'id', ownerId: '987' });
  assert.equal(parseLanguageButtonId('set_lang_fr'), null);
  assert.equal(parseLanguageButtonId('lb|nx'), null);

  // New i18n key exists in both languages
  assert.notEqual(t('en', 'lang_prefix_usage'), 'lang_prefix_usage');
  assert.notEqual(t('id', 'lang_prefix_usage'), 'lang_prefix_usage');
});

test('#18 ;sc alias and ;lang command are wired in the prefix handler', () => {
  const src = require('fs').readFileSync('src/prefixHandler.js', 'utf8');
  assert.ok(src.includes("['s', 'sc', 'score', 'scorecard'].includes(cmd)"));
  assert.ok(src.includes("['lang', 'language'].includes(cmd)"));
});
