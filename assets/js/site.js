// KepoYuk — shared header/footer + helpers
(function(){
  var path = location.pathname;
  var inPages = path.indexOf('/pages/') !== -1;
  var base = inPages ? '../' : '';
  var searchSvg = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><circle cx="10.5" cy="10.5" r="7"></circle><path d="M16 16 L21 21"></path></svg>';
  var coinSvg = '<svg width="17" height="17" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#FFC531" stroke="#F5A623" stroke-width="2"/><path d="M12 5.5l1.9 3.9 4.3.6-3.1 3 0.7 4.3L12 15.2l-3.8 2.1 0.7-4.3-3.1-3 4.3-.6z" fill="#171638"/></svg>';
  var coinChip = '<a class="coin-chip" href="'+base+'pages/skor.html" title="Lihat skor & Koin Kepo saya">'+coinSvg+'<span id="coin-balance">0</span><span class="coin-label">Koin Kepo</span></a>';
  var logoMark = '<img class="mark" src="'+base+'assets/img/mascot.png" alt="Si Kepo, maskot KepoYuk">';
  var wordmark = 'Kepo<span class="yuk">Yuk</span>';
  var header = ''+
  '<header class="site"><div class="wrap nav">'+
    '<a class="logo" href="'+base+'index.html">'+logoMark+wordmark+'</a>'+
    '<button class="burger" id="burger" aria-label="Menu">☰</button>'+
    '<nav class="main" id="mainnav">'+
      '<a href="'+base+'index.html">Beranda</a>'+
      '<a href="'+base+'index.html#populer">Kuis Populer</a>'+
      '<a href="'+base+'index.html#semua">Kategori</a>'+
      '<a href="'+base+'pages/skor.html">Skor</a>'+
      '<a href="'+base+'pages/giveaway.html">Giveaway</a>'+
      '<a href="'+base+'pages/tentang.html">Tentang</a>'+
    '</nav>'+
    '<form class="searchbox" id="searchform" action="'+base+'index.html" method="get">'+
      '<input type="search" name="q" id="searchinput" placeholder="Cari kuis..." aria-label="Cari kuis">'+
      '<button type="submit" aria-label="Cari">'+searchSvg+'</button>'+
    '</form>'+
    coinChip+
    // Slot login Google: diisi oleh auth.js HANYA bila config.js sudah diisi.
    // Selama config kosong, span ini tetap kosong (mode tamu murni).
    '<span id="auth-slot" class="auth-slot"></span>'+
  '</div></header>';
  var footer = ''+
  '<footer class="site"><div class="wrap">'+
    '<div class="cols">'+
      '<div><a class="logo" href="'+base+'index.html">'+logoMark+wordmark+'</a>'+
      '<p style="margin-top:10px;font-size:14px">Tes, Temukan, Bagikan!<br>Kuis kepribadian & hiburan seru buat anak muda Indonesia. Untuk hiburan saja, bukan tes ilmiah.</p></div>'+
      '<div><h4>Menu</h4><a href="'+base+'index.html">Beranda</a><a href="'+base+'index.html#populer">Kuis Populer</a><a href="'+base+'index.html#semua">Semua Kuis</a><a href="'+base+'pages/skor.html">Skor Saya</a><a href="'+base+'pages/giveaway.html">Giveaway</a></div>'+
      '<div><h4>Tentang</h4><a href="'+base+'pages/tentang.html">Tentang Kami</a><a href="'+base+'pages/kontak.html">Kontak</a></div>'+
      '<div><h4>Lainnya</h4><a href="'+base+'pages/disclaimer.html">Disclaimer</a><a href="'+base+'pages/privasi.html">Privasi</a><a href="'+base+'sitemap.xml">Sitemap</a></div>'+
    '</div>'+
    '<div class="copyright"><span>© 2026 KepoYuk. Semua hak dilindungi.</span><span>by: <strong style="color:#fff">Ky.id</strong></span></div>'+
  '</div></footer>';
  var h = document.getElementById('site-header'); if(h) h.innerHTML = header;
  var f = document.getElementById('site-footer'); if(f) f.innerHTML = footer;
  var b = document.getElementById('burger');
  if(b) b.addEventListener('click', function(){ document.getElementById('mainnav').classList.toggle('open'); });
  window.KYfmt = function(n){ if(n>=1000) return (Math.round(n/100)/10).toString().replace('.',',') + ' rb'; return ''+n; };
  window.KYwa = function(text){ return 'https://wa.me/?text=' + encodeURIComponent(text); };
})();
