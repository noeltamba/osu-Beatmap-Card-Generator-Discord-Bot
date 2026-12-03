const path = require('path');
const { createCanvas, loadImage, GlobalFonts } = require('@napi-rs/canvas');
const {
  getRankGradeStyle,
  getStarRatingColor,
  getLazerModStyle,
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

function truncate(ctx, text, maxWidth) {
  if (!text) return '';
  if (ctx.measureText(text).width <= maxWidth) return text;
  let str = String(text);
  while (str.length > 0 && ctx.measureText(str + '...').width > maxWidth) {
    str = str.slice(0, -1);
  }
  return str + '...';
}

function getEffectiveStarRating(score) {
  const bm = score?.beatmap || {};
  if (score?.modded_difficulty_rating) return Number(score.modded_difficulty_rating);
  if (bm.modded_difficulty_rating) return Number(bm.modded_difficulty_rating);
  const mods = score?.mods || [];
  if (mods.length > 0) {
    const modded = calculateModdedStats(bm, mods);
    if (modded?.sr) return Number(modded.sr);
  }
  return Number(bm.difficulty_rating || 0);
}

function formatSessionDuration(ms) {
  const safeMs = Math.max(0, Number(ms) || 0);
  const totalSec = Math.floor(safeMs / 1000);
  const hours = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  if (hours > 0) return `${hours}h ${mins}m ${secs}s`;
  if (mins > 0) return `${mins}m ${secs}s`;
  return `${secs}s`;
}

function getPresetBadgeLabel(presetKey, lang = 'en') {
  const isId = lang === 'id';
  switch (presetKey) {
    case 'plays_5': return isId ? '5 PERMAINAN' : '5 PLAYS';
    case 'plays_10': return isId ? '10 PERMAINAN' : '10 PLAYS';
    case 'time_10': return isId ? 'SESI 10 MENIT' : '10 MIN SESSION';
    case 'time_30': return isId ? 'SESI 30 MENIT' : '30 MIN SESSION';
    default: return isId ? 'SESI LANGSUNG' : 'LIVE SESSION';
  }
}

function getEndReasonBadge(reason, lang = 'en') {
  const isId = lang === 'id';
  switch (reason) {
    case 'play_limit':
      return { text: isId ? 'TARGET TERCAPAI' : 'GOAL REACHED', color: '#4ade80', bg: 'rgba(74, 222, 128, 0.14)', border: 'rgba(74, 222, 128, 0.42)' };
    case 'time_limit':
      return { text: isId ? 'WAKTU HABIS' : 'TIME UP', color: '#38bdf8', bg: 'rgba(56, 189, 248, 0.14)', border: 'rgba(56, 189, 248, 0.42)' };
    case 'afk_timeout':
      return { text: isId ? 'BERHENTI (AFK 30M)' : 'AFK TIMEOUT', color: '#fbbf24', bg: 'rgba(251, 191, 36, 0.14)', border: 'rgba(251, 191, 36, 0.42)' };
    case 'manual_stop':
      return { text: isId ? 'DIHENTIKAN' : 'STOPPED', color: '#f472b6', bg: 'rgba(244, 114, 182, 0.14)', border: 'rgba(244, 114, 182, 0.42)' };
    default:
      return { text: isId ? 'SELESAI' : 'COMPLETED', color: '#38bdf8', bg: 'rgba(56, 189, 248, 0.14)', border: 'rgba(56, 189, 248, 0.42)' };
  }
}

/**
 * Generate a frosted-glass Session Summary Card for a completed live tracking session.
 *
 * @param {object} user - osu! user object
 * @param {object} session - Track session object containing recordedScores, presetKey, startedAt, endedAt, endReason
 * @param {object} options - { lang }
 * @returns {Promise<Buffer>} PNG image buffer
 */
async function generateSessionSummaryCard(user = {}, session = {}, options = {}) {
  const lang = options.lang === 'id' ? 'id' : 'en';
  const isId = lang === 'id';
  const allScores = Array.isArray(session.recordedScores) ? session.recordedScores : [];
  const maxVisible = 15;
  const displayScores = allScores.slice(0, maxVisible);
  const hiddenCount = Math.max(0, allScores.length - displayScores.length);
  const count = displayScores.length;

  const width = 1180;
  const outerMargin = 28;
  const innerPad = 24;

  const headerH = 88;
  const statsStripH = 74;
  const tableHeaderH = 30;
  const rowH = 50;
  const footerH = 34;

  const contentW = width - (outerMargin * 2);
  const contentH = 20 + headerH + 14 + statsStripH + 16 + tableHeaderH + 4 + (count * rowH) + 12 + footerH;
  const height = contentH + (outerMargin * 2);
  const contentX = outerMargin;
  const contentY = outerMargin;
  const contentRadius = 18;

  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext('2d');

  // Compute aggregate stats across ALL recorded plays in the session
  let passCount = 0;
  let failCount = 0;
  let fcCount = 0;
  let bestPp = 0;
  let bestScoreIdx = -1;
  let totalAcc = 0;
  let totalSr = 0;

  allScores.forEach((sc, idx) => {
    const isFailed = sc.passed === false || String(sc.rank || '').toUpperCase() === 'F';
    if (isFailed) {
      failCount++;
    } else {
      passCount++;
      if (isFullCombo(sc, sc.beatmap)) fcCount++;
    }
    const ppVal = !isFailed && sc.pp != null ? Number(sc.pp) : 0;
    if (ppVal > bestPp) {
      bestPp = ppVal;
      bestScoreIdx = idx;
    }
    totalAcc += (Number(sc.accuracy || 0) * 100);
    totalSr += getEffectiveStarRating(sc);
  });

  const avgAcc = allScores.length > 0 ? totalAcc / allScores.length : 0;
  const avgSr = allScores.length > 0 ? totalSr / allScores.length : 0;

  // Clip to outer card rectangle
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(0, 0, width, height, 24);
  ctx.clip();

  // Dark fallback base
  ctx.fillStyle = '#070a12';
  ctx.fillRect(0, 0, width, height);

  // Pick background cover from best PP play (or first recorded play, or user cover)
  const bgScore = (bestScoreIdx >= 0 ? allScores[bestScoreIdx] : allScores[0]) || null;
  const bgBm = bgScore?.beatmap || {};
  const bgSet = bgScore?.beatmapset || bgBm.beatmapset || {};
  const coverUrl = (bgSet.covers && (bgSet.covers['cover@2x'] || bgSet.covers.cover || bgSet.covers['card@2x'])) ||
    (bgBm.beatmapset_id ? `https://assets.ppy.sh/beatmaps/${bgBm.beatmapset_id}/covers/cover@2x.jpg` : null) ||
    (bgSet.id ? `https://assets.ppy.sh/beatmaps/${bgSet.id}/covers/cover@2x.jpg` : null) ||
    user.cover?.url ||
    user.cover_url;

  let bgImage = null;
  if (coverUrl) {
    try {
      bgImage = await loadImage(coverUrl);
    } catch (_) {}
  }

  // Layer 1: Outer crisp background + Layer 2: Inner frosted glass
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

    // Subtle dark outer vignette
    ctx.fillStyle = 'rgba(4, 6, 12, 0.42)';
    ctx.fillRect(0, 0, width, height);

    // Frosted Glass inside Content Area
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(contentX, contentY, contentW, contentH, contentRadius);
    ctx.clip();

    ctx.filter = 'blur(20px)';
    ctx.drawImage(bgImage, drawX, drawY, drawW, drawH);
    ctx.filter = 'none';

    ctx.fillStyle = 'rgba(8, 12, 22, 0.85)';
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

  // Content Area Glass Border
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

  const tableX = contentX + innerPad;
  const tableW = contentW - (innerPad * 2);

  // --- SECTION A: PLAYER HEADER ---
  const headerY = contentY + 20;
  const avatarSize = 64;
  const avatarX = tableX;
  const avatarY = headerY + 6;
  const avatarUrl = user.avatar_url || (session.osuId ? `https://a.ppy.sh/${session.osuId}` : null);

  if (avatarUrl) {
    try {
      const avImg = await loadImage(avatarUrl);
      ctx.save();
      ctx.beginPath();
      ctx.arc(avatarX + (avatarSize / 2), avatarY + (avatarSize / 2), avatarSize / 2, 0, Math.PI * 2);
      ctx.clip();
      ctx.drawImage(avImg, avatarX, avatarY, avatarSize, avatarSize);
      ctx.restore();

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.30)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(avatarX + (avatarSize / 2), avatarY + (avatarSize / 2), avatarSize / 2, 0, Math.PI * 2);
      ctx.stroke();
    } catch (_) {
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.arc(avatarX + (avatarSize / 2), avatarY + (avatarSize / 2), avatarSize / 2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.arc(avatarX + (avatarSize / 2), avatarY + (avatarSize / 2), avatarSize / 2, 0, Math.PI * 2);
    ctx.fill();
  }

  const userTextX = avatarX + avatarSize + 16;
  ctx.textAlign = 'left';
  ctx.font = `bold 24px ${FONT_STACK}`;
  ctx.fillStyle = '#ffffff';
  ctx.fillText(truncate(ctx, user.username || session.osuUsername || 'Player', 420), userTextX, headerY + 30);

  const uStats = user.statistics || {};
  const globalRank = uStats.global_rank ? `#${uStats.global_rank.toLocaleString()}` : '-';
  const countryRank = uStats.country_rank ? `#${uStats.country_rank.toLocaleString()} ${user.country?.code || ''}`.trim() : '';
  const totalPp = uStats.pp ? `${Math.round(uStats.pp).toLocaleString()}pp` : '-';

  ctx.font = `600 13px ${FONT_STACK}`;
  let metaCursorX = userTextX;
  ctx.fillStyle = '#38bdf8';
  ctx.fillText(globalRank, metaCursorX, headerY + 56);
  metaCursorX += ctx.measureText(globalRank).width;

  if (countryRank) {
    ctx.fillStyle = '#94a3b8';
    const crText = ` (${countryRank})`;
    ctx.fillText(crText, metaCursorX, headerY + 56);
    metaCursorX += ctx.measureText(crText).width;
  }

  ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
  ctx.fillText('  •  ', metaCursorX, headerY + 56);
  metaCursorX += ctx.measureText('  •  ').width;

  ctx.fillStyle = '#cbd5e1';
  ctx.fillText('Total: ', metaCursorX, headerY + 56);
  metaCursorX += ctx.measureText('Total: ').width;
  ctx.fillStyle = '#4ade80';
  ctx.fillText(totalPp, metaCursorX, headerY + 56);

  // Top-right Session Title & Pills
  ctx.textAlign = 'right';
  ctx.font = `bold 16px ${FONT_STACK}`;
  ctx.fillStyle = '#38bdf8';
  const titleText = isId ? 'RINGKASAN SESI LANGSUNG' : 'LIVE SESSION SUMMARY';
  ctx.fillText(titleText, tableX + tableW, headerY + 26);

  // Reason & Preset & Duration pills on second header line
  const reasonBadge = getEndReasonBadge(session.endReason, lang);
  const presetLabel = getPresetBadgeLabel(session.presetKey, lang);
  const durationLabel = formatSessionDuration((session.endedAt || Date.now()) - (session.startedAt || Date.now()));

  const pills = [
    { text: reasonBadge.text, color: reasonBadge.color, bg: reasonBadge.bg, border: reasonBadge.border },
    { text: presetLabel, color: '#e2e8f0', bg: 'rgba(255, 255, 255, 0.08)', border: 'rgba(255, 255, 255, 0.22)' },
    { text: durationLabel, color: '#94a3b8', bg: 'rgba(148, 163, 184, 0.10)', border: 'rgba(148, 163, 184, 0.25)' }
  ];

  ctx.font = `bold 11px ${FONT_STACK}`;
  let pillRightX = tableX + tableW;
  for (const p of pills) {
    const pw = ctx.measureText(p.text).width + 18;
    const px = pillRightX - pw;
    const py = headerY + 40;
    ctx.fillStyle = p.bg;
    ctx.beginPath();
    ctx.roundRect(px, py, pw, 22, 11);
    ctx.fill();
    ctx.strokeStyle = p.border;
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = p.color;
    ctx.fillText(p.text, px + (pw / 2), py + 15);
    pillRightX = px - 8;
  }

  // --- SECTION B: 4-COLUMN STATS STRIP ---
  const stripY = headerY + headerH + 14;
  const colGap = 14;
  const statW = (tableW - (colGap * 3)) / 4;

  const statItems = [
    {
      label: isId ? 'PERMAINAN TERCATAT' : 'PLAYS RECORDED',
      value: String(allScores.length),
      sub: failCount > 0
        ? (isId ? `${passCount} Lulus • ${failCount} Gagal` : `${passCount} Pass • ${failCount} Fail`)
        : (isId ? `${fcCount} FC • ${passCount} Lulus` : `${fcCount} FC • ${passCount} Pass`),
      accent: '#38bdf8'
    },
    {
      label: isId ? 'PP TERTINGGI' : 'BEST PLAY PP',
      value: bestPp > 0 ? `${Math.round(bestPp).toLocaleString()}pp` : '-',
      sub: bestScoreIdx >= 0
        ? truncate(ctx, allScores[bestScoreIdx]?.beatmapset?.title || allScores[bestScoreIdx]?.beatmap?.version || '-', statW - 28)
        : (isId ? 'Belum ada skor lulus' : 'No passed plays'),
      accent: '#4ade80'
    },
    {
      label: isId ? 'RATA-RATA AKURASI' : 'AVG ACCURACY',
      value: `${avgAcc.toFixed(2)}%`,
      sub: isId ? `Dari ${allScores.length} permainan` : `Across ${allScores.length} plays`,
      accent: '#a78bfa'
    },
    {
      label: isId ? 'RATA-RATA BINTANG' : 'AVG STAR RATING',
      value: `${avgSr.toFixed(2)}★`,
      sub: isId ? 'Rata-rata kesulitan mod' : 'Modded difficulty avg',
      accent: '#fbbf24'
    }
  ];

  statItems.forEach((item, idx) => {
    const sx = tableX + idx * (statW + colGap);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.04)';
    ctx.beginPath();
    ctx.roundRect(sx, stripY, statW, statsStripH, 10);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.09)';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Small top accent line
    ctx.fillStyle = item.accent;
    ctx.beginPath();
    ctx.roundRect(sx + 14, stripY + 10, 26, 3, 2);
    ctx.fill();

    ctx.textAlign = 'left';
    ctx.font = `bold 10px ${FONT_STACK}`;
    ctx.fillStyle = '#94a3b8';
    ctx.fillText(item.label, sx + 14, stripY + 26);

    ctx.font = `bold 21px ${FONT_STACK}`;
    ctx.fillStyle = '#ffffff';
    ctx.fillText(item.value, sx + 14, stripY + 50);

    ctx.font = `600 11px ${FONT_STACK}`;
    ctx.fillStyle = '#94a3b8';
    ctx.fillText(truncate(ctx, item.sub, statW - 28), sx + 14, stripY + 66);
  });

  // --- SECTION C: PLAYS TABLE HEADER ---
  const tblHeaderY = stripY + statsStripH + 16;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
  ctx.beginPath();
  ctx.roundRect(tableX, tblHeaderY, tableW, tableHeaderH, 6);
  ctx.fill();

  const colRankX = tableX + 24;
  const colGradeX = tableX + 66;
  const colMapX = tableX + 104;
  const colModsX = tableX + 635;
  const colAccX = tableX + 730;
  const colComboX = tableX + 830;
  const colPpX = tableX + 970;
  const colSrX = tableX + tableW - 14;

  ctx.font = `bold 11px ${FONT_STACK}`;
  ctx.fillStyle = '#94a3b8';
  ctx.textAlign = 'center';
  ctx.fillText('#', colRankX, tblHeaderY + 19);
  ctx.fillText('GRADE', colGradeX, tblHeaderY + 19);
  ctx.textAlign = 'left';
  ctx.fillText('BEATMAP', colMapX, tblHeaderY + 19);
  ctx.textAlign = 'center';
  ctx.fillText('MODS', colModsX, tblHeaderY + 19);
  ctx.fillText(isId ? 'AKURASI' : 'ACC', colAccX, tblHeaderY + 19);
  ctx.fillText(isId ? 'KOMBO' : 'COMBO', colComboX, tblHeaderY + 19);
  ctx.textAlign = 'right';
  ctx.fillText('PP', colPpX, tblHeaderY + 19);
  ctx.fillText('SR', colSrX, tblHeaderY + 19);

  // --- SECTION D: PLAYS TABLE ROWS ---
  const rowsStartY = tblHeaderY + tableHeaderH + 4;

  for (let i = 0; i < count; i++) {
    const score = displayScores[i];
    const rowY = rowsStartY + (i * rowH);
    const bm = score.beatmap || {};
    const set = score.beatmapset || bm.beatmapset || {};

    const isBest = i === bestScoreIdx;
    const isFailed = score.passed === false || String(score.rank || '').toUpperCase() === 'F';
    const sr = getEffectiveStarRating(score);

    if (isFailed) {
      ctx.fillStyle = 'rgba(244, 63, 94, 0.06)';
    } else if (isBest) {
      ctx.fillStyle = 'rgba(74, 222, 128, 0.09)';
    } else {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 255, 255, 0.02)' : 'rgba(255, 255, 255, 0.04)';
    }

    ctx.beginPath();
    ctx.roundRect(tableX, rowY, tableW, rowH - 2, 6);
    ctx.fill();

    if (isBest) {
      ctx.fillStyle = '#4ade80';
      ctx.beginPath();
      ctx.roundRect(tableX, rowY, 3.5, rowH - 2, [6, 0, 0, 6]);
      ctx.fill();
    } else if (isFailed) {
      ctx.fillStyle = 'rgba(244, 63, 94, 0.6)';
      ctx.beginPath();
      ctx.roundRect(tableX, rowY, 2.5, rowH - 2, [6, 0, 0, 6]);
      ctx.fill();
    }

    // 1. Index
    ctx.textAlign = 'center';
    ctx.font = `bold 14px ${FONT_STACK}`;
    ctx.fillStyle = isBest ? '#4ade80' : (isFailed ? '#fb7185' : '#64748b');
    ctx.fillText(`#${i + 1}`, colRankX, rowY + 30);

    // 2. Grade Badge
    const grade = getRankGradeStyle(isFailed ? 'F' : score.rank);
    const gradeW = 32;
    const gradeH = 24;
    const gradeBoxX = colGradeX - (gradeW / 2);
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
    ctx.fillText(grade.label, colGradeX, gradeBoxY + 17);

    // 3. Beatmap Title & Difficulty
    ctx.textAlign = 'left';
    const titleStr = set.title || 'Unknown Beatmap';
    const diffStr = bm.version ? `[${bm.version}]` : '';
    ctx.font = `bold 14px ${FONT_STACK}`;
    ctx.fillStyle = '#f8fafc';
    ctx.fillText(truncate(ctx, titleStr, 460), colMapX, rowY + 21);

    ctx.font = `600 11px ${FONT_STACK}`;
    ctx.fillStyle = '#94a3b8';
    const subLine = `${set.artist || ''} ${diffStr}`.trim();
    ctx.fillText(truncate(ctx, subLine, 460), colMapX, rowY + 38);

    // 4. Mods
    const cleanMods = parseMods(score.mods || []);
    if (cleanMods.length === 0) {
      ctx.textAlign = 'center';
      ctx.font = `bold 11px ${FONT_STACK}`;
      ctx.fillStyle = '#64748b';
      ctx.fillText('NM', colModsX, rowY + 29);
    } else {
      const shownMods = cleanMods.slice(0, 3);
      const pillW = 30;
      const pillGap = 4;
      const totalModsW = (shownMods.length * pillW) + ((shownMods.length - 1) * pillGap);
      let mx = colModsX - (totalModsW / 2);
      for (const m of shownMods) {
        const ms = getLazerModStyle(m);
        ctx.fillStyle = ms.bg;
        ctx.beginPath();
        ctx.roundRect(mx, rowY + 15, pillW, 19, 5);
        ctx.fill();
        ctx.textAlign = 'center';
        ctx.font = `bold 10px ${FONT_STACK}`;
        ctx.fillStyle = ms.text;
        ctx.fillText(m, mx + (pillW / 2), rowY + 28);
        mx += pillW + pillGap;
      }
    }

    // 5. Accuracy
    ctx.textAlign = 'center';
    ctx.font = `bold 13px ${FONT_STACK}`;
    ctx.fillStyle = '#e2e8f0';
    ctx.fillText(`${(Number(score.accuracy || 0) * 100).toFixed(2)}%`, colAccX, rowY + 29);

    // 6. Combo & Misses
    const misses = score.statistics?.miss ?? score.statistics?.count_miss ?? 0;
    const fc = !isFailed && isFullCombo(score);
    ctx.font = `bold 13px ${FONT_STACK}`;
    ctx.fillStyle = fc ? '#4ade80' : '#cbd5e1';
    const comboText = bm.max_combo ? `${score.max_combo || 0}/${bm.max_combo}x` : `${score.max_combo || 0}x`;
    ctx.fillText(comboText, colComboX, rowY + 23);

    ctx.font = `600 10px ${FONT_STACK}`;
    if (isFailed) {
      ctx.fillStyle = '#fb7185';
      ctx.fillText(score.fail_percent ? `FAIL ${score.fail_percent}%` : 'FAIL', colComboX, rowY + 37);
    } else if (fc) {
      ctx.fillStyle = '#4ade80';
      ctx.fillText('FC', colComboX, rowY + 37);
    } else {
      ctx.fillStyle = misses > 0 ? '#f87171' : '#fbbf24';
      ctx.fillText(misses > 0 ? `${misses}x miss` : 'SB', colComboX, rowY + 37);
    }

    // 7. PP
    ctx.textAlign = 'right';
    ctx.font = `bold 15px ${FONT_STACK}`;
    if (isFailed) {
      ctx.fillStyle = '#fb7185';
      ctx.fillText('-', colPpX, rowY + 29);
    } else if (score.pp != null) {
      ctx.fillStyle = isBest ? '#4ade80' : '#38bdf8';
      const ppPrefix = score.is_unranked_pp ? '~' : '';
      ctx.fillText(`${ppPrefix}${Math.round(score.pp)}pp`, colPpX, rowY + 29);
    } else {
      ctx.fillStyle = '#64748b';
      ctx.fillText('-', colPpX, rowY + 29);
    }

    // 8. Star Rating
    ctx.textAlign = 'right';
    ctx.font = `bold 12px ${FONT_STACK}`;
    ctx.fillStyle = getStarRatingColor(sr);
    ctx.fillText(`${sr.toFixed(2)}★`, colSrX, rowY + 29);
  }

  // --- SECTION E: FOOTER ---
  const footerY = rowsStartY + (count * rowH) + 24;
  ctx.font = `600 11px ${FONT_STACK}`;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#64748b';
  const leftFooter = hiddenCount > 0
    ? (isId
      ? `Menampilkan ${count} dari ${allScores.length} permainan (+${hiddenCount} lainnya) • Columbina Bot`
      : `Showing ${count} of ${allScores.length} plays (+${hiddenCount} more) • Columbina Bot`)
    : (isId
      ? 'Columbina Bot • Pelacak Sesi Langsung'
      : 'Columbina Bot • Live Session Tracker');
  ctx.fillText(leftFooter, tableX, footerY);

  ctx.textAlign = 'right';
  const endDate = new Date(session.endedAt || Date.now());
  const dateStr = endDate.toLocaleDateString(isId ? 'id-ID' : 'en-US', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  });
  ctx.fillText(dateStr, tableX + tableW, footerY);

  ctx.restore();
  return canvas.toBuffer('image/png');
}

module.exports = {
  generateSessionSummaryCard,
  formatSessionDuration
};
