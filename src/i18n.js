const translations = {
  en: {
    // Brand / Common
    brand_author: 'Columbina Bot • osu! Companion',
    default_server_name: 'Discord Server',

    // Buttons
    btn_open_score: 'Open Score on osu!',
    btn_open_beatmap: 'Open Beatmap',
    btn_open_on_osu: 'Open on osu!',
    btn_download: 'Download (Beatconnect)',
    btn_open_profile: 'Open osu! Profile',
    btn_view_github: 'View on GitHub',
    btn_invite_bot: 'Invite Columbina',
    btn_official_website: 'Official Website',
    btn_osu_web: 'osu! Website',
    btn_lb_switch_server: 'Server Leaderboard',
    btn_lb_switch_global: 'Global Leaderboard',
    btn_help_overview: '← Back to ;help',
    btn_help_lb: ';lb Guide',
    btn_help_rl: ';rl Guide',

    // Slash Command descriptions
    cmd_about_desc: 'See info, features, and links for Columbina Bot',
    cmd_help_desc: 'See the command guide for Columbina Bot',
    cmd_link_desc: 'Link your Discord account to your osu! profile',
    cmd_link_username: 'Your osu! username',
    cmd_unlink_desc: 'Unlink your osu! account from Discord',
    cmd_recent_desc: 'Show a recent score card for an osu! player',
    cmd_recent_player: 'osu! player username (optional if linked)',
    cmd_recentlist_desc: 'Show up to 15 recent plays with optional filters',
    cmd_recentlist_player: 'osu! player username (optional if linked)',
    cmd_recentlist_count: 'Number of recent plays to show (1 - 15, default: 15)',
    cmd_recentlist_pass: 'Filter passed plays only (true) or failed plays only (false)',
    cmd_recentlist_fc: 'Show Full Combo plays only',
    cmd_recentlist_choke: 'Show choke plays only',
    cmd_recentlist_ranked: 'Filter ranked beatmaps only (true) or unranked only (false)',
    cmd_recentlist_sort: 'Sort order for recent plays',
    cmd_recentlist_mods: 'Filter by mods (e.g. HDDT, HR, NM)',
    cmd_recentlist_grade: 'Filter by specific grade (SS, S, A, B, C, D, F)',
    cmd_recentlist_mode: 'osu! game mode',
    cmd_top_desc: 'Show a player\'s top plays card or a specific top play rank',
    cmd_top_player: 'osu! player username (optional if linked)',
    cmd_top_count: 'Number of plays to show in the list (1 - 10, default: 10)',
    cmd_top_rank: 'Show a single score card for this exact top play rank (1 - 100, e.g. 20)',
    cmd_beatmap_desc: 'Show a beatmap info card',
    cmd_beatmap_input: 'osu! beatmap link (e.g. https://osu.ppy.sh/b/12345) or Beatmap ID',
    cmd_beatmap_mods: 'osu! mods to apply (e.g. DT, HR, HDDT, EZ)',
    cmd_showcase_desc: 'Show a beatmap card for gameplay showcases',
    cmd_showcase_link: 'osu! beatmap link or Beatmap ID',
    cmd_showcase_player: 'Player username (optional if linked)',
    cmd_showcase_mods: 'osu! mods to apply (e.g. DT, HR, HDDT, EZ)',
    cmd_scorecard_desc: 'Show a score card from a score link or Score ID',
    cmd_scorecard_link: 'osu! score link (e.g. https://osu.ppy.sh/scores/7265198407) or Score ID',
    cmd_miniscorecard_desc: 'Show a compact mini score card',
    cmd_miniscorecard_player: 'osu! player username (optional if linked)',
    cmd_miniscorecard_link: 'osu! score link (e.g. https://osu.ppy.sh/scores/7265198407) or Score ID',
    cmd_miniscorecard_top: 'Show a specific top play rank (1 - 100, e.g. 1 for #1)',
    cmd_profile_desc: 'Show a full profile card with skill breakdown and Bancho stats',
    cmd_profile_player: 'osu! player username (optional if linked)',
    cmd_pcard_desc: 'Show an ultra-compact mini profile card (simple version)',
    cmd_pcard_player: 'osu! player username (optional if linked)',
    cmd_compare_desc: 'Check a player\'s personal best score on a beatmap',
    cmd_compare_player: 'osu! player username (optional if linked)',
    cmd_compare_beatmap: 'Beatmap link (e.g. https://osu.ppy.sh/b/12345) or Beatmap ID',
    cmd_versus_desc: 'Compare two players 1v1 on a beatmap or profile',
    cmd_versus_player1: 'First osu! player (defaults to your linked account)',
    cmd_versus_player2: 'Second osu! player to compare against',
    cmd_versus_beatmap: 'Beatmap link or ID (optional, compares profiles if omitted)',
    cmd_github_desc: 'Get the GitHub repository link for Columbina Bot',
    cmd_patchnotes_desc: 'View release patch notes for any Columbina Bot version',
    cmd_patchnotes_version: 'Version number (e.g. 1.3.0, latest, or list)',
    cmd_language_desc: 'Choose your preferred language',
    cmd_language_option: 'Directly set language to English or Indonesian',
    cmd_lb_desc: 'Show a global or server leaderboard card for an osu! beatmap',
    cmd_lb_scope: 'Leaderboard scope: Global Top 50 or Discord server members',
    cmd_lb_mods: 'Filter by mods (e.g. HDDT, +HDDT!, NM)',
    cmd_lb_sort: 'Sort order for leaderboard plays',
    cmd_lb_fc: 'Show Full Combo plays only',
    cmd_lb_mode: 'osu! game mode',
    cmd_servertop_desc: 'Show the Discord server overall PP leaderboard card',
    cmd_servertop_sort: 'Metric to rank server members by',
    cmd_track_desc: 'Set up or check the Live Gameplay Session Thread Tracker',
    cmd_track_setup_desc: 'Post the Live Session Control Panel in a designated hub channel (Admin/Mod)',
    cmd_track_setup_channel: 'Text channel to host the Live Session Control Panel (defaults to current channel)',
    cmd_track_remove_desc: 'Remove the Live Session Tracker hub from this server (Admin/Mod)',
    cmd_track_status_desc: 'Check the configured tracking hub and active live sessions in this server',

    // Slash Command choice labels
    choice_rl_sort_recent: 'Most Recent (Default)',
    choice_rl_sort_pp: 'Highest PP',
    choice_rl_sort_acc: 'Highest Accuracy',
    choice_rl_sort_sr: 'Highest Star Rating',
    choice_rl_sort_combo: 'Highest Combo',
    choice_rl_sort_miss: 'Lowest Misses',
    choice_lb_scope_global: '🌐 Global Leaderboard (Default)',
    choice_lb_scope_server: '🏠 Discord Server Leaderboard',
    choice_lb_sort_score: 'Official Score (Default)',
    choice_lb_sort_pp: 'Highest PP',
    choice_lb_sort_acc: 'Highest Accuracy',
    choice_lb_sort_combo: 'Highest Combo',
    choice_lb_sort_miss: 'Lowest Misses',
    choice_servertop_sort_pp: 'Total PP (Default)',
    choice_servertop_sort_acc: 'Hit Accuracy',
    choice_servertop_sort_playcount: 'Play Count',
    choice_servertop_sort_playtime: 'Play Time',

    // Command replies
    link_missing_username: 'ℹ️ Please enter your osu! username: `;link <username>`',
    link_rank_suffix: ' (Rank: #{rank})',
    link_success: '✅ Linked osu! account **{username}**{rank} to your Discord account.\nYou can now use `;m`, `;r`, `;t`, or `/` commands without typing your username.',
    link_error: '❌ Failed to link account: {message}',
    unlink_success: '✅ Your osu! account has been unlinked.',
    unlink_not_linked: 'ℹ️ Your Discord account is not linked to any osu! account.',

    recent_not_linked: '❌ You have not linked your osu! account yet.\nUse `/link username:<name>` first, or pass a player with `/recent player:<name>`.',
    recent_no_scores: 'ℹ️ No recent plays found for **{username}** in the last 24 hours.',
    recent_no_filtered_scores: 'ℹ️ Found recent plays for **{username}**, but none matched your filters (`{filters}`).',
    recent_error: '❌ Failed to fetch score: {message}',

    top_not_linked: '❌ You have not linked your osu! account yet.\nUse `/link username:<name>` first, or pass a player with `/top player:<name>`.',
    top_no_scores: 'ℹ️ No top plays found for **{username}**.',
    top_rank_not_found: 'ℹ️ **{username}** does not have a **#{rank}** top play (only {total} recorded).',
    top_error: '❌ Failed to fetch top scores: {message}',

    profile_not_linked: '❌ You have not linked your osu! account yet.\nUse `/link username:<name>` first, or pass a player with `/profile player:<name>` or `;p <name>`.',
    profile_error: '❌ Failed to generate profile card: {message}',

    compare_no_beatmap: '❌ Could not find an osu! beatmap. Reply to a message with a score or beatmap (from any bot), or pass a beatmap link/ID.',
    compare_no_player: '❌ Could not determine the player. Specify a player (e.g. `;c <player>`) or link your account with `/link`.',
    compare_no_score: 'ℹ️ No scores found for **{username}** on **{beatmap}**.',
    compare_error: '❌ Failed to compare score: {message}',

    versus_no_players: '❌ Please specify at least one player to compare against (e.g. `;vs <player>`) or link your account with `/link`.',
    versus_same_player: '❌ You cannot compare a player against themselves. Please enter two different players.',
    versus_neither_scores: 'ℹ️ Neither **{p1}** nor **{p2}** has a recorded score on **{beatmap}**.',
    versus_error: '❌ Failed to generate 1v1 comparison: {message}',

    lb_no_beatmap: '❌ Invalid leaderboard usage. Reply to a beatmap/score message or pass a beatmap link/ID (e.g. `;lb 129891` or `;slb 129891`).',
    lb_server_only: '❌ Server leaderboards can only be used inside a Discord server.',
    lb_server_no_linked: 'ℹ️ No members in this Discord server have linked an osu! account yet. Use `;link <username>` or `/link` to appear on the server leaderboard.',
    lb_error: '❌ Failed to generate leaderboard card: {message}',
    servertop_callout_desc: '💡 **Don\'t see your name on the list?** Link your osu! account with `;link <username>` or `/link` to appear on the server leaderboard.',

    beatmap_invalid_input: '❌ Invalid input format. Please enter a valid osu! beatmap URL or numeric Beatmap ID.',
    beatmap_not_found: 'Beatmap not found',
    beatmap_error: '❌ Failed to fetch beatmap: {message}',

    scorecard_invalid_input: '❌ Invalid score link or ID. Please enter a valid osu! score link (e.g. `https://osu.ppy.sh/scores/7265198407`) or numeric Score ID.',
    scorecard_error: '❌ Failed to fetch score data: {message}',

    // API Error Messages
    api_err_missing_creds: 'OSU_CLIENT_ID or OSU_CLIENT_SECRET is not set in .env.',
    api_err_auth_failed: 'Failed to authenticate with the osu! API (HTTP {status}).',
    api_err_beatmap_not_found: 'Beatmap with ID {id} was not found.',
    api_err_beatmap_fetch: 'Could not fetch beatmap data (HTTP {status}).',
    api_err_beatmapset_not_found: 'Beatmapset with ID {id} was not found.',
    api_err_beatmapset_fetch: 'Could not fetch beatmapset data (HTTP {status}).',
    api_err_invalid_beatmap: 'Invalid osu! beatmap URL or ID.',
    api_err_beatmapset_empty: 'This beatmapset has no available difficulties.',
    api_err_beatmap_unsupported: 'Unsupported beatmap format.',
    api_err_user_not_found: 'osu! player "{user}" was not found.',
    api_err_user_fetch: 'Could not fetch osu! user data (HTTP {status}).',
    api_err_recent_fetch: 'Could not fetch recent scores (HTTP {status}).',
    api_err_top_fetch: 'Could not fetch top scores (HTTP {status}).',
    api_err_lb_fetch: 'Could not fetch beatmap leaderboard (HTTP {status}).',
    api_err_score_not_found: 'osu! score with ID {id} was not found.',

    // About Embed & Plain-Text Fallback
    about_embed_title: '<a:yuri:1572540573322322041> Columbina Bot',
    about_embed_desc: 'You can make osu! cards for your scores, profiles, beatmaps, 1v1 comparisons, and global or server leaderboards using `;` or `/`.',
    about_field_features_title: 'Features',
    about_field_features_desc:
      '• **Scores** — `;m`, `;r`, `;rl` *(up to 15 recent plays with filters)*, `;t`\n' +
      '• **Live Tracker** — `/track` *(personal live session threads with auto-posted cards & summary)*\n' +
      '• **Leaderboards** — `;lb` *(Global Top 50)*, `;slb` & `;slb pp` *(Server)*\n' +
      '• **Profiles & 1v1** — `;p` *(Aim/Speed/Acc breakdown)*, `;vs`, `;c`\n' +
      '• **Beatmaps** — `;b` with modded stats and download link',
    about_field_quickstart_title: 'Getting Started',
    about_field_quickstart_desc:
      '`1.` `;link <username>` — Connect your osu! account\n' +
      '`2.` `;m` or `;r` — Check your latest score and PP\n' +
      '`3.` `;p` or `;lb <map>` — Check a profile or leaderboard',
    about_embed_footer: '{version} • Type ;help for all commands • @noeltamba & @hyzity',
    about_plain_links_label: 'Links',
    about_plain_website_label: 'Website',
    about_plain_invite_label: 'Invite',
    about_plain_footer: '*Type `;help` to see all commands.*',

    // Help Embed (;help & /help)
    help_title: 'Command Guide',
    help_desc: 'You can run commands with `;` in chat or use `/` slash commands.',
    help_field_scores_title: 'Scores',
    help_field_scores_desc:
      '`;m [player] [top#]` — Mini score card *(recent, top #, or link)*\n' +
      '`;r [player]` — Recent score card with hit stats\n' +
      '`;rl [player] [opts]` — Up to 15 recent plays *(see `;rl help`)*\n' +
      '`;t [player] [1-10]` — Top plays list (1-10), or `11-100` / `#N` for a single play\n' +
      '`;s <link|id>` / `;sc` — Score card from a score link or ID',
    help_field_lb_title: 'Leaderboards',
    help_field_lb_desc:
      '`;lb <map|reply> [opts]` — Global Top 50 + your PB *(see `;lb help`)*\n' +
      '`;slb <map|reply> [opts]` — Server leaderboard for a beatmap\n' +
      '`;slb pp` / `;servertop` — Server overall PP rankings',
    help_field_profile_title: 'Profiles & 1v1',
    help_field_profile_desc:
      '`;pcard [player]` — Ultra-compact mini profile card *(simple version)*\n' +
      '`;profile [player]` / `;p` — Full profile card with Aim / Speed / Acc donut\n' +
      '`;vs <p1> [p2]` — 1v1 comparison on a beatmap or profile\n' +
      '`;c [player]` — Check beatmap PB *(reply to a score)*',
    help_field_other_title: 'Live Tracker, Beatmaps & Account',
    help_field_other_desc:
      '`/track setup [channel]` / `remove` / `status` — Live gameplay session threads\n' +
      '`;b <link|id> [+mods]` — Beatmap info with modded stats\n' +
      '`;link <user>` / `;unlink` — Link or unlink your osu! account\n' +
      '`;lang [en|id]` — Change bot language *(or `/language`)*\n' +
      '`;patch notes [ver|list]` — View release patch notes\n' +
      '`;about` / `;github` — Bot info & repository',
    help_footer: '{version} • Use the buttons below for ;lb and ;rl guides',

    // Leaderboard Help Embed (;lb help / ;slb help)
    lb_help_title: 'Leaderboard Guide (;lb & ;slb)',
    lb_help_desc:
      '**Beatmap:** `;lb <map|reply> [opts]` *(Global)* • `;slb <map|reply> [opts]` *(Server)*\n' +
      '**Server PP:** `;slb pp [opts]` or `;servertop [opts]`\n' +
      '> For beatmap leaderboards, reply to a score/beatmap message or pass a beatmap link/ID. Scores use Lazer scaling with `+CL` badges.',
    lb_help_field_scopes_title: 'Scopes',
    lb_help_field_scopes_desc:
      '`;lb` — Global Top 50 with your Personal Best pinned\n' +
      '`;slb` — Linked Discord server members on a beatmap *(requires `;link`)*\n' +
      '`;slb pp` / `;servertop` — Server Total PP and Bancho stats',
    lb_help_field_filters_title: 'Filters',
    lb_help_field_filters_desc:
      '`+HDDT` / `mods=` — Includes mods\n' +
      '`+HDDT!` — Exact mods\n' +
      '`+NM` / `+CL` — NoMod / Classic\n' +
      '`fc=true` — Full Combo only',
    lb_help_field_sort_title: 'Sorting & Mode',
    lb_help_field_sort_desc:
      '`sort=` `score|pp|acc|combo|miss`\n' +
      '`sort=` `pp|acc|playcount|playtime`\n' +
      '`mode=` `osu|taiko|catch|mania`\n' +
      '`page=1..N` — Jump to page',
    lb_help_field_examples_title: 'Examples',
    lb_help_field_examples_desc:
      '`;lb` *(reply)* • `;slb +HDDT sort=pp` *(reply)*\n' +
      '`;lb 129891 +HR fc=true` • `;slb pp sort=playtime mania`',
    lb_help_footer: '{version} • Tip: Use the Global / Server button below a leaderboard card to switch views',

    // Recent List Help Embed (;rl help)
    rl_help_title: 'Recent List Guide (;rl)',
    rl_help_desc:
      '**Usage:** `;rl [player] [1-15] [opts...]`\n' +
      '> Shows up to 15 plays from the last 24 hours. You can mix any filters and sorting options in any order.',
    rl_help_field_filters_title: 'Score Filters',
    rl_help_field_filters_desc:
      '`pass=true|false` — Passed / failed\n' +
      '`fail=true` — Failed (`F`) only\n' +
      '`fc=true` — Full Combo only\n' +
      '`choke=true` — Chokes only',
    rl_help_field_sort_title: 'Sorting',
    rl_help_field_sort_desc:
      '`sort=pp` — Highest PP\n' +
      '`sort=acc` — Highest accuracy\n' +
      '`sort=sr` — Highest Star Rating\n' +
      '`sort=` `combo` `score` `miss`',
    rl_help_field_extra_title: 'Mods, Map, Grade & Mode',
    rl_help_field_extra_desc:
      '`+HDDT` / `mods=HDDT` — Includes mods (`+HDDT!` exact, `+NM` NoMod)\n' +
      '`ranked=true|false` • `status=ranked|loved|qualified|graveyard`\n' +
      '`grade=S` / `min_grade=A` — `SS` `S` `A` `B` `C` `D` `F`\n' +
      '`mode=` `osu|taiko|catch|mania`',
    rl_help_field_examples_title: 'Examples',
    rl_help_field_examples_desc:
      '`;rl pass=true` • `;rl fc=true ranked=true`\n' +
      '`;rl mrekk pass=true sort=pp +HDDT` • `;rl WhiteCat choke=true 10`',
    rl_help_footer: '{version} • Tip: /recentlist is also available as a slash command',

    // GitHub Embed
    github_embed_title: '🌸 Columbina Bot — GitHub',
    github_embed_desc: 'Columbina Bot is an open-source Discord bot for making osu! cards.\n\n⭐ **Repository:**\nhttps://github.com/noeltamba/osu-Beatmap-Card-Generator-Discord-Bot\n\nFeel free to star the repo, report bugs, or contribute.',
    github_embed_footer: 'Made by @noeltamba & @hyzity',

    // Language Command Embed
    lang_embed_title: '🌐 Language',
    lang_embed_desc: 'Pick the language you want to use for bot messages, guides, and cards.\n\n*Current language:* **{currentLang}**',
    lang_btn_en: '🇬🇧 English (Default)',
    lang_btn_id: '🇮🇩 Indonesian',
    lang_changed_en: '✅ Language has been set to **English**.',
    lang_changed_id: '✅ Language has been set to **Indonesian**.',
    lang_prefix_usage: '🌐 Use `;lang en` for English or `;lang id` for Indonesian.',

    // Card texts
    tbl_rank: '#',
    tbl_grade: 'GRADE',
    tbl_beatmap: 'BEATMAP',
    tbl_mods: 'MODS',
    tbl_acc: 'ACC',
    tbl_combo: 'COMBO',
    tbl_performance: 'PERFORMANCE',
    tbl_date: 'DATE',
    top_header_title: 'TOP 10 PERFORMANCES',

    // Relative time
    time_just_now: 'Just now',
    time_minutes_ago: '{mins}m ago',
    time_hours_ago: '{hours}h ago',
    time_days_ago: '{days}d ago',
    date_locale: 'en-US',

    // Live Session Tracker (/track)
    track_server_only: '❌ Live session tracking can only be used inside a Discord server.',
    track_admin_only: '❌ You need **Manage Channels** or **Manage Server** permission to configure the live tracker hub.',
    track_invalid_channel: '❌ Please choose a standard server text channel to host the Live Session Control Panel.',
    track_missing_perms: '❌ I am missing required permissions in {channel}: **{perms}**.\nPlease grant those permissions and try again.',
    track_missing_perms_title: 'Permission Update Required ({version})',
    track_missing_perms_desc:
      '**{version}** adds the Live Gameplay Session Thread Tracker, which needs updated Discord permissions in {channel}.\n\n' +
      'Click the button below to re-authorize the bot and grant the required access (no need to kick the bot), then run `/track setup` again.',
    track_missing_perms_field: 'Missing Permissions',
    track_missing_perms_footer: '{version} • Re-authorizing keeps all your existing server data intact',
    track_btn_reauthorize: 'Re-authorize Bot (Grant Access)',
    track_setup_success: '✅ Live Session Control Panel has been posted in {channel}.\nLinked members can now click a button there to start a personal tracking thread.',
    track_setup_replaced_notice: 'ℹ️ This Live Session Control Panel has been replaced by a newer setup in another channel.',
    track_remove_none: 'ℹ️ This server does not have a Live Session Tracker hub configured.',
    track_remove_success: '✅ Live Session Tracker hub has been removed from this server.{endedNote}',
    track_remove_ended_note: ' ({count} active session(s) were ended cleanly.)',
    track_removed_panel_notice: 'ℹ️ This Live Session Tracker hub has been removed by a server administrator.',
    track_hub_title: '🎮 Live osu! Gameplay Session Tracker',
    track_hub_desc:
      'Click a preset button below to start or resume your personal **Live Session Thread** in this channel.\n' +
      'Every new play you finish after starting will be posted automatically as a score card, followed by a **Session Summary Card** when your session ends.',
    track_hub_field_presets_title: 'Session Presets',
    track_hub_field_presets_desc:
      '• **5 Plays** / **10 Plays** — Tracks until you finish 5 or 10 plays *(auto-stops after 30 min of inactivity)*\n' +
      '• **10 Min Session** / **30 Min Session** — Tracks every play until the timer ends',
    track_hub_field_rules_title: 'How It Works',
    track_hub_field_rules_desc:
      '• Link your osu! account first with `/link` or `;link <username>`\n' +
      '• One personal thread per player — starting a new session resumes your existing thread\n' +
      '• Use **Thread Settings** below to switch between **Public** and **Private**, invite friends to a private thread, or delete your thread',
    track_hub_footer: '{version} • Columbina Live Session Tracker',
    track_btn_plays_5: '5 Plays',
    track_btn_plays_10: '10 Plays',
    track_btn_time_10: '10 Min Session',
    track_btn_time_30: '30 Min Session',
    track_btn_settings: 'Thread Settings',
    track_btn_delete_thread: 'Delete Thread',
    track_btn_set_public: 'Switch to Public',
    track_btn_set_private: 'Switch to Private',
    track_btn_confirm_delete: 'Yes, Delete Thread',
    track_btn_confirm_switch: 'Yes, Replace & Switch',
    track_btn_cancel: 'Cancel',
    track_preset_plays_5: '5 Plays',
    track_preset_plays_10: '10 Plays',
    track_preset_time_10: '10 Min Session',
    track_preset_time_30: '30 Min Session',
    track_visibility_public: 'Public',
    track_visibility_private: 'Private',
    track_not_linked: '❌ You have not linked your osu! account yet.\nUse `/link username:<name>` or `;link <name>` first, then click a button again.',
    track_hub_inactive: 'ℹ️ This Live Session Control Panel is no longer active. Ask a server moderator to run `/track setup`.',
    track_already_active: 'ℹ️ You already have an active live tracking session in {thread}.\nFinish or stop that session before starting a new one.',
    track_guild_cap_reached: '⚠️ This server already has **{max}** active live sessions running. Please wait for a slot to open up.',
    track_global_cap_reached: '⚠️ Live tracking is currently at full capacity. Please try again in a moment.',
    track_start_success: '✅ Your live session thread is ready: {thread}\nPlay osu! now — new plays will be posted there automatically.',
    track_resume_success: '✅ Resumed your existing thread for a new session: {thread}\nPlay osu! now — new plays will be posted there automatically.',
    track_missing_private_perm: '❌ I do not have **Create Private Threads** permission in this channel.\nAsk a server admin to grant it (or run `/track setup` to re-authorize), or switch your thread visibility to Public.',
    track_start_error: '❌ Could not start live tracking session: {message}',
    track_session_welcome: '🎮 Live tracking started for {mention} (**{username}**). New plays completed from now on will appear below.',
    track_session_title: 'Live Session — {username}',
    track_session_status_active: '🟢 Active — Waiting for new plays',
    track_session_status_ended: '⏹️ Session Ended',
    track_session_field_player: 'Player',
    track_session_field_preset: 'Session Mode',
    track_session_field_progress: 'Progress',
    track_session_field_settings: 'Settings',
    track_session_progress_plays: '**{current} / {target}** plays *(auto-stops after 30m AFK)*',
    track_session_progress_time: '**{current}** play(s) recorded • Ends {endsRelative}',
    track_session_progress_ended: '**{current}** play(s) recorded • {reason}',
    track_session_settings_val: 'Include Fails: **{fails}** • Card Style: **{style}** • Visibility: **{visibility}**',
    track_session_footer_active: 'Controls below are restricted to the session owner and server moderators.',
    track_session_footer_ended: 'Session ended. Your thread is archived and will be resumed next time you start a session.',
    track_val_on: 'ON',
    track_val_off: 'OFF',
    track_style_mini: 'Mini',
    track_style_full: 'Full',
    track_btn_stop: 'Stop Session',
    track_btn_fails_on: 'Include Fails: ON',
    track_btn_fails_off: 'Include Fails: OFF',
    track_btn_style_mini: 'Card Style: Mini',
    track_btn_style_full: 'Card Style: Full',
    track_ctrl_not_found: 'ℹ️ This live tracking session has already ended.',
    track_ctrl_forbidden: '❌ Only the thread owner or a server moderator can do this.',
    track_reason_play_limit: 'Play limit reached',
    track_reason_time_limit: 'Session timer ended',
    track_reason_afk_timeout: 'Stopped after 30 minutes of inactivity',
    track_reason_manual_stop: 'Stopped manually',
    track_reason_hub_removed: 'Tracker hub was removed by an admin',
    track_reason_unknown: 'Session completed',
    track_new_score_ping: '🎯 {mention} — Play #{playNum}',
    track_summary_header: '🏁 {mention} **Live Session Complete** — **{username}** ({reason})',
    track_summary_zero_title: '🏁 Session Ended — No Plays Recorded',
    track_summary_zero_desc: 'No new plays were recorded for **{username}** during this session ({reason}).\nYour thread is now archived and will be resumed the next time you start a session.',
    track_settings_title: '⚙️ Thread Settings',
    track_settings_desc: 'Manage your personal tracking thread visibility, invited friends, or delete your thread.',
    track_settings_field_thread: 'Your Thread',
    track_settings_field_visibility: 'Visibility',
    track_settings_field_friends: 'Invited Friends (Private Only)',
    track_settings_no_thread: 'No thread created yet *(will be created on your next session)*',
    track_settings_no_friends: 'None *(only you and moderators can see a private thread)*',
    track_settings_footer: 'Private threads are invite-only — only friends you add here can view them.',
    track_select_add_friends_placeholder: 'Add friends who can view your private thread...',
    track_select_remove_friends_placeholder: 'Remove friends from your private thread...',
    track_vis_active_session_block: 'ℹ️ Stop your active session first before changing thread visibility.',
    track_vis_switch_confirm_title: '⚠️ Switch Thread Visibility?',
    track_vis_switch_confirm_desc: 'Discord does not allow converting an existing thread between Public and Private.\n\nConfirming will delete your current thread ({thread}) and set your visibility to **{visibility}** for your next session.',
    track_vis_switched: '✅ Thread visibility is now set to **{visibility}**.',
    track_vis_switch_cancelled: 'ℹ️ Visibility change cancelled. Your thread was not modified.',
    track_friends_updated: '✅ Updated invited friends for your private thread.',
    track_friends_private_only: 'ℹ️ Switch your thread visibility to **Private** first to manage invited friends.',
    track_friends_none_valid: 'ℹ️ No valid server members were selected (bots and yourself are skipped).',
    track_delete_no_thread: 'ℹ️ You do not have a tracking thread to delete.',
    track_delete_confirm_title: '⚠️ Delete Tracking Thread?',
    track_delete_confirm_desc: 'Are you sure you want to permanently delete {thread}?\nThis action cannot be undone.{activeWarn}',
    track_delete_confirm_active_warn: '\n\n⚠️ Your currently active tracking session will also be stopped immediately.',
    track_delete_success: '✅ Your tracking thread has been deleted.',
    track_delete_cancelled: 'ℹ️ Thread deletion cancelled.',
    track_delete_error: '❌ Could not delete the thread: {message}',
    track_status_title: '📡 Live Session Tracker Status',
    track_status_no_hub: 'No Live Session Hub is configured in this server yet.\nServer admins/moderators can run `/track setup [channel]` to create one.',
    track_status_hub_field: 'Configured Hub Channel',
    track_status_sessions_field: 'Active Live Sessions ({count} / {max})',
    track_status_no_sessions: 'No active live sessions right now.',
    track_status_session_line: '• {thread} — **{username}** ({preset}, {progress}) • <@{userId}>',
    track_prefix_hint: 'ℹ️ Use `/track setup [channel]` (Admin/Mod), `/track remove` (Admin/Mod), or `/track status` to manage Live Gameplay Session Threads.',
    track_start_in_progress: '⏳ Your live tracking session is already starting. Please wait a moment.'
  },
  id: {
    // Brand / Common
    brand_author: 'Columbina Bot • Pendamping osu!',
    default_server_name: 'Server Discord',

    // Buttons
    btn_open_score: 'Buka Skor di osu!',
    btn_open_beatmap: 'Buka Beatmap',
    btn_open_on_osu: 'Buka di osu!',
    btn_download: 'Unduh (Beatconnect)',
    btn_open_profile: 'Buka Profil osu!',
    btn_view_github: 'Buka di GitHub',
    btn_invite_bot: 'Undang Columbina',
    btn_official_website: 'Situs Resmi',
    btn_osu_web: 'Situs osu!',
    btn_lb_switch_server: 'Leaderboard Server',
    btn_lb_switch_global: 'Leaderboard Global',
    btn_help_overview: '← Kembali ke ;help',
    btn_help_lb: 'Panduan ;lb',
    btn_help_rl: 'Panduan ;rl',

    // Slash Command descriptions
    cmd_about_desc: 'Lihat info, fitur, dan tautan untuk Columbina Bot',
    cmd_help_desc: 'Lihat panduan perintah untuk Columbina Bot',
    cmd_link_desc: 'Tautkan akun Discord kamu ke profil osu!',
    cmd_link_username: 'Nama pengguna osu! kamu',
    cmd_unlink_desc: 'Lepas tautan akun osu! dari Discord',
    cmd_recent_desc: 'Tampilkan kartu skor terbaru dari pemain osu!',
    cmd_recent_player: 'Nama pemain osu! (opsional jika sudah ditautkan)',
    cmd_recentlist_desc: 'Tampilkan hingga 15 skor terbaru dengan pilihan filter',
    cmd_recentlist_player: 'Nama pemain osu! (opsional jika sudah ditautkan)',
    cmd_recentlist_count: 'Jumlah skor terbaru yang ditampilkan (1 - 15, bawaan: 15)',
    cmd_recentlist_pass: 'Filter hanya skor lulus (true) atau gagal (false)',
    cmd_recentlist_fc: 'Tampilkan hanya skor Full Combo (FC)',
    cmd_recentlist_choke: 'Tampilkan hanya skor nyaris FC',
    cmd_recentlist_ranked: 'Filter hanya beatmap Ranked (true) atau Unranked (false)',
    cmd_recentlist_sort: 'Urutan daftar skor terbaru',
    cmd_recentlist_mods: 'Filter berdasarkan mod (cth: HDDT, HR, NM)',
    cmd_recentlist_grade: 'Filter berdasarkan grade tertentu (SS, S, A, B, C, D, F)',
    cmd_recentlist_mode: 'Mode permainan osu!',
    cmd_top_desc: 'Tampilkan daftar skor terbaik atau satu skor terbaik tertentu',
    cmd_top_player: 'Nama pemain osu! (opsional jika sudah ditautkan)',
    cmd_top_count: 'Jumlah skor pada daftar (1 - 10, bawaan: 10)',
    cmd_top_rank: 'Tampilkan satu kartu skor untuk peringkat top play ini (1 - 100, cth: 20)',
    cmd_beatmap_desc: 'Tampilkan kartu info beatmap osu!',
    cmd_beatmap_input: 'Tautan beatmap osu! (cth: https://osu.ppy.sh/b/12345) atau ID beatmap',
    cmd_beatmap_mods: 'Mod osu! yang dipakai (cth: DT, HR, HDDT, EZ)',
    cmd_showcase_desc: 'Tampilkan kartu beatmap untuk tampilan permainan',
    cmd_showcase_link: 'Tautan beatmap osu! atau ID beatmap',
    cmd_showcase_player: 'Nama pemain (opsional jika sudah ditautkan)',
    cmd_showcase_mods: 'Mod osu! yang dipakai (cth: DT, HR, HDDT, EZ)',
    cmd_scorecard_desc: 'Tampilkan kartu skor dari tautan atau ID skor',
    cmd_scorecard_link: 'Tautan skor osu! (cth: https://osu.ppy.sh/scores/7265198407) atau ID skor',
    cmd_miniscorecard_desc: 'Tampilkan kartu skor mini yang ringkas',
    cmd_miniscorecard_player: 'Nama pemain osu! (opsional jika sudah ditautkan)',
    cmd_miniscorecard_link: 'Tautan skor osu! (cth: https://osu.ppy.sh/scores/7265198407) atau ID skor',
    cmd_miniscorecard_top: 'Tampilkan peringkat skor terbaik tertentu (1 - 100, cth: 1 untuk #1)',
    cmd_profile_desc: 'Tampilkan kartu profil lengkap dengan rincian skill dan statistik Bancho',
    cmd_profile_player: 'Nama pemain osu! (opsional jika sudah ditautkan)',
    cmd_pcard_desc: 'Tampilkan kartu profil mini super ringkas (versi simpel)',
    cmd_pcard_player: 'Nama pemain osu! (opsional jika sudah ditautkan)',
    cmd_compare_desc: 'Cek skor terbaik seorang pemain di beatmap tertentu',
    cmd_compare_player: 'Nama pemain osu! (opsional jika sudah ditautkan)',
    cmd_compare_beatmap: 'Tautan beatmap (cth: https://osu.ppy.sh/b/12345) atau ID beatmap',
    cmd_versus_desc: 'Bandingkan dua pemain 1v1 di beatmap atau profil',
    cmd_versus_player1: 'Pemain osu! pertama (bawaan: akun yang terhubung)',
    cmd_versus_player2: 'Pemain osu! kedua yang ingin dibandingkan',
    cmd_versus_beatmap: 'Tautan atau ID beatmap (opsional, bandingkan profil jika kosong)',
    cmd_github_desc: 'Dapatkan tautan repositori GitHub Columbina Bot',
    cmd_patchnotes_desc: 'Lihat catatan pembaruan (patch notes) untuk versi bot tertentu',
    cmd_patchnotes_version: 'Nomor versi (cth: 1.3.0, latest, atau list)',
    cmd_language_desc: 'Pilih bahasa bot yang kamu mau',
    cmd_language_option: 'Atur bahasa langsung ke Bahasa Inggris atau Bahasa Indonesia',
    cmd_lb_desc: 'Tampilkan kartu leaderboard global atau server untuk beatmap osu!',
    cmd_lb_scope: 'Cakupan leaderboard: 50 besar global atau anggota server Discord ini',
    cmd_lb_mods: 'Filter berdasarkan mod (cth: HDDT, +HDDT!, NM)',
    cmd_lb_sort: 'Urutan skor pada leaderboard',
    cmd_lb_fc: 'Tampilkan hanya skor Full Combo (FC)',
    cmd_lb_mode: 'Mode permainan osu!',
    cmd_servertop_desc: 'Tampilkan kartu leaderboard total PP anggota server Discord ini',
    cmd_servertop_sort: 'Kriteria urutan peringkat anggota server',
    cmd_track_desc: 'Atur atau cek Pelacak Sesi Permainan Langsung di thread',
    cmd_track_setup_desc: 'Kirim Panel Kontrol Sesi Langsung ke kanal khusus (Admin/Mod)',
    cmd_track_setup_channel: 'Kanal teks untuk Panel Kontrol Sesi Langsung (bawaan: kanal saat ini)',
    cmd_track_remove_desc: 'Hapus kanal pusat Pelacak Sesi Langsung dari server ini (Admin/Mod)',
    cmd_track_status_desc: 'Cek kanal pusat pelacakan dan sesi langsung yang aktif di server ini',

    // Slash Command choice labels
    choice_rl_sort_recent: 'Terbaru (Bawaan)',
    choice_rl_sort_pp: 'PP Tertinggi',
    choice_rl_sort_acc: 'Akurasi Tertinggi',
    choice_rl_sort_sr: 'Star Rating Tertinggi',
    choice_rl_sort_combo: 'Kombo Tertinggi',
    choice_rl_sort_miss: 'Miss Paling Sedikit',
    choice_lb_scope_global: '🌐 Leaderboard Global (Bawaan)',
    choice_lb_scope_server: '🏠 Leaderboard Server Discord',
    choice_lb_sort_score: 'Skor Resmi (Bawaan)',
    choice_lb_sort_pp: 'PP Tertinggi',
    choice_lb_sort_acc: 'Akurasi Tertinggi',
    choice_lb_sort_combo: 'Kombo Tertinggi',
    choice_lb_sort_miss: 'Miss Paling Sedikit',
    choice_servertop_sort_pp: 'Total PP (Bawaan)',
    choice_servertop_sort_acc: 'Akurasi',
    choice_servertop_sort_playcount: 'Jumlah Main',
    choice_servertop_sort_playtime: 'Waktu Main',

    // Command replies
    link_missing_username: 'ℹ️ Masukkan nama pengguna osu! kamu: `;link <nama>`',
    link_rank_suffix: ' (Peringkat: #{rank})',
    link_success: '✅ Akun osu! **{username}**{rank} sudah ditautkan ke akun Discord kamu.\nSekarang kamu bisa langsung pakai `;m`, `;r`, `;t`, atau perintah `/` tanpa mengetik nama pengguna lagi.',
    link_error: '❌ Gagal menautkan akun: {message}',
    unlink_success: '✅ Tautan akun osu! kamu sudah dihapus.',
    unlink_not_linked: 'ℹ️ Akun Discord kamu belum terhubung ke akun osu! mana pun.',

    recent_not_linked: '❌ Kamu belum menautkan akun osu!.\nPakai `/link username:<nama>` dulu, atau masukkan nama pemain lewat `/recent player:<nama>`.',
    recent_no_scores: 'ℹ️ Tidak ada skor terbaru untuk **{username}** dalam 24 jam terakhir.',
    recent_no_filtered_scores: 'ℹ️ Ada skor terbaru untuk **{username}**, tapi tidak ada yang cocok dengan filter kamu (`{filters}`).',
    recent_error: '❌ Gagal mengambil skor: {message}',

    top_not_linked: '❌ Kamu belum menautkan akun osu!.\nPakai `/link username:<nama>` dulu, atau masukkan nama pemain lewat `/top player:<nama>`.',
    top_no_scores: 'ℹ️ Tidak ada skor terbaik yang ditemukan untuk **{username}**.',
    top_rank_not_found: 'ℹ️ **{username}** belum punya top play **#{rank}** (hanya tercatat {total}).',
    top_error: '❌ Gagal mengambil skor terbaik: {message}',

    profile_not_linked: '❌ Kamu belum menautkan akun osu!.\nPakai `/link username:<nama>` dulu, atau masukkan nama pemain lewat `/profile player:<nama>` atau `;p <nama>`.',
    profile_error: '❌ Gagal membuat kartu profil: {message}',

    compare_no_beatmap: '❌ Beatmap osu! tidak ditemukan. Balas pesan yang memuat skor atau beatmap (dari bot mana pun), atau masukkan tautan/ID beatmap.',
    compare_no_player: '❌ Pemain tidak diketahui. Masukkan nama pemain (cth: `;c <nama>`) atau tautkan akun dulu dengan `/link`.',
    compare_no_score: 'ℹ️ **{username}** belum punya skor di beatmap **{beatmap}**.',
    compare_error: '❌ Gagal membandingkan skor: {message}',

    versus_no_players: '❌ Sebutkan minimal satu pemain untuk dibandingkan (cth: `;vs <nama>`) atau tautkan akun dulu dengan `/link`.',
    versus_same_player: '❌ Tidak bisa membandingkan pemain dengan dirinya sendiri. Masukkan dua pemain yang berbeda.',
    versus_neither_scores: 'ℹ️ Baik **{p1}** maupun **{p2}** belum punya skor di beatmap **{beatmap}**.',
    versus_error: '❌ Gagal membuat perbandingan 1v1: {message}',

    lb_no_beatmap: '❌ Format perintah belum pas. Balas pesan skor/beatmap atau masukkan tautan/ID beatmap yang benar (cth: `;lb 129891` atau `;slb 129891`).',
    lb_server_only: '❌ Leaderboard server hanya bisa dipakai di dalam server Discord.',
    lb_server_no_linked: 'ℹ️ Belum ada anggota di server Discord ini yang menautkan akun osu!. Ketik `;link <nama>` atau `/link` agar masuk ke leaderboard server.',
    lb_error: '❌ Gagal membuat kartu leaderboard: {message}',
    servertop_callout_desc: '💡 **Namamu belum ada di daftar?** Tautkan akun osu! kamu dulu pakai `;link <nama>` atau `/link` supaya muncul di leaderboard server.',

    beatmap_invalid_input: '❌ Format tidak valid. Masukkan tautan beatmap osu! yang benar atau angka ID beatmap.',
    beatmap_not_found: 'Beatmap tidak ditemukan',
    beatmap_error: '❌ Gagal mengambil beatmap: {message}',

    scorecard_invalid_input: '❌ Tautan atau ID skor tidak valid. Masukkan tautan skor osu! yang benar (cth: `https://osu.ppy.sh/scores/7265198407`) atau angka ID skor.',
    scorecard_error: '❌ Gagal mengambil data skor: {message}',

    // API Error Messages
    api_err_missing_creds: 'OSU_CLIENT_ID atau OSU_CLIENT_SECRET belum diisi di .env.',
    api_err_auth_failed: 'Gagal autentikasi ke osu! API (HTTP {status}).',
    api_err_beatmap_not_found: 'Beatmap dengan ID {id} tidak ditemukan.',
    api_err_beatmap_fetch: 'Gagal mengambil data beatmap (HTTP {status}).',
    api_err_beatmapset_not_found: 'Beatmapset dengan ID {id} tidak ditemukan.',
    api_err_beatmapset_fetch: 'Gagal mengambil data beatmapset (HTTP {status}).',
    api_err_invalid_beatmap: 'Tautan atau ID beatmap osu! tidak valid.',
    api_err_beatmapset_empty: 'Beatmapset ini tidak memiliki tingkat kesulitan.',
    api_err_beatmap_unsupported: 'Format beatmap tidak didukung.',
    api_err_user_not_found: 'Pemain osu! "{user}" tidak ditemukan.',
    api_err_user_fetch: 'Gagal mengambil data pemain osu! (HTTP {status}).',
    api_err_recent_fetch: 'Gagal mengambil skor terbaru (HTTP {status}).',
    api_err_top_fetch: 'Gagal mengambil skor terbaik (HTTP {status}).',
    api_err_lb_fetch: 'Gagal mengambil leaderboard beatmap (HTTP {status}).',
    api_err_score_not_found: 'Skor osu! dengan ID {id} tidak ditemukan.',

    // About Embed & Plain-Text Fallback
    about_embed_title: '<a:yuri:1572540573322322041> Columbina Bot',
    about_embed_desc: 'Kamu bisa bikin kartu osu! untuk skor, profil, beatmap, perbandingan 1v1, sampai leaderboard global dan server pakai `;` atau `/`.',
    about_field_features_title: 'Fitur',
    about_field_features_desc:
      '• **Skor** — `;m`, `;r`, `;rl` *(hingga 15 skor terakhir dengan filter)*, `;t`\n' +
      '• **Pelacak Langsung** — `/track` *(thread sesi pribadi dengan kartu skor otomatis & ringkasan)*\n' +
      '• **Leaderboard** — `;lb` *(50 besar global)*, `;slb` & `;slb pp` *(server)*\n' +
      '• **Profil & 1v1** — `;p` *(diagram Aim/Speed/Acc)*, `;vs`, `;c`\n' +
      '• **Beatmap** — `;b` dengan hitungan mod dan tautan unduh',
    about_field_quickstart_title: 'Cara Mulai',
    about_field_quickstart_desc:
      '`1.` `;link <nama>` — Tautkan akun osu! kamu\n' +
      '`2.` `;m` atau `;r` — Cek skor terbaru dan PP\n' +
      '`3.` `;p` atau `;lb <beatmap>` — Lihat profil atau leaderboard',
    about_embed_footer: '{version} • Ketik ;help untuk melihat daftar perintah • @noeltamba & @hyzity',
    about_plain_links_label: 'Tautan',
    about_plain_website_label: 'Situs',
    about_plain_invite_label: 'Undang',
    about_plain_footer: '*Ketik `;help` untuk melihat semua perintah.*',

    // Help Embed (;help & /help)
    help_title: 'Panduan Perintah',
    help_desc: 'Kamu bisa pakai awalan `;` di obrolan atau perintah `/` kapan saja.',
    help_field_scores_title: 'Skor',
    help_field_scores_desc:
      '`;m [pemain] [top#]` — Kartu skor mini *(terbaru, peringkat teratas, atau tautan)*\n' +
      '`;r [pemain]` — Kartu skor terbaru lengkap dengan rincian hit\n' +
      '`;rl [pemain] [opsi]` — Hingga 15 skor terbaru *(lihat `;rl help`)*\n' +
      '`;t [pemain] [1-10]` — Daftar skor terbaik (1-10), atau `11-100` / `#N` untuk satu skor\n' +
      '`;s <tautan|id>` / `;sc` — Kartu skor dari tautan atau ID skor',
    help_field_lb_title: 'Leaderboard',
    help_field_lb_desc:
      '`;lb <beatmap|balas> [opsi]` — 50 besar global + skor terbaikmu *(lihat `;lb help`)*\n' +
      '`;slb <beatmap|balas> [opsi]` — Leaderboard beatmap di server Discord\n' +
      '`;slb pp` / `;servertop` — Peringkat total PP di server Discord',
    help_field_profile_title: 'Profil & 1v1',
    help_field_profile_desc:
      '`;pcard [pemain]` — Kartu profil mini super ringkas *(versi simpel)*\n' +
      '`;profile [pemain]` / `;p` — Kartu profil lengkap dengan diagram Aim / Speed / Acc\n' +
      '`;vs <p1> [p2]` — Perbandingan 1v1 di beatmap atau profil\n' +
      '`;c [pemain]` — Cek skor terbaik di beatmap *(balas pesan skor)*',
    help_field_other_title: 'Pelacak Langsung, Beatmap & Akun',
    help_field_other_desc:
      '`/track setup [kanal]` / `remove` / `status` — Thread sesi permainan langsung\n' +
      '`;b <tautan|id> [+mod]` — Info beatmap dan hitungan mod\n' +
      '`;link <nama>` / `;unlink` — Tautkan atau lepas akun osu!\n' +
      '`;lang [en|id]` — Ganti bahasa bot *(atau `/language`)*\n' +
      '`;patch notes [versi|list]` — Lihat catatan pembaruan (patch notes)\n' +
      '`;about` / `;github` — Info bot & repositori',
    help_footer: '{version} • Pakai tombol di bawah untuk panduan ;lb dan ;rl',

    // Leaderboard Help Embed (;lb help / ;slb help)
    lb_help_title: 'Panduan Leaderboard (;lb & ;slb)',
    lb_help_desc:
      '**Beatmap:** `;lb <beatmap|balas> [opsi]` *(Global)* • `;slb <beatmap|balas> [opsi]` *(Server)*\n' +
      '**PP Server:** `;slb pp [opsi]` atau `;servertop [opsi]`\n' +
      '> Untuk leaderboard beatmap, balas pesan skor/beatmap atau sertakan tautan/ID beatmap. Skor memakai skala Lazer dengan label `+CL`.',
    lb_help_field_scopes_title: 'Cakupan',
    lb_help_field_scopes_desc:
      '`;lb` — 50 besar global dengan skor terbaikmu tersemat\n' +
      '`;slb` — Anggota server Discord yang terhubung di beatmap *(wajib `;link`)*\n' +
      '`;slb pp` / `;servertop` — Peringkat total PP dan statistik Bancho server',
    lb_help_field_filters_title: 'Filter',
    lb_help_field_filters_desc:
      '`+HDDT` / `mods=` — Memuat mod\n' +
      '`+HDDT!` — Mod persis\n' +
      '`+NM` / `+CL` — Tanpa mod / Classic\n' +
      '`fc=true` — Hanya Full Combo',
    lb_help_field_sort_title: 'Urutan & Mode',
    lb_help_field_sort_desc:
      '`sort=` `score|pp|acc|combo|miss`\n' +
      '`sort=` `pp|acc|playcount|playtime`\n' +
      '`mode=` `osu|taiko|catch|mania`\n' +
      '`page=1..N` — Pindah ke halaman',
    lb_help_field_examples_title: 'Contoh',
    lb_help_field_examples_desc:
      '`;lb` *(balas pesan)* • `;slb +HDDT sort=pp` *(balas pesan)*\n' +
      '`;lb 129891 +HR fc=true` • `;slb pp sort=playtime mania`',
    lb_help_footer: '{version} • Tips: Pakai tombol Global / Server di bawah kartu untuk ganti tampilan',

    // Recent List Help Embed (;rl help)
    rl_help_title: 'Panduan Daftar Skor Terbaru (;rl)',
    rl_help_desc:
      '**Format:** `;rl [pemain] [1-15] [opsi...]`\n' +
      '> Menampilkan hingga 15 skor dari 24 jam terakhir. Semua filter dan pilihan urutan bisa digabung dalam urutan bebas.',
    rl_help_field_filters_title: 'Filter Skor',
    rl_help_field_filters_desc:
      '`pass=true|false` — Lulus / gagal\n' +
      '`fail=true` — Hanya gagal (`F`)\n' +
      '`fc=true` — Hanya Full Combo\n' +
      '`choke=true` — Hanya nyaris FC',
    rl_help_field_sort_title: 'Urutan',
    rl_help_field_sort_desc:
      '`sort=pp` — PP tertinggi\n' +
      '`sort=acc` — Akurasi tertinggi\n' +
      '`sort=sr` — Star Rating tertinggi\n' +
      '`sort=` `combo` `score` `miss`',
    rl_help_field_extra_title: 'Mod, Beatmap, Grade & Mode',
    rl_help_field_extra_desc:
      '`+HDDT` / `mods=HDDT` — Memuat mod (`+HDDT!` persis, `+NM` tanpa mod)\n' +
      '`ranked=true|false` • `status=ranked|loved|qualified|graveyard`\n' +
      '`grade=S` / `min_grade=A` — `SS` `S` `A` `B` `C` `D` `F`\n' +
      '`mode=` `osu|taiko|catch|mania`',
    rl_help_field_examples_title: 'Contoh',
    rl_help_field_examples_desc:
      '`;rl pass=true` • `;rl fc=true ranked=true`\n' +
      '`;rl mrekk pass=true sort=pp +HDDT` • `;rl WhiteCat choke=true 10`',
    rl_help_footer: '{version} • Tips: perintah /recentlist juga tersedia lewat menu /',

    // GitHub Embed
    github_embed_title: '🌸 Columbina Bot — GitHub',
    github_embed_desc: 'Columbina Bot adalah bot Discord sumber terbuka untuk membuat kartu osu!.\n\n⭐ **Repositori:**\nhttps://github.com/noeltamba/osu-Beatmap-Card-Generator-Discord-Bot\n\nSilakan beri bintang di GitHub, laporkan masalah, atau ikut berkontribusi.',
    github_embed_footer: 'Dibuat oleh @noeltamba & @hyzity',

    // Language Command Embed
    lang_embed_title: '🌐 Bahasa',
    lang_embed_desc: 'Pilih bahasa yang kamu mau untuk pesan bot, panduan, dan kartu.\n\n*Bahasa saat ini:* **{currentLang}**',
    lang_btn_en: '🇬🇧 Bahasa Inggris (Bawaan)',
    lang_btn_id: '🇮🇩 Bahasa Indonesia',
    lang_changed_en: '✅ Bahasa telah diubah ke **Bahasa Inggris**.',
    lang_changed_id: '✅ Bahasa telah diubah ke **Bahasa Indonesia**.',
    lang_prefix_usage: '🌐 Pakai `;lang en` untuk Bahasa Inggris atau `;lang id` untuk Bahasa Indonesia.',

    // Card texts
    tbl_rank: '#',
    tbl_grade: 'GRADE',
    tbl_beatmap: 'BEATMAP',
    tbl_mods: 'MODS',
    tbl_acc: 'AKURASI',
    tbl_combo: 'KOMBO',
    tbl_performance: 'PERFORMA',
    tbl_date: 'TANGGAL',
    top_header_title: '10 SKOR TERBAIK',

    // Relative time
    time_just_now: 'Baru saja',
    time_minutes_ago: '{mins} menit lalu',
    time_hours_ago: '{hours} jam lalu',
    time_days_ago: '{days} hari lalu',
    date_locale: 'id-ID',

    // Live Session Tracker (/track)
    track_server_only: '❌ Pelacak sesi langsung hanya bisa dipakai di dalam server Discord.',
    track_admin_only: '❌ Kamu butuh izin **Kelola Kanal** atau **Kelola Server** untuk mengatur pusat pelacak langsung.',
    track_invalid_channel: '❌ Pilih kanal teks server biasa untuk menempatkan Panel Kontrol Sesi Langsung.',
    track_missing_perms: '❌ Bot belum punya izin yang dibutuhkan di {channel}: **{perms}**.\nBerikan izin tersebut lalu coba lagi.',
    track_missing_perms_title: 'Perlu Pembaruan Izin ({version})',
    track_missing_perms_desc:
      '**{version}** menambahkan Pelacak Sesi Permainan Langsung berbasis Thread yang membutuhkan pembaruan izin Discord di {channel}.\n\n' +
      'Tekan tombol di bawah untuk mengotorisasi ulang bot dan memberikan izin yang dibutuhkan (tidak perlu mengeluarkan bot dari server), lalu jalankan `/track setup` lagi.',
    track_missing_perms_field: 'Izin yang Kurang',
    track_missing_perms_footer: '{version} • Mengotorisasi ulang tidak akan menghapus data server yang ada',
    track_btn_reauthorize: 'Perbarui Izin Bot',
    track_setup_success: '✅ Panel Kontrol Sesi Langsung sudah dikirim ke {channel}.\nAnggota yang sudah menautkan akun sekarang bisa menekan tombol di sana untuk membuka thread pelacakan pribadi.',
    track_setup_replaced_notice: 'ℹ️ Panel Kontrol Sesi Langsung ini sudah digantikan oleh pengaturan baru di kanal lain.',
    track_remove_none: 'ℹ️ Server ini belum memiliki kanal pusat Pelacak Sesi Langsung.',
    track_remove_success: '✅ Kanal pusat Pelacak Sesi Langsung sudah dihapus dari server ini.{endedNote}',
    track_remove_ended_note: ' ({count} sesi aktif telah dihentikan dengan rapi.)',
    track_removed_panel_notice: 'ℹ️ Kanal pusat Pelacak Sesi Langsung ini telah dihapus oleh pengurus server.',
    track_hub_title: '🎮 Pelacak Sesi Permainan Langsung osu!',
    track_hub_desc:
      'Tekan salah satu tombol di bawah untuk memulai atau melanjutkan **Thread Sesi Langsung** milikmu di kanal ini.\n' +
      'Setiap skor baru yang selesai setelah sesi dimulai akan dikirim otomatis sebagai kartu skor, lalu ditutup dengan **Kartu Ringkasan Sesi** saat sesi berakhir.',
    track_hub_field_presets_title: 'Pilihan Sesi',
    track_hub_field_presets_desc:
      '• **5 Permainan** / **10 Permainan** — Melacak hingga 5 atau 10 permainan selesai *(berhenti otomatis jika tidak ada aktivitas 30 menit)*\n' +
      '• **Sesi 10 Menit** / **Sesi 30 Menit** — Melacak semua permainan hingga waktu habis',
    track_hub_field_rules_title: 'Cara Kerja',
    track_hub_field_rules_desc:
      '• Tautkan akun osu! kamu dulu lewat `/link` atau `;link <nama>`\n' +
      '• Satu thread pribadi per pemain — memulai sesi baru akan melanjutkan thread yang sudah ada\n' +
      '• Pakai **Pengaturan Thread** di bawah untuk mengatur **Publik** atau **Privat**, mengundang teman ke thread privat, atau menghapus thread',
    track_hub_footer: '{version} • Pelacak Sesi Langsung Columbina',
    track_btn_plays_5: '5 Permainan',
    track_btn_plays_10: '10 Permainan',
    track_btn_time_10: 'Sesi 10 Menit',
    track_btn_time_30: 'Sesi 30 Menit',
    track_btn_settings: 'Pengaturan Thread',
    track_btn_delete_thread: 'Hapus Thread',
    track_btn_set_public: 'Ubah ke Publik',
    track_btn_set_private: 'Ubah ke Privat',
    track_btn_confirm_delete: 'Ya, Hapus Thread',
    track_btn_confirm_switch: 'Ya, Ganti & Ubah',
    track_btn_cancel: 'Batal',
    track_preset_plays_5: '5 Permainan',
    track_preset_plays_10: '10 Permainan',
    track_preset_time_10: 'Sesi 10 Menit',
    track_preset_time_30: 'Sesi 30 Menit',
    track_visibility_public: 'Publik',
    track_visibility_private: 'Privat',
    track_not_linked: '❌ Kamu belum menautkan akun osu!.\nPakai `/link username:<nama>` atau `;link <nama>` dulu, lalu tekan tombol lagi.',
    track_hub_inactive: 'ℹ️ Panel Kontrol Sesi Langsung ini sudah tidak aktif. Minta pengurus server menjalankan `/track setup`.',
    track_already_active: 'ℹ️ Kamu masih punya sesi pelacakan aktif di {thread}.\nSelesaikan atau hentikan sesi tersebut dulu sebelum memulai yang baru.',
    track_guild_cap_reached: '⚠️ Server ini sudah mencapai batas **{max}** sesi aktif bersamaan. Tunggu hingga ada slot kosong.',
    track_global_cap_reached: '⚠️ Layanan pelacakan langsung sedang penuh. Coba lagi beberapa saat lagi.',
    track_start_success: '✅ Thread sesi langsung kamu sudah siap: {thread}\nSilakan mulai bermain osu! — skor baru akan muncul otomatis di sana.',
    track_resume_success: '✅ Thread lama kamu dilanjutkan untuk sesi baru: {thread}\nSilakan mulai bermain osu! — skor baru akan muncul otomatis di sana.',
    track_missing_private_perm: '❌ Bot belum punya izin **Buat Thread Privat** di kanal ini.\nMinta pengurus server memberikannya (atau jalankan `/track setup` untuk memperbarui izin), atau ubah visibilitas thread ke Publik.',
    track_start_error: '❌ Gagal memulai sesi pelacakan langsung: {message}',
    track_session_welcome: '🎮 Pelacakan langsung dimulai untuk {mention} (**{username}**). Skor baru yang selesai mulai sekarang akan tampil di bawah.',
    track_session_title: 'Sesi Langsung — {username}',
    track_session_status_active: '🟢 Aktif — Menunggu permainan baru',
    track_session_status_ended: '⏹️ Sesi Selesai',
    track_session_field_player: 'Pemain',
    track_session_field_preset: 'Mode Sesi',
    track_session_field_progress: 'Progres',
    track_session_field_settings: 'Pengaturan',
    track_session_progress_plays: '**{current} / {target}** permainan *(berhenti otomatis jika 30 menit tidak aktif)*',
    track_session_progress_time: '**{current}** permainan tercatat • Berakhir {endsRelative}',
    track_session_progress_ended: '**{current}** permainan tercatat • {reason}',
    track_session_settings_val: 'Sertakan Gagal: **{fails}** • Gaya Kartu: **{style}** • Visibilitas: **{visibility}**',
    track_session_footer_active: 'Tombol di bawah hanya bisa digunakan oleh pemilik sesi dan pengurus server.',
    track_session_footer_ended: 'Sesi selesai. Thread kamu diarsipkan dan akan dilanjutkan saat kamu memulai sesi berikutnya.',
    track_val_on: 'NYALA',
    track_val_off: 'MATI',
    track_style_mini: 'Mini',
    track_style_full: 'Penuh',
    track_btn_stop: 'Hentikan Sesi',
    track_btn_fails_on: 'Sertakan Gagal: NYALA',
    track_btn_fails_off: 'Sertakan Gagal: MATI',
    track_btn_style_mini: 'Gaya Kartu: Mini',
    track_btn_style_full: 'Gaya Kartu: Penuh',
    track_ctrl_not_found: 'ℹ️ Sesi pelacakan langsung ini sudah berakhir.',
    track_ctrl_forbidden: '❌ Hanya pemilik thread atau pengurus server yang bisa melakukan ini.',
    track_reason_play_limit: 'Target permainan tercapai',
    track_reason_time_limit: 'Waktu sesi berakhir',
    track_reason_afk_timeout: 'Berhenti otomatis setelah 30 menit tidak aktif',
    track_reason_manual_stop: 'Dihentikan secara manual',
    track_reason_hub_removed: 'Kanal pusat pelacak dihapus oleh pengurus',
    track_reason_unknown: 'Sesi selesai',
    track_new_score_ping: '🎯 {mention} — Permainan #{playNum}',
    track_summary_header: '🏁 {mention} **Sesi Langsung Selesai** — **{username}** ({reason})',
    track_summary_zero_title: '🏁 Sesi Selesai — Belum Ada Permainan Tercatat',
    track_summary_zero_desc: 'Tidak ada skor baru yang tercatat untuk **{username}** selama sesi ini ({reason}).\nThread kamu sekarang diarsipkan dan akan dilanjutkan saat memulai sesi berikutnya.',
    track_settings_title: '⚙️ Pengaturan Thread',
    track_settings_desc: 'Atur visibilitas thread pelacakan pribadimu, teman yang diundang, atau hapus thread kamu.',
    track_settings_field_thread: 'Thread Kamu',
    track_settings_field_visibility: 'Visibilitas',
    track_settings_field_friends: 'Teman yang Diundang (Khusus Privat)',
    track_settings_no_thread: 'Belum ada thread *(akan dibuat saat sesi berikutnya dimulai)*',
    track_settings_no_friends: 'Belum ada *(hanya kamu dan pengurus server yang bisa melihat thread privat)*',
    track_settings_footer: 'Thread privat bersifat khusus undangan — hanya teman yang kamu tambahkan di sini yang bisa melihatnya.',
    track_select_add_friends_placeholder: 'Tambahkan teman yang boleh melihat thread privatmu...',
    track_select_remove_friends_placeholder: 'Hapus teman dari thread privatmu...',
    track_vis_active_session_block: 'ℹ️ Hentikan sesi aktif kamu terlebih dulu sebelum mengubah visibilitas thread.',
    track_vis_switch_confirm_title: '⚠️ Ubah Visibilitas Thread?',
    track_vis_switch_confirm_desc: 'Discord tidak mendukung pengubahan thread yang sudah ada antara Publik dan Privat secara langsung.\n\nJika dilanjutkan, thread saat ini ({thread}) akan dihapus dan visibilitas diatur ke **{visibility}** untuk sesi berikutnya.',
    track_vis_switched: '✅ Visibilitas thread sekarang diatur ke **{visibility}**.',
    track_vis_switch_cancelled: 'ℹ️ Perubahan visibilitas dibatalkan. Thread kamu tidak diubah.',
    track_friends_updated: '✅ Daftar teman untuk thread privatmu sudah diperbarui.',
    track_friends_private_only: 'ℹ️ Ubah visibilitas thread ke **Privat** dulu untuk mengatur teman yang diundang.',
    track_friends_none_valid: 'ℹ️ Tidak ada anggota server valid yang dipilih (bot dan dirimu sendiri dilewati).',
    track_delete_no_thread: 'ℹ️ Kamu belum punya thread pelacakan untuk dihapus.',
    track_delete_confirm_title: '⚠️ Hapus Thread Pelacakan?',
    track_delete_confirm_desc: 'Apakah kamu yakin ingin menghapus {thread} secara permanen?\nTindakan ini tidak bisa dibatalkan.{activeWarn}',
    track_delete_confirm_active_warn: '\n\n⚠️ Sesi pelacakan yang sedang aktif juga akan langsung dihentikan.',
    track_delete_success: '✅ Thread pelacakan kamu sudah dihapus.',
    track_delete_cancelled: 'ℹ️ Penghapusan thread dibatalkan.',
    track_delete_error: '❌ Gagal menghapus thread: {message}',
    track_status_title: '📡 Status Pelacak Sesi Langsung',
    track_status_no_hub: 'Belum ada kanal pusat Pelacak Sesi Langsung di server ini.\nPengurus server bisa menjalankan `/track setup [kanal]` untuk membuatnya.',
    track_status_hub_field: 'Kanal Pusat Terdaftar',
    track_status_sessions_field: 'Sesi Langsung Aktif ({count} / {max})',
    track_status_no_sessions: 'Belum ada sesi langsung yang aktif saat ini.',
    track_status_session_line: '• {thread} — **{username}** ({preset}, {progress}) • <@{userId}>',
    track_prefix_hint: 'ℹ️ Pakai `/track setup [kanal]` (Admin/Mod), `/track remove` (Admin/Mod), atau `/track status` untuk mengelola Thread Sesi Permainan Langsung.',
    track_start_in_progress: '⏳ Sesi pelacakan langsung kamu sedang dimulai. Mohon tunggu sebentar.'
  }
};

function t(lang = 'en', key, params = {}) {
  const chosenLang = (lang === 'id') ? 'id' : 'en';
  let text = translations[chosenLang]?.[key] ?? translations.en?.[key] ?? key;
  for (const [k, v] of Object.entries(params)) {
    text = text.replace(new RegExp(`\\{${k}\\}`, 'g'), String(v));
  }
  return text;
}

function formatError(lang = 'en', err) {
  if (!err) return '';
  if (err.i18nKey) {
    return t(lang, err.i18nKey, err.i18nParams || {});
  }
  return err.message || String(err);
}

module.exports = {
  translations,
  t,
  formatError
};
