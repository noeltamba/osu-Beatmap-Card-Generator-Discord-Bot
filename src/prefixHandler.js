const {
  AttachmentBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  EmbedBuilder
} = require('discord.js');

const { generateBeatmapCard } = require('./cardGenerator');
const { generateScoreCard } = require('./scoreCardGenerator');
const { generateTopPlaysCard } = require('./topCardGenerator');
const { generateRecentListCard } = require('./recentListCardGenerator');
const {
  parseRecentListArgs,
  formatFilterSummaryTags,
  fetchFilteredRecentScores
} = require('./recentListFilter');
const { generateMiniScoreCard } = require('./miniScoreCardGenerator');
const { generateProfileCard } = require('./profileCardGenerator');
const { generateMiniProfileCard } = require('./miniProfileCardGenerator');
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
  createBeatmapLeaderboardComponents,
  createServerPpLeaderboardComponents,
  createServerTopCalloutEmbed
} = require('./leaderboardHelper');
const { createAboutMessage, createAboutPlainText, getBrandAuthor } = require('./aboutEmbed');
const {
  createHelpMessage,
  createHelpPlainText,
  createLbHelpMessage,
  createLbHelpPlainText,
  createRlHelpMessage,
  createRlHelpPlainText
} = require('./helpEmbeds');
const {
  parsePatchNotesArgs,
  createPatchNotesMessage,
  createPatchNotesPlainText
} = require('./patchNotes');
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
  parseScoreInput,
  parseMods,
  runInBatches,
  extractModsFromText,
  extractBeatmapFromMessage,
  extractBeatmapAndPlayerFromMessage
} = require('./utils');
const {
  createScoreButtons,
  createBeatmapButtons,
  normalizeLanguageInput,
  createLanguagePicker
} = require('./components');
const { t, formatError } = require('./i18n');

/**
 * Handle prefix commands starting with ';'
 * @param {import('discord.js').Message} message 
 * @param {object} osuApi 
 */
function parseTopArgs(args = []) {
  let player = null;
  let count = 10;
  let rank = null;

  const parseToken = (token) => {
    if (!token) return null;
    const hashMatch = token.match(/^#(\d+)$/);
    if (hashMatch) {
      const n = parseInt(hashMatch[1], 10);
      if (n >= 1 && n <= 100) return { type: 'rank', value: n };
    }
    const rankEqMatch = token.match(/^rank=(\d+)$/i);
    if (rankEqMatch) {
      const n = parseInt(rankEqMatch[1], 10);
      if (n >= 1 && n <= 100) return { type: 'rank', value: n };
    }
    if (/^\d+$/.test(token)) {
      const n = parseInt(token, 10);
      if (n >= 1 && n <= 10) return { type: 'count', value: n };
      if (n >= 11 && n <= 100) return { type: 'rank', value: n };
    }
    return null;
  };

  if (args.length === 1) {
    const parsed = parseToken(args[0]);
    if (parsed?.type === 'rank') {
      rank = parsed.value;
    } else if (parsed?.type === 'count') {
      count = parsed.value;
    } else {
      player = args[0];
    }
  } else if (args.length >= 2) {
    const first = parseToken(args[0]);
    const last = parseToken(args[args.length - 1]);

    if (first?.type === 'rank') {
      rank = first.value;
      player = args.slice(1).join(' ');
    } else if (last?.type === 'rank') {
      rank = last.value;
      player = args.slice(0, -1).join(' ');
    } else if (first?.type === 'count') {
      count = first.value;
      player = args.slice(1).join(' ');
    } else if (last?.type === 'count') {
      count = last.value;
      player = args.slice(0, -1).join(' ');
    } else {
      player = args.join(' ');
    }
  }

  return { player, count, rank };
}

function parseMiniScoreArgs(args = []) {
  let player = null;
  let topIndex = null;
  let scoreInput = null;
  let isRawNumericScoreCandidate = false;
  let invalidRank = false;

  if (!Array.isArray(args) || args.length === 0) {
    return { player, topIndex, scoreInput, isRawNumericScoreCandidate, invalidRank };
  }

  // Score URL takes precedence regardless of arg count
  const urlToken = args.find(a => /osu\.ppy\.sh\/scores\//i.test(a) && parseScoreInput(a));
  if (urlToken) {
    scoreInput = urlToken;
    return { player, topIndex, scoreInput, isRawNumericScoreCandidate, invalidRank };
  }

  if (args.length === 1) {
    const token = args[0];
    if (/^\d+$/.test(token)) {
      const num = parseInt(token, 10);
      if (num === 0) {
        invalidRank = true;
      } else if (num >= 1 && num <= 100) {
        topIndex = num;
      } else if (num > 100000 && parseScoreInput(token)) {
        scoreInput = token;
        isRawNumericScoreCandidate = true;
      } else {
        player = token;
      }
    } else {
      player = token;
    }
    return { player, topIndex, scoreInput, isRawNumericScoreCandidate, invalidRank };
  }

  // Multi-arg: check leading or trailing rank token
  if (/^\d+$/.test(args[0])) {
    const num = parseInt(args[0], 10);
    if (num === 0) {
      invalidRank = true;
      return { player, topIndex, scoreInput, isRawNumericScoreCandidate, invalidRank };
    }
    if (num >= 1 && num <= 100) {
      topIndex = num;
      player = args.slice(1).join(' ');
      return { player, topIndex, scoreInput, isRawNumericScoreCandidate, invalidRank };
    }
  }

  if (/^\d+$/.test(args[args.length - 1])) {
    const num = parseInt(args[args.length - 1], 10);
    if (num === 0) {
      invalidRank = true;
      return { player, topIndex, scoreInput, isRawNumericScoreCandidate, invalidRank };
    }
    if (num >= 1 && num <= 100) {
      topIndex = num;
      player = args.slice(0, -1).join(' ');
      return { player, topIndex, scoreInput, isRawNumericScoreCandidate, invalidRank };
    }
  }

  player = args.join(' ');
  return { player, topIndex, scoreInput, isRawNumericScoreCandidate, invalidRank };
}

function parseVersusArgs(rawAfterCmd = '') {
  const tokens = [];
  const tokenRegex = /"([^"]+)"|'([^']+)'|(\S+)/g;
  let match;
  while ((match = tokenRegex.exec(rawAfterCmd)) !== null) {
    const val = (match[1] ?? match[2] ?? match[3] ?? '').trim();
    if (val) tokens.push({ value: val, quoted: Boolean(match[1] != null || match[2] != null) });
  }

  let specifiedBeatmap = null;
  const playerTokens = [];

  for (const tok of tokens) {
    const parsedBm = !tok.quoted ? parseBeatmapInput(tok.value) : null;
    if (parsedBm) {
      specifiedBeatmap = parsedBm;
    } else {
      playerTokens.push(tok);
    }
  }

  let p1 = null;
  let p2 = null;

  // Support explicit unquoted "vs" delimiter (e.g. ";vs The Poon vs mrekk")
  const vsIdx = playerTokens.findIndex(tok => !tok.quoted && tok.value.toLowerCase() === 'vs');
  if (vsIdx > 0 && vsIdx < playerTokens.length - 1) {
    p1 = playerTokens.slice(0, vsIdx).map(t => t.value).join(' ');
    p2 = playerTokens.slice(vsIdx + 1).map(t => t.value).join(' ');
  } else if (playerTokens.length >= 2) {
    p1 = playerTokens[0].value;
    p2 = playerTokens.slice(1).map(t => t.value).join(' ');
  } else if (playerTokens.length === 1) {
    p2 = playerTokens[0].value;
  }

  return { specifiedBeatmap, p1, p2 };
}

