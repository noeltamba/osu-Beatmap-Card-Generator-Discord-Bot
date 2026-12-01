const path = require('path');
const { createCanvas, loadImage, GlobalFonts } = require('@napi-rs/canvas');
const {
  formatRelativeTime,
  getRankGradeStyle,
  getStarRatingColor,
  getLazerModStyle,
  getStatusBadge,
  parseMods,
  calculateModdedStats,
  isFullCombo
} = require('./utils');

// Register Torus Font family
const fontsDir = path.join(__dirname, '..', 'assets', 'fonts');
try {
  GlobalFonts.registerFromPath(path.join(fontsDir, 'Torus-Regular.otf'), 'Torus');
  GlobalFonts.registerFromPath(path.join(fontsDir, 'Torus-SemiBold.otf'), 'Torus');
  GlobalFonts.registerFromPath(path.join(fontsDir, 'Torus-Bold.otf'), 'Torus');
  GlobalFonts.registerFromPath(path.join(fontsDir, 'Torus-Heavy.otf'), 'Torus');
} catch (_) {}

// Register CJK Fallback Fonts from Windows if available
try {
  const winFonts = [
    { path: 'C:\\Windows\\Fonts\\YuGothB.ttc', name: 'Yu Gothic' },
    { path: 'C:\\Windows\\Fonts\\msgothic.ttc', name: 'MS Gothic' },
    { path: 'C:\\Windows\\Fonts\\msyh.ttc', name: 'Microsoft YaHei' },
    { path: 'C:\\Windows\\Fonts\\malgun.ttf', name: 'Malgun Gothic' }
  ];
  for (const f of winFonts) {
    try {
      GlobalFonts.registerFromPath(f.path, f.name);
    } catch (_) {}
  }
} catch (_) {}

const FONT_STACK = '"Torus", "Yu Gothic", "MS Gothic", "Microsoft YaHei", "Malgun Gothic", "Segoe UI", sans-serif';

// Cache loaded country flag images across renders
const flagImageCache = new Map();

async function loadFlagCached(countryCode) {
  if (!countryCode) return null;
  const code = String(countryCode).toUpperCase();
  if (flagImageCache.has(code)) return flagImageCache.get(code);
  try {
    const img = await loadImage(`https://osu.ppy.sh/images/flags/${code}.png`);
    flagImageCache.set(code, img);
    return img;
  } catch (_) {
    return null;
  }
}

function truncate(ctx, text, maxWidth) {
  if (!text) return '';
  if (ctx.measureText(text).width <= maxWidth) return String(text);
  let str = String(text);
  while (str.length > 0 && ctx.measureText(str + '...').width > maxWidth) {
    str = str.slice(0, -1);
  }
  return str + '...';
}

function formatPlayTime(seconds, lang = 'en') {
  if (!seconds || seconds <= 0) return '0h';
  const totalHours = Math.floor(seconds / 3600);
  const days = Math.floor(totalHours / 24);
  const hours = totalHours % 24;
  if (days > 0) {
    return lang === 'id' ? `${days}h ${hours}j` : `${days}d ${hours}h`;
  }
  return `${totalHours}h`;
}

function getPodiumStyle(rank) {
  if (rank === 1) {
    return {
      text: '#fbbf24',
      bar: '#fbbf24',
      rowBg: 'rgba(251, 191, 36, 0.09)'
    };
  }
  if (rank === 2) {
    return {
      text: '#e2e8f0',
      bar: '#cbd5e1',
      rowBg: 'rgba(226, 232, 240, 0.06)'
    };
  }
  if (rank === 3) {
    return {
      text: '#fb923c',
      bar: '#fb923c',
      rowBg: 'rgba(251, 146, 60, 0.06)'
    };
  }
  return null;
}

function formatDisplayScore(score) {
  if (!score) return '0';
  if (score.legacy_total_score != null && Number(score.legacy_total_score) > 0) {
    return Math.round(Number(score.legacy_total_score)).toLocaleString();
  }
  const raw = Number(score.total_score ?? score.score ?? 0);
  return Math.round(raw).toLocaleString();
}

function drawFrostedCardBase(ctx, bgImage, width, height, contentX, contentY, contentW, contentH, contentRadius) {
  ctx.fillStyle = '#070a12';
  ctx.fillRect(0, 0, width, height);

  if (bgImage) {
    const aspect = bgImage.width / bgImage.height;
    let drawW = width;
    let drawH = width / aspect;
    if (drawH < height) {
      drawH = height;
      drawW = height * aspect;
    }
    const drawX = (width - drawW) / 2;
    const drawY = (height - drawH) / 2;

    ctx.drawImage(bgImage, drawX, drawY, drawW, drawH);

    ctx.fillStyle = 'rgba(4, 6, 12, 0.42)';
    ctx.fillRect(0, 0, width, height);

    ctx.save();
    ctx.beginPath();
    ctx.roundRect(contentX, contentY, contentW, contentH, contentRadius);
    ctx.clip();

    ctx.filter = 'blur(20px)';
    ctx.drawImage(bgImage, drawX, drawY, drawW, drawH);
    ctx.filter = 'none';

    ctx.fillStyle = 'rgba(8, 12, 22, 0.86)';
    ctx.fillRect(contentX, contentY, contentW, contentH);

    const glossGrad = ctx.createLinearGradient(contentX, contentY, contentX, contentY + contentH);
    glossGrad.addColorStop(0, 'rgba(255, 255, 255, 0.10)');
    glossGrad.addColorStop(0.15, 'rgba(255, 255, 255, 0.03)');
    glossGrad.addColorStop(0.65, 'rgba(0, 0, 0, 0.00)');
    glossGrad.addColorStop(1, 'rgba(0, 0, 0, 0.35)');
    ctx.fillStyle = glossGrad;
    ctx.fillRect(contentX, contentY, contentW, contentH);
    ctx.restore();
  } else {
    const grad = ctx.createLinearGradient(0, 0, width, height);
    grad.addColorStop(0, '#0f172a');
    grad.addColorStop(1, '#05070c');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    ctx.fillStyle = 'rgba(8, 12, 22, 0.90)';
    ctx.beginPath();
    ctx.roundRect(contentX, contentY, contentW, contentH, contentRadius);
    ctx.fill();
  }

  // Content Glass Border
  ctx.save();
  const glassBorder = ctx.createLinearGradient(contentX, contentY, contentX, contentY + contentH);
  glassBorder.addColorStop(0, 'rgba(255, 255, 255, 0.30)');
  glassBorder.addColorStop(0.5, 'rgba(255, 255, 255, 0.08)');
  glassBorder.addColorStop(1, 'rgba(255, 255, 255, 0.16)');
  ctx.strokeStyle = glassBorder;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(contentX, contentY, contentW, contentH, contentRadius);
  ctx.stroke();
  ctx.restore();
}

