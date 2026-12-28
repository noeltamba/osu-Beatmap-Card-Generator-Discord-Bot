const path = require('path');
const { createCanvas, loadImage, GlobalFonts } = require('@napi-rs/canvas');
const {
  formatRelativeTime,
  getRankGradeStyle,
  getStarRatingColor,
  getLazerModStyle,
  parseMods,
  calculateModdedStats,
  isFullCombo,
  getModeName
} = require('./utils');
const { getIcon } = require('./iconHelper');

// Register Torus Font family (official osu! typeface bundled in assets/fonts)
const fontsDir = path.join(__dirname, '..', 'assets', 'fonts');
try {
  GlobalFonts.registerFromPath(path.join(fontsDir, 'Torus-Regular.otf'), 'Torus');
  GlobalFonts.registerFromPath(path.join(fontsDir, 'Torus-SemiBold.otf'), 'Torus');
  GlobalFonts.registerFromPath(path.join(fontsDir, 'Torus-Bold.otf'), 'Torus');
  GlobalFonts.registerFromPath(path.join(fontsDir, 'Torus-Heavy.otf'), 'Torus');
} catch (_) {}

// Register CJK fallback fonts from Windows for Japanese, Chinese, and Korean map titles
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

// Core palette (dark osu! surface + single primary amber-gold accent for #1 focal peak)
const PALETTE = {
  baseBg: '#090d16',
  panelBg: 'rgba(13, 18, 30, 0.90)',
  surface: '#121928',
  surfaceAlt: '#161f32',
  hairline: 'rgba(255, 255, 255, 0.08)',
  hairlineSoft: 'rgba(255, 255, 255, 0.05)',
  textPrimary: '#f8fafc',
  textSecondary: '#cbd5e1',
  textMuted: '#94a3b8', // >= 6.3:1 on #0d121e (WCAG AA compliant)
  accentGold: '#f5c451',
  accentGoldSoft: 'rgba(245, 196, 81, 0.14)',
  accentGoldBorder: 'rgba(245, 196, 81, 0.45)',
  silver: '#e2e8f0',
  silverSoft: 'rgba(226, 232, 240, 0.11)',
  silverBorder: 'rgba(226, 232, 240, 0.30)',
  bronze: '#fdba74',
  bronzeSoft: 'rgba(253, 186, 116, 0.11)',
  bronzeBorder: 'rgba(253, 186, 116, 0.30)',
  fcGreen: '#4ade80',
  ifFcSky: '#38bdf8',
  missRose: '#fb7185',
  missBg: 'rgba(251, 113, 133, 0.16)',
  missBorder: 'rgba(251, 113, 133, 0.42)'
};

function truncate(ctx, text, maxWidth) {
  if (!text) return '';
  const str = String(text);
  if (ctx.measureText(str).width <= maxWidth) return str;
  let t = str;
  while (t.length > 0 && ctx.measureText(t + '...').width > maxWidth) {
    t = t.slice(0, -1);
  }
  return t + '...';
}

function drawCoverImage(ctx, img, x, y, w, h) {
  const aspect = img.width / img.height;
  let drawW = w;
  let drawH = w / aspect;
  if (drawH < h) {
    drawH = h;
    drawW = h * aspect;
  }
  const drawX = x + (w - drawW) / 2;
  const drawY = y + (h - drawH) / 2;
  ctx.drawImage(img, drawX, drawY, drawW, drawH);
}

function getEffectiveStarRating(score, beatmap) {
  const bm = beatmap || score.beatmap || {};
  if (score.modded_difficulty_rating) return Number(score.modded_difficulty_rating);
  if (bm.modded_difficulty_rating) return Number(bm.modded_difficulty_rating);
  const mods = score.mods || [];
  if (mods.length > 0) {
    const modded = calculateModdedStats(bm, mods, score.mode || bm.mode || 'osu');
    if (modded?.sr) return Number(modded.sr);
  }
  return Number(bm.difficulty_rating || 0);
}

function getBeatmapCoverUrl(score, size = 'card') {
  const bm = score?.beatmap || {};
  const set = score?.beatmapset || bm.beatmapset || {};
  const covers = set.covers || {};
  const setId = bm.beatmapset_id || set.id;

  if (size === 'hero') {
    return covers['cover@2x'] || covers.cover || covers['card@2x'] ||
      (setId ? `https://assets.ppy.sh/beatmaps/${setId}/covers/cover@2x.jpg` : null);
  }
  if (size === 'card') {
    return covers['card@2x'] || covers.card || covers.cover ||
      (setId ? `https://assets.ppy.sh/beatmaps/${setId}/covers/card.jpg` : null);
  }
  return covers['list@2x'] || covers.list || covers.card ||
    (setId ? `https://assets.ppy.sh/beatmaps/${setId}/covers/list.jpg` : null);
}

function getComboDisplay(score, bm) {
  const userCombo = (score.max_combo || 0).toLocaleString();
  const mapMax = bm.max_combo || bm.count_max_combo || 0;
  const misses = score.statistics?.miss ?? score.statistics?.count_miss ?? 0;
  const isFc = isFullCombo(score, bm, mapMax);
  const text = isFc
    ? `${userCombo}x`
    : (mapMax > 0 ? `${userCombo} / ${mapMax.toLocaleString()}x` : `${userCombo}x`);
  return { text, isFc, misses };
}

