require('dotenv').config();
const fs = require('fs');
const path = require('path');
const {
  Client,
  GatewayIntentBits,
  Partials,
  SlashCommandBuilder,
  AttachmentBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  EmbedBuilder,
  ActivityType,
  ChannelType,
  MessageType,
  Events
} = require('discord.js');

const OsuApi = require('./osuApi');
const { generateBeatmapCard } = require('./cardGenerator');
const { generateScoreCard } = require('./scoreCardGenerator');
const { generateTopPlaysCard } = require('./topCardGenerator');
const { generateRecentListCard } = require('./recentListCardGenerator');
const {
  normalizeRecentListOptions,
  formatFilterSummaryTags,
  fetchFilteredRecentScores
} = require('./recentListFilter');
const { generateMiniScoreCard } = require('./miniScoreCardGenerator');
const { generateProfileCard } = require('./profileCardGenerator');
const { generateVersusCard } = require('./versusCardGenerator');
const {
  generateBeatmapLeaderboardCard,
  generateServerPpLeaderboardCard
} = require('./leaderboardCardGenerator');
const {
  invalidateGuildMemberCache,
  parseLeaderboardArgs,
  resolveTargetBeatmapId,
  formatLeaderboardFilterTags,
  fetchBeatmapLeaderboardData,
  fetchServerPpLeaderboardData,
  decodeBeatmapLbCustomId,
  createBeatmapLeaderboardComponents,
  decodeServerPpCustomId,
  createServerPpLeaderboardComponents,
  createServerTopCalloutEmbed
} = require('./leaderboardHelper');
const { createAboutMessage, getBrandAuthor } = require('./aboutEmbed');
const {
  HELP_NAV_PREFIX,
  createHelpMessage,
  resolveHelpNavPayload,
  resolveHelpNavPlainText
} = require('./helpEmbeds');
const { handlePrefixCommand } = require('./prefixHandler');
const {
  TrackManager,
  TRACK_START_PREFIX,
  TRACK_CTRL_PREFIX,
  TRACK_CFG_PREFIX
} = require('./trackManager');
const {
  getLinkedUser,
  linkUser,
  recordUserGuild,
  unlinkUser,
  getUserLanguage,
  setUserLanguage
} = require('./database');
const {
  parseBeatmapInput,
  extractAllOsuUrls,
  parseScoreInput,
  extractAllScoreUrls,
  parseMods,
  extractModsFromText,
  getCanonicalBeatmapUrl,
  getCanonicalScoreUrl
} = require('./utils');
const { t, formatError } = require('./i18n');

const DISCORD_TOKEN = process.env.DISCORD_TOKEN;
const OSU_CLIENT_ID = process.env.OSU_CLIENT_ID || '72172';
const OSU_CLIENT_SECRET = process.env.OSU_CLIENT_SECRET;

// Validate environment variables
if (!DISCORD_TOKEN || DISCORD_TOKEN === 'your_discord_bot_token_here' || DISCORD_TOKEN === 'ISI_DISCORD_BOT_TOKEN_DISINI') {
  console.error('\n❌ [ERROR] DISCORD_TOKEN is not set in .env!');
  console.error('Please open .env and enter your Discord bot token.\n');
  process.exit(1);
}

if (!OSU_CLIENT_SECRET || OSU_CLIENT_SECRET === 'your_osu_client_secret_here' || OSU_CLIENT_SECRET === 'ISI_CLIENT_SECRET_KAMU_DISINI') {
  console.warn('\n⚠️ [WARNING] OSU_CLIENT_SECRET is not set in .env!');
  console.warn('Please enter your Secret Key from osu! OAuth in .env to allow the bot to fetch osu! data.\n');
}

const osuApi = new OsuApi(OSU_CLIENT_ID, OSU_CLIENT_SECRET);

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent
  ],
  partials: [Partials.Channel]
});

// Global error handlers to keep the bot alive under unexpected API errors
client.on(Events.Error, err => {
  console.error('⚠️ [Discord Client Error]:', err.message);
});

process.on('unhandledRejection', (reason) => {
  console.error('⚠️ [Unhandled Rejection]:', reason);
});

process.on('uncaughtException', (err) => {
  console.error('⚠️ [Uncaught Exception]:', err);
});

// Slash Command Definitions (English default with Indonesian description localizations)
const linkCommand = new SlashCommandBuilder()
  .setName('link')
  .setDescription(t('en', 'cmd_link_desc'))
  .setDescriptionLocalizations({
    id: t('id', 'cmd_link_desc')
  })
  .addStringOption(option =>
    option
      .setName('username')
      .setDescription(t('en', 'cmd_link_username'))
      .setDescriptionLocalizations({
        id: t('id', 'cmd_link_username')
      })
      .setRequired(true)
  );

const unlinkCommand = new SlashCommandBuilder()
  .setName('unlink')
  .setDescription(t('en', 'cmd_unlink_desc'))
  .setDescriptionLocalizations({
    id: t('id', 'cmd_unlink_desc')
  });

const languageCommand = new SlashCommandBuilder()
  .setName('language')
  .setDescription(t('en', 'cmd_language_desc'))
  .setDescriptionLocalizations({
    id: t('id', 'cmd_language_desc')
  })
  .addStringOption(option =>
    option
      .setName('set')
      .setDescription(t('en', 'cmd_language_option'))
      .setDescriptionLocalizations({
        id: t('id', 'cmd_language_option')
      })
      .setRequired(false)
      .addChoices(
        { name: t('en', 'lang_btn_en'), name_localizations: { id: t('id', 'lang_btn_en') }, value: 'en' },
        { name: t('en', 'lang_btn_id'), name_localizations: { id: t('id', 'lang_btn_id') }, value: 'id' }
      )
  );

const beatmapCommand = new SlashCommandBuilder()
  .setName('beatmap')
  .setDescription(t('en', 'cmd_beatmap_desc'))
  .setDescriptionLocalizations({
    id: t('id', 'cmd_beatmap_desc')
  })
  .addStringOption(option =>
    option
      .setName('input')
      .setDescription(t('en', 'cmd_beatmap_input'))
      .setDescriptionLocalizations({
        id: t('id', 'cmd_beatmap_input')
      })
      .setRequired(true)
  )
  .addStringOption(option =>
    option
      .setName('mods')
      .setDescription(t('en', 'cmd_beatmap_mods'))
      .setDescriptionLocalizations({
        id: t('id', 'cmd_beatmap_mods')
      })
      .setRequired(false)
  );

const showcaseCommand = new SlashCommandBuilder()
  .setName('showcase')
  .setDescription(t('en', 'cmd_showcase_desc'))
  .setDescriptionLocalizations({
    id: t('id', 'cmd_showcase_desc')
  })
  .addStringOption(option =>
    option
      .setName('link')
      .setDescription(t('en', 'cmd_showcase_link'))
      .setDescriptionLocalizations({
        id: t('id', 'cmd_showcase_link')
      })
      .setRequired(true)
  )
  .addStringOption(option =>
    option
      .setName('player')
      .setDescription(t('en', 'cmd_showcase_player'))
      .setDescriptionLocalizations({
        id: t('id', 'cmd_showcase_player')
      })
      .setRequired(false)
  )
  .addStringOption(option =>
    option
      .setName('mods')
      .setDescription(t('en', 'cmd_showcase_mods'))
      .setDescriptionLocalizations({
        id: t('id', 'cmd_showcase_mods')
      })
      .setRequired(false)
  );

const recentCommand = new SlashCommandBuilder()
  .setName('recent')
  .setDescription(t('en', 'cmd_recent_desc'))
  .setDescriptionLocalizations({
    id: t('id', 'cmd_recent_desc')
  })
  .addStringOption(option =>
    option
      .setName('player')
      .setDescription(t('en', 'cmd_recent_player'))
      .setDescriptionLocalizations({
        id: t('id', 'cmd_recent_player')
      })
      .setRequired(false)
  );