/**
 * Draw a single Beatmap Leaderboard score row (used for both main table rows and pinned PB row).
 */
function drawBeatmapLeaderboardRow(ctx, {
  score,
  beatmap,
  rankNumber,
  rowY,
  rowH,
  rowIndex = 0,
  isCaller = false,
  isPinned = false,
  avatarImg = null,
  flagImg = null,
  cols,
  tableX,
  tableW,
  lang = 'en'
}) {
  const bm = beatmap || score.beatmap || {};
  const user = score.user || {};
  const mapStatus = String(bm.status || '').toLowerCase();
  const isRanked = mapStatus === 'ranked' || mapStatus === 'approved';
  const podium = getPodiumStyle(rankNumber);

  // Row background
  if (isPinned) {
    ctx.fillStyle = 'rgba(56, 189, 248, 0.13)';
  } else if (isCaller) {
    ctx.fillStyle = 'rgba(56, 189, 248, 0.11)';
  } else if (podium) {
    ctx.fillStyle = podium.rowBg;
  } else {
    ctx.fillStyle = rowIndex % 2 === 0 ? 'rgba(255, 255, 255, 0.02)' : 'rgba(255, 255, 255, 0.04)';
  }

  ctx.beginPath();
  ctx.roundRect(tableX, rowY, tableW, rowH - 2, 6);
  ctx.fill();

  if (isPinned || isCaller) {
    ctx.strokeStyle = isPinned ? 'rgba(56, 189, 248, 0.45)' : 'rgba(56, 189, 248, 0.28)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  // Left Accent Bar
  if (isPinned || isCaller) {
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.roundRect(tableX, rowY, 3.5, rowH - 2, [6, 0, 0, 6]);
    ctx.fill();
  } else if (podium) {
    ctx.fillStyle = podium.bar;
    ctx.beginPath();
    ctx.roundRect(tableX, rowY, 3.5, rowH - 2, [6, 0, 0, 6]);
    ctx.fill();
  }

  // Row bottom divider
  if (!isPinned) {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(tableX, rowY + rowH - 2);
    ctx.lineTo(tableX + tableW, rowY + rowH - 2);
    ctx.stroke();
  }

  // 1. Rank (#1 - #N or PB)
  const rankLabel = rankNumber ? `#${rankNumber}` : 'PB';
  ctx.textAlign = 'center';
  ctx.font = `bold 14px ${FONT_STACK}`;
  ctx.fillStyle = podium ? podium.text : (isCaller || isPinned ? '#38bdf8' : '#94a3b8');
  ctx.fillText(rankLabel, cols.rankX, rowY + 30);

  // 2. Grade Badge
  const grade = getRankGradeStyle(score.rank);
  const gradeW = 32;
  const gradeH = 24;
  const gradeBoxX = cols.gradeX - (gradeW / 2);
  const gradeBoxY = rowY + 12;

  ctx.fillStyle = grade.bg;
  ctx.beginPath();
  ctx.roundRect(gradeBoxX, gradeBoxY, gradeW, gradeH, 6);
  ctx.fill();
  ctx.strokeStyle = grade.color;
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.font = `bold 13px ${FONT_STACK}`;
  ctx.fillStyle = grade.color;
  ctx.fillText(grade.label, cols.gradeX, gradeBoxY + 17);

  // 3. Player Avatar + Flag + Username (+ YOU Pill)
  const avSize = 30;
  const avX = cols.playerX;
  const avY = rowY + 9;

  if (avatarImg) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(avX + (avSize / 2), avY + (avSize / 2), avSize / 2, 0, Math.PI * 2);
    ctx.clip();
    ctx.drawImage(avatarImg, avX, avY, avSize, avSize);
    ctx.restore();

    ctx.strokeStyle = isCaller || isPinned ? '#38bdf8' : (podium ? podium.bar : 'rgba(255, 255, 255, 0.25)');
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(avX + (avSize / 2), avY + (avSize / 2), avSize / 2, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.arc(avX + (avSize / 2), avY + (avSize / 2), avSize / 2, 0, Math.PI * 2);
    ctx.fill();
  }

  let nameX = avX + avSize + 10;

  if (flagImg) {
    const flagW = 18;
    const flagH = 12;
    const flagY = rowY + 18;
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(nameX, flagY, flagW, flagH, 2);
    ctx.clip();
    ctx.drawImage(flagImg, nameX, flagY, flagW, flagH);
    ctx.restore();
    nameX += flagW + 7;
  }

  const username = user.username || 'Player';
  const maxUserW = isCaller ? 165 : 205;
  ctx.textAlign = 'left';
  ctx.font = `bold 14px ${FONT_STACK}`;
  ctx.fillStyle = isCaller || isPinned ? '#7dd3fc' : (podium && rankNumber === 1 ? '#fef08a' : '#ffffff');
  const drawnName = truncate(ctx, username, maxUserW);
  ctx.fillText(drawnName, nameX, rowY + 29);

  if (isCaller) {
    const nameW = ctx.measureText(drawnName).width;
    const youText = lang === 'id' ? 'KAMU' : 'YOU';
    ctx.font = `bold 9px ${FONT_STACK}`;
    const youW = ctx.measureText(youText).width + 10;
    const youX = nameX + nameW + 7;
    const youY = rowY + 16;

    ctx.fillStyle = 'rgba(56, 189, 248, 0.20)';
    ctx.beginPath();
    ctx.roundRect(youX, youY, youW, 16, 8);
    ctx.fill();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#7dd3fc';
    ctx.fillText(youText, youX + (youW / 2), youY + 11.5);
  }

  // 4. Score Column
  const scoreStr = formatDisplayScore(score);
  ctx.textAlign = 'right';
  ctx.font = `600 13px ${FONT_STACK}`;
  ctx.fillStyle = '#e2e8f0';
  ctx.fillText(scoreStr, cols.scoreX, rowY + 29);

  // 5. Mods Column (Lazer style pills)
  const rawMods = parseMods(score.mods);
  const displayMods = rawMods.length > 1 ? rawMods.filter(m => m !== 'CL') : rawMods;
  const cleanDisplayMods = displayMods.length === 1 && displayMods[0] === 'CL' ? [] : displayMods;

  if (cleanDisplayMods.length > 0) {
    ctx.font = `bold 10px ${FONT_STACK}`;
    const badgeH = 18;
    const badgeGap = 3;
    const shownMods = cleanDisplayMods.slice(0, 4);
    if (cleanDisplayMods.length > 4) {
      shownMods.push(`+${cleanDisplayMods.length - 4}`);
    }

    const badgeList = shownMods.map(m => {
      const style = getLazerModStyle(m);
      const textW = ctx.measureText(m).width;
      const w = Math.max(20, Math.ceil(textW + 6));
      return { mod: m, width: w, style };
    });

    const totalModsW = badgeList.reduce((acc, b) => acc + b.width, 0) + (badgeList.length - 1) * badgeGap;
    let currX = cols.modsX - (totalModsW / 2);
    const badgeY = rowY + 15;

    for (const b of badgeList) {
      ctx.fillStyle = b.style.bg;
      ctx.beginPath();
      ctx.roundRect(currX, badgeY, b.width, badgeH, 4);
      ctx.fill();

      ctx.strokeStyle = b.style.border;
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.fillStyle = b.style.color;
      ctx.fillText(b.mod, currX + (b.width / 2), badgeY + 13);

      currX += b.width + badgeGap;
    }
  } else {
    ctx.textAlign = 'center';
    ctx.font = `600 11px ${FONT_STACK}`;
    ctx.fillStyle = '#64748b';
    ctx.fillText('NM', cols.modsX, rowY + 29);
  }

  // 6. Accuracy
  const accText = `${((score.accuracy || 0) * 100).toFixed(2)}%`;
  ctx.textAlign = 'center';
  ctx.font = `bold 13px ${FONT_STACK}`;
  ctx.fillStyle = '#38bdf8';
  ctx.fillText(accText, cols.accX, rowY + 29);

  // 7. Combo & Misses
  const userCombo = (score.max_combo || 0).toLocaleString();
  const mapMax = bm.max_combo || bm.count_max_combo || 0;
  const misses = score.statistics?.miss ?? score.statistics?.count_miss ?? 0;
  const isFc = (
    isFullCombo(score, bm, mapMax) ||
    (misses === 0 && mapMax > 0 && (score.max_combo || 0) >= mapMax - 2)
  );

  const comboText = isFc
    ? `${userCombo}x`
    : (mapMax > 0 ? `${userCombo}/${mapMax.toLocaleString()}x` : `${userCombo}x`);
  const comboColor = isFc ? '#4ade80' : '#ffffff';

  ctx.font = `600 12px ${FONT_STACK}`;
  const comboTextW = ctx.measureText(comboText).width;

  const hasMissBadge = misses > 0;
  let missBadgeW = 0;
  const missBadgeText = `${misses}x`;
  const missH = 17;
  const missGap = 5;

  if (hasMissBadge) {
    ctx.font = `bold 10px ${FONT_STACK}`;
    missBadgeW = Math.max(20, Math.ceil(ctx.measureText(missBadgeText).width + 7));
  }

  const totalComboW = comboTextW + (hasMissBadge ? missGap + missBadgeW : 0);
  const startComboX = cols.comboX - (totalComboW / 2);

  ctx.textAlign = 'left';
  ctx.font = `600 12px ${FONT_STACK}`;
  ctx.fillStyle = comboColor;
  ctx.fillText(comboText, startComboX, rowY + 29);

  if (hasMissBadge) {
    const badgeX = startComboX + comboTextW + missGap;
    const badgeY = rowY + 16;

    ctx.fillStyle = 'rgba(244, 63, 94, 0.16)';
    ctx.beginPath();
    ctx.roundRect(badgeX, badgeY, missBadgeW, missH, 4);
    ctx.fill();

    ctx.strokeStyle = 'rgba(244, 63, 94, 0.45)';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.font = `bold 10px ${FONT_STACK}`;
    ctx.fillStyle = '#f43f5e';
    ctx.fillText(missBadgeText, badgeX + (missBadgeW / 2), badgeY + 12);
  }

  // 8. Performance Points (PP + ~FC if choked)
  ctx.textAlign = 'right';
  const pp = Math.round(score.pp || 0);
  const isUnrankedPp = Boolean(score.is_unranked_pp || (!isRanked && score.pp));
  const ppText = score.pp != null ? `${pp.toLocaleString()}pp${isUnrankedPp ? '*' : ''}` : '-';
  const hasIfFc = !isFc && score.if_fc_pp && Math.round(score.if_fc_pp) > pp;

  ctx.font = `bold 15px ${FONT_STACK}`;
  ctx.fillStyle = isUnrankedPp ? '#cbd5e1' : (podium && rankNumber === 1 ? '#fde047' : '#ffffff');
  ctx.fillText(ppText, cols.ppX, rowY + (hasIfFc ? 24 : 29));

  if (hasIfFc) {
    const ifFcVal = Math.round(score.if_fc_pp);
    ctx.font = `600 10px ${FONT_STACK}`;
    ctx.fillStyle = '#38bdf8';
    ctx.fillText(`(~${ifFcVal}pp FC)`, cols.ppX, rowY + 39);
  }

  // 9. Relative Time
  const timeText = formatRelativeTime(score.ended_at || score.created_at || score.date, lang);
  ctx.textAlign = 'right';
  ctx.font = `600 11px ${FONT_STACK}`;
  ctx.fillStyle = '#94a3b8';
  ctx.fillText(timeText, cols.timeX, rowY + 29);
}

/**
 * Generate Frosted-Glass Beatmap Leaderboard Card (Global or Discord Server).
 *
 * @param {object} beatmap - osu! beatmap object
 * @param {Array<object>} scores - Page scores (up to 15)
 * @param {object} options
 * @returns {Promise<Buffer>} PNG buffer
 */
async function generateBeatmapLeaderboardCard(beatmap, scores = [], options = {}) {
  const lang = options.lang || 'en';
  const isId = lang === 'id';
  const scope = options.scope || 'global';
  const guildName = options.guildName || 'Discord Server';
  const filterTags = Array.isArray(options.filterTags) ? options.filterTags : [];
  const currentPage = options.currentPage || 1;
  const totalPages = options.totalPages || 1;
  const totalCount = options.totalCount ?? scores.length;
  const callerOsuId = options.callerOsuId ? Number(options.callerOsuId) : null;
  const callerEntry = options.callerEntry || null;
  const showPinnedCaller = Boolean(callerEntry && callerEntry.score && !callerEntry.onCurrentPage);

  const count = Math.min(scores.length, 15);
  const visualRows = Math.max(1, count);

  const width = 1180;
  const outerMargin = 28;
  const headerH = 92;
  const tableHeaderH = 30;
  const rowH = 50;
  const pinnedSectionH = showPinnedCaller ? (28 + rowH) : 0;
  const innerPad = 24;

  const contentW = width - (outerMargin * 2);
  const contentH = 20 + headerH + 16 + tableHeaderH + (visualRows * rowH) + pinnedSectionH + 18;
  const height = contentH + (outerMargin * 2);
  const contentX = outerMargin;
  const contentY = outerMargin;
  const contentRadius = 18;

  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext('2d');

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(0, 0, width, height, 24);
  ctx.clip();

  const bmSet = beatmap.beatmapset || {};
  const coverUrl = (bmSet.covers && (bmSet.covers['cover@2x'] || bmSet.covers.cover || bmSet.covers['card@2x'])) ||
    (beatmap.beatmapset_id ? `https://assets.ppy.sh/beatmaps/${beatmap.beatmapset_id}/covers/cover@2x.jpg` : null) ||
    (bmSet.id ? `https://assets.ppy.sh/beatmaps/${bmSet.id}/covers/cover@2x.jpg` : null);

  const allScoresToLoad = [...scores.slice(0, count)];
  if (showPinnedCaller) allScoresToLoad.push(callerEntry.score);

  const [bgImage, avatarImages, flagImages] = await Promise.all([
    coverUrl ? loadImage(coverUrl).catch(() => null) : Promise.resolve(null),
    Promise.all(allScoresToLoad.map(sc => {
      const avUrl = sc?.user?.avatar_url || (sc?.user?.id ? `https://a.ppy.sh/${sc.user.id}` : null);
      return avUrl ? loadImage(avUrl).catch(() => null) : Promise.resolve(null);
    })),
    Promise.all(allScoresToLoad.map(sc => {
      const cc = sc?.user?.country_code || sc?.user?.country?.code;
      return loadFlagCached(cc);
    }))
  ]);

  drawFrostedCardBase(ctx, bgImage, width, height, contentX, contentY, contentW, contentH, contentRadius);

  const tableX = contentX + innerPad;
  const tableW = contentW - (innerPad * 2);
  const headerY = contentY + 20;

  // Header Left: Beatmap Cover Thumbnail + Title + Star Rating & Specs
  const thumbSize = 68;
  const thumbX = tableX;
  const thumbY = headerY + 6;

  if (bgImage) {
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(thumbX, thumbY, thumbSize, thumbSize, 12);
    ctx.clip();
    const aspect = bgImage.width / bgImage.height;
    const sw = thumbSize * Math.max(1, aspect);
    const sx = thumbX - ((sw - thumbSize) / 2);
    ctx.drawImage(bgImage, sx, thumbY, sw, thumbSize);
    ctx.restore();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(thumbX, thumbY, thumbSize, thumbSize, 12);
    ctx.stroke();
  } else {
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.roundRect(thumbX, thumbY, thumbSize, thumbSize, 12);
    ctx.fill();
  }

  const infoX = thumbX + thumbSize + 16;
  const songTitle = bmSet.title || beatmap.title || 'Unknown Beatmap';
  const artist = bmSet.artist || beatmap.artist || '';
  const fullSong = artist ? `${artist} - ${songTitle}` : songTitle;

  ctx.textAlign = 'left';
  ctx.font = `bold 20px ${FONT_STACK}`;
  ctx.fillStyle = '#ffffff';
  ctx.fillText(truncate(ctx, fullSong, 560), infoX, headerY + 29);

  // Beatmap Sub-line: SR Pill + Status Pill + [Difficulty] + Specs
  let subX = infoX;
  const baseMods = options.mods && options.mods[0] !== 'NM' ? options.mods : [];
  const moddedStats = calculateModdedStats(beatmap, baseMods, options.mode || beatmap.mode || 'osu');
  const srVal = Number(beatmap.modded_difficulty_rating || (baseMods.length > 0 ? moddedStats.sr : beatmap.difficulty_rating) || 0);
  const srInfo = getStarRatingColor(srVal);
  const srText = `★ ${srVal.toFixed(2)}`;

  ctx.font = `bold 11px ${FONT_STACK}`;
  const srPillW = ctx.measureText(srText).width + 10;
  ctx.fillStyle = srInfo.bg;
  ctx.beginPath();
  ctx.roundRect(subX, headerY + 41, srPillW, 20, 5);
  ctx.fill();
  if (srInfo.border) {
    ctx.strokeStyle = srInfo.border;
    ctx.lineWidth = 1;
    ctx.stroke();
  }
  ctx.fillStyle = srInfo.text;
  ctx.fillText(srText, subX + 5, headerY + 55);
  subX += srPillW + 7;

  // Status Badge
  const stBadge = getStatusBadge(String(beatmap.status || 'ranked').toLowerCase());
  ctx.font = `bold 10px ${FONT_STACK}`;
  const stW = ctx.measureText(stBadge.label).width + 10;
  ctx.fillStyle = stBadge.bg;
  ctx.beginPath();
  ctx.roundRect(subX, headerY + 41, stW, 20, 5);
  ctx.fill();
  ctx.fillStyle = stBadge.color;
  ctx.fillText(stBadge.label, subX + 5, headerY + 55);
  subX += stW + 8;

  // Difficulty + Map Specs
  const diffLabel = `[${beatmap.version || 'Normal'}]`;
  ctx.font = `bold 12px ${FONT_STACK}`;
  ctx.fillStyle = '#e2e8f0';
  const drawnDiff = truncate(ctx, diffLabel, 220);
  ctx.fillText(drawnDiff, subX, headerY + 55);
  subX += ctx.measureText(drawnDiff).width + 10;

  const specsStr = `${moddedStats.bpm} BPM  •  CS${moddedStats.cs}  AR${moddedStats.ar}  OD${moddedStats.od}`;
  ctx.font = `600 11px ${FONT_STACK}`;
  ctx.fillStyle = '#94a3b8';
  ctx.fillText(truncate(ctx, specsStr, Math.max(80, 620 - (subX - infoX))), subX, headerY + 55);

  // Header Right: Scope Badge + Active Filter Pills + Page/Summary
  const isServer = scope === 'server';
  const headerTitle = isServer
    ? (isId ? 'LEADERBOARD SERVER' : 'SERVER LEADERBOARD')
    : (isId ? 'LEADERBOARD GLOBAL' : 'GLOBAL LEADERBOARD');
  const scopeAccent = isServer ? '#f43f5e' : '#38bdf8';

  ctx.textAlign = 'right';
  ctx.font = `bold 16px ${FONT_STACK}`;
  ctx.fillStyle = scopeAccent;
  ctx.fillText(headerTitle, tableX + tableW, headerY + 28);

  if (filterTags.length > 0) {
    const titleW = ctx.measureText(headerTitle).width;
    let pillRightX = tableX + tableW - titleW - 12;
    ctx.font = `bold 10px ${FONT_STACK}`;

    for (let tIdx = filterTags.length - 1; tIdx >= 0; tIdx--) {
      const tag = filterTags[tIdx];
      const tagW = ctx.measureText(tag).width + 12;
      const pillX = pillRightX - tagW;
      if (pillX < infoX + 560) break;

      ctx.fillStyle = isServer ? 'rgba(244, 63, 94, 0.15)' : 'rgba(56, 189, 248, 0.14)';
      ctx.beginPath();
      ctx.roundRect(pillX, headerY + 13, tagW, 20, 10);
      ctx.fill();
      ctx.strokeStyle = isServer ? 'rgba(244, 63, 94, 0.45)' : 'rgba(56, 189, 248, 0.40)';
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.fillStyle = isServer ? '#fda4af' : '#7dd3fc';
      ctx.fillText(tag, pillX + (tagW / 2), headerY + 27);

      pillRightX = pillX - 6;
    }
  }

  ctx.textAlign = 'right';
  ctx.font = `600 12px ${FONT_STACK}`;
  const modeUpper = String(options.mode || beatmap.mode || 'osu').toUpperCase();
  const pageLabel = isId ? `Hal ${currentPage}/${totalPages}` : `Page ${currentPage}/${totalPages}`;
  const subSummary = isServer
    ? `${truncate(ctx, guildName, 180)}  •  ${totalCount} ${isId ? 'Skor' : 'Scores'}  |  ${pageLabel}`
    : `${totalCount} ${isId ? 'Skor' : 'Scores'}  •  Mode: ${modeUpper}  |  ${pageLabel}`;
  ctx.fillStyle = '#94a3b8';
  ctx.fillText(subSummary, tableX + tableW, headerY + 55);

  // Table Header Row
  const tblHeaderY = headerY + 88;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
  ctx.beginPath();
  ctx.roundRect(tableX, tblHeaderY, tableW, tableHeaderH, 6);
  ctx.fill();

  const cols = {
    rankX: tableX + 26,
    gradeX: tableX + 70,
    playerX: tableX + 106,
    scoreX: tableX + 505,
    modsX: tableX + 605,
    accX: tableX + 712,
    comboX: tableX + 820,
    ppX: tableX + 968,
    timeX: tableX + tableW - 12
  };

  ctx.font = `bold 11px ${FONT_STACK}`;
  ctx.fillStyle = '#94a3b8';
  ctx.textAlign = 'center';
  ctx.fillText('#', cols.rankX, tblHeaderY + 19);
  ctx.fillText('GRADE', cols.gradeX, tblHeaderY + 19);
  ctx.textAlign = 'left';
  ctx.fillText(isId ? 'PEMAIN' : 'PLAYER', cols.playerX, tblHeaderY + 19);
  ctx.textAlign = 'right';
  ctx.fillText(isId ? 'SKOR' : 'SCORE', cols.scoreX, tblHeaderY + 19);
  ctx.textAlign = 'center';
  ctx.fillText('MODS', cols.modsX, tblHeaderY + 19);
  ctx.fillText(isId ? 'AKURASI' : 'ACC', cols.accX, tblHeaderY + 19);
  ctx.fillText(isId ? 'KOMBO' : 'COMBO', cols.comboX, tblHeaderY + 19);
  ctx.textAlign = 'right';
  ctx.fillText(isId ? 'PERFORMA' : 'PERFORMANCE', cols.ppX, tblHeaderY + 19);
  ctx.fillText(isId ? 'WAKTU' : 'TIME', cols.timeX, tblHeaderY + 19);

  // Table Rows
  const rowsStartY = tblHeaderY + tableHeaderH + 4;

  if (count === 0) {
    // Crisp Empty State Row
    const emptyY = rowsStartY;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.03)';
    ctx.beginPath();
    ctx.roundRect(tableX, emptyY, tableW, rowH - 2, 6);
    ctx.fill();

    ctx.textAlign = 'center';
    ctx.font = `600 13px ${FONT_STACK}`;
    ctx.fillStyle = '#94a3b8';
    const emptyMsg = isServer
      ? (isId ? 'Belum ada member server terhubung yang memiliki skor dengan kriteria ini.' : 'No linked server members have a recorded score matching these filters yet.')
      : (isId ? 'Tidak ada skor global yang cocok dengan filter ini.' : 'No global top scores matched these filter criteria.');
    ctx.fillText(emptyMsg, tableX + (tableW / 2), emptyY + 29);
  } else {
    for (let i = 0; i < count; i++) {
      const sc = scores[i];
      const rowY = rowsStartY + (i * rowH);
      const uid = Number(sc?.user?.id || sc?.user_id || 0);
      const isCaller = Boolean(callerOsuId && uid === callerOsuId);
      const rankNum = sc.display_rank || (((currentPage - 1) * 15) + i + 1);

      drawBeatmapLeaderboardRow(ctx, {
        score: sc,
        beatmap,
        rankNumber: rankNum,
        rowY,
        rowH,
        rowIndex: i,
        isCaller,
        isPinned: false,
        avatarImg: avatarImages[i],
        flagImg: flagImages[i],
        cols,
        tableX,
        tableW,
        lang
      });
    }
  }

  // Pinned Caller Personal Best Footer Row (when caller has a PB outside current page)
  if (showPinnedCaller) {
    const pinSepY = rowsStartY + (visualRows * rowH) + 8;

    // Divider line + Pinned Label Pill
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(tableX, pinSepY);
    ctx.lineTo(tableX + tableW, pinSepY);
    ctx.stroke();

    const pinTitle = isId ? '★ SKOR TERBAIK KAMU (PERSONAL BEST)' : '★ YOUR PERSONAL BEST';
    ctx.font = `bold 10px ${FONT_STACK}`;
    const pinTitleW = ctx.measureText(pinTitle).width + 14;
    const pinTitleX = tableX + 12;

    ctx.fillStyle = '#0b1220';
    ctx.beginPath();
    ctx.roundRect(pinTitleX, pinSepY - 8, pinTitleW, 16, 8);
    ctx.fill();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.5)';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#38bdf8';
    ctx.fillText(pinTitle, pinTitleX + (pinTitleW / 2), pinSepY + 3.5);

    const pinnedIdx = allScoresToLoad.length - 1;
    drawBeatmapLeaderboardRow(ctx, {
      score: callerEntry.score,
      beatmap,
      rankNumber: callerEntry.rank,
      rowY: pinSepY + 14,
      rowH,
      rowIndex: 0,
      isCaller: true,
      isPinned: true,
      avatarImg: avatarImages[pinnedIdx],
      flagImg: flagImages[pinnedIdx],
      cols,
      tableX,
      tableW,
      lang
    });
  }

  ctx.restore();
  return canvas.toBuffer('image/png');
}

