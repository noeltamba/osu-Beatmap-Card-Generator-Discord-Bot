const {
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle
} = require('discord.js');
const { t } = require('./i18n');

const BOT_VERSION = 'v1.7.2';
const DEFAULT_CLIENT_ID = '1562307139274416178';
const BOT_PERMISSIONS = '395137371200'; // Includes CreatePublicThreads + CreatePrivateThreads + ManageThreads for /track
const BOT_AVATAR_URL = 'https://i.imgur.com/WujKXUK.jpeg';
const GITHUB_REPO_URL = 'https://github.com/noeltamba/osu-Beatmap-Card-Generator-Discord-Bot';
const OFFICIAL_WEBSITE_URL = 'https://noeltamba.github.io/osu-Beatmap-Card-Generator-Discord-Bot/';

const EMBED_COLORS = {
  about: '#f43f5e', // Rose accent for ;about / /about
  help: '#38bdf8'   // Sky blue accent for Help Guides (;help, ;lb help, ;rl help)
};

function getBrandAuthor(lang = 'en') {
  return {
    name: t(lang, 'brand_author'),
    iconURL: BOT_AVATAR_URL,
    url: OFFICIAL_WEBSITE_URL
  };
}

const BRAND_AUTHOR = getBrandAuthor('en');

function getAboutLinks(botId = null, guildId = null) {
  const targetId = botId || DEFAULT_CLIENT_ID;
  const guildParam = guildId ? `&guild_id=${encodeURIComponent(String(guildId))}` : '';
  return {
    inviteUrl: `https://discord.com/oauth2/authorize?client_id=${targetId}&permissions=${BOT_PERMISSIONS}&integration_type=0&scope=applications.commands+bot${guildParam}`,
    githubUrl: GITHUB_REPO_URL,
    websiteUrl: OFFICIAL_WEBSITE_URL
  };
}

/**
 * Build the About Embed with link buttons
 * @param {string} lang - 'en' | 'id'
 * @param {string|null} botId - Discord Application/Client ID
 * @returns {{ embeds: EmbedBuilder[], components: ActionRowBuilder[] }}
 */
function createAboutMessage(lang = 'en', botId = null) {
  const { inviteUrl, githubUrl, websiteUrl } = getAboutLinks(botId);

  const embed = new EmbedBuilder()
    .setColor(EMBED_COLORS.about)
    .setAuthor(getBrandAuthor(lang))
    .setTitle(t(lang, 'about_embed_title'))
    .setDescription(t(lang, 'about_embed_desc'))
    .setThumbnail(BOT_AVATAR_URL)
    .addFields(
      {
        name: t(lang, 'about_field_features_title'),
        value: t(lang, 'about_field_features_desc'),
        inline: false
      },
      {
        name: t(lang, 'about_field_quickstart_title'),
        value: t(lang, 'about_field_quickstart_desc'),
        inline: false
      }
    )
    .setFooter({
      text: t(lang, 'about_embed_footer', { version: BOT_VERSION }),
      iconURL: BOT_AVATAR_URL
    });

  const row = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setLabel(t(lang, 'btn_invite_bot'))
      .setStyle(ButtonStyle.Link)
      .setURL(inviteUrl)
      .setEmoji('1572540573322322041'),
    new ButtonBuilder()
      .setLabel(t(lang, 'btn_official_website'))
      .setStyle(ButtonStyle.Link)
      .setURL(websiteUrl)
      .setEmoji('🌐'),
    new ButtonBuilder()
      .setLabel(t(lang, 'btn_view_github'))
      .setStyle(ButtonStyle.Link)
      .setURL(githubUrl)
      .setEmoji('⭐')
  );

  return {
    embeds: [embed],
    components: [row]
  };
}

/**
 * Plain-text fallback for ;about when Embed Links permission is missing
 * @param {string} lang - 'en' | 'id'
 * @param {string|null} botId
 * @returns {string}
 */
function createAboutPlainText(lang = 'en', botId = null) {
  const { inviteUrl, githubUrl, websiteUrl } = getAboutLinks(botId);

  return (
    `**${t(lang, 'brand_author')} (${BOT_VERSION})**\n` +
    `${t(lang, 'about_embed_desc')}\n\n` +
    `**${t(lang, 'about_field_features_title')}:**\n${t(lang, 'about_field_features_desc')}\n\n` +
    `**${t(lang, 'about_field_quickstart_title')}:**\n${t(lang, 'about_field_quickstart_desc')}\n\n` +
    `**${t(lang, 'about_plain_links_label')}:** ${t(lang, 'about_plain_website_label')} <${websiteUrl}> • ${t(lang, 'about_plain_invite_label')} <${inviteUrl}> • GitHub <${githubUrl}>\n` +
    `${t(lang, 'about_plain_footer')}`
  );
}

module.exports = {
  BOT_VERSION,
  DEFAULT_CLIENT_ID,
  BOT_PERMISSIONS,
  BOT_AVATAR_URL,
  GITHUB_REPO_URL,
  OFFICIAL_WEBSITE_URL,
  EMBED_COLORS,
  BRAND_AUTHOR,
  getBrandAuthor,
  getAboutLinks,
  createAboutMessage,
  createAboutPlainText
};
