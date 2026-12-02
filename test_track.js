const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { ChannelType, PermissionsBitField } = require('discord.js');

const { TrackStore, trimScoreForStorage } = require('./src/trackStore');
const {
  TrackManager,
  SESSION_PRESETS,
  TRACK_START_PREFIX,
  TRACK_CTRL_PREFIX,
  isTrackAdmin,
  canControlSession,
  buildHubPanelMessage,
  buildSessionStatusMessage
} = require('./src/trackManager');
const { generateSessionSummaryCard, formatSessionDuration } = require('./src/sessionSummaryCardGenerator');
const { translations, t } = require('./src/i18n');
const { BOT_VERSION } = require('./src/aboutEmbed');

function createTempStorePath(name = 'track_state.json') {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'columbina-track-test-'));
  return { dir, file: path.join(dir, name) };
}

function makePerms(flags = []) {
  return new PermissionsBitField(flags);
}

function makeMockScore(overrides = {}) {
  return {
    id: overrides.id ?? Math.floor(Math.random() * 1e9),
    rank: overrides.rank ?? 'S',
    passed: overrides.passed ?? true,
    pp: overrides.pp ?? 312.4,
    accuracy: overrides.accuracy ?? 0.9876,
    max_combo: overrides.max_combo ?? 540,
    total_score: overrides.total_score ?? 985000,
    mode: overrides.mode ?? 'osu',
    mods: overrides.mods ?? ['HD', 'DT'],
    statistics: overrides.statistics ?? { great: 400, ok: 12, meh: 1, miss: 0 },
    ended_at: overrides.ended_at ?? new Date().toISOString(),
    created_at: overrides.created_at ?? new Date().toISOString(),
    beatmap: {
      id: overrides.beatmapId ?? 129891,
      beatmapset_id: overrides.setId ?? 39804,
      version: overrides.version ?? 'FOUR DIMENSIONS',
      difficulty_rating: overrides.sr ?? 7.45,
      modded_difficulty_rating: overrides.moddedSr ?? 7.45,
      max_combo: overrides.mapMaxCombo ?? 540,
      status: overrides.status ?? 'ranked',
      mode: 'osu'
    },
    beatmapset: {
      id: overrides.setId ?? 39804,
      title: overrides.title ?? 'FREEDOM DiVE',
      artist: overrides.artist ?? 'xi',
      creator: 'Nakagawa-Kanon',
      status: overrides.status ?? 'ranked',
      covers: null
    }
  };
}

function createMockDiscordEnv() {
  const channels = new Map();
  let msgSeq = 1000;
  let threadSeq = 5000;

  function createMockThread({ id, name, parentId }) {
    const messages = new Map();
    const sent = [];
    const membersAdded = [];
    const actions = [];

    const thread = {
      id,
      name,
      parentId,
      type: ChannelType.PublicThread,
      archived: false,
      locked: false,
      sent,
      membersAdded,
      actions,
      members: {
        async add(userId) {
          membersAdded.push(userId);
        }
      },
      messages: {
        async fetch(msgId) {
          return messages.get(String(msgId)) || null;
        }
      },
      async send(payload) {
        const msgId = String(++msgSeq);
        const record = {
          id: msgId,
          payload,
          edits: [],
          async edit(newPayload) {
            this.payload = newPayload;
            this.edits.push(newPayload);
            return this;
          }
        };
        messages.set(msgId, record);
        sent.push(record);
        return record;
      },
      async setLocked(val, reason) {
        this.locked = val;
        actions.push({ op: 'setLocked', val, reason, wasArchived: this.archived });
        return this;
      },
      async setArchived(val, reason) {
        this.archived = val;
        actions.push({ op: 'setArchived', val, reason, wasLocked: this.locked });
        return this;
      }
    };
    channels.set(String(id), thread);
    return thread;
  }

  function createMockTextChannel(id, botPerms = [
    PermissionsBitField.Flags.ViewChannel,
    PermissionsBitField.Flags.SendMessages,
    PermissionsBitField.Flags.EmbedLinks,
    PermissionsBitField.Flags.AttachFiles,
    PermissionsBitField.Flags.CreatePublicThreads,
    PermissionsBitField.Flags.SendMessagesInThreads,
    PermissionsBitField.Flags.ManageThreads
  ]) {
    const messages = new Map();
    const createdThreads = [];

    const ch = {
      id: String(id),
      type: ChannelType.GuildText,
      createdThreads,
      messages: {
        async fetch(msgId) {
          return messages.get(String(msgId)) || null;
        }
      },
      permissionsFor() {
        return makePerms(botPerms);
      },
      async send(payload) {
        const msgId = String(++msgSeq);
        const record = {
          id: msgId,
          payload,
          edits: [],
          async edit(newPayload) {
            this.payload = newPayload;
            this.edits.push(newPayload);
            return this;
          }
        };
        messages.set(msgId, record);
        return record;
      },
      threads: {
        async create({ name }) {
          const tId = String(++threadSeq);
          const thread = createMockThread({ id: tId, name, parentId: String(id) });
          createdThreads.push(thread);
          return thread;
        }
      }
    };
    channels.set(String(id), ch);
    return ch;
  }

  const client = {
    user: { id: 'bot-1' },
    channels: {
      async fetch(id) {
        const ch = channels.get(String(id));
        if (!ch) {
          const err = new Error('Unknown Channel');
          err.code = 10003;
          throw err;
        }
        return ch;
      }
    }
  };

  return { client, channels, createMockTextChannel, createMockThread };
}

