const {
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  UserSelectMenuBuilder,
  AttachmentBuilder,
  ChannelType,
  MessageType,
  ThreadAutoArchiveDuration,
  PermissionsBitField
} = require('discord.js');
const { TrackStore, trimScoreForStorage } = require('./trackStore');
const { generateMiniScoreCard } = require('./miniScoreCardGenerator');
const { generateScoreCard } = require('./scoreCardGenerator');
const { generateSessionSummaryCard } = require('./sessionSummaryCardGenerator');
const { BOT_VERSION, BOT_AVATAR_URL, getBrandAuthor, getAboutLinks } = require('./aboutEmbed');
const database = require('./database');
const { t, formatError } = require('./i18n');
const { getCanonicalBeatmapUrl, getCanonicalScoreUrl } = require('./utils');

const TRACK_START_PREFIX = 'track_start|';
const TRACK_CTRL_PREFIX = 'track_ctrl|';
const TRACK_CFG_PREFIX = 'track_cfg|';

const AFK_TIMEOUT_MS = 30 * 60 * 1000; // 30 minutes inactivity timeout for play-count sessions
const MAX_CONCURRENT_SESSIONS_PER_GUILD = 5;
const MAX_GLOBAL_SESSIONS = 25;
const BASE_POLL_INTERVAL_MS = 12000; // 12 seconds base poll cadence
const TICK_INTERVAL_MS = 2000; // 2 seconds scheduler tick for responsive timers
const MIN_STAGGER_MS = 1500; // minimum spacing between individual API polls
const RATE_LIMIT_BACKOFF_MS = 30000; // 30s backoff if osu! API returns HTTP 429

const SESSION_PRESETS = {
  plays_5: {
    key: 'plays_5',
    type: 'plays',
    targetPlays: 5,
    durationMs: null,
    emoji: '🎮',
    btnKey: 'track_btn_plays_5',
    labelKey: 'track_preset_plays_5',
    style: ButtonStyle.Primary
  },
  plays_10: {
    key: 'plays_10',
    type: 'plays',
    targetPlays: 10,
    durationMs: null,
    emoji: '🔥',
    btnKey: 'track_btn_plays_10',
    labelKey: 'track_preset_plays_10',
    style: ButtonStyle.Primary
  },
  time_10: {
    key: 'time_10',
    type: 'time',
    targetPlays: null,
    durationMs: 10 * 60 * 1000,
    emoji: '⏱️',
    btnKey: 'track_btn_time_10',
    labelKey: 'track_preset_time_10',
    style: ButtonStyle.Secondary
  },
  time_30: {
    key: 'time_30',
    type: 'time',
    targetPlays: null,
    durationMs: 30 * 60 * 1000,
    emoji: '🕒',
    btnKey: 'track_btn_time_30',
    labelKey: 'track_preset_time_30',
    style: ButtonStyle.Secondary
  }
};

const REQUIRED_HUB_PERMS = [
  { flag: PermissionsBitField.Flags.ViewChannel, name: 'View Channel' },
  { flag: PermissionsBitField.Flags.SendMessages, name: 'Send Messages' },
  { flag: PermissionsBitField.Flags.EmbedLinks, name: 'Embed Links' },
  { flag: PermissionsBitField.Flags.AttachFiles, name: 'Attach Files' },
  { flag: PermissionsBitField.Flags.CreatePublicThreads, name: 'Create Public Threads' },
  { flag: PermissionsBitField.Flags.CreatePrivateThreads, name: 'Create Private Threads' },
  { flag: PermissionsBitField.Flags.SendMessagesInThreads, name: 'Send Messages in Threads' },
  { flag: PermissionsBitField.Flags.ManageThreads, name: 'Manage Threads' }
];

function defaultCreateScoreButtons(score, originalInput = null, lang = 'en') {
  const row = new ActionRowBuilder();
  const beatmap = score.beatmap || {};
  const setId = beatmap.beatmapset_id || score.beatmapset?.id || beatmap.beatmapset?.id;
  const beatmapUrl = getCanonicalBeatmapUrl(beatmap);
  const scoreUrl = getCanonicalScoreUrl(score, originalInput);

  if (score && score.id) {
    row.addComponents(
      new ButtonBuilder()
        .setLabel(t(lang, 'btn_open_score'))
        .setStyle(ButtonStyle.Link)
        .setURL(scoreUrl)
        .setEmoji('1572543237615386655')
    );
  }

  row.addComponents(
    new ButtonBuilder()
      .setLabel(t(lang, 'btn_open_beatmap'))
      .setStyle(ButtonStyle.Link)
      .setURL(beatmapUrl)
      .setEmoji('1572543237615386655')
  );

  if (setId) {
    row.addComponents(
      new ButtonBuilder()
        .setLabel(t(lang, 'btn_download'))
        .setStyle(ButtonStyle.Link)
        .setURL(`https://beatconnect.io/b/${setId}`)
        .setEmoji('📥')
    );
  }

  return row;
}

function isTrackAdmin(memberPermissions) {
  if (!memberPermissions || typeof memberPermissions.has !== 'function') return false;
  return (
    memberPermissions.has(PermissionsBitField.Flags.ManageChannels) ||
    memberPermissions.has(PermissionsBitField.Flags.ManageGuild) ||
    memberPermissions.has(PermissionsBitField.Flags.Administrator)
  );
}

function canManageUserThread(userId, memberPermissions, ownerDiscordUserId) {
  if (!ownerDiscordUserId || !userId) return false;
  if (String(userId) === String(ownerDiscordUserId)) return true;
  if (!memberPermissions || typeof memberPermissions.has !== 'function') return false;
  return (
    memberPermissions.has(PermissionsBitField.Flags.ManageChannels) ||
    memberPermissions.has(PermissionsBitField.Flags.ManageGuild) ||
    memberPermissions.has(PermissionsBitField.Flags.ManageThreads) ||
    memberPermissions.has(PermissionsBitField.Flags.Administrator)
  );
}

function canControlSession(userId, memberPermissions, session) {
  if (!session || !userId) return false;
  return canManageUserThread(userId, memberPermissions, session.discordUserId);
}

function getScoreKey(score) {
  if (!score) return '';
  if (score.id != null) return `id:${score.id}`;
  const bmId = score.beatmap?.id || 0;
  const ts = score.ended_at || score.created_at || '';
  const total = score.total_score ?? score.score ?? 0;
  return `ts:${bmId}:${ts}:${total}`;
}

function getScoreTimestampMs(score) {
  if (!score) return NaN;
  const raw = score.ended_at || score.created_at;
  if (!raw) return NaN;
  return Date.parse(raw);
}

function getEndReasonText(reason, lang = 'en') {
  switch (reason) {
    case 'play_limit': return t(lang, 'track_reason_play_limit');
    case 'time_limit': return t(lang, 'track_reason_time_limit');
    case 'afk_timeout': return t(lang, 'track_reason_afk_timeout');
    case 'manual_stop': return t(lang, 'track_reason_manual_stop');
    case 'hub_removed': return t(lang, 'track_reason_hub_removed');
    default: return t(lang, 'track_reason_unknown');
  }
}

function buildHubPanelMessage(lang = 'en', disabled = false) {
  const embed = new EmbedBuilder()
    .setColor('#38bdf8')
    .setAuthor(getBrandAuthor(lang))
    .setTitle(t(lang, 'track_hub_title'))
    .setDescription(t(lang, 'track_hub_desc'))
    .addFields(
      {
        name: t(lang, 'track_hub_field_presets_title'),
        value: t(lang, 'track_hub_field_presets_desc'),
        inline: false
      },
      {
        name: t(lang, 'track_hub_field_rules_title'),
        value: t(lang, 'track_hub_field_rules_desc'),
        inline: false
      }
    )
    .setFooter({
      text: t(lang, 'track_hub_footer', { version: BOT_VERSION }),
      iconURL: BOT_AVATAR_URL
    });

  const row = new ActionRowBuilder().addComponents(
    ...Object.values(SESSION_PRESETS).map(preset =>
      new ButtonBuilder()
        .setCustomId(`${TRACK_START_PREFIX}${preset.key}`)
        .setLabel(t(lang, preset.btnKey))
        .setStyle(preset.style)
        .setEmoji(preset.emoji)
        .setDisabled(disabled)
    )
  );

  const settingsRow = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId(`${TRACK_CFG_PREFIX}open`)
      .setLabel(t(lang, 'track_btn_settings'))
      .setStyle(ButtonStyle.Secondary)
      .setEmoji('⚙️')
      .setDisabled(disabled)
  );

  return {
    embeds: [embed],
    components: [row, settingsRow]
  };
}