const recentlistCommand = new SlashCommandBuilder()
  .setName('recentlist')
  .setDescription(t('en', 'cmd_recentlist_desc'))
  .setDescriptionLocalizations({
    id: t('id', 'cmd_recentlist_desc')
  })
  .addStringOption(option =>
    option
      .setName('player')
      .setDescription(t('en', 'cmd_recentlist_player'))
      .setDescriptionLocalizations({
        id: t('id', 'cmd_recentlist_player')
      })
      .setRequired(false)
  )
  .addIntegerOption(option =>
    option
      .setName('count')
      .setDescription(t('en', 'cmd_recentlist_count'))
      .setDescriptionLocalizations({
        id: t('id', 'cmd_recentlist_count')
      })
      .setMinValue(1)
      .setMaxValue(15)
      .setRequired(false)
  )
  .addBooleanOption(option =>
    option
      .setName('pass')
      .setDescription(t('en', 'cmd_recentlist_pass'))
      .setDescriptionLocalizations({
        id: t('id', 'cmd_recentlist_pass')
      })
      .setRequired(false)
  )
  .addBooleanOption(option =>
    option
      .setName('fc')
      .setDescription(t('en', 'cmd_recentlist_fc'))
      .setDescriptionLocalizations({
        id: t('id', 'cmd_recentlist_fc')
      })
      .setRequired(false)
  )
  .addBooleanOption(option =>
    option
      .setName('choke')
      .setDescription(t('en', 'cmd_recentlist_choke'))
      .setDescriptionLocalizations({
        id: t('id', 'cmd_recentlist_choke')
      })
      .setRequired(false)
  )
  .addBooleanOption(option =>
    option
      .setName('ranked')
      .setDescription(t('en', 'cmd_recentlist_ranked'))
      .setDescriptionLocalizations({
        id: t('id', 'cmd_recentlist_ranked')
      })
      .setRequired(false)
  )
  .addStringOption(option =>
    option
      .setName('sort')
      .setDescription(t('en', 'cmd_recentlist_sort'))
      .setDescriptionLocalizations({
        id: t('id', 'cmd_recentlist_sort')
      })
      .setRequired(false)
      .addChoices(
        { name: t('en', 'choice_rl_sort_recent'), name_localizations: { id: t('id', 'choice_rl_sort_recent') }, value: 'recent' },
        { name: t('en', 'choice_rl_sort_pp'), name_localizations: { id: t('id', 'choice_rl_sort_pp') }, value: 'pp' },
        { name: t('en', 'choice_rl_sort_acc'), name_localizations: { id: t('id', 'choice_rl_sort_acc') }, value: 'acc' },
        { name: t('en', 'choice_rl_sort_sr'), name_localizations: { id: t('id', 'choice_rl_sort_sr') }, value: 'sr' },
        { name: t('en', 'choice_rl_sort_combo'), name_localizations: { id: t('id', 'choice_rl_sort_combo') }, value: 'combo' },
        { name: t('en', 'choice_rl_sort_miss'), name_localizations: { id: t('id', 'choice_rl_sort_miss') }, value: 'miss' }
      )
  )
  .addStringOption(option =>
    option
      .setName('mods')
      .setDescription(t('en', 'cmd_recentlist_mods'))
      .setDescriptionLocalizations({
        id: t('id', 'cmd_recentlist_mods')
      })
      .setRequired(false)
  )
  .addStringOption(option =>
    option
      .setName('grade')
      .setDescription(t('en', 'cmd_recentlist_grade'))
      .setDescriptionLocalizations({
        id: t('id', 'cmd_recentlist_grade')
      })
      .setRequired(false)
  )
  .addStringOption(option =>
    option
      .setName('mode')
      .setDescription(t('en', 'cmd_recentlist_mode'))
      .setDescriptionLocalizations({
        id: t('id', 'cmd_recentlist_mode')
      })
      .setRequired(false)
      .addChoices(
        { name: 'osu!standard', value: 'osu' },
        { name: 'osu!taiko', value: 'taiko' },
        { name: 'osu!catch', value: 'fruits' },
        { name: 'osu!mania', value: 'mania' }
      )
  );

const topCommand = new SlashCommandBuilder()
  .setName('top')
  .setDescription(t('en', 'cmd_top_desc'))
  .setDescriptionLocalizations({
    id: t('id', 'cmd_top_desc')
  })
  .addStringOption(option =>
    option
      .setName('player')
      .setDescription(t('en', 'cmd_top_player'))
      .setDescriptionLocalizations({
        id: t('id', 'cmd_top_player')
      })
      .setRequired(false)
  )
  .addIntegerOption(option =>
    option
      .setName('count')
      .setDescription(t('en', 'cmd_top_count'))
      .setDescriptionLocalizations({
        id: t('id', 'cmd_top_count')
      })
      .setMinValue(1)
      .setMaxValue(10)
      .setRequired(false)
  );

const scorecardCommand = new SlashCommandBuilder()
  .setName('scorecard')
  .setDescription(t('en', 'cmd_scorecard_desc'))
  .setDescriptionLocalizations({
    id: t('id', 'cmd_scorecard_desc')
  })
  .addStringOption(option =>
    option
      .setName('link')
      .setDescription(t('en', 'cmd_scorecard_link'))
      .setDescriptionLocalizations({
        id: t('id', 'cmd_scorecard_link')
      })
      .setRequired(true)
  );

const miniscorecardCommand = new SlashCommandBuilder()
  .setName('miniscorecard')
  .setDescription(t('en', 'cmd_miniscorecard_desc'))
  .setDescriptionLocalizations({
    id: t('id', 'cmd_miniscorecard_desc')
  })
  .addStringOption(option =>
    option
      .setName('player')
      .setDescription(t('en', 'cmd_miniscorecard_player'))
      .setDescriptionLocalizations({
        id: t('id', 'cmd_miniscorecard_player')
      })
      .setRequired(false)
  )
  .addStringOption(option =>
    option
      .setName('link')
      .setDescription(t('en', 'cmd_miniscorecard_link'))
      .setDescriptionLocalizations({
        id: t('id', 'cmd_miniscorecard_link')
      })
      .setRequired(false)
  )
  .addIntegerOption(option =>
    option
      .setName('top')
      .setDescription(t('en', 'cmd_miniscorecard_top'))
      .setDescriptionLocalizations({
        id: t('id', 'cmd_miniscorecard_top')
      })
      .setMinValue(1)
      .setMaxValue(100)
      .setRequired(false)
  );

const profileCommand = new SlashCommandBuilder()
  .setName('profile')
  .setDescription(t('en', 'cmd_profile_desc'))
  .setDescriptionLocalizations({
    id: t('id', 'cmd_profile_desc')
  })
  .addStringOption(option =>
    option
      .setName('player')
      .setDescription(t('en', 'cmd_profile_player'))
      .setDescriptionLocalizations({
        id: t('id', 'cmd_profile_player')
      })
      .setRequired(false)
  );

const pcardCommand = new SlashCommandBuilder()
  .setName('pcard')
  .setDescription(t('en', 'cmd_profile_desc'))
  .setDescriptionLocalizations({
    id: t('id', 'cmd_profile_desc')
  })
  .addStringOption(option =>
    option
      .setName('player')
      .setDescription(t('en', 'cmd_profile_player'))
      .setDescriptionLocalizations({
        id: t('id', 'cmd_profile_player')
      })
      .setRequired(false)
  );

const compareCommand = new SlashCommandBuilder()
  .setName('compare')
  .setDescription(t('en', 'cmd_compare_desc'))
  .setDescriptionLocalizations({
    id: t('id', 'cmd_compare_desc')
  })
  .addStringOption(option =>
    option
      .setName('beatmap')
      .setDescription(t('en', 'cmd_compare_beatmap'))
      .setDescriptionLocalizations({
        id: t('id', 'cmd_compare_beatmap')
      })
      .setRequired(true)
  )
  .addStringOption(option =>
    option
      .setName('player')
      .setDescription(t('en', 'cmd_compare_player'))
      .setDescriptionLocalizations({
        id: t('id', 'cmd_compare_player')
      })
      .setRequired(false)
  );

const versusCommand = new SlashCommandBuilder()
  .setName('versus')
  .setDescription(t('en', 'cmd_versus_desc'))
  .setDescriptionLocalizations({
    id: t('id', 'cmd_versus_desc')
  })
  .addStringOption(option =>
    option
      .setName('player2')
      .setDescription(t('en', 'cmd_versus_player2'))
      .setDescriptionLocalizations({
        id: t('id', 'cmd_versus_player2')
      })
      .setRequired(true)
  )
  .addStringOption(option =>
    option
      .setName('player1')
      .setDescription(t('en', 'cmd_versus_player1'))
      .setDescriptionLocalizations({
        id: t('id', 'cmd_versus_player1')
      })
      .setRequired(false)
  )
  .addStringOption(option =>
    option
      .setName('beatmap')
      .setDescription(t('en', 'cmd_versus_beatmap'))
      .setDescriptionLocalizations({
        id: t('id', 'cmd_versus_beatmap')
      })
      .setRequired(false)
  );

const vsCommand = new SlashCommandBuilder()
  .setName('vs')
  .setDescription(t('en', 'cmd_versus_desc'))
  .setDescriptionLocalizations({
    id: t('id', 'cmd_versus_desc')
  })
  .addStringOption(option =>
    option
      .setName('player2')
      .setDescription(t('en', 'cmd_versus_player2'))
      .setDescriptionLocalizations({
        id: t('id', 'cmd_versus_player2')
      })
      .setRequired(true)
  )
  .addStringOption(option =>
    option
      .setName('player1')
      .setDescription(t('en', 'cmd_versus_player1'))
      .setDescriptionLocalizations({
        id: t('id', 'cmd_versus_player1')
      })
      .setRequired(false)
  )
  .addStringOption(option =>
    option
      .setName('beatmap')
      .setDescription(t('en', 'cmd_versus_beatmap'))
      .setDescriptionLocalizations({
        id: t('id', 'cmd_versus_beatmap')
      })
      .setRequired(false)
  );

