// ============================================================================
// KepoYuk — Login Google (Supabase Auth) + koin server-side + leaderboard
// ============================================================================
// File ini hanya AKTIF bila SUPABASE_URL & SUPABASE_ANON_KEY di config.js
// sudah diisi. Selama config kosong, file ini tidak memuat apa pun dari
// jaringan, tidak menampilkan UI tambahan, dan situs berjalan sebagai
// mode tamu murni (koin LocalStorage di coins.js) — persis seperti sekarang.
//
// Saat aktif:
//   * Header menampilkan tombol "Masuk dengan Google" (atau chip avatar+nama
//     bila sudah login) di elemen #auth-slot yang disediakan site.js.
//   * Untuk pemain yang login, perolehan koin dikirim ke RPC award_event di
//     server (aturan anti-farming ditegakkan di sana) dan saldo yang
//     ditampilkan adalah saldo server. Bila panggilan server gagal, play.js
//     otomatis jatuh kembali ke mesin koin lokal.
//   * fetchLeaderboard() mengambil papan skor global publik.
// ============================================================================
(function(){
  var cfg = window.KEPOYUK_CONFIG || {};
  var enabled = !!(cfg.SUPABASE_URL && cfg.SUPABASE_ANON_KEY);

  var path = location.pathname;
  var base = (path.indexOf('/pages/') !== -1) ? '../' : '';

  // API publik — selalu tersedia, aman dipanggil walau nonaktif.
  var api = {
    enabled: enabled,
    isLoggedIn: function(){ return false; },
    getUser: function(){ return null; },
    getBalance: function(){ return null; },
    signInWithGoogle: function(){},
    signOut: function(){},
    awardEventServer: function(){ return Promise.resolve(null); },
    fetchLeaderboard: function(){ return Promise.resolve(null); },
    whenReady: function(){ return Promise.resolve(false); },
    onChange: function(){}
  };
  window.KEPOYUK_AUTH = api;

  if(!enabled) return; // Mode tamu: berhenti di sini, tanpa efek samping.

  // --------------------------------------------------------------------------
  // Muat supabase-js v2 (build UMD resmi) dari CDN, hanya saat dibutuhkan.
  // --------------------------------------------------------------------------
  var SUPABASE_CDN = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/dist/umd/supabase.min.js';
  var client = null;
  var session = null;
  var user = null;
  var profile = null; // {display_name, avatar_url, coins}
  var listeners = [];
  var readyResolve;
  var readyPromise = new Promise(function(res){ readyResolve = res; });

  function esc(s){
    return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function safeAvatar(url){
    return (typeof url === 'string' && /^https:\/\//i.test(url)) ? url : base + 'assets/img/mascot.png';
  }
  function firstName(name){
    if(!name) return 'Pemain';
    return String(name).split(' ')[0];
  }

  function updateCoinChip(n){
    if(typeof n !== 'number') return;
    var chip = document.getElementById('coin-balance');
    if(chip) chip.textContent = n;
    var big = document.getElementById('score-coins');
    if(big) big.textContent = n;
  }

  function notify(){
    listeners.slice().forEach(function(cb){ try{ cb(api); }catch(_){} });
  }

  // --------------------------------------------------------------------------
  // UI header: tombol login / chip pengguna di #auth-slot
  // --------------------------------------------------------------------------
  var googleG = '<svg width="16" height="16" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3l5.7-5.7C34.3 6.1 29.3 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.6-.4-3.9z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.9 1.2 8 3l5.7-5.7C34.3 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3c-.8 2.3-2.3 4.3-4.1 5.6l6.2 5.2C36.9 39.2 44 34 44 24c0-1.3-.1-2.6-.4-3.9z"/></svg>';

  function renderSlot(){
    var slot = document.getElementById('auth-slot');
    if(!slot) return;
    if(!user){
      slot.innerHTML = '<button type="button" class="auth-btn" id="auth-login">' + googleG + '<span>Masuk dengan Google</span></button>';
      var btn = document.getElementById('auth-login');
      if(btn) btn.addEventListener('click', function(){ api.signInWithGoogle(); });
    } else {
      var name = (profile && profile.display_name) || (user.user_metadata && (user.user_metadata.full_name || user.user_metadata.name)) || 'Pemain';
      var avatar = safeAvatar((profile && profile.avatar_url) || (user.user_metadata && (user.user_metadata.avatar_url || user.user_metadata.picture)));
      slot.innerHTML =
        '<a class="auth-chip" href="' + base + 'pages/skor.html" title="Skor & papan peringkat saya">' +
          '<img src="' + esc(avatar) + '" alt="" referrerpolicy="no-referrer"><span>' + esc(firstName(name)) + '</span>' +
        '</a>' +
        '<button type="button" class="auth-out" id="auth-logout">Keluar</button>';
      var out = document.getElementById('auth-logout');
      if(out) out.addEventListener('click', function(){ api.signOut(); });
    }
  }

  // --------------------------------------------------------------------------
  // Profil & saldo dari server
  // --------------------------------------------------------------------------
  function fetchProfile(){
    if(!client || !user) return Promise.resolve(null);
    return client.from('profiles')
      .select('display_name, avatar_url, coins')
      .eq('id', user.id)
      .single()
      .then(function(res){
        if(res.error || !res.data){
          // Baris profil dibuat trigger server; bila belum tampak (balapan
          // sesaat setelah daftar), coba sekali lagi sebentar lagi.
          return new Promise(function(resolve){
            setTimeout(function(){
              if(!client || !user) return resolve(null);
              client.from('profiles').select('display_name, avatar_url, coins').eq('id', user.id).single()
                .then(function(r2){
                  if(!r2.error && r2.data){ profile = r2.data; updateCoinChip(profile.coins); renderSlot(); notify(); }
                  resolve(profile);
                });
            }, 900);
          });
        }
        profile = res.data;
        updateCoinChip(profile.coins);
        renderSlot();
        notify();
        return profile;
      });
  }

  // --------------------------------------------------------------------------
  // API nyata (menimpa stub di atas)
  // --------------------------------------------------------------------------
  api.isLoggedIn = function(){ return !!user; };
  api.getUser = function(){ return user; };
  api.getBalance = function(){ return profile ? profile.coins : null; };
  api.whenReady = function(){ return readyPromise; };
  api.onChange = function(cb){ if(typeof cb === 'function') listeners.push(cb); };

  api.signInWithGoogle = function(){
    if(!client) return;
    // Setelah login, Google mengembalikan pemain ke halaman Skor.
    // CATATAN: alamat utama adalah root domain (kepoyuk.pages.dev). Bila
    // situs diakses dari mirror GitHub Pages (…github.io/kepoyuk/), sesuaikan
    // redirectTo ini dengan awalan "/kepoyuk" — dan daftarkan juga URL itu
    // di Supabase Auth → URL Configuration → Redirect URLs.
    client.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: location.origin + '/pages/skor.html' }
    }).then(function(res){
      if(res && res.error) console.warn('[KepoYuk] Login Google gagal:', res.error.message);
    });
  };

  api.signOut = function(){
    if(!client) return;
    client.auth.signOut().then(function(){
      session = null; user = null; profile = null;
      renderSlot();
      if(window.KYCoins) KYCoins.updateChip(); // chip kembali ke saldo lokal tamu
      notify();
    });
  };

  // Kirim event koin ke server. Mengembalikan {balance, awarded} atau null
  // bila gagal/belum login (pemanggil jatuh kembali ke mesin lokal).
  api.awardEventServer = function(quizId, kind){
    if(!client || !user) return Promise.resolve(null);
    var prev = api.getBalance();
    return client.rpc('award_event', { p_quiz_id: quizId, p_kind: kind })
      .then(function(res){
        if(res.error){
          console.warn('[KepoYuk] award_event gagal:', res.error.message);
          return null;
        }
        var balance = res.data;
        if(typeof balance !== 'number') return null;
        if(profile) profile.coins = balance;
        updateCoinChip(balance);
        return { balance: balance, awarded: (typeof prev === 'number') ? balance - prev : null };
      })
      .catch(function(){ return null; });
  };

  // Papan skor global publik (bisa diakses tamu juga, lewat kunci anon).
  api.fetchLeaderboard = function(limit){
    if(!client) return readyPromise.then(function(){ return api.fetchLeaderboard(limit); });
    return client.rpc('leaderboard', { p_limit: limit || 20 })
      .then(function(res){
        if(res.error){ console.warn('[KepoYuk] leaderboard gagal:', res.error.message); return null; }
        return res.data || [];
      })
      .catch(function(){ return null; });
  };

  // --------------------------------------------------------------------------
  // Bootstrap: muat SDK, buat client, dengarkan perubahan sesi
  // --------------------------------------------------------------------------
  function start(){
    if(!window.supabase || !window.supabase.createClient){
      console.warn('[KepoYuk] SDK Supabase gagal dimuat; lanjut mode tamu.');
      readyResolve(false);
      return;
    }
    client = window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY);
    client.auth.getSession().then(function(res){
      session = (res.data && res.data.session) || null;
      user = session ? session.user : null;
      renderSlot();
      if(user) fetchProfile();
      readyResolve(true);
      notify();
    });
    client.auth.onAuthStateChange(function(_event, newSession){
      session = newSession || null;
      user = session ? session.user : null;
      if(user){ fetchProfile(); }
      else { profile = null; renderSlot(); notify(); }
    });
    renderSlot();
  }

  var s = document.createElement('script');
  s.src = SUPABASE_CDN;
  s.async = true;
  s.onload = start;
  s.onerror = function(){
    console.warn('[KepoYuk] CDN Supabase tidak terjangkau; lanjut mode tamu.');
    readyResolve(false);
  };
  document.head.appendChild(s);
})();