function buildSessionStatusMessage(session, options = {}) {
  const lang = session.lang === 'id' ? 'id' : 'en';
  const ended = Boolean(options.ended || session.status !== 'active');
  const preset = SESSION_PRESETS[session.presetKey] || SESSION_PRESETS.plays_5;
  const presetLabel = t(lang, preset.labelKey);

  let progressText;
  if (ended) {
    progressText = t(lang, 'track_session_progress_ended', {
      current: session.playsCount || 0,
      reason: getEndReasonText(session.endReason, lang)
    });
  } else if (session.type === 'plays') {
    progressText = t(lang, 'track_session_progress_plays', {
      current: session.playsCount || 0,
      target: session.targetPlays
    });
  } else {
    const endsSec = Math.floor((session.endsAt || Date.now()) / 1000);
    progressText = t(lang, 'track_session_progress_time', {
      current: session.playsCount || 0,
      endsRelative: `<t:${endsSec}:R>`
    });
  }

  const failsLabel = session.includeFails ? t(lang, 'track_val_on') : t(lang, 'track_val_off');
  const styleLabel = session.cardStyle === 'full' ? t(lang, 'track_style_full') : t(lang, 'track_style_mini');
  const visibilityLabel = session.visibility === 'private'
    ? `🔒 ${t(lang, 'track_visibility_private')}`
    : `🌐 ${t(lang, 'track_visibility_public')}`;

  const embed = new EmbedBuilder()
    .setColor(ended ? '#64748b' : '#38bdf8')
    .setAuthor(getBrandAuthor(lang))
    .setTitle(t(lang, 'track_session_title', { username: session.osuUsername }))
    .setDescription(ended ? t(lang, 'track_session_status_ended') : t(lang, 'track_session_status_active'))
    .addFields(
      {
        name: t(lang, 'track_session_field_player'),
        value: `[**${session.osuUsername}**](https://osu.ppy.sh/users/${session.osuId}) (<@${session.discordUserId}>)`,
        inline: true
      },
      {
        name: t(lang, 'track_session_field_preset'),
        value: `${preset.emoji} ${presetLabel}`,
        inline: true
      },
      {
        name: t(lang, 'track_session_field_progress'),
        value: progressText,
        inline: false
      },
      {
        name: t(lang, 'track_session_field_settings'),
        value: t(lang, 'track_session_settings_val', {
          fails: failsLabel,
          style: styleLabel,
          visibility: visibilityLabel
        }),
        inline: false
      }
    )
    .setFooter({
      text: ended ? t(lang, 'track_session_footer_ended') : t(lang, 'track_session_footer_active'),
      iconURL: BOT_AVATAR_URL
    });

  if (session.osuAvatarUrl) {
    embed.setThumbnail(session.osuAvatarUrl);
  }

  const row = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId(`${TRACK_CTRL_PREFIX}stop|${session.threadId}`)
      .setLabel(t(lang, 'track_btn_stop'))
      .setStyle(ButtonStyle.Danger)
      .setEmoji('⏹️')
      .setDisabled(ended),
    new ButtonBuilder()
      .setCustomId(`${TRACK_CTRL_PREFIX}fails|${session.threadId}`)
      .setLabel(t(lang, session.includeFails ? 'track_btn_fails_on' : 'track_btn_fails_off'))
      .setStyle(session.includeFails ? ButtonStyle.Primary : ButtonStyle.Secondary)
      .setEmoji('💀')
      .setDisabled(ended),
    new ButtonBuilder()
      .setCustomId(`${TRACK_CTRL_PREFIX}style|${session.threadId}`)
      .setLabel(t(lang, session.cardStyle === 'full' ? 'track_btn_style_full' : 'track_btn_style_mini'))
      .setStyle(session.cardStyle === 'full' ? ButtonStyle.Primary : ButtonStyle.Secondary)
      .setEmoji('🃏')
      .setDisabled(ended)
  );

  const threadRow = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId(`${TRACK_CTRL_PREFIX}settings|${session.threadId}`)
      .setLabel(t(lang, 'track_btn_settings'))
      .setStyle(ButtonStyle.Secondary)
      .setEmoji('⚙️')
      .setDisabled(ended),
    new ButtonBuilder()
      .setCustomId(`${TRACK_CTRL_PREFIX}delete|${session.threadId}`)
      .setLabel(t(lang, 'track_btn_delete_thread'))
      .setStyle(ButtonStyle.Danger)
      .setEmoji('🗑️')
      .setDisabled(ended)
  );

  return {
    embeds: [embed],
    components: [row, threadRow]
  };
}

function buildThreadSettingsMessage(userRecord, ownerId, lang = 'en', notice = null) {
  const visibility = userRecord?.visibility === 'private' ? 'private' : 'public';
  const isPrivate = visibility === 'private';
  const threadId = userRecord?.threadId || null;
  const invitedIds = Array.isArray(userRecord?.invitedUserIds) ? userRecord.invitedUserIds : [];

  const visibilityDisplay = isPrivate
    ? `🔒 **${t(lang, 'track_visibility_private')}**`
    : `🌐 **${t(lang, 'track_visibility_public')}**`;

  const threadDisplay = threadId
    ? `<#${threadId}>`
    : t(lang, 'track_settings_no_thread');

  const friendsDisplay = invitedIds.length > 0
    ? invitedIds.map(id => `<@${id}>`).join(', ').slice(0, 1024)
    : t(lang, 'track_settings_no_friends');

  const embed = new EmbedBuilder()
    .setColor(isPrivate ? '#8b5cf6' : '#38bdf8')
    .setAuthor(getBrandAuthor(lang))
    .setTitle(t(lang, 'track_settings_title'))
    .setDescription(t(lang, 'track_settings_desc'))
    .addFields(
      {
        name: t(lang, 'track_settings_field_thread'),
        value: threadDisplay,
        inline: true
      },
      {
        name: t(lang, 'track_settings_field_visibility'),
        value: visibilityDisplay,
        inline: true
      }
    )
    .setFooter({
      text: t(lang, 'track_settings_footer'),
      iconURL: BOT_AVATAR_URL
    });

  if (isPrivate) {
    embed.addFields({
      name: t(lang, 'track_settings_field_friends'),
      value: friendsDisplay,
      inline: false
    });
  }

  const targetVis = isPrivate ? 'public' : 'private';
  const btnRow = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId(`${TRACK_CFG_PREFIX}vis|${targetVis}|${ownerId}`)
      .setLabel(t(lang, isPrivate ? 'track_btn_set_public' : 'track_btn_set_private'))
      .setStyle(ButtonStyle.Primary)
      .setEmoji(isPrivate ? '🌐' : '🔒'),
    new ButtonBuilder()
      .setCustomId(`${TRACK_CFG_PREFIX}delete|${ownerId}`)
      .setLabel(t(lang, 'track_btn_delete_thread'))
      .setStyle(ButtonStyle.Danger)
      .setEmoji('🗑️')
      .setDisabled(!threadId)
  );

  const components = [btnRow];

  if (isPrivate) {
    const addSelect = new UserSelectMenuBuilder()
      .setCustomId(`${TRACK_CFG_PREFIX}add_friends|${ownerId}`)
      .setPlaceholder(t(lang, 'track_select_add_friends_placeholder'))
      .setMinValues(1)
      .setMaxValues(10);
    components.push(new ActionRowBuilder().addComponents(addSelect));

    if (invitedIds.length > 0) {
      const removeSelect = new UserSelectMenuBuilder()
        .setCustomId(`${TRACK_CFG_PREFIX}remove_friends|${ownerId}`)
        .setPlaceholder(t(lang, 'track_select_remove_friends_placeholder'))
        .setMinValues(1)
        .setMaxValues(Math.min(10, invitedIds.length));
      components.push(new ActionRowBuilder().addComponents(removeSelect));
    }
  }

  return {
    content: notice || '',
    embeds: [embed],
    components
  };
}

