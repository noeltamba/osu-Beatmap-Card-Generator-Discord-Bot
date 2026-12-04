// Columbina Bot — Official Website Documentation (EN & ID)

const INVITE_URL = 'https://discord.com/oauth2/authorize?client_id=1562307139274416178&permissions=395137371200&integration_type=0&scope=applications.commands+bot';

const DOCS_UI = {
  en: {
    brandSubtitle: 'Official Documentation',
    navHome: 'Home',
    navShowcase: 'Showcase',
    navDocs: 'Docs',
    navInvite: 'Add to Discord',
    mobDocs: 'Documentation',
    tocHeading: 'Contents',
    searchPlaceholder: 'Search docs or commands...',
    sidebarVersionLabel: 'Latest Release',
    sidebarHint: 'All prefix commands use <code class="code-chip">;</code> and work alongside slash <code class="code-chip">/</code> commands.',
    footerHome: 'Home',
    footerInvite: 'Invite Bot',
    copyLabel: 'Copy',
    copiedLabel: 'Copied',
    noSearchMatches: 'No documentation sections matched your search.'
  },
  id: {
    brandSubtitle: 'Dokumentasi Resmi',
    navHome: 'Beranda',
    navShowcase: 'Showcase',
    navDocs: 'Dokumentasi',
    navInvite: 'Undang ke Discord',
    mobDocs: 'Dokumentasi',
    tocHeading: 'Daftar Isi',
    searchPlaceholder: 'Cari dokumentasi atau perintah...',
    sidebarVersionLabel: 'Rilis Terbaru',
    sidebarHint: 'Semua perintah prefix memakai <code class="code-chip">;</code> dan berjalan berdampingan dengan perintah slash <code class="code-chip">/</code>.',
    footerHome: 'Beranda',
    footerInvite: 'Undang Bot',
    copyLabel: 'Salin',
    copiedLabel: 'Tersalin',
    noSearchMatches: 'Tidak ada bagian dokumentasi yang cocok dengan pencarianmu.'
  }
};

function codeBlock(code, lang) {
  const copyText = DOCS_UI[lang].copyLabel;
  const escapedAttr = code.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  const escapedHtml = code.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  return `
    <div class="relative group rounded-xl bg-slate-950/90 border border-white/10 p-3.5 pr-20 font-mono text-xs text-rose-200 overflow-x-auto">
      <pre class="whitespace-pre-wrap break-all m-0">${escapedHtml}</pre>
      <button type="button" onclick="copyDocCode(this, '${escapedAttr}')" class="absolute top-2.5 right-2.5 px-2.5 py-1 rounded-lg text-[11px] font-sans font-semibold bg-slate-800/90 hover:bg-rose-500/20 text-slate-300 hover:text-rose-200 border border-white/10 transition-colors">
        ${copyText}
      </button>
    </div>
  `;
}

