const {
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle
} = require('discord.js');
const {
  BOT_VERSION,
  BOT_AVATAR_URL,
  EMBED_COLORS,
  getBrandAuthor
} = require('./aboutEmbed');
const { t } = require('./i18n');

const HELP_NAV_PREFIX = 'help_nav|';

function buildHelpNavRow(activeView, lang = 'en') {
  const row = new ActionRowBuilder();

  if (activeView === 'main') {
    row.addComponents(
      new ButtonBuilder()
        .setCustomId(`${HELP_NAV_PREFIX}lb`)
        .setLabel(t(lang, 'btn_help_lb'))
        .setStyle(ButtonStyle.Secondary)
        .setEmoji('🏆'),
      new ButtonBuilder()
        .setCustomId(`${HELP_NAV_PREFIX}rl`)
        .setLabel(t(lang, 'btn_help_rl'))
        .setStyle(ButtonStyle.Secondary)
        .setEmoji('📋')
    );
  } else if (activeView === 'lb') {
    row.addComponents(
      new ButtonBuilder()
        .setCustomId(`${HELP_NAV_PREFIX}main`)
        .setLabel(t(lang, 'btn_help_overview'))
        .setStyle(ButtonStyle.Primary),
      new ButtonBuilder()
        .setCustomId(`${HELP_NAV_PREFIX}rl`)
        .setLabel(t(lang, 'btn_help_rl'))
        .setStyle(ButtonStyle.Secondary)
        .setEmoji('📋')
    );
  } else if (activeView === 'rl') {
    row.addComponents(
      new ButtonBuilder()
        .setCustomId(`${HELP_NAV_PREFIX}main`)
        .setLabel(t(lang, 'btn_help_overview'))
        .setStyle(ButtonStyle.Primary),
      new ButtonBuilder()
        .setCustomId(`${HELP_NAV_PREFIX}lb`)
        .setLabel(t(lang, 'btn_help_lb'))
        .setStyle(ButtonStyle.Secondary)
        .setEmoji('🏆')
    );
  }

  return row;
}

/**
 * Single-view Help Embed (;help & /help)
 * @param {string} lang - 'en' | 'id'
 * @returns {{ embeds: EmbedBuilder[], components: ActionRowBuilder[] }}
 */
function createHelpMessage(lang = 'en') {
  const embed = new EmbedBuilder()
    .setColor(EMBED_COLORS.help)
    .setAuthor(getBrandAuthor(lang))
    .setTitle(t(lang, 'help_title'))
    .setDescription(t(lang, 'help_desc'))
    .addFields(
      {
        name: t(lang, 'help_field_scores_title'),
        value: t(lang, 'help_field_scores_desc'),
        inline: false
      },
      {
        name: t(lang, 'help_field_lb_title'),
        value: t(lang, 'help_field_lb_desc'),
        inline: false
      },
      {
        name: t(lang, 'help_field_profile_title'),
        value: t(lang, 'help_field_profile_desc'),
        inline: false
      },
      {
        name: t(lang, 'help_field_other_title'),
        value: t(lang, 'help_field_other_desc'),
        inline: false
      }
    )
    .setFooter({
      text: t(lang, 'help_footer', { version: BOT_VERSION }),
      iconURL: BOT_AVATAR_URL
    });

  return {
    embeds: [embed],
    components: [buildHelpNavRow('main', lang)]
  };
}

/**
 * Plain-text fallback for ;help when Embed Links permission is missing
 * @param {string} lang - 'en' | 'id'
 * @returns {string}
 */
function createHelpPlainText(lang = 'en') {
  return (
    `**${t(lang, 'brand_author')} (${BOT_VERSION}) — ${t(lang, 'help_title')}**\n` +
    `${t(lang, 'help_desc')}\n\n` +
    `**${t(lang, 'help_field_scores_title')}**\n${t(lang, 'help_field_scores_desc')}\n\n` +
    `**${t(lang, 'help_field_lb_title')}**\n${t(lang, 'help_field_lb_desc')}\n\n` +
    `**${t(lang, 'help_field_profile_title')}**\n${t(lang, 'help_field_profile_desc')}\n\n` +
    `**${t(lang, 'help_field_other_title')}**\n${t(lang, 'help_field_other_desc')}`
  );
}

/**
 * Leaderboard Command Guide (;lb help / ;slb help)
 * @param {string} lang - 'en' | 'id'
 * @returns {{ embeds: EmbedBuilder[], components: ActionRowBuilder[] }}
 */
function createLbHelpMessage(lang = 'en') {
  const embed = new EmbedBuilder()
    .setColor(EMBED_COLORS.help)
    .setAuthor(getBrandAuthor(lang))
    .setTitle(t(lang, 'lb_help_title'))
    .setDescription(t(lang, 'lb_help_desc'))
    .addFields(
      {
        name: t(lang, 'lb_help_field_scopes_title'),
        value: t(lang, 'lb_help_field_scopes_desc'),
        inline: false
      },
      {
        name: t(lang, 'lb_help_field_filters_title'),
        value: t(lang, 'lb_help_field_filters_desc'),
        inline: true
      },
      {
        name: t(lang, 'lb_help_field_sort_title'),
        value: t(lang, 'lb_help_field_sort_desc'),
        inline: true
      },
      {
        name: t(lang, 'lb_help_field_examples_title'),
        value: t(lang, 'lb_help_field_examples_desc'),
        inline: false
      }
    )
    .setFooter({
      text: t(lang, 'lb_help_footer', { version: BOT_VERSION }),
      iconURL: BOT_AVATAR_URL
    });

  return {
    embeds: [embed],
    components: [buildHelpNavRow('lb', lang)]
  };
}