function createMockInteraction({
  guildId = 'guild-1',
  guildName = 'Test Server',
  channel = null,
  channelId = null,
  userId = 'user-1',
  memberPermissions = makePerms([]),
  subcommand = null,
  channelOption = null,
  customId = null
}) {
  const replies = [];
  const updates = [];
  let deferred = false;
  let replied = false;

  return {
    guildId,
    guild: guildId ? { id: guildId, name: guildName, members: { me: { id: 'bot-1' } } } : null,
    channel,
    channelId: channelId || channel?.id || 'ch-1',
    user: { id: userId },
    memberPermissions,
    customId,
    replies,
    updates,
    get deferred() { return deferred; },
    get replied() { return replied; },
    options: {
      getSubcommand() { return subcommand; },
      getChannel(name) { return name === 'channel' ? channelOption : null; }
    },
    async reply(payload) {
      replied = true;
      replies.push({ type: 'reply', payload });
      return payload;
    },
    async deferReply(opts) {
      deferred = true;
      replies.push({ type: 'deferReply', payload: opts });
    },
    async editReply(payload) {
      replied = true;
      replies.push({ type: 'editReply', payload });
      return payload;
    },
    async deferUpdate() {
      deferred = true;
      updates.push({ type: 'deferUpdate' });
    },
    async update(payload) {
      replied = true;
      updates.push({ type: 'update', payload });
      return payload;
    }
  };
}

test('1. i18n EN & ID key parity and v1.7.0 version sync', () => {
  assert.equal(BOT_VERSION, 'v1.7.0');
  const pkg = JSON.parse(fs.readFileSync(path.join(__dirname, 'package.json'), 'utf8'));
  assert.equal(pkg.version, '1.7.0');

  const enKeys = Object.keys(translations.en).sort();
  const idKeys = Object.keys(translations.id).sort();
  assert.deepEqual(enKeys, idKeys, 'EN and ID translation dictionaries must have identical keys');

  // Verify placeholder parity between EN and ID for every track_* key
  for (const key of enKeys.filter(k => k.startsWith('track_') || k.startsWith('cmd_track'))) {
    const enPlaceholders = [...translations.en[key].matchAll(/\{(\w+)\}/g)].map(m => m[1]).sort();
    const idPlaceholders = [...translations.id[key].matchAll(/\{(\w+)\}/g)].map(m => m[1]).sort();
    assert.deepEqual(enPlaceholders, idPlaceholders, `Placeholder mismatch for key "${key}"`);
  }
});