/**
 * Draw a single Server Overall PP Leaderboard row.
 */
function drawServerPpRow(ctx, {
  user,
  rankNumber,
  rowY,
  rowH,
  rowIndex = 0,
  isCaller = false,
  isPinned = false,
  avatarImg = null,
  flagImg = null,
  cols,
  tableX,
  tableW,
  lang = 'en'
}) {
  const podium = getPodiumStyle(rankNumber);
  const stats = user.statistics || {};

  if (isPinned || isCaller) {
    ctx.fillStyle = isPinned ? 'rgba(56, 189, 248, 0.13)' : 'rgba(56, 189, 248, 0.11)';
  } else if (podium) {
    ctx.fillStyle = podium.rowBg;
  } else {
    ctx.fillStyle = rowIndex % 2 === 0 ? 'rgba(255, 255, 255, 0.02)' : 'rgba(255, 255, 255, 0.04)';
  }

  ctx.beginPath();
  ctx.roundRect(tableX, rowY, tableW, rowH - 2, 6);
  ctx.fill();

  if (isPinned || isCaller) {
    ctx.strokeStyle = isPinned ? 'rgba(56, 189, 248, 0.45)' : 'rgba(56, 189, 248, 0.28)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  if (isPinned || isCaller) {
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.roundRect(tableX, rowY, 3.5, rowH - 2, [6, 0, 0, 6]);
    ctx.fill();
  } else if (podium) {
    ctx.fillStyle = podium.bar;
    ctx.beginPath();
    ctx.roundRect(tableX, rowY, 3.5, rowH - 2, [6, 0, 0, 6]);
    ctx.fill();
  }

  if (!isPinned) {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(tableX, rowY + rowH - 2);
    ctx.lineTo(tableX + tableW, rowY + rowH - 2);
    ctx.stroke();
  }

  // 1. Server Rank
  ctx.textAlign = 'center';
  ctx.font = `bold 15px ${FONT_STACK}`;
  ctx.fillStyle = podium ? podium.text : (isCaller || isPinned ? '#38bdf8' : '#94a3b8');
  ctx.fillText(`#${rankNumber}`, cols.rankX, rowY + 30);

  // 2. Player Avatar + Flag + Username (+ YOU pill)
  const avSize = 32;
  const avX = cols.playerX;
  const avY = rowY + 8;

  if (avatarImg) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(avX + (avSize / 2), avY + (avSize / 2), avSize / 2, 0, Math.PI * 2);
    ctx.clip();
    ctx.drawImage(avatarImg, avX, avY, avSize, avSize);
    ctx.restore();

    ctx.strokeStyle = isCaller || isPinned ? '#38bdf8' : (podium ? podium.bar : 'rgba(255, 255, 255, 0.25)');
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(avX + (avSize / 2), avY + (avSize / 2), avSize / 2, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.arc(avX + (avSize / 2), avY + (avSize / 2), avSize / 2, 0, Math.PI * 2);
    ctx.fill();
  }

  let nameX = avX + avSize + 12;

  if (flagImg) {
    const flagW = 20;
    const flagH = 13;
    const flagY = rowY + 18;
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(nameX, flagY, flagW, flagH, 2);
    ctx.clip();
    ctx.drawImage(flagImg, nameX, flagY, flagW, flagH);
    ctx.restore();
    nameX += flagW + 8;
  }

  const username = user.username || 'Player';
  const maxUserW = isCaller ? 200 : 250;
  ctx.textAlign = 'left';
  ctx.font = `bold 15px ${FONT_STACK}`;
  ctx.fillStyle = isCaller || isPinned ? '#7dd3fc' : (podium && rankNumber === 1 ? '#fef08a' : '#ffffff');
  const drawnName = truncate(ctx, username, maxUserW);
  ctx.fillText(drawnName, nameX, rowY + 30);

  if (isCaller) {
    const nameW = ctx.measureText(drawnName).width;
    const youText = lang === 'id' ? 'KAMU' : 'YOU';
    ctx.font = `bold 9px ${FONT_STACK}`;
    const youW = ctx.measureText(youText).width + 10;
    const youX = nameX + nameW + 8;
    const youY = rowY + 16;

    ctx.fillStyle = 'rgba(56, 189, 248, 0.20)';
    ctx.beginPath();
    ctx.roundRect(youX, youY, youW, 16, 8);
    ctx.fill();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#7dd3fc';
    ctx.fillText(youText, youX + (youW / 2), youY + 11.5);
  }

  // 3. Global & Country Rank
  const globalRank = stats.global_rank ? `#${Number(stats.global_rank).toLocaleString()}` : '-';
  const cc = user.country_code || user.country?.code || '';
  const countryRank = stats.country_rank ? ` (#${Number(stats.country_rank).toLocaleString()} ${cc})` : '';

  ctx.textAlign = 'left';
  ctx.font = `bold 13px ${FONT_STACK}`;
  ctx.fillStyle = '#38bdf8';
  ctx.fillText(globalRank, cols.globalX, rowY + 30);

  if (countryRank) {
    const grW = ctx.measureText(globalRank).width;
    ctx.font = `600 11px ${FONT_STACK}`;
    ctx.fillStyle = '#94a3b8';
    ctx.fillText(truncate(ctx, countryRank, 115), cols.globalX + grW, rowY + 30);
  }

  // 4. Overall Accuracy
  const accVal = stats.hit_accuracy != null ? `${Number(stats.hit_accuracy).toFixed(2)}%` : '-';
  ctx.textAlign = 'center';
  ctx.font = `bold 13px ${FONT_STACK}`;
  ctx.fillStyle = '#4ade80';
  ctx.fillText(accVal, cols.accX, rowY + 30);

  // 5. Play Count
  const pcVal = stats.play_count != null ? Number(stats.play_count).toLocaleString() : '0';
  ctx.textAlign = 'center';
  ctx.font = `600 13px ${FONT_STACK}`;
  ctx.fillStyle = '#e2e8f0';
  ctx.fillText(pcVal, cols.playsX, rowY + 30);

  // 6. Play Time
  const ptVal = formatPlayTime(stats.play_time || 0, lang);
  ctx.textAlign = 'center';
  ctx.font = `600 12px ${FONT_STACK}`;
  ctx.fillStyle = '#cbd5e1';
  ctx.fillText(ptVal, cols.timeX, rowY + 30);

  // 7. SS / S Grade Counts
  const gc = stats.grade_counts || {};
  const ssTotal = (Number(gc.ss || 0) + Number(gc.ssh || 0));
  const sTotal = (Number(gc.s || 0) + Number(gc.sh || 0));
  ctx.textAlign = 'center';
  ctx.font = `600 11px ${FONT_STACK}`;
  ctx.fillStyle = '#fbbf24';
  const ssStr = `${ssTotal} SS`;
  const sStr = ` • ${sTotal} S`;
  const ssW = ctx.measureText(ssStr).width;
  const sW = ctx.measureText(sStr).width;
  const startGradeX = cols.gradesX - ((ssW + sW) / 2);
  ctx.textAlign = 'left';
  ctx.fillText(ssStr, startGradeX, rowY + 30);
  ctx.fillStyle = '#94a3b8';
  ctx.fillText(sStr, startGradeX + ssW, rowY + 30);

  // 8. Total PP
  const ppVal = Math.round(Number(stats.pp || 0));
  ctx.textAlign = 'right';
  ctx.font = `bold 16px ${FONT_STACK}`;
  ctx.fillStyle = podium && rankNumber === 1 ? '#fde047' : '#ffffff';
  ctx.fillText(`${ppVal.toLocaleString()}pp`, cols.ppX, rowY + 30);
}