/**
 * Plain-text fallback for ;lb help when Embed Links permission is missing
 * @param {string} lang - 'en' | 'id'
 * @returns {string}
 */
function createLbHelpPlainText(lang = 'en') {
  return (
    `**${t(lang, 'brand_author')} (${BOT_VERSION}) — ${t(lang, 'lb_help_title')}**\n` +
    `${t(lang, 'lb_help_desc')}\n\n` +
    `**${t(lang, 'lb_help_field_scopes_title')}**\n${t(lang, 'lb_help_field_scopes_desc')}\n\n` +
    `**${t(lang, 'lb_help_field_filters_title')}**\n${t(lang, 'lb_help_field_filters_desc')}\n\n` +
    `**${t(lang, 'lb_help_field_sort_title')}**\n${t(lang, 'lb_help_field_sort_desc')}\n\n` +
    `**${t(lang, 'lb_help_field_examples_title')}**\n${t(lang, 'lb_help_field_examples_desc')}`
  );
}

/**
 * Recent List Command Guide (;rl help)
 * @param {string} lang - 'en' | 'id'
 * @returns {{ embeds: EmbedBuilder[], components: ActionRowBuilder[] }}
 */
function createRlHelpMessage(lang = 'en') {
  const embed = new EmbedBuilder()
    .setColor(EMBED_COLORS.help)
    .setAuthor(getBrandAuthor(lang))
    .setTitle(t(lang, 'rl_help_title'))
    .setDescription(t(lang, 'rl_help_desc'))
    .addFields(
      {
        name: t(lang, 'rl_help_field_filters_title'),
        value: t(lang, 'rl_help_field_filters_desc'),
        inline: true
      },
      {
        name: t(lang, 'rl_help_field_sort_title'),
        value: t(lang, 'rl_help_field_sort_desc'),
        inline: true
      },
      {
        name: t(lang, 'rl_help_field_extra_title'),
        value: t(lang, 'rl_help_field_extra_desc'),
        inline: false
      },
      {
        name: t(lang, 'rl_help_field_examples_title'),
        value: t(lang, 'rl_help_field_examples_desc'),
        inline: false
      }
    )
    .setFooter({
      text: t(lang, 'rl_help_footer', { version: BOT_VERSION }),
      iconURL: BOT_AVATAR_URL
    });

  return {
    embeds: [embed],
    components: [buildHelpNavRow('rl', lang)]
  };
}

/**
 * Plain-text fallback for ;rl help when Embed Links permission is missing
 * @param {string} lang - 'en' | 'id'
 * @returns {string}
 */
function createRlHelpPlainText(lang = 'en') {
  return (
    `**${t(lang, 'brand_author')} (${BOT_VERSION}) — ${t(lang, 'rl_help_title')}**\n` +
    `${t(lang, 'rl_help_desc')}\n\n` +
    `**${t(lang, 'rl_help_field_filters_title')}**\n${t(lang, 'rl_help_field_filters_desc')}\n\n` +
    `**${t(lang, 'rl_help_field_sort_title')}**\n${t(lang, 'rl_help_field_sort_desc')}\n\n` +
    `**${t(lang, 'rl_help_field_extra_title')}**\n${t(lang, 'rl_help_field_extra_desc')}\n\n` +
    `**${t(lang, 'rl_help_field_examples_title')}**\n${t(lang, 'rl_help_field_examples_desc')}`
  );
}

/**
 * Resolve a help navigation button customId ('help_nav|main|lb|rl') into a message payload
 * @param {string} customId
 * @param {string} lang
 * @returns {{ embeds: EmbedBuilder[], components: ActionRowBuilder[] } | null}
 */
function resolveHelpNavPayload(customId, lang = 'en') {
  if (!customId || !customId.startsWith(HELP_NAV_PREFIX)) return null;
  const view = customId.slice(HELP_NAV_PREFIX.length);
  if (view === 'main') return createHelpMessage(lang);
  if (view === 'lb') return createLbHelpMessage(lang);
  if (view === 'rl') return createRlHelpMessage(lang);
  return null;
}

/**
 * Resolve a help navigation button customId ('help_nav|main|lb|rl') into a plain-text fallback
 * @param {string} customId
 * @param {string} lang
 * @returns {string | null}
 */
function resolveHelpNavPlainText(customId, lang = 'en') {
  if (!customId || !customId.startsWith(HELP_NAV_PREFIX)) return null;
  const view = customId.slice(HELP_NAV_PREFIX.length);
  if (view === 'main') return createHelpPlainText(lang);
  if (view === 'lb') return createLbHelpPlainText(lang);
  if (view === 'rl') return createRlHelpPlainText(lang);
  return null;
}

module.exports = {
  HELP_NAV_PREFIX,
  createHelpMessage,
  createHelpPlainText,
  createLbHelpMessage,
  createLbHelpPlainText,
  createRlHelpMessage,
  createRlHelpPlainText,
  resolveHelpNavPayload,
  resolveHelpNavPlainText
};