function getSections(lang) {
  const isId = lang === 'id';

  if (isId) {
    return [
      {
        id: 'getting-started',
        toc: '1. Mulai Cepat',
        title: 'Mulai Cepat & Perizinan',
        badge: 'Setup',
        body: `
          <p class="text-slate-300 text-sm leading-relaxed">
            <strong>Columbina Bot</strong> adalah bot Discord untuk komunitas <strong>osu!</strong> yang menghasilkan kartu skor bergaya frosted-glass, dashboard profil dengan analisis skill, duel 1v1, leaderboard global & server, serta pelacak sesi permainan langsung di thread.
          </p>
          <div class="grid grid-cols-1 md:grid-cols-3 gap-4 mt-5">
            <div class="p-4 rounded-2xl bg-slate-900/60 border border-white/10 space-y-2">
              <div class="text-xs font-bold text-rose-300 uppercase tracking-wider">Langkah 1</div>
              <h4 class="font-bold text-white text-sm">Undang Bot ke Server</h4>
              <p class="text-xs text-slate-400 leading-relaxed">Gunakan tautan undangan resmi dengan izin lengkap (termasuk izin Thread untuk <code class="code-chip">/track</code>).</p>
              <a href="${INVITE_URL}" target="_blank" rel="noreferrer" class="inline-block mt-1 px-3 py-1.5 rounded-lg bg-rose-500 hover:bg-rose-400 text-white text-xs font-bold transition-colors">Undang Columbina</a>
            </div>
            <div class="p-4 rounded-2xl bg-slate-900/60 border border-white/10 space-y-2">
              <div class="text-xs font-bold text-purple-300 uppercase tracking-wider">Langkah 2</div>
              <h4 class="font-bold text-white text-sm">Tautkan Akun osu!</h4>
              <p class="text-xs text-slate-400 leading-relaxed">Tautkan akun Discord kamu sekali saja agar perintah seperti <code class="code-chip">;r</code>, <code class="code-chip">;m</code>, <code class="code-chip">;c</code>, dan <code class="code-chip">/track</code> langsung mengenali profilmu.</p>
              ${codeBlock(';link NamaOsuKamu', 'id')}
            </div>
            <div class="p-4 rounded-2xl bg-slate-900/60 border border-white/10 space-y-2">
              <div class="text-xs font-bold text-sky-300 uppercase tracking-wider">Langkah 3</div>
              <h4 class="font-bold text-white text-sm">Pilih Bahasa (Opsional)</h4>
              <p class="text-xs text-slate-400 leading-relaxed">Bawaan bot adalah Bahasa Inggris. Kamu bisa beralih ke Bahasa Indonesia kapan saja per pengguna.</p>
              ${codeBlock(';lang id', 'id')}
            </div>
          </div>

          <div class="mt-5 p-4 rounded-2xl bg-amber-500/10 border border-amber-500/25 text-xs text-amber-200 space-y-1.5">
            <div class="font-bold text-amber-300">Izin Discord yang Dibutuhkan (Permissions: 395137371200)</div>
            <p class="text-amber-100/90 leading-relaxed">
              <code class="code-chip">View Channel</code>, <code class="code-chip">Send Messages</code>, <code class="code-chip">Embed Links</code>, <code class="code-chip">Attach Files</code>, <code class="code-chip">Read Message History</code>, serta izin Thread (<code class="code-chip">Create Public Threads</code>, <code class="code-chip">Create Private Threads</code>, <code class="code-chip">Send Messages in Threads</code>, <code class="code-chip">Manage Threads</code>) untuk fitur <code class="code-chip">/track</code>.
            </p>
          </div>
        `
      },
      {
        id: 'commands-reference',
        toc: '2. Daftar Perintah',
        title: 'Referensi Perintah Prefix (;) & Slash (/)',
        badge: 'Referensi',
        body: `
          <p class="text-slate-300 text-sm leading-relaxed mb-4">
            Columbina mendukung perintah prefix cepat dengan awalan <code class="code-chip">;</code> dan perintah slash Discord <code class="code-chip">/</code>. Jika nama pemain dikosongkan, bot otomatis memakai akun osu! yang sudah ditautkan.
          </p>
          <div class="overflow-x-auto rounded-2xl border border-white/10 bg-slate-900/40">
            <table class="w-full doc-table">
              <thead>
                <tr>
                  <th>Prefix & Alias</th>
                  <th>Slash</th>
                  <th>Fungsi</th>
                  <th>Contoh</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td><code class="code-chip">;m</code> <span class="text-xs text-slate-400">(;mini, ;miniscore, ;miniscorecard)</span></td>
                  <td><code class="code-chip">/miniscorecard</code></td>
                  <td>Kartu skor mini ringkas (terbaru, peringkat top 1–100, tautan skor, atau ID pemain/skor).</td>
                  <td><code class="code-chip">;m mrekk 1</code></td>
                </tr>
                <tr>
                  <td><code class="code-chip">;r</code> <span class="text-xs text-slate-400">(;rs, ;recent)</span></td>
                  <td><code class="code-chip">/recent</code></td>
                  <td>Kartu skor penuh untuk permainan terbaru, lengkap dengan persentase fail jika gagal.</td>
                  <td><code class="code-chip">;r RyuK</code></td>
                </tr>
                <tr>
                  <td><code class="code-chip">;rl</code> <span class="text-xs text-slate-400">(;rslist, ;recentlist)</span></td>
                  <td><code class="code-chip">/recentlist</code></td>
                  <td>Daftar hingga 15 skor terbaru dengan filter mod, FC, choke, grade, status map, dan pengurutan.</td>
                  <td><code class="code-chip">;rl 10 pass +HDDT sort=pp</code></td>
                </tr>
                <tr>
                  <td><code class="code-chip">;t</code> <span class="text-xs text-slate-400">(;top)</span></td>
                  <td><code class="code-chip">/top</code></td>
                  <td>Kartu daftar skor terbaik pemain (1–10 skor, bawaan 10).</td>
                  <td><code class="code-chip">;t BTMC 5</code></td>
                </tr>
                <tr>
                  <td><code class="code-chip">;s</code> <span class="text-xs text-slate-400">(;sc, ;score, ;scorecard)</span></td>
                  <td><code class="code-chip">/scorecard</code></td>
                  <td>Kartu skor penuh dari tautan skor osu! atau ID skor tertentu.</td>
                  <td><code class="code-chip">;s https://osu.ppy.sh/scores/7265198407</code></td>
                </tr>
                <tr>
                  <td><code class="code-chip">;c</code> <span class="text-xs text-slate-400">(;compare)</span></td>
                  <td><code class="code-chip">/compare</code></td>
                  <td>Cek skor terbaikmu pada beatmap tertentu atau dengan membalas pesan skor bot lain.</td>
                  <td><code class="code-chip">;c</code> <span class="text-xs text-slate-400">(balas pesan skor)</span></td>
                </tr>
                <tr>
                  <td><code class="code-chip">;p</code> <span class="text-xs text-slate-400">(;profile)</span></td>
                  <td><code class="code-chip">/profile</code></td>
                  <td>Kartu profil portrait (900×920) dengan statistik Bancho & diagram skill Aim/Speed/Acc.</td>
                  <td><code class="code-chip">;p BTMC</code></td>
                </tr>
                <tr>
                  <td><code class="code-chip">;vs</code> <span class="text-xs text-slate-400">(;versus)</span></td>
                  <td><code class="code-chip">/versus</code></td>
                  <td>Duel 1v1 antar pemain (perbandingan profil 7 metrik atau skor pada 1 beatmap).</td>
                  <td><code class="code-chip">;vs "The Poon" mrekk</code></td>
                </tr>
                <tr>
                  <td><code class="code-chip">;lb</code> <span class="text-xs text-slate-400">(;glb, ;leaderboard)</span></td>
                  <td><code class="code-chip">/leaderboard</code></td>
                  <td>Leaderboard Beatmap Global Top 50 dengan pin skor terbaikmu & tombol pindah Server.</td>
                  <td><code class="code-chip">;lb 129891 +HDHR</code></td>
                </tr>
                <tr>
                  <td><code class="code-chip">;slb</code> <span class="text-xs text-slate-400">(;serverlb)</span></td>
                  <td><code class="code-chip">/leaderboard scope:server</code></td>
                  <td>Leaderboard Beatmap khusus member server Discord yang sudah menautkan akun osu!.</td>
                  <td><code class="code-chip">;slb +HDDT sort=pp</code></td>
                </tr>
                <tr>
                  <td><code class="code-chip">;servertop</code> <span class="text-xs text-slate-400">(;stop, ;slb pp)</span></td>
                  <td><code class="code-chip">/servertop</code></td>
                  <td>Peringkat Total PP keseluruhan semua pemain terhubung di server Discord kamu.</td>
                  <td><code class="code-chip">;servertop mania</code></td>
                </tr>
                <tr>
                  <td><code class="code-chip">;b</code> <span class="text-xs text-slate-400">(;bm, ;map, ;beatmap)</span></td>
                  <td><code class="code-chip">/beatmap</code>, <code class="code-chip">/showcase</code></td>
                  <td>Kartu spesifikasi beatmap lengkap dengan penyesuaian AR/OD/CS/HP/BPM & SR saat diberi mod.</td>
                  <td><code class="code-chip">;b 129891 +HDHR</code></td>
                </tr>
                <tr>
                  <td><code class="code-chip">;track</code> <span class="text-xs text-slate-400">(petunjuk)</span></td>
                  <td><code class="code-chip">/track setup|remove|status</code></td>
                  <td>Mengelola kanal pusat Pelacak Sesi Permainan Langsung di thread.</td>
                  <td><code class="code-chip">/track setup #live-osu</code></td>
                </tr>
                <tr>
                  <td><code class="code-chip">;link</code> / <code class="code-chip">;unlink</code></td>
                  <td><code class="code-chip">/link</code>, <code class="code-chip">/unlink</code></td>
                  <td>Menautkan atau melepas tautan akun osu! dari akun Discord kamu.</td>
                  <td><code class="code-chip">;link NamaKamu</code></td>
                </tr>
                <tr>
                  <td><code class="code-chip">;help</code>, <code class="code-chip">;about</code></td>
                  <td><code class="code-chip">/help</code>, <code class="code-chip">/about</code>, <code class="code-chip">/language</code>, <code class="code-chip">/github</code></td>
                  <td>Panduan perintah interaktif (<code class="code-chip">;lb help</code>, <code class="code-chip">;rl help</code>), info bot, dan pengaturan bahasa.</td>
                  <td><code class="code-chip">;help</code></td>
                </tr>
                <tr>
                  <td><code class="code-chip">;lang</code> <span class="text-xs text-slate-400">(;language)</span></td>
                  <td><code class="code-chip">/language</code></td>
                  <td>Ganti bahasa bot. <code class="code-chip">;lang en</code> / <code class="code-chip">;lang id</code> langsung mengganti; <code class="code-chip">;lang</code> saja menampilkan tombol pilihan.</td>
                  <td><code class="code-chip">;lang id</code></td>
                </tr>
              </tbody>
            </table>
          </div>
        `
      },
      {
        id: 'live-tracker',
        toc: '3. Live Tracker (/track)',
        title: 'Pelacak Sesi Permainan Langsung (/track)',
        badge: 'v1.7.2',
        body: `
          <p class="text-slate-300 text-sm leading-relaxed">
            Fitur <code class="code-chip">/track</code> memungkinkan server membuat satu <strong>Kanal Pusat Sesi Langsung</strong>. Pemain cukup menekan tombol preset di panel kontrol untuk membuka thread pribadi mereka, lalu setiap skor baru yang selesai dimainkan akan dikirim otomatis beserta <strong>Kartu Ringkasan Sesi</strong> saat berakhir.
          </p>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-4 mt-5">
            <div class="p-5 rounded-2xl bg-slate-900/60 border border-white/10 space-y-2.5">
              <h4 class="font-bold text-white text-sm">Untuk Admin / Moderator Server</h4>
              <ul class="text-xs text-slate-300 space-y-2 list-disc list-inside leading-relaxed">
                <li>Jalankan <code class="code-chip">/track setup [kanal]</code> untuk memasang Panel Kontrol Sesi Langsung (butuh izin <code class="code-chip">Manage Channels</code>).</li>
                <li>Gunakan <code class="code-chip">/track status</code> untuk melihat kanal pusat dan daftar sesi aktif di server (maksimal 5 sesi bersamaan per server).</li>
                <li>Gunakan <code class="code-chip">/track remove</code> untuk melepas kanal pusat dan menghentikan sesi aktif di server dengan rapi.</li>
                <li>Pesan sistem Discord <em>"started a thread"</em> di kanal pusat dihapus otomatis agar panel tetap bersih.</li>
              </ul>
            </div>

            <div class="p-5 rounded-2xl bg-slate-900/60 border border-white/10 space-y-2.5">
              <h4 class="font-bold text-white text-sm">Untuk Pemain</h4>
              <ul class="text-xs text-slate-300 space-y-2 list-disc list-inside leading-relaxed">
                <li>Pilih preset di panel: <strong>5 Permainan</strong>, <strong>10 Permainan</strong>, <strong>10 Menit</strong>, atau <strong>30 Menit</strong>.</li>
                <li><strong>Satu Thread Persisten per Pemain</strong>: nama thread hanya memakai username osu! kamu. Saat memulai sesi baru nanti, thread lama otomatis dibuka kembali.</li>
                <li><strong>Pengaturan Thread</strong>: klik <em>Thread Settings</em> untuk mengatur visibilitas <strong>Publik / Privat</strong>, mengundang teman tertentu ke thread privat, atau menghapus thread (dengan konfirmasi).</li>
                <li><strong>Notifikasi Tag Otomatis (v1.7.2)</strong>: bot men-tag kamu setiap kali skor baru muncul dan saat sesi selesai.</li>
                <li><strong>Kontrol Dalam Thread</strong>: ubah gaya kartu (<em>Mini</em> / <em>Penuh</em>), nyalakan/matikan skor gagal (<em>Include Fails</em>), atau hentikan sesi kapan saja.</li>
              </ul>
            </div>
          </div>

          <div class="mt-4 p-4 rounded-2xl bg-slate-900/50 border border-white/10 text-xs text-slate-300 leading-relaxed">
            <strong>Batas AFK:</strong> Sesi berbasis jumlah permainan otomatis berhenti setelah 30 menit tanpa skor baru, lalu mengirim ringkasan akhir dan mengarsipkan thread hingga sesi berikutnya.
          </div>
        `
      },
      {
        id: 'recentlist-filters',
        toc: '4. Filter ;rl',
        title: 'Filter Daftar Skor Terbaru (;rl / /recentlist)',
        badge: 'Filter',
        body: `
          <p class="text-slate-300 text-sm leading-relaxed mb-4">
            Perintah <code class="code-chip">;rl</code> mengambil hingga 100 skor terbaru dari Bancho, menyaring dan mengurutkannya terlebih dahulu, lalu menampilkan 1–15 hasil teratas dalam satu kartu.
          </p>
          <div class="overflow-x-auto rounded-2xl border border-white/10 bg-slate-900/40 mb-4">
            <table class="w-full doc-table">
              <thead>
                <tr>
                  <th>Opsi / Kata Kunci</th>
                  <th>Nilai Valid</th>
                  <th>Keterangan</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td><code class="code-chip">pass</code> / <code class="code-chip">fail</code></td>
                  <td>kata kunci atau <code class="code-chip">pass=true/false</code></td>
                  <td>Menampilkan hanya skor lulus atau hanya skor gagal.</td>
                </tr>
                <tr>
                  <td><code class="code-chip">fc</code> / <code class="code-chip">choke</code></td>
                  <td>kata kunci atau <code class="code-chip">fc=true</code></td>
                  <td>Menyaring skor Full Combo atau nyaris FC (miss ≤ 2 / sliderbreak).</td>
                </tr>
                <tr>
                  <td><code class="code-chip">ranked</code> / <code class="code-chip">status=</code></td>
                  <td><code class="code-chip">ranked</code>, <code class="code-chip">approved</code>, <code class="code-chip">loved</code>, <code class="code-chip">qualified</code>, <code class="code-chip">unranked</code></td>
                  <td>Menyaring berdasarkan status peringkat beatmap.</td>
                </tr>
                <tr>
                  <td><code class="code-chip">+MODS</code> / <code class="code-chip">mods=</code></td>
                  <td><code class="code-chip">+HDDT</code>, <code class="code-chip">+NM</code>, <code class="code-chip">mods=HDHR!</code>, <code class="code-chip">+DC</code></td>
                  <td>Tambahkan <code class="code-chip">!</code> di akhir untuk pencocokan mod persis. Mendukung <code class="code-chip">NM</code>/<code class="code-chip">NOMOD</code> dan mod Lazer (<code class="code-chip">DC</code>, <code class="code-chip">DA</code>, <code class="code-chip">CL</code>, dll).</td>
                </tr>
                <tr>
                  <td><code class="code-chip">grade=</code> / <code class="code-chip">min_grade=</code></td>
                  <td><code class="code-chip">SS</code>, <code class="code-chip">S</code>, <code class="code-chip">A</code>, <code class="code-chip">B</code>, <code class="code-chip">C</code>, <code class="code-chip">D</code>, <code class="code-chip">F</code></td>
                  <td>Filter grade tepat atau batas minimal grade.</td>
                </tr>
                <tr>
                  <td><code class="code-chip">sort=</code></td>
                  <td><code class="code-chip">recent</code>, <code class="code-chip">pp</code>, <code class="code-chip">acc</code>, <code class="code-chip">sr</code>, <code class="code-chip">combo</code>, <code class="code-chip">score</code>, <code class="code-chip">miss</code></td>
                  <td>Mengurutkan seluruh skor yang cocok sebelum memotong ke jumlah tampilan.</td>
                </tr>
                <tr>
                  <td><code class="code-chip">mode=</code></td>
                  <td><code class="code-chip">osu</code>, <code class="code-chip">taiko</code>, <code class="code-chip">fruits</code>/<code class="code-chip">catch</code>, <code class="code-chip">mania</code></td>
                  <td>Memilih mode permainan osu!.</td>
                </tr>
              </tbody>
            </table>
          </div>
          <div class="space-y-2.5">
            ${codeBlock(';rl 10 pass +HDDT sort=pp', 'id')}
            ${codeBlock(';rl mrekk 5 fc ranked mods=HDHR! sort=acc', 'id')}
          </div>
        `
      },
      {
        id: 'leaderboards',
        toc: '5. Leaderboard (;lb / ;slb)',
        title: 'Leaderboard Beatmap & Server',
        badge: 'Kompetitif',
        body: `
          <p class="text-slate-300 text-sm leading-relaxed mb-4">
            Columbina menyediakan tiga tampilan leaderboard yang saling terhubung melalui tombol interaktif:
          </p>
          <div class="grid grid-cols-1 md:grid-cols-3 gap-4 mb-5">
            <div class="p-4 rounded-2xl bg-slate-900/60 border border-white/10 space-y-1.5">
              <h4 class="font-bold text-white text-sm">Global Beatmap (<code class="code-chip">;lb</code>)</h4>
              <p class="text-xs text-slate-400 leading-relaxed">Menampilkan Top 50 skor global dengan skor terbaik pribadi kamu dipin di footer kartu.</p>
            </div>
            <div class="p-4 rounded-2xl bg-slate-900/60 border border-white/10 space-y-1.5">
              <h4 class="font-bold text-white text-sm">Server Beatmap (<code class="code-chip">;slb</code>)</h4>
              <p class="text-xs text-slate-400 leading-relaxed">Membandingkan skor terbaik seluruh member server Discord yang sudah terhubung pada beatmap tersebut.</p>
            </div>
            <div class="p-4 rounded-2xl bg-slate-900/60 border border-white/10 space-y-1.5">
              <h4 class="font-bold text-white text-sm">Server PP (<code class="code-chip">;servertop</code>)</h4>
              <p class="text-xs text-slate-400 leading-relaxed">Mengurutkan semua pemain terhubung di server berdasarkan Total PP, Akurasi, Play Count, atau Waktu Main.</p>
            </div>
          </div>
          <ul class="text-xs text-slate-300 space-y-1.5 list-disc list-inside mb-4 leading-relaxed">
            <li>Untuk <code class="code-chip">;lb</code> dan <code class="code-chip">;slb</code>, sertakan tautan/ID beatmap atau <strong>balas langsung</strong> pesan kartu/skor yang memuat beatmap.</li>
            <li>Skor dari osu!stable otomatis menampilkan badge <code class="code-chip">+CL</code> dan dinormalisasi menggunakan standar skor Lazer agar adil saat dibandingkan.</li>
            <li>Mendukung filter <code class="code-chip">+MODS</code>, <code class="code-chip">+NM</code>, <code class="code-chip">mods=HDHR!</code>, <code class="code-chip">fc</code>, <code class="code-chip">sort=score|pp|acc|combo|miss</code>, serta tombol pindah halaman & Global ↔ Server.</li>
          </ul>
          <div class="space-y-2.5">
            ${codeBlock(';lb 129891 +HDHR sort=pp', 'id')}
            ${codeBlock(';slb +NM fc', 'id')}
            ${codeBlock(';servertop sort=acc mania', 'id')}
          </div>
        `
      },
      {
        id: 'compare-versus',
        toc: '6. Compare & Versus',
        title: 'Smart Reply Compare (;c) & Duel 1v1 (;vs)',
        badge: 'Interaktif',
        body: `
          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div class="p-5 rounded-2xl bg-slate-900/60 border border-white/10 space-y-3">
              <h4 class="font-bold text-white text-sm">Smart Reply Compare (<code class="code-chip">;c</code>)</h4>
              <p class="text-xs text-slate-300 leading-relaxed">
                Balas pesan kartu skor dari <strong>Columbina</strong>, <strong>Bathbot</strong>, atau <strong>owo</strong>, lalu ketik <code class="code-chip">;c</code> (atau <code class="code-chip">;c NamaPemain</code>). Bot mendeteksi ID beatmap dari tombol, embed, maupun isi pesan (hingga 3 tingkat rantai balasan) lalu menampilkan skor terbaik pemain di map tersebut.
              </p>
              ${codeBlock(';c\n;c BTMC https://osu.ppy.sh/b/129891', 'id')}
            </div>

            <div class="p-5 rounded-2xl bg-slate-900/60 border border-white/10 space-y-3">
              <h4 class="font-bold text-white text-sm">Duel 1v1 (<code class="code-chip">;vs</code> / <code class="code-chip">/versus</code>)</h4>
              <p class="text-xs text-slate-300 leading-relaxed">
                Tantang pemain lain dalam perbandingan profil 7 metrik atau duel pada beatmap tertentu. Nama dengan spasi didukung memakai tanda kutip atau pemisah <code class="code-chip">vs</code>.
              </p>
              ${codeBlock(';vs mrekk\n;vs "The Poon" WhiteCat\n;vs The Poon vs mrekk https://osu.ppy.sh/b/129891', 'id')}
            </div>
          </div>
        `
      },
      {
        id: 'scoring-mods',
        toc: '7. Skor, SR & Mod',
        title: 'Model Skor osu! API v2, Lazer & Star Rating',
        badge: 'Teknis',
        body: `
          <ul class="text-sm text-slate-300 space-y-2.5 list-disc list-inside leading-relaxed">
            <li><strong>Deteksi Client Stable vs Lazer:</strong> Skor osu!stable yang datang dengan mod Classic (<code class="code-chip">CL</code>) dari API v2 tetap dikenali sebagai <em>stable</em> secara akurat, sedangkan skor dengan <code class="code-chip">build_id</code> atau mod khusus Lazer dihitung dengan aturan Lazer.</li>
            <li><strong>Star Rating Mod & Custom Clock-Rate:</strong> Menggunakan <code class="code-chip">rosu-pp-js</code> untuk menghitung PP, If-FC PP, serta Star Rating penuh untuk skor yang gagal dan skor Lazer dengan kecepatan kustom (<code class="code-chip">DT</code> speed_change) atau <code class="code-chip">DA</code>.</li>
            <li><strong>Dukungan Mod Lengkap:</strong> Mendukung mod klasik maupun Lazer termasuk <code class="code-chip">CL</code>, <code class="code-chip">DA</code>, <code class="code-chip">DC</code> (Daycore), <code class="code-chip">TP</code>, <code class="code-chip">CN</code>, <code class="code-chip">BL</code>, <code class="code-chip">TC</code>, dan lainnya.</li>
            <li><strong>Progres Fail Realistis:</strong> Skor dengan <code class="code-chip">passed: false</code> menampilkan persentase progres lagu saat gagal dan menyembunyikan nilai PP penuh yang menyesatkan.</li>
          </ul>
        `
      },
      {
        id: 'faq',
        toc: '8. FAQ & Solusi',
        title: 'Pemecahan Masalah & FAQ',
        badge: 'Bantuan',
        body: `
          <div class="space-y-3">
            <div class="p-4 rounded-2xl bg-slate-900/60 border border-white/10">
              <h4 class="font-bold text-white text-sm mb-1">Mengapa <code>/track setup</code> menampilkan pesan "Permission Update Required"?</h4>
              <p class="text-xs text-slate-300 leading-relaxed">Bot membutuhkan izin Thread (<code class="code-chip">Create Public Threads</code>, <code class="code-chip">Create Private Threads</code>, <code class="code-chip">Send Messages in Threads</code>, <code class="code-chip">Manage Threads</code>) di kanal target. Klik tombol <em>Re-authorize Bot</em> pada embed peringatan atau perbarui izin peran bot di pengaturan kanal.</p>
            </div>
            <div class="p-4 rounded-2xl bg-slate-900/60 border border-white/10">
              <h4 class="font-bold text-white text-sm mb-1">Mengapa teman saya tidak muncul di <code>;slb</code> atau <code>;servertop</code>?</h4>
              <p class="text-xs text-slate-300 leading-relaxed">Hanya member server yang sudah menjalankan <code class="code-chip">;link</code> atau <code class="code-chip">/link</code> yang masuk ke daftar leaderboard server Discord.</p>
            </div>
            <div class="p-4 rounded-2xl bg-slate-900/60 border border-white/10">
              <h4 class="font-bold text-white text-sm mb-1">Mengapa saya diminta menautkan akun padahal sudah pernah menjalankan <code>/language</code>?</h4>
              <p class="text-xs text-slate-300 leading-relaxed">Pengaturan bahasa disimpan terpisah dari akun osu!. Jalankan <code class="code-chip">;link NamaOsuKamu</code> untuk menautkan profil osu! kamu.</p>
            </div>
            <div class="p-4 rounded-2xl bg-slate-900/60 border border-white/10">
              <h4 class="font-bold text-white text-sm mb-1">Bagaimana cara mengganti thread <code>/track</code> dari Publik ke Privat?</h4>
              <p class="text-xs text-slate-300 leading-relaxed">Hentikan sesi aktif terlebih dahulu, lalu tekan tombol <strong>Thread Settings</strong> di kanal pusat. Karena Discord tidak mendukung konversi langsung antara thread Publik dan Privat, bot akan meminta konfirmasi untuk membuat ulang thread dengan visibilitas baru pada sesi berikutnya.</p>
            </div>
          </div>
        `
      }
    ];
  }

  return [
    {
      id: 'getting-started',
      toc: '1. Getting Started',
      title: 'Getting Started & Permissions',
      badge: 'Setup',
      body: `
        <p class="text-slate-300 text-sm leading-relaxed">
          <strong>Columbina Bot</strong> is an osu! Discord companion that renders frosted-glass score cards, portrait profile dashboards with skill breakdowns, 1v1 versus duels, global & server leaderboards, and live gameplay session tracking threads.
        </p>
        <div class="grid grid-cols-1 md:grid-cols-3 gap-4 mt-5">
          <div class="p-4 rounded-2xl bg-slate-900/60 border border-white/10 space-y-2">
            <div class="text-xs font-bold text-rose-300 uppercase tracking-wider">Step 1</div>
            <h4 class="font-bold text-white text-sm">Invite the Bot</h4>
            <p class="text-xs text-slate-400 leading-relaxed">Use the official invite link with recommended permissions (including Thread permissions for <code class="code-chip">/track</code>).</p>
            <a href="${INVITE_URL}" target="_blank" rel="noreferrer" class="inline-block mt-1 px-3 py-1.5 rounded-lg bg-rose-500 hover:bg-rose-400 text-white text-xs font-bold transition-colors">Add to Discord</a>
          </div>
          <div class="p-4 rounded-2xl bg-slate-900/60 border border-white/10 space-y-2">
            <div class="text-xs font-bold text-purple-300 uppercase tracking-wider">Step 2</div>
            <h4 class="font-bold text-white text-sm">Link Your osu! Account</h4>
            <p class="text-xs text-slate-400 leading-relaxed">Link once so commands like <code class="code-chip">;r</code>, <code class="code-chip">;m</code>, <code class="code-chip">;c</code>, and <code class="code-chip">/track</code> automatically know your profile.</p>
            ${codeBlock(';link YourOsuUsername', 'en')}
          </div>
          <div class="p-4 rounded-2xl bg-slate-900/60 border border-white/10 space-y-2">
            <div class="text-xs font-bold text-sky-300 uppercase tracking-wider">Step 3</div>
            <h4 class="font-bold text-white text-sm">Choose Language (Optional)</h4>
            <p class="text-xs text-slate-400 leading-relaxed">English is enabled by default. Each user can switch between English and Bahasa Indonesia anytime.</p>
            ${codeBlock(';lang en', 'en')}
          </div>
        </div>

        <div class="mt-5 p-4 rounded-2xl bg-amber-500/10 border border-amber-500/25 text-xs text-amber-200 space-y-1.5">
          <div class="font-bold text-amber-300">Required Discord Permissions (Permissions: 395137371200)</div>
          <p class="text-amber-100/90 leading-relaxed">
            <code class="code-chip">View Channel</code>, <code class="code-chip">Send Messages</code>, <code class="code-chip">Embed Links</code>, <code class="code-chip">Attach Files</code>, <code class="code-chip">Read Message History</code>, plus Thread permissions (<code class="code-chip">Create Public Threads</code>, <code class="code-chip">Create Private Threads</code>, <code class="code-chip">Send Messages in Threads</code>, <code class="code-chip">Manage Threads</code>) for <code class="code-chip">/track</code>.
          </p>
        </div>
      `
    },
    {
      id: 'commands-reference',
      toc: '2. Commands Reference',
      title: 'Prefix (;) & Slash (/) Commands Reference',
      badge: 'Reference',
      body: `
        <p class="text-slate-300 text-sm leading-relaxed mb-4">
          Columbina supports fast prefix commands starting with <code class="code-chip">;</code> alongside native Discord slash commands (<code class="code-chip">/</code>). Omitting the player argument defaults to your linked osu! account.
        </p>
        <div class="overflow-x-auto rounded-2xl border border-white/10 bg-slate-900/40">
          <table class="w-full doc-table">
            <thead>
              <tr>
                <th>Prefix & Aliases</th>
                <th>Slash</th>
                <th>Description</th>
                <th>Example</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><code class="code-chip">;m</code> <span class="text-xs text-slate-400">(;mini, ;miniscore, ;miniscorecard)</span></td>
                <td><code class="code-chip">/miniscorecard</code></td>
                <td>Compact stream-ready mini score card (recent play, top rank 1–100, score URL, or numeric score/user ID).</td>
                <td><code class="code-chip">;m mrekk 1</code></td>
              </tr>
              <tr>
                <td><code class="code-chip">;r</code> <span class="text-xs text-slate-400">(;rs, ;recent)</span></td>
                <td><code class="code-chip">/recent</code></td>
                <td>Full detailed score card for the player's latest play, including exact fail progress %.</td>
                <td><code class="code-chip">;r RyuK</code></td>
              </tr>
              <tr>
                <td><code class="code-chip">;rl</code> <span class="text-xs text-slate-400">(;rslist, ;recentlist)</span></td>
                <td><code class="code-chip">/recentlist</code></td>
                <td>Up to 15 recent plays with mod, FC, choke, grade, ranked status filters, and custom sorting.</td>
                <td><code class="code-chip">;rl 10 pass +HDDT sort=pp</code></td>
              </tr>
              <tr>
                <td><code class="code-chip">;t</code> <span class="text-xs text-slate-400">(;top)</span></td>
                <td><code class="code-chip">/top</code></td>
                <td>Player's top PP plays list card (1–10 plays, default 10).</td>
                <td><code class="code-chip">;t BTMC 5</code></td>
              </tr>
              <tr>
                <td><code class="code-chip">;s</code> <span class="text-xs text-slate-400">(;sc, ;score, ;scorecard)</span></td>
                <td><code class="code-chip">/scorecard</code></td>
                <td>Full score card for a specific osu! score URL or score ID.</td>
                <td><code class="code-chip">;s https://osu.ppy.sh/scores/7265198407</code></td>
              </tr>
              <tr>
                <td><code class="code-chip">;c</code> <span class="text-xs text-slate-400">(;compare)</span></td>
                <td><code class="code-chip">/compare</code></td>
                <td>Check your personal best on a beatmap URL/ID or by replying to another bot's score message.</td>
                <td><code class="code-chip">;c</code> <span class="text-xs text-slate-400">(reply to score)</span></td>
              </tr>
              <tr>
                <td><code class="code-chip">;p</code> <span class="text-xs text-slate-400">(;profile)</span></td>
                <td><code class="code-chip">/profile</code></td>
                <td>Portrait profile dashboard (900×920) with Bancho stats & Aim/Speed/Acc skill breakdown.</td>
                <td><code class="code-chip">;p BTMC</code></td>
              </tr>
              <tr>
                <td><code class="code-chip">;vs</code> <span class="text-xs text-slate-400">(;versus)</span></td>
                <td><code class="code-chip">/versus</code></td>
                <td>1v1 head-to-head showdown (7-metric profile duel or single-beatmap comparison).</td>
                <td><code class="code-chip">;vs "The Poon" mrekk</code></td>
              </tr>
              <tr>
                <td><code class="code-chip">;lb</code> <span class="text-xs text-slate-400">(;glb, ;leaderboard)</span></td>
                <td><code class="code-chip">/leaderboard</code></td>
                <td>Global Beatmap Leaderboard (Top 50) with your Personal Best pinned & Global ↔ Server toggle.</td>
                <td><code class="code-chip">;lb 129891 +HDHR</code></td>
              </tr>
              <tr>
                <td><code class="code-chip">;slb</code> <span class="text-xs text-slate-400">(;serverlb)</span></td>
                <td><code class="code-chip">/leaderboard scope:server</code></td>
                <td>Discord Server Beatmap Leaderboard comparing linked members on a map.</td>
                <td><code class="code-chip">;slb +HDDT sort=pp</code></td>
              </tr>
              <tr>
                <td><code class="code-chip">;servertop</code> <span class="text-xs text-slate-400">(;stop, ;slb pp)</span></td>
                <td><code class="code-chip">/servertop</code></td>
                <td>Overall Discord Server PP Leaderboard ranking all linked members.</td>
                <td><code class="code-chip">;servertop mania</code></td>
              </tr>
              <tr>
                <td><code class="code-chip">;b</code> <span class="text-xs text-slate-400">(;bm, ;map, ;beatmap)</span></td>
                <td><code class="code-chip">/beatmap</code>, <code class="code-chip">/showcase</code></td>
                <td>Beatmap specifications card with automatic modded AR/OD/CS/HP/BPM & Star Rating calculation.</td>
                <td><code class="code-chip">;b 129891 +HDHR</code></td>
              </tr>
              <tr>
                <td><code class="code-chip">;track</code> <span class="text-xs text-slate-400">(hint)</span></td>
                <td><code class="code-chip">/track setup|remove|status</code></td>
                <td>Configure and monitor the Live Gameplay Session Thread hub channel.</td>
                <td><code class="code-chip">/track setup #live-osu</code></td>
              </tr>
              <tr>
                <td><code class="code-chip">;link</code> / <code class="code-chip">;unlink</code></td>
                <td><code class="code-chip">/link</code>, <code class="code-chip">/unlink</code></td>
                <td>Link or unlink your osu! username with your Discord account.</td>
                <td><code class="code-chip">;link YourName</code></td>
              </tr>
              <tr>
                <td><code class="code-chip">;help</code>, <code class="code-chip">;about</code></td>
                <td><code class="code-chip">/help</code>, <code class="code-chip">/about</code>, <code class="code-chip">/language</code>, <code class="code-chip">/github</code></td>
                <td>Interactive help embeds (<code class="code-chip">;lb help</code>, <code class="code-chip">;rl help</code>), bot info, and language settings.</td>
                <td><code class="code-chip">;help</code></td>
              </tr>
              <tr>
                <td><code class="code-chip">;lang</code> <span class="text-xs text-slate-400">(;language)</span></td>
                <td><code class="code-chip">/language</code></td>
                <td>Change the bot language. <code class="code-chip">;lang en</code> / <code class="code-chip">;lang id</code> switch right away; plain <code class="code-chip">;lang</code> shows the picker buttons.</td>
                <td><code class="code-chip">;lang en</code></td>
              </tr>
            </tbody>
          </table>
        </div>
      `
    },
    {
      id: 'live-tracker',
      toc: '3. Live Tracker (/track)',
      title: 'Live Gameplay Session Tracker (/track)',
      badge: 'v1.7.2',
      body: `
        <p class="text-slate-300 text-sm leading-relaxed">
          <code class="code-chip">/track</code> lets server admins set up one dedicated <strong>Live Session Hub Channel</strong>. Players click a preset button to start tracking in their own thread—new plays are posted automatically in real time, followed by a frosted-glass <strong>Session Summary Card</strong> when finished.
        </p>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-4 mt-5">
          <div class="p-5 rounded-2xl bg-slate-900/60 border border-white/10 space-y-2.5">
            <h4 class="font-bold text-white text-sm">For Server Admins & Moderators</h4>
            <ul class="text-xs text-slate-300 space-y-2 list-disc list-inside leading-relaxed">
              <li>Run <code class="code-chip">/track setup [channel]</code> to post the Control Panel embed (requires <code class="code-chip">Manage Channels</code>).</li>
              <li>Run <code class="code-chip">/track status</code> to inspect the configured hub and active sessions (up to 5 concurrent sessions per server).</li>
              <li>Run <code class="code-chip">/track remove</code> to disable the hub and cleanly end any active sessions.</li>
              <li>Discord's automatic <em>"started a thread"</em> system notices in the hub channel are auto-deleted to keep the hub clean.</li>
            </ul>
          </div>

          <div class="p-5 rounded-2xl bg-slate-900/60 border border-white/10 space-y-2.5">
            <h4 class="font-bold text-white text-sm">For Players</h4>
            <ul class="text-xs text-slate-300 space-y-2 list-disc list-inside leading-relaxed">
              <li>Pick a preset on the hub panel: <strong>5 Plays</strong>, <strong>10 Plays</strong>, <strong>10 Min</strong>, or <strong>30 Min</strong>.</li>
              <li><strong>One Persistent Thread per User</strong>: named strictly after your osu! username and automatically resumed on future sessions.</li>
              <li><strong>Thread Settings</strong>: switch between <strong>Public / Private</strong> visibility, invite specific friends to a private thread, or delete your thread (with a confirmation pop-up).</li>
              <li><strong>Live Score & Completion Pings (v1.7.2)</strong>: automatically mentions you whenever a new play appears and when the session ends.</li>
              <li><strong>In-Thread Controls</strong>: toggle card style (<em>Mini</em> / <em>Full</em>), toggle <em>Include Fails</em>, or stop the session manually at any time.</li>
            </ul>
          </div>
        </div>

        <div class="mt-4 p-4 rounded-2xl bg-slate-900/50 border border-white/10 text-xs text-slate-300 leading-relaxed">
          <strong>AFK Timeout:</strong> Play-count sessions automatically end after 30 minutes of inactivity, post the completion summary, and archive the thread until your next session.
        </div>
      `
    },
    {
      id: 'recentlist-filters',
      toc: '4. Recent List Filters',
      title: 'Recent List Filters (;rl / /recentlist)',
      badge: 'Filters',
      body: `
        <p class="text-slate-300 text-sm leading-relaxed mb-4">
          <code class="code-chip">;rl</code> fetches up to 100 recent plays from Bancho, filters and sorts across the full pool, and renders the top 1–15 matching plays into one card.
        </p>
        <div class="overflow-x-auto rounded-2xl border border-white/10 bg-slate-900/40 mb-4">
          <table class="w-full doc-table">
            <thead>
              <tr>
                <th>Option / Keyword</th>
                <th>Accepted Values</th>
                <th>Behavior</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><code class="code-chip">pass</code> / <code class="code-chip">fail</code></td>
                <td>flag or <code class="code-chip">pass=true/false</code></td>
                <td>Include only passed plays or only failed plays.</td>
              </tr>
              <tr>
                <td><code class="code-chip">fc</code> / <code class="code-chip">choke</code></td>
                <td>flag or <code class="code-chip">fc=true</code></td>
                <td>Filter for Full Combos or near-FC chokes (≤ 2 misses / sliderbreaks).</td>
              </tr>
              <tr>
                <td><code class="code-chip">ranked</code> / <code class="code-chip">status=</code></td>
                <td><code class="code-chip">ranked</code>, <code class="code-chip">approved</code>, <code class="code-chip">loved</code>, <code class="code-chip">qualified</code>, <code class="code-chip">unranked</code></td>
                <td>Filter by beatmap leaderboard status.</td>
              </tr>
              <tr>
                <td><code class="code-chip">+MODS</code> / <code class="code-chip">mods=</code></td>
                <td><code class="code-chip">+HDDT</code>, <code class="code-chip">+NM</code>, <code class="code-chip">mods=HDHR!</code>, <code class="code-chip">+DC</code></td>
                <td>Append <code class="code-chip">!</code> for exact mod match. Supports <code class="code-chip">NM</code>/<code class="code-chip">NOMOD</code> and Lazer mods (<code class="code-chip">DC</code>, <code class="code-chip">DA</code>, <code class="code-chip">CL</code>, etc.).</td>
              </tr>
              <tr>
                <td><code class="code-chip">grade=</code> / <code class="code-chip">min_grade=</code></td>
                <td><code class="code-chip">SS</code>, <code class="code-chip">S</code>, <code class="code-chip">A</code>, <code class="code-chip">B</code>, <code class="code-chip">C</code>, <code class="code-chip">D</code>, <code class="code-chip">F</code></td>
                <td>Match an exact grade or minimum grade threshold.</td>
              </tr>
              <tr>
                <td><code class="code-chip">sort=</code></td>
                <td><code class="code-chip">recent</code>, <code class="code-chip">pp</code>, <code class="code-chip">acc</code>, <code class="code-chip">sr</code>, <code class="code-chip">combo</code>, <code class="code-chip">score</code>, <code class="code-chip">miss</code></td>
                <td>Sort across all matching plays before slicing to the displayed count.</td>
              </tr>
              <tr>
                <td><code class="code-chip">mode=</code></td>
                <td><code class="code-chip">osu</code>, <code class="code-chip">taiko</code>, <code class="code-chip">fruits</code>/<code class="code-chip">catch</code>, <code class="code-chip">mania</code></td>
                <td>Target a specific osu! ruleset.</td>
              </tr>
            </tbody>
          </table>
        </div>
        <div class="space-y-2.5">
          ${codeBlock(';rl 10 pass +HDDT sort=pp', 'en')}
          ${codeBlock(';rl mrekk 5 fc ranked mods=HDHR! sort=acc', 'en')}
        </div>
      `
    },
    {
      id: 'leaderboards',
      toc: '5. Leaderboards',
      title: 'Beatmap & Server Leaderboards',
      badge: 'Competitive',
      body: `
        <p class="text-slate-300 text-sm leading-relaxed mb-4">
          Columbina offers three leaderboard views with interactive pagination and scope-switching buttons:
        </p>
        <div class="grid grid-cols-1 md:grid-cols-3 gap-4 mb-5">
          <div class="p-4 rounded-2xl bg-slate-900/60 border border-white/10 space-y-1.5">
            <h4 class="font-bold text-white text-sm">Global Beatmap (<code class="code-chip">;lb</code>)</h4>
            <p class="text-xs text-slate-400 leading-relaxed">Top 50 global scores on a beatmap with your Personal Best pinned at the bottom.</p>
          </div>
          <div class="p-4 rounded-2xl bg-slate-900/60 border border-white/10 space-y-1.5">
            <h4 class="font-bold text-white text-sm">Server Beatmap (<code class="code-chip">;slb</code>)</h4>
            <p class="text-xs text-slate-400 leading-relaxed">Compares linked members of your Discord server on the target beatmap.</p>
          </div>
          <div class="p-4 rounded-2xl bg-slate-900/60 border border-white/10 space-y-1.5">
            <h4 class="font-bold text-white text-sm">Server PP (<code class="code-chip">;servertop</code>)</h4>
            <p class="text-xs text-slate-400 leading-relaxed">Ranks all linked server members by Total PP, Accuracy, Play Count, or Play Time.</p>
          </div>
        </div>
        <ul class="text-xs text-slate-300 space-y-1.5 list-disc list-inside mb-4 leading-relaxed">
          <li>For <code class="code-chip">;lb</code> and <code class="code-chip">;slb</code>, pass a beatmap URL/ID or <strong>reply directly</strong> to a score/beatmap card.</li>
          <li>osu!stable scores automatically display a <code class="code-chip">+CL</code> pill and use Lazer standardized scoring for fair comparisons.</li>
          <li>Supports <code class="code-chip">+MODS</code>, <code class="code-chip">+NM</code>, <code class="code-chip">mods=HDHR!</code>, <code class="code-chip">fc</code>, <code class="code-chip">sort=score|pp|acc|combo|miss</code>, pagination buttons, and Global ↔ Server switching.</li>
        </ul>
        <div class="space-y-2.5">
          ${codeBlock(';lb 129891 +HDHR sort=pp', 'en')}
          ${codeBlock(';slb +NM fc', 'en')}
          ${codeBlock(';servertop sort=acc mania', 'en')}
        </div>
      `
    },
    {
      id: 'compare-versus',
      toc: '6. Compare & Versus',
      title: 'Smart Reply Compare (;c) & 1v1 Versus (;vs)',
      badge: 'Interactive',
      body: `
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div class="p-5 rounded-2xl bg-slate-900/60 border border-white/10 space-y-3">
            <h4 class="font-bold text-white text-sm">Smart Reply Compare (<code class="code-chip">;c</code>)</h4>
            <p class="text-xs text-slate-300 leading-relaxed">
              Reply to any score message from <strong>Columbina</strong>, <strong>Bathbot</strong>, or <strong>owo</strong> and type <code class="code-chip">;c</code> (or <code class="code-chip">;c Username</code>). The bot extracts the beatmap ID from buttons, embeds, or message links (up to 3 reply levels deep) and shows the player's best score on that map.
            </p>
            ${codeBlock(';c\n;c BTMC https://osu.ppy.sh/b/129891', 'en')}
          </div>

          <div class="p-5 rounded-2xl bg-slate-900/60 border border-white/10 space-y-3">
            <h4 class="font-bold text-white text-sm">1v1 Showdowns (<code class="code-chip">;vs</code> / <code class="code-chip">/versus</code>)</h4>
            <p class="text-xs text-slate-300 leading-relaxed">
              Compare two players across 7 Bancho profile metrics or head-to-head on a single beatmap. Usernames with spaces are supported using quotes or an explicit <code class="code-chip">vs</code> separator.
            </p>
            ${codeBlock(';vs mrekk\n;vs "The Poon" WhiteCat\n;vs The Poon vs mrekk https://osu.ppy.sh/b/129891', 'en')}
          </div>
        </div>
      `
    },
    {
      id: 'scoring-mods',
      toc: '7. Scoring, SR & Mods',
      title: 'osu! API v2, Lazer Scoring & Star Rating',
      badge: 'Technical',
      body: `
        <ul class="text-sm text-slate-300 space-y-2.5 list-disc list-inside leading-relaxed">
          <li><strong>Stable vs. Lazer Detection:</strong> osu!stable plays returned with Bancho's Classic (<code class="code-chip">CL</code>) mod under API v2 are accurately classified as <em>stable</em>, while plays with a Lazer <code class="code-chip">build_id</code> or Lazer-only mods use Lazer modeling.</li>
          <li><strong>Modded & Custom Clock-Rate Star Ratings:</strong> Powered by <code class="code-chip">rosu-pp-js</code> to compute live PP, If-FC PP, full-map modded Star Rating on failed plays, and accurate difficulty for Lazer custom <code class="code-chip">DT</code> speed_change or <code class="code-chip">DA</code> settings.</li>
          <li><strong>Expanded Mod Support:</strong> Supports classic and Lazer mods including <code class="code-chip">CL</code>, <code class="code-chip">DA</code>, <code class="code-chip">DC</code> (Daycore), <code class="code-chip">TP</code>, <code class="code-chip">CN</code>, <code class="code-chip">BL</code>, <code class="code-chip">TC</code>, and more.</li>
          <li><strong>Real Fail Progress:</strong> Plays with <code class="code-chip">passed: false</code> show exact completion percentage at the point of failure without misleading full-map PP values.</li>
        </ul>
      `
    },
    {
      id: 'faq',
      toc: '8. Troubleshooting & FAQ',
      title: 'Troubleshooting & FAQ',
      badge: 'Help',
      body: `
        <div class="space-y-3">
          <div class="p-4 rounded-2xl bg-slate-900/60 border border-white/10">
            <h4 class="font-bold text-white text-sm mb-1">Why does <code>/track setup</code> show "Permission Update Required"?</h4>
            <p class="text-xs text-slate-300 leading-relaxed">The bot needs Thread permissions (<code class="code-chip">Create Public Threads</code>, <code class="code-chip">Create Private Threads</code>, <code class="code-chip">Send Messages in Threads</code>, <code class="code-chip">Manage Threads</code>) in the target channel. Click the <em>Re-authorize Bot</em> button in the prompt or update the bot's channel permissions.</p>
          </div>
          <div class="p-4 rounded-2xl bg-slate-900/60 border border-white/10">
            <h4 class="font-bold text-white text-sm mb-1">Why isn't my friend showing up on <code>;slb</code> or <code>;servertop</code>?</h4>
            <p class="text-xs text-slate-300 leading-relaxed">Only Discord members who have linked their osu! account via <code class="code-chip">;link</code> or <code class="code-chip">/link</code> appear on server leaderboards.</p>
          </div>
          <div class="p-4 rounded-2xl bg-slate-900/60 border border-white/10">
            <h4 class="font-bold text-white text-sm mb-1">Why does the bot say I'm not linked even after running <code>/language</code>?</h4>
            <p class="text-xs text-slate-300 leading-relaxed">Language preference is stored independently from your osu! account. Run <code class="code-chip">;link YourUsername</code> to link your profile.</p>
          </div>
          <div class="p-4 rounded-2xl bg-slate-900/60 border border-white/10">
            <h4 class="font-bold text-white text-sm mb-1">How do I switch my <code>/track</code> thread between Public and Private?</h4>
            <p class="text-xs text-slate-300 leading-relaxed">Stop any active session first, then click <strong>Thread Settings</strong> in the hub channel. Because Discord does not allow converting an existing thread between Public and Private, the bot will ask to confirm recreating your thread with the new visibility on your next session.</p>
          </div>
        </div>
      `
    }
  ];
}