function buildDeleteConfirmMessage(threadId, ownerId, hasActiveSession, lang = 'en') {
  const activeWarn = hasActiveSession ? t(lang, 'track_delete_confirm_active_warn') : '';
  const embed = new EmbedBuilder()
    .setColor('#ef4444')
    .setAuthor(getBrandAuthor(lang))
    .setTitle(t(lang, 'track_delete_confirm_title'))
    .setDescription(t(lang, 'track_delete_confirm_desc', {
      thread: `<#${threadId}>`,
      activeWarn
    }));

  const row = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId(`${TRACK_CFG_PREFIX}delete_confirm|${ownerId}`)
      .setLabel(t(lang, 'track_btn_confirm_delete'))
      .setStyle(ButtonStyle.Danger)
      .setEmoji('🗑️'),
    new ButtonBuilder()
      .setCustomId(`${TRACK_CFG_PREFIX}delete_cancel|${ownerId}`)
      .setLabel(t(lang, 'track_btn_cancel'))
      .setStyle(ButtonStyle.Secondary)
  );

  return {
    content: '',
    embeds: [embed],
    components: [row]
  };
}

function buildVisibilityConfirmMessage(threadId, targetVisibility, ownerId, lang = 'en') {
  const visLabel = targetVisibility === 'private'
    ? t(lang, 'track_visibility_private')
    : t(lang, 'track_visibility_public');

  const embed = new EmbedBuilder()
    .setColor('#f59e0b')
    .setAuthor(getBrandAuthor(lang))
    .setTitle(t(lang, 'track_vis_switch_confirm_title'))
    .setDescription(t(lang, 'track_vis_switch_confirm_desc', {
      thread: `<#${threadId}>`,
      visibility: visLabel
    }));

  const row = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId(`${TRACK_CFG_PREFIX}vis_confirm|${targetVisibility}|${ownerId}`)
      .setLabel(t(lang, 'track_btn_confirm_switch'))
      .setStyle(ButtonStyle.Danger)
      .setEmoji(targetVisibility === 'private' ? '🔒' : '🌐'),
    new ButtonBuilder()
      .setCustomId(`${TRACK_CFG_PREFIX}vis_cancel|${ownerId}`)
      .setLabel(t(lang, 'track_btn_cancel'))
      .setStyle(ButtonStyle.Secondary)
  );

  return {
    content: '',
    embeds: [embed],
    components: [row]
  };
}

function buildZeroPlaysSummaryEmbed(session) {
  const lang = session.lang === 'id' ? 'id' : 'en';
  return new EmbedBuilder()
    .setColor('#64748b')
    .setAuthor(getBrandAuthor(lang))
    .setTitle(t(lang, 'track_summary_zero_title'))
    .setDescription(t(lang, 'track_summary_zero_desc', {
      username: session.osuUsername,
      reason: getEndReasonText(session.endReason, lang)
    }))
    .setFooter({
      text: `${BOT_VERSION} • ${t(lang, 'brand_author')}`,
      iconURL: BOT_AVATAR_URL
    });
}

function buildStatusOverviewEmbed(guild, hub, sessions, lang = 'en') {
  const embed = new EmbedBuilder()
    .setColor('#38bdf8')
    .setAuthor(getBrandAuthor(lang))
    .setTitle(t(lang, 'track_status_title'))
    .setFooter({
      text: `${BOT_VERSION} • ${guild?.name || t(lang, 'default_server_name')}`,
      iconURL: BOT_AVATAR_URL
    });

  if (!hub) {
    embed.setDescription(t(lang, 'track_status_no_hub'));
    return embed;
  }

  embed.addFields({
    name: t(lang, 'track_status_hub_field'),
    value: `<#${hub.channelId}>`,
    inline: false
  });

  if (!sessions || sessions.length === 0) {
    embed.addFields({
      name: t(lang, 'track_status_sessions_field', { count: 0, max: MAX_CONCURRENT_SESSIONS_PER_GUILD }),
      value: t(lang, 'track_status_no_sessions'),
      inline: false
    });
  } else {
    const lines = sessions.map(s => {
      const preset = SESSION_PRESETS[s.presetKey] || SESSION_PRESETS.plays_5;
      const presetName = t(lang, preset.labelKey);
      const progress = s.type === 'plays'
        ? `${s.playsCount || 0}/${s.targetPlays}`
        : `${s.playsCount || 0} plays • <t:${Math.floor((s.endsAt || Date.now()) / 1000)}:R>`;
      return t(lang, 'track_status_session_line', {
        thread: `<#${s.threadId}>`,
        username: s.osuUsername,
        preset: presetName,
        progress,
        userId: s.discordUserId
      });
    });

    embed.addFields({
      name: t(lang, 'track_status_sessions_field', {
        count: sessions.length,
        max: MAX_CONCURRENT_SESSIONS_PER_GUILD
      }),
      value: lines.join('\n').slice(0, 1024),
      inline: false
    });
  }

  return embed;
}

function getSessionDiscordUserId(session) {
  if (!session) return null;
  return session.discordUserId || session.ownerId || null;
}

function formatSessionMention(session) {
  const userId = getSessionDiscordUserId(session);
  if (userId) return `<@${userId}>`;
  return `**${session?.osuUsername || 'Player'}**`;
}

class TrackManager {
  constructor({
    client,
    osuApi,
    store = new TrackStore(),
    db = database,
    cardGenerators = null,
    createScoreButtons = defaultCreateScoreButtons,
    now = () => Date.now(),
    afkTimeoutMs = AFK_TIMEOUT_MS,
    maxGuildSessions = MAX_CONCURRENT_SESSIONS_PER_GUILD,
    maxGlobalSessions = MAX_GLOBAL_SESSIONS,
    basePollIntervalMs = BASE_POLL_INTERVAL_MS,
    tickIntervalMs = TICK_INTERVAL_MS
  }) {
    this.client = client;
    this.osuApi = osuApi;
    this.store = store;
    this.db = db;
    this.cardGenerators = cardGenerators || {
      generateMiniScoreCard,
      generateScoreCard,
      generateSessionSummaryCard
    };
    this.createScoreButtons = createScoreButtons;
    this.now = now;
    this.afkTimeoutMs = afkTimeoutMs;
    this.maxGuildSessions = maxGuildSessions;
    this.maxGlobalSessions = maxGlobalSessions;
    this.basePollIntervalMs = basePollIntervalMs;
    this.tickIntervalMs = tickIntervalMs;

    this.timer = null;
    this.isTicking = false;
    this.lastPollByThread = new Map();
    this.lastGlobalPollAt = 0;
    this.rateLimitBackoffUntil = 0;
    this.inFlightPolls = new Set();
    this.startingUsers = new Set();
    this.endingSessions = new Set();
    this.userProfileCache = new Map(); // osuId -> { user, fetchedAt }
  }

  start() {
    if (this.timer) return;
    // Run an immediate check on startup to recover persisted sessions / close expired ones
    this.tick().catch(err => {
      console.error('[TrackManager] Initial tick error:', err.message);
    });
    this.timer = setInterval(() => {
      this.tick().catch(err => {
        console.error('[TrackManager] Tick error:', err.message);
      });
    }, this.tickIntervalMs);
    if (typeof this.timer.unref === 'function') {
      this.timer.unref();
    }
  }

