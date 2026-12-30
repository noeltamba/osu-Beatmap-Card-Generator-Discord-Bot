<div align="center">
<h1> Columbina Bot </h1>
  <img src="https://i.imgur.com/WujKXUK.jpeg" alt="Banner" width="100%" />
 
  <br>

  [![Invite Discord Bot](https://img.shields.io/badge/Invite_Bot-Click_Here-5865F2?style=for-the-badge&logo=discord&logoColor=white)](https://discord.com/oauth2/authorize?client_id=1562307139274416178&permissions=395137371200&integration_type=0&scope=applications.commands+bot)
  [![Official Website](https://img.shields.io/badge/Official_Website-Visit_Here-f43f5e?style=for-the-badge&logo=googlechrome&logoColor=white)](https://noeltamba.github.io/osu-Beatmap-Card-Generator-Discord-Bot/)

</div>
# 🎮 osu! Beatmap Card Generator - Release v1.7.4

A high-performance Discord bot generating frosted-glass score, leaderboard, and beatmap cards. Features quick prefix commands (`;`), live gameplay session thread tracking (`/track`), osu! API v2 / Lazer score modeling, and compact mini widgets.

---

### ✨ What's New in v1.7.4?

* **Top Plays Redesign & Single-Rank Lookup (`/top`, `;top`, `;t`, `;best`)**:
  * Rebuilt `topCardGenerator.js` (`1120px`) into three zones: a full-width `#1` hero banner with beatmap cover art and gold peak PP readout, a side-by-side `#2` and `#3` podium duo, and a `#4` to `#10` performance ledger with cover thumbnails, `0.95^n` weighted PP, dynamic play counts, and an explicit empty state.
  * Added single-play lookup: pass `11` to `100` (e.g. `;top mrekk 20`), `#N` (e.g. `;top mrekk #5`), `rank=N`, or `/top rank:<1-100>` to render that exact top play as a full score card with a `TOP #N` badge (keeping `1` to `10` as list count).
* **Dynamic Patch Notes Command (`/patchnotes`, `;patch notes`)**:
  * Reads release history directly from `README.md` (cached by file modified time), supporting `;patch notes <version>`, `latest`, and `list`, aliases (`;patch`, `;patchnotes`, `;changelog`, `;pn`), `/patchnotes` version autocomplete, Older / All Versions / Newer navigation buttons, and plain-text fallbacks.
* **Compact Mini Profile Card (`/pcard`, `;pcard`, `;miniprofile`)**:
  * Split `;pcard` / `/pcard` from the full `;profile` / `;p` card into a `520 × 210 px` summary badge with country flag left of the username, Total PP and playstyle badge, 4 stat capsules (`ACCURACY`, `TOP PLAY`, `PLAYS`, `HOURS`), a segmented `AIM / SPD / ACC` bar, grade chips (`SS`, `S`, `A`), and a centered `Columbina` watermark in the bottom gap (icon-only fallback on narrow gaps).
  * Defaults card labels to English (`en`) and switches to Indonesian (`id`) when the user's language preference is set to `id`.
* **Leaderboard, Score Card & Language Fixes**:
  * Skipped duplicate FC PP calculation work, tightened leaderboard polish, shared button builders, and refined `;sc` and `;lang` handling.

### ✨ Previous Release: v1.7.3

* **🔔 Live Tracker Mention Hotfix (`/track`)**:
  * Fixed an issue where live score posts and session completion notices rendered `<@undefined>` instead of tagging the session owner (now resolves `session.discordUserId` with explicit `allowedMentions`).
* **📖 Official Website Documentation**:
  * Added a full bilingual (EN & ID) documentation page (`docs.html`) covering setup, permissions, all prefix/slash commands, `/track`, `;rl` filters, leaderboards, and troubleshooting.

### ✨ Previous Release: v1.7.2

* **🔔 Live Session Tracker Mentions (`/track`)**:
  * **Live Score & Completion Pings**: Automatically tags the session owner whenever a new play appears in their live tracking thread and when the session completes (both with plays and with 0 plays).
  * **Double-Click Race Protection**: Added a per-user start lock so rapid button clicks cannot spawn duplicate concurrent tracking sessions.
  * **Accurate Summary FC Count**: Fixed `isFullCombo()` fallback so Session Summary Cards count FCs accurately using `score.beatmap.max_combo`.
* **⚡ Faster Cards & Cleaner Command Parsing**:
  * **Parallelized `.osu` / PP & Top-Score Loops**: `;p`, `;vs`, `/versus`, `;t`, and `/top` now process score calculations in bounded parallel batches of 5.
  * **Unified Mod Filter Parsing & Lazer Mods**: Added `DC`, `TP`, and `CN` to `parseMods()`, and unified `+NM`, `mods=+NM`, `HDHR!`, and `+HDDT!` across `;rl`, `/recentlist`, `;lb`, and `/leaderboard`.
  * **Improved `;m` & `;vs` Parsing**: `;m` now strictly validates ranks `1..100` (rejecting `0`) and falls back to user ID lookup on 404; `;vs` supports quoted usernames (`;vs "The Poon" mrekk`), `vs` delimiters, and skips redundant API fetches.
  * **Bounded Reply-Chain Traversal**: Capped recursive parent-message lookup in `extractBeatmapFromMessage()` at depth 3.

### ✨ Previous Release: v1.7.1

* **🛠️ High-Priority Stability & Accuracy Fixes**:
  * **Unlinked Language-Only Accounts**: Fixed `getLinkedUser()` so users who ran `/language` before `/link` (or after `/unlink`) properly receive the "not linked" notice instead of querying `undefined`.
  * **Strict Beatmap URL Parsing**: Anchored `parseBeatmapInput()` to `osu.ppy.sh` and prioritized direct beatmap → score → beatmapset/Beatconnect links in `extractBeatmapFromMessage()`, preventing `/users/`, `/scores/`, or Beatconnect links from being misparsed.
  * **Stable vs. Lazer Detection (`+CL`)**: Fixed `detectScoreClient()` and `isStableScore()` so Bancho's `CL` mod and `legacy_combo_increase` statistic on osu!stable scores are no longer misclassified as Lazer.
  * **Complete `;c` & `;vs` Beatmap Hydration**: Hydrates scores via `beatmap_id` when `score.beatmap` is absent and clones beatmap objects per player in `;vs` / `/versus` to prevent modded Star Rating cross-mutation.
  * **Accurate Modded & Custom Clock-Rate Star Ratings**: Prioritizes full-map modded `rosu-pp-js` difficulty for custom Lazer `speed_change` / `DA` plays and failed modded plays.
  * **Accurate `;rl` / `/recentlist` Sorting**: Sorts across the full fetched recent-play pool before slicing to `count` for `acc`, `combo`, `score`, and `miss`.
  * **7-Day Presence Expiry Fix**: Preserves expired presence windows across bot restarts instead of resetting to another 7-day cycle.

---

### 🌟 Release v1.7.0 Highlights

* **📡 Live Gameplay Session Thread Tracker (`/track setup`, `/track remove`, `/track status`)**:
  * **Dedicated Server Hub Channel**: Server admins/moderators (`Manage Channels` or `Manage Server`) can run `/track setup [channel]` to post a persistent **Live Session Control Panel Embed** in one designated hub channel per server with four session preset buttons: **5 Plays**, **10 Plays**, **10 Min Session**, and **30 Min Session**.
  * **Self-Serve Personal Public Threads**: Any member who has linked their osu! account (`/link` or `;link`) can click a preset button to open their own Public Thread inside the hub channel (enforcing 1 active live session per user and a per-server concurrency cap).
  * **Interactive Thread Controls**: Inside each personal thread, the session owner or a server moderator can click **Stop Session**, toggle **Include Fails: OFF / ON** *(default OFF — passed plays only so quick retries don't waste play-count sessions)*, and toggle **Card Style: Mini / Full** *(default Mini Score Card `640×360`)*.
  * **Rate-Limit-Safe Live Polling & Auto-Cleanup**: Polls osu! API v2 cleanly with zero pre-session backfilling, enforces a **30-minute AFK inactivity auto-stop** on play-count sessions, disables controls on completion, posts a frosted-glass **Session Summary Card** (or clean 0-plays notice), and **Locks & Archives** the thread for tidy history.
  * **Full Bilingual (`EN` / `ID`) Support**: Pure English (`en`, default) and pure Bahasa Indonesia (`id`) copy across all embeds, buttons, notices, and Session Summary Cards.

---

### 🌟 Release v1.6.3 Highlights

* **✨ Clean & Unified Info & Help Embeds (`;about`, `/about`, `;help`, `/help`, `;lb help`, `;rl help`)**:
  * **Unified Visual Identity**: All info & help embeds now share a consistent Columbina brand header, minimal clean formatting, full English (`en`) & Bahasa Indonesia (`id`) support, and clean plain-text fallbacks when `Embed Links` permissions are missing.
  * **Compact Executive `;about` / `/about` Card** *(Rose `#f43f5e`)*: Removed the redundant Official Links text field (relying on the 3 Link Buttons below), tightened Highlights and 3-Step Quick Start, and added a `;help` pointer in the footer.
  * **Clean Scannable `;help` / `/help` + Quick-Jump Buttons** *(Sky Blue `#38bdf8`)*: Reorganized commands into 4 balanced categories (**Scores**, **Leaderboards**, **Profile & Duels**, **Beatmaps & Account**) with crisp 1-line rows and interactive buttons to switch directly to `;lb help` and `;rl help` in-place (and return to `;help`).
  * **Tidy `;lb help` & `;rl help` Guides**: Compact usage headers, inline filter/sorting columns, and accurate `v1.6.1+` leaderboard notes (strict reply/ID requirement, Lazer scoring + `+CL` badges, and `;slb pp` / `;servertop`).

---

### 🌟 Release v1.6.2 Highlights

* **🛠️ Server Leaderboard Duplicate Player Fix (`;slb`, `/leaderboard`, `;servertop`)**:
  * Fixed an issue where linking the same osu! account (`osuId`) across multiple Discord accounts in the same server caused that player to appear more than once on Server Leaderboards. Added multi-layer `osuId` deduplication across guild member resolution, beatmap score lists, and server PP rankings.

---

### 🌟 Release v1.6.1 Highlights

* **🎯 Lazer Standardized Leaderboard Scoring & `+CL` Classic Badges (`/leaderboard`, `;lb`, `;slb`)**:
  * Beatmap Leaderboards now normalize and rank all scores on the modern **osu!lazer standardized scoring scale** (~1,000,000 base scale, matching modern osu! web) so osu!lazer and osu!stable scores compete seamlessly side-by-side.
  * **Automatic `+CL` Mod Pill**: Scores achieved on **osu!stable** automatically display the Lazer-styled **`CL`** (*Classic*) mod pill alongside active mods (e.g. `HD HR CL`, or `CL` on Stable NoMod plays).
* **🛡️ Strict Beatmap Reply / ID Validation (`;lb`, `;slb`, `/leaderboard`)**:
  * `;lb` and `;slb` now strictly require **either** replying directly to a score/beatmap message **or** passing an explicit beatmap URL/ID (preventing accidental lookups from older unrelated chat messages), and `/leaderboard` enforces `beatmap` as a required parameter.
* **💡 Community Onboarding Callout Embed (`/servertop`, `;servertop`, `;slb pp`)**:
  * Pairs the full-width `1180px` Server Performance Leaderboard card with a sleek bilingual Discord Embed banner reminding unlinked community members in chat how to join the server leaderboard via `;link <username>` or `/link`.

---

### 🌟 Release v1.6.0 Highlights

* **🏆 Beatmap Global & Discord Server Leaderboards (`/leaderboard`, `;lb`, `;slb`)**:
  * **Dual-Scope Frosted-Glass Leaderboards (`1180px`)**: View the official **Global Top 50** (`;lb`) or compete directly against **verified linked Discord Server members** (`;slb` / `;lb server`) on any beatmap!
  * **Smart Auto-Detection & Reply Support**: Reply to any score or beatmap card (from Columbina, Bathbot, owo, etc.) or run `;lb` / `;slb` directly to inspect the latest beatmap in chat.
  * **Pinned Personal Best Row**: Automatically highlights your row or pins your Personal Best score at the bottom of Global Beatmap Leaderboards when outside the visible page.
  * **True Mod-Specific Server PBs & Combo Filters**: Uses `/scores/users/{id}/all` on Server Leaderboards so `;slb +HDDT` finds every server member's best play with those mods—plus full support for `+HDDT!`, `+NM`, `fc=true`, `sort=score|pp|acc|combo|miss`, and `mode=osu|taiko|catch|mania`.
  * **Interactive Scope Toggle & Pagination Buttons**: Switch seamlessly between **🌐 Global** and **🏠 Server** views or flip pages (`◀` / `▶`) in-place with stateless Discord buttons, plus a built-in `;lb help` guide.
* **👑 Discord Server Overall PP Leaderboard (`/servertop`, `;slb pp`, `;servertop`)**:
  * Ranks all verified `/link` members in your Discord server across **Total PP**, **Global & Country Rank**, **Overall Accuracy**, **Play Count**, **Play Time**, and **SS/S Grades** using fast bulk Bancho lookups (`sort=pp|acc|playcount|playtime` & `mode=`).
  * Zero Discord Privileged Gateway Intents required—uses cached single-member REST verification out of the box.

---

### 🌟 Release v1.5.0 Highlights

* **📋 Visual Recent Plays List Card (`/recentlist`, `;rl`, `;recentlist`)**:
  * Generates a frosted-glass session dashboard displaying up to **15 recent plays** from the last 24 hours in a single crisp card.
  * **Session Pass / Fail Counter & Active Filter Pills**: Displays total passes vs fails alongside dynamic header badges indicating active query filters.
  * **Rich Row Breakdown**: Shows `#1 - #15` index, letter Grade (`SS` to `F`), Beatmap Title + Modded Star Rating + Non-Ranked status badges (`LOVED`, `GRAVEYARD`, etc.), Lazer-styled Mod pills, Accuracy, Combo + Miss counter, PP (with `~FC` estimates or `FAIL (xx%)` progress), and relative play time.
* **🎛️ Flexible Combo Filter & Sorting Engine (`;rl [player] [options...]`)**:
  * Freely combine any filter and sort options directly on the `;rl` base command in any order:
  * **Score & Combo Filters**: `pass=true` / `pass=false`, `fail=true`, `fc=true`, `choke=true`.
  * **Session Sorting**: `sort=pp`, `sort=acc`, `sort=sr`, `sort=combo`, `sort=score`, `sort=miss`.
  * **Mods, Map Status, Grade & Ruleset**: `mods=HDDT` / `+HDDT` (`+HDDT!` for exact match, `+NM` for NoMod), `ranked=true`, `status=loved`, `grade=S`, `min_grade=A`, and `mode=osu|taiko|catch|mania`.
  * **Built-in Interactive Guide (`;rl help`)**: Quick bilingual reference card detailing all supported `;rl` combo flags and examples.
* **🔄 7-Day Update Presence Window**:
  * Broadcasts the new v1.5.0 update status on the bot's Discord presence for 1 full week before automatically reverting to the default status.

---

### 🌟 Release v1.4.2 Highlights

* **🌐 Official Showcase Landing Webpage (`docs/`)**:
  * Launched a modern, responsive showcase landing page deployed via **GitHub Pages** with zero build configuration (`.nojekyll`).
  * **Interactive Visual Showcase**: Real-time tab switcher for Portrait Profile, Versus Duel, Beatmap Specs, and Mini Score cards.
  * **Command Explorer & Live Search**: Instant command cheat sheet with category filters and 1-click clipboard copy.
  * **Native Bilingual Toggle**: Seamless 1-click switching between 🇬🇧 English and 🇮🇩 Bahasa Indonesia.
* **📋 Redesigned About Command (`/about`, `;about`, `;info`, `;botinfo`)**:
  * Completely revamped to a clean, unique, and to-the-point Discord Embed Link with zero clutter.
  * Features a 4-step Quick Start guide and interactive Action Row link buttons (Invite Bot, Official Website, GitHub).
* **✨ Custom Discord Animated & Static Emojis**:
  * **Animated Columbina** (`<a:yuri:1572540573322322041>`): Integrated into embed header and interactive invite button.
  * **PP Check Icon** (`<:NOTWASHED4x:1572543127896588370>`): Embedded for score checks and quick start instructions.
  * **Official osu! Logo** (`<:Osu4x:1572543237615386655>`): Added across beatmap cards and interactive Discord buttons (`btn_open_score`, `btn_open_on_osu`).
* **🎴 Compact Portrait Profile Polish**:
  * Further compacted the vertical profile dashboard to a crisp **900 × 920 px** layout with hollow donut skill ratios (Aim, Speed, Acc) and player cover art background.

---

### 🌟 Release v1.4.1 Highlights

* **🎴 Portrait Profile Card Redesign (`/profile`, `/pcard`, `;p`, `;pcard`)**:
  * **Modern Portrait Dashboard (900 × 1320 px)**: Full visual overhaul transitioning from horizontal landscape to a clean, mobile-friendly vertical layout inspired by custom wireframe designs.
  * **Circular Donut Ratio Chart**: An eye-catching circular skill distribution chart displaying the 3 core playstyle components: **Aim** (Rose Red `#f43f5e`), **Speed** (Violet `#a855f7`), and **Accuracy** (Mint `#10b981`), centered around the dominant archetype badge and percentage.
  * **Dedicated Medals & Grades Showcase**: Moved the official osu! achievements banner (`🏅 X Medals Unlocked`) and 5 Bancho grade counters (Silver/Gold SS, Silver/Gold S, A) directly below the Skill Profile section.
  * **Dual Brand Watermarks**: Added a frosted top-right corner watermark tag (`COLUMBINA BOT • OSU!`) and a refined footer credit with a circular `Columbina Boba.jpg` avatar icon.
  * **SVG Vector Rank Pills**: Replaced unicode emojis in the top identity card with native Lucide SVG vectors, eliminating font tofu glyphs (`[-]`).
* **⚔️ Cozy Red & Blue Duel Polish (`/versus`, `;vs`)**:
  * Applied soothing, non-glare **Cozy Rose Red (`#f43f5e`)** for Player 1 and **Cozy Sky Blue (`#38bdf8`)** for Player 2 across both Profile Showdown and Beatmap Duel modes.
  * Perfectly symmetrical right-aligned stats on Player 2 top card with normalized rank formatting.

---

### 🌟 Release v1.4.0 Highlights

* **⚔️ Head-to-Head Versus Duel Card (`/versus`, `/vs`, `;vs`)**:
  * **TCG-Inspired 3:4 Portrait Ratio (900 × 1200 px)**: High-resolution vertical battle card layout designed for head-to-head score and profile showdowns.
  * **Dynamic PP Archetype Palette (Cozy Style)**: Automatically tailors card accent colors and ambient radial illumination based on both players' dominant PP playstyles (*All-Rounder: Warm Gold, Speed Demon: Soft Purple, Aim Specialist: Coral/Rose, Clean Sheet: Emerald/Mint, Hybrid: Calm Sky Blue*).
  * **Symmetrical Right-Aligned Player 2**: Player 2's top profile card (avatar, flag, username, and PP/rank badge) and comparison metrics are cleanly right-aligned for refined visual symmetry.
  * **7-Block Match Round Tracker**: Replaced continuous progress bars with 7 individual category blocks labeled (`RANK`, `PP`, `ACC`, `TIME`, `PLAYS`, `SCORE`, `GRADES`), dynamically glowing in the winning player's archetype color with their username.
  * **Beatmap Score Duel**: Compare personal bests between two players on the same beatmap (supports replying to any bot score message to challenge the player!).
  * **Profile Showdown**: Compare overall Bancho statistics across 7 core metrics (*Global Rank, Total PP, Hit Accuracy, Play Time, Play Count, Ranked Score, and Total SS/S Grades*).
  * **Unified 1-Card Centered Row**: Formatted cleanly as `{Player 1 Value} || Metric || {Player 2 Value}` with glowing highlights for the winning side.
  * **Native Lucide SVG Icons & Boba Footer**: Crisp vector rendering for swords, crowns, and trophies with zero tofu characters (`[-]`), plus a circular Columbina Boba credit avatar.
* **🌐 Official GitHub Command (`/github`, `;github`, `;repo`)**:
  * Provides quick access to the official open-source GitHub repository with an interactive direct link button.
* **🔄 Automatic 24-Hour Update Presence**:
  * Broadcasts new v1.4.0 features in the Discord bot presence for 24 hours before automatically reverting to default status.

---

### 🌟 Release v1.3.0 Highlights

* **🎴 Modern Profile Card (`/profile`, `/pcard`, `;pcard`)**:
  * **Visual Glassmorphism Profile Dashboard (1180×690 px)**: Sleek, high-resolution profile card showcasing player avatar with country flag, supporter badge, global rank, country rank, and peak rank pill.
  * **Skill Profile Breakdown (Bathbot-inspired)**: Calculates weighted skill distributions (**Aim / Jump**, **Speed / Tapping**, and **Accuracy / Timing**) derived from top plays using official `rosu-pp-js` decay formulas ($0.95^n$).
  * **Dynamic Archetype Tag**: Assigns dynamic player playstyle badges (*Speed Demon*, *Aim Specialist*, *All-Rounder*, *Clean Sheet*, etc.) based on skill ratio thresholds.
  * **Official Bathbot & Bancho Logos**: Custom high-resolution vector assets for Bathbot (green shower tub) and Bancho (blue ASCII ship) headers.
  * **Complete Bancho Performance Panel**: Total PP, overall accuracy, play time, play count, profile level with progress bar, ranked score, total hits, and medal count.
  * **Grade Breakdown Counter**: Visual counters for Silver SS, Gold SS, Silver S, Gold S, and A ranks.
* **⚔️ Smart Personal Best Compare Command (`/compare`, `;c`)**:
  * **Quick PB Lookup by Replying**: Reply to any score or beatmap message (from Columbina Bot, Bathbot, owo bot, etc.) and type `;c` to instantly inspect your personal best score on that beatmap.
  * **Automatic User Targeting**: Defaults to your own linked osu! account (`/link`) or query another player (`/compare player:<name>` or `;c <name>`).
  * **Comprehensive Multi-Bot Detection**: Automatically resolves beatmap IDs from attachment filenames (`_bm<id>_`), buttons, embed URLs, descriptions, and channel message history.
  * **Missing Score Notification**: Politely notifies if no score exists on the targeted beatmap (`ℹ️ [Username] has no scores on [Beatmap]`).
* **🎨 Lucide Vector Icons Integration**:
  * Integrated `lucide-static` clean SVG icons for crisp, anti-aliased visual rendering without relying on system emoji font fallbacks.
* **🔄 Automatic 24-Hour Update Presence**:
  * Broadcasts new v1.3.0 features in the Discord bot presence for 24 hours before automatically reverting to the default status.

---

### 🌟 Release v1.2.0 Highlights

* **🎯 Accurate Failed Score & Fail Progress Detection**:
  * **True Modern API v2 Fail Detection**: Fully handles scores with `passed: false` from modern osu! API v2 / Lazer endpoints where the API returns an accuracy letter grade (`A`/`B`/`C`) despite a failure.
  * **Automatic Rank Normalization**: Accurately assigns **Rank F** (glowing red badge) for all failed attempts.
  * **Dynamic Fail Progress Indicator**: Displays the exact completion percentage when a player fails (e.g. `FAILED (70%)` / `FAIL (70%)`), calculated dynamically from total hits vs full beatmap hit objects.
  * **Misinformation Filter**: Automatically eliminates misleading full PP awards, choked `if FC` values, and PP breakdowns for plays that failed before song completion.
* **⭐ Accurate Star Rating Engine**:
  * **Full-Map Star Rating Calculation**: Fixed an issue where failing early on a beatmap caused the difficulty engine to calculate star rating based only on the few hit objects played before failing (e.g. 3.19★ instead of 8.92★).
  * **Official Attributes Prioritization**: Directly pulls authoritative star ratings from official osu! API attributes and calculates full beatmap difficulty for modded plays (*DT, HR, HT, EZ, etc.*).
* **🔄 Automatic 12-Hour Update Presence**:
  * Features a temporary status announcement system that broadcasts new engine updates for 12 hours before automatically reverting to the default presence.

---

### 🌟 Release v1.1.1 Highlights

* **⚡ Quick Prefix Commands (`;`)**:
  * Execute commands instantly directly in chat without opening slash command popups:
  * `;m` / `;mini` $\rightarrow$ Compact mini score card (supports player, score link, or top play number like `;m Utami 1`).
  * `;r` / `;recent` $\rightarrow$ Comprehensive recent score card.
  * `;t` / `;top` $\rightarrow$ Top performance plays leaderboard (e.g. `;t 5`).
  * `;b` / `;map` $\rightarrow$ Beatmap info card with mod calculation (e.g. `;b 129891 +HDDT`).
  * `;s` / `;sc` / `;score` $\rightarrow$ Specific score card from URL or ID.
  * `;lang [en|id]` $\rightarrow$ Change bot language (no argument shows the picker buttons).
  * `;link` & `;unlink` $\rightarrow$ Quick profile linking directly from chat.
  * `;help` $\rightarrow$ Interactive prefix commands help menu.
* **🎴 New Mini Score Card (`/miniscorecard` & `;m`)**:
  * **Compact 640×360 px Form Factor**: Designed as a sleek, tight 16:9 widget card ideal for thumbnails, stream overlays, and Discord sharing.
  * **Top Banner Header**: Displays beatmap background art with smooth gradient transitions, combo status badge (*"FC"*, *"1x MISS"*, *"PASS"*, *"FAIL"*), modded Star Rating capsule (`▲ SR`), and prominent bold PP value (with `if FC: ~...` calculation when choked).
  * **Floating Separator Capsules**: Three frosted-glass pills bridging the banner and dashboard for Max Combo, Difficulty Name, and modded BPM.
  * **Perfect Center-Axis Layout**: Beatmap title, artist subtitle, player avatar, and footer are locked to the exact horizontal center line for maximum visual balance.
  * **Physical Pin-Style Country Flag Badge**: Player avatars now feature an official country flag pinned to the bottom-center.
  * **Glowing Neon Grade**: Prominent holographic glowing rank grade (*SS, S, A, B, etc.*) positioned cleanly on the left.
  * **Flexible Querying**: Use `/miniscorecard` or `;m` for your recent play, look up any player (`player:`), query a specific score by URL/ID (`link:`), or showcase a specific personal best ranking (`top:1` to `top:100`).

---

### 📋 Full Slash Commands List

| Command | Arguments | Description |
| :--- | :--- | :--- |
| **`/leaderboard`** *(Updated!)* | `beatmap`, `[scope]`, `[mods]`, `[sort]`, `[fc]`, `[mode]` | Displays a Lazer-scored Global Top 50 or Discord Server beatmap leaderboard card with `+CL` badges, pinned PB, and toggle/pagination buttons. |
| **`/servertop`** *(Updated!)* | `[sort]`, `[mode]` | Displays a Discord Server Overall PP & Bancho stats leaderboard card with an onboarding callout embed. |
| **`/recentlist`** | `[player]`, `[count]`, `[pass]`, `[fc]`, `[choke]`, `[ranked]`, `[sort]`, `[mods]`, `[grade]`, `[mode]` | Displays a visual recent plays list card (up to 15 plays) with flexible filtering and sorting. |
| **`/versus`** | `player2`, `[player1]`, `[beatmap]` | Displays a split-screen head-to-head versus card comparing scores on a beatmap or profiles. |
| **`/profile`** | `[player]` | Displays the full portrait profile card (`900×920 px`) with skill donut breakdown, medals, and Bancho stats. |
| **`/pcard`** *(Updated!)* | `[player]` | Displays the compact mini profile card (`520×210 px`) with rank, PP, 4 core stats, skill bar, and grade chips. |
| **`/compare`** | `beatmap`, `[player]` | Displays a player's personal best score on a beatmap. |
| **`/miniscorecard`** | `[player]`, `[link]`, `[top]` | Displays a compact, aesthetic mini score card widget with combo badge, star rating, PP, avatar with flag, and mod chips. |
| **`/recent`** | `[player]` | Displays a comprehensive visual score card with full hit judgments (300/100/50/miss), PP breakdown, and modded map stats. |
| **`/scorecard`** | `link` | Displays a full detailed score card from an osu! score URL or numeric Score ID. |
| **`/top`** *(Updated!)* | `[player]`, `[count]`, `[rank]` | Displays a redesigned top plays card (`count`: 1 to 10) or a single ranked top play score card (`rank`: 1 to 100). |
| **`/patchnotes`** *(New!)* | `[version]` | Displays release patch notes parsed from `README.md` with version autocomplete and navigation buttons. |
| **`/beatmap`** | `input`, `[mods]` | Displays an osu! beatmap information card with mod-calculated attributes (*DT, HR, HD, EZ, etc.*). |
| **`/showcase`** | `link`, `[player]`, `[mods]` | Displays a dedicated beatmap showcase card for gameplay showcases with a golden crown badge. |
| **`/link`** | `username` | Links your Discord account to your osu! profile for seamless usage without typing your username. |
| **`/unlink`** | - | Unlinks your osu! account from your Discord profile. |
| **`/about`** *(Updated!)* | - | Displays the compact executive bot card with highlights, 3-step quick start, and official link buttons. |
| **`/help`** *(New!)* | - | Displays the clean categorized command guide with interactive buttons to open `;lb help` and `;rl help`. |
| **`/github`** | - | Displays official GitHub repository link with interactive button. |
| **`/language`** | `[set]` | Configures your preferred bot language (🇬🇧 English / 🇮🇩 Bahasa Indonesia). |

---

### ⚡ Quick Prefix Commands (`;`)
You can also use the lightning-fast `;` prefix directly in chat without opening slash menus:

| Prefix Command | Aliases | Description | Example Usage |
| :--- | :--- | :--- | :--- |
| `;lb` *(New!)* | `;glb`, `;leaderboard` | Global Beatmap Leaderboard + pinned PB (`;lb help` for full guide) | `;lb` • `;lb 129891 +HDHR` • `;lb sort=pp` |
| `;slb` *(New!)* | `;serverlb` | Discord Server Beatmap Leaderboard (or `;slb pp` for Server Total PP) | `;slb` • `;slb +HDDT` • `;slb pp` |
| `;servertop` *(New!)* | `;stop` | Discord Server Overall PP & Bancho stats leaderboard | `;servertop` • `;servertop sort=acc mania` |
| `;rl` | `;recentlist`, `;rslist` | Recent 15 plays visual list with combo filters (`;rl help` for full guide) | `;rl` • `;rl pass=true sort=pp` • `;rl fc=true` |
| `;vs` | `;versus` | Head-to-head duel on beatmap or profile (supports map replies) | `;vs BTMC` • `;vs BTMC mrekk` |
| `;c` | `;compare` | Compare/check personal best score on map (reply to any bot) | `;c` • `;c Utami` |
| `;pcard` *(Updated!)* | `;miniprofile` | Compact mini profile card (`520×210 px`) | `;pcard` • `;pcard Utami` |
| `;profile` | `;p`, `;user` | Full portrait profile card with skill donut breakdown | `;profile` • `;p Utami` |
| `;miniscorecard` | `;m`, `;mini` | Compact mini score card | `;m` • `;m Utami` • `;m 1` • `;m Utami 1` |
| `;recent` | `;r`, `;rs` | Detailed full score card | `;r` • `;r Utami` |
| `;top` *(Updated!)* | `;t`, `;best` | Top plays list (`1-10`) or single top play card (`11-100`, `#N`, `rank=N`) | `;t` • `;t 5` • `;top mrekk 20` • `;top mrekk #5` |
| `;patch notes` *(New!)* | `;patch`, `;patchnotes`, `;changelog`, `;pn` | View release patch notes parsed from `README.md` | `;patch notes 1.3.0` • `;patch notes list` |
| `;scorecard` | `;s`, `;sc`, `;score` | Score card from score URL or ID | `;sc 7265198407` |
| `;beatmap` | `;b`, `;map` | Beatmap info card with mods | `;b 129891 +HDDT` |
| `;link` | - | Link Discord account to osu! user | `;link Utami` |
| `;unlink` | - | Unlink osu! account | `;unlink` |
| `;lang` | `;language` | Change bot language; no argument shows the EN / ID picker buttons | `;lang` • `;lang en` • `;lang id` |
| `;about` | `;info`, `;botinfo` | Compact executive bot card with highlights, quick start, and link buttons | `;about` |
| `;github` | `;repo` | Official GitHub repository link | `;github` |
| `;help` | `;h`, `;commands` | Categorized command guide with quick-jump buttons for `;lb help` & `;rl help` | `;help` • `;help lb` • `;help rl` |

---

### 💬 Auto-Detect Chat Links
* **Score Links** (e.g. `https://osu.ppy.sh/scores/7265198407`) $\rightarrow$ Automatically replies with a **Score Card**.
* **Beatmap Links** (e.g. `https://osu.ppy.sh/b/129891` or `https://osu.ppy.sh/beatmapsets/...`) $\rightarrow$ Automatically replies with a **Beatmap Card**.

<div align="center">
  <br>
<h3> by <a href="https://github.com/hyzity">@hyzity</a> / <a href="https://github.com/noeltamba">@noeltamba</a></h3>
<h4> wanna collab? <a href="https://discord.com/users/790618301952032769">Contact me on Discord!</a></h4>
 <br>
  <sub>Banner artwork credit: <a href="https://www.pixiv.net/artworks/138613692">Pixiv Artwork</a></sub>

</div>