function drawModBadges(ctx, mods, x, y, options = {}) {
  const { align = 'left', badgeH = 18, badgeGap = 4, fontSize = 10, maxWidth = 140 } = options;
  const rawMods = parseMods(mods);

  if (rawMods.length === 0) {
    ctx.save();
    ctx.font = `600 ${fontSize}px ${FONT_STACK}`;
    ctx.fillStyle = PALETTE.textMuted;
    ctx.textAlign = align;
    ctx.fillText('NM', x, y + badgeH - 5);
    ctx.restore();
    return 20;
  }

  ctx.save();
  ctx.font = `bold ${fontSize}px ${FONT_STACK}`;
  const items = [];
  let totalW = 0;

  for (const m of rawMods) {
    const style = getLazerModStyle(m);
    const w = Math.max(22, Math.ceil(ctx.measureText(m).width + 8));
    const nextW = totalW + (items.length > 0 ? badgeGap : 0) + w;
    if (nextW > maxWidth && items.length > 0) break;
    items.push({ mod: m, w, style });
    totalW = nextW;
  }

  let currX = align === 'center' ? x - totalW / 2 : (align === 'right' ? x - totalW : x);

  for (const b of items) {
    ctx.fillStyle = b.style.bg;
    ctx.beginPath();
    ctx.roundRect(currX, y, b.w, badgeH, 5);
    ctx.fill();

    ctx.strokeStyle = b.style.border;
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = b.style.color;
    ctx.fillText(b.mod, currX + b.w / 2, y + badgeH - 5);
    currX += b.w + badgeGap;
  }
  ctx.restore();
  return totalW;
}

function drawSrPill(ctx, sr, x, y, fontSize = 10) {
  const srInfo = getStarRatingColor(sr);
  const label = `★ ${sr.toFixed(2)}`;
  ctx.save();
  ctx.font = `bold ${fontSize}px ${FONT_STACK}`;
  const w = Math.ceil(ctx.measureText(label).width + 10);
  const h = fontSize + 6;

  ctx.fillStyle = srInfo.bg;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 4);
  ctx.fill();
  if (srInfo.border) {
    ctx.strokeStyle = srInfo.border;
    ctx.lineWidth = 1;
    ctx.stroke();
  }
  ctx.textAlign = 'left';
  ctx.fillStyle = srInfo.text;
  ctx.fillText(label, x + 5, y + h - 4);
  ctx.restore();
  return w;
}

function drawMissChip(ctx, misses, x, y, h = 16) {
  if (!misses || misses <= 0) return 0;
  const label = `${misses}x`;
  ctx.save();
  ctx.font = `bold 9.5px ${FONT_STACK}`;
  const w = Math.max(20, Math.ceil(ctx.measureText(label).width + 8));

  ctx.fillStyle = PALETTE.missBg;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 4);
  ctx.fill();
  ctx.strokeStyle = PALETTE.missBorder;
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.missRose;
  ctx.fillText(label, x + w / 2, y + h - 4);
  ctx.restore();
  return w;
}

function drawGradeBox(ctx, rank, x, y, w, h, fontSize = 13, radius = 7) {
  const grade = getRankGradeStyle(rank);
  ctx.save();
  ctx.fillStyle = grade.bg;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.fill();
  ctx.strokeStyle = grade.color;
  ctx.lineWidth = 1.1;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.font = `bold ${fontSize}px ${FONT_STACK}`;
  ctx.fillStyle = grade.color;
  ctx.fillText(grade.label, x + w / 2, y + h / 2 + fontSize * 0.35);
  ctx.restore();
}

/**
 * Generates the redesigned Top Plays card featuring:
 * - Zone 1: Player identity header with flag, supporter heart, and real summary stats
 * - Zone 2: Full-width #1 Hero Showcase banner with real beatmap cover art
 * - Zone 3: Side-by-side #2 and #3 Podium cards (when present)
 * - Zone 4: Crisp #4..#N Performance Ledger with cover thumbnails and weighted PP
 * - Zone 5: Footer with weighting formula note and Columbina Bot watermark
 *
 * @param {object} user - osu! API v2 user object
 * @param {Array<object>} scores - Best performance plays (1..10)
 * @param {object} options - { lang }
 * @returns {Promise<Buffer>} PNG image buffer
 */