const githubCommand = new SlashCommandBuilder()
  .setName('github')
  .setDescription(t('en', 'cmd_github_desc'))
  .setDescriptionLocalizations({
    id: t('id', 'cmd_github_desc')
  });

const aboutCommand = new SlashCommandBuilder()
  .setName('about')
  .setDescription(t('en', 'cmd_about_desc'))
  .setDescriptionLocalizations({
    id: t('id', 'cmd_about_desc')
  });

const helpCommand = new SlashCommandBuilder()
  .setName('help')
  .setDescription(t('en', 'cmd_help_desc'))
  .setDescriptionLocalizations({
    id: t('id', 'cmd_help_desc')
  });

const leaderboardCommand = new SlashCommandBuilder()
  .setName('leaderboard')
  .setDescription(t('en', 'cmd_lb_desc'))
  .setDescriptionLocalizations({
    id: t('id', 'cmd_lb_desc')
  })
  .addStringOption(option =>
    option
      .setName('beatmap')
      .setDescription(t('en', 'cmd_beatmap_input'))
      .setDescriptionLocalizations({
        id: t('id', 'cmd_beatmap_input')
      })
      .setRequired(true)
  )
  .addStringOption(option =>
    option
      .setName('scope')
      .setDescription(t('en', 'cmd_lb_scope'))
      .setDescriptionLocalizations({
        id: t('id', 'cmd_lb_scope')
      })
      .setRequired(false)
      .addChoices(
        { name: t('en', 'choice_lb_scope_global'), name_localizations: { id: t('id', 'choice_lb_scope_global') }, value: 'global' },
        { name: t('en', 'choice_lb_scope_server'), name_localizations: { id: t('id', 'choice_lb_scope_server') }, value: 'server' }
      )
  )
  .addStringOption(option =>
    option
      .setName('mods')
      .setDescription(t('en', 'cmd_lb_mods'))
      .setDescriptionLocalizations({
        id: t('id', 'cmd_lb_mods')
      })
      .setRequired(false)
  )
  .addStringOption(option =>
    option
      .setName('sort')
      .setDescription(t('en', 'cmd_lb_sort'))
      .setDescriptionLocalizations({
        id: t('id', 'cmd_lb_sort')
      })
      .setRequired(false)
      .addChoices(
        { name: t('en', 'choice_lb_sort_score'), name_localizations: { id: t('id', 'choice_lb_sort_score') }, value: 'score' },
        { name: t('en', 'choice_lb_sort_pp'), name_localizations: { id: t('id', 'choice_lb_sort_pp') }, value: 'pp' },
        { name: t('en', 'choice_lb_sort_acc'), name_localizations: { id: t('id', 'choice_lb_sort_acc') }, value: 'acc' },
        { name: t('en', 'choice_lb_sort_combo'), name_localizations: { id: t('id', 'choice_lb_sort_combo') }, value: 'combo' },
        { name: t('en', 'choice_lb_sort_miss'), name_localizations: { id: t('id', 'choice_lb_sort_miss') }, value: 'miss' }
      )
  )
  .addBooleanOption(option =>
    option
      .setName('fc')
      .setDescription(t('en', 'cmd_lb_fc'))
      .setDescriptionLocalizations({
        id: t('id', 'cmd_lb_fc')
      })
      .setRequired(false)
  )
  .addStringOption(option =>
    option
      .setName('mode')
      .setDescription(t('en', 'cmd_lb_mode'))
      .setDescriptionLocalizations({
        id: t('id', 'cmd_lb_mode')
      })
      .setRequired(false)
      .addChoices(
        { name: 'osu!standard', value: 'osu' },
        { name: 'osu!taiko', value: 'taiko' },
        { name: 'osu!catch', value: 'fruits' },
        { name: 'osu!mania', value: 'mania' }
      )
  );

const servertopCommand = new SlashCommandBuilder()
  .setName('servertop')
  .setDescription(t('en', 'cmd_servertop_desc'))
  .setDescriptionLocalizations({
    id: t('id', 'cmd_servertop_desc')
  })
  .addStringOption(option =>
    option
      .setName('sort')
      .setDescription(t('en', 'cmd_servertop_sort'))
      .setDescriptionLocalizations({
        id: t('id', 'cmd_servertop_sort')
      })
      .setRequired(false)
      .addChoices(
        { name: t('en', 'choice_servertop_sort_pp'), name_localizations: { id: t('id', 'choice_servertop_sort_pp') }, value: 'pp' },
        { name: t('en', 'choice_servertop_sort_acc'), name_localizations: { id: t('id', 'choice_servertop_sort_acc') }, value: 'acc' },
        { name: t('en', 'choice_servertop_sort_playcount'), name_localizations: { id: t('id', 'choice_servertop_sort_playcount') }, value: 'playcount' },
        { name: t('en', 'choice_servertop_sort_playtime'), name_localizations: { id: t('id', 'choice_servertop_sort_playtime') }, value: 'playtime' }
      )
  )
  .addStringOption(option =>
    option
      .setName('mode')
      .setDescription(t('en', 'cmd_lb_mode'))
      .setDescriptionLocalizations({
        id: t('id', 'cmd_lb_mode')
      })
      .setRequired(false)
      .addChoices(
        { name: 'osu!standard', value: 'osu' },
        { name: 'osu!taiko', value: 'taiko' },
        { name: 'osu!catch', value: 'fruits' },
        { name: 'osu!mania', value: 'mania' }
      )
  );

const trackCommand = new SlashCommandBuilder()
  .setName('track')
  .setDescription(t('en', 'cmd_track_desc'))
  .setDescriptionLocalizations({
    id: t('id', 'cmd_track_desc')
  })
  .addSubcommand(sub =>
    sub
      .setName('setup')
      .setDescription(t('en', 'cmd_track_setup_desc'))
      .setDescriptionLocalizations({
        id: t('id', 'cmd_track_setup_desc')
      })
      .addChannelOption(option =>
        option
          .setName('channel')
          .setDescription(t('en', 'cmd_track_setup_channel'))
          .setDescriptionLocalizations({
            id: t('id', 'cmd_track_setup_channel')
          })
          .addChannelTypes(ChannelType.GuildText)
          .setRequired(false)
      )
  )
  .addSubcommand(sub =>
    sub
      .setName('remove')
      .setDescription(t('en', 'cmd_track_remove_desc'))
      .setDescriptionLocalizations({
        id: t('id', 'cmd_track_remove_desc')
      })
  )
  .addSubcommand(sub =>
    sub
      .setName('status')
      .setDescription(t('en', 'cmd_track_status_desc'))
      .setDescriptionLocalizations({
        id: t('id', 'cmd_track_status_desc')
      })
  );

const trackManager = new TrackManager({
  client,
  osuApi,
  createScoreButtons
});

