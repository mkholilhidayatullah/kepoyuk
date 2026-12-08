// KepoYuk — shared header/footer + helpers
(function(){
  var path = location.pathname;
  var inPages = path.indexOf('/pages/') !== -1;
  var base = inPages ? '../' : '';
  var header = ''+
  '<header class="site"><div class="wrap nav">'+
    '<a class="logo" href="'+base+'index.html"><span class="mark">🧠</span>KepoYuk</a>'+
    '<button class="burger" id="burger" aria-label="Menu">☰</button>'+
    '<nav class="main" id="mainnav">'+
      '<a href="'+base+'index.html">Beranda</a>'+
      '<a href="'+base+'index.html#populer">Kuis Populer</a>'+
      '<a href="'+base+'index.html#semua">Kategori</a>'+
      '<a href="'+base+'pages/tentang.html">Tentang</a>'+
    '</nav>'+
    '<form class="searchbox" id="searchform" action="'+base+'index.html" method="get">'+
      '<input type="search" name="q" id="searchinput" placeholder="Cari kuis..." aria-label="Cari kuis">'+
      '<button type="submit" aria-label="Cari">🔍</button>'+
    '</form>'+
  '</div></header>';
  var footer = ''+
  '<footer class="site"><div class="wrap">'+
    '<div class="cols">'+
      '<div><a class="logo" href="'+base+'index.html"><span class="mark">🧠</span>KepoYuk</a>'+
      '<p style="margin-top:10px;font-size:14px">Tes, Temukan, Bagikan!<br>Kuis kepribadian & hiburan seru buat anak muda Indonesia. Untuk hiburan saja, bukan tes ilmiah.</p></div>'+
      '<div><h4>Menu</h4><a href="'+base+'index.html">Beranda</a><a href="'+base+'index.html#populer">Kuis Populer</a><a href="'+base+'index.html#semua">Semua Kuis</a></div>'+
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
