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
const { createAboutMessage } = require('./aboutEmbed');
const {
  getLinkedUser,
  linkUser,
  recordUserGuild,
  unlinkUser,
  getUserLanguage
} = require('./database');
const {
  parseBeatmapInput,
  parseScoreInput,
  parseMods,
  extractModsFromText,
  getCanonicalBeatmapUrl,
  getCanonicalScoreUrl,
  extractBeatmapFromMessage,
  extractBeatmapAndPlayerFromMessage
} = require('./utils');
const { t } = require('./i18n');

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

/**
 * Handle prefix commands starting with ';'
 * @param {import('discord.js').Message} message 
 * @param {object} osuApi 
 */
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
    let player = null;
    let topIndex = null;
    let scoreInput = null;

    if (args.length === 0) {
      // Defaults to linked user
    } else if (args.length === 1) {
      const parsedScore = parseScoreInput(args[0]);
      if (parsedScore && (args[0].includes('scores') || parseInt(args[0], 10) > 100000)) {
        scoreInput = args[0];
      } else if (/^\d+$/.test(args[0]) && parseInt(args[0], 10) <= 100) {
        topIndex = parseInt(args[0], 10);
      } else {
        player = args[0];
      }
    } else {
      if (/^\d+$/.test(args[0]) && parseInt(args[0], 10) <= 100) {
        topIndex = parseInt(args[0], 10);
        player = args.slice(1).join(' ');
      } else if (/^\d+$/.test(args[args.length - 1]) && parseInt(args[args.length - 1], 10) <= 100) {
        topIndex = parseInt(args[args.length - 1], 10);
        player = args.slice(0, -1).join(' ');
      } else {
        player = args.join(' ');
      }
    }

    try {
      // Case A: Specific score link or ID
      if (scoreInput) {
        const parsed = parseScoreInput(scoreInput);
        if (!parsed) return message.reply({ content: t(lang, 'scorecard_invalid_input') });
        const scoreId = typeof parsed === 'object' ? parsed.id : parsed;
        const scoreMode = typeof parsed === 'object' ? parsed.mode : null;

        await message.channel.sendTyping().catch(() => { });
        const score = await osuApi.getScore(scoreId, scoreMode);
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
      return message.reply({ content: t(lang, 'recent_error', { message: err.message }) }).catch(() => { });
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
      return message.reply({ content: t(lang, 'recent_error', { message: err.message }) }).catch(() => { });
    }
  }

  // 2b. Recent List (15 Plays Card with combo filters): ;rl, ;recentlist
  if (['rl', 'recentlist', 'rslist'].includes(cmd)) {
    // Subcommand: ;rl help / ;rl -h / ;rl ?
    if (args.length === 1 && ['help', 'h', '-h', '--help', '?'].includes(args[0].toLowerCase())) {
      const isId = lang === 'id';
      const rlHelpEmbed = new EmbedBuilder()
        .setColor('#38bdf8')
        .setTitle(isId ? '📋 Panduan Perintah `;rl` (Recent List)' : '📋 `;rl` (Recent List) Command Guide')
        .setDescription(
          isId
            ? 'Menampilkan daftar hingga **15 skor terbaru** dalam bentuk kartu visual modern.\nSemua opsi di bawah dapat **dikombinasikan bebas** dalam urutan apa pun!\n\n**Format Dasar:** `;rl [player] [jumlah 1-15] [opsi=nilai ...]`'
            : 'Displays up to **15 recent plays** in a sleek visual card.\nAll options below can be **freely combined** in any order!\n\n**Base Format:** `;rl [player] [count 1-15] [option=value ...]`'
        )
        .addFields(
          {
            name: isId ? '🎯 Filter Status Skor & Combo' : '🎯 Score & Combo Filters',
            value:
              '`pass=true` / `pass=false` — ' + (isId ? 'Hanya skor lulus / hanya gagal' : 'Passed plays only / failed only') + '\n' +
              '`fail=true` — ' + (isId ? 'Hanya skor gagal (`F`)' : 'Failed plays (`F`) only') + '\n' +
              '`fc=true` — ' + (isId ? 'Hanya skor Full Combo' : 'Full Combo plays only') + '\n' +
              '`choke=true` — ' + (isId ? 'Hanya skor nyaris FC (miss sedikit / sliderbreak)' : 'Choke plays only (low miss / sliderbreak)'),
            inline: false
          },
          {
            name: isId ? '🔃 Pengurutan (`sort=`)' : '🔃 Sorting (`sort=`)',
            value:
              '`sort=pp` — ' + (isId ? 'PP tertinggi di sesi ini' : 'Highest PP in session') + '\n' +
              '`sort=acc` — ' + (isId ? 'Akurasi tertinggi' : 'Highest accuracy') + '\n' +
              '`sort=sr` — ' + (isId ? 'Star Rating tertinggi' : 'Highest Star Rating') + '\n' +
              '`sort=combo` | `sort=score` | `sort=miss`',
            inline: false
          },
          {
            name: isId ? '🛠️ Filter Mods, Beatmap, Grade & Mode' : '🛠️ Mods, Beatmap, Grade & Mode',
            value:
              '`mods=HDDT` / `+HDDT` — ' + (isId ? 'Mengandung mod tersebut (`!`: harus persis, cth `+HDDT!`)' : 'Includes mods (`!`: exact match, e.g. `+HDDT!`)') + '\n' +
              '`mods=NM` / `+NM` — ' + (isId ? 'Khusus NoMod' : 'NoMod only') + '\n' +
              '`ranked=true` / `ranked=false` — ' + (isId ? 'Khusus map Ranked / Unranked' : 'Ranked / Unranked maps only') + '\n' +
              '`status=loved` — ' + (isId ? 'Status spesifik (`ranked`, `loved`, `qualified`, `graveyard`)' : 'Specific map status (`ranked`, `loved`, `qualified`, `graveyard`)') + '\n' +
              '`grade=S` / `min_grade=A` — ' + (isId ? 'Filter grade spesifik atau minimal grade' : 'Specific grade or minimum grade (`SS`, `S`, `A`, `B`, `C`, `D`, `F`)') + '\n' +
              '`mode=osu` — ' + (isId ? 'Pilih mode (`osu`, `taiko`, `catch`, `mania`)' : 'Game mode (`osu`, `taiko`, `catch`, `mania`)'),
            inline: false
          },
          {
            name: isId ? '💡 Contoh Kombinasi' : '💡 Combo Examples',
            value:
              '• `;rl pass=true`\n' +
              '• `;rl fc=true ranked=true`\n' +
              '• `;rl mrekk pass=true sort=pp +HDDT`\n' +
              '• `;rl WhiteCat choke=true 10`\n' +
              '• `;rl mode=mania min_grade=S`',
            inline: false
          }
        )
        .setFooter({
          text: isId
            ? 'Tip: Gunakan /recentlist jika ingin memakai menu slash command!'
            : 'Tip: You can also use /recentlist via Discord slash commands!'
        });

      try {
        return await message.reply({ embeds: [rlHelpEmbed] });
      } catch (err) {
        if (err.code === 50013 || err.message?.includes('Missing Permissions')) {
          const plainRlHelp = isId
            ? `📋 **Panduan \`;rl\` (Recent List - Maks 15 Skor)**\n` +
              `Format: \`;rl [player] [1-15] [opsi...]\`\n\n` +
              `• **Filter Skor:** \`pass=true\`, \`fail=true\`, \`fc=true\`, \`choke=true\`\n` +
              `• **Urutan:** \`sort=pp\`, \`sort=acc\`, \`sort=sr\`, \`sort=combo\`, \`sort=miss\`\n` +
              `• **Mods:** \`mods=HDDT\` / \`+HDDT\`, \`+HDDT!\` (persis), \`+NM\`\n` +
              `• **Map & Grade:** \`ranked=true\`, \`status=loved\`, \`grade=S\`, \`min_grade=A\`\n` +
              `• **Mode:** \`mode=osu\`, \`mode=taiko\`, \`mode=catch\`, \`mode=mania\`\n\n` +
              `💡 *Contoh: \`;rl mrekk pass=true sort=pp +HDDT\`*`
            : `📋 **\`;rl\` Guide (Recent List - Up to 15 Plays)**\n` +
              `Format: \`;rl [player] [1-15] [options...]\`\n\n` +
              `• **Score Filters:** \`pass=true\`, \`fail=true\`, \`fc=true\`, \`choke=true\`\n` +
              `• **Sorting:** \`sort=pp\`, \`sort=acc\`, \`sort=sr\`, \`sort=combo\`, \`sort=miss\`\n` +
              `• **Mods:** \`mods=HDDT\` / \`+HDDT\`, \`+HDDT!\` (exact), \`+NM\`\n` +
              `• **Map & Grade:** \`ranked=true\`, \`status=loved\`, \`grade=S\`, \`min_grade=A\`\n` +
              `• **Mode:** \`mode=osu\`, \`mode=taiko\`, \`mode=catch\`, \`mode=mania\`\n\n` +
              `💡 *Example: \`;rl mrekk pass=true sort=pp +HDDT\`*`;
          return await message.reply({ content: plainRlHelp }).catch(() => { });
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
      return message.reply({ content: t(lang, 'recent_error', { message: err.message }) }).catch(() => { });
    }
  }

  // 3. Top Plays (Leaderboard): ;t, ;top, ;best
  if (['t', 'top', 'best'].includes(cmd)) {
    let player = null;
    let count = 10;

    if (args.length === 0) {
      // defaults
    } else if (args.length === 1) {
      if (/^\d+$/.test(args[0]) && parseInt(args[0], 10) >= 1 && parseInt(args[0], 10) <= 10) {
        count = parseInt(args[0], 10);
      } else {
        player = args[0];
      }
    } else {
      if (/^\d+$/.test(args[0]) && parseInt(args[0], 10) >= 1 && parseInt(args[0], 10) <= 10) {
        count = parseInt(args[0], 10);
        player = args.slice(1).join(' ');
      } else if (/^\d+$/.test(args[args.length - 1]) && parseInt(args[args.length - 1], 10) >= 1 && parseInt(args[args.length - 1], 10) <= 10) {
        count = parseInt(args[args.length - 1], 10);
        player = args.slice(0, -1).join(' ');
      } else {
        player = args.join(' ');
      }
    }

    if (!player) {
      const linked = getLinkedUser(message.author.id);
      if (!linked) return message.reply({ content: t(lang, 'top_not_linked') });
      player = linked.osuUsername;
    }

    try {
      await message.channel.sendTyping().catch(() => { });
      const user = await osuApi.getUser(player);
      const scores = await osuApi.getUserBestScore(user.id, count);
      if (!scores || scores.length === 0) {
        return message.reply({ content: t(lang, 'top_no_scores', { username: user.username }) });
      }

      for (const s of scores) {
        await osuApi.enrichScoreWithBeatmapAndMods(s);
      }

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
      return message.reply({ content: t(lang, 'top_error', { message: err.message }) }).catch(() => { });
    }
  }

  // 4. Specific Score: ;s, ;score, ;scorecard
  if (['s', 'score', 'scorecard'].includes(cmd)) {
    if (args.length === 0) {
      return message.reply({ content: t(lang, 'scorecard_invalid_input') });
    }
    const input = args[0];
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
      return message.reply({ content: t(lang, 'scorecard_error', { message: err.message }) }).catch(() => { });
    }
  }

  // 5. Profile Card: ;pcard, ;profile, ;p, ;user
  if (['pcard', 'profile', 'p', 'user'].includes(cmd)) {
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
      return message.reply({ content: t(lang, 'profile_error', { message: err.message }) }).catch(() => { });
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

    if (specifiedBeatmap) {
      try {
        const resolved = await osuApi.resolveBeatmap(specifiedBeatmap);
        if (resolved?.id) beatmapId = resolved.id;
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
        const bm = await osuApi.getBeatmap(beatmapId).catch(() => null);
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
      await osuApi.enrichScoreWithBeatmapAndMods(score);

      const imageBuffer = await generateScoreCard(score, user, { lang });
      const attachment = new AttachmentBuilder(imageBuffer, { name: `compare_${user.username}_bm${beatmapId}_${score.id || 'score'}.png` });
      const row = createScoreButtons(score, null, lang);

      return message.reply({ files: [attachment], components: [row] });
    } catch (err) {
      console.error(`Error in ;${cmd}:`, err.message);
      return message.reply({ content: t(lang, 'compare_error', { message: err.message }) }).catch(() => { });
    }
  }

  // 7. Versus Command: ;vs, ;versus
  if (['vs', 'versus'].includes(cmd)) {
    let specifiedBeatmap = null;
    const playerTokens = [];

    for (const arg of args) {
      const parsedBm = parseBeatmapInput(arg);
      if (parsedBm) {
        specifiedBeatmap = parsedBm;
      } else {
        playerTokens.push(arg);
      }
    }

    let beatmapId = null;
    if (specifiedBeatmap) {
      try {
        const resolved = await osuApi.resolveBeatmap(specifiedBeatmap);
        if (resolved?.id) beatmapId = resolved.id;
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
    let p1 = null;
    let p2 = null;

    if (playerTokens.length >= 2) {
      p1 = playerTokens[0];
      p2 = playerTokens.slice(1).join(' ');
    } else if (playerTokens.length === 1) {
      const linked = getLinkedUser(message.author.id);
      if (linked) {
        p1 = linked.osuUsername;
        p2 = playerTokens[0];
      } else {
        return message.reply({ content: t(lang, 'versus_no_players') });
      }
    } else {
      return message.reply({ content: t(lang, 'versus_no_players') });
    }

    try {
      await message.channel.sendTyping().catch(() => { });

      const [u1, u2] = await Promise.all([
        osuApi.getUser(p1),
        osuApi.getUser(p2)
      ]);

      const [topScores1, topScores2] = await Promise.all([
        osuApi.getUserBestScore(u1.id, 25).catch(() => []),
        osuApi.getUserBestScore(u2.id, 25).catch(() => [])
      ]);

      if (u1.id === u2.id) {
        return message.reply({ content: t(lang, 'versus_same_player') });
      }

      // Case A: Beatmap Versus Mode
      if (beatmapId) {
        const bm = await osuApi.getBeatmap(beatmapId).catch(() => null);
        if (!bm) {
          return message.reply({ content: t(lang, 'beatmap_error', { message: 'Beatmap not found' }) });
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
          sc1.beatmap = bm;
          await osuApi.enrichScoreWithBeatmapAndMods(sc1);
        }

        if (sc2) {
          sc2.user = u2;
          sc2.beatmap = bm;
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
      return message.reply({ content: t(lang, 'versus_error', { message: err.message }) }).catch(() => { });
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
      return message.reply({ content: t(lang, 'beatmap_error', { message: err.message }) }).catch(() => { });
    }
  }

  // 6. Link Account: ;link <username>
  if (cmd === 'link') {
    if (args.length === 0) {
      return message.reply({ content: lang === 'id' ? 'ℹ️ Masukkan username osu! kamu: `;link <username>`' : 'ℹ️ Please specify your osu! username: `;link <username>`' });
    }
    const username = args.join(' ');
    try {
      await message.channel.sendTyping().catch(() => { });
      const user = await osuApi.getUser(username);
      linkUser(message.author.id, user.id, user.username, message.guildId);
      if (message.guildId) invalidateGuildMemberCache(message.guildId);
      const rankStr = user.statistics?.global_rank ? ` (Rank: #${user.statistics.global_rank.toLocaleString()})` : '';
      return message.reply({ content: t(lang, 'link_success', { username: user.username, rank: rankStr }) });
    } catch (err) {
      return message.reply({ content: t(lang, 'link_error', { message: err.message }) }).catch(() => { });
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
    const isId = lang === 'id';

    // Interactive Help Guide (;lb help / ;slb help)
    if (args.length === 1 && ['help', 'h', '-h', '--help', '?'].includes(args[0].toLowerCase())) {
      const lbHelpEmbed = new EmbedBuilder()
        .setColor('#38bdf8')
        .setTitle(isId ? '🏆 Panduan Perintah Leaderboard (`;lb` & `;slb`)' : '🏆 Leaderboard Commands Guide (`;lb` & `;slb`)')
        .setDescription(
          isId
            ? 'Tampilkan kartu visual **Leaderboard Beatmap (Global / Server)** atau **Leaderboard Total PP Server Discord** lengkap dengan filter mod, pengurutan, dan tombol interaktif!\n\n' +
              '**Format Beatmap:** `;lb [beatmap] [opsi...]` *(Global)* • `;slb [beatmap] [opsi...]` *(Server)*\n' +
              '**Format Server PP:** `;slb pp [opsi...]` atau `;servertop [opsi...]`'
            : 'Display frosted-glass **Beatmap Leaderboards (Global / Server)** or **Discord Server Overall PP Leaderboards** with mod filters, custom sorting, and interactive buttons!\n\n' +
              '**Beatmap Format:** `;lb [beatmap] [options...]` *(Global)* • `;slb [beatmap] [options...]` *(Server)*\n' +
              '**Server PP Format:** `;slb pp [options...]` or `;servertop [options...]`'
        )
        .addFields(
          {
            name: isId ? '🌐 Cakupan Leaderboard' : '🌐 Leaderboard Scopes',
            value:
              '`;lb <map>` / `;lb` *(reply)* — ' + (isId ? 'Top 50 Global (skor mode Lazer + `+CL`) & pin skor terbaik kamu' : 'Global Top 50 (Lazer score + `+CL`) & your pinned PB (reply or pass map ID/URL)') + '\n' +
              '`;slb <map>` / `;slb` *(reply)* — ' + (isId ? 'Adu skor beatmap antar member server Discord yang sudah `;link`' : 'Rank linked Discord server members against each other on a beatmap') + '\n' +
              '`;slb pp` / `;servertop` — ' + (isId ? 'Peringkat Total PP & statistik Bancho seluruh member server Discord' : 'Overall Total PP & Bancho stats ranking across the Discord server'),
            inline: false
          },
          {
            name: isId ? '🛠️ Filter Mods, Combo & Pengurutan' : '🛠️ Mods, Combo & Sorting Options',
            value:
              '`+HDDT` / `mods=HDDT` — ' + (isId ? 'Filter mod (`+HDDT!` untuk persis, `+NM` untuk NoMod, `+CL` untuk Stable/Classic)' : 'Filter mods (`+HDDT!` for exact match, `+NM` for NoMod, `+CL` for Stable/Classic)') + '\n' +
              '`fc=true` — ' + (isId ? 'Hanya skor Full Combo' : 'Full Combo plays only') + '\n' +
              '`sort=score|pp|acc|combo|miss` — ' + (isId ? 'Urutan skor pada Beatmap Leaderboard' : 'Sort order on Beatmap Leaderboards') + '\n' +
              '`sort=pp|acc|playcount|playtime` — ' + (isId ? 'Urutan pada `;slb pp` / `;servertop`' : 'Sort order on `;slb pp` / `;servertop`') + '\n' +
              '`mode=osu|taiko|catch|mania` • `page=1..N`',
            inline: false
          },
          {
            name: isId ? '💡 Contoh Penggunaan' : '💡 Examples',
            value:
              '• `;lb` *(wajib sambil reply pesan skor/map)*\n' +
              '• `;slb +HDDT sort=pp` *(sambil reply pesan skor/map)*\n' +
              '• `;lb 129891 +HR fc=true`\n' +
              '• `;slb pp` • `;servertop sort=playtime mania`',
            inline: false
          }
        )
        .setFooter({
          text: isId
            ? 'Tip: Gunakan tombol 🌐 Global / 🏠 Server di bawah kartu untuk berpindah tampilan secara instan!'
            : 'Tip: Click the 🌐 Global / 🏠 Server button below any beatmap leaderboard card to switch views instantly!'
        });

      try {
        return await message.reply({ embeds: [lbHelpEmbed] });
      } catch (err) {
        if (err.code === 50013 || err.message?.includes('Missing Permissions')) {
          const plainLbHelp = isId
            ? `🏆 **Panduan Leaderboard (\`;lb\` & \`;slb\`)**\n` +
              `• \`;lb [map] [opsi]\` : Leaderboard Global + pin PB kamu\n` +
              `• \`;slb [map] [opsi]\` : Leaderboard Beatmap Server Discord\n` +
              `• \`;slb pp\` / \`;servertop\` : Leaderboard Total PP Server Discord\n` +
              `• **Opsi:** \`+HDDT\`, \`+HDDT!\`, \`+NM\`, \`fc=true\`, \`sort=pp|acc|score|combo\`, \`mode=osu|taiko|catch|mania\``
            : `🏆 **Leaderboard Guide (\`;lb\` & \`;slb\`)**\n` +
              `• \`;lb [map] [options]\` : Global Beatmap Leaderboard + pinned PB\n` +
              `• \`;slb [map] [options]\` : Discord Server Beatmap Leaderboard\n` +
              `• \`;slb pp\` / \`;servertop\` : Discord Server Overall PP Leaderboard\n` +
              `• **Options:** \`+HDDT\`, \`+HDDT!\`, \`+NM\`, \`fc=true\`, \`sort=pp|acc|score|combo\`, \`mode=osu|taiko|catch|mania\``;
          return await message.reply({ content: plainLbHelp }).catch(() => { });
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
        return message.reply({ content: t(lang, 'lb_error', { message: err.message }) }).catch(() => { });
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
        guildName: message.guild?.name || 'Discord Server',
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
      return message.reply({ content: t(lang, 'lb_error', { message: err.message }) }).catch(() => { });
    }
  }

  // 9. GitHub Repository: ;github, ;repo
  if (['github', 'repo'].includes(cmd)) {
    const embed = new EmbedBuilder()
      .setColor('#38bdf8')
      .setTitle(t(lang, 'github_embed_title'))
      .setDescription(t(lang, 'github_embed_desc'))
      .setThumbnail('https://i.imgur.com/WujKXUK.jpeg')
      .setFooter({ text: 'Created with ❤️ by @noeltamba & @hyzity' });

    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setLabel(t(lang, 'btn_view_github'))
        .setStyle(ButtonStyle.Link)
        .setURL('https://github.com/noeltamba/osu-Beatmap-Card-Generator-Discord-Bot')
    );

    return message.reply({
      embeds: [embed],
      components: [row]
    });
  }

  // 10. About / Bot Info: ;about, ;info, ;botinfo
  if (['about', 'info', 'botinfo'].includes(cmd)) {
    const aboutData = createAboutMessage(lang, message.client.user?.id);
    return message.reply(aboutData);
  }

  // 11. Help: ;help, ;h, ;commands
  if (['help', 'h', 'commands'].includes(cmd)) {
    const isId = lang === 'id';
    const embed = new EmbedBuilder()
      .setColor('#38bdf8')
      .setTitle(isId ? '⚡ Columbina Bot - Daftar Perintah Prefix (;)' : '⚡ Columbina Bot - Prefix Commands (;)')
      .setDescription(
        isId
          ? 'Gunakan prefix `;` untuk memanggil perintah cepat langsung dari chat tanpa perlu slash command:\n'
          : 'Use the `;` prefix to quickly invoke commands directly in chat without opening slash menus:\n'
      )
      .addFields(
        {
          name: isId ? '🎴 Kartu Mini Skor' : '🎴 Mini Score Card',
          value: '`;m` - ' + (isId ? 'Skor mini terbaru kamu' : 'Your recent mini score') + '\n' +
            '`;m <player>` - ' + (isId ? 'Skor mini terbaru pemain' : 'Player\'s recent mini score') + '\n' +
            '`;m 1` atau `;m <player> 1` - ' + (isId ? 'Top play #1' : 'Top play #1') + '\n' +
            '`;m <link_skor>` - ' + (isId ? 'Kartu mini dari link skor' : 'Mini card from score link'),
          inline: false
        },
        {
          name: isId ? '📊 Skor Penuh, Profil & Leaderboard' : '📊 Full Score, Profile & Leaderboard',
          value:
            '`;lb [map] [opsi]` - ' + (isId ? 'Leaderboard Global beatmap + pin PB kamu (`;lb help` untuk panduan)' : 'Global beatmap leaderboard + pinned PB (`;lb help` for guide)') + '\n' +
            '`;slb [map] [opsi]` - ' + (isId ? 'Leaderboard beatmap antar member Server Discord (`;slb pp` untuk Total PP Server)' : 'Discord Server beatmap leaderboard (`;slb pp` for Server Total PP)') + '\n' +
            '`;vs <player>` - ' + (isId ? 'Tanding skor / profil head-to-head (opsional: reply beatmap)' : 'Head-to-head showdown on beatmap / profile') + '\n' +
            '`;c [player]` - ' + (isId ? 'Bandingkan / cek skor di beatmap (reply pesan bot apa pun)' : 'Compare / check best score on map (reply to any bot message)') + '\n' +
            '`;pcard [player]` - ' + (isId ? 'Kartu profil modern & breakdown skill (Aim, Speed, Acc)' : 'Modern profile card with Aim/Speed/Acc breakdown') + '\n' +
            '`;r [player]` - ' + (isId ? 'Kartu skor terbaru detail penuh' : 'Detailed recent score card') + '\n' +
            '`;rl [player] [opsi]` - ' + (isId ? 'Recent list 15 skor (ketik `;rl help` untuk daftar filter combo lengkap)' : 'Recent 15 plays list (type `;rl help` for full combo filter guide)') + '\n' +
            '`;t [player] [jumlah]` - ' + (isId ? 'Top plays pemain (1-10)' : 'Top performance plays (1-10)') + '\n' +
            '`;s <link_skor>` - ' + (isId ? 'Kartu skor dari link/ID' : 'Full score card from link/ID'),
          inline: false
        },
        {
          name: isId ? '🗺️ Beatmap, Profil & Info' : '🗺️ Beatmap, Profile & Info',
          value: '`;b <link/id> [+mods]` - ' + (isId ? 'Kartu informasi beatmap' : 'Beatmap info card with mods') + '\n' +
            '`;link <username>` - ' + (isId ? 'Tautkan akun osu! kamu' : 'Link your osu! account') + '\n' +
            '`;unlink` - ' + (isId ? 'Lepas tautan akun osu!' : 'Unlink your osu! account') + '\n' +
            '`;about` - ' + (isId ? 'Penjelasan & informasi lengkap Columbina Bot' : 'Detailed information & Columbina Bot guide') + '\n' +
            '`;github` - ' + (isId ? 'Link repositori GitHub bot' : 'Official GitHub repository link'),
          inline: false
        }
      )
      .setFooter({ text: isId ? 'Slash command (/) juga tetap aktif dan bisa digunakan!' : 'Slash commands (/) are also available!' });

    try {
      return await message.reply({ embeds: [embed] });
    } catch (err) {
      if (err.code === 50013 || err.message?.includes('Missing Permissions')) {
        const plainHelp = isId
          ? `⚡ **Columbina Bot - Perintah Prefix (;)**\n\n` +
          `• \`;about\` : Penjelasan & informasi lengkap Columbina Bot\n` +
          `• \`;lb [map] [opsi]\` : Leaderboard Global Beatmap (lihat \`;lb help\`)\n` +
          `• \`;slb [map]\` / \`;slb pp\` : Leaderboard Beatmap / Total PP Server Discord\n` +
          `• \`;vs <player> [player2]\` : Tanding skor/profil head-to-head (opsional reply beatmap)\n` +
          `• \`;c [player]\` : Bandingkan top skor di beatmap (reply pesan bot)\n` +
          `• \`;pcard [player]\` : Kartu Profil Modern (Aim, Speed, Acc Breakdown)\n` +
          `• \`;m [player] [top#]\` : Kartu Mini Skor (cth: \`;m\`, \`;m Utami 1\`)\n` +
          `• \`;r [player]\` : Kartu Skor Terbaru Lengkap\n` +
          `• \`;rl [player] [opsi]\` : Recent List 15 Skor (lihat \`;rl help\`)\n` +
          `• \`;t [player] [1-10]\` : Top Plays Leaderboard\n` +
          `• \`;b <link/id> [+mods]\` : Informasi Beatmap\n` +
          `• \`;s <link/id>\` : Kartu Skor dari link/ID\n` +
          `• \`;link <username>\` : Tautkan akun osu!\n` +
          `• \`;unlink\` : Lepas tautan akun osu!\n` +
          `• \`;github\` : Link repositori GitHub\n\n` +
          `💡 *Tip: Slash command (/) juga tetap aktif dan bisa digunakan kapan saja!*`
          : `⚡ **Columbina Bot - Prefix Commands (;)**\n\n` +
          `• \`;about\` : Detailed information & Columbina Bot guide\n` +
          `• \`;lb [map] [options]\` : Global Beatmap Leaderboard (see \`;lb help\`)\n` +
          `• \`;slb [map]\` / \`;slb pp\` : Discord Server Beatmap / Overall PP Leaderboard\n` +
          `• \`;vs <player> [player2]\` : Head-to-head showdown on beatmap/profile\n` +
          `• \`;c [player]\` : Compare personal best on beatmap (reply to bot message)\n` +
          `• \`;pcard [player]\` : Modern Profile Card (Aim, Speed, Acc Breakdown)\n` +
          `• \`;m [player] [top#]\` : Mini Score Card (e.g. \`;m\`, \`;m Utami 1\`)\n` +
          `• \`;r [player]\` : Detailed Recent Score Card\n` +
          `• \`;rl [player] [options]\` : Recent 15 Plays List (see \`;rl help\`)\n` +
          `• \`;t [player] [1-10]\` : Top Performance Plays\n` +
          `• \`;b <link/id> [+mods]\` : Beatmap Info Card\n` +
          `• \`;s <link/id>\` : Full Score Card from link/ID\n` +
          `• \`;link <username>\` : Link your osu! account\n` +
          `• \`;unlink\` : Unlink your osu! account\n` +
          `• \`;github\` : Official GitHub repository\n\n` +
          `💡 *Tip: Slash commands (/) are also available and can be used anytime!*`;
        return await message.reply({ content: plainHelp }).catch(() => { });
      }
      throw err;
    }
  }

  // Not a recognised prefix command
  return false;
}

module.exports = {
  handlePrefixCommand
};