test('2. TrackStore atomic persistence across reloads', () => {
  const { dir, file } = createTempStorePath();
  try {
    const store1 = new TrackStore(file);
    store1.setHub('g1', { channelId: 'c1', messageId: 'm1', setupBy: 'admin1', lang: 'en' });
    store1.saveSession({
      id: 't1',
      threadId: 't1',
      guildId: 'g1',
      discordUserId: 'u1',
      osuId: 12345,
      osuUsername: 'TestPlayer',
      status: 'active',
      recordedScores: [trimScoreForStorage(makeMockScore({ id: 999 }))]
    });

    // Reload from disk into a fresh TrackStore instance
    const store2 = new TrackStore(file);
    const hub = store2.getHub('g1');
    assert.equal(hub.channelId, 'c1');
    assert.equal(hub.messageId, 'm1');
    const sess = store2.getActiveSessionByUser('u1');
    assert.equal(sess.threadId, 't1');
    assert.equal(sess.recordedScores.length, 1);
    assert.equal(sess.recordedScores[0].id, 999);

    store2.deleteSession('t1');
    assert.equal(store2.getActiveSessionByUser('u1'), null);
    store2.removeHub('g1');
    assert.equal(store2.getHub('g1'), null);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('3. Admin permissions & /track setup, status, remove flow', async () => {
  const { dir, file } = createTempStorePath();
  try {
    const env = createMockDiscordEnv();
    const hubCh = env.createMockTextChannel('hub-ch-1');
    const store = new TrackStore(file);
    const manager = new TrackManager({
      client: env.client,
      osuApi: {},
      store,
      db: { getUserLanguage: () => 'en', getLinkedUser: () => null }
    });

    // Non-admin rejected on setup
    const nonAdminSetup = createMockInteraction({
      channel: hubCh,
      subcommand: 'setup',
      memberPermissions: makePerms([PermissionsBitField.Flags.SendMessages])
    });
    await manager.handleTrackCommand(nonAdminSetup);
    assert.equal(nonAdminSetup.replies[0].payload.ephemeral, true);
    assert.match(nonAdminSetup.replies[0].payload.content, /Manage Channels/);

    // Missing ManageThreads returns ephemeral Permission Update Embed + Re-authorize link button
    const restrictedCh = env.createMockTextChannel('hub-ch-restricted', [
      PermissionsBitField.Flags.ViewChannel,
      PermissionsBitField.Flags.SendMessages,
      PermissionsBitField.Flags.EmbedLinks,
      PermissionsBitField.Flags.AttachFiles,
      PermissionsBitField.Flags.CreatePublicThreads,
      PermissionsBitField.Flags.SendMessagesInThreads
    ]);
    const missingPermSetup = createMockInteraction({
      channel: restrictedCh,
      subcommand: 'setup',
      memberPermissions: makePerms([PermissionsBitField.Flags.ManageChannels])
    });
    await manager.handleTrackCommand(missingPermSetup);
    assert.equal(missingPermSetup.replies[0].payload.ephemeral, true);
    assert.ok(missingPermSetup.replies[0].payload.embeds[0]);
    assert.match(missingPermSetup.replies[0].payload.embeds[0].data.title, /v1\.7\.0/);
    const reauthBtn = missingPermSetup.replies[0].payload.components[0].components[0];
    assert.match(reauthBtn.data.url, /permissions=326417894464/);
    assert.match(reauthBtn.data.url, /guild_id=guild-1/);

    // Admin with ManageChannels succeeds
    const adminSetup = createMockInteraction({
      channel: hubCh,
      subcommand: 'setup',
      memberPermissions: makePerms([PermissionsBitField.Flags.ManageChannels])
    });
    await manager.handleTrackCommand(adminSetup);
    const savedHub = store.getHub('guild-1');
    assert.ok(savedHub);
    assert.equal(savedHub.channelId, 'hub-ch-1');

    // Verify 4 preset buttons were posted
    const panelMsg = await hubCh.messages.fetch(savedHub.messageId);
    assert.equal(panelMsg.payload.components[0].components.length, 4);

    // Public /track status works for regular members
    const memberStatus = createMockInteraction({
      channel: hubCh,
      subcommand: 'status',
      memberPermissions: makePerms([])
    });
    await manager.handleTrackCommand(memberStatus);
    assert.equal(memberStatus.replies[0].type, 'reply');
    assert.ok(memberStatus.replies[0].payload.embeds[0]);

    // Non-admin rejected on remove
    const nonAdminRemove = createMockInteraction({
      channel: hubCh,
      subcommand: 'remove',
      memberPermissions: makePerms([])
    });
    await manager.handleTrackCommand(nonAdminRemove);
    assert.equal(nonAdminRemove.replies[0].payload.ephemeral, true);

    // Admin remove succeeds and disables panel buttons
    const adminRemove = createMockInteraction({
      channel: hubCh,
      subcommand: 'remove',
      memberPermissions: makePerms([PermissionsBitField.Flags.ManageGuild])
    });
    await manager.handleTrackCommand(adminRemove);
    assert.equal(store.getHub('guild-1'), null);
    assert.equal(panelMsg.edits.length, 1);
    assert.equal(panelMsg.payload.components[0].components[0].data.disabled, true);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('4. Self-serve thread creation, unlinked rejection, 1-session-per-user, controls auth, toggles & play-limit completion', async () => {
  const { dir, file } = createTempStorePath();
  try {
    let fakeNow = Date.parse('2026-12-02T10:00:00.000Z');
    const env = createMockDiscordEnv();
    const hubCh = env.createMockTextChannel('hub-ch-2');
    const store = new TrackStore(file);

    const linkedUsers = {
      'user-1': { discordId: 'user-1', osuId: 7562902, osuUsername: 'mrekk' }
    };
    const userLangs = { 'user-1': 'en' };

    let recentScoresFeed = [
      // Pre-session play (must NOT be backfilled!)
      makeMockScore({ id: 100, ended_at: '2026-12-02T09:59:00.000Z', title: 'Old Pre-Session Map' })
    ];

    const mockOsuApi = {
      async getUser(id) {
        return {
          id,
          username: 'mrekk',
          avatar_url: null,
          country: { code: 'AU' },
          statistics: { global_rank: 1, country_rank: 1, pp: 28000 }
        };
      },
      async getUserRecentScore() {
        return recentScoresFeed;
      },
      async enrichScoreWithBeatmapAndMods(sc) {
        return sc;
      }
    };

    const postedStyles = [];
    const mockCards = {
      async generateMiniScoreCard(score) {
        postedStyles.push({ style: 'mini', id: score.id });
        return Buffer.from('PNG_MINI');
      },
      async generateScoreCard(score) {
        postedStyles.push({ style: 'full', id: score.id });
        return Buffer.from('PNG_FULL');
      },
      async generateSessionSummaryCard(user, session, opts) {
        return generateSessionSummaryCard(user, session, opts);
      }
    };

    const manager = new TrackManager({
      client: env.client,
      osuApi: mockOsuApi,
      store,
      db: {
        getUserLanguage: (uid) => userLangs[uid] || 'en',
        getLinkedUser: (uid) => linkedUsers[uid] || null
      },
      cardGenerators: mockCards,
      now: () => fakeNow
    });

    // Setup hub
    store.setHub('guild-1', { channelId: 'hub-ch-2', messageId: 'panel-1', setupBy: 'admin' });

    // Unlinked user rejected ephemerally
    const unlinkedClick = createMockInteraction({
      channel: hubCh,
      userId: 'unlinked-user',
      customId: `${TRACK_START_PREFIX}plays_5`
    });
    await manager.handleButtonInteraction(unlinkedClick);
    assert.equal(unlinkedClick.replies[0].payload.ephemeral, true);
    assert.match(unlinkedClick.replies[0].payload.content, /\/link/);

    // Linked user starts 5 Plays session
    const startClick = createMockInteraction({
      channel: hubCh,
      userId: 'user-1',
      customId: `${TRACK_START_PREFIX}plays_5`
    });
    await manager.handleButtonInteraction(startClick);
    assert.equal(hubCh.createdThreads.length, 1);
    const thread = hubCh.createdThreads[0];
    assert.deepEqual(thread.membersAdded, ['user-1']);

    // Second click by same user rejected with active thread link
    const duplicateClick = createMockInteraction({
      channel: hubCh,
      userId: 'user-1',
      customId: `${TRACK_START_PREFIX}plays_10`
    });
    await manager.handleButtonInteraction(duplicateClick);
    assert.equal(duplicateClick.replies[0].payload.ephemeral, true);
    assert.match(duplicateClick.replies[0].payload.content, new RegExp(thread.id));

    // Random non-owner non-mod user cannot toggle controls
    const outsiderToggle = createMockInteraction({
      channel: thread,
      userId: 'random-user',
      memberPermissions: makePerms([]),
      customId: `${TRACK_CTRL_PREFIX}fails|${thread.id}`
    });
    await manager.handleButtonInteraction(outsiderToggle);
    assert.equal(outsiderToggle.replies[0].payload.ephemeral, true);
    assert.match(outsiderToggle.replies[0].payload.content, /owner|moderator/i);

    // Poll with only pre-session play & a failed play (includeFails is OFF by default)
    fakeNow += 15000;
    recentScoresFeed = [
      makeMockScore({ id: 101, passed: false, rank: 'F', ended_at: '2026-12-02T10:00:10.000Z', title: 'Failed Retry' }),
      makeMockScore({ id: 100, ended_at: '2026-12-02T09:59:00.000Z', title: 'Old Pre-Session Map' })
    ];
    await manager.pollSession(store.getSession(thread.id));
    assert.equal(store.getSession(thread.id).playsCount, 0, 'Pre-session and failed plays must not count when Include Fails is OFF');

    // Feed 2 passed plays out of order — should post chronologically oldest first in Mini style
    fakeNow += 30000;
    recentScoresFeed = [
      makeMockScore({ id: 202, ended_at: '2026-12-02T10:00:40.000Z', title: 'Second Play', pp: 420 }),
      makeMockScore({ id: 201, ended_at: '2026-12-02T10:00:25.000Z', title: 'First Play', pp: 310 }),
      makeMockScore({ id: 101, passed: false, rank: 'F', ended_at: '2026-12-02T10:00:10.000Z' })
    ];
    await manager.pollSession(store.getSession(thread.id));
    assert.equal(store.getSession(thread.id).playsCount, 2);
    assert.deepEqual(postedStyles, [
      { style: 'mini', id: 201 },
      { style: 'mini', id: 202 }
    ]);

    // Owner toggles Card Style to Full AND Include Fails to ON
    const toggleStyle = createMockInteraction({
      channel: thread,
      userId: 'user-1',
      customId: `${TRACK_CTRL_PREFIX}style|${thread.id}`
    });
    await manager.handleButtonInteraction(toggleStyle);
    assert.equal(store.getSession(thread.id).cardStyle, 'full');

    const toggleFails = createMockInteraction({
      channel: thread,
      userId: 'user-1',
      customId: `${TRACK_CTRL_PREFIX}fails|${thread.id}`
    });
    await manager.handleButtonInteraction(toggleFails);
    assert.equal(store.getSession(thread.id).includeFails, true);

    // Feed 4 more plays (including 1 fail) — should stop cleanly at 5 plays and NOT post 6th!
    fakeNow += 60000;
    recentScoresFeed = [
      makeMockScore({ id: 206, ended_at: '2026-12-02T10:01:40.000Z', title: 'Sixth Play (Overflow)' }),
      makeMockScore({ id: 205, ended_at: '2026-12-02T10:01:30.000Z', title: 'Fifth Play', pp: 510 }),
      makeMockScore({ id: 204, passed: false, rank: 'F', ended_at: '2026-12-02T10:01:20.000Z', title: 'Fourth Play Fail' }),
      makeMockScore({ id: 203, ended_at: '2026-12-02T10:01:10.000Z', title: 'Third Play', pp: 350 })
    ];
    await manager.pollSession(store.getSession(thread.id));

    // Session should now be completed, cleaned up from active store, locked BEFORE archived!
    assert.equal(store.getSession(thread.id), null);
    assert.equal(postedStyles.length, 5);
    assert.deepEqual(postedStyles.slice(2), [
      { style: 'full', id: 203 },
      { style: 'full', id: 204 },
      { style: 'full', id: 205 }
    ]);
    assert.equal(thread.locked, true);
    assert.equal(thread.archived, true);
    assert.equal(thread.actions[0].op, 'setLocked');
    assert.equal(thread.actions[0].wasArchived, false, 'Thread MUST be locked before archiving');
    assert.equal(thread.actions[1].op, 'setArchived');

    // Verify status message controls were disabled
    const statusMsg = thread.sent[0];
    assert.equal(statusMsg.payload.components[0].components.every(b => b.data.disabled === true), true);

    // Verify Summary Card PNG attachment was posted as the final message
    const finalMsg = thread.sent[thread.sent.length - 1];
    assert.ok(finalMsg.payload.files && finalMsg.payload.files.length === 1);
    const pngBuf = finalMsg.payload.files[0].attachment;
    assert.equal(pngBuf.subarray(0, 8).toString('hex'), '89504e470d0a1a0a', 'Summary card must be a valid PNG');
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('5. Timed session expiry, AFK 30-min timeout (0 plays notice), and manual stop idempotency', async () => {
  const { dir, file } = createTempStorePath();
  try {
    let fakeNow = Date.parse('2026-12-02T12:00:00.000Z');
    const env = createMockDiscordEnv();
    const hubCh = env.createMockTextChannel('hub-ch-3');
    const store = new TrackStore(file);

    const manager = new TrackManager({
      client: env.client,
      osuApi: {
        async getUser(id) { return { id, username: 'WhiteCat', statistics: { pp: 22000 } }; },
        async getUserRecentScore() { return []; }
      },
      store,
      db: {
        getUserLanguage: () => 'id',
        getLinkedUser: (uid) => ({ discordId: uid, osuId: 4504101, osuUsername: 'WhiteCat' })
      },
      now: () => fakeNow
    });

    store.setHub('guild-1', { channelId: 'hub-ch-3', messageId: 'p1', setupBy: 'admin' });

    // Start 10 Min timed session for user-A
    const startTime = createMockInteraction({
      channel: hubCh,
      userId: 'user-A',
      customId: `${TRACK_START_PREFIX}time_10`
    });
    await manager.handleButtonInteraction(startTime);
    const timeThread = hubCh.createdThreads[0];

    // Advance 10 minutes -> tick() should end timed session with 0-plays notice embed
    fakeNow += 10 * 60 * 1000 + 1000;
    await manager.tick();
    assert.equal(store.getSession(timeThread.id), null);
    assert.equal(timeThread.locked, true);
    assert.equal(timeThread.archived, true);
    const lastTimeMsg = timeThread.sent[timeThread.sent.length - 1];
    assert.ok(lastTimeMsg.payload.embeds && lastTimeMsg.payload.embeds.length === 1);
    assert.match(lastTimeMsg.payload.embeds[0].data.title, /Belum Ada Permainan/);

    // Start 5 Plays session for user-B -> advance 30m AFK -> tick() should auto-stop
    const startPlays = createMockInteraction({
      channel: hubCh,
      userId: 'user-B',
      customId: `${TRACK_START_PREFIX}plays_5`
    });
    await manager.handleButtonInteraction(startPlays);
    const afkThread = hubCh.createdThreads[1];

    fakeNow += 30 * 60 * 1000 + 1000;
    await manager.tick();
    assert.equal(store.getSession(afkThread.id), null);
    assert.equal(afkThread.locked, true);
    assert.equal(afkThread.archived, true);

    // Start session for user-C -> moderator clicks Stop twice -> must be idempotent
    const startMod = createMockInteraction({
      channel: hubCh,
      userId: 'user-C',
      customId: `${TRACK_START_PREFIX}time_30`
    });
    await manager.handleButtonInteraction(startMod);
    const modThread = hubCh.createdThreads[2];

    const modStop1 = createMockInteraction({
      channel: modThread,
      userId: 'mod-user',
      memberPermissions: makePerms([PermissionsBitField.Flags.ManageThreads]),
      customId: `${TRACK_CTRL_PREFIX}stop|${modThread.id}`
    });
    const modStop2 = createMockInteraction({
      channel: modThread,
      userId: 'mod-user',
      memberPermissions: makePerms([PermissionsBitField.Flags.ManageThreads]),
      customId: `${TRACK_CTRL_PREFIX}stop|${modThread.id}`
    });
    await Promise.all([
      manager.handleButtonInteraction(modStop1),
      manager.handleButtonInteraction(modStop2)
    ]);
    assert.equal(store.getSession(modThread.id), null);
    // Only 1 welcome/status msg + 1 zero-plays summary msg = 2 messages total
    assert.equal(modThread.sent.length, 2);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('6. SessionSummaryCardGenerator renders valid PNGs for EN, ID, and >15 plays overflow', async () => {
  const user = {
    id: 7562902,
    username: 'mrekk',
    country: { code: 'AU' },
    statistics: { global_rank: 1, country_rank: 1, pp: 28450 }
  };

  const scores18 = Array.from({ length: 18 }, (_, i) => makeMockScore({
    id: 1000 + i,
    rank: i === 2 ? 'F' : (i % 2 === 0 ? 'S' : 'A'),
    passed: i !== 2,
    pp: i === 2 ? null : 300 + (i * 15),
    accuracy: 0.96 + (i * 0.002),
    title: `Test Beatmap #${i + 1}`,
    version: 'Extra'
  }));

  const session = {
    osuId: 7562902,
    osuUsername: 'mrekk',
    presetKey: 'time_30',
    startedAt: Date.now() - 18 * 60 * 1000,
    endedAt: Date.now(),
    endReason: 'time_limit',
    recordedScores: scores18
  };

  const bufEn = await generateSessionSummaryCard(user, session, { lang: 'en' });
  const bufId = await generateSessionSummaryCard(user, session, { lang: 'id' });

  assert.equal(bufEn.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
  assert.equal(bufId.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
  assert.ok(bufEn.length > 10000);
  assert.ok(bufId.length > 10000);
  assert.equal(formatSessionDuration(3661000), '1h 1m 1s');
});

test('7. Edge cases: guild concurrency cap, restart recovery, 429 backoff, and thread deletion cleanup', async () => {
  const { dir, file } = createTempStorePath();
  try {
    let fakeNow = Date.parse('2026-12-02T14:00:00.000Z');
    const env = createMockDiscordEnv();
    const hubCh = env.createMockTextChannel('hub-ch-4');
    const store = new TrackStore(file);

    let simulate429 = false;
    let pollCalls = 0;
    const manager = new TrackManager({
      client: env.client,
      osuApi: {
        async getUser(id) { return { id, username: `User${id}`, statistics: { pp: 5000 } }; },
        async getUserRecentScore() {
          pollCalls++;
          if (simulate429) {
            const err = new Error('Rate limited');
            err.i18nParams = { status: 429 };
            throw err;
          }
          return [];
        }
      },
      store,
      db: {
        getUserLanguage: () => 'en',
        getLinkedUser: (uid) => ({ discordId: uid, osuId: parseInt(uid.replace(/\D/g, ''), 10) || 1, osuUsername: `Player_${uid}` })
      },
      now: () => fakeNow,
      maxGuildSessions: 2
    });

    store.setHub('guild-1', { channelId: 'hub-ch-4', messageId: 'p4', setupBy: 'admin' });

    // Fill guild cap (2 concurrent sessions)
    await manager.handleButtonInteraction(createMockInteraction({ channel: hubCh, userId: 'u101', customId: `${TRACK_START_PREFIX}plays_5` }));
    await manager.handleButtonInteraction(createMockInteraction({ channel: hubCh, userId: 'u102', customId: `${TRACK_START_PREFIX}plays_5` }));
    assert.equal(store.getActiveSessionsByGuild('guild-1').length, 2);

    // 3rd user rejected by guild cap
    const cappedClick = createMockInteraction({ channel: hubCh, userId: 'u103', customId: `${TRACK_START_PREFIX}plays_5` });
    await manager.handleButtonInteraction(cappedClick);
    assert.equal(cappedClick.replies[0].payload.ephemeral, true);
    assert.match(cappedClick.replies[0].payload.content, /2/);

    // Manual thread deletion frees slot immediately
    const deletedThread = hubCh.createdThreads[0];
    manager.handleThreadDelete(deletedThread);
    assert.equal(store.getActiveSessionsByGuild('guild-1').length, 1);

    // 429 backoff prevents further polls during backoff window
    const remainingSession = store.getActiveSessionsByGuild('guild-1')[0];
    simulate429 = true;
    const callsBefore = pollCalls;
    await manager.pollSession(remainingSession);
    assert.equal(pollCalls, callsBefore + 1);
    assert.ok(manager.rateLimitBackoffUntil > fakeNow);

    // Tick during backoff should NOT poll
    fakeNow += 15000;
    await manager.tick();
    assert.equal(pollCalls, callsBefore + 1);

    // Restart recovery: persisted expired timed session ends immediately on new manager tick()
    const expiredThread = env.createMockThread({ id: '9999', name: 'Expired', parentId: 'hub-ch-4' });
    store.saveSession({
      id: '9999',
      threadId: '9999',
      guildId: 'guild-1',
      hubChannelId: 'hub-ch-4',
      discordUserId: 'u999',
      osuId: 999,
      osuUsername: 'RestoredUser',
      presetKey: 'time_10',
      type: 'time',
      startedAt: fakeNow - 20 * 60 * 1000,
      endsAt: fakeNow - 10 * 60 * 1000,
      lastActivityAt: fakeNow - 20 * 60 * 1000,
      seenScoreKeys: [],
      recordedScores: [],
      playsCount: 0,
      lang: 'en',
      status: 'active'
    });

    const restartedStore = new TrackStore(file);
    const restartedManager = new TrackManager({
      client: env.client,
      osuApi: { async getUserRecentScore() { return []; } },
      store: restartedStore,
      db: { getUserLanguage: () => 'en', getLinkedUser: () => null },
      now: () => fakeNow
    });
    await restartedManager.tick();
    assert.equal(restartedStore.getSession('9999'), null);
    assert.equal(expiredThread.locked, true);
    assert.equal(expiredThread.archived, true);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
