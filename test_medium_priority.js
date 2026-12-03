const test = require('node:test');
const assert = require('node:assert/strict');
const os = require('os');
const path = require('path');
const fs = require('fs');

const {
  parseMods,
  parseModFilterString,
  isFullCombo,
  runInBatches,
  extractBeatmapFromMessage
} = require('./src/utils');
const {
  parseRecentListArgs,
  normalizeRecentListOptions
} = require('./src/recentListFilter');
const {
  parseLeaderboardArgs
} = require('./src/leaderboardHelper');
const {
  parseMiniScoreArgs,
  parseVersusArgs
} = require('./src/prefixHandler');
const { TrackStore } = require('./src/trackStore');
const { TrackManager } = require('./src/trackManager');

test('1. parseMods & parseModFilterString handle DC/TP/CN, +NM, and exact ! across rl/lb', () => {
  assert.deepEqual(parseMods('HDDC'), ['HD', 'DC']);
  assert.deepEqual(parseMods('TPCN'), ['TP', 'CN']);

  assert.deepEqual(parseModFilterString('+NM'), { mods: ['NM'], modsExact: true });
  assert.deepEqual(parseModFilterString('NOMOD'), { mods: ['NM'], modsExact: true });
  assert.deepEqual(parseModFilterString('NONE'), { mods: ['NM'], modsExact: true });
  assert.deepEqual(parseModFilterString('HDHR!'), { mods: ['HD', 'HR'], modsExact: true });
  assert.deepEqual(parseModFilterString('+HDDT!'), { mods: ['HD', 'DT'], modsExact: true });
  assert.deepEqual(parseModFilterString('DC'), { mods: ['DC'], modsExact: false });
  assert.equal(parseModFilterString(''), null);

  // ;rl and /recentlist normalization
  const rlFromArgs = parseRecentListArgs(['mods=+NM']);
  assert.deepEqual(rlFromArgs.mods, ['NM']);
  assert.equal(rlFromArgs.modsExact, true);

  const rlNormNm = normalizeRecentListOptions({ mods: '+NM' });
  assert.deepEqual(rlNormNm.mods, ['NM']);
  assert.equal(rlNormNm.modsExact, true);

  const rlNormExact = normalizeRecentListOptions({ mods: 'HDHR!' });
  assert.deepEqual(rlNormExact.mods, ['HD', 'HR']);
  assert.equal(rlNormExact.modsExact, true);

  // ;lb and /leaderboard normalization
  const lbFromArgs = parseLeaderboardArgs(['mods=+NM'], 'global');
  assert.deepEqual(lbFromArgs.mods, ['NM']);
  assert.equal(lbFromArgs.modsExact, true);

  const lbDc = parseLeaderboardArgs(['mods=+DC!'], 'global');
  assert.deepEqual(lbDc.mods, ['DC']);
  assert.equal(lbDc.modsExact, true);
});

test('2. parseMiniScoreArgs enforces 1..100 rank, handles score URLs, and flags raw numeric IDs', () => {
  // Rank 0 rejected instead of falling through to recent play
  assert.equal(parseMiniScoreArgs(['0']).invalidRank, true);
  assert.equal(parseMiniScoreArgs(['mrekk', '0']).invalidRank, true);
  assert.equal(parseMiniScoreArgs(['0', 'mrekk']).invalidRank, true);

  // Valid ranks 1..100
  const rank1 = parseMiniScoreArgs(['1']);
  assert.equal(rank1.topIndex, 1);
  assert.equal(rank1.invalidRank, false);

  const rank100 = parseMiniScoreArgs(['mrekk', '100']);
  assert.equal(rank100.topIndex, 100);
  assert.equal(rank100.player, 'mrekk');

  // Score URL regardless of arg count
  const urlMulti = parseMiniScoreArgs(['extra', 'https://osu.ppy.sh/scores/7265198407']);
  assert.equal(urlMulti.scoreInput, 'https://osu.ppy.sh/scores/7265198407');
  assert.equal(urlMulti.isRawNumericScoreCandidate, false);

  // Raw numeric > 100000 flagged as fallback candidate
  const numericId = parseMiniScoreArgs(['7562902']);
  assert.equal(numericId.scoreInput, '7562902');
  assert.equal(numericId.isRawNumericScoreCandidate, true);
});

test('3. parseVersusArgs supports quoted usernames, explicit vs delimiter, and beatmap URLs', () => {
  const quoted = parseVersusArgs('"The Poon" mrekk');
  assert.equal(quoted.p1, 'The Poon');
  assert.equal(quoted.p2, 'mrekk');

  const bothQuoted = parseVersusArgs('"Player One" "Player Two" https://osu.ppy.sh/b/123456');
  assert.equal(bothQuoted.p1, 'Player One');
  assert.equal(bothQuoted.p2, 'Player Two');
  assert.deepEqual(bothQuoted.specifiedBeatmap, { type: 'beatmap', id: 123456 });

  const vsDelim = parseVersusArgs('The Poon vs WhiteCat');
  assert.equal(vsDelim.p1, 'The Poon');
  assert.equal(vsDelim.p2, 'WhiteCat');

  const single = parseVersusArgs('mrekk');
  assert.equal(single.p1, null);
  assert.equal(single.p2, 'mrekk');
});