  stop() {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  // --- Slash Command Handlers ---

  async handleTrackCommand(interaction) {
    const lang = this.db.getUserLanguage(interaction.user.id);
    if (!interaction.guild) {
      return interaction.reply({
        content: t(lang, 'track_server_only'),
        ephemeral: true
      });
    }

    const sub = interaction.options.getSubcommand();
    if (sub === 'setup') return this.handleSetupCommand(interaction, lang);
    if (sub === 'remove') return this.handleRemoveCommand(interaction, lang);
    if (sub === 'status') return this.handleStatusCommand(interaction, lang);
  }

  async handleSetupCommand(interaction, lang) {
    if (!isTrackAdmin(interaction.memberPermissions)) {
      return interaction.reply({
        content: t(lang, 'track_admin_only'),
        ephemeral: true
      });
    }

    const targetChannel = interaction.options.getChannel('channel') || interaction.channel;
    if (!targetChannel || targetChannel.type !== ChannelType.GuildText) {
      return interaction.reply({
        content: t(lang, 'track_invalid_channel'),
        ephemeral: true
      });
    }

    // Check bot permissions in target channel
    const botMember = interaction.guild.members?.me || (this.client?.user ? await interaction.guild.members.fetch(this.client.user.id).catch(() => null) : null);
    if (botMember && typeof targetChannel.permissionsFor === 'function') {
      const perms = targetChannel.permissionsFor(botMember);
      const missing = REQUIRED_HUB_PERMS.filter(p => !perms || !perms.has(p.flag)).map(p => p.name);
      if (missing.length > 0) {
        const { inviteUrl } = getAboutLinks(this.client?.user?.id, interaction.guildId);
        const permEmbed = new EmbedBuilder()
          .setColor('#f59e0b')
          .setAuthor(getBrandAuthor(lang))
          .setTitle(t(lang, 'track_missing_perms_title', { version: BOT_VERSION }))
          .setDescription(
            t(lang, 'track_missing_perms_desc', {
              version: BOT_VERSION,
              channel: `<#${targetChannel.id}>`
            })
          )
          .addFields({
            name: t(lang, 'track_missing_perms_field'),
            value: missing.map(m => `• **${m}**`).join('\n'),
            inline: false
          })
          .setFooter({
            text: t(lang, 'track_missing_perms_footer', { version: BOT_VERSION }),
            iconURL: BOT_AVATAR_URL
          });

        const permRow = new ActionRowBuilder().addComponents(
          new ButtonBuilder()
            .setLabel(t(lang, 'track_btn_reauthorize'))
            .setStyle(ButtonStyle.Link)
            .setURL(inviteUrl)
            .setEmoji('🔐')
        );

        return interaction.reply({
          embeds: [permEmbed],
          components: [permRow],
          ephemeral: true
        });
      }
    }

    await interaction.deferReply({ ephemeral: true });

    // Disable previous hub panel if one existed in this guild
    const previousHub = this.store.getHub(interaction.guildId);
    if (previousHub && previousHub.channelId && previousHub.messageId) {
      try {
        const oldCh = await this.client.channels.fetch(previousHub.channelId).catch(() => null);
        if (oldCh && oldCh.messages) {
          const oldMsg = await oldCh.messages.fetch(previousHub.messageId).catch(() => null);
          if (oldMsg) {
            const disabledPanel = buildHubPanelMessage(previousHub.lang || lang, true);
            await oldMsg.edit({
              content: t(previousHub.lang || lang, 'track_setup_replaced_notice'),
              embeds: disabledPanel.embeds,
              components: disabledPanel.components
            }).catch(() => {});
          }
        }
      } catch (_) {}
    }

    const panelPayload = buildHubPanelMessage(lang, false);
    const panelMsg = await targetChannel.send(panelPayload);

    this.store.setHub(interaction.guildId, {
      channelId: targetChannel.id,
      messageId: panelMsg.id,
      setupBy: interaction.user.id,
      lang
    });

    return interaction.editReply({
      content: t(lang, 'track_setup_success', { channel: `<#${targetChannel.id}>` })
    });
  }

  async handleRemoveCommand(interaction, lang) {
    if (!isTrackAdmin(interaction.memberPermissions)) {
      return interaction.reply({
        content: t(lang, 'track_admin_only'),
        ephemeral: true
      });
    }

    const existing = this.store.getHub(interaction.guildId);
    if (!existing) {
      return interaction.reply({
        content: t(lang, 'track_remove_none'),
        ephemeral: true
      });
    }

    await interaction.deferReply({ ephemeral: true });

    // Disable the hub panel message if still reachable
    if (existing.channelId && existing.messageId) {
      try {
        const ch = await this.client.channels.fetch(existing.channelId).catch(() => null);
        if (ch && ch.messages) {
          const msg = await ch.messages.fetch(existing.messageId).catch(() => null);
          if (msg) {
            const disabledPanel = buildHubPanelMessage(existing.lang || lang, true);
            await msg.edit({
              content: t(existing.lang || lang, 'track_removed_panel_notice'),
              embeds: disabledPanel.embeds,
              components: disabledPanel.components
            }).catch(() => {});
          }
        }
      } catch (_) {}
    }

    this.store.removeHub(interaction.guildId);

    // Cleanly end any active sessions in this guild
    const activeGuildSessions = this.store.getActiveSessionsByGuild(interaction.guildId);
    for (const s of activeGuildSessions) {
      await this.endSession(s.threadId, 'hub_removed');
    }

    const endedNote = activeGuildSessions.length > 0
      ? t(lang, 'track_remove_ended_note', { count: activeGuildSessions.length })
      : '';

    return interaction.editReply({
      content: t(lang, 'track_remove_success', { endedNote })
    });
  }

  async handleStatusCommand(interaction, lang) {
    const hub = this.store.getHub(interaction.guildId);
    const sessions = this.store.getActiveSessionsByGuild(interaction.guildId);
    const embed = buildStatusOverviewEmbed(interaction.guild, hub, sessions, lang);
    return interaction.reply({ embeds: [embed] });
  }

  // --- Button & Select Menu Interaction Handlers ---

  async handleButtonInteraction(interaction) {
    const customId = interaction.customId || '';
    if (customId.startsWith(TRACK_START_PREFIX)) {
      const presetKey = customId.slice(TRACK_START_PREFIX.length);
      return this.handleStartButton(interaction, presetKey);
    }
    if (customId.startsWith(TRACK_CTRL_PREFIX)) {
      const parts = customId.slice(TRACK_CTRL_PREFIX.length).split('|');
      const action = parts[0];
      const threadId = parts[1];
      return this.handleControlButton(interaction, action, threadId);
    }
    if (customId.startsWith(TRACK_CFG_PREFIX)) {
      return this.handleConfigButton(interaction);
    }
    return false;
  }

  async handleSelectMenuInteraction(interaction) {
    const customId = interaction.customId || '';
    if (!customId.startsWith(TRACK_CFG_PREFIX)) return false;

    const callerLang = this.db.getUserLanguage(interaction.user.id);
    if (!interaction.guild) {
      return interaction.reply({ content: t(callerLang, 'track_server_only'), ephemeral: true });
    }

    const parts = customId.slice(TRACK_CFG_PREFIX.length).split('|');
    const action = parts[0];
    const ownerId = parts[1];

    if (action !== 'add_friends' && action !== 'remove_friends') return false;

    if (!canManageUserThread(interaction.user.id, interaction.memberPermissions, ownerId)) {
      return interaction.reply({
        content: t(callerLang, 'track_ctrl_forbidden'),
        ephemeral: true
      });
    }

    const currentRecord = this.store.getUserThread(interaction.guildId, ownerId);
    if (!currentRecord || currentRecord.visibility !== 'private') {
      const refreshed = buildThreadSettingsMessage(
        currentRecord,
        ownerId,
        callerLang,
        t(callerLang, 'track_friends_private_only')
      );
      return interaction.update(refreshed);
    }

    const rawValues = Array.isArray(interaction.values) ? interaction.values : [];
    const validIds = rawValues.filter(uid => {
      if (!uid || String(uid) === String(ownerId)) return false;
      const userObj = interaction.users?.get?.(uid);
      if (userObj && userObj.bot) return false;
      return true;
    });

    if (validIds.length === 0) {
      const refreshed = buildThreadSettingsMessage(
        currentRecord,
        ownerId,
        callerLang,
        t(callerLang, 'track_friends_none_valid')
      );
      return interaction.update(refreshed);
    }

    const existingInvited = Array.isArray(currentRecord.invitedUserIds) ? [...currentRecord.invitedUserIds] : [];
    let nextInvited;
    if (action === 'add_friends') {
      nextInvited = [...new Set([...existingInvited, ...validIds])];
    } else {
      const removeSet = new Set(validIds.map(String));
      nextInvited = existingInvited.filter(id => !removeSet.has(String(id)));
    }

    const updatedRecord = this.store.setUserThread(interaction.guildId, ownerId, {
      invitedUserIds: nextInvited
    });

    // Sync membership immediately if a private thread already exists
    if (updatedRecord.threadId) {
      await this.syncPrivateThreadMembers(
        updatedRecord.threadId,
        action === 'add_friends' ? validIds : [],
        action === 'remove_friends' ? validIds : []
      );
    }

    const payload = buildThreadSettingsMessage(
      updatedRecord,
      ownerId,
      callerLang,
      t(callerLang, 'track_friends_updated')
    );
    return interaction.update(payload);
  }

  async syncPrivateThreadMembers(threadId, addIds = [], removeIds = []) {
    if (!threadId || (addIds.length === 0 && removeIds.length === 0)) return;
    const thread = await this.client.channels.fetch(threadId).catch(() => null);
    if (!thread || thread.type !== ChannelType.PrivateThread) return;

    const wasArchived = Boolean(thread.archived);
    const wasLocked = Boolean(thread.locked);

    try {
      if (wasArchived && typeof thread.setArchived === 'function') {
        await thread.setArchived(false, 'Syncing private thread members').catch(() => {});
      }
      if (wasLocked && typeof thread.setLocked === 'function') {
        await thread.setLocked(false, 'Syncing private thread members').catch(() => {});
      }

      for (const uid of addIds) {
        if (thread.members && typeof thread.members.add === 'function') {
          await thread.members.add(uid).catch(() => {});
        }
      }
      for (const uid of removeIds) {
        if (thread.members && typeof thread.members.remove === 'function') {
          await thread.members.remove(uid).catch(() => {});
        }
      }
    } finally {
      // Restore lock/archive state if thread was inactive before sync
      const activeSession = this.store.getSession(threadId);
      if (!activeSession || activeSession.status !== 'active') {
        if (wasLocked && typeof thread.setLocked === 'function') {
          await thread.setLocked(true, 'Restoring thread state after member sync').catch(() => {});
        }
        if (wasArchived && typeof thread.setArchived === 'function') {
          await thread.setArchived(true, 'Restoring thread state after member sync').catch(() => {});
        }
      }
    }
  }

  async resolveVerifiedUserThreadRecord(guildId, ownerId) {
    const record = this.store.getUserThread(guildId, ownerId);
    if (!record || !record.threadId) return record;

    const fetched = await this.client.channels.fetch(record.threadId).catch(() => null);
    if (!fetched) {
      this.store.clearUserThreadId(guildId, ownerId);
      return this.store.getUserThread(guildId, ownerId);
    }
    return record;
  }

  async handleStartButton(interaction, presetKey) {
    const lang = this.db.getUserLanguage(interaction.user.id);
    if (!interaction.guild) {
      return interaction.reply({ content: t(lang, 'track_server_only'), ephemeral: true });
    }

    const preset = SESSION_PRESETS[presetKey];
    if (!preset) return;

    // Verify hub is still configured for this channel
    const hub = this.store.getHub(interaction.guildId);
    if (!hub || hub.channelId !== interaction.channelId) {
      return interaction.reply({
        content: t(lang, 'track_hub_inactive'),
        ephemeral: true
      });
    }

    // 1. Check linked osu! account
    const linked = this.db.getLinkedUser(interaction.user.id);
    if (!linked || !linked.osuId) {
      return interaction.reply({
        content: t(lang, 'track_not_linked'),
        ephemeral: true
      });
    }

    // Prevent concurrent double-click race conditions per user
    const userId = String(interaction.user.id);
    if (this.startingUsers.has(userId)) {
      return interaction.reply({
        content: t(lang, 'track_start_in_progress'),
        ephemeral: true
      });
    }
    this.startingUsers.add(userId);

    try {
    // 2. Enforce 1 active live session per user
    const existingSession = this.store.getActiveSessionByUser(interaction.user.id);
    if (existingSession) {
      // Verify the thread wasn't deleted externally
      const existingThread = await this.client.channels.fetch(existingSession.threadId).catch(() => null);
      if (existingThread && !existingThread.archived) {
        return interaction.reply({
          content: t(lang, 'track_already_active', { thread: `<#${existingSession.threadId}>` }),
          ephemeral: true
        });
      }
      // Clean up stale session if thread is gone/archived
      this.store.deleteSession(existingSession.threadId);
    }

    // 3. Enforce per-server and global concurrent session caps
    const guildSessions = this.store.getActiveSessionsByGuild(interaction.guildId);
    if (guildSessions.length >= this.maxGuildSessions) {
      return interaction.reply({
        content: t(lang, 'track_guild_cap_reached', { max: this.maxGuildSessions }),
        ephemeral: true
      });
    }

    const allSessions = this.store.getAllActiveSessions();
    if (allSessions.length >= this.maxGlobalSessions) {
      return interaction.reply({
        content: t(lang, 'track_global_cap_reached'),
        ephemeral: true
      });
    }

    await interaction.deferReply({ ephemeral: true });

    try {
      // 4. Fetch fresh osu! user profile
      const osuUser = await this.osuApi.getUser(linked.osuId);
      const osuUsername = osuUser?.username || linked.osuUsername || 'Player';
      const osuAvatarUrl = osuUser?.avatar_url || `https://a.ppy.sh/${linked.osuId}`;
      this.userProfileCache.set(linked.osuId, { user: osuUser, fetchedAt: this.now() });

      // 5. Snapshot pre-existing recent scores so we never backfill old plays
      const seenScoreKeys = [];
      try {
        const preScores = await this.osuApi.getUserRecentScore(linked.osuId, 10, 1);
        if (Array.isArray(preScores)) {
          for (const sc of preScores) {
            const k = getScoreKey(sc);
            if (k && !seenScoreKeys.includes(k)) seenScoreKeys.push(k);
          }
        }
      } catch (_) {}

      const startedAt = this.now();
      const endsAt = preset.type === 'time' ? startedAt + preset.durationMs : null;

      // 6. Resume existing personal thread if available, otherwise create one (username only)
      const hubChannel = interaction.channel || await this.client.channels.fetch(hub.channelId);
      const threadName = String(osuUsername || 'Player').trim().slice(0, 100) || 'Player';
      const userRecord = this.store.getUserThread(interaction.guildId, interaction.user.id);
      const preferredVisibility = userRecord?.visibility === 'private' ? 'private' : 'public';
      const invitedUserIds = Array.isArray(userRecord?.invitedUserIds) ? userRecord.invitedUserIds : [];

      let thread = null;
      let resumed = false;
      let actualVisibility = preferredVisibility;

      if (userRecord?.threadId && userRecord.hubChannelId === hub.channelId) {
        const existingThread = await this.client.channels.fetch(userRecord.threadId).catch(() => null);
        if (existingThread && existingThread.parentId === hub.channelId) {
          // Discord requires unarchiving BEFORE unlocking or renaming an archived thread
          if (existingThread.archived && typeof existingThread.setArchived === 'function') {
            await existingThread.setArchived(false, `Resuming live osu! tracking session for ${osuUsername}`);
          }
          if (existingThread.locked && typeof existingThread.setLocked === 'function') {
            await existingThread.setLocked(false, `Resuming live osu! tracking session for ${osuUsername}`);
          }
          if (existingThread.name !== threadName && typeof existingThread.setName === 'function') {
            await existingThread.setName(threadName, `Syncing thread name to ${osuUsername}`).catch(() => {});
          }
          if (existingThread.members && typeof existingThread.members.add === 'function') {
            await existingThread.members.add(interaction.user.id).catch(() => {});
            if (existingThread.type === ChannelType.PrivateThread) {
              for (const friendId of invitedUserIds) {
                await existingThread.members.add(friendId).catch(() => {});
              }
            }
          }
          thread = existingThread;
          resumed = true;
          actualVisibility = existingThread.type === ChannelType.PrivateThread ? 'private' : 'public';
        }
      }

      if (!thread) {
        // Check CreatePrivateThreads permission upfront when creating a private thread
        if (preferredVisibility === 'private' && typeof hubChannel.permissionsFor === 'function') {
          const botMember = interaction.guild.members?.me || (this.client?.user ? await interaction.guild.members.fetch(this.client.user.id).catch(() => null) : null);
          if (botMember) {
            const perms = hubChannel.permissionsFor(botMember);
            if (perms && !perms.has(PermissionsBitField.Flags.CreatePrivateThreads)) {
              return interaction.editReply({
                content: t(lang, 'track_missing_private_perm')
              });
            }
          }
        }

        const createOpts = {
          name: threadName,
          type: preferredVisibility === 'private' ? ChannelType.PrivateThread : ChannelType.PublicThread,
          autoArchiveDuration: ThreadAutoArchiveDuration.OneHour,
          reason: `Live osu! tracking thread for ${osuUsername}`
        };
        if (preferredVisibility === 'private') {
          createOpts.invitable = false;
        }

        try {
          thread = await hubChannel.threads.create(createOpts);
        } catch (createErr) {
          if (preferredVisibility === 'private' && createErr?.code === 50013) {
            return interaction.editReply({
              content: t(lang, 'track_missing_private_perm')
            });
          }
          throw createErr;
        }

        await thread.members.add(interaction.user.id).catch(() => {});
        if (preferredVisibility === 'private') {
          for (const friendId of invitedUserIds) {
            await thread.members.add(friendId).catch(() => {});
          }
        }
        actualVisibility = preferredVisibility;
      }

      this.store.setUserThread(interaction.guildId, interaction.user.id, {
        hubChannelId: hub.channelId,
        threadId: thread.id,
        osuUsername,
        visibility: actualVisibility,
        invitedUserIds
      });

      const session = {
        id: thread.id,
        guildId: interaction.guildId,
        hubChannelId: hub.channelId,
        threadId: thread.id,
        statusMessageId: null,
        discordUserId: interaction.user.id,
        osuId: linked.osuId,
        osuUsername,
        osuAvatarUrl,
        presetKey: preset.key,
        type: preset.type,
        targetPlays: preset.targetPlays,
        durationMs: preset.durationMs,
        includeFails: false, // Default OFF
        cardStyle: 'mini',   // Default Mini Score Card (640x360)
        visibility: actualVisibility,
        startedAt,
        endsAt,
        lastActivityAt: startedAt,
        seenScoreKeys,
        recordedScores: [],
        playsCount: 0,
        lang,
        status: 'active',
        endReason: null,
        endedAt: null
      };

      // 7. Post Session Status Embed with controls & mention player
      const statusPayload = buildSessionStatusMessage(session, { ended: false });
      const statusMsg = await thread.send({
        content: t(lang, 'track_session_welcome', {
          mention: `<@${interaction.user.id}>`,
          username: osuUsername
        }),
        ...statusPayload
      });

      session.statusMessageId = statusMsg.id;
      this.store.saveSession(session);
      this.lastPollByThread.set(thread.id, startedAt);

      return interaction.editReply({
        content: t(lang, resumed ? 'track_resume_success' : 'track_start_success', { thread: `<#${thread.id}>` })
      });
    } catch (err) {
      console.error('[TrackManager] Error starting session:', err);
      return interaction.editReply({
        content: t(lang, 'track_start_error', { message: formatError(lang, err) })
      });
    }
    } finally {
      this.startingUsers.delete(userId);
    }
  }

  async handleControlButton(interaction, action, threadId) {
    const callerLang = this.db.getUserLanguage(interaction.user.id);
    const session = this.store.getSession(threadId);
    if (!session || session.status !== 'active') {
      return interaction.reply({
        content: t(callerLang, 'track_ctrl_not_found'),
        ephemeral: true
      });
    }

    if (!canControlSession(interaction.user.id, interaction.memberPermissions, session)) {
      return interaction.reply({
        content: t(callerLang, 'track_ctrl_forbidden'),
        ephemeral: true
      });
    }

    if (action === 'stop') {
      await interaction.deferUpdate();
      await this.endSession(threadId, 'manual_stop');
      return;
    }

    if (action === 'fails') {
      session.includeFails = !session.includeFails;
      this.store.saveSession(session);
      const updated = buildSessionStatusMessage(session, { ended: false });
      return interaction.update(updated);
    }

    if (action === 'style') {
      session.cardStyle = session.cardStyle === 'mini' ? 'full' : 'mini';
      this.store.saveSession(session);
      const updated = buildSessionStatusMessage(session, { ended: false });
      return interaction.update(updated);
    }

    if (action === 'settings') {
      const record = await this.resolveVerifiedUserThreadRecord(session.guildId, session.discordUserId);
      const payload = buildThreadSettingsMessage(record, session.discordUserId, callerLang);
      return interaction.reply({ ...payload, ephemeral: true });
    }

    if (action === 'delete') {
      const confirmPayload = buildDeleteConfirmMessage(threadId, session.discordUserId, true, callerLang);
      return interaction.reply({ ...confirmPayload, ephemeral: true });
    }
  }

  async handleConfigButton(interaction) {
    const callerLang = this.db.getUserLanguage(interaction.user.id);
    if (!interaction.guild) {
      return interaction.reply({ content: t(callerLang, 'track_server_only'), ephemeral: true });
    }

    const parts = (interaction.customId || '').slice(TRACK_CFG_PREFIX.length).split('|');
    const action = parts[0];

    // 1. Open Thread Settings panel from Hub Panel
    if (action === 'open') {
      const hub = this.store.getHub(interaction.guildId);
      if (!hub || hub.channelId !== interaction.channelId) {
        return interaction.reply({
          content: t(callerLang, 'track_hub_inactive'),
          ephemeral: true
        });
      }

      const record = await this.resolveVerifiedUserThreadRecord(interaction.guildId, interaction.user.id);
      const payload = buildThreadSettingsMessage(record, interaction.user.id, callerLang);
      return interaction.reply({ ...payload, ephemeral: true });
    }

    // 2. Request visibility switch (track_cfg|vis|<public|private>|<ownerId>)
    if (action === 'vis') {
      const targetVis = parts[1] === 'private' ? 'private' : 'public';
      const ownerId = parts[2];
      if (!canManageUserThread(interaction.user.id, interaction.memberPermissions, ownerId)) {
        return interaction.reply({ content: t(callerLang, 'track_ctrl_forbidden'), ephemeral: true });
      }

      const activeSession = this.store.getActiveSessionByUser(ownerId);
      if (activeSession && activeSession.guildId === interaction.guildId) {
        const record = this.store.getUserThread(interaction.guildId, ownerId);
        return interaction.update(
          buildThreadSettingsMessage(record, ownerId, callerLang, t(callerLang, 'track_vis_active_session_block'))
        );
      }

      const record = await this.resolveVerifiedUserThreadRecord(interaction.guildId, ownerId);
      if (record?.threadId && record.visibility !== targetVis) {
        const confirmPayload = buildVisibilityConfirmMessage(record.threadId, targetVis, ownerId, callerLang);
        return interaction.update(confirmPayload);
      }

      const updated = this.store.setUserThread(interaction.guildId, ownerId, { visibility: targetVis });
      const visLabel = targetVis === 'private'
        ? t(callerLang, 'track_visibility_private')
        : t(callerLang, 'track_visibility_public');
      return interaction.update(
        buildThreadSettingsMessage(updated, ownerId, callerLang, t(callerLang, 'track_vis_switched', { visibility: visLabel }))
      );
    }

    // 3. Confirm visibility switch (deletes old thread so next session creates new type)
    if (action === 'vis_confirm') {
      const targetVis = parts[1] === 'private' ? 'private' : 'public';
      const ownerId = parts[2];
      if (!canManageUserThread(interaction.user.id, interaction.memberPermissions, ownerId)) {
        return interaction.reply({ content: t(callerLang, 'track_ctrl_forbidden'), ephemeral: true });
      }

      const activeSession = this.store.getActiveSessionByUser(ownerId);
      if (activeSession && activeSession.guildId === interaction.guildId) {
        const record = this.store.getUserThread(interaction.guildId, ownerId);
        return interaction.update(
          buildThreadSettingsMessage(record, ownerId, callerLang, t(callerLang, 'track_vis_active_session_block'))
        );
      }

      const record = this.store.getUserThread(interaction.guildId, ownerId);
      const oldThreadId = record?.threadId || null;
      const updated = this.store.setUserThread(interaction.guildId, ownerId, {
        visibility: targetVis,
        threadId: null
      });

      const visLabel = targetVis === 'private'
        ? t(callerLang, 'track_visibility_private')
        : t(callerLang, 'track_visibility_public');
      const nextPayload = buildThreadSettingsMessage(
        updated,
        ownerId,
        callerLang,
        t(callerLang, 'track_vis_switched', { visibility: visLabel })
      );

      // If clicked from inside the thread being deleted, update ephemeral reply BEFORE deleting the channel
      if (oldThreadId && interaction.channelId === oldThreadId) {
        await interaction.update(nextPayload);
        await this.deleteDiscordThreadSafely(oldThreadId, `Switching thread visibility to ${targetVis}`);
        return;
      }

      if (oldThreadId) {
        await this.deleteDiscordThreadSafely(oldThreadId, `Switching thread visibility to ${targetVis}`);
      }
      return interaction.update(nextPayload);
    }

    // 4. Cancel visibility switch
    if (action === 'vis_cancel') {
      const ownerId = parts[1];
      if (!canManageUserThread(interaction.user.id, interaction.memberPermissions, ownerId)) {
        return interaction.reply({ content: t(callerLang, 'track_ctrl_forbidden'), ephemeral: true });
      }
      const record = await this.resolveVerifiedUserThreadRecord(interaction.guildId, ownerId);
      return interaction.update(
        buildThreadSettingsMessage(record, ownerId, callerLang, t(callerLang, 'track_vis_switch_cancelled'))
      );
    }

    // 5. Open Delete Thread confirmation popup from Thread Settings
    if (action === 'delete') {
      const ownerId = parts[1];
      if (!canManageUserThread(interaction.user.id, interaction.memberPermissions, ownerId)) {
        return interaction.reply({ content: t(callerLang, 'track_ctrl_forbidden'), ephemeral: true });
      }

      const record = await this.resolveVerifiedUserThreadRecord(interaction.guildId, ownerId);
      if (!record?.threadId) {
        return interaction.update(
          buildThreadSettingsMessage(record, ownerId, callerLang, t(callerLang, 'track_delete_no_thread'))
        );
      }

      const activeSession = this.store.getSession(record.threadId);
      const hasActive = Boolean(activeSession && activeSession.status === 'active');
      return interaction.update(buildDeleteConfirmMessage(record.threadId, ownerId, hasActive, callerLang));
    }

    // 6. Confirm Delete Thread
    if (action === 'delete_confirm') {
      const ownerId = parts[1];
      if (!canManageUserThread(interaction.user.id, interaction.memberPermissions, ownerId)) {
        return interaction.reply({ content: t(callerLang, 'track_ctrl_forbidden'), ephemeral: true });
      }

      const record = this.store.getUserThread(interaction.guildId, ownerId);
      const activeForUser = this.store.getActiveSessionByUser(ownerId);
      const targetThreadId = record?.threadId || (activeForUser?.guildId === interaction.guildId ? activeForUser.threadId : null);

      if (!targetThreadId) {
        return interaction.update({
          content: t(callerLang, 'track_delete_no_thread'),
          embeds: [],
          components: []
        });
      }

      // Clean up active session & stored threadId
      if (this.store.getSession(targetThreadId)) {
        this.store.deleteSession(targetThreadId);
        this.lastPollByThread.delete(targetThreadId);
        this.inFlightPolls.delete(targetThreadId);
      }
      this.store.clearUserThreadId(interaction.guildId, ownerId);

      // If triggered from inside the thread itself, update the ephemeral confirmation BEFORE deleting the channel
      if (interaction.channelId === targetThreadId) {
        await interaction.update({
          content: t(callerLang, 'track_delete_success'),
          embeds: [],
          components: []
        });
        await this.deleteDiscordThreadSafely(targetThreadId, 'Deleted by thread owner or moderator');
        return;
      }

      try {
        await this.deleteDiscordThreadSafely(targetThreadId, 'Deleted by thread owner or moderator', true);
        return interaction.update({
          content: t(callerLang, 'track_delete_success'),
          embeds: [],
          components: []
        });
      } catch (err) {
        return interaction.update({
          content: t(callerLang, 'track_delete_error', { message: formatError(callerLang, err) }),
          embeds: [],
          components: []
        });
      }
    }

    // 7. Cancel Delete Thread
    if (action === 'delete_cancel') {
      const ownerId = parts[1];
      if (!canManageUserThread(interaction.user.id, interaction.memberPermissions, ownerId)) {
        return interaction.reply({ content: t(callerLang, 'track_ctrl_forbidden'), ephemeral: true });
      }
      return interaction.update({
        content: t(callerLang, 'track_delete_cancelled'),
        embeds: [],
        components: []
      });
    }

    return false;
  }

  async deleteDiscordThreadSafely(threadId, reason = 'Deleted via Live Tracker', rethrow = false) {
    if (!threadId) return;
    try {
      const thread = await this.client.channels.fetch(threadId).catch(() => null);
      if (thread && typeof thread.delete === 'function') {
        await thread.delete(reason);
      }
    } catch (err) {
      if (rethrow) throw err;
      console.warn(`[TrackManager] Could not delete thread ${threadId}:`, err.message);
    }
  }

  handleThreadDelete(thread) {
    if (!thread?.id) return;
    const session = this.store.getSession(thread.id);
    if (session) {
      this.store.deleteSession(thread.id);
      this.lastPollByThread.delete(thread.id);
      this.inFlightPolls.delete(thread.id);
    }
    this.store.clearUserThreadByThreadId(thread.id);
  }

  // --- Scheduler & Polling Engine ---

  async tick() {
    if (this.isTicking) return;
    this.isTicking = true;

    try {
      const activeSessions = this.store.getAllActiveSessions();
      if (activeSessions.length === 0) return;

      const currentTime = this.now();

      // 1. Check timers & AFK timeouts first (no API calls needed)
      for (const session of activeSessions) {
        if (session.status !== 'active') continue;
        if (session.type === 'time' && session.endsAt && currentTime >= session.endsAt) {
          await this.endSession(session.threadId, 'time_limit');
          continue;
        }
        if (session.type === 'plays' && (currentTime - (session.lastActivityAt || session.startedAt)) >= this.afkTimeoutMs) {
          await this.endSession(session.threadId, 'afk_timeout');
          continue;
        }
      }

      // 2. Respect rate-limit backoff if triggered
      if (currentTime < this.rateLimitBackoffUntil) return;

      // 3. Staggered polling across remaining active sessions
      const remaining = this.store.getAllActiveSessions();
      if (remaining.length === 0) return;

      // Dynamic interval scales smoothly when multiple sessions run concurrently
      const perSessionInterval = Math.max(this.basePollIntervalMs, remaining.length * 3500);

      for (const session of remaining) {
        if (session.status !== 'active') continue;
        if (this.inFlightPolls.has(session.threadId)) continue;
        if (this.endingSessions.has(session.threadId)) continue;

        const nowMs = this.now();
        if (nowMs < this.rateLimitBackoffUntil) break;

        const lastPolled = this.lastPollByThread.get(session.threadId) || 0;
        if (nowMs - lastPolled < perSessionInterval) continue;
        if (nowMs - this.lastGlobalPollAt < MIN_STAGGER_MS && remaining.length > 1) continue;

        this.lastPollByThread.set(session.threadId, nowMs);
        this.lastGlobalPollAt = nowMs;
        await this.pollSession(session);
      }
    } finally {
      this.isTicking = false;
    }
  }

  async getCachedOrFreshUser(osuId, fallbackUsername = 'Player') {
    const cached = this.userProfileCache.get(osuId);
    const nowMs = this.now();
    if (cached && (nowMs - cached.fetchedAt) < 5 * 60 * 1000) {
      return cached.user;
    }
    try {
      const fresh = await this.osuApi.getUser(osuId);
      if (fresh) {
        this.userProfileCache.set(osuId, { user: fresh, fetchedAt: nowMs });
        return fresh;
      }
    } catch (_) {}
    return cached?.user || { id: osuId, username: fallbackUsername };
  }

  async pollSession(session) {
    if (!session || session.status !== 'active') return;
    if (this.inFlightPolls.has(session.threadId)) return;
    this.inFlightPolls.add(session.threadId);

    try {
      // Ensure thread still exists before making API calls
      const thread = await this.client.channels.fetch(session.threadId).catch(err => {
        if (err && (err.code === 10003 || err.status === 404)) return 'DELETED';
        return null;
      });
      if (thread === 'DELETED') {
        this.store.deleteSession(session.threadId);
        return;
      }
      if (!thread) return;

      const includeFailsParam = session.includeFails ? 1 : 0;
      let scores;
      try {
        scores = await this.osuApi.getUserRecentScore(session.osuId, 10, includeFailsParam);
      } catch (err) {
        if (err?.i18nParams?.status === 429 || String(err?.message || '').includes('429')) {
          this.rateLimitBackoffUntil = this.now() + RATE_LIMIT_BACKOFF_MS;
          console.warn('[TrackManager] osu! API 429 rate limit hit; backing off 30s.');
        } else {
          console.warn(`[TrackManager] Failed polling recent scores for ${session.osuUsername}:`, err.message);
        }
        return;
      }

      if (!Array.isArray(scores) || scores.length === 0) return;

      // Filter strictly for new plays completed AFTER session start
      const newPlays = [];
      for (const sc of scores) {
        const key = getScoreKey(sc);
        if (!key || session.seenScoreKeys.includes(key)) continue;

        const playTimeMs = getScoreTimestampMs(sc);
        if (!Number.isFinite(playTimeMs) || playTimeMs < session.startedAt) {
          // Pre-session play: mark seen so we skip quickly next time
          session.seenScoreKeys.push(key);
          continue;
        }

        const isFailed = sc.passed === false || String(sc.rank || '').toUpperCase() === 'F';
        if (isFailed && !session.includeFails) {
          session.seenScoreKeys.push(key);
          continue;
        }

        newPlays.push({ score: sc, key, playTimeMs });
      }

      if (newPlays.length === 0) {
        // Keep seenScoreKeys bounded
        if (session.seenScoreKeys.length > 200) {
          session.seenScoreKeys = session.seenScoreKeys.slice(-200);
        }
        this.store.saveSession(session);
        return;
      }

      // Sort chronologically oldest-first so plays post in natural order
      newPlays.sort((a, b) => a.playTimeMs - b.playTimeMs);

      const userProfile = await this.getCachedOrFreshUser(session.osuId, session.osuUsername);
      let reachedPlayLimit = false;

      for (const item of newPlays) {
        // Re-check live status in case session was stopped mid-poll
        const latestSession = this.store.getSession(session.threadId);
        if (!latestSession || latestSession.status !== 'active') break;
        if (latestSession.type === 'plays' && latestSession.playsCount >= latestSession.targetPlays) {
          reachedPlayLimit = true;
          break;
        }

        const score = item.score;
        latestSession.seenScoreKeys.push(item.key);
        if (latestSession.seenScoreKeys.length > 200) {
          latestSession.seenScoreKeys = latestSession.seenScoreKeys.slice(-200);
        }

        try {
          await this.osuApi.enrichScoreWithBeatmapAndMods(score);
        } catch (_) {}

        latestSession.playsCount = (latestSession.playsCount || 0) + 1;
        latestSession.lastActivityAt = this.now();
        latestSession.recordedScores.push(trimScoreForStorage(score));
        this.store.saveSession(latestSession);

        // Render card in selected style (Mini by default, Full if toggled)
        try {
          const lang = latestSession.lang || 'en';
          const imgBuffer = latestSession.cardStyle === 'full'
            ? await this.cardGenerators.generateScoreCard(score, userProfile, { lang })
            : await this.cardGenerators.generateMiniScoreCard(score, userProfile, { lang });

          const fileName = latestSession.cardStyle === 'full'
            ? `live_score_${latestSession.playsCount}_bm${score.beatmap?.id || 0}.png`
            : `live_mini_${latestSession.playsCount}_bm${score.beatmap?.id || 0}.png`;

          const attachment = new AttachmentBuilder(imgBuffer, { name: fileName });
          const buttons = this.createScoreButtons(score, null, lang);

          const pingUserId = getSessionDiscordUserId(latestSession);
          await thread.send({
            content: t(lang, 'track_new_score_ping', {
              mention: formatSessionMention(latestSession),
              playNum: latestSession.playsCount
            }),
            allowedMentions: pingUserId ? { users: [String(pingUserId)] } : { parse: [] },
            files: [attachment],
            components: [buttons]
          });
        } catch (sendErr) {
          console.error(`[TrackManager] Failed posting play #${latestSession.playsCount} in thread ${latestSession.threadId}:`, sendErr.message);
        }

        // Update session status embed progress
        await this.updateStatusMessage(thread, latestSession, false);

        if (latestSession.type === 'plays' && latestSession.playsCount >= latestSession.targetPlays) {
          reachedPlayLimit = true;
          break;
        }
      }

      if (reachedPlayLimit) {
        await this.endSession(session.threadId, 'play_limit');
      }
    } finally {
      this.inFlightPolls.delete(session.threadId);
    }
  }

  async updateStatusMessage(thread, session, ended = false) {
    if (!thread || !session?.statusMessageId) return;
    try {
      const msg = await thread.messages.fetch(session.statusMessageId).catch(() => null);
      if (!msg) return;
      const payload = buildSessionStatusMessage(session, { ended });
      await msg.edit(payload).catch(() => {});
    } catch (_) {}
  }

  async endSession(threadId, reason = 'manual_stop') {
    const tId = String(threadId);
    if (this.endingSessions.has(tId)) return;

    const session = this.store.getSession(tId);
    if (!session || session.status !== 'active') return;

    this.endingSessions.add(tId);
    try {
      session.status = 'ending';
      session.endReason = reason;
      session.endedAt = this.now();
      this.store.saveSession(session);

      const thread = await this.client.channels.fetch(tId).catch(() => null);

      if (thread) {
        // 1. Disable controls and mark status embed as ended
        await this.updateStatusMessage(thread, session, true);

        // 2. Post Frosted-Glass Session Summary Card or 0-plays notice
        const lang = session.lang === 'id' ? 'id' : 'en';
        const endPingUserId = getSessionDiscordUserId(session);
        const endAllowedMentions = endPingUserId ? { users: [String(endPingUserId)] } : { parse: [] };
        const endHeaderContent = t(lang, 'track_summary_header', {
          mention: formatSessionMention(session),
          username: session.osuUsername,
          reason: getEndReasonText(reason, lang)
        });
        if (Array.isArray(session.recordedScores) && session.recordedScores.length > 0) {
          try {
            const userProfile = await this.getCachedOrFreshUser(session.osuId, session.osuUsername);
            const summaryBuf = await this.cardGenerators.generateSessionSummaryCard(userProfile, session, { lang });
            const attachment = new AttachmentBuilder(summaryBuf, {
              name: `session_summary_${session.osuUsername}.png`
            });
            await thread.send({
              content: endHeaderContent,
              allowedMentions: endAllowedMentions,
              files: [attachment]
            });
          } catch (cardErr) {
            console.error(`[TrackManager] Failed generating Session Summary Card for ${tId}:`, cardErr.message);
            await thread.send({
              content: endHeaderContent,
              allowedMentions: endAllowedMentions
            }).catch(() => {});
          }
        } else {
          const zeroEmbed = buildZeroPlaysSummaryEmbed(session);
          await thread.send({
            content: endHeaderContent,
            allowedMentions: endAllowedMentions,
            embeds: [zeroEmbed]
          }).catch(() => {});
        }

        // 3. Lock FIRST, then Archive the Public Thread
        if (typeof thread.setLocked === 'function') {
          await thread.setLocked(true, `Live osu! tracking session ended (${reason})`).catch(() => {});
        }
        if (typeof thread.setArchived === 'function') {
          await thread.setArchived(true, `Live osu! tracking session ended (${reason})`).catch(() => {});
        }
      }

      // 4. Clean up active session from store
      this.store.deleteSession(tId);
      this.lastPollByThread.delete(tId);
    } finally {
      this.endingSessions.delete(tId);
    }
  }

  /**
   * Auto-delete Discord's automatic "started a thread" system notice inside a configured hub channel
   * so the Control Panel embed stays clean and uncluttered.
   */
  async handleHubMessageCreate(message) {
    if (!message || !message.guildId || !message.channelId) return false;
    if (message.type !== MessageType.ThreadCreated) return false;

    const hub = this.store.getHub(message.guildId);
    if (!hub || String(hub.channelId) !== String(message.channelId)) return false;

    if (this.client?.user?.id && message.author?.id && String(message.author.id) !== String(this.client.user.id)) {
      return false;
    }

    if (typeof message.delete === 'function') {
      await message.delete().catch(() => {});
      return true;
    }
    return false;
  }
}

module.exports = {
  TrackManager,
  SESSION_PRESETS,
  TRACK_START_PREFIX,
  TRACK_CTRL_PREFIX,
  TRACK_CFG_PREFIX,
  AFK_TIMEOUT_MS,
  MAX_CONCURRENT_SESSIONS_PER_GUILD,
  MAX_GLOBAL_SESSIONS,
  isTrackAdmin,
  canManageUserThread,
  canControlSession,
  getScoreKey,
  getScoreTimestampMs,
  buildHubPanelMessage,
  buildSessionStatusMessage,
  buildThreadSettingsMessage,
  buildDeleteConfirmMessage,
  buildVisibilityConfirmMessage,
  buildZeroPlaysSummaryEmbed,
  buildStatusOverviewEmbed
};
