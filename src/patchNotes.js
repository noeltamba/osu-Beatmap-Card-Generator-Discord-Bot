const fs = require('fs');
const path = require('path');
const {
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle
} = require('discord.js');
const {
  BOT_AVATAR_URL,
  GITHUB_REPO_URL,
  getBrandAuthor
} = require('./aboutEmbed');

const PATCH_NAV_PREFIX = 'patch_nav|';
const README_PATH = path.join(__dirname, '..', 'README.md');
const PATCH_EMBED_COLOR = '#a855f7'; // Soft violet accent distinct from ;about (#f43f5e) and ;help (#38bdf8)

let cachedMtimeMs = -1;
let cachedReleases = [];

/**
 * Clean markdown/LaTeX quirks from README release notes so they look crisp in Discord.
 */
function cleanMarkdownLine(text) {
  return String(text || '')
    .replace(/\$\\rightarrow\$/g, '→')
    .replace(/\$\\leftarrow\$/g, '←')
    .replace(/\$([^$]+)\$/g, '`$1`')
    .trim();
}

/**
 * Normalize a version string (e.g. "v1.3.0" -> "1.3.0").
 */
function normalizeVersion(raw) {
  if (!raw || typeof raw !== 'string') return '';
  return raw.trim().toLowerCase().replace(/^v/, '');
}

/**
 * Parse a single release's markdown body into structured sections.
 */
function parseReleaseSections(bodyLines) {
  const sections = [];
  let current = null;

  for (const rawLine of bodyLines) {
    const trimmedRight = rawLine.replace(/\s+$/, '');
    if (!trimmedRight.trim() || trimmedRight.trim() === '---') {
      continue;
    }

    // Top-level bullet: * **Section Title**: optional description
    const topMatch = trimmedRight.match(/^\*\s+\*\*([^*]+)\*\*(?:\s*\([^)]*\))?\s*:?\s*(.*)$/);
    if (topMatch) {
      const fullHeaderMatch = trimmedRight.match(/^\*\s+(.+?):\s*(.*)$/);
      let title;
      let rest = '';
      if (fullHeaderMatch) {
        title = cleanMarkdownLine(fullHeaderMatch[1].replace(/\*\*/g, ''));
        rest = cleanMarkdownLine(fullHeaderMatch[2]);
      } else {
        title = cleanMarkdownLine(trimmedRight.replace(/^\*\s+/, '').replace(/\*\*/g, ''));
      }

      current = {
        title: title.slice(0, 240),
        lines: []
      };
      if (rest) {
        current.lines.push(rest);
      }
      sections.push(current);
      continue;
    }

    // Sub-bullet: "  * ..." or "    * ..."
    const subMatch = trimmedRight.match(/^\s{2,}\*\s+(.*)$/);
    if (subMatch) {
      const text = cleanMarkdownLine(subMatch[1]);
      if (!current) {
        current = { title: 'Changes', lines: [] };
        sections.push(current);
      }
      current.lines.push(`• ${text}`);
      continue;
    }

    // Plain top-level bullet without bold header
    const plainBullet = trimmedRight.match(/^\*\s+(.*)$/);
    if (plainBullet) {
      const text = cleanMarkdownLine(plainBullet[1]);
      if (!current) {
        current = { title: 'Highlights', lines: [] };
        sections.push(current);
      }
      current.lines.push(`• ${text}`);
      continue;
    }

    // Fallback continuation line
    const clean = cleanMarkdownLine(trimmedRight);
    if (clean) {
      if (!current) {
        current = { title: 'Highlights', lines: [] };
        sections.push(current);
      }
      current.lines.push(clean);
    }
  }

  return sections;
}

/**
 * Dynamically parse all release note sections from README.md (cached by file mtime).
 * Ordered newest -> oldest.
 * @returns {Array<{ version: string, heading: string, sections: Array<{ title: string, lines: string[] }>, summary: string }>}
 */
