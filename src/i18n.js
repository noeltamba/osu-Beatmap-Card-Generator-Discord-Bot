const translations = {
  en: {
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

    // Slash Commands description localizations
    cmd_about_desc: 'Display detailed information, features, and official links of Columbina Bot',
    cmd_link_desc: 'Link your Discord account to your osu! profile for easier /recent and /top commands',
    cmd_link_username: 'Your osu! username',
    cmd_unlink_desc: 'Unlink your osu! account from your Discord profile',
    cmd_recent_desc: 'Display recent score card for an osu! player',
    cmd_recent_player: 'osu! player username (optional if already linked)',
    cmd_recentlist_desc: 'Display recent plays list card (up to 15 plays) for an osu! player',
    cmd_recentlist_player: 'osu! player username (optional if already linked)',
    cmd_recentlist_count: 'Number of recent plays to show (1 - 15, default: 15)',
    cmd_top_desc: 'Display top performance plays leaderboard card for an osu! player',
    cmd_top_player: 'osu! player username (optional if already linked)',
    cmd_top_count: 'Number of plays to show (1 - 10, default: 10)',
    cmd_beatmap_desc: 'Display modern visual card for an osu! beatmap',
    cmd_beatmap_input: 'osu! beatmap link (e.g. https://osu.ppy.sh/b/12345) or Beatmap ID',
    cmd_beatmap_mods: 'osu! mods to apply (e.g. DT, HR, HDDT, EZ)',
    cmd_showcase_desc: 'Display beatmap showcase card for gameplay showcases',
    cmd_showcase_link: 'osu! beatmap link or Beatmap ID',
    cmd_showcase_player: 'Player username (optional if already linked)',
    cmd_showcase_mods: 'osu! mods to apply (e.g. DT, HR, HDDT, EZ)',
    cmd_scorecard_desc: 'Display osu! score card from score link or Score ID',
    cmd_scorecard_link: 'osu! score link (e.g. https://osu.ppy.sh/scores/7265198407) or Score ID',
    cmd_miniscorecard_desc: 'Display compact modern mini score card for an osu! score',
    cmd_miniscorecard_player: 'osu! player username (optional if already linked)',
    cmd_miniscorecard_link: 'osu! score link (e.g. https://osu.ppy.sh/scores/7265198407) or Score ID',
    cmd_miniscorecard_top: 'Show specific top play ranking (1 - 100, e.g. 1 for #1 top play)',
    cmd_profile_desc: 'Display modern visual profile card with skill breakdown and Bancho stats',
    cmd_profile_player: 'osu! player username (optional if already linked)',
    cmd_compare_desc: 'Compare / display a player\'s personal best score on a beatmap (reply to a score message or provide beatmap)',
    cmd_compare_player: 'osu! player username (optional, defaults to linked user or replied message player)',
    cmd_compare_beatmap: 'Beatmap URL or Beatmap ID (optional if replying to a score/beatmap message)',
    cmd_versus_desc: 'Compare two players head-to-head (scores on beatmap or profiles)',
    cmd_versus_player1: 'First osu! player (defaults to your linked account)',
    cmd_versus_player2: 'Second osu! player to compare against',
    cmd_versus_beatmap: 'Beatmap URL or ID (optional, compares profiles if omitted)',
    cmd_github_desc: 'Get the official GitHub repository link of Columbina Bot',
    cmd_language_desc: 'Choose your preferred language (English / Bahasa Indonesia)',
    cmd_language_option: 'Select language',

    // Command replies
    link_success: '✅ Successfully linked osu! account **{username}**{rank} to your Discord account!\nYou can now use `/recent`, `/top`, or `/showcase` without having to enter your username.',
    link_error: '❌ Failed to link account: {message}',
    unlink_success: '✅ Your linked osu! account has been unlinked successfully.',
    unlink_not_linked: 'ℹ️ Your Discord account is not linked to any osu! account.',

    recent_not_linked: '❌ You have not linked your osu! account yet.\nUse `/link username:<name>` first, or specify a player using `/recent player:<name>`.',
    recent_no_scores: 'ℹ️ No recent plays found for **{username}** in the last 24 hours.',
    recent_no_filtered_scores: 'ℹ️ Found recent plays for **{username}**, but none matched your filter criteria (`{filters}`).',
    recent_error: '❌ Failed to fetch score: {message}',

    top_not_linked: '❌ You have not linked your osu! account yet.\nUse `/link username:<name>` first, or specify a player using `/top player:<name>`.',
    top_no_scores: 'ℹ️ No top plays found for player **{username}**.',
    top_error: '❌ Failed to fetch top scores: {message}',

    profile_not_linked: '❌ You have not linked your osu! account yet.\nUse `/link username:<name>` first, or specify a player using `/profile player:<name>` or `;pcard <name>`.',
    profile_error: '❌ Failed to generate profile card: {message}',

    compare_no_beatmap: '❌ Could not find an osu! beatmap! Please reply to a message containing a score/beatmap (from any bot), or provide a beatmap link/ID.',
    compare_no_player: '❌ Could not determine player! Please specify a player (e.g. `;c <player>`) or link your account with `/link`.',
    compare_no_score: 'ℹ️ No scores found for **{username}** on **{beatmap}**.',
    compare_error: '❌ Failed to compare score: {message}',

    versus_no_players: '❌ Please specify at least one opponent player to compare against (e.g. `;vs <opponent>`) or link your account with `/link`.',
    versus_same_player: '❌ You cannot compare a player against themselves! Please specify two different players.',
    versus_neither_scores: 'ℹ️ Neither **{p1}** nor **{p2}** have a recorded score on **{beatmap}**.',
    versus_error: '❌ Failed to generate versus comparison: {message}',

    lb_no_beatmap: '❌ Invalid leaderboard usage! Please **reply** to a beatmap/score message or specify a valid beatmap link/ID (e.g. `;lb 129891` or `;slb 129891`).',
    lb_server_only: '❌ Server Leaderboards can only be used inside a Discord server!',
    lb_server_no_linked: 'ℹ️ No members in this Discord server have linked an osu! account yet! Type `;link <username>` or `/link` to appear on the server leaderboard.',
    lb_error: '❌ Failed to generate leaderboard card: {message}',
    servertop_callout_desc: '💡 **Don\'t see your name on the list?** Link your osu! account first with `;link <username>` or `/link` so we can add you to the server leaderboard!',

    about_embed_title: '<a:yuri:1572540573322322041> Columbina Bot (v1.6.1)',
    about_embed_desc: 'Modern osu! Discord companion for visual score cards, beatmap & server leaderboards, skill breakdowns, and 1v1 duels.',
    about_field_features_title: '🎮 Core Features',
    about_field_features_desc:
      '• 🏆 **Beatmap & Server Leaderboards** (`/leaderboard`, `/servertop`, `;lb`, `;slb`) — Global Top 50, Discord Server map PBs, & Server Overall PP rankings\n' +
      '• <:NOTWASHED4x:1572543127896588370> **Score & Recent List** (`/recent`, `;rl`, `;m`) — Sleek cards + 15-play filtered session list\n' +
      '• 📊 **Skill Profile** (`/profile`, `;p`) — Donut breakdown of Aim, Speed, & Acc\n' +
      '• ⚔️ **Versus Duel** (`/versus`, `;vs`) — 1v1 showdown on maps or profiles\n' +
      '• 🔍 **Smart Compare** (`/compare`, `;c`) — Check beatmap PB by replying to scores\n' +
      '• <:Osu4x:1572543237615386655> **Beatmap Cards** (`/beatmap`, `;b`) — Beatmap specs with mod calculations',
    about_field_quickstart_title: '⚡ Quick Start',
    about_field_quickstart_desc:
      '`1.` **Link Account:** `;link <username>`\n' +
      '`2.` <:NOTWASHED4x:1572543127896588370> **Check Score & PP:** `;m` *(mini)* or `;r` *(full)*\n' +
      '`3.` **Player Profile:** `;p`\n' +
      '`4.` **Challenge Rivals:** `;vs <player>`',
    about_field_links_title: '🔗 Official Links',
    about_field_links_desc:
      '• 🌐 [Website & Showcase]({websiteUrl})\n' +
      '• <a:yuri:1572540573322322041> [Invite Columbina to Server]({inviteUrl})\n' +
      '• ⭐ [GitHub Repository]({githubUrl})',

    github_embed_title: '🌸 Columbina Bot - GitHub Repository',
    github_embed_desc: 'Columbina Bot is an open-source, high-performance osu! visual card generator for Discord.\n\n⭐ **Repository URL:**\nhttps://github.com/noeltamba/osu-Beatmap-Card-Generator-Discord-Bot\n\nFeel free to star the repo, report issues, or contribute!',

    beatmap_invalid_input: '❌ Invalid input format! Please enter a valid osu! beatmap URL or numeric Beatmap ID.',
    beatmap_error: '❌ Failed to fetch beatmap: {message}',

    scorecard_invalid_input: '❌ Invalid link or Score ID! Please enter a valid osu! score link (e.g. `https://osu.ppy.sh/scores/7265198407`) or numeric Score ID.',
    scorecard_error: '❌ Failed to fetch score data: {message}',

    // Language Command Embed
    lang_embed_title: '🌐 Preferred Language / Pilih Bahasa',
    lang_embed_desc: 'Choose your preferred language for bot messages, instructions, and cards.\nAll command responses and generated cards will follow your preference.\n\n*Current language:* **{currentLang}**',
    lang_btn_en: '🇬🇧 English (Default)',
    lang_btn_id: '🇮🇩 Bahasa Indonesia',
    lang_changed_en: '✅ Language preference has been set to **English**!',
    lang_changed_id: '✅ Preferensi bahasa telah diubah ke **Bahasa Indonesia**!',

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
    date_locale: 'en-US'
  },
  id: {
    // Buttons
    btn_open_score: 'Buka Skor di osu!',
    btn_open_beatmap: 'Buka Beatmap',
    btn_open_on_osu: 'Buka di osu!',
    btn_download: 'Download (Beatconnect)',
    btn_open_profile: 'Buka Profil osu!',
    btn_view_github: 'Buka di GitHub',
    btn_invite_bot: 'Undang Columbina',
    btn_official_website: 'Website Resmi',
    btn_osu_web: 'Website Resmi osu!',
    btn_lb_switch_server: 'Leaderboard Server',
    btn_lb_switch_global: 'Leaderboard Global',

    // Slash Commands description localizations
    cmd_about_desc: 'Tampilkan informasi lengkap, fitur unggulan, dan tautan resmi Columbina Bot',
    cmd_link_desc: 'Tautkan akun Discord kamu ke akun osu! kamu untuk mempermudah /recent dan /top',
    cmd_link_username: 'Username osu! kamu',
    cmd_unlink_desc: 'Lepas tautan akun osu! dari akun Discord kamu',
    cmd_recent_desc: 'Tampilkan kartu skor terbaru (recent score) dari pemain osu!',
    cmd_recent_player: 'Nama pemain osu! (opsional jika sudah /link)',
    cmd_recentlist_desc: 'Tampilkan daftar kartu skor terbaru (maks 15 skor) dari pemain osu!',
    cmd_recentlist_player: 'Nama pemain osu! (opsional jika sudah /link)',
    cmd_recentlist_count: 'Jumlah skor terbaru yang ditampilkan (1 - 15, default: 15)',
    cmd_top_desc: 'Tampilkan daftar kartu skor terbaik (Top Plays) dari pemain osu!',
    cmd_top_player: 'Nama pemain osu! (opsional jika sudah /link)',
    cmd_top_count: 'Jumlah skor yang ditampilkan (1 - 10, default: 10)',
    cmd_beatmap_desc: 'Tampilkan kartu informasi beatmap osu! dengan visual modern',
    cmd_beatmap_input: 'Link osu! (cth: https://osu.ppy.sh/b/12345) atau Beatmap ID',
    cmd_beatmap_mods: 'Mods osu! yang ingin diterapkan (cth: DT, HR, HDDT, EZ)',
    cmd_showcase_desc: 'Tampilkan kartu beatmap khusus untuk showcase gameplay',
    cmd_showcase_link: 'Link beatmap osu! atau Beatmap ID',
    cmd_showcase_player: 'Nama player (opsional jika sudah menautkan akun dengan /link)',
    cmd_showcase_mods: 'Mods osu! yang ingin diterapkan (cth: DT, HR, HDDT, EZ)',
    cmd_scorecard_desc: 'Tampilkan kartu skor osu! dari link skor atau Score ID',
    cmd_scorecard_link: 'Link skor osu! (cth: https://osu.ppy.sh/scores/7265198407) atau Score ID',
    cmd_miniscorecard_desc: 'Tampilkan kartu mini skor osu! dengan visual modern dan compact',
    cmd_miniscorecard_player: 'Nama pemain osu! (opsional jika sudah /link)',
    cmd_miniscorecard_link: 'Link skor osu! (cth: https://osu.ppy.sh/scores/7265198407) atau Score ID',
    cmd_miniscorecard_top: 'Tampilkan ranking top play tertentu (1 - 100, cth: 1 untuk top play #1)',
    cmd_profile_desc: 'Tampilkan kartu profil osu! modern dengan breakdown skill (Aim, Speed, Acc) dan statistik Bancho',
    cmd_profile_player: 'Nama pemain osu! (opsional jika sudah /link)',
    cmd_compare_desc: 'Bandingkan / tampilkan top skor seorang pemain pada beatmap tertentu (reply pesan skor atau masukkan beatmap)',
    cmd_compare_player: 'Nama pemain osu! (opsional, default: akun kamu atau pemain dari pesan yang di-reply)',
    cmd_compare_beatmap: 'Link beatmap atau ID beatmap (opsional jika me-reply pesan skor/beatmap)',
    cmd_versus_desc: 'Bandingkan dua pemain secara head-to-head (skor di beatmap atau profil)',
    cmd_versus_player1: 'Pemain osu! pertama (default: akun kamu yang terhubung)',
    cmd_versus_player2: 'Pemain osu! kedua yang ingin ditantang',
    cmd_versus_beatmap: 'Link atau ID beatmap (opsional, membandingkan profil jika kosong)',
    cmd_github_desc: 'Dapatkan link repositori GitHub resmi Columbina Bot',
    cmd_language_desc: 'Ubah preferensi bahasa bot (Inggris / Bahasa Indonesia)',
    cmd_language_option: 'Pilih bahasa',

    // Command replies
    link_success: '✅ Berhasil menautkan akun osu! **{username}**{rank} ke akun Discord kamu!\nSekarang kamu bisa langsung ketik `/recent`, `/top`, atau `/showcase` tanpa perlu mengisi nama pemain lagi.',
    link_error: '❌ Gagal menautkan akun: {message}',
    unlink_success: '✅ Tautan akun osu! kamu berhasil dihapus.',
    unlink_not_linked: 'ℹ️ Akun Discord kamu belum menautkan akun osu! mana pun.',

    recent_not_linked: '❌ Kamu belum menautkan akun osu!\nGunakan `/link username:<nama_osu>` terlebih dahulu, atau masukkan nama pemain dengan opsi `/recent player:<nama>`.',
    recent_no_scores: 'ℹ️ Tidak ada permainan / skor terbaru yang ditemukan untuk pemain **{username}** dalam 24 jam terakhir.',
    recent_no_filtered_scores: 'ℹ️ Ditemukan skor terbaru untuk **{username}**, tetapi tidak ada yang cocok dengan filter kamu (`{filters}`).',
    recent_error: '❌ Gagal mengambil score: {message}',

    top_not_linked: '❌ Kamu belum menautkan akun osu!\nGunakan `/link username:<nama_osu>` terlebih dahulu, atau masukkan nama pemain dengan opsi `/top player:<nama>`.',
    top_no_scores: 'ℹ️ Tidak ada top plays yang ditemukan untuk pemain **{username}**.',
    top_error: '❌ Gagal mengambil top scores: {message}',

    profile_not_linked: '❌ Kamu belum menautkan akun osu!\nGunakan `/link username:<nama_osu>` terlebih dahulu, atau masukkan nama pemain dengan opsi `/profile player:<nama>` atau `;pcard <nama>`.',
    profile_error: '❌ Gagal membuat kartu profil: {message}',

    compare_no_beatmap: '❌ Tidak dapat menemukan beatmap osu! Harap reply pesan yang memuat skor/beatmap (dari bot apa pun), atau masukkan link/ID beatmap.',
    compare_no_player: '❌ Tidak dapat menentukan pemain! Silakan masukkan nama pemain (cth: `;c <nama>`) atau tautkan akun dengan `/link`.',
    compare_no_score: 'ℹ️ **{username}** belum memiliki skor di beatmap **{beatmap}**.',
    compare_error: '❌ Gagal membandingkan skor: {message}',

    versus_no_players: '❌ Harap sebutkan minimal satu pemain lawan untuk dibandingkan (cth: `;vs <lawan>`) atau tautkan akun dengan `/link`.',
    versus_same_player: '❌ Tidak bisa membandingkan pemain dengan dirinya sendiri! Harap masukkan dua pemain yang berbeda.',
    versus_neither_scores: 'ℹ️ Baik **{p1}** maupun **{p2}** belum memiliki skor di beatmap **{beatmap}**.',
    versus_error: '❌ Gagal membuat perbandingan versus: {message}',

    lb_no_beatmap: '❌ Penggunaan perintah tidak valid! Harap **reply** pesan skor/beatmap atau masukkan link/ID beatmap yang sah (cth: `;lb 129891` atau `;slb 129891`).',
    lb_server_only: '❌ Leaderboard Server hanya dapat digunakan di dalam server Discord!',
    lb_server_no_linked: 'ℹ️ Belum ada member di server Discord ini yang menautkan akun osu! Ketik `;link <username>` atau `/link` agar masuk ke papan peringkat server.',
    lb_error: '❌ Gagal membuat kartu leaderboard: {message}',
    servertop_callout_desc: '💡 **Namamu belum ada di daftar?** Tautkan akun osu! kamu terlebih dahulu dengan `;link <username>` atau `/link` agar kami bisa menambahkanmu ke leaderboard server!',

    about_embed_title: '<a:yuri:1572540573322322041> Columbina Bot (v1.6.1)',
    about_embed_desc: 'Bot Discord visual osu! modern untuk pamer skor estetik, leaderboard beatmap & server, pantau profil skill, dan tanding 1v1.',
    about_field_features_title: '🎮 Fitur Utama',
    about_field_features_desc:
      '• 🏆 **Leaderboard Beatmap & Server** (`/leaderboard`, `/servertop`, `;lb`, `;slb`) — Top 50 Global, adu skor map satu server Discord, & peringkat Total PP Server\n' +
      '• <:NOTWASHED4x:1572543127896588370> **Skor & Recent List** (`/recent`, `;rl`, `;m`) — Kartu skor estetik + daftar 15 skor dengan filter combo\n' +
      '• 📊 **Profil Skill** (`/profile`, `;p`) — Diagram donat rasio Aim, Speed, & Acc\n' +
      '• ⚔️ **Versus Duel** (`/versus`, `;vs`) — Adu skor beatmap / profil secara langsung\n' +
      '• 🔍 **Smart Compare** (`/compare`, `;c`) — Cek skor di beatmap (cukup reply pesan)\n' +
      '• <:Osu4x:1572543237615386655> **Kartu Beatmap** (`/beatmap`, `;b`) — Info beatmap lengkap + kalkulasi mods',
    about_field_quickstart_title: '⚡ Cara Pakai Cepat',
    about_field_quickstart_desc:
      '`1.` **Tautkan Akun:** `;link <username>`\n' +
      '`2.` <:NOTWASHED4x:1572543127896588370> **Cek Skor & PP:** `;m` *(mini)* atau `;r` *(lengkap)*\n' +
      '`3.` **Profil Pemain:** `;p`\n' +
      '`4.` **Ajak Duel:** `;vs <player>`',
    about_field_links_title: '🔗 Tautan Resmi',
    about_field_links_desc:
      '• 🌐 [Website & Showcase]({websiteUrl})\n' +
      '• <a:yuri:1572540573322322041> [Undang ke Server]({inviteUrl})\n' +
      '• ⭐ [Repositori GitHub]({githubUrl})',

    github_embed_title: '🌸 Columbina Bot - Repositori GitHub',
    github_embed_desc: 'Columbina Bot adalah bot Discord generator kartu visual osu! berkinerja tinggi dan open-source.\n\n⭐ **URL Repositori:**\nhttps://github.com/noeltamba/osu-Beatmap-Card-Generator-Discord-Bot\n\nJangan lupa beri bintang (star) di GitHub, laporkan saran/masalah, atau berkontribusi!',

    beatmap_invalid_input: '❌ Format input tidak valid! Masukkan URL beatmap osu! yang sah atau Beatmap ID angka.',
    beatmap_error: '❌ Gagal mengambil beatmap: {message}',

    scorecard_invalid_input: '❌ Format link atau Score ID tidak valid! Masukkan link skor osu! yang sah (cth: `https://osu.ppy.sh/scores/7265198407`) atau angka Score ID.',
    scorecard_error: '❌ Gagal mengambil data skor: {message}',

    // Language Command Embed
    lang_embed_title: '🌐 Pilih Bahasa / Select Language',
    lang_embed_desc: 'Pilih preferensi bahasa kamu untuk pesan bot, instruksi, dan kartu visual.\nSemua respon perintah dan kartu yang digenerate akan mengikuti preferensi kamu.\n\n*Bahasa saat ini:* **{currentLang}**',
    lang_btn_en: '🇬🇧 English (Default)',
    lang_btn_id: '🇮🇩 Bahasa Indonesia',
    lang_changed_en: '✅ Bahasa berhasil diubah ke **English**!',
    lang_changed_id: '✅ Bahasa berhasil diubah ke **Bahasa Indonesia**!',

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
    date_locale: 'id-ID'
  }
};

function t(lang = 'en', key, params = {}) {
  const chosenLang = (lang === 'id') ? 'id' : 'en';
  let text = translations[chosenLang]?.[key] || translations['en']?.[key] || key;
  for (const [k, v] of Object.entries(params)) {
    text = text.replace(new RegExp(`\\{${k}\\}`, 'g'), v);
  }
  return text;
}

module.exports = {
  translations,
  t
};