let currentLang = localStorage.getItem('columbina_web_lang') === 'id' ? 'id' : 'en';
let searchQuery = '';

function copyDocCode(btn, text) {
  navigator.clipboard.writeText(text).then(() => {
    const ui = DOCS_UI[currentLang];
    btn.textContent = ui.copiedLabel;
    btn.classList.add('text-emerald-300', 'border-emerald-500/40');
    setTimeout(() => {
      btn.textContent = ui.copyLabel;
      btn.classList.remove('text-emerald-300', 'border-emerald-500/40');
    }, 1400);
  }).catch(() => {});
}

function renderDocs() {
  const ui = DOCS_UI[currentLang];
  document.documentElement.lang = currentLang;

  const setText = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
  const setHtml = (id, val) => { const el = document.getElementById(id); if (el) el.innerHTML = val; };

  setText('brand-subtitle', ui.brandSubtitle);
  setText('nav-home', ui.navHome);
  setText('nav-showcase', ui.navShowcase);
  setText('nav-docs', ui.navDocs);
  setText('nav-invite', ui.navInvite);
  setText('mob-home', ui.navHome);
  setText('mob-showcase', ui.navShowcase);
  setText('mob-docs', ui.mobDocs);
  setText('mob-invite', ui.navInvite);
  setText('toc-heading', ui.tocHeading);
  setText('sidebar-version-label', ui.sidebarVersionLabel);
  setHtml('sidebar-hint', ui.sidebarHint);
  setText('footer-home', ui.footerHome);
  setText('footer-invite', ui.footerInvite);

  const searchInput = document.getElementById('docs-search');
  if (searchInput) searchInput.placeholder = ui.searchPlaceholder;

  document.querySelectorAll('.lang-toggle-btn').forEach(btn => {
    if (btn.getAttribute('data-lang') === currentLang) {
      btn.classList.add('bg-rose-500/20', 'text-rose-300', 'border-rose-500/40');
      btn.classList.remove('text-slate-400', 'border-transparent');
    } else {
      btn.classList.remove('bg-rose-500/20', 'text-rose-300', 'border-rose-500/40');
      btn.classList.add('text-slate-400', 'border-transparent');
    }
  });

  const sections = getSections(currentLang);
  const q = searchQuery.trim().toLowerCase();
  const filtered = q
    ? sections.filter(s => (s.title + ' ' + s.toc + ' ' + s.body.replace(/<[^>]+>/g, ' ')).toLowerCase().includes(q))
    : sections;

  const tocEl = document.getElementById('docs-toc');
  if (tocEl) {
    tocEl.innerHTML = filtered.map((s, idx) => `
      <a href="#${s.id}" data-toc-id="${s.id}" class="toc-link ${idx === 0 ? 'active' : ''} block px-3 py-2 rounded-xl border border-transparent text-slate-300 hover:text-white hover:bg-white/5 transition-all text-xs font-medium">
        ${s.toc}
      </a>
    `).join('');
  }

  const mainEl = document.getElementById('docs-content');
  if (!mainEl) return;

  if (filtered.length === 0) {
    mainEl.innerHTML = `
      <div class="glass-panel rounded-3xl p-12 text-center text-slate-400">
        <p class="text-sm font-medium">${ui.noSearchMatches}</p>
      </div>
    `;
    return;
  }

  mainEl.innerHTML = filtered.map(s => `
    <section id="${s.id}" class="doc-section glass-panel rounded-3xl p-6 sm:p-8 border border-white/10 space-y-4">
      <div class="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
        <h2 class="text-xl sm:text-2xl font-extrabold text-white tracking-tight">${s.title}</h2>
        <span class="px-2.5 py-1 text-[11px] font-bold rounded-full bg-rose-500/15 text-rose-300 border border-rose-500/30">${s.badge}</span>
      </div>
      <div>${s.body}</div>
    </section>
  `).join('');

  observeActiveSections();
}