async function generateTopPlaysCard(user = {}, scores = [], options = {}) {
  const lang = options.lang === 'id' ? 'id' : 'en';
  const isId = lang === 'id';
  const safeScores = Array.isArray(scores) ? scores.slice(0, 10) : [];
  const count = safeScores.length;

  const width = 1120;
  const padX = 28;
  const innerW = width - padX * 2; // 1064px

  // Vertical layout metrics computed strictly from real score count
  const headerTop = 24;
  const headerH = 74;
  const heroGap = 16;
  const heroH = count > 0 ? 132 : 120;
  const hasPodium = count >= 2;
  const podiumGapTop = hasPodium ? 14 : 0;
  const podiumH = hasPodium ? 92 : 0;
  const ledgerScores = count >= 4 ? safeScores.slice(3) : [];
  const ledgerGapTop = ledgerScores.length > 0 ? 16 : 0;
  const ledgerHeaderH = ledgerScores.length > 0 ? 28 : 0;
  const ledgerRowH = 56;
  const ledgerH = ledgerScores.length > 0 ? ledgerHeaderH + 4 + ledgerScores.length * ledgerRowH : 0;
  const footerGapTop = 18;
  const footerH = 26;
  const bottomPad = 20;

  const height = headerTop + headerH + heroGap + heroH + podiumGapTop + podiumH +
    ledgerGapTop + ledgerH + footerGapTop + footerH + bottomPad;

  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext('2d');

  // Preload visual assets in parallel (reusing only verified osu! and bot assets)
  const avatarUrl = user.avatar_url || `https://a.ppy.sh/${user.id || 1}`;
  const countryCode = user.country?.code || user.country_code || '';
  const flagUrl = countryCode ? `https://osu.ppy.sh/images/flags/${countryCode.toUpperCase()}.png` : null;
  const bobaPath = path.join(__dirname, '..', 'assets', 'images', 'Columbina Boba.jpg');

  const coverUrls = safeScores.map((s, idx) =>
    getBeatmapCoverUrl(s, idx === 0 ? 'hero' : (idx <= 2 ? 'card' : 'list'))
  );
  const fallbackBgUrl = coverUrls[0] || user.cover?.custom_url || user.cover?.url || user.cover_url || null;

  const [avatarImg, flagImg, bobaImg, icoHeart, heroFallbackBg, ...coverImgs] = await Promise.all([
    loadImage(avatarUrl).catch(() => null),
    flagUrl ? loadImage(flagUrl).catch(() => null) : Promise.resolve(null),
    loadImage(bobaPath).catch(() => null),
    user.is_supporter ? getIcon('heart', '#f472b6', 12, { fill: '#f472b6', strokeWidth: 1 }).catch(() => null) : Promise.resolve(null),
    fallbackBgUrl && fallbackBgUrl !== coverUrls[0] ? loadImage(fallbackBgUrl).catch(() => null) : Promise.resolve(null),
    ...coverUrls.map(url => url ? loadImage(url).catch(() => null) : Promise.resolve(null))
  ]);

  const bgImage = coverImgs[0] || heroFallbackBg;

  // Clip outer rounded frame
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(0, 0, width, height, 22);
  ctx.clip();

  // Base dark surface
  ctx.fillStyle = PALETTE.baseBg;
  ctx.fillRect(0, 0, width, height);

  // Single soft blurred backdrop derived from #1 beatmap cover (or user banner)
  if (bgImage) {
    ctx.save();
    ctx.filter = 'blur(26px)';
    drawCoverImage(ctx, bgImage, -20, -20, width + 40, height + 40);
    ctx.filter = 'none';
    ctx.restore();

    const scrim = ctx.createLinearGradient(0, 0, 0, height);
    scrim.addColorStop(0, 'rgba(9, 13, 22, 0.80)');
    scrim.addColorStop(0.35, 'rgba(9, 13, 22, 0.90)');
    scrim.addColorStop(1, 'rgba(9, 13, 22, 0.95)');
    ctx.fillStyle = scrim;
    ctx.fillRect(0, 0, width, height);
  }

  // Subtle top border hairline
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(0, 0, width, height, 22);
  ctx.stroke();

  // =============================================================
  // ZONE 1: PLAYER IDENTITY HEADER
  // =============================================================
  const avSize = 64;
  const avX = padX;
  const avY = headerTop + 5;

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(avX, avY, avSize, avSize, 14);
  ctx.clip();
  if (avatarImg) {
    ctx.drawImage(avatarImg, avX, avY, avSize, avSize);
  } else {
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(avX, avY, avSize, avSize);
  }
  ctx.restore();

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.24)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(avX, avY, avSize, avSize, 14);
  ctx.stroke();

  // Right-side title & real summary strip (measured first to bound username width cleanly)
  const titleText = count === 0
    ? (isId ? 'SKOR TERBAIK' : 'TOP PLAYS')
    : (count === 1
      ? (isId ? 'SKOR TERBAIK #1' : 'TOP 1 PLAY')
      : (isId ? `${count} SKOR TERBAIK` : `TOP ${count} PLAYS`));
  const modeLabel = getModeName(safeScores[0]?.mode || user.playmode || 'osu').toUpperCase();

  ctx.textAlign = 'right';
  ctx.font = `bold 20px ${FONT_STACK}`;
  ctx.fillStyle = PALETTE.accentGold;
  const titleW = ctx.measureText(titleText).width;
  ctx.fillText(titleText, width - padX, headerTop + 30);

  // Mode tag beside/below title + real average accuracy and PP spread
  const avgAcc = count > 0
    ? safeScores.reduce((sum, s) => sum + (Number(s.accuracy || 0) * 100), 0) / count
    : 0;
  const firstPp = count > 0 ? Math.round(safeScores[0].pp || 0) : 0;
  const lastPp = count > 0 ? Math.round(safeScores[count - 1].pp || 0) : 0;
  const metaRight = count > 1
    ? `${modeLabel}  •  ${isId ? 'Rata² Akurasi' : 'Avg Acc'} ${avgAcc.toFixed(2)}%  •  ${firstPp.toLocaleString()}pp ${isId ? 'ke' : 'to'} ${lastPp.toLocaleString()}pp`
    : (count === 1
      ? `${modeLabel}  •  ${isId ? 'Akurasi' : 'Acc'} ${avgAcc.toFixed(2)}%`
      : modeLabel);

  ctx.font = `600 12px ${FONT_STACK}`;
  ctx.fillStyle = PALETTE.textMuted;
  ctx.fillText(metaRight, width - padX, headerTop + 54);
  const rightBlockW = Math.max(titleW, ctx.measureText(metaRight).width);

  // Flag positioned cleanly to the left of username
  const infoX = avX + avSize + 16;
  const flagW = flagImg ? 24 : 0;
  const flagH = 16;
  const flagGap = flagImg ? 9 : 0;
  const nameStartX = infoX + flagW + flagGap;
  const maxNameW = Math.max(140, width - padX - rightBlockW - 28 - nameStartX - (user.is_supporter ? 28 : 0));

  if (flagImg) {
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(infoX, headerTop + 14, flagW, flagH, 3);
    ctx.clip();
    ctx.drawImage(flagImg, infoX, headerTop + 14, flagW, flagH);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
  }

  ctx.textAlign = 'left';
  ctx.font = `bold 24px ${FONT_STACK}`;
  ctx.fillStyle = PALETTE.textPrimary;
  const cleanUsername = truncate(ctx, user.username || 'Player', maxNameW);
  ctx.fillText(cleanUsername, nameStartX, headerTop + 31);

  if (user.is_supporter) {
    const nameW = ctx.measureText(cleanUsername).width;
    const supX = nameStartX + nameW + 8;
    const supY = headerTop + 13;
    ctx.fillStyle = 'rgba(244, 114, 182, 0.18)';
    ctx.beginPath();
    ctx.roundRect(supX, supY, 20, 19, 6);
    ctx.fill();
    ctx.strokeStyle = 'rgba(244, 114, 182, 0.48)';
    ctx.lineWidth = 1;
    ctx.stroke();
    if (icoHeart) {
      ctx.drawImage(icoHeart, supX + 4, supY + 3.5, 12, 12);
    }
  }

  // Player stats subline
  const uStats = user.statistics || {};
  const gRank = uStats.global_rank ? `#${uStats.global_rank.toLocaleString()}` : (isId ? 'Tidak Aktif' : 'Unranked');
  const cRank = uStats.country_rank ? `(#${uStats.country_rank.toLocaleString()} ${countryCode.toUpperCase()})` : '';
  const totalPp = uStats.pp ? `${Math.round(uStats.pp).toLocaleString()}pp` : '-';
  const hitAcc = uStats.hit_accuracy != null ? `${Number(uStats.hit_accuracy).toFixed(2)}%` : '-';

  let sx = infoX;
  const sy = headerTop + 56;
  ctx.font = `600 13px ${FONT_STACK}`;

  ctx.fillStyle = PALETTE.ifFcSky;
  ctx.fillText(gRank, sx, sy);
  sx += ctx.measureText(gRank).width;

  if (cRank) {
    ctx.fillStyle = PALETTE.textMuted;
    ctx.fillText(` ${cRank}`, sx, sy);
    sx += ctx.measureText(` ${cRank}`).width;
  }

  const drawSep = () => {
    ctx.fillStyle = PALETTE.textMuted;
    ctx.fillText('  •  ', sx, sy);
    sx += ctx.measureText('  •  ').width;
  };

  drawSep();
  ctx.fillStyle = PALETTE.textSecondary;
  ctx.fillText('PP: ', sx, sy);
  sx += ctx.measureText('PP: ').width;
  ctx.fillStyle = PALETTE.fcGreen;
  ctx.fillText(totalPp, sx, sy);
  sx += ctx.measureText(totalPp).width;

  drawSep();
  ctx.fillStyle = PALETTE.textSecondary;
  ctx.fillText('Acc: ', sx, sy);
  sx += ctx.measureText('Acc: ').width;
  ctx.fillStyle = PALETTE.ifFcSky;
  ctx.fillText(hitAcc, sx, sy);

  // Subtle horizontal divider under header
  const headerRuleY = headerTop + headerH;
  ctx.strokeStyle = PALETTE.hairline;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(padX, headerRuleY);
  ctx.lineTo(width - padX, headerRuleY);
  ctx.stroke();

  // =============================================================
  // EMPTY STATE (guard if called directly with zero scores)
  // =============================================================
  if (count === 0) {
    const emptyY = headerRuleY + heroGap;
    ctx.fillStyle = PALETTE.surface;
    ctx.beginPath();
    ctx.roundRect(padX, emptyY, innerW, heroH, 14);
    ctx.fill();
    ctx.strokeStyle = PALETTE.hairline;
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.font = `bold 16px ${FONT_STACK}`;
    ctx.fillStyle = PALETTE.textPrimary;
    ctx.fillText(
      isId ? 'Belum ada skor terbaik tercatat' : 'No top plays recorded yet',
      width / 2,
      emptyY + heroH / 2 + 5
    );
  }

  // =============================================================
  // ZONE 2: FEATURED #1 HERO SHOWCASE CARD
  // =============================================================
  if (count > 0) {
    const score = safeScores[0];
    const bm = score.beatmap || {};
    const set = score.beatmapset || bm.beatmapset || {};
    const heroY = headerRuleY + heroGap;
    const heroCover = coverImgs[0];

    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.35)';
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 6;
    ctx.fillStyle = PALETTE.surface;
    ctx.beginPath();
    ctx.roundRect(padX, heroY, innerW, heroH, 14);
    ctx.fill();
    ctx.restore();

    // Clipped cover artwork + dark directional scrim
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(padX, heroY, innerW, heroH, 14);
    ctx.clip();

    if (heroCover) {
      drawCoverImage(ctx, heroCover, padX, heroY, innerW, heroH);
      const heroScrim = ctx.createLinearGradient(padX, heroY, padX + innerW, heroY);
      heroScrim.addColorStop(0, 'rgba(9, 13, 22, 0.90)');
      heroScrim.addColorStop(0.55, 'rgba(9, 13, 22, 0.72)');
      heroScrim.addColorStop(1, 'rgba(9, 13, 22, 0.92)');
      ctx.fillStyle = heroScrim;
      ctx.fillRect(padX, heroY, innerW, heroH);
    } else {
      const heroFallback = ctx.createLinearGradient(padX, heroY, padX + innerW, heroY);
      heroFallback.addColorStop(0, '#182036');
      heroFallback.addColorStop(1, '#101624');
      ctx.fillStyle = heroFallback;
      ctx.fillRect(padX, heroY, innerW, heroH);
    }

    // Subtle warm gold corner bar along top edge of #1 hero only
    ctx.fillStyle = PALETTE.accentGold;
    ctx.fillRect(padX, heroY, innerW, 3);
    ctx.restore();

    // Hero outer border
    ctx.strokeStyle = PALETTE.accentGoldBorder;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(padX, heroY, innerW, heroH, 14);
    ctx.stroke();

    // Left: #1 Rank Chip + Grade Box + Song Meta
    const hPadX = padX + 20;
    const rankBoxW = 48;
    const rankBoxH = 34;
    ctx.fillStyle = PALETTE.accentGoldSoft;
    ctx.beginPath();
    ctx.roundRect(hPadX, heroY + 24, rankBoxW, rankBoxH, 8);
    ctx.fill();
    ctx.strokeStyle = PALETTE.accentGoldBorder;
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.font = `bold 18px ${FONT_STACK}`;
    ctx.fillStyle = PALETTE.accentGold;
    ctx.fillText('#1', hPadX + rankBoxW / 2, heroY + 47);

    drawGradeBox(ctx, score.rank, hPadX, heroY + 66, rankBoxW, 42, 22, 8);

    const hMetaX = hPadX + rankBoxW + 18;
    const rightColW = 290;
    const hMetaMaxW = innerW - (hMetaX - padX) - rightColW - 24;

    const songTitle = set.title || bm.title || 'Unknown Beatmap';
    const artist = set.artist || bm.artist || '';
    const diffName = bm.version || 'Normal';
    const sr = getEffectiveStarRating(score, bm);

    ctx.textAlign = 'left';
    ctx.font = `bold 10.5px ${FONT_STACK}`;
    ctx.fillStyle = PALETTE.accentGold;
    ctx.fillText(isId ? 'REKOR PRIBADI TERBAIK' : 'TOP PERSONAL BEST', hMetaX, heroY + 29);

    ctx.font = `bold 22px ${FONT_STACK}`;
    ctx.fillStyle = PALETTE.textPrimary;
    ctx.fillText(truncate(ctx, songTitle, hMetaMaxW), hMetaX, heroY + 56);

    ctx.font = `600 13px ${FONT_STACK}`;
    ctx.fillStyle = PALETTE.textSecondary;
    ctx.fillText(truncate(ctx, artist || 'Unknown Artist', hMetaMaxW), hMetaX, heroY + 77);

    // Bottom hero pills row: SR + [Diff] + Mods
    const pillsY = heroY + 91;
    const srW = drawSrPill(ctx, sr, hMetaX, pillsY, 10.5);
    let cursorX = hMetaX + srW + 8;

    ctx.font = `600 12px ${FONT_STACK}`;
    const maxDiffW = Math.max(90, hMetaMaxW - srW - 140);
    const diffTxt = `[${truncate(ctx, diffName, maxDiffW)}]`;
    ctx.fillStyle = PALETTE.textSecondary;
    ctx.textAlign = 'left';
    ctx.fillText(diffTxt, cursorX, pillsY + 13);
    cursorX += ctx.measureText(diffTxt).width + 12;

    drawModBadges(ctx, score.mods, cursorX, pillsY - 1, {
      align: 'left',
      badgeH: 19,
      fontSize: 10,
      maxWidth: Math.max(40, hMetaX + hMetaMaxW - cursorX)
    });

    // Right: Focal PP readout (ONLY glow in the entire card!) + stats line
    const heroRightX = padX + innerW - 22;
    const pp = Math.round(score.pp || 0);
    const hasIfFc = score.if_fc_pp && Math.round(score.if_fc_pp) > pp;
    const accText = `${((score.accuracy || 0) * 100).toFixed(2)}%`;
    const comboInfo = getComboDisplay(score, bm);
    const timeText = formatRelativeTime(score.ended_at || score.created_at || score.date, lang);

    ctx.save();
    ctx.textAlign = 'right';
    ctx.font = `bold 42px ${FONT_STACK}`;
    ctx.fillStyle = PALETTE.accentGold;
    ctx.shadowColor = 'rgba(245, 196, 81, 0.35)';
    ctx.shadowBlur = 14;
    ctx.fillText(`${pp.toLocaleString()}pp`, heroRightX, heroY + 56);
    ctx.restore();

    ctx.textAlign = 'right';
    ctx.font = `600 12px ${FONT_STACK}`;
    ctx.fillStyle = hasIfFc ? PALETTE.ifFcSky : PALETTE.textSecondary;
    const ppSub = hasIfFc
      ? `(~${Math.round(score.if_fc_pp).toLocaleString()}pp ${isId ? 'jika FC' : 'if FC'})  •  100% ${isId ? 'bobot' : 'weight'}`
      : `100% ${isId ? 'bobot' : 'weight'}`;
    ctx.fillText(ppSub, heroRightX, heroY + 78);

    // Hero stat chips line (Acc • Combo [miss] • Date)
    let rx = heroRightX;
    const statLineY = heroY + 104;

    if (timeText) {
      ctx.textAlign = 'right';
      ctx.font = `600 11.5px ${FONT_STACK}`;
      ctx.fillStyle = PALETTE.textMuted;
      ctx.fillText(timeText, rx, statLineY);
      rx -= ctx.measureText(timeText).width + 12;
    }

    if (comboInfo.misses > 0) {
      ctx.font = `bold 9.5px ${FONT_STACK}`;
      const mw = Math.max(20, Math.ceil(ctx.measureText(`${comboInfo.misses}x`).width + 8));
      drawMissChip(ctx, comboInfo.misses, rx - mw, statLineY - 12, 16);
      rx -= mw + 6;
    }

    ctx.textAlign = 'right';
    ctx.font = `600 12.5px ${FONT_STACK}`;
    ctx.fillStyle = comboInfo.isFc ? PALETTE.fcGreen : PALETTE.textPrimary;
    ctx.fillText(comboInfo.text, rx, statLineY);
    rx -= ctx.measureText(comboInfo.text).width + 12;

    ctx.fillStyle = PALETTE.ifFcSky;
    ctx.font = `bold 13.5px ${FONT_STACK}`;
    ctx.fillText(accText, rx, statLineY);
  }

  // =============================================================
  // ZONE 3: PODIUM DUO (#2 & #3)
  // =============================================================
  const podiumY = headerRuleY + heroGap + heroH + podiumGapTop;
  if (hasPodium) {
    const podiumScores = safeScores.slice(1, 3);
    const duoGap = 14;
    const cardW = podiumScores.length === 1 ? innerW : (innerW - duoGap) / 2;

    for (let p = 0; p < podiumScores.length; p++) {
      const scoreIdx = p + 1;
      const score = podiumScores[p];
      const bm = score.beatmap || {};
      const set = score.beatmapset || bm.beatmapset || {};
      const cardX = padX + p * (cardW + duoGap);
      const isSecond = p === 0;
      const rankColor = isSecond ? PALETTE.silver : PALETTE.bronze;
      const rankBg = isSecond ? PALETTE.silverSoft : PALETTE.bronzeSoft;
      const rankBorder = isSecond ? PALETTE.silverBorder : PALETTE.bronzeBorder;
      const weight = Math.pow(0.95, scoreIdx);
      const cover = coverImgs[scoreIdx];

      // Card surface with subtle cover tint
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(cardX, podiumY, cardW, podiumH, 12);
      ctx.clip();

      ctx.fillStyle = PALETTE.surface;
      ctx.fillRect(cardX, podiumY, cardW, podiumH);

      if (cover) {
        drawCoverImage(ctx, cover, cardX, podiumY, cardW, podiumH);
        const scrim = ctx.createLinearGradient(cardX, podiumY, cardX + cardW, podiumY);
        scrim.addColorStop(0, 'rgba(13, 18, 30, 0.90)');
        scrim.addColorStop(0.65, 'rgba(13, 18, 30, 0.80)');
        scrim.addColorStop(1, 'rgba(13, 18, 30, 0.92)');
        ctx.fillStyle = scrim;
        ctx.fillRect(cardX, podiumY, cardW, podiumH);
      }
      ctx.restore();

      ctx.strokeStyle = rankBorder;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(cardX, podiumY, cardW, podiumH, 12);
      ctx.stroke();

      // Rank pill + Grade box
      const cx = cardX + 14;
      ctx.fillStyle = rankBg;
      ctx.beginPath();
      ctx.roundRect(cx, podiumY + 14, 34, 24, 6);
      ctx.fill();
      ctx.textAlign = 'center';
      ctx.font = `bold 13px ${FONT_STACK}`;
      ctx.fillStyle = rankColor;
      ctx.fillText(`#${scoreIdx + 1}`, cx + 17, podiumY + 31);

      drawGradeBox(ctx, score.rank, cx, podiumY + 46, 34, 30, 14, 6);

      // Middle Beatmap info
      const mX = cx + 46;
      const ppBlockW = 128;
      const mMaxW = Math.max(100, cardW - (mX - cardX) - ppBlockW - 14);
      const songTitle = set.title || bm.title || 'Unknown Beatmap';
      const artist = set.artist || bm.artist || '';
      const diffName = bm.version || 'Normal';
      const sr = getEffectiveStarRating(score, bm);

      ctx.textAlign = 'left';
      ctx.font = `bold 14.5px ${FONT_STACK}`;
      ctx.fillStyle = PALETTE.textPrimary;
      ctx.fillText(truncate(ctx, songTitle, mMaxW), mX, podiumY + 29);

      ctx.font = `600 11px ${FONT_STACK}`;
      ctx.fillStyle = PALETTE.textMuted;
      ctx.fillText(truncate(ctx, `${artist ? artist + '  •  ' : ''}[${diffName}]`, mMaxW), mX, podiumY + 47);

      const srW = drawSrPill(ctx, sr, mX, podiumY + 57, 9.5);
      drawModBadges(ctx, score.mods, mX + srW + 7, podiumY + 56, {
        align: 'left',
        badgeH: 17,
        fontSize: 9.5,
        maxWidth: Math.max(36, mMaxW - srW - 8)
      });

      // Right: PP + weight + Acc/Combo/Miss
      const rx = cardX + cardW - 14;
      const pp = Math.round(score.pp || 0);
      const hasIfFc = score.if_fc_pp && Math.round(score.if_fc_pp) > pp;
      const accText = `${((score.accuracy || 0) * 100).toFixed(2)}%`;
      const comboInfo = getComboDisplay(score, bm);

      ctx.textAlign = 'right';
      ctx.font = `bold 21px ${FONT_STACK}`;
      ctx.fillStyle = PALETTE.textPrimary;
      ctx.fillText(`${pp.toLocaleString()}pp`, rx, podiumY + 32);

      ctx.font = `600 10.5px ${FONT_STACK}`;
      if (hasIfFc) {
        ctx.fillStyle = PALETTE.ifFcSky;
        ctx.fillText(`(~${Math.round(score.if_fc_pp)}pp FC)`, rx, podiumY + 48);
      } else {
        ctx.fillStyle = PALETTE.textMuted;
        ctx.fillText(`${Math.round(weight * 100)}% • ${Math.round(pp * weight)}pp`, rx, podiumY + 48);
      }

      // Acc + Combo compact line
      let bRight = rx;
      if (comboInfo.misses > 0) {
        ctx.font = `bold 9.5px ${FONT_STACK}`;
        const mw = Math.max(20, Math.ceil(ctx.measureText(`${comboInfo.misses}x`).width + 8));
        drawMissChip(ctx, comboInfo.misses, bRight - mw, podiumY + 57, 15);
        bRight -= mw + 5;
      }

      ctx.textAlign = 'right';
      ctx.font = `600 11px ${FONT_STACK}`;
      ctx.fillStyle = comboInfo.isFc ? PALETTE.fcGreen : PALETTE.textSecondary;
      ctx.fillText(comboInfo.text, bRight, podiumY + 69);
      bRight -= ctx.measureText(comboInfo.text).width + 8;

      ctx.fillStyle = PALETTE.ifFcSky;
      ctx.font = `bold 11px ${FONT_STACK}`;
      ctx.fillText(accText, bRight, podiumY + 69);
    }
  }

  // =============================================================
  // ZONE 4: STRUCTURED PERFORMANCE LEDGER (#4..#N)
  // =============================================================
  const ledgerY = podiumY + podiumH + ledgerGapTop;
  if (ledgerScores.length > 0) {
    // Table header bar
    ctx.fillStyle = 'rgba(255, 255, 255, 0.045)';
    ctx.beginPath();
    ctx.roundRect(padX, ledgerY, innerW, ledgerHeaderH, 7);
    ctx.fill();

    const colRankX = padX + 26;       // center
    const colThumbX = padX + 52;      // left (64x38 thumbnail)
    const colGradeX = padX + 142;     // center
    const colMapX = padX + 174;       // left
    const colModsX = padX + 610;      // center
    const colAccX = padX + 706;       // center
    const colComboX = padX + 812;     // center
    const colPpX = padX + 958;        // right
    const colTimeX = padX + innerW - 14; // right

    ctx.font = `bold 10.5px ${FONT_STACK}`;
    ctx.fillStyle = PALETTE.textMuted;
    ctx.textAlign = 'center';
    ctx.fillText('#', colRankX, ledgerY + 18);
    ctx.fillText(isId ? 'NILAI' : 'GRADE', colGradeX, ledgerY + 18);
    ctx.textAlign = 'left';
    ctx.fillText('BEATMAP', colMapX, ledgerY + 18);
    ctx.textAlign = 'center';
    ctx.fillText('MODS', colModsX, ledgerY + 18);
    ctx.fillText(isId ? 'AKURASI' : 'ACC', colAccX, ledgerY + 18);
    ctx.fillText(isId ? 'KOMBO' : 'COMBO', colComboX, ledgerY + 18);
    ctx.textAlign = 'right';
    ctx.fillText(isId ? 'PERFORMA' : 'PP / WEIGHT', colPpX, ledgerY + 18);
    ctx.fillText(isId ? 'TANGGAL' : 'DATE', colTimeX, ledgerY + 18);

    const rowsStartY = ledgerY + ledgerHeaderH + 4;

    for (let j = 0; j < ledgerScores.length; j++) {
      const scoreIdx = j + 3;
      const score = ledgerScores[j];
      const bm = score.beatmap || {};
      const set = score.beatmapset || bm.beatmapset || {};
      const rowY = rowsStartY + j * ledgerRowH;
      const weight = Math.pow(0.95, scoreIdx);
      const cover = coverImgs[scoreIdx];

      // Subtle alternating tonal wash (no decorative left stripe)
      ctx.fillStyle = j % 2 === 0 ? 'rgba(255, 255, 255, 0.025)' : 'rgba(255, 255, 255, 0.042)';
      ctx.beginPath();
      ctx.roundRect(padX, rowY, innerW, ledgerRowH - 3, 8);
      ctx.fill();

      // Hairline separator at bottom of row
      ctx.strokeStyle = PALETTE.hairlineSoft;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(padX + 8, rowY + ledgerRowH - 3);
      ctx.lineTo(padX + innerW - 8, rowY + ledgerRowH - 3);
      ctx.stroke();

      // 1. Rank index
      ctx.textAlign = 'center';
      ctx.font = `bold 14px ${FONT_STACK}`;
      ctx.fillStyle = PALETTE.textMuted;
      ctx.fillText(`#${scoreIdx + 1}`, colRankX, rowY + 32);

      // 2. Real beatmap cover thumbnail (64x38, 6px radius)
      const thumbW = 64;
      const thumbH = 38;
      const thumbY = rowY + 8;
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(colThumbX, thumbY, thumbW, thumbH, 6);
      ctx.clip();
      if (cover) {
        drawCoverImage(ctx, cover, colThumbX, thumbY, thumbW, thumbH);
      } else {
        const fbGrad = ctx.createLinearGradient(colThumbX, thumbY, colThumbX + thumbW, thumbY + thumbH);
        fbGrad.addColorStop(0, '#1e293b');
        fbGrad.addColorStop(1, '#111827');
        ctx.fillStyle = fbGrad;
        ctx.fillRect(colThumbX, thumbY, thumbW, thumbH);
      }
      ctx.restore();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(colThumbX, thumbY, thumbW, thumbH, 6);
      ctx.stroke();

      // 3. Grade box
      drawGradeBox(ctx, score.rank, colGradeX - 16, rowY + 14, 32, 26, 13, 6);

      // 4. Beatmap Title + Artist + Modded SR + [Diff]
      const songTitle = set.title || bm.title || 'Unknown Beatmap';
      const artist = set.artist || bm.artist || '';
      const fullSong = artist ? `${artist} - ${songTitle}` : songTitle;
      const maxTitleW = 372;

      ctx.textAlign = 'left';
      ctx.font = `bold 13px ${FONT_STACK}`;
      ctx.fillStyle = PALETTE.textPrimary;
      ctx.fillText(truncate(ctx, fullSong, maxTitleW), colMapX, rowY + 23);

      const sr = getEffectiveStarRating(score, bm);
      const srW = drawSrPill(ctx, sr, colMapX, rowY + 30, 9.5);
      ctx.font = `600 11px ${FONT_STACK}`;
      ctx.fillStyle = PALETTE.textMuted;
      const maxDiffW = Math.max(90, maxTitleW - srW - 10);
      ctx.fillText(`[${truncate(ctx, bm.version || 'Normal', maxDiffW)}]`, colMapX + srW + 6, rowY + 42);

      // 5. Mods
      drawModBadges(ctx, score.mods, colModsX, rowY + 18, {
        align: 'center',
        badgeH: 18,
        fontSize: 10,
        maxWidth: 112
      });

      // 6. Accuracy
      ctx.textAlign = 'center';
      ctx.font = `bold 13px ${FONT_STACK}`;
      ctx.fillStyle = PALETTE.ifFcSky;
      ctx.fillText(`${((score.accuracy || 0) * 100).toFixed(2)}%`, colAccX, rowY + 32);

      // 7. Combo & Misses
      const comboInfo = getComboDisplay(score, bm);
      ctx.font = `600 12px ${FONT_STACK}`;
      const comboW = ctx.measureText(comboInfo.text).width;
      const missText = `${comboInfo.misses}x`;
      let missW = 0;
      if (comboInfo.misses > 0) {
        ctx.font = `bold 9.5px ${FONT_STACK}`;
        missW = Math.max(20, Math.ceil(ctx.measureText(missText).width + 8));
      }
      const totalComboW = comboW + (missW > 0 ? 5 + missW : 0);
      const startCX = colComboX - totalComboW / 2;

      ctx.textAlign = 'left';
      ctx.font = `600 12px ${FONT_STACK}`;
      ctx.fillStyle = comboInfo.isFc ? PALETTE.fcGreen : PALETTE.textPrimary;
      ctx.fillText(comboInfo.text, startCX, rowY + 32);
      if (missW > 0) {
        drawMissChip(ctx, comboInfo.misses, startCX + comboW + 5, rowY + 19, 16);
      }

      // 8. PP + Weight / If FC
      const pp = Math.round(score.pp || 0);
      const hasIfFc = score.if_fc_pp && Math.round(score.if_fc_pp) > pp;

      ctx.textAlign = 'right';
      ctx.font = `bold 15.5px ${FONT_STACK}`;
      ctx.fillStyle = PALETTE.textPrimary;
      ctx.fillText(`${pp.toLocaleString()}pp`, colPpX, rowY + 25);

      ctx.font = `600 10px ${FONT_STACK}`;
      if (hasIfFc) {
        ctx.fillStyle = PALETTE.ifFcSky;
        ctx.fillText(`(~${Math.round(score.if_fc_pp)}pp FC)`, colPpX, rowY + 41);
      } else {
        ctx.fillStyle = PALETTE.textMuted;
        ctx.fillText(`${Math.round(weight * 100)}% • ${Math.round(pp * weight)}pp`, colPpX, rowY + 41);
      }

      // 9. Date
      const timeText = formatRelativeTime(score.ended_at || score.created_at || score.date, lang);
      ctx.textAlign = 'right';
      ctx.font = `600 11px ${FONT_STACK}`;
      ctx.fillStyle = PALETTE.textMuted;
      ctx.fillText(timeText, colTimeX, rowY + 32);
    }
  }

  // =============================================================
  // ZONE 5: FOOTER BAND WITH REAL WEIGHTING NOTE & COLUMBINA WATERMARK
  // =============================================================
  const footY = height - bottomPad - footerH;
  const shownWeightedSum = Math.round(
    safeScores.reduce((sum, s, i) => sum + (Number(s.pp || 0) * Math.pow(0.95, i)), 0)
  );

  ctx.textAlign = 'left';
  ctx.font = `600 11px ${FONT_STACK}`;
  ctx.fillStyle = PALETTE.textMuted;
  const footNote = count > 0
    ? (isId
      ? `Total bobot dari ${count} skor: ${shownWeightedSum.toLocaleString()}pp (rumus 0.95^n)`
      : `Weighted sum of ${count} shown plays: ${shownWeightedSum.toLocaleString()}pp (0.95^n formula)`)
    : 'osu! API v2';
  ctx.fillText(footNote, padX, footY + 17);

  // Right brand watermark consistent with ;pcard, ;profile, and ;vs
  const wmText = 'Columbina Bot';
  ctx.font = `600 11px ${FONT_STACK}`;
  const wmW = ctx.measureText(wmText).width;
  const wmIcon = bobaImg ? 18 : 0;
  const wmGap = bobaImg ? 7 : 0;
  const wmX = width - padX - (wmIcon + wmGap + wmW);
  const wmCY = footY + 13;

  if (bobaImg) {
    ctx.save();
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.arc(wmX + wmIcon / 2, wmCY, wmIcon / 2, 0, Math.PI * 2);
    ctx.clip();
    ctx.drawImage(bobaImg, wmX, wmCY - wmIcon / 2, wmIcon, wmIcon);
    ctx.restore();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(wmX + wmIcon / 2, wmCY, wmIcon / 2, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.textMuted;
  ctx.fillText(wmText, wmX + wmIcon + wmGap, footY + 17);

  ctx.restore();
  return canvas.toBuffer('image/png');
}

module.exports = {
  generateTopPlaysCard
};