test('4. TrackManager.handleStartButton blocks concurrent double-click per user', async () => {
  const tmpFile = path.join(os.tmpdir(), `track_race_${Date.now()}.json`);
  const store = new TrackStore(tmpFile);
  store.setHub('guild-1', { channelId: 'chan-1', messageId: 'msg-1', configuredBy: 'admin' });

  let releaseFirstFetch;
  const firstFetchBlocked = new Promise((resolve) => { releaseFirstFetch = resolve; });

  const mockClient = {
    channels: {
      fetch: async () => null
    }
  };
  const mockOsuApi = {
    getUser: async () => {
      await firstFetchBlocked;
      return { id: 1234, username: 'TestPlayer', avatar_url: 'https://a.ppy.sh/1234' };
    },
    getUserRecentScore: async () => []
  };
  const mockDb = {
    getUserLanguage: () => 'en',
    getLinkedUser: () => ({ osuId: 1234, osuUsername: 'TestPlayer' })
  };

  const manager = new TrackManager({
    client: mockClient,
    osuApi: mockOsuApi,
    store,
    db: mockDb
  });

  const replies1 = [];
  const replies2 = [];
  const makeInteraction = (replies) => ({
    user: { id: 'user-race-1' },
    guildId: 'guild-1',
    channelId: 'chan-1',
    guild: { id: 'guild-1' },
    channel: {
      threads: {
        create: async () => ({
          id: 'thread-1',
          archived: false,
          members: { add: async () => {} },
          send: async () => ({ id: 'status-1' })
        })
      }
    },
    deferReply: async () => {
      await firstFetchBlocked;
    },
    reply: async (payload) => { replies.push(payload); },
    editReply: async (payload) => { replies.push(payload); }
  });

  const p1 = manager.handleStartButton(makeInteraction(replies1), 'plays_5');
  // Second click fires immediately while first is still in flight
  const p2 = manager.handleStartButton(makeInteraction(replies2), 'plays_5');

  await p2;
  assert.equal(replies2.length, 1);
  assert.equal(replies2[0].ephemeral, true);
  assert.match(replies2[0].content, /already starting/i);

  // Release first request and verify lock is cleaned up
  releaseFirstFetch();
  await p1;
  assert.equal(manager.startingUsers.has('user-race-1'), false);

  try { fs.unlinkSync(tmpFile); } catch (_) {}
});

test('5. isFullCombo falls back to score.beatmap.max_combo when beatmap arg is omitted', () => {
  const score = {
    passed: true,
    rank: 'S',
    max_combo: 1234,
    statistics: { miss: 0 },
    beatmap: { max_combo: 1234 }
  };
  assert.equal(isFullCombo(score), true);

  const choke = {
    passed: true,
    rank: 'S',
    max_combo: 1200,
    statistics: { miss: 0 },
    beatmap: { max_combo: 1234 }
  };
  assert.equal(isFullCombo(choke), false);
});

test('6. runInBatches bounds concurrency and preserves output ordering', async () => {
  let active = 0;
  let maxActive = 0;
  const items = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
  const out = await runInBatches(items, 4, async (n) => {
    active++;
    if (active > maxActive) maxActive = active;
    await new Promise(r => setTimeout(r, (12 - n) * 2));
    active--;
    return n * 10;
  });

  assert.equal(maxActive <= 4, true, `Expected max concurrency <= 4, got ${maxActive}`);
  assert.deepEqual(out, items.map(n => n * 10));
});

test('7. extractBeatmapFromMessage caps recursive reply traversal at depth 3', async () => {
  const messages = new Map();
  let fetchCount = 0;
  const channel = {
    messages: {
      fetch: async (id) => {
        fetchCount++;
        return messages.get(id) || null;
      }
    }
  };

  // Chain: m0 -> m1 -> m2 -> m3 -> m4 (beatmap is at depth 4, beyond cap of 3)
  messages.set('m4', { id: 'm4', content: 'https://osu.ppy.sh/b/999999', channel });
  messages.set('m3', { id: 'm3', content: 'no link', reference: { messageId: 'm4' }, channel });
  messages.set('m2', { id: 'm2', content: 'no link', reference: { messageId: 'm3' }, channel });
  messages.set('m1', { id: 'm1', content: 'no link', reference: { messageId: 'm2' }, channel });
  const m0 = { id: 'm0', content: 'no link', reference: { messageId: 'm1' }, channel };

  const tooDeep = await extractBeatmapFromMessage(m0, null);
  assert.equal(tooDeep, null);
  assert.equal(fetchCount, 3);

  // Beatmap at depth 3 is still found
  fetchCount = 0;
  messages.set('m3', { id: 'm3', content: 'https://osu.ppy.sh/b/888888', channel });
  const withinCap = await extractBeatmapFromMessage(m0, null);
  assert.equal(withinCap, 888888);
  assert.equal(fetchCount, 3);
});
