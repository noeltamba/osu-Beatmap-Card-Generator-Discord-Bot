const { ActionRowBuilder, ButtonBuilder, ButtonStyle, EmbedBuilder } = require('discord.js');
const { getCanonicalBeatmapUrl, getCanonicalScoreUrl } = require('./utils');
const { t } = require('./i18n');

const OSU_EMOJI_ID = '1572543237615386655';

function createDownloadButton(setId, lang = 'en') {
  return new ButtonBuilder()
    .setLabel(t(lang, 'btn_download'))
    .setStyle(ButtonStyle.Link)
    .setURL(`https://beatconnect.io/b/${setId}`)
    .setEmoji('📥');
}

/**
 * Link buttons shown under score cards: Open Score, Open Beatmap, Download (Beatconnect).
 */
function createScoreButtons(score, originalInput = null, lang = 'en') {
  const row = new ActionRowBuilder();
  const beatmap = score?.beatmap || {};
  const setId = beatmap.beatmapset_id || score?.beatmapset?.id || beatmap.beatmapset?.id;

  if (score && score.id) {
    row.addComponents(
      new ButtonBuilder()
        .setLabel(t(lang, 'btn_open_score'))
        .setStyle(ButtonStyle.Link)
        .setURL(getCanonicalScoreUrl(score, originalInput))
        .setEmoji(OSU_EMOJI_ID)
    );
  }

  row.addComponents(
    new ButtonBuilder()
      .setLabel(t(lang, 'btn_open_beatmap'))
      .setStyle(ButtonStyle.Link)
      .setURL(getCanonicalBeatmapUrl(beatmap))
      .setEmoji(OSU_EMOJI_ID)
  );

  if (setId) row.addComponents(createDownloadButton(setId, lang));
  return row;
}

/**
 * Link buttons shown under beatmap / showcase cards: Open on osu!, Download (Beatconnect).
 */
function createBeatmapButtons(beatmap, originalInput = null, lang = 'en') {
  const row = new ActionRowBuilder();
  const bm = beatmap || {};
  const setId = bm.beatmapset_id || bm.beatmapset?.id;

  row.addComponents(
    new ButtonBuilder()
      .setLabel(t(lang, 'btn_open_on_osu'))
      .setStyle(ButtonStyle.Link)
      .setURL(getCanonicalBeatmapUrl(bm, originalInput))
      .setEmoji(OSU_EMOJI_ID)
  );

  if (setId) row.addComponents(createDownloadButton(setId, lang));
  return row;
}

/**
 * Map free-text language input (e.g. `;lang id`) to a supported language code.
 * @returns {'en'|'id'|null}
 */
function normalizeLanguageInput(input) {
  const s = String(input || '').trim().toLowerCase();
  if (['en', 'eng', 'english', 'inggris'].includes(s)) return 'en';
  if (['id', 'ind', 'indo', 'indonesia', 'indonesian', 'bahasa'].includes(s)) return 'id';
  return null;
}

/**
 * Build the language picker (embed + EN/ID buttons) used by `/language` and `;lang`.
 * When `ownerId` is given (prefix messages are public), buttons carry the owner so
 * other users clicking them only change their own language without editing the message.
 */
function createLanguagePicker(currentLang = 'en', ownerId = null) {
  const currentLangLabel = t(currentLang, currentLang === 'id' ? 'lang_btn_id' : 'lang_btn_en');
  const suffix = ownerId ? `|${ownerId}` : '';

  const embed = new EmbedBuilder()
    .setColor('#38bdf8')
    .setTitle(t(currentLang, 'lang_embed_title'))
    .setDescription(t(currentLang, 'lang_embed_desc', { currentLang: currentLangLabel }))
    .setThumbnail('https://assets.ppy.sh/wiki/images/shared/osu-logo.png');

  const row = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId(`set_lang_en${suffix}`)
      .setLabel(t(currentLang, 'lang_btn_en'))
      .setStyle(currentLang === 'en' ? ButtonStyle.Success : ButtonStyle.Secondary),
    new ButtonBuilder()
      .setCustomId(`set_lang_id${suffix}`)
      .setLabel(t(currentLang, 'lang_btn_id'))
      .setStyle(currentLang === 'id' ? ButtonStyle.Success : ButtonStyle.Secondary)
  );

  return { embeds: [embed], components: [row] };
}

/**
 * Parse a language button custom_id: `set_lang_en`, `set_lang_id`, or `set_lang_xx|<ownerId>`.
 * @returns {{ lang: 'en'|'id', ownerId: string|null }|null}
 */
function parseLanguageButtonId(customId) {
  const m = /^set_lang_(en|id)(?:\|(\d+))?$/.exec(String(customId || ''));
  if (!m) return null;
  return { lang: m[1], ownerId: m[2] || null };
}

module.exports = {
  createScoreButtons,
  createBeatmapButtons,
  normalizeLanguageInput,
  createLanguagePicker,
  parseLanguageButtonId
};
