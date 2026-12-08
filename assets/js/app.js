// KepoYuk — homepage: render cards, categories, search
(function(){
  var quizzes = window.QUIZZES || [];
  var params = new URLSearchParams(location.search);
  var state = { cat: 'Semua', q: (params.get('q') || '').toLowerCase() };

  var CATIMG = {
    'Kepribadian': 'assets/img/cat-kepribadian.png',
    'Asmara': 'assets/img/cat-asmara.png',
    'Hiburan': 'assets/img/cat-hiburan.png',
    'Mahasiswa': 'assets/img/cat-mahasiswa.png'
  };
  function card(q){
    var cover = CATIMG[q.category] || 'assets/img/hero.png';
    return '<article class="card"><div class="thumb '+q.theme+'"><img class="cover" loading="lazy" src="'+cover+'" alt="Ilustrasi kuis '+q.title+'">'+
      '<span class="cat">'+q.category+'</span>'+
      (q.isNew ? '<span class="badge-new">BARU</span>' : '')+
      '</div><div class="body"><h3>'+q.title+'</h3>'+
      '<span class="meta">'+KYfmt(q.plays)+' kali dimainkan • '+q.questions.length+' pertanyaan</span>'+
      '<a class="play" href="main.html?id='+q.id+'">Main Sekarang →</a></div></article>';
  }
  function render(){
    var list = quizzes.filter(function(q){
      var okCat = state.cat==='Semua' || q.category===state.cat;
      var okQ = !state.q || q.title.toLowerCase().indexOf(state.q)!==-1 || q.category.toLowerCase().indexOf(state.q)!==-1;
      return okCat && okQ;
    });
    var all = document.getElementById('all-grid');
    if(all) all.innerHTML = list.length ? list.map(card).join('') : '<div class="empty">Tidak ada kuis yang cocok. Coba kata kunci atau kategori lain ya.</div>';
    var pop = document.getElementById('pop-grid');
    if(pop && state.cat==='Semua' && !state.q){
      var sorted = quizzes.slice().sort(function(a,b){return b.plays-a.plays;}).slice(0,4);
      pop.innerHTML = sorted.map(card).join('');
      document.getElementById('populer').classList.remove('hidden');
    } else if(pop){ document.getElementById('populer').classList.add('hidden'); }
    var latest = document.getElementById('new-grid');
    if(latest){ latest.innerHTML = quizzes.filter(function(q){return q.isNew;}).map(card).join(''); }
  }
  var catsEl = document.getElementById('cats');
  if(catsEl){
    var cats = ['Semua','Kepribadian','Asmara','Hiburan','Mahasiswa'];
    catsEl.innerHTML = '<span class="label">Kategori Populer:</span>' + cats.map(function(c){
      return '<button class="chip'+(c===state.cat?' active':'')+'" data-cat="'+c+'">'+c+'</button>';
    }).join('');
    catsEl.addEventListener('click', function(e){
      var b = e.target.closest('[data-cat]'); if(!b) return;
      state.cat = b.getAttribute('data-cat');
      catsEl.querySelectorAll('.chip').forEach(function(x){x.classList.toggle('active', x===b);});
      render();
      document.getElementById('semua').scrollIntoView({behavior:'smooth'});
    });
  }
  var si = document.getElementById('searchinput');
  // search input lives in header (injected by site.js) — hook its form
  document.addEventListener('submit', function(e){
    if(e.target && e.target.id==='searchform'){
      e.preventDefault();
      state.q = (document.getElementById('searchinput').value||'').toLowerCase();
      state.cat='Semua'; render();
      document.getElementById('semua').scrollIntoView({behavior:'smooth'});
    }
  });
  if(state.q && si) si.value = state.q;
  render();
})();
