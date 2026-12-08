// KepoYuk — quiz player + scoring + result card download + WhatsApp share
(function(){
  var id = new URLSearchParams(location.search).get('id');
  var quiz = (window.QUIZZES||[]).filter(function(q){return q.id===id;})[0];
  var root = document.getElementById('play-root');
  if(!quiz){
    root.innerHTML = '<div class="empty"><h2>Kuis tidak ditemukan 😢</h2><p>Link-nya mungkin salah atau kuisnya sudah dipindah.</p><p style="margin-top:12px"><a class="btn" href="index.html">← Kembali ke Beranda</a></p></div>';
    return;
  }
  document.title = quiz.title + ' — KepoYuk';
  var scores = [0,0,0,0], cur = 0, locked = false;

  function renderQ(){
    locked = false;
    var q = quiz.questions[cur];
    var pct = Math.round((cur)/quiz.questions.length*100);
    root.innerHTML =
      '<span class="qmeta">'+quiz.emoji+' '+quiz.title+'</span>'+
      '<div class="progress"><i style="width:'+pct+'%"></i></div>'+
      '<span class="qmeta">Pertanyaan '+(cur+1)+' dari '+quiz.questions.length+'</span>'+
      '<div class="qcard"><h2>'+q.q+'</h2><div id="opts">'+
      q.options.map(function(o,i){ return '<button class="opt" data-i="'+i+'">'+o.t+'</button>'; }).join('')+
      '</div></div>';
    document.getElementById('opts').addEventListener('click', function(e){
      var b = e.target.closest('[data-i]'); if(!b || locked) return; locked = true;
      b.classList.add('picked');
      var opt = q.options[parseInt(b.getAttribute('data-i'),10)];
      scores[opt.r] += 2;
      try{ localStorage.setItem('kepoyuk_last',''+Date.now()); }catch(_){}
      setTimeout(function(){ cur++; if(cur < quiz.questions.length) renderQ(); else renderResult(); }, 260);
    });
    window.scrollTo({top:0, behavior:'smooth'});
  }

  function winner(){
    var best = 0; for(var i=1;i<scores.length;i++) if(scores[i] > scores[best]) best = i;
    return quiz.results[best];
  }

  function renderResult(){
    var r = winner();
    try{ localStorage.setItem('kepoyuk_result_'+quiz.id, r.name); }catch(_){}
    var shareText = 'Hasilku di kuis "'+quiz.title+'" di KepoYuk: '+r.name+' '+r.emoji+'\n'+r.desc+'\nKamu berani coba? Tebak hasilmu bakal beda!';
    root.innerHTML =
      '<div class="result-card"><div class="face">'+r.emoji+'</div>'+
      '<h2>Hasil Tes Kamu!</h2><div class="result-name">'+r.name+'</div>'+
      '<p>'+r.desc+'</p>'+
      '<div class="challenge">👥 <b>Tantang temanmu!</b><br>Siapa tahu mereka dapat hasil yang berbeda!</div>'+
      '<div class="result-actions">'+
        '<button class="btn" id="dl">⬇ Download Hasil</button>'+
        '<a class="btn green" target="_blank" rel="noopener" href="'+KYwa(shareText+'\n'+location.origin+location.pathname+'?id='+quiz.id)+'">💬 Bagikan via WhatsApp</a>'+
        '<button class="btn light" id="again">↻ Main Lagi</button>'+
        '<a class="btn ghost" href="index.html">Lihat Kuis Lainnya</a>'+
      '</div></div>';
    document.getElementById('again').addEventListener('click', function(){ scores=[0,0,0,0]; cur=0; renderQ(); });
    document.getElementById('dl').addEventListener('click', function(){ downloadCard(r); });
    window.scrollTo({top:0, behavior:'smooth'});
  }

  function wrap(ctx, text, x, y, maxW, lh){
    var words = text.split(' '), line = '';
    for(var i=0;i<words.length;i++){
      var test = line ? line+' '+words[i] : words[i];
      if(ctx.measureText(test).width > maxW && line){ ctx.fillText(line, x, y); line = words[i]; y += lh; }
      else line = test;
    }
    if(line) ctx.fillText(line, x, y);
    return y + lh;
  }

  function downloadCard(r){
    var c = document.createElement('canvas'); c.width = 1080; c.height = 1350;
    var x = c.getContext('2d');
    var grad = x.createLinearGradient(0,0,1080,1350);
    grad.addColorStop(0,'#8b5cf6'); grad.addColorStop(1,'#5B25C9');
    x.fillStyle = grad; x.fillRect(0,0,1080,1350);
    x.fillStyle = 'rgba(255,255,255,.14)';
    x.beginPath(); x.arc(120,140,170,0,7); x.fill();
    x.beginPath(); x.arc(990,1180,220,0,7); x.fill();
    x.fillStyle = '#fff'; x.textAlign = 'center';
    x.font = '800 44px Arial'; x.fillText('🧠 KepoYuk', 540, 130);
    x.font = '700 40px Arial'; x.fillText('Hasil Tes Kamu!', 540, 250);
    x.font = '170px Arial'; x.fillText(r.emoji, 540, 500);
    x.font = '900 74px Arial';
    var y = wrap(x, r.name, 540, 650, 880, 84);
    x.font = '400 42px Arial';
    wrap(x, r.desc, 540, y+30, 860, 58);
    x.font = '700 40px Arial'; x.fillText(quiz.title, 540, 1150);
    x.font = '400 36px Arial'; x.fillStyle = '#e6dcff';
    x.fillText('Tes Dirimu, Tantang Temanmu! • KepoYuk • by Ky.id', 540, 1225);
    var a = document.createElement('a');
    a.download = 'hasil-kepoyuk-'+quiz.id+'.png';
    a.href = c.toDataURL('image/png'); a.click();
  }

  renderQ();
})();