/**
 * Generate Frosted-Glass Discord Server Overall PP Leaderboard Card (`/servertop` / `;slb pp`).
 *
 * @param {object} guildInfo - { name, iconUrl, bannerUrl }
 * @param {Array<object>} users - Page osu! user objects (up to 15)
 * @param {object} options
 * @returns {Promise<Buffer>} PNG buffer
 */
async function generateServerPpLeaderboardCard(guildInfo = {}, users = [], options = {}) {
  const lang = options.lang || 'en';
  const isId = lang === 'id';
  const filterTags = Array.isArray(options.filterTags) ? options.filterTags : [];
  const currentPage = options.currentPage || 1;
  const totalPages = options.totalPages || 1;
  const totalCount = options.totalCount ?? users.length;
  const mode = options.mode || 'osu';
  const callerOsuId = options.callerOsuId ? Number(options.callerOsuId) : null;
  const callerEntry = options.callerEntry || null;
  const showPinnedCaller = Boolean(callerEntry && callerEntry.user && !callerEntry.onCurrentPage);

  const count = Math.min(users.length, 15);
  const visualRows = Math.max(1, count);

  const width = 1180;
  const outerMargin = 28;
  const headerH = 90;
  const tableHeaderH = 30;
  const rowH = 50;
  const pinnedSectionH = showPinnedCaller ? (28 + rowH) : 0;
  const innerPad = 24;

  const contentW = width - (outerMargin * 2);
  const contentH = 20 + headerH + 16 + tableHeaderH + (visualRows * rowH) + pinnedSectionH + 18;
  const height = contentH + (outerMargin * 2);
  const contentX = outerMargin;
  const contentY = outerMargin;
  const contentRadius = 18;

  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext('2d');

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(0, 0, width, height, 24);
  ctx.clip();

  const topUser = users[0] || {};
  const bgUrl = guildInfo.bannerUrl ||
    topUser.cover?.custom_url ||
    topUser.cover?.url ||
    topUser.cover_url ||
    guildInfo.iconUrl ||
    null;

  const allUsersToLoad = [...users.slice(0, count)];
  if (showPinnedCaller) allUsersToLoad.push(callerEntry.user);

  const [bgImage, guildIconImg, avatarImages, flagImages] = await Promise.all([
    bgUrl ? loadImage(bgUrl).catch(() => null) : Promise.resolve(null),
    guildInfo.iconUrl ? loadImage(guildInfo.iconUrl).catch(() => null) : Promise.resolve(null),
    Promise.all(allUsersToLoad.map(u => {
      const avUrl = u?.avatar_url || (u?.id ? `https://a.ppy.sh/${u.id}` : null);
      return avUrl ? loadImage(avUrl).catch(() => null) : Promise.resolve(null);
    })),
    Promise.all(allUsersToLoad.map(u => {
      const cc = u?.country_code || u?.country?.code;
      return loadFlagCached(cc);
    }))
  ]);

  drawFrostedCardBase(ctx, bgImage, width, height, contentX, contentY, contentW, contentH, contentRadius);

  const tableX = contentX + innerPad;
  const tableW = contentW - (innerPad * 2);
  const headerY = contentY + 20;

  // Header Left: Discord Server Icon + Server Name + Linked Players Summary
  const iconSize = 64;
  const iconX = tableX;
  const iconY = headerY + 6;

  if (guildIconImg) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(iconX + (iconSize / 2), iconY + (iconSize / 2), iconSize / 2, 0, Math.PI * 2);
    ctx.clip();
    ctx.drawImage(guildIconImg, iconX, iconY, iconSize, iconSize);
    ctx.restore();

    ctx.strokeStyle = 'rgba(244, 63, 94, 0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(iconX + (iconSize / 2), iconY + (iconSize / 2), iconSize / 2, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    ctx.fillStyle = 'rgba(244, 63, 94, 0.18)';
    ctx.beginPath();
    ctx.arc(iconX + (iconSize / 2), iconY + (iconSize / 2), iconSize / 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(244, 63, 94, 0.45)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    const initial = String(guildInfo.name || 'S').trim().charAt(0).toUpperCase();
    ctx.textAlign = 'center';
    ctx.font = `bold 26px ${FONT_STACK}`;
    ctx.fillStyle = '#fda4af';
    ctx.fillText(initial, iconX + (iconSize / 2), iconY + 42);
  }

  const titleX = iconX + iconSize + 16;
  ctx.textAlign = 'left';
  ctx.font = `bold 23px ${FONT_STACK}`;
  ctx.fillStyle = '#ffffff';
  ctx.fillText(truncate(ctx, guildInfo.name || 'Discord Server', 520), titleX, headerY + 30);

  const avgPp = users.length > 0
    ? Math.round(users.reduce((sum, u) => sum + Number(u.statistics?.pp || 0), 0) / users.length)
    : 0;

  ctx.font = `600 13px ${FONT_STACK}`;
  ctx.fillStyle = '#38bdf8';
  const countText = isId ? `${totalCount} Pemain Terhubung` : `${totalCount} Linked Players`;
  ctx.fillText(countText, titleX, headerY + 55);
  const ctW = ctx.measureText(countText).width;

  ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
  ctx.fillText('  •  ', titleX + ctW, headerY + 55);
  const sepW = ctx.measureText('  •  ').width;

  ctx.fillStyle = '#cbd5e1';
  const avgLabel = isId ? 'Rata-rata Halaman: ' : 'Page Avg: ';
  ctx.fillText(avgLabel, titleX + ctW + sepW, headerY + 55);
  const avgLblW = ctx.measureText(avgLabel).width;

  ctx.fillStyle = '#4ade80';
  ctx.fillText(`${avgPp.toLocaleString()}pp`, titleX + ctW + sepW + avgLblW, headerY + 55);

  // Header Right: Title + Filter Pills + Mode/Page
  const rightTitle = isId ? 'LEADERBOARD PERFORMA SERVER' : 'SERVER PERFORMANCE LEADERBOARD';
  ctx.textAlign = 'right';
  ctx.font = `bold 16px ${FONT_STACK}`;
  ctx.fillStyle = '#fbbf24';
  ctx.fillText(rightTitle, tableX + tableW, headerY + 28);

  if (filterTags.length > 0) {
    const rTitleW = ctx.measureText(rightTitle).width;
    let pillRightX = tableX + tableW - rTitleW - 12;
    ctx.font = `bold 10px ${FONT_STACK}`;

    for (let tIdx = filterTags.length - 1; tIdx >= 0; tIdx--) {
      const tag = filterTags[tIdx];
      const tagW = ctx.measureText(tag).width + 12;
      const pillX = pillRightX - tagW;
      if (pillX < titleX + 520) break;

      ctx.fillStyle = 'rgba(251, 191, 36, 0.14)';
      ctx.beginPath();
      ctx.roundRect(pillX, headerY + 13, tagW, 20, 10);
      ctx.fill();
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.45)';
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.fillStyle = '#fde047';
      ctx.fillText(tag, pillX + (tagW / 2), headerY + 27);

      pillRightX = pillX - 6;
    }
  }

  ctx.textAlign = 'right';
  ctx.font = `600 12px ${FONT_STACK}`;
  const pageStr = isId ? `Hal ${currentPage}/${totalPages}` : `Page ${currentPage}/${totalPages}`;
  ctx.fillStyle = '#94a3b8';
  ctx.fillText(`Mode: ${mode.toUpperCase()}  |  ${pageStr}`, tableX + tableW, headerY + 54);

  // Table Header
  const tblHeaderY = headerY + 86;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
  ctx.beginPath();
  ctx.roundRect(tableX, tblHeaderY, tableW, tableHeaderH, 6);
  ctx.fill();

  const cols = {
    rankX: tableX + 28,
    playerX: tableX + 68,
    globalX: tableX + 415,
    accX: tableX + 615,
    playsX: tableX + 730,
    timeX: tableX + 835,
    gradesX: tableX + 940,
    ppX: tableX + tableW - 14
  };

  ctx.font = `bold 11px ${FONT_STACK}`;
  ctx.fillStyle = '#94a3b8';
  ctx.textAlign = 'center';
  ctx.fillText('#', cols.rankX, tblHeaderY + 19);
  ctx.textAlign = 'left';
  ctx.fillText(isId ? 'PEMAIN' : 'PLAYER', cols.playerX, tblHeaderY + 19);
  ctx.fillText('GLOBAL RANK', cols.globalX, tblHeaderY + 19);
  ctx.textAlign = 'center';
  ctx.fillText(isId ? 'AKURASI' : 'ACC', cols.accX, tblHeaderY + 19);
  ctx.fillText('PLAYS', cols.playsX, tblHeaderY + 19);
  ctx.fillText(isId ? 'WAKTU MAIN' : 'PLAY TIME', cols.timeX, tblHeaderY + 19);
  ctx.fillText('GRADES', cols.gradesX, tblHeaderY + 19);
  ctx.textAlign = 'right';
  ctx.fillText('TOTAL PP', cols.ppX, tblHeaderY + 19);

  const rowsStartY = tblHeaderY + tableHeaderH + 4;

  if (count === 0) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.03)';
    ctx.beginPath();
    ctx.roundRect(tableX, rowsStartY, tableW, rowH - 2, 6);
    ctx.fill();

    ctx.textAlign = 'center';
    ctx.font = `600 13px ${FONT_STACK}`;
    ctx.fillStyle = '#94a3b8';
    ctx.fillText(
      isId
        ? 'Belum ada member di server ini yang menautkan akun osu! (;link <username>).'
        : 'No members in this Discord server have linked an osu! account yet (;link <username>).',
      tableX + (tableW / 2),
      rowsStartY + 29
    );
  } else {
    for (let i = 0; i < count; i++) {
      const u = users[i];
      const rowY = rowsStartY + (i * rowH);
      const isCaller = Boolean(callerOsuId && Number(u?.id) === callerOsuId);
      const rankNum = u.server_rank || (((currentPage - 1) * 15) + i + 1);

      drawServerPpRow(ctx, {
        user: u,
        rankNumber: rankNum,
        rowY,
        rowH,
        rowIndex: i,
        isCaller,
        isPinned: false,
        avatarImg: avatarImages[i],
        flagImg: flagImages[i],
        cols,
        tableX,
        tableW,
        lang
      });
    }
  }

  // Pinned Caller Row
  if (showPinnedCaller) {
    const pinSepY = rowsStartY + (visualRows * rowH) + 8;

    ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(tableX, pinSepY);
    ctx.lineTo(tableX + tableW, pinSepY);
    ctx.stroke();

    const pinTitle = isId ? '★ PERINGKAT SERVER KAMU' : '★ YOUR SERVER RANKING';
    ctx.font = `bold 10px ${FONT_STACK}`;
    const pinTitleW = ctx.measureText(pinTitle).width + 14;
    const pinTitleX = tableX + 12;

    ctx.fillStyle = '#0b1220';
    ctx.beginPath();
    ctx.roundRect(pinTitleX, pinSepY - 8, pinTitleW, 16, 8);
    ctx.fill();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.5)';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#38bdf8';
    ctx.fillText(pinTitle, pinTitleX + (pinTitleW / 2), pinSepY + 3.5);

    const pinnedIdx = allUsersToLoad.length - 1;
    drawServerPpRow(ctx, {
      user: callerEntry.user,
      rankNumber: callerEntry.rank,
      rowY: pinSepY + 14,
      rowH,
      rowIndex: 0,
      isCaller: true,
      isPinned: true,
      avatarImg: avatarImages[pinnedIdx],
      flagImg: flagImages[pinnedIdx],
      cols,
      tableX,
      tableW,
      lang
    });
  }

  ctx.restore();
  return canvas.toBuffer('image/png');
}

module.exports = {
  generateBeatmapLeaderboardCard,
  generateServerPpLeaderboardCard
};