async function handlePrefixCommand(message, osuApi) {
  if (message.guildId && message.author?.id) {
    recordUserGuild(message.author.id, message.guildId);
  }
  const lang = getUserLanguage(message.author.id);
  const content = message.content.trim();

  // Support prefix ';'
  if (!content.startsWith(';')) return false;

  const body = content.slice(1).trim();
  if (!body) return false;

  const rawArgs = body.split(/\s+/);
  const cmd = rawArgs[0].toLowerCase();
  const args = rawArgs.slice(1);

  // 1. Mini Score Card: ;m, ;mini, ;miniscore, ;miniscorecard
  if (['m', 'mini', 'miniscore', 'miniscorecard'].includes(cmd)) {
    let {
      player,
      topIndex,
      scoreInput,
      isRawNumericScoreCandidate,
      invalidRank
    } = parseMiniScoreArgs(args);

    if (invalidRank) {
      return message.reply({ content: t(lang, 'scorecard_invalid_input') });
    }

    try {
      // Case A: Specific score link or ID
      if (scoreInput) {
        const parsed = parseScoreInput(scoreInput);
        if (!parsed) return message.reply({ content: t(lang, 'scorecard_invalid_input') });
        const scoreId = typeof parsed === 'object' ? parsed.id : parsed;
        const scoreMode = typeof parsed === 'object' ? parsed.mode : null;

        await message.channel.sendTyping().catch(() => { });
        let score = null;
        try {
          score = await osuApi.getScore(scoreId, scoreMode);
        } catch (scoreErr) {
          // If a raw numeric ID wasn't found as a score, fall back to treating it as an osu! user ID
          if (isRawNumericScoreCandidate && (scoreErr.status === 404 || /404|not found/i.test(scoreErr.message || ''))) {
            player = scoreInput;
            scoreInput = null;
          } else {
            throw scoreErr;
          }
        }

        if (score) {
          await osuApi.enrichScoreWithBeatmapAndMods(score);
          const user = score.user || (score.user_id ? await osuApi.getUser(score.user_id) : {});

          let topRank = null;
          if (user && user.id) {
            try {
              const topScores = await osuApi.getUserBestScore(user.id, 100);
              if (topScores && topScores.length > 0) {
                const matchIdx = topScores.findIndex(s => String(s.id) === String(score.id));
                if (matchIdx !== -1) topRank = matchIdx + 1;
              }
            } catch (_) { }
          }

          const imageBuffer = await generateMiniScoreCard(score, user, { lang, topRank });
          const attachment = new AttachmentBuilder(imageBuffer, { name: `miniscore_${score.id}.png` });
          const row = createScoreButtons(score, scoreInput, lang);
          return message.reply({ files: [attachment], components: [row] });
        }
      }

      // Default or Specified player
      if (!player) {
        const linked = getLinkedUser(message.author.id);
        if (!linked) return message.reply({ content: t(lang, 'recent_not_linked') });
        player = linked.osuUsername;
      }

      await message.channel.sendTyping().catch(() => { });
      const user = await osuApi.getUser(player);

      // Case B: Top play specified
      if (topIndex != null && topIndex >= 1) {
        const scores = await osuApi.getUserBestScore(user.id, topIndex);
        if (!scores || scores.length < topIndex) {
          return message.reply({ content: t(lang, 'top_no_scores', { username: user.username }) });
        }
        const score = scores[topIndex - 1];
        score.topRank = topIndex;
        await osuApi.enrichScoreWithBeatmapAndMods(score);
        const imageBuffer = await generateMiniScoreCard(score, user, { lang, topRank: topIndex });
        const attachment = new AttachmentBuilder(imageBuffer, { name: `miniscore_${user.username}_top${topIndex}.png` });
        const row = createScoreButtons(score, null, lang);
        return message.reply({ files: [attachment], components: [row] });
      }

      // Case C: Recent play
      const scores = await osuApi.getUserRecentScore(user.id, 1, 1);
      if (!scores || scores.length === 0) {
        return message.reply({ content: t(lang, 'recent_no_scores', { username: user.username }) });
      }
      const score = scores[0];
      await osuApi.enrichScoreWithBeatmapAndMods(score);

      let topRank = null;
      try {
        const topScores = await osuApi.getUserBestScore(user.id, 100);
        if (topScores && topScores.length > 0) {
          const matchIdx = topScores.findIndex(s => String(s.id) === String(score.id));
          if (matchIdx !== -1) topRank = matchIdx + 1;
        }
      } catch (_) { }

      const imageBuffer = await generateMiniScoreCard(score, user, { lang, topRank });
      const attachment = new AttachmentBuilder(imageBuffer, { name: `miniscore_${user.username}_bm${score.beatmap?.id || ''}_${score.id || 'recent'}.png` });
      const row = createScoreButtons(score, null, lang);
      return message.reply({ files: [attachment], components: [row] });
    } catch (err) {
      console.error(`Error in ;${cmd}:`, err.message);
      return message.reply({ content: t(lang, 'recent_error', { message: formatError(lang, err) }) }).catch(() => { });
    }
  }

  // 2. Recent Score (Full Card): ;r, ;recent, ;rs
  if (['r', 'recent', 'rs'].includes(cmd)) {
    let player = args.length > 0 ? args.join(' ') : null;
    if (!player) {
      const linked = getLinkedUser(message.author.id);
      if (!linked) return message.reply({ content: t(lang, 'recent_not_linked') });
      player = linked.osuUsername;
    }

    try {
      await message.channel.sendTyping().catch(() => { });
      const user = await osuApi.getUser(player);
      const scores = await osuApi.getUserRecentScore(user.id, 1, 1);
      if (!scores || scores.length === 0) {
        return message.reply({ content: t(lang, 'recent_no_scores', { username: user.username }) });
      }
      const score = scores[0];
      await osuApi.enrichScoreWithBeatmapAndMods(score);
      const imageBuffer = await generateScoreCard(score, user, { lang });
      const attachment = new AttachmentBuilder(imageBuffer, { name: `recent_${user.username}_bm${score.beatmap?.id || ''}_${score.id || 'score'}.png` });
      const row = createScoreButtons(score, null, lang);
      return message.reply({ files: [attachment], components: [row] });
    } catch (err) {
      console.error(`Error in ;${cmd}:`, err.message);
      return message.reply({ content: t(lang, 'recent_error', { message: formatError(lang, err) }) }).catch(() => { });
    }
  }

  // 2b. Recent List (15 Plays Card with combo filters): ;rl, ;recentlist
  if (['rl', 'recentlist', 'rslist'].includes(cmd)) {
    // Subcommand: ;rl help / ;rl -h / ;rl ?
    if (args.length === 1 && ['help', 'h', '-h', '--help', '?'].includes(args[0].toLowerCase())) {
      try {
        return await message.reply(createRlHelpMessage(lang));
      } catch (err) {
        if (err.code === 50013 || err.message?.includes('Missing Permissions')) {
          return await message.reply({ content: createRlHelpPlainText(lang) }).catch(() => { });
        }
        throw err;
      }
    }

    const rlOpts = parseRecentListArgs(args);
    let player = rlOpts.player;

    if (!player) {
      const linked = getLinkedUser(message.author.id);
      if (!linked) return message.reply({ content: t(lang, 'recent_not_linked') });
      player = linked.osuUsername;
    }

    try {
      await message.channel.sendTyping().catch(() => { });
      const user = await osuApi.getUser(player, rlOpts.mode || 'osu');
      const { rawCount, scores } = await fetchFilteredRecentScores(osuApi, user.id, rlOpts);
      const filterTags = formatFilterSummaryTags(rlOpts, lang);

      if (rawCount === 0) {
        return message.reply({ content: t(lang, 'recent_no_scores', { username: user.username }) });
      }
      if (!scores || scores.length === 0) {
        return message.reply({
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
      return message.reply({ files: [attachment], components: [row] });
    } catch (err) {
      console.error(`Error in ;${cmd}:`, err.message);
      return message.reply({ content: t(lang, 'recent_error', { message: formatError(lang, err) }) }).catch(() => { });
    }
  }

  // 3. Top Plays (Leaderboard or single ranked top play): ;t, ;top, ;best
  if (['t', 'top', 'best'].includes(cmd)) {
    const { player: parsedPlayer, count, rank } = parseTopArgs(args);
    let player = parsedPlayer;

    if (!player) {
      const linked = getLinkedUser(message.author.id);
      if (!linked) return message.reply({ content: t(lang, 'top_not_linked') });
      player = linked.osuUsername;
    }

    try {
      await message.channel.sendTyping().catch(() => { });
      const user = await osuApi.getUser(player);

      // Single specific top play mode (e.g. ;top mrekk 20 or ;top mrekk #5)
      if (rank !== null) {
        const scores = await osuApi.getUserBestScore(user.id, rank);
        if (!scores || scores.length === 0) {
          return message.reply({ content: t(lang, 'top_no_scores', { username: user.username }) });
        }
        if (scores.length < rank) {
          return message.reply({
            content: t(lang, 'top_rank_not_found', { username: user.username, rank, total: scores.length })
          });
        }

        const score = scores[rank - 1];
        await osuApi.enrichScoreWithBeatmapAndMods(score);
        const imageBuffer = await generateScoreCard(score, user, { lang, topRank: rank });
        const attachment = new AttachmentBuilder(imageBuffer, { name: `top_${user.username}_${rank}.png` });
        const row = createScoreButtons(score, null, lang);
        return message.reply({ files: [attachment], components: [row] });
      }

      // List mode (1 - 10)
      const scores = await osuApi.getUserBestScore(user.id, count);
      if (!scores || scores.length === 0) {
        return message.reply({ content: t(lang, 'top_no_scores', { username: user.username }) });
      }

      await runInBatches(scores, 5, (s) => osuApi.enrichScoreWithBeatmapAndMods(s));

      const imageBuffer = await generateTopPlaysCard(user, scores, { lang });
      const attachment = new AttachmentBuilder(imageBuffer, { name: `top_${user.username}.png` });
      const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setLabel(t(lang, 'btn_open_profile'))
          .setStyle(ButtonStyle.Link)
          .setURL(`https://osu.ppy.sh/users/${user.id}`)
      );
      return message.reply({ files: [attachment], components: [row] });
    } catch (err) {
      console.error(`Error in ;${cmd}:`, err.message);
      return message.reply({ content: t(lang, 'top_error', { message: formatError(lang, err) }) }).catch(() => { });
    }
  }

  // 4. Specific Score: ;s, ;sc, ;score, ;scorecard
  if (['s', 'sc', 'score', 'scorecard'].includes(cmd)) {
    if (args.length === 0) {
      return message.reply({ content: t(lang, 'scorecard_invalid_input') });
    }
    const input = args.find(a => parseScoreInput(a)) || args[0];
    const parsed = parseScoreInput(input);
    if (!parsed) return message.reply({ content: t(lang, 'scorecard_invalid_input') });
    const scoreId = typeof parsed === 'object' ? parsed.id : parsed;
    const scoreMode = typeof parsed === 'object' ? parsed.mode : null;

    try {
      await message.channel.sendTyping().catch(() => { });
      const score = await osuApi.getScore(scoreId, scoreMode);
      await osuApi.enrichScoreWithBeatmapAndMods(score);
      const user = score.user || (score.user_id ? await osuApi.getUser(score.user_id) : {});
      const imageBuffer = await generateScoreCard(score, user, { lang });
      const attachment = new AttachmentBuilder(imageBuffer, { name: `score_${score.id}_bm${score.beatmap?.id || ''}.png` });
      const row = createScoreButtons(score, input, lang);
      return message.reply({ files: [attachment], components: [row] });
    } catch (err) {
      console.error(`Error in ;${cmd}:`, err.message);
      return message.reply({ content: t(lang, 'scorecard_error', { message: formatError(lang, err) }) }).catch(() => { });
    }
  }

  // 5a. Mini Profile Card (Simple Ultra-Compact): ;pcard, ;miniprofile
  if (['pcard', 'miniprofile'].includes(cmd)) {
    let player = args.length > 0 ? args.join(' ') : null;
    if (!player) {
      const linked = getLinkedUser(message.author.id);
      if (!linked) return message.reply({ content: t(lang, 'profile_not_linked') });
      player = linked.osuUsername;
    }

    try {
      await message.channel.sendTyping().catch(() => { });
      const user = await osuApi.getUser(player);
      const topScores = await osuApi.getUserBestScore(user.id, 15).catch(() => []);

      const imageBuffer = await generateMiniProfileCard(user, topScores, { lang });
      const attachment = new AttachmentBuilder(imageBuffer, { name: `pcard_${user.username}.png` });
      const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setLabel(t(lang, 'btn_open_profile'))
          .setStyle(ButtonStyle.Link)
          .setURL(`https://osu.ppy.sh/users/${user.id}`)
      );
      return message.reply({ files: [attachment], components: [row] });
    } catch (err) {
      console.error(`Error in ;${cmd}:`, err.message);
      return message.reply({ content: t(lang, 'profile_error', { message: formatError(lang, err) }) }).catch(() => { });
    }
  }

  // 5b. Full Profile Card: ;profile, ;p, ;user
  if (['profile', 'p', 'user'].includes(cmd)) {
    let player = args.length > 0 ? args.join(' ') : null;
    if (!player) {
      const linked = getLinkedUser(message.author.id);
      if (!linked) return message.reply({ content: t(lang, 'profile_not_linked') });
      player = linked.osuUsername;
    }

    try {
      await message.channel.sendTyping().catch(() => { });
      const user = await osuApi.getUser(player);
      const topScores = await osuApi.getUserBestScore(user.id, 25).catch(() => []);

      const imageBuffer = await generateProfileCard(user, topScores, { lang });
      const attachment = new AttachmentBuilder(imageBuffer, { name: `profile_${user.username}.png` });
      const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setLabel(t(lang, 'btn_open_profile'))
          .setStyle(ButtonStyle.Link)
          .setURL(`https://osu.ppy.sh/users/${user.id}`)
      );
      return message.reply({ files: [attachment], components: [row] });
    } catch (err) {
      console.error(`Error in ;${cmd}:`, err.message);
      return message.reply({ content: t(lang, 'profile_error', { message: formatError(lang, err) }) }).catch(() => { });
    }
  }

  // 6. Compare Command: ;c, ;compare
  if (['c', 'compare'].includes(cmd)) {
    let specifiedPlayer = null;
    let specifiedBeatmap = null;

    // Check args for beatmap or player
    for (const arg of args) {
      const parsedBm = parseBeatmapInput(arg);
      if (parsedBm) {
        specifiedBeatmap = parsedBm;
      } else {
        specifiedPlayer = specifiedPlayer ? `${specifiedPlayer} ${arg}` : arg;
      }
    }

    // Determine target player:
    // ALWAYS check our own score (the command author's linked osu! account)
    // unless an explicit player argument was passed (e.g. ;c Utami)
    let playerQuery = specifiedPlayer;
    if (!playerQuery) {
      const linked = getLinkedUser(message.author.id);
      if (linked) {
        playerQuery = linked.osuUsername;
      }
    }

    if (!playerQuery) {
      return message.reply({ content: t(lang, 'compare_no_player') });
    }

    let beatmapId = null;
    let resolvedBeatmap = null;

    if (specifiedBeatmap) {
      try {
        const resolved = await osuApi.resolveBeatmap(specifiedBeatmap);
        if (resolved?.id) {
          beatmapId = resolved.id;
          resolvedBeatmap = resolved;
        }
      } catch (_) { }
    }

    // Try to find target message (reply reference)
    if (!beatmapId) {
      let targetMessage = null;
      if (message.reference && message.reference.messageId) {
        targetMessage = await message.channel?.messages?.fetch(message.reference.messageId).catch(() => null);
      }

      if (targetMessage) {
        beatmapId = await extractBeatmapFromMessage(targetMessage, osuApi);
      }
    }

    // If still no beatmap and no reply was made, check the last 15 messages in the channel
    if (!beatmapId && !message.reference) {
      const channelMsgs = await message.channel?.messages?.fetch({ limit: 15 }).catch(() => null);
      if (channelMsgs) {
        for (const [, m] of channelMsgs) {
          if (m.id === message.id) continue;
          beatmapId = await extractBeatmapFromMessage(m, osuApi);
          if (beatmapId) break;
        }
      }
    }

    if (!beatmapId) {
      return message.reply({ content: t(lang, 'compare_no_beatmap') });
    }

    try {
      await message.channel.sendTyping().catch(() => { });
      const user = await osuApi.getUser(playerQuery);
      const score = await osuApi.getUserBeatmapScore(beatmapId, user.id);

      if (!score) {
        const bm = resolvedBeatmap || await osuApi.getBeatmap(beatmapId).catch(() => null);
        const mapTitle = bm
          ? `${bm.beatmapset?.title || bm.title} [${bm.version}]`
          : `Beatmap #${beatmapId}`;
        return message.reply({
          content: t(lang, 'compare_no_score', {
            username: user.username,
            beatmap: mapTitle
          })
        });
      }

      score.user = user;
      score.beatmap_id = score.beatmap_id || beatmapId;
      const bm = resolvedBeatmap || score.beatmap || await osuApi.getBeatmap(beatmapId).catch(() => null);
      if (bm) {
        score.beatmap = {
          ...bm,
          ...(score.beatmap || {}),
          id: bm.id || beatmapId
        };
        if (!score.beatmapset && bm.beatmapset) {
          score.beatmapset = bm.beatmapset;
        }
      } else if (!score.beatmap) {
        score.beatmap = { id: beatmapId };
      }
      await osuApi.enrichScoreWithBeatmapAndMods(score);

      const imageBuffer = await generateScoreCard(score, user, { lang });
      const attachment = new AttachmentBuilder(imageBuffer, { name: `compare_${user.username}_bm${beatmapId}_${score.id || 'score'}.png` });
      const row = createScoreButtons(score, null, lang);

      return message.reply({ files: [attachment], components: [row] });
    } catch (err) {
      console.error(`Error in ;${cmd}:`, err.message);
      return message.reply({ content: t(lang, 'compare_error', { message: formatError(lang, err) }) }).catch(() => { });
    }
  }

  // 7. Versus Command: ;vs, ;versus
  if (['vs', 'versus'].includes(cmd)) {
    const rawAfterCmd = body.slice(rawArgs[0].length).trim();
    const { specifiedBeatmap, p1: parsedP1, p2: parsedP2 } = parseVersusArgs(rawAfterCmd);

    let beatmapId = null;
    let resolvedBeatmap = null;
    if (specifiedBeatmap) {
      try {
        const resolved = await osuApi.resolveBeatmap(specifiedBeatmap);
        if (resolved?.id) {
          beatmapId = resolved.id;
          resolvedBeatmap = resolved;
        }
      } catch (_) { }
    }

    // If no beatmap in args, check if this message is a reply to a message containing a beatmap
    if (!beatmapId && message.reference && message.reference.messageId) {
      const targetMessage = await message.channel?.messages?.fetch(message.reference.messageId).catch(() => null);
      if (targetMessage) {
        beatmapId = await extractBeatmapFromMessage(targetMessage, osuApi);
      }
    }

    // Determine Player 1 and Player 2
    let p1 = parsedP1;
    let p2 = parsedP2;

    if (!p1 && p2) {
      const linked = getLinkedUser(message.author.id);
      if (linked) {
        p1 = linked.osuUsername;
      } else {
        return message.reply({ content: t(lang, 'versus_no_players') });
      }
    } else if (!p1 || !p2) {
      return message.reply({ content: t(lang, 'versus_no_players') });
    }

    try {
      await message.channel.sendTyping().catch(() => { });

      const [u1, u2] = await Promise.all([
        osuApi.getUser(p1),
        osuApi.getUser(p2)
      ]);

      if (u1.id === u2.id) {
        return message.reply({ content: t(lang, 'versus_same_player') });
      }

      const [topScores1, topScores2] = await Promise.all([
        osuApi.getUserBestScore(u1.id, 25).catch(() => []),
        osuApi.getUserBestScore(u2.id, 25).catch(() => [])
      ]);

      // Case A: Beatmap Versus Mode
      if (beatmapId) {
        const bm = resolvedBeatmap || await osuApi.getBeatmap(beatmapId).catch(() => null);
        if (!bm) {
          return message.reply({ content: t(lang, 'beatmap_error', { message: t(lang, 'beatmap_not_found') }) });
        }

        const [sc1, sc2] = await Promise.all([
          osuApi.getUserBeatmapScore(beatmapId, u1.id).catch(() => null),
          osuApi.getUserBeatmapScore(beatmapId, u2.id).catch(() => null)
        ]);

        if (!sc1 && !sc2) {
          const mapTitle = `${bm.beatmapset?.title || bm.title} [${bm.version}]`;
          return message.reply({
            content: t(lang, 'versus_neither_scores', {
              p1: u1.username,
              p2: u2.username,
              beatmap: mapTitle
            })
          });
        }

        if (sc1) {
          sc1.user = u1;
          sc1.beatmap_id = sc1.beatmap_id || bm.id;
          sc1.beatmap = { ...bm };
          if (!sc1.beatmapset && bm.beatmapset) sc1.beatmapset = bm.beatmapset;
          await osuApi.enrichScoreWithBeatmapAndMods(sc1);
        }

        if (sc2) {
          sc2.user = u2;
          sc2.beatmap_id = sc2.beatmap_id || bm.id;
          sc2.beatmap = { ...bm };
          if (!sc2.beatmapset && bm.beatmapset) sc2.beatmapset = bm.beatmapset;
          await osuApi.enrichScoreWithBeatmapAndMods(sc2);
        }

        const imageBuffer = await generateVersusCard({
          user1: u1,
          user2: u2,
          score1: sc1,
          score2: sc2,
          beatmap: bm,
          topScores1,
          topScores2
        }, { lang });

        const attachment = new AttachmentBuilder(imageBuffer, { name: `versus_${u1.username}_vs_${u2.username}_bm${beatmapId}.png` });
        return message.reply({ files: [attachment] });
      }

      // Case B: Profile Showdown Mode (No Beatmap)
      const imageBuffer = await generateVersusCard({
        user1: u1,
        user2: u2,
        topScores1,
        topScores2
      }, { lang });

      const attachment = new AttachmentBuilder(imageBuffer, { name: `versus_${u1.username}_vs_${u2.username}.png` });
      return message.reply({ files: [attachment] });
    } catch (err) {
      console.error(`Error in ;${cmd}:`, err.message);
      return message.reply({ content: t(lang, 'versus_error', { message: formatError(lang, err) }) }).catch(() => { });
    }
  }

  // 8. Beatmap: ;b, ;map, ;beatmap
  if (['b', 'map', 'beatmap'].includes(cmd)) {
    if (args.length === 0) {
      return message.reply({ content: t(lang, 'beatmap_invalid_input') });
    }
    const inputStr = args[0];
    const parsed = parseBeatmapInput(inputStr);
    if (!parsed) return message.reply({ content: t(lang, 'beatmap_invalid_input') });

    const rawMods = args.slice(1).join(' ');
    const cleanMods = extractModsFromText(rawMods).length > 0 ? extractModsFromText(rawMods) : parseMods(rawMods);

    try {
      await message.channel.sendTyping().catch(() => { });
      const beatmap = await osuApi.resolveBeatmap(parsed);
      if (cleanMods.length > 0 && beatmap.id) {
        try {
          const attrs = await osuApi.getBeatmapAttributes(beatmap.id, cleanMods, beatmap.mode);
          if (attrs?.star_rating) beatmap.modded_difficulty_rating = attrs.star_rating;
        } catch (_) { }
      }
      const imageBuffer = await generateBeatmapCard(beatmap, { mods: cleanMods, lang });
      const attachment = new AttachmentBuilder(imageBuffer, { name: `beatmap_${beatmap.id}.png` });
      const row = createBeatmapButtons(beatmap, inputStr, lang);
      return message.reply({ files: [attachment], components: [row] });
    } catch (err) {
      console.error(`Error in ;${cmd}:`, err.message);
      return message.reply({ content: t(lang, 'beatmap_error', { message: formatError(lang, err) }) }).catch(() => { });
    }
  }

  // 6. Link Account: ;link <username>
  if (cmd === 'link') {
    if (args.length === 0) {
      return message.reply({ content: t(lang, 'link_missing_username') });
    }
    const username = args.join(' ');
    try {
      await message.channel.sendTyping().catch(() => { });
      const user = await osuApi.getUser(username);
      linkUser(message.author.id, user.id, user.username, message.guildId);
      if (message.guildId) invalidateGuildMemberCache(message.guildId);
      const rankStr = user.statistics?.global_rank
        ? t(lang, 'link_rank_suffix', { rank: user.statistics.global_rank.toLocaleString() })
        : '';
      return message.reply({ content: t(lang, 'link_success', { username: user.username, rank: rankStr }) });
    } catch (err) {
      return message.reply({ content: t(lang, 'link_error', { message: formatError(lang, err) }) }).catch(() => { });
    }
  }

  // 8. Unlink Account: ;unlink
  if (cmd === 'unlink') {
    const success = unlinkUser(message.author.id);
    if (success && message.guildId) invalidateGuildMemberCache(message.guildId);
    return message.reply({ content: success ? t(lang, 'unlink_success') : t(lang, 'unlink_not_linked') });
  }

  // 8b. Beatmap & Server Leaderboards: ;lb, ;glb, ;leaderboard, ;slb, ;serverlb, ;servertop, ;stop
  if (['lb', 'glb', 'leaderboard', 'slb', 'serverlb', 'servertop', 'stop'].includes(cmd)) {
    // Interactive Help Guide (;lb help / ;slb help / ;slb pp help)
    const isLbHelpArg =
      (args.length === 1 && ['help', 'h', '-h', '--help', '?'].includes(args[0].toLowerCase())) ||
      (args.length === 2 && args[0].toLowerCase() === 'pp' && ['help', 'h', '-h', '--help', '?'].includes(args[1].toLowerCase()));
    if (isLbHelpArg) {
      try {
        return await message.reply(createLbHelpMessage(lang));
      } catch (err) {
        if (err.code === 50013 || err.message?.includes('Missing Permissions')) {
          return await message.reply({ content: createLbHelpPlainText(lang) }).catch(() => { });
        }
        throw err;
      }
    }

    let defaultScope = 'global';
    if (['slb', 'serverlb'].includes(cmd)) defaultScope = 'server';
    if (['servertop', 'stop'].includes(cmd)) defaultScope = 'server_pp';

    const lbOpts = parseLeaderboardArgs(args, defaultScope);

    // Case A: Server Overall PP Leaderboard (;slb pp / ;servertop)
    if (lbOpts.scope === 'server_pp') {
      if (!message.guild) {
        return message.reply({ content: t(lang, 'lb_server_only') });
      }

      try {
        await message.channel.sendTyping().catch(() => { });
        const ppData = await fetchServerPpLeaderboardData({
          osuApi,
          guild: message.guild,
          callerDiscordId: message.author.id,
          opts: lbOpts
        });

        if (ppData.linkedGuildMembersCount === 0) {
          return message.reply({ content: t(lang, 'lb_server_no_linked') });
        }

        const filterTags = formatLeaderboardFilterTags(lbOpts, lang);
        const guildInfo = {
          name: message.guild.name,
          iconUrl: message.guild.iconURL({ extension: 'png', size: 256 }),
          bannerUrl: message.guild.bannerURL({ extension: 'png', size: 1024 })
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
          name: `servertop_${message.guild.id}_p${ppData.currentPage}.png`
        });
        const components = createServerPpLeaderboardComponents({
          currentPage: ppData.currentPage,
          totalPages: ppData.totalPages,
          sort: ppData.sort,
          mode: ppData.mode
        });

        const calloutEmbed = createServerTopCalloutEmbed(lang);
        try {
          return await message.reply({
            files: [attachment],
            embeds: [calloutEmbed],
            components
          });
        } catch (embedErr) {
          if (embedErr.code === 50013 || embedErr.message?.includes('Missing Permissions')) {
            return await message.reply({
              content: t(lang, 'servertop_callout_desc'),
              files: [attachment],
              components
            });
          }
          throw embedErr;
        }
      } catch (err) {
        console.error(`Error in ;${cmd} (server_pp):`, err.message);
        return message.reply({ content: t(lang, 'lb_error', { message: formatError(lang, err) }) }).catch(() => { });
      }
    }

    // Case B: Beatmap Leaderboard (Global or Server) — strictly requires a reply OR explicit beatmap link/ID
    if (lbOpts.scope === 'server' && !message.guild) {
      return message.reply({ content: t(lang, 'lb_server_only') });
    }

    const hasReplyRef = Boolean(message.reference && message.reference.messageId);
    if (!lbOpts.beatmapInput && !hasReplyRef) {
      if (lbOpts.invalidArg) {
        return message.reply({ content: t(lang, 'beatmap_invalid_input') });
      }
      return message.reply({ content: t(lang, 'lb_no_beatmap') });
    }

    try {
      await message.channel.sendTyping().catch(() => { });
      const { beatmapId, beatmap: preloadedBm } = await resolveTargetBeatmapId({
        beatmapInput: lbOpts.beatmapInput,
        message,
        osuApi
      });

      if (!beatmapId) {
        return message.reply({ content: t(lang, 'lb_no_beatmap') });
      }

      const lbData = await fetchBeatmapLeaderboardData({
        osuApi,
        beatmapId,
        preloadedBeatmap: preloadedBm,
        scope: lbOpts.scope,
        guild: message.guild,
        callerDiscordId: message.author.id,
        opts: lbOpts
      });

      const filterTags = formatLeaderboardFilterTags(lbOpts, lang);
      const imageBuffer = await generateBeatmapLeaderboardCard(lbData.beatmap, lbData.pageScores, {
        lang,
        scope: lbData.scope,
        guildName: message.guild?.name || t(lang, 'default_server_name'),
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
        inGuild: Boolean(message.guild),
        lang
      });

      return message.reply({ files: [attachment], components });
    } catch (err) {
      console.error(`Error in ;${cmd}:`, err.message);
      return message.reply({ content: t(lang, 'lb_error', { message: formatError(lang, err) }) }).catch(() => { });
    }
  }

  // 9. GitHub Repository: ;github, ;repo
  if (['github', 'repo'].includes(cmd)) {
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

    try {
      return await message.reply({
        embeds: [embed],
        components: [row]
      });
    } catch (err) {
      if (err.code === 50013 || err.message?.includes('Missing Permissions')) {
        return await message.reply({
          content: `**${t(lang, 'github_embed_title')}**\n${t(lang, 'github_embed_desc')}`
        }).catch(() => { });
      }
      throw err;
    }
  }

  // 10. About / Bot Info: ;about, ;info, ;botinfo
  if (['about', 'info', 'botinfo'].includes(cmd)) {
    const aboutData = createAboutMessage(lang, message.client.user?.id);
    try {
      return await message.reply(aboutData);
    } catch (err) {
      if (err.code === 50013 || err.message?.includes('Missing Permissions')) {
        return await message.reply({ content: createAboutPlainText(lang, message.client.user?.id) }).catch(() => { });
      }
      throw err;
    }
  }

  // 11. Help: ;help, ;h, ;commands (also supports ;help lb / ;help slb / ;help rl)
  if (['help', 'h', 'commands'].includes(cmd)) {
    const topic = args[0]?.toLowerCase();
    const isLbTopic = ['lb', 'glb', 'leaderboard', 'slb', 'serverlb', 'servertop', 'stop'].includes(topic);
    const isRlTopic = ['rl', 'recentlist', 'rslist'].includes(topic);

    const payload = isLbTopic
      ? createLbHelpMessage(lang)
      : isRlTopic
        ? createRlHelpMessage(lang)
        : createHelpMessage(lang);
    const plainText = isLbTopic
      ? createLbHelpPlainText(lang)
      : isRlTopic
        ? createRlHelpPlainText(lang)
        : createHelpPlainText(lang);

    try {
      return await message.reply(payload);
    } catch (err) {
      if (err.code === 50013 || err.message?.includes('Missing Permissions')) {
        return await message.reply({ content: plainText }).catch(() => { });
      }
      throw err;
    }
  }

  // 12. Language: ;lang, ;language (;lang en / ;lang id switches directly)
  if (['lang', 'language'].includes(cmd)) {
    const chosen = normalizeLanguageInput(args[0]);
    if (chosen) {
      setUserLanguage(message.author.id, chosen);
      return message.reply({
        content: t(chosen, chosen === 'id' ? 'lang_changed_id' : 'lang_changed_en')
      });
    }

    try {
      return await message.reply(createLanguagePicker(lang, message.author.id));
    } catch (err) {
      if (err.code === 50013 || err.message?.includes('Missing Permissions')) {
        return await message.reply({ content: t(lang, 'lang_prefix_usage') }).catch(() => { });
      }
      throw err;
    }
  }

  // 13. Live Session Tracker hint: ;track
  if (cmd === 'track') {
    return await message.reply({
      content: t(lang, 'track_prefix_hint')
    });
  }

  // 14. Patch Notes: ;patch notes [version|list|latest], ;patch [ver], ;patchnotes, ;changelog, ;pn
  if (['patch', 'patchnotes', 'changelog', 'pn'].includes(cmd)) {
    const parsed = parsePatchNotesArgs(args);
    const payload = createPatchNotesMessage(parsed, lang);
    try {
      return await message.reply(payload);
    } catch (err) {
      if (err.code === 50013 || err.message?.includes('Missing Permissions')) {
        return await message.reply({ content: createPatchNotesPlainText(parsed, lang) }).catch(() => { });
      }
      throw err;
    }
  }

  // Not a recognised prefix command
  return false;
}

module.exports = {
  handlePrefixCommand,
  parseMiniScoreArgs,
  parseVersusArgs,
  parseTopArgs
};
