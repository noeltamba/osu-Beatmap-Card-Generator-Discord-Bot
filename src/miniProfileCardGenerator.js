const path = require('path');
const { createCanvas, loadImage, GlobalFonts } = require('@napi-rs/canvas');
const { calculatePlayerSkills } = require('./profileCardGenerator');
const { getIcon } = require('./iconHelper');

// Register Torus Font family
const fontsDir = path.join(__dirname, '..', 'assets', 'fonts');
try {
  GlobalFonts.registerFromPath(path.join(fontsDir, 'Torus-Regular.otf'), 'Torus');
  GlobalFonts.registerFromPath(path.join(fontsDir, 'Torus-SemiBold.otf'), 'Torus');
  GlobalFonts.registerFromPath(path.join(fontsDir, 'Torus-Bold.otf'), 'Torus');
  GlobalFonts.registerFromPath(path.join(fontsDir, 'Torus-Heavy.otf'), 'Torus');
} catch (e) {}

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

const PLAYSTYLE_THEMES = {
  speed: {
    text: '#c084fc',
    bg: 'rgba(192, 132, 252, 0.18)',
    border: 'rgba(192, 132, 252, 0.45)',
    glow: 'rgba(168, 85, 247, 0.30)'
  },
  aim: {
    text: '#fb7185',
    bg: 'rgba(244, 63, 94, 0.18)',
    border: 'rgba(244, 63, 94, 0.45)',
    glow: 'rgba(244, 63, 94, 0.30)'
  },
  clean_sheet: {
    text: '#34d399',
    bg: 'rgba(52, 211, 153, 0.18)',
    border: 'rgba(52, 211, 153, 0.45)',
    glow: 'rgba(16, 185, 129, 0.30)'
  },
  hybrid: {
    text: '#38bdf8',
    bg: 'rgba(56, 189, 248, 0.18)',
    border: 'rgba(56, 189, 248, 0.45)',
    glow: 'rgba(56, 189, 248, 0.30)'
  },
  all_rounder: {
    text: '#fbbf24',
    bg: 'rgba(251, 191, 36, 0.18)',
    border: 'rgba(251, 191, 36, 0.45)',
    glow: 'rgba(251, 191, 36, 0.30)'
  }
};

function truncate(ctx, text, maxWidth) {
  if (!text) return '';
  if (ctx.measureText(text).width <= maxWidth) return text;
  let t = String(text);
  while (t.length > 0 && ctx.measureText(t + '...').width > maxWidth) {
    t = t.slice(0, -1);
  }
  return t + '...';
}

function formatCompactNumber(num) {
  if (!num || isNaN(num)) return '0';
  if (num >= 1e9) return (num / 1e9).toFixed(1) + 'B';
  if (num >= 1e6) return (num / 1e6).toFixed(1) + 'M';
  if (num >= 1e4) return (num / 1e3).toFixed(1) + 'K';
  return Number(num).toLocaleString();
}

function formatHoursCompact(seconds, lang = 'en') {
  const isId = lang === 'id';
  if (!seconds || seconds <= 0) return isId ? '0j' : '0h';
  const hours = Math.round(seconds / 3600);
  return isId ? `${hours.toLocaleString()}j` : `${hours.toLocaleString()}h`;
}

/**
 * Generate an ultra-compact, pocket-sized Mini Profile Card (520 x 210 px) for `;pcard` / `/pcard`.
 * Zero wasted space, crisp frosted glass badge layout.
 *
 * @param {object} user - osu! API v2 user object
 * @param {Array} topScores - optional top scores for playstyle tag & skill mini-bar
 * @param {object} options - { lang }
 * @returns {Promise<Buffer>} PNG image buffer
 */