function createScoreButtons(score, originalInput = null, lang = 'en') {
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

function createBeatmapButtons(beatmap, originalInput = null, lang = 'en') {
  const row = new ActionRowBuilder();
  const setId = beatmap.beatmapset_id || beatmap.beatmapset?.id;
  const beatmapUrl = getCanonicalBeatmapUrl(beatmap, originalInput);

  row.addComponents(
    new ButtonBuilder()
      .setLabel(t(lang, 'btn_open_on_osu'))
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

const STATUS_STATE_FILE = path.join(__dirname, '..', 'data', 'status_state.json');
const DEFAULT_PRESENCE = ';help | osu! Image Generator ✨';
const UPDATE_PRESENCE = '✨ v1.7.0 Updated: Live Gameplay Session Thread Tracker (/track) & Session Summary Cards! | ;help';
const UPDATE_WINDOW_MS = 7 * 24 * 60 * 60 * 1000; // 1 minggu (7 hari)
const MAX_TIMEOUT_MS = 2147483647; // Batas aman 32-bit signed integer untuk setTimeout (~24.8 hari)

function schedulePresenceRevert(client, statusData) {
  const remainingMs = (statusData.activeUntil || 0) - Date.now();
  if (remainingMs <= 0) {
    try {
      client.user.setPresence({
        activities: [{
          name: 'custom',
          type: ActivityType.Custom,
          state: statusData.defaultStatus || DEFAULT_PRESENCE
        }],
        status: 'online'
      });
      console.log(`🔄 7-Day update status window selesai. Status bot kembali ke default: "${statusData.defaultStatus || DEFAULT_PRESENCE}"\n`);
      statusData.activeUntil = null;
      fs.writeFileSync(STATUS_STATE_FILE, JSON.stringify(statusData, null, 2), 'utf-8');
    } catch (err) {
      console.error('Failed to revert bot presence:', err.message);
    }
    return;
  }

  const delay = Math.min(remainingMs, MAX_TIMEOUT_MS);
  setTimeout(() => schedulePresenceRevert(client, statusData), delay);
}

function setupBotPresence(client) {
  let statusData = null;
  try {
    if (fs.existsSync(STATUS_STATE_FILE)) {
      statusData = JSON.parse(fs.readFileSync(STATUS_STATE_FILE, 'utf-8'));
    }
  } catch (_) { }

  // Inisialisasi jendela update status 1 minggu (7 hari) jika belum ada, sudah usang, atau status update berubah
  if (!statusData || !statusData.activeUntil || statusData.updateStatus !== UPDATE_PRESENCE) {
    statusData = {
      activeUntil: Date.now() + UPDATE_WINDOW_MS, // 7 hari dari sekarang
      updateStatus: UPDATE_PRESENCE,
      defaultStatus: DEFAULT_PRESENCE
    };
    try {
      const dataDir = path.dirname(STATUS_STATE_FILE);
      if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });
      fs.writeFileSync(STATUS_STATE_FILE, JSON.stringify(statusData, null, 2), 'utf-8');
    } catch (_) { }
  }

  const now = Date.now();
  if (statusData.activeUntil && now < statusData.activeUntil) {
    const remainingMs = statusData.activeUntil - now;
    const remainingDays = (remainingMs / (1000 * 60 * 60 * 24)).toFixed(1);

    try {
      client.user.setPresence({
        activities: [{
          name: 'custom',
          type: ActivityType.Custom,
          state: statusData.updateStatus || UPDATE_PRESENCE
        }],
        status: 'online'
      });
      console.log(`✨ Bot presence set to UPDATE STATUS: "${statusData.updateStatus || UPDATE_PRESENCE}" (Aktif selama ~${remainingDays} hari ke depan)\n`);
    } catch (err) {
      console.error('Failed to set bot presence:', err.message);
    }

    // Jadwalkan pengembalian otomatis ke default status setelah 1 minggu selesai
    schedulePresenceRevert(client, statusData);
  } else {
    try {
      client.user.setPresence({
        activities: [{
          name: 'custom',
          type: ActivityType.Custom,
          state: statusData?.defaultStatus || DEFAULT_PRESENCE
        }],
        status: 'online'
      });
      console.log(`✨ Bot presence set to default: "${statusData?.defaultStatus || DEFAULT_PRESENCE}"\n`);
    } catch (err) {
      console.error('Failed to set bot presence:', err.message);
    }
  }
}

client.once(Events.ClientReady, async () => {
  console.log(`\n===========================================`);
  console.log(`✨ Bot Online as: ${client.user.tag}`);
  console.log(`🎮 osu! Client ID: ${OSU_CLIENT_ID}`);
  console.log(`===========================================\n`);

  // Atur status profil bot (mendukung 12 jam update status kemudian kembali ke default)
  setupBotPresence(client);

  // Start Live Gameplay Session Thread Tracker scheduler
  trackManager.start();

  // Register Global Slash Commands
  try {
    console.log('Registering Slash Commands (/link, /unlink, /language, /recent, /recentlist, /top, /leaderboard, /servertop, /track, /beatmap, /showcase, /scorecard, /miniscorecard, /profile, /pcard, /compare, /versus, /vs, /github, /about, /help)...');
    await client.application.commands.set([
      linkCommand,
      unlinkCommand,
      languageCommand,
      recentCommand,
      recentlistCommand,
      topCommand,
      leaderboardCommand,
      servertopCommand,
      trackCommand,
      beatmapCommand,
      showcaseCommand,
      scorecardCommand,
      miniscorecardCommand,
      profileCommand,
      pcardCommand,
      compareCommand,
      versusCommand,
      vsCommand,
      githubCommand,
      aboutCommand,
      helpCommand
    ]);
    console.log('✅ All Slash Commands registered successfully!\n');
  } catch (err) {
    console.error('Failed to register slash commands:', err.message);
  }
});

client.on(Events.ThreadDelete, thread => {
  trackManager.handleThreadDelete(thread);
});

// Handle Interactions (Slash Commands & Buttons)
client.on(Events.InteractionCreate, async interaction => {
  if (interaction.guildId && interaction.user?.id) {
    recordUserGuild(interaction.user.id, interaction.guildId);
  }

  // Handle User Select Menus (Live Session Tracker private thread friend picker)
  if (interaction.isUserSelectMenu()) {
    if (interaction.customId.startsWith(TRACK_CFG_PREFIX)) {
      try {
        return await trackManager.handleSelectMenuInteraction(interaction);
      } catch (err) {
        console.error('Error handling track select menu interaction:', err.message);
      }
      return;
    }
  }

  // Handle Interactive Buttons
  if (interaction.isButton()) {
    if (interaction.customId === 'set_lang_en' || interaction.customId === 'set_lang_id') {
      const chosenLang = interaction.customId === 'set_lang_id' ? 'id' : 'en';
      setUserLanguage(interaction.user.id, chosenLang);
      const confirmText = t(chosenLang, chosenLang === 'id' ? 'lang_changed_id' : 'lang_changed_en');
      return interaction.update({
        content: confirmText,
        embeds: [],
        components: []
      });
    }

    // Live Gameplay Session Thread Tracker Buttons (Hub presets, Thread controls & Thread settings)
    if (
      interaction.customId.startsWith(TRACK_START_PREFIX) ||
      interaction.customId.startsWith(TRACK_CTRL_PREFIX) ||
      interaction.customId.startsWith(TRACK_CFG_PREFIX)
    ) {
      try {
        return await trackManager.handleButtonInteraction(interaction);
      } catch (err) {
        console.error('Error handling track button interaction:', err.message);
      }
      return;
    }

    // Help Interactive Quick-Jump Navigation Buttons (;help <-> ;lb help <-> ;rl help)
    if (interaction.customId.startsWith(HELP_NAV_PREFIX)) {
      const btnLang = getUserLanguage(interaction.user.id);
      const payload = resolveHelpNavPayload(interaction.customId, btnLang);
      if (!payload) return;
      try {
        return await interaction.update(payload);
      } catch (err) {
        if (err.code === 50013 || err.message?.includes('Missing Permissions')) {
          const fallbackText = resolveHelpNavPlainText(interaction.customId, btnLang);
          if (fallbackText) {
            return await interaction.reply({ content: fallbackText, ephemeral: true }).catch(() => { });
          }
        }
        console.error('Error updating Help navigation button:', err.message);
      }
      return;
    }

    // Beatmap Leaderboard Interactive Toggle / Pagination Buttons
    if (interaction.customId.startsWith('lb|') && !interaction.customId.startsWith('lb|noop|')) {
      const btnLang = getUserLanguage(interaction.user.id);
      const decoded = decodeBeatmapLbCustomId(interaction.customId);
      if (!decoded) return;

      if (decoded.scope === 'server' && !interaction.guild) {
        return interaction.reply({
          content: t(btnLang, 'lb_server_only'),
          ephemeral: true
        });
      }

      try {
        await interaction.deferUpdate();
        const lbOpts = {
          scope: decoded.scope,
          mods: decoded.mods,
          modsExact: decoded.modsExact,
          fc: decoded.fc,
          sort: decoded.sort,
          mode: decoded.mode,
          page: decoded.page
        };

        const lbData = await fetchBeatmapLeaderboardData({
          osuApi,
          beatmapId: decoded.beatmapId,
          scope: decoded.scope,
          guild: interaction.guild,
          callerDiscordId: interaction.user.id,
          opts: lbOpts
        });

        const filterTags = formatLeaderboardFilterTags(lbOpts, btnLang);
        const imgBuf = await generateBeatmapLeaderboardCard(lbData.beatmap, lbData.pageScores, {
          lang: btnLang,
          scope: lbData.scope,
          guildName: interaction.guild?.name || t(btnLang, 'default_server_name'),
          filterTags,
          currentPage: lbData.currentPage,
          totalPages: lbData.totalPages,
          totalCount: lbData.totalCount,
          mode: lbData.mode,
          mods: lbOpts.mods,
          callerOsuId: lbData.callerOsuId,
          callerEntry: lbData.callerEntry
        });

        const attachment = new AttachmentBuilder(imgBuf, {
          name: `leaderboard_${lbData.scope}_bm${lbData.beatmap.id}_p${lbData.currentPage}.png`
        });
        const components = createBeatmapLeaderboardComponents({
          beatmap: lbData.beatmap,
          scope: lbData.scope,
          currentPage: lbData.currentPage,
          totalPages: lbData.totalPages,
          opts: lbOpts,
          inGuild: Boolean(interaction.guild),
          lang: btnLang
        });

        return interaction.editReply({
          content: '',
          files: [attachment],
          embeds: [],
          components
        });
      } catch (err) {
        console.error('Error updating Beatmap Leaderboard button:', err.message);
      }
      return;
    }

    // Server Overall PP Leaderboard Pagination Buttons
    if (interaction.customId.startsWith('slbpp|') && !interaction.customId.startsWith('slbpp|noop|')) {
      const btnLang = getUserLanguage(interaction.user.id);
      const decoded = decodeServerPpCustomId(interaction.customId);
      if (!decoded || !interaction.guild) return;

      try {
        await interaction.deferUpdate();
        const ppOpts = {
          scope: 'server_pp',
          sort: decoded.sort,
          mode: decoded.mode,
          page: decoded.page
        };

        const ppData = await fetchServerPpLeaderboardData({
          osuApi,
          guild: interaction.guild,
          callerDiscordId: interaction.user.id,
          opts: ppOpts
        });

        const filterTags = formatLeaderboardFilterTags(ppOpts, btnLang);
        const guildInfo = {
          name: interaction.guild.name,
          iconUrl: interaction.guild.iconURL({ extension: 'png', size: 256 }),
          bannerUrl: interaction.guild.bannerURL({ extension: 'png', size: 1024 })
        };

        const imgBuf = await generateServerPpLeaderboardCard(guildInfo, ppData.pageUsers, {
          lang: btnLang,
          filterTags,
          currentPage: ppData.currentPage,
          totalPages: ppData.totalPages,
          totalCount: ppData.totalCount,
          mode: ppData.mode,
          callerOsuId: ppData.callerOsuId,
          callerEntry: ppData.callerEntry
        });

        const attachment = new AttachmentBuilder(imgBuf, {
          name: `servertop_${interaction.guild.id}_p${ppData.currentPage}.png`
        });
        const components = createServerPpLeaderboardComponents({
          currentPage: ppData.currentPage,
          totalPages: ppData.totalPages,
          sort: ppData.sort,
          mode: ppData.mode
        });

        return interaction.editReply({
          content: '',
          files: [attachment],
          embeds: [createServerTopCalloutEmbed(btnLang)],
          components
        });
      } catch (err) {
        console.error('Error updating Server PP Leaderboard button:', err.message);
      }
      return;
    }
  }

  if (!interaction.isChatInputCommand()) return;

  const lang = getUserLanguage(interaction.user.id);

  // 0. Command /language
  if (interaction.commandName === 'language') {
    const directSet = interaction.options.getString('set');
    if (directSet) {
      setUserLanguage(interaction.user.id, directSet);
      return interaction.reply({
        content: t(directSet, directSet === 'id' ? 'lang_changed_id' : 'lang_changed_en'),
        ephemeral: true
      });
    }

    const currentLang = getUserLanguage(interaction.user.id);
    const currentLangLabel = t(currentLang, currentLang === 'id' ? 'lang_btn_id' : 'lang_btn_en');

    const embed = new EmbedBuilder()
      .setColor('#38bdf8')
      .setTitle(t(currentLang, 'lang_embed_title'))
      .setDescription(t(currentLang, 'lang_embed_desc', { currentLang: currentLangLabel }))
      .setThumbnail('https://assets.ppy.sh/wiki/images/shared/osu-logo.png');

    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId('set_lang_en')
        .setLabel(t(currentLang, 'lang_btn_en'))
        .setStyle(currentLang === 'en' ? ButtonStyle.Success : ButtonStyle.Secondary),
      new ButtonBuilder()
        .setCustomId('set_lang_id')
        .setLabel(t(currentLang, 'lang_btn_id'))
        .setStyle(currentLang === 'id' ? ButtonStyle.Success : ButtonStyle.Secondary)
    );

    return interaction.reply({
      embeds: [embed],
      components: [row],
      ephemeral: true
    });
  }

  // 1. Command /link
  if (interaction.commandName === 'link') {
    const username = interaction.options.getString('username');
    await interaction.deferReply({ ephemeral: true });

    try {
      const user = await osuApi.getUser(username);
      linkUser(interaction.user.id, user.id, user.username, interaction.guildId);
      if (interaction.guildId) invalidateGuildMemberCache(interaction.guildId);
      const rankStr = user.statistics?.global_rank
        ? t(lang, 'link_rank_suffix', { rank: user.statistics.global_rank.toLocaleString() })
        : '';

      await interaction.editReply({
        content: t(lang, 'link_success', { username: user.username, rank: rankStr })
      });
    } catch (err) {
      await interaction.editReply({
        content: t(lang, 'link_error', { message: formatError(lang, err) })
      });
    }
    return;
  }

  // 2. Command /unlink
  if (interaction.commandName === 'unlink') {
    const success = unlinkUser(interaction.user.id);
    if (success && interaction.guildId) {
      invalidateGuildMemberCache(interaction.guildId);
    }
    if (success) {
      return interaction.reply({
        content: t(lang, 'unlink_success'),
        ephemeral: true
      });
    } else {
      return interaction.reply({
        content: t(lang, 'unlink_not_linked'),
        ephemeral: true
      });
    }
  }

  // 3. Command /recent (Score Card Generator)
  if (interaction.commandName === 'recent') {
    let targetPlayer = interaction.options.getString('player');

    if (!targetPlayer) {
      const linked = getLinkedUser(interaction.user.id);
      if (!linked) {
        return interaction.reply({
          content: t(lang, 'recent_not_linked'),
          ephemeral: true
        });
      }
      targetPlayer = linked.osuUsername;
    }

    await interaction.deferReply();

    try {
      const user = await osuApi.getUser(targetPlayer);
      const scores = await osuApi.getUserRecentScore(user.id, 1, 1);

      if (!scores || scores.length === 0) {
        return interaction.editReply({
          content: t(lang, 'recent_no_scores', { username: user.username })
        });
      }

      const score = scores[0];
      await osuApi.enrichScoreWithBeatmapAndMods(score);
      const imageBuffer = await generateScoreCard(score, user, { lang });
      const attachment = new AttachmentBuilder(imageBuffer, { name: `recent_${user.username}_bm${score.beatmap?.id || ''}_${score.id || 'score'}.png` });

      const row = createScoreButtons(score, null, lang);

      await interaction.editReply({
        files: [attachment],
        components: [row]
      });
    } catch (err) {
      console.error('Error in /recent command:', err);
      await interaction.editReply({
        content: t(lang, 'recent_error', { message: formatError(lang, err) })
      });
    }
    return;
  }

  // 3a-2. Command /recentlist (Recent Plays List Generator - up to 15)
  if (interaction.commandName === 'recentlist') {
    let targetPlayer = interaction.options.getString('player');
    const rlOpts = normalizeRecentListOptions({
      player: targetPlayer,
      count: interaction.options.getInteger('count') || 15,
      pass: interaction.options.getBoolean('pass'),
      fc: interaction.options.getBoolean('fc'),
      choke: interaction.options.getBoolean('choke'),
      ranked: interaction.options.getBoolean('ranked'),
      sort: interaction.options.getString('sort') || 'recent',
      mods: interaction.options.getString('mods'),
      grade: interaction.options.getString('grade'),
      mode: interaction.options.getString('mode')
    });

    if (!targetPlayer) {
      const linked = getLinkedUser(interaction.user.id);
      if (!linked) {
        return interaction.reply({
          content: t(lang, 'recent_not_linked'),
          ephemeral: true
        });
      }
      targetPlayer = linked.osuUsername;
    }

    await interaction.deferReply();

    try {
      const user = await osuApi.getUser(targetPlayer, rlOpts.mode || 'osu');
      const { rawCount, scores } = await fetchFilteredRecentScores(osuApi, user.id, rlOpts);
      const filterTags = formatFilterSummaryTags(rlOpts, lang);

      if (rawCount === 0) {
        return interaction.editReply({
          content: t(lang, 'recent_no_scores', { username: user.username })
        });
      }

      if (!scores || scores.length === 0) {
        return interaction.editReply({
          content: t(lang, 'recent_no_filtered_scores', {
            username: user.username,
            filters: filterTags.join(', ') || 'filter'
          })
        });
      }

      const imageBuffer = await generateRecentListCard(user, scores, {
        lang,
        filterTags,
        mode: rlOpts.mode
      });
      const attachment = new AttachmentBuilder(imageBuffer, { name: `recentlist_${user.username}.png` });

      const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setLabel(t(lang, 'btn_open_profile'))
          .setStyle(ButtonStyle.Link)
          .setURL(`https://osu.ppy.sh/users/${user.id}`)
      );

      await interaction.editReply({
        files: [attachment],
        components: [row]
      });
    } catch (err) {
      console.error('Error in /recentlist command:', err);
      await interaction.editReply({
        content: t(lang, 'recent_error', { message: formatError(lang, err) })
      });
    }
    return;
  }

  // 3b. Command /top (Top Best Plays List Generator)
  if (interaction.commandName === 'top') {
    let targetPlayer = interaction.options.getString('player');
    const count = interaction.options.getInteger('count') || 10;

    if (!targetPlayer) {
      const linked = getLinkedUser(interaction.user.id);
      if (!linked) {
        return interaction.reply({
          content: t(lang, 'top_not_linked'),
          ephemeral: true
        });
      }
      targetPlayer = linked.osuUsername;
    }

    await interaction.deferReply();

    try {
      const user = await osuApi.getUser(targetPlayer);
      const scores = await osuApi.getUserBestScore(user.id, count);

      if (!scores || scores.length === 0) {
        return interaction.editReply({
          content: t(lang, 'top_no_scores', { username: user.username })
        });
      }

      // Enrich scores with beatmap data & ifFc calculations
      for (const score of scores) {
        await osuApi.enrichScoreWithBeatmapAndMods(score);
      }

      const imageBuffer = await generateTopPlaysCard(user, scores, { lang });
      const attachment = new AttachmentBuilder(imageBuffer, { name: `top_${user.username}.png` });

      // Profile Button
      const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setLabel(t(lang, 'btn_open_profile'))
          .setStyle(ButtonStyle.Link)
          .setURL(`https://osu.ppy.sh/users/${user.id}`)
      );

      await interaction.editReply({
        files: [attachment],
        components: [row]
      });
    } catch (err) {
      console.error('Error in /top command:', err);
      await interaction.editReply({
        content: t(lang, 'top_error', { message: formatError(lang, err) })
      });
    }
    return;
  }

  // 4. Command /beatmap & /showcase
  if (interaction.commandName === 'beatmap' || interaction.commandName === 'showcase') {
    const isShowcase = interaction.commandName === 'showcase';
    const input = interaction.options.getString('link') || interaction.options.getString('input');
    const modsInput = interaction.options.getString('mods') || null;
    let playerName = interaction.options.getString('player') || null;

    // If showcase and no player provided, check if user is linked
    if (isShowcase && !playerName) {
      const linked = getLinkedUser(interaction.user.id);
      if (linked) {
        playerName = linked.osuUsername;
      }
    }

    const parsed = parseBeatmapInput(input);

    if (!parsed) {
      return interaction.reply({
        content: t(lang, 'beatmap_invalid_input'),
        ephemeral: true
      });
    }

    await interaction.deferReply();

    try {
      const beatmap = await osuApi.resolveBeatmap(parsed);
      const cleanMods = parseMods(modsInput);

      if (cleanMods.length > 0 && beatmap.id) {
        try {
          const attrs = await osuApi.getBeatmapAttributes(beatmap.id, cleanMods, beatmap.mode);
          if (attrs?.star_rating) {
            beatmap.modded_difficulty_rating = attrs.star_rating;
          }
        } catch (_) { }
      }

      const imageBuffer = await generateBeatmapCard(beatmap, {
        showcase: isShowcase,
        player: playerName,
        mods: cleanMods,
        lang
      });
      const attachment = new AttachmentBuilder(imageBuffer, { name: `${isShowcase ? 'showcase' : 'beatmap'}_${beatmap.id}.png` });

      const row = createBeatmapButtons(beatmap, input, lang);

      await interaction.editReply({
        files: [attachment],
        components: [row]
      });
    } catch (err) {
      console.error(`Error in /${interaction.commandName} command:`, err);
      await interaction.editReply({
        content: t(lang, 'beatmap_error', { message: formatError(lang, err) })
      });
    }
    return;
  }

  // 5. Command /scorecard
  if (interaction.commandName === 'scorecard') {
    const input = interaction.options.getString('link') || interaction.options.getString('input');
    const parsedScore = parseScoreInput(input);

    if (!parsedScore) {
      return interaction.reply({
        content: t(lang, 'scorecard_invalid_input'),
        ephemeral: true
      });
    }

    const scoreId = typeof parsedScore === 'object' ? parsedScore.id : parsedScore;
    const scoreMode = typeof parsedScore === 'object' ? parsedScore.mode : null;

    await interaction.deferReply();

    try {
      const score = await osuApi.getScore(scoreId, scoreMode);
      await osuApi.enrichScoreWithBeatmapAndMods(score);
      const user = score.user || (score.user_id ? await osuApi.getUser(score.user_id) : {});
      const imageBuffer = await generateScoreCard(score, user, { lang });
      const attachment = new AttachmentBuilder(imageBuffer, { name: `score_${score.id}_bm${score.beatmap?.id || ''}.png` });

      const row = createScoreButtons(score, input, lang);

      await interaction.editReply({
        files: [attachment],
        components: [row]
      });
    } catch (err) {
      console.error('Error in /scorecard command:', err);
      await interaction.editReply({
        content: t(lang, 'scorecard_error', { message: formatError(lang, err) })
      });
    }
    return;
  }

  // 6. Command /miniscorecard (Compact Score Card Generator)
  if (interaction.commandName === 'miniscorecard') {
    const linkInput = interaction.options.getString('link');
    const topIndex = interaction.options.getInteger('top');
    let targetPlayer = interaction.options.getString('player');

    // Case 1: Specific Score Link / ID provided
    if (linkInput) {
      const parsedScore = parseScoreInput(linkInput);
      if (!parsedScore) {
        return interaction.reply({
          content: t(lang, 'scorecard_invalid_input'),
          ephemeral: true
        });
      }

      const scoreId = typeof parsedScore === 'object' ? parsedScore.id : parsedScore;
      const scoreMode = typeof parsedScore === 'object' ? parsedScore.mode : null;

      await interaction.deferReply();

      try {
        const score = await osuApi.getScore(scoreId, scoreMode);
        await osuApi.enrichScoreWithBeatmapAndMods(score);
        const user = score.user || (score.user_id ? await osuApi.getUser(score.user_id) : {});

        // Check if this score is in user's top 100 plays
        let topRank = null;
        if (user && user.id) {
          try {
            const topScores = await osuApi.getUserBestScore(user.id, 100);
            if (topScores && topScores.length > 0) {
              const matchIdx = topScores.findIndex(s => String(s.id) === String(score.id));
              if (matchIdx !== -1) {
                topRank = matchIdx + 1;
              }
            }
          } catch (_) { }
        }

        const imageBuffer = await generateMiniScoreCard(score, user, { lang, topRank });
        const attachment = new AttachmentBuilder(imageBuffer, { name: `miniscore_${score.id}_bm${score.beatmap?.id || ''}.png` });
        const row = createScoreButtons(score, linkInput, lang);

        await interaction.editReply({
          files: [attachment],
          components: [row]
        });
      } catch (err) {
        console.error('Error in /miniscorecard command (by link):', err);
        await interaction.editReply({
          content: t(lang, 'scorecard_error', { message: formatError(lang, err) })
        });
      }
      return;
    }

    // If neither link nor player specified, check linked user
    if (!targetPlayer) {
      const linked = getLinkedUser(interaction.user.id);
      if (!linked) {
        return interaction.reply({
          content: t(lang, 'recent_not_linked'),
          ephemeral: true
        });
      }
      targetPlayer = linked.osuUsername;
    }

    await interaction.deferReply();

    try {
      const user = await osuApi.getUser(targetPlayer);

      // Case 2: Specific Top Play requested
      if (topIndex != null && topIndex >= 1) {
        const scores = await osuApi.getUserBestScore(user.id, topIndex);
        if (!scores || scores.length < topIndex) {
          return interaction.editReply({
            content: t(lang, 'top_no_scores', { username: user.username })
          });
        }

        const score = scores[topIndex - 1];
        score.topRank = topIndex;
        await osuApi.enrichScoreWithBeatmapAndMods(score);

        const imageBuffer = await generateMiniScoreCard(score, user, { lang, topRank: topIndex });
        const attachment = new AttachmentBuilder(imageBuffer, { name: `miniscore_${user.username}_top${topIndex}_bm${score.beatmap?.id || ''}.png` });
        const row = createScoreButtons(score, null, lang);

        return interaction.editReply({
          files: [attachment],
          components: [row]
        });
      }

      // Case 3: Recent Score (Default)
      const scores = await osuApi.getUserRecentScore(user.id, 1, 1);
      if (!scores || scores.length === 0) {
        return interaction.editReply({
          content: t(lang, 'recent_no_scores', { username: user.username })
        });
      }

      const score = scores[0];
      await osuApi.enrichScoreWithBeatmapAndMods(score);

      // Check if this recent score is in user's top 100 plays
      let topRank = null;
      try {
        const topScores = await osuApi.getUserBestScore(user.id, 100);
        if (topScores && topScores.length > 0) {
          const matchIdx = topScores.findIndex(s => String(s.id) === String(score.id));
          if (matchIdx !== -1) {
            topRank = matchIdx + 1;
          }
        }
      } catch (_) { }

      const imageBuffer = await generateMiniScoreCard(score, user, { lang, topRank });
      const attachment = new AttachmentBuilder(imageBuffer, { name: `miniscore_${user.username}_bm${score.beatmap?.id || ''}_${score.id || 'recent'}.png` });
      const row = createScoreButtons(score, null, lang);

      await interaction.editReply({
        files: [attachment],
        components: [row]
      });
    } catch (err) {
      console.error('Error in /miniscorecard command:', err);
      await interaction.editReply({
        content: t(lang, 'recent_error', { message: formatError(lang, err) })
      });
    }
    return;
  }

  // 10. Handle /profile or /pcard command
  if (interaction.commandName === 'profile' || interaction.commandName === 'pcard') {
    let targetPlayer = interaction.options.getString('player');

    if (!targetPlayer) {
      const linked = getLinkedUser(interaction.user.id);
      if (!linked) {
        return interaction.reply({
          content: t(lang, 'profile_not_linked'),
          ephemeral: true
        });
      }
      targetPlayer = linked.osuUsername;
    }

    await interaction.deferReply();

    try {
      const user = await osuApi.getUser(targetPlayer);
      const topScores = await osuApi.getUserBestScore(user.id, 25).catch(() => []);

      const imageBuffer = await generateProfileCard(user, topScores, { lang });
      const attachment = new AttachmentBuilder(imageBuffer, { name: `profile_${user.username}.png` });
      const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setLabel(t(lang, 'btn_open_profile'))
          .setStyle(ButtonStyle.Link)
          .setURL(`https://osu.ppy.sh/users/${user.id}`)
      );

      return interaction.editReply({
        files: [attachment],
        components: [row]
      });
    } catch (err) {
      console.error('Error in /profile command:', err);
      return interaction.editReply({
        content: t(lang, 'profile_error', { message: formatError(lang, err) })
      });
    }
  }

  // 11. Handle /compare command
  if (interaction.commandName === 'compare') {
    const beatmapInput = interaction.options.getString('beatmap');
    let targetPlayer = interaction.options.getString('player');

    const parsedBm = parseBeatmapInput(beatmapInput);
    if (!parsedBm) {
      return interaction.reply({
        content: t(lang, 'beatmap_invalid_input'),
        ephemeral: true
      });
    }

    if (!targetPlayer) {
      const linked = getLinkedUser(interaction.user.id);
      if (!linked) {
        return interaction.reply({
          content: t(lang, 'compare_no_player'),
          ephemeral: true
        });
      }
      targetPlayer = linked.osuUsername;
    }

    await interaction.deferReply();

    try {
      const beatmap = await osuApi.resolveBeatmap(parsedBm);
      if (!beatmap?.id) {
        return interaction.editReply({
          content: t(lang, 'beatmap_error', { message: t(lang, 'beatmap_not_found') })
        });
      }

      const user = await osuApi.getUser(targetPlayer);
      const score = await osuApi.getUserBeatmapScore(beatmap.id, user.id);

      if (!score) {
        const mapTitle = `${beatmap.beatmapset?.title || beatmap.title} [${beatmap.version}]`;
        return interaction.editReply({
          content: t(lang, 'compare_no_score', {
            username: user.username,
            beatmap: mapTitle
          })
        });
      }

      score.user = user;
      score.beatmap = beatmap;
      await osuApi.enrichScoreWithBeatmapAndMods(score);

      const imageBuffer = await generateScoreCard(score, user, { lang });
      const attachment = new AttachmentBuilder(imageBuffer, { name: `compare_${user.username}_bm${beatmap.id}_${score.id || 'score'}.png` });
      const row = createScoreButtons(score, null, lang);

      return interaction.editReply({
        files: [attachment],
        components: [row]
      });
    } catch (err) {
      console.error('Error in /compare command:', err);
      return interaction.editReply({
        content: t(lang, 'compare_error', { message: formatError(lang, err) })
      });
    }
  }

  // 12. Handle /versus or /vs command
  if (interaction.commandName === 'versus' || interaction.commandName === 'vs') {
    const p2Name = interaction.options.getString('player2');
    let p1Name = interaction.options.getString('player1');
    const beatmapInput = interaction.options.getString('beatmap');

    if (!p1Name) {
      const linked = getLinkedUser(interaction.user.id);
      if (!linked) {
        return interaction.reply({
          content: t(lang, 'versus_no_players'),
          ephemeral: true
        });
      }
      p1Name = linked.osuUsername;
    }

    await interaction.deferReply();

    try {
      const [u1, u2] = await Promise.all([
        osuApi.getUser(p1Name),
        osuApi.getUser(p2Name)
      ]);

      const [topScores1, topScores2] = await Promise.all([
        osuApi.getUserBestScore(u1.id, 25).catch(() => []),
        osuApi.getUserBestScore(u2.id, 25).catch(() => [])
      ]);

      if (u1.id === u2.id) {
        return interaction.editReply({
          content: t(lang, 'versus_same_player')
        });
      }

      let beatmap = null;
      if (beatmapInput) {
        const parsedBm = parseBeatmapInput(beatmapInput);
        if (parsedBm) {
          beatmap = await osuApi.resolveBeatmap(parsedBm).catch(() => null);
        }
      }

      if (beatmap && beatmap.id) {
        const [sc1, sc2] = await Promise.all([
          osuApi.getUserBeatmapScore(beatmap.id, u1.id).catch(() => null),
          osuApi.getUserBeatmapScore(beatmap.id, u2.id).catch(() => null)
        ]);

        if (!sc1 && !sc2) {
          const mapTitle = `${beatmap.beatmapset?.title || beatmap.title} [${beatmap.version}]`;
          return interaction.editReply({
            content: t(lang, 'versus_neither_scores', {
              p1: u1.username,
              p2: u2.username,
              beatmap: mapTitle
            })
          });
        }

        if (sc1) {
          sc1.user = u1;
          sc1.beatmap = beatmap;
          await osuApi.enrichScoreWithBeatmapAndMods(sc1);
        }

        if (sc2) {
          sc2.user = u2;
          sc2.beatmap = beatmap;
          await osuApi.enrichScoreWithBeatmapAndMods(sc2);
        }

        const imageBuffer = await generateVersusCard({
          user1: u1,
          user2: u2,
          score1: sc1,
          score2: sc2,
          beatmap,
          topScores1,
          topScores2
        }, { lang });

        const attachment = new AttachmentBuilder(imageBuffer, { name: `versus_${u1.username}_vs_${u2.username}_bm${beatmap.id}.png` });
        return interaction.editReply({ files: [attachment] });
      }

      // Profile showdown
      const imageBuffer = await generateVersusCard({
        user1: u1,
        user2: u2,
        topScores1,
        topScores2
      }, { lang });

      const attachment = new AttachmentBuilder(imageBuffer, { name: `versus_${u1.username}_vs_${u2.username}.png` });
      return interaction.editReply({ files: [attachment] });
    } catch (err) {
      console.error('Error in /versus command:', err);
      return interaction.editReply({
        content: t(lang, 'versus_error', { message: formatError(lang, err) })
      });
    }
  }

  // 13. Handle /github command
  if (interaction.commandName === 'github') {
    const embed = new EmbedBuilder()
      .setColor('#38bdf8')
      .setAuthor(getBrandAuthor(lang))
      .setTitle(t(lang, 'github_embed_title'))
      .setDescription(t(lang, 'github_embed_desc'))
      .setThumbnail('https://i.imgur.com/WujKXUK.jpeg')
      .setFooter({ text: t(lang, 'github_embed_footer') });

    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setLabel(t(lang, 'btn_view_github'))
        .setStyle(ButtonStyle.Link)
        .setURL('https://github.com/noeltamba/osu-Beatmap-Card-Generator-Discord-Bot')
    );

    return interaction.reply({
      embeds: [embed],
      components: [row]
    });
  }

  // 14. Handle /about command
  if (interaction.commandName === 'about') {
    const aboutData = createAboutMessage(lang, interaction.client.user?.id);
    return interaction.reply(aboutData);
  }

  // 14b. Handle /help command
  if (interaction.commandName === 'help') {
    return interaction.reply(createHelpMessage(lang));
  }

  // 15. Handle /leaderboard command (Global or Discord Server Beatmap Leaderboard)
  if (interaction.commandName === 'leaderboard') {
    const scope = interaction.options.getString('scope') || 'global';
    if (scope === 'server' && !interaction.guild) {
      return interaction.reply({
        content: t(lang, 'lb_server_only'),
        ephemeral: true
      });
    }

    const rawBeatmap = interaction.options.getString('beatmap');
    const parsedBeatmap = parseBeatmapInput(rawBeatmap);
    if (!parsedBeatmap) {
      return interaction.reply({
        content: t(lang, 'beatmap_invalid_input'),
        ephemeral: true
      });
    }

    const rawMods = interaction.options.getString('mods');
    const sort = interaction.options.getString('sort') || 'score';
    const fc = interaction.options.getBoolean('fc');
    const mode = interaction.options.getString('mode');

    const parsedModArgs = rawMods ? parseLeaderboardArgs([`mods=${rawMods}`], scope) : { mods: null, modsExact: false };
    const lbOpts = {
      scope,
      mods: parsedModArgs.mods,
      modsExact: parsedModArgs.modsExact,
      fc: fc ?? null,
      sort,
      mode,
      page: 1
    };

    await interaction.deferReply();

    try {
      const { beatmapId, beatmap: preloadedBm } = await resolveTargetBeatmapId({
        beatmapInput: parsedBeatmap,
        osuApi
      });

      if (!beatmapId) {
        return interaction.editReply({
          content: t(lang, 'lb_no_beatmap')
        });
      }

      const lbData = await fetchBeatmapLeaderboardData({
        osuApi,
        beatmapId,
        preloadedBeatmap: preloadedBm,
        scope,
        guild: interaction.guild,
        callerDiscordId: interaction.user.id,
        opts: lbOpts
      });

      const filterTags = formatLeaderboardFilterTags(lbOpts, lang);
      const imageBuffer = await generateBeatmapLeaderboardCard(lbData.beatmap, lbData.pageScores, {
        lang,
        scope: lbData.scope,
        guildName: interaction.guild?.name || t(lang, 'default_server_name'),
        filterTags,
        currentPage: lbData.currentPage,
        totalPages: lbData.totalPages,
        totalCount: lbData.totalCount,
        mode: lbData.mode,
        mods: lbOpts.mods,
        callerOsuId: lbData.callerOsuId,
        callerEntry: lbData.callerEntry
      });

      const attachment = new AttachmentBuilder(imageBuffer, {
        name: `leaderboard_${lbData.scope}_bm${lbData.beatmap.id}_p${lbData.currentPage}.png`
      });
      const components = createBeatmapLeaderboardComponents({
        beatmap: lbData.beatmap,
        scope: lbData.scope,
        currentPage: lbData.currentPage,
        totalPages: lbData.totalPages,
        opts: lbOpts,
        inGuild: Boolean(interaction.guild),
        originalInput: rawBeatmap,
        lang
      });

      return interaction.editReply({
        files: [attachment],
        components
      });
    } catch (err) {
      console.error('Error in /leaderboard command:', err);
      return interaction.editReply({
        content: t(lang, 'lb_error', { message: formatError(lang, err) })
      });
    }
  }

  // 16. Handle /servertop command (Discord Server Overall PP Leaderboard)
  if (interaction.commandName === 'servertop') {
    if (!interaction.guild) {
      return interaction.reply({
        content: t(lang, 'lb_server_only'),
        ephemeral: true
      });
    }

    const sort = interaction.options.getString('sort') || 'pp';
    const mode = interaction.options.getString('mode') || 'osu';
    const ppOpts = {
      scope: 'server_pp',
      sort,
      mode,
      page: 1
    };

    await interaction.deferReply();

    try {
      const ppData = await fetchServerPpLeaderboardData({
        osuApi,
        guild: interaction.guild,
        callerDiscordId: interaction.user.id,
        opts: ppOpts
      });

      if (ppData.linkedGuildMembersCount === 0) {
        return interaction.editReply({
          content: t(lang, 'lb_server_no_linked')
        });
      }

      const filterTags = formatLeaderboardFilterTags(ppOpts, lang);
      const guildInfo = {
        name: interaction.guild.name,
        iconUrl: interaction.guild.iconURL({ extension: 'png', size: 256 }),
        bannerUrl: interaction.guild.bannerURL({ extension: 'png', size: 1024 })
      };

      const imageBuffer = await generateServerPpLeaderboardCard(guildInfo, ppData.pageUsers, {
        lang,
        filterTags,
        currentPage: ppData.currentPage,
        totalPages: ppData.totalPages,
        totalCount: ppData.totalCount,
        mode: ppData.mode,
        callerOsuId: ppData.callerOsuId,
        callerEntry: ppData.callerEntry
      });

      const attachment = new AttachmentBuilder(imageBuffer, {
        name: `servertop_${interaction.guild.id}_p1.png`
      });
      const components = createServerPpLeaderboardComponents({
        currentPage: ppData.currentPage,
        totalPages: ppData.totalPages,
        sort: ppData.sort,
        mode: ppData.mode
      });

      return interaction.editReply({
        files: [attachment],
        embeds: [createServerTopCalloutEmbed(lang)],
        components
      });
    } catch (err) {
      console.error('Error in /servertop command:', err);
      return interaction.editReply({
        content: t(lang, 'lb_error', { message: formatError(lang, err) })
      });
    }
  }

  // 17. Handle /track command (Live Gameplay Session Thread Tracker)
  if (interaction.commandName === 'track') {
    try {
      return await trackManager.handleTrackCommand(interaction);
    } catch (err) {
      console.error('Error in /track command:', err);
      const replyPayload = {
        content: t(lang, 'track_start_error', { message: formatError(lang, err) }),
        ephemeral: true
      };
      if (interaction.deferred || interaction.replied) {
        return interaction.editReply({ content: replyPayload.content }).catch(() => {});
      }
      return interaction.reply(replyPayload).catch(() => {});
    }
  }
});