function loadPatchNotes() {
  try {
    const stat = fs.statSync(README_PATH);
    if (stat.mtimeMs === cachedMtimeMs && cachedReleases.length > 0) {
      return cachedReleases;
    }

    const content = fs.readFileSync(README_PATH, 'utf8').replace(/\r\n/g, '\n');
    const lines = content.split('\n');

    const releases = [];
    let activeRelease = null;

    for (const line of lines) {
      if (/^###\s+/.test(line)) {
        const verMatch = line.match(/\bv(\d+\.\d+(?:\.\d+)?)\b/i);
        if (verMatch) {
          if (activeRelease) {
            releases.push(activeRelease);
          }
          activeRelease = {
            version: verMatch[1],
            heading: line.replace(/^###\s+/, '').trim(),
            bodyLines: []
          };
          continue;
        } else if (activeRelease) {
          // Reached non-release section (e.g. "Full Slash Commands List")
          releases.push(activeRelease);
          activeRelease = null;
          break;
        }
      }

      if (activeRelease) {
        activeRelease.bodyLines.push(line);
      }
    }

    if (activeRelease) {
      releases.push(activeRelease);
    }

    cachedReleases = releases.map(rel => {
      const sections = parseReleaseSections(rel.bodyLines);
      const summaryTitles = sections
        .slice(0, 2)
        .map(s => s.title.replace(/\s*\([^)]*\)\s*/g, '').replace(/[`*]/g, '').trim())
        .filter(Boolean);
      const summary = summaryTitles.join(' • ') || 'Release updates';

      return {
        version: rel.version,
        heading: rel.heading,
        sections,
        summary: summary.length > 85 ? `${summary.slice(0, 82)}...` : summary
      };
    });

    cachedMtimeMs = stat.mtimeMs;
    return cachedReleases;
  } catch (err) {
    console.error('[patchNotes] Failed to parse README.md:', err.message);
    return cachedReleases || [];
  }
}

/**
 * Find a release by version string.
 * Supports exact match ("1.3.0", "v1.3.0"), "latest", or major.minor shorthand ("1.3" -> "1.3.0", "1.7" -> "1.7.3").
 */
function findRelease(versionInput) {
  const releases = loadPatchNotes();
  if (releases.length === 0) return { release: null, index: -1, releases };

  if (!versionInput || versionInput.toLowerCase() === 'latest') {
    return { release: releases[0], index: 0, releases };
  }

  const normalized = normalizeVersion(versionInput);
  const exactIdx = releases.findIndex(r => r.version.toLowerCase() === normalized);
  if (exactIdx !== -1) {
    return { release: releases[exactIdx], index: exactIdx, releases };
  }

  // Shorthand match for "1.7" -> newest "1.7.x"
  if (/^\d+\.\d+$/.test(normalized)) {
    const prefixIdx = releases.findIndex(r => r.version.startsWith(`${normalized}.`));
    if (prefixIdx !== -1) {
      return { release: releases[prefixIdx], index: prefixIdx, releases };
    }
  }

  return { release: null, index: -1, releases };
}

/**
 * Parse prefix arguments for `;patch` / `;patchnotes` / `;changelog` / `;pn`.
 * Examples:
 * - `;patch notes 1.3.0` -> args = ['notes', '1.3.0']
 * - `;patch notes v1.3.0` -> args = ['notes', 'v1.3.0']
 * - `;patch notes list` -> args = ['notes', 'list']
 * - `;patch notes` -> args = ['notes'] (latest)
 * - `;patch 1.3.0` -> args = ['1.3.0']
 * - `;patchnotes 1.3.0` -> args = ['1.3.0']
 * - `;patch list` -> args = ['list']
 */
function parsePatchNotesArgs(args = []) {
  const cleaned = args.map(a => String(a || '').trim()).filter(Boolean);
  if (cleaned.length > 0 && cleaned[0].toLowerCase() === 'notes') {
    cleaned.shift();
  }

  if (cleaned.length === 0) {
    return { mode: 'latest', version: null };
  }

  const first = cleaned[0].toLowerCase();
  if (['list', 'all', 'versions', 'history'].includes(first)) {
    return { mode: 'list', version: null };
  }
  if (first === 'latest' || first === 'new' || first === 'newest') {
    return { mode: 'latest', version: null };
  }

  return { mode: 'version', version: cleaned[0] };
}

/**
 * Split text lines into Discord Embed field chunks (each <= maxLen chars).
 */
function chunkLines(lines, maxLen = 1000) {
  const chunks = [];
  let buffer = '';

  for (const rawLine of lines) {
    const line = rawLine.length > maxLen ? `${rawLine.slice(0, maxLen - 3)}...` : rawLine;
    if (!buffer) {
      buffer = line;
    } else if (buffer.length + 1 + line.length <= maxLen) {
      buffer += `\n${line}`;
    } else {
      chunks.push(buffer);
      buffer = line;
    }
  }
  if (buffer) {
    chunks.push(buffer);
  }
  return chunks;
}

function buildNavRow({ index, releases, isList = false, lang = 'en' }) {
  const isId = lang === 'id';
  const row = new ActionRowBuilder();

  if (isList) {
    if (releases.length > 0) {
      row.addComponents(
        new ButtonBuilder()
          .setCustomId(`${PATCH_NAV_PREFIX}${releases[0].version}`)
          .setLabel(isId ? `Terbaru (v${releases[0].version})` : `Latest (v${releases[0].version})`)
          .setStyle(ButtonStyle.Primary)
      );
    }
    row.addComponents(
      new ButtonBuilder()
        .setLabel('GitHub')
        .setStyle(ButtonStyle.Link)
        .setURL(GITHUB_REPO_URL)
        .setEmoji('⭐')
    );
    return row;
  }

  const older = index >= 0 && index < releases.length - 1 ? releases[index + 1] : null;
  const newer = index > 0 ? releases[index - 1] : null;

  row.addComponents(
    new ButtonBuilder()
      .setCustomId(older ? `${PATCH_NAV_PREFIX}${older.version}` : `${PATCH_NAV_PREFIX}noop_old`)
      .setLabel(older ? `◀ v${older.version}` : (isId ? '◀ Terlama' : '◀ Oldest'))
      .setStyle(ButtonStyle.Secondary)
      .setDisabled(!older),
    new ButtonBuilder()
      .setCustomId(`${PATCH_NAV_PREFIX}list`)
      .setLabel(isId ? 'Semua Versi' : 'All Versions')
      .setStyle(ButtonStyle.Secondary)
      .setEmoji('📋'),
    new ButtonBuilder()
      .setCustomId(newer ? `${PATCH_NAV_PREFIX}${newer.version}` : `${PATCH_NAV_PREFIX}noop_new`)
      .setLabel(newer ? `v${newer.version} ▶` : (isId ? 'Terbaru ▶' : 'Latest ▶'))
      .setStyle(ButtonStyle.Secondary)
      .setDisabled(!newer),
    new ButtonBuilder()
      .setLabel('GitHub')
      .setStyle(ButtonStyle.Link)
      .setURL(GITHUB_REPO_URL)
      .setEmoji('⭐')
  );

  return row;
}

/**
 * Create the Patch Notes list overview embed showing all parsed README versions.
 */
function createPatchNotesListMessage(lang = 'en') {
  const isId = lang === 'id';
  const releases = loadPatchNotes();

  const lines = releases.map((rel, idx) => {
    const tag = idx === 0 ? (isId ? ' *(Terbaru)*' : ' *(Latest)*') : '';
    return `• \`v${rel.version}\`${tag} — ${rel.summary}`;
  });

  const descBody = lines.length > 0
    ? lines.join('\n')
    : (isId ? 'Belum ada catatan rilis di README.md.' : 'No release notes found in README.md.');

  const headerNote = isId
    ? `Ketik \`;patch notes <versi>\` (cth: \`;patch notes 1.3.0\`) untuk melihat detail rilis:\n\n`
    : `Run \`;patch notes <version>\` (e.g. \`;patch notes 1.3.0\`) to view release details:\n\n`;

  const embed = new EmbedBuilder()
    .setColor(PATCH_EMBED_COLOR)
    .setAuthor(getBrandAuthor(lang))
    .setTitle(isId ? `Riwayat Rilis (${releases.length} Versi)` : `Patch Notes History (${releases.length} Versions)`)
    .setDescription((headerNote + descBody).slice(0, 4000))
    .setFooter({
      text: isId
        ? `Sumber: README.md • Pakai tombol di bawah untuk lihat versi terbaru`
        : `Source: README.md • Use the button below to jump to the latest release`,
      iconURL: BOT_AVATAR_URL
    });

  return {
    embeds: [embed],
    components: [buildNavRow({ index: -1, releases, isList: true, lang })]
  };
}

/**
 * Create a Discord Embed message payload for a specific version (or list / latest).
 * Always respects Discord embed field (1024) and total embed (6000) length limits.
 */
function createPatchNotesMessage(input = { mode: 'latest' }, lang = 'en') {
  const isId = lang === 'id';
  const mode = typeof input === 'string'
    ? (['list', 'all', 'versions'].includes(input.toLowerCase()) ? 'list' : 'version')
    : (input?.mode || 'latest');
  const requestedVersion = typeof input === 'string' ? input : input?.version;

  if (mode === 'list') {
    return createPatchNotesListMessage(lang);
  }

  const { release, index, releases } = findRelease(mode === 'latest' ? 'latest' : requestedVersion);

  if (!release) {
    const versionChips = releases.map(r => `\`v${r.version}\``).join(', ');
    const embed = new EmbedBuilder()
      .setColor('#f43f5e')
      .setAuthor(getBrandAuthor(lang))
      .setTitle(isId ? 'Versi Tidak Ditemukan' : 'Version Not Found')
      .setDescription(
        isId
          ? `Catatan rilis untuk **\`${requestedVersion}\`** tidak ditemukan.\n\n**Versi tersedia:**\n${versionChips || '-'}\n\n*Contoh: \`;patch notes 1.3.0\` atau \`;patch notes list\`*`
          : `No patch notes found for **\`${requestedVersion}\`**.\n\n**Available versions:**\n${versionChips || '-'}\n\n*Example: \`;patch notes 1.3.0\` or \`;patch notes list\`*`
      )
      .setFooter({
        text: isId ? 'Columbina Bot • Patch Notes' : 'Columbina Bot • Patch Notes',
        iconURL: BOT_AVATAR_URL
      });

    return {
      embeds: [embed],
      components: [buildNavRow({ index: -1, releases, isList: true, lang })]
    };
  }

  const isLatest = index === 0;
  const latestLabel = isLatest ? (isId ? ' (Terbaru)' : ' (Latest)') : '';
  const title = `Patch Notes — v${release.version}${latestLabel}`;

  const embed = new EmbedBuilder()
    .setColor(PATCH_EMBED_COLOR)
    .setAuthor(getBrandAuthor(lang))
    .setTitle(title.slice(0, 256));

  let totalChars = title.length + 120; // account for author + footer overhead
  const MAX_EMBED_CHARS = 5700;
  const fields = [];

  for (const sec of release.sections) {
    if (fields.length >= 25) break;
    const bodyText = sec.lines.join('\n') || '• ...';
    const chunks = chunkLines(sec.lines.length > 0 ? sec.lines : [bodyText], 1000);

    for (let c = 0; c < chunks.length; c++) {
      if (fields.length >= 25) break;
      const fieldName = (c === 0 ? sec.title : `${sec.title} (${isId ? 'lanjutan' : 'cont.'})`).slice(0, 256);
      let fieldVal = chunks[c];

      if (totalChars + fieldName.length + fieldVal.length > MAX_EMBED_CHARS) {
        const remaining = MAX_EMBED_CHARS - totalChars - fieldName.length;
        if (remaining > 60) {
          fieldVal = `${fieldVal.slice(0, remaining - 3)}...`;
          fields.push({ name: fieldName, value: fieldVal, inline: false });
          totalChars += fieldName.length + fieldVal.length;
        }
        totalChars = MAX_EMBED_CHARS + 1;
        break;
      }

      fields.push({ name: fieldName, value: fieldVal, inline: false });
      totalChars += fieldName.length + fieldVal.length;
    }

    if (totalChars > MAX_EMBED_CHARS) break;
  }

  if (fields.length > 0) {
    embed.addFields(fields);
  } else {
    embed.setDescription(isId ? 'Tidak ada detail perubahan.' : 'No detailed changes listed.');
  }

  embed.setFooter({
    text: isId
      ? `Rilis ${index + 1} dari ${releases.length} • Pakai tombol di bawah untuk pindah versi`
      : `Release ${index + 1} of ${releases.length} • Use buttons below to browse versions`,
    iconURL: BOT_AVATAR_URL
  });

  return {
    embeds: [embed],
    components: [buildNavRow({ index, releases, isList: false, lang })]
  };
}

/**
 * Plain-text fallback when the bot lacks Embed Links permission (always <= 1950 chars).
 */
function createPatchNotesPlainText(input = { mode: 'latest' }, lang = 'en') {
  const isId = lang === 'id';
  const mode = typeof input === 'string'
    ? (['list', 'all', 'versions'].includes(input.toLowerCase()) ? 'list' : 'version')
    : (input?.mode || 'latest');
  const requestedVersion = typeof input === 'string' ? input : input?.version;

  if (mode === 'list') {
    const releases = loadPatchNotes();
    const lines = releases.map((r, i) => `• \`v${r.version}\`${i === 0 ? ' *(Latest)*' : ''} — ${r.summary}`);
    return (`**${isId ? 'Riwayat Rilis' : 'Patch Notes History'}**\n` + lines.join('\n')).slice(0, 1950);
  }

  const { release, releases } = findRelease(mode === 'latest' ? 'latest' : requestedVersion);
  if (!release) {
    const avail = releases.map(r => `\`v${r.version}\``).join(', ');
    return isId
      ? `Versi \`${requestedVersion}\` tidak ditemukan. Versi tersedia: ${avail}`
      : `Version \`${requestedVersion}\` not found. Available versions: ${avail}`;
  }

  const parts = [`**Patch Notes — v${release.version}**`];
  for (const sec of release.sections) {
    parts.push(`\n**${sec.title}**`);
    for (const line of sec.lines) {
      parts.push(line);
    }
  }
  const full = parts.join('\n');
  return full.length > 1950 ? `${full.slice(0, 1945)}...` : full;
}

/**
 * Resolve a stateless navigation button customId ('patch_nav|<ver|list>') into a message payload.
 */
function resolvePatchNavPayload(customId, lang = 'en') {
  if (!customId || !customId.startsWith(PATCH_NAV_PREFIX)) return null;
  const target = customId.slice(PATCH_NAV_PREFIX.length);
  if (target === 'noop_old' || target === 'noop_new') return null;
  if (target === 'list') return createPatchNotesListMessage(lang);
  return createPatchNotesMessage({ mode: 'version', version: target }, lang);
}

/**
 * Resolve a patch navigation button customId into a plain-text fallback.
 */
function resolvePatchNavPlainText(customId, lang = 'en') {
  if (!customId || !customId.startsWith(PATCH_NAV_PREFIX)) return null;
  const target = customId.slice(PATCH_NAV_PREFIX.length);
  if (target === 'noop_old' || target === 'noop_new') return null;
  if (target === 'list') return createPatchNotesPlainText({ mode: 'list' }, lang);
  return createPatchNotesPlainText({ mode: 'version', version: target }, lang);
}

module.exports = {
  PATCH_NAV_PREFIX,
  loadPatchNotes,
  findRelease,
  parsePatchNotesArgs,
  createPatchNotesListMessage,
  createPatchNotesMessage,
  createPatchNotesPlainText,
  resolvePatchNavPayload,
  resolvePatchNavPlainText
};