let sectionObserver = null;
function observeActiveSections() {
  if (sectionObserver) sectionObserver.disconnect();
  const sectionEls = document.querySelectorAll('.doc-section');
  if (!sectionEls.length || typeof IntersectionObserver === 'undefined') return;

  sectionObserver = new IntersectionObserver((entries) => {
    const visible = entries.filter(e => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
    if (!visible.length) return;
    const activeId = visible[0].target.id;
    document.querySelectorAll('.toc-link').forEach(link => {
      link.classList.toggle('active', link.getAttribute('data-toc-id') === activeId);
    });
  }, { rootMargin: '-96px 0px -65% 0px', threshold: 0.05 });

  sectionEls.forEach(el => sectionObserver.observe(el));
}

document.addEventListener('DOMContentLoaded', () => {
  renderDocs();

  document.querySelectorAll('.lang-toggle-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const lang = btn.getAttribute('data-lang');
      if (lang === 'en' || lang === 'id') {
        currentLang = lang;
        localStorage.setItem('columbina_web_lang', lang);
        renderDocs();
      }
    });
  });

  const searchInput = document.getElementById('docs-search');
  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      searchQuery = e.target.value;
      renderDocs();
    });
  }

  const mobileBtn = document.getElementById('mobile-menu-btn');
  const mobileMenu = document.getElementById('mobile-menu');
  if (mobileBtn && mobileMenu) {
    mobileBtn.addEventListener('click', () => {
      mobileMenu.classList.toggle('hidden');
    });
  }
});