// Prefix commands (;) & Auto-detect osu! URLs in chat messages
client.on(Events.MessageCreate, async message => {
  // Auto-clean Discord's "started a thread" system message inside /track hub channels
  if (message.type === MessageType.ThreadCreated) {
    await trackManager.handleHubMessageCreate(message).catch(() => {});
    return;
  }

  if (message.author.bot) return;

  // 0. Check prefix commands starting with ';' (e.g. ;m, ;r, ;rl, ;t, ;b, ;c, ;help)
  if (message.content.startsWith(';')) {
    try {
      const handled = await handlePrefixCommand(message, osuApi);
      if (handled !== false) return;
    } catch (err) {
      console.error(`Error handling prefix command "${message.content}":`, err.message);
      if (err.code === 50013) {
        console.warn(`[Missing Permissions] Bot lacks permissions in channel #${message.channel?.name || message.channelId}. Please ensure 'Send Messages', 'Embed Links', and 'Attach Files' are granted.`);
      }
      return;
    }
  }

  const lang = getUserLanguage(message.author.id);

  // 1. Check osu! score links (e.g. https://osu.ppy.sh/scores/7265198407)
  const scoreUrls = extractAllScoreUrls(message.content);
  if (scoreUrls.length > 0) {
    const targetUrl = scoreUrls[0];
    const parsedScore = parseScoreInput(targetUrl);
    if (!parsedScore) return;

    const scoreId = typeof parsedScore === 'object' ? parsedScore.id : parsedScore;
    const scoreMode = typeof parsedScore === 'object' ? parsedScore.mode : null;

    try {
      await message.channel.sendTyping().catch(() => { });

      const score = await osuApi.getScore(scoreId, scoreMode);
      await osuApi.enrichScoreWithBeatmapAndMods(score);
      const user = score.user || (score.user_id ? await osuApi.getUser(score.user_id) : {});
      const imageBuffer = await generateScoreCard(score, user, { lang });
      const attachment = new AttachmentBuilder(imageBuffer, { name: `score_${score.id}_bm${score.beatmap?.id || ''}.png` });

      const row = createScoreButtons(score, targetUrl, lang);

      await message.reply({
        files: [attachment],
        components: [row]
      });
    } catch (err) {
      console.error(`Error auto-detect score from link ${targetUrl}:`, err.message);
    }
    return;
  }

  // 2. Check osu! beatmap links
  const urls = extractAllOsuUrls(message.content);
  if (urls.length === 0) return;

  const targetUrl = urls[0];
  const parsed = parseBeatmapInput(targetUrl);
  if (!parsed) return;

  const detectedMods = extractModsFromText(message.content);

  try {
    await message.channel.sendTyping().catch(() => { });

    const beatmap = await osuApi.resolveBeatmap(parsed);

    if (detectedMods.length > 0 && beatmap.id) {
      try {
        const attrs = await osuApi.getBeatmapAttributes(beatmap.id, detectedMods, beatmap.mode);
        if (attrs?.star_rating) {
          beatmap.modded_difficulty_rating = attrs.star_rating;
        }
      } catch (_) { }
    }

    const imageBuffer = await generateBeatmapCard(beatmap, { mods: detectedMods, lang });
    const attachment = new AttachmentBuilder(imageBuffer, { name: `beatmap_${beatmap.id}.png` });

    const row = createBeatmapButtons(beatmap, targetUrl, lang);

    await message.reply({
      files: [attachment],
      components: [row]
    });
  } catch (err) {
    console.error(`Error auto-detect beatmap from link ${targetUrl}:`, err.message);
  }
});

// Log In Discord Client
client.login(DISCORD_TOKEN).catch(err => {
  console.error('\n❌ Failed to log in to Discord. Please ensure your DISCORD_TOKEN is valid!');
  console.error(err.message);
});