async function generateMiniProfileCard(user, topScores = [], options = {}) {
  const lang = options.lang === 'id' ? 'id' : 'en';
  const isId = lang === 'id';

  const width = 520;
  const height = 210;
  const cardRadius = 18;

  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext('2d');

  // Preload resources in parallel
  const coverUrl =
    user.cover?.custom_url ||
    user.cover?.url ||
    user.cover_url ||
    (topScores[0]?.beatmapset?.covers && (topScores[0].beatmapset.covers['cover@2x'] || topScores[0].beatmapset.covers.cover)) ||
    null;

  const avatarUrl = user.avatar_url || `https://a.ppy.sh/${user.id || 1}`;
  const countryCode = user.country?.code || user.country_code || '';
  const flagUrl = countryCode ? `https://osu.ppy.sh/images/flags/${countryCode.toUpperCase()}.png` : null;
  const bobaPath = path.join(__dirname, '..', 'assets', 'images', 'Columbina Boba.jpg');

  const [skills, coverImg, avatarImg, flagImg, icoHeart, bobaImg] = await Promise.all([
    calculatePlayerSkills(topScores, lang),
    coverUrl ? loadImage(coverUrl).catch(() => null) : Promise.resolve(null),
    loadImage(avatarUrl).catch(() => null),
    flagUrl ? loadImage(flagUrl).catch(() => null) : Promise.resolve(null),
    user.is_supporter ? getIcon('heart', '#f472b6', 11, { fill: '#f472b6', strokeWidth: 1 }).catch(() => null) : Promise.resolve(null),
    loadImage(bobaPath).catch(() => null)
  ]);

  const theme = PLAYSTYLE_THEMES[skills.archetype] || PLAYSTYLE_THEMES.all_rounder;
  const stats = user.statistics || {};

  // Clip outer rounded card
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(0, 0, width, height, cardRadius);
  ctx.clip();

  // 1. Base Dark Background
  ctx.fillStyle = '#070a12';
  ctx.fillRect(0, 0, width, height);

  // 2. Player Cover Banner Background (Full Bleed + Frosted Gradient)
  if (coverImg) {
    const aspect = coverImg.width / coverImg.height;
    let drawW = width;
    let drawH = width / aspect;
    if (drawH < height) {
      drawH = height;
      drawW = height * aspect;
    }
    const drawX = (width - drawW) / 2;
    const drawY = (height - drawH) / 2;

    ctx.save();
    ctx.filter = 'blur(3px)';
    ctx.drawImage(coverImg, drawX, drawY, drawW, drawH);
    ctx.filter = 'none';
    ctx.restore();

    const overlay = ctx.createLinearGradient(0, 0, 0, height);
    overlay.addColorStop(0, 'rgba(7, 10, 18, 0.58)');
    overlay.addColorStop(0.55, 'rgba(7, 10, 18, 0.84)');
    overlay.addColorStop(1, 'rgba(6, 8, 15, 0.95)');
    ctx.fillStyle = overlay;
    ctx.fillRect(0, 0, width, height);
  } else {
    const fallbackGrad = ctx.createLinearGradient(0, 0, width, height);
    fallbackGrad.addColorStop(0, '#111827');
    fallbackGrad.addColorStop(1, '#05070e');
    ctx.fillStyle = fallbackGrad;
    ctx.fillRect(0, 0, width, height);
  }

  // Ambient archetype radial glow (top-right)
  const ambientGlow = ctx.createRadialGradient(width - 70, 35, 10, width - 70, 35, 220);
  ambientGlow.addColorStop(0, theme.glow);
  ambientGlow.addColorStop(1, 'rgba(7, 10, 18, 0)');
  ctx.fillStyle = ambientGlow;
  ctx.fillRect(0, 0, width, height);

  // =============================================================
  // ROW 1: AVATAR + IDENTITY (LEFT)  |  BIG PP & PLAYSTYLE (RIGHT)
  // =============================================================
  const padX = 18;
  const topY = 16;
  const avSize = 68;
  const avX = padX;
  const avY = topY;

  // Draw Avatar
  ctx.save();
  if (avatarImg) {
    ctx.beginPath();
    ctx.roundRect(avX, avY, avSize, avSize, 15);
    ctx.clip();
    ctx.drawImage(avatarImg, avX, avY, avSize, avSize);
  } else {
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.roundRect(avX, avY, avSize, avSize, 15);
    ctx.fill();
  }
  ctx.restore();

  // Avatar crisp border
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.30)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.roundRect(avX, avY, avSize, avSize, 15);
  ctx.stroke();
  ctx.restore();

  // Right Side: Prominent Total PP + Archetype Pill
  const totalPpVal = stats.pp ? `${Math.round(stats.pp).toLocaleString()}pp` : '0pp';
  ctx.save();
  ctx.textAlign = 'right';
  ctx.font = `bold 24px ${FONT_STACK}`;
  const ppTextW = ctx.measureText(totalPpVal).width;

  ctx.shadowColor = 'rgba(56, 189, 248, 0.35)';
  ctx.shadowBlur = 10;
  ctx.fillStyle = '#f8fafc';
  ctx.fillText(totalPpVal, width - padX, topY + 25);
  ctx.shadowBlur = 0;

  // Archetype Pill right below Total PP
  const styleLabel = skills.playstyle;
  ctx.font = `bold 10px ${FONT_STACK}`;
  const styleTextW = ctx.measureText(styleLabel).width;
  const stylePillW = styleTextW + 16;
  const stylePillH = 20;
  const stylePillX = width - padX - stylePillW;
  const stylePillY = topY + 34;

  ctx.fillStyle = theme.bg;
  ctx.beginPath();
  ctx.roundRect(stylePillX, stylePillY, stylePillW, stylePillH, 10);
  ctx.fill();
  ctx.strokeStyle = theme.border;
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = theme.text;
  ctx.fillText(styleLabel, stylePillX + (stylePillW / 2), stylePillY + 13.5);
  ctx.restore();

  // Middle Identity: Country Flag + Username + Supporter Heart + Global/Country Rank
  const infoX = avX + avSize + 14;
  const flagW = flagImg ? 23 : 0;
  const flagH = 15;
  const flagGap = flagImg ? 8 : 0;
  const nameStartX = infoX + flagW + flagGap;
  const maxUserW = Math.max(100, width - padX - nameStartX - Math.max(ppTextW, stylePillW) - 18);

  if (flagImg) {
    const flagY = topY + 9;
    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.65)';
    ctx.shadowBlur = 4;
    ctx.beginPath();
    ctx.roundRect(infoX, flagY, flagW, flagH, 3);
    ctx.clip();
    ctx.drawImage(flagImg, infoX, flagY, flagW, flagH);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
  }

  ctx.save();
  ctx.textAlign = 'left';
  ctx.font = `bold 21px ${FONT_STACK}`;
  ctx.fillStyle = '#ffffff';
  const cleanName = truncate(ctx, user.username || 'Player', maxUserW - (user.is_supporter ? 22 : 0));
  ctx.fillText(cleanName, nameStartX, topY + 24);

  // Supporter Badge next to username
  if (user.is_supporter) {
    const nameW = ctx.measureText(cleanName).width;
    const supX = nameStartX + nameW + 7;
    const supY = topY + 8;
    ctx.fillStyle = 'rgba(244, 114, 182, 0.20)';
    ctx.beginPath();
    ctx.roundRect(supX, supY, 19, 18, 6);
    ctx.fill();
    ctx.strokeStyle = 'rgba(244, 114, 182, 0.55)';
    ctx.lineWidth = 1;
    ctx.stroke();
    if (icoHeart) {
      ctx.drawImage(icoHeart, supX + 4, supY + 3.5, 11, 11);
    }
  }

  // Global Rank & Country Rank line
  const globalRank = stats.global_rank ? `#${stats.global_rank.toLocaleString()}` : (isId ? 'Tidak Aktif' : 'Unranked');
  const countryRank = stats.country_rank ? `#${stats.country_rank.toLocaleString()} ${countryCode.toUpperCase()}` : '';

  ctx.font = `bold 14px ${FONT_STACK}`;
  ctx.fillStyle = '#38bdf8';
  ctx.fillText(globalRank, infoX, topY + 46);
  const gRankW = ctx.measureText(globalRank).width;

  if (countryRank) {
    ctx.font = `600 12px ${FONT_STACK}`;
    ctx.fillStyle = '#94a3b8';
    ctx.fillText(`  •  ${countryRank}`, infoX + gRankW, topY + 46);
  }

  // Peak Rank subtle line
  const peakRank = user.rank_highest?.rank;
  const levelCurrent = stats.level?.current || 0;
  const subMeta = peakRank
    ? `${isId ? 'Puncak' : 'Peak'} #${peakRank.toLocaleString()}  •  Lv.${levelCurrent}`
    : `Lv.${levelCurrent}  •  osu!${user.playmode && user.playmode !== 'osu' ? user.playmode : ''}`;

  ctx.font = `600 11px ${FONT_STACK}`;
  ctx.fillStyle = '#64748b';
  ctx.fillText(subMeta, infoX, topY + 64);
  ctx.restore();

  // =============================================================
  // ROW 2: COMPACT 4-STAT CAPSULE GRID (ACC | PLAYS | TIME | TOP)
  // =============================================================
  const gridY = 98;
  const gridH = 52;
  const gridGap = 8;
  const boxW = (width - (padX * 2) - (gridGap * 3)) / 4;

  const top1Pp = topScores && topScores[0]?.pp ? `${Math.round(topScores[0].pp)}pp` : '-';
  const hitAcc = stats.hit_accuracy != null ? `${Number(stats.hit_accuracy).toFixed(2)}%` : '-';
  const playCount = formatCompactNumber(stats.play_count || 0);
  const playTime = formatHoursCompact(stats.play_time || 0, lang);

  const statCells = [
    { label: isId ? 'AKURASI' : 'ACCURACY', value: hitAcc, color: '#4ade80' },
    { label: 'TOP PLAY', value: top1Pp, color: '#facc15' },
    { label: isId ? 'MAIN' : 'PLAYS', value: playCount, color: '#f8fafc' },
    { label: isId ? 'WAKTU' : 'HOURS', value: playTime, color: '#7dd3fc' }
  ];

  for (let i = 0; i < statCells.length; i++) {
    const cell = statCells[i];
    const cx = padX + i * (boxW + gridGap);

    ctx.save();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
    ctx.beginPath();
    ctx.roundRect(cx, gridY, boxW, gridH, 11);
    ctx.fill();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.09)';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.font = `bold 9.5px ${FONT_STACK}`;
    ctx.fillStyle = '#64748b';
    ctx.fillText(cell.label, cx + (boxW / 2), gridY + 18);

    ctx.font = `bold 15px ${FONT_STACK}`;
    ctx.fillStyle = cell.color;
    ctx.fillText(cell.value, cx + (boxW / 2), gridY + 39);
    ctx.restore();
  }

  // =============================================================
  // ROW 3: MINI SKILL RATIO BAR (LEFT)  |  GRADE CHIPS (RIGHT)
  // =============================================================
  const bottomY = 164;

  // Left: Segmented Horizontal Skill Bar (Aim / Speed / Acc)
  const barX = padX;
  const barW = 215;
  const barH = 7;
  const barY = bottomY + 17;

  const aimPct = Math.max(5, skills.aimPct || 33.3);
  const speedPct = Math.max(5, skills.speedPct || 33.3);
  const accPct = Math.max(5, skills.accPct || 33.4);
  const sumPct = aimPct + speedPct + accPct;

  const wAim = (aimPct / sumPct) * barW;
  const wSpeed = (speedPct / sumPct) * barW;
  const wAcc = barW - wAim - wSpeed;

  // Skill percentages compact legend above bar
  ctx.save();
  ctx.textAlign = 'left';
  ctx.font = `bold 10px ${FONT_STACK}`;

  ctx.fillStyle = '#f43f5e';
  const aimTxt = `AIM ${Math.round(skills.aimPct)}%`;
  ctx.fillText(aimTxt, barX, bottomY + 10);
  const aimW = ctx.measureText(aimTxt).width;

  ctx.fillStyle = '#a855f7';
  const spdTxt = `SPD ${Math.round(skills.speedPct)}%`;
  ctx.fillText(spdTxt, barX + aimW + 10, bottomY + 10);
  const spdW = ctx.measureText(spdTxt).width;

  ctx.fillStyle = '#10b981';
  const accTxt = `ACC ${Math.round(skills.accPct)}%`;
  ctx.fillText(accTxt, barX + aimW + 10 + spdW + 10, bottomY + 10);

  // Segmented pill bar
  ctx.beginPath();
  ctx.roundRect(barX, barY, barW, barH, 3.5);
  ctx.clip();

  ctx.fillStyle = '#f43f5e';
  ctx.fillRect(barX, barY, wAim - 1, barH);

  ctx.fillStyle = '#a855f7';
  ctx.fillRect(barX + wAim, barY, wSpeed - 1, barH);

  ctx.fillStyle = '#10b981';
  ctx.fillRect(barX + wAim + wSpeed, barY, wAcc, barH);
  ctx.restore();

  // Right: Compact Grade Pills (SS total, S total, A)
  const grades = stats.grade_counts || {};
  const totalSS = (grades.ssh || 0) + (grades.ss || 0);
  const totalS = (grades.sh || 0) + (grades.s || 0);
  const totalA = grades.a || 0;

  const gradePills = [
    { label: 'SS', count: formatCompactNumber(totalSS), color: '#fbbf24', bg: 'rgba(251, 191, 36, 0.14)', border: 'rgba(251, 191, 36, 0.40)' },
    { label: 'S', count: formatCompactNumber(totalS), color: '#38bdf8', bg: 'rgba(56, 189, 248, 0.14)', border: 'rgba(56, 189, 248, 0.40)' },
    { label: 'A', count: formatCompactNumber(totalA), color: '#4ade80', bg: 'rgba(74, 222, 128, 0.14)', border: 'rgba(74, 222, 128, 0.40)' }
  ];

  let rightCursor = width - padX;
  let leftmostPillX = width - padX;
  const gPillY = bottomY + 2;
  const gPillH = 24;

  for (let i = gradePills.length - 1; i >= 0; i--) {
    const g = gradePills[i];
    ctx.font = `bold 11px ${FONT_STACK}`;
    const lblW = ctx.measureText(g.label).width;
    const cntW = ctx.measureText(g.count).width;
    const pillW = lblW + cntW + 20;
    const pillX = rightCursor - pillW;
    leftmostPillX = pillX;

    ctx.save();
    ctx.fillStyle = g.bg;
    ctx.beginPath();
    ctx.roundRect(pillX, gPillY, pillW, gPillH, 7);
    ctx.fill();
    ctx.strokeStyle = g.border;
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = g.color;
    ctx.fillText(g.label, pillX + 7, gPillY + 16);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#f8fafc';
    ctx.fillText(g.count, pillX + pillW - 7, gPillY + 16);
    ctx.restore();

    rightCursor = pillX - 6;
  }

  // Center Watermark in the gap between the skill bar (left) and grade chips (right)
  const wmGapLeft = barX + barW;
  const wmGapRight = leftmostPillX;
  const wmGapW = wmGapRight - wmGapLeft;
  const wmCenterX = (wmGapLeft + wmGapRight) / 2;
  const wmCenterY = gPillY + (gPillH / 2);

  const wmText = 'Columbina';
  const wmIconSize = bobaImg ? 15 : 0;
  const wmIconGap = bobaImg ? 5 : 0;

  ctx.save();
  ctx.font = `600 9.5px ${FONT_STACK}`;
  const wmTextW = ctx.measureText(wmText).width;
  const wmFullW = wmIconSize + wmIconGap + wmTextW;

  if (wmGapW >= wmFullW + 10) {
    const startX = wmCenterX - (wmFullW / 2);
    if (bobaImg) {
      const iconY = wmCenterY - (wmIconSize / 2);
      ctx.save();
      ctx.globalAlpha = 0.72;
      ctx.beginPath();
      ctx.arc(startX + (wmIconSize / 2), wmCenterY, wmIconSize / 2, 0, Math.PI * 2);
      ctx.clip();
      ctx.drawImage(bobaImg, startX, iconY, wmIconSize, wmIconSize);
      ctx.restore();

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.arc(startX + (wmIconSize / 2), wmCenterY, wmIconSize / 2, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
    ctx.fillText(wmText, startX + wmIconSize + wmIconGap, gPillY + 15.5);
  } else if (bobaImg && wmGapW >= wmIconSize + 10) {
    // Narrow gap fallback: icon only so it never collides with grade chips
    const iconX = wmCenterX - (wmIconSize / 2);
    const iconY = wmCenterY - (wmIconSize / 2);
    ctx.save();
    ctx.globalAlpha = 0.72;
    ctx.beginPath();
    ctx.arc(wmCenterX, wmCenterY, wmIconSize / 2, 0, Math.PI * 2);
    ctx.clip();
    ctx.drawImage(bobaImg, iconX, iconY, wmIconSize, wmIconSize);
    ctx.restore();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.arc(wmCenterX, wmCenterY, wmIconSize / 2, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();

  // Outer Frosted Glass Border & Subtle Bottom Accent Line
  ctx.save();
  const outerBorder = ctx.createLinearGradient(0, 0, width, height);
  outerBorder.addColorStop(0, 'rgba(255, 255, 255, 0.26)');
  outerBorder.addColorStop(0.5, 'rgba(255, 255, 255, 0.08)');
  outerBorder.addColorStop(1, theme.border);
  ctx.strokeStyle = outerBorder;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(0, 0, width, height, cardRadius);
  ctx.stroke();

  // Subtle bottom accent bar
  const stripGrad = ctx.createLinearGradient(0, height - 2, width, height - 2);
  stripGrad.addColorStop(0, '#f43f5e');
  stripGrad.addColorStop(0.5, '#a855f7');
  stripGrad.addColorStop(1, '#38bdf8');
  ctx.fillStyle = stripGrad;
  ctx.fillRect(0, height - 2, width, 2);
  ctx.restore();

  ctx.restore();
  return canvas.toBuffer('image/png');
}

module.exports = {
  generateMiniProfileCard
};
