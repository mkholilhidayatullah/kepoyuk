// KepoYuk — quiz player + scoring + result card download + WhatsApp share
(function(){
  var id = new URLSearchParams(location.search).get('id');
  var quiz = (window.QUIZZES||[]).filter(function(q){return q.id===id;})[0];
  var root = document.getElementById('play-root');
  if(!quiz){
    root.innerHTML = '<div class="empty"><img src="assets/img/mascot.png" alt="Si Kepo, maskot KepoYuk" style="width:110px;height:110px;object-fit:cover;margin-bottom:10px"><h2>Kuis tidak ditemukan</h2><p>Link-nya mungkin salah atau kuisnya sudah dipindah.</p><p style="margin-top:14px"><a class="btn" href="index.html">← Kembali ke Beranda</a></p></div>';
    return;
  }
  document.title = quiz.title + ' — KepoYuk';
  var mascotImg = new Image(); mascotImg.src = 'assets/img/mascot.png';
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
      q.options.map(function(o,i){ return '<button class="opt" data-i="'+i+'"><span class="letter">'+'ABCD'[i]+'</span><span>'+o.t+'</span></button>'; }).join('')+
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

  // Bila pemain LOGIN (auth.js aktif & ada sesi), kirim event yang sama ke
  // server. Server adalah sumber kebenaran saldo akun: chip koin diperbarui
  // ke saldo server dan toast kedua menampilkan saldo itu. Bila server gagal
  // atau pemain tamu, tidak terjadi apa-apa — mesin lokal tetap berlaku.
  function serverAward(kind){
    if(!window.KEPOYUK_AUTH || !KEPOYUK_AUTH.isLoggedIn()) return;
    KEPOYUK_AUTH.awardEventServer(quiz.id, kind).then(function(res){
      if(res && typeof res.balance === 'number'){
        var chip = document.getElementById('coin-balance');
        if(chip) chip.textContent = res.balance;
        if(res.awarded > 0 && window.KYCoins){
          setTimeout(function(){ KYCoins.toast('Saldo akun: ' + res.balance + ' Koin Kepo'); }, 1500);
        }
      }
    });
  }

  function renderResult(){
    var r = winner();
    try{ localStorage.setItem('kepoyuk_result_'+quiz.id, r.name); }catch(_){}
    var coinGain = 0;
    var wasDone = !!(window.KYCoins && KYCoins.getDone()[quiz.id]);
    if(window.KYCoins) coinGain = KYCoins.awardComplete(quiz.id);
    serverAward(wasDone ? 'complete_repeat' : 'complete_first');
    var shareText = 'Hasilku di kuis "'+quiz.title+'" di KepoYuk: '+r.name+' '+r.emoji+'\n'+r.desc+'\nKamu berani coba? Tebak hasilmu bakal beda!';
    root.innerHTML =
      '<div class="result-card"><img class="result-img" src="assets/img/result.png" alt="Ilustrasi perayaan hasil kuis KepoYuk">'+
      '<img class="result-mascot" src="assets/img/mascot.png" alt="Si Kepo, maskot KepoYuk">'+
      '<h2>Hasil Tes Kamu!</h2><div class="result-name">'+r.name+'</div>'+
      '<p>'+r.desc+'</p>'+
      '<div class="challenge"><b>Tantang temanmu!</b><br>Siapa tahu mereka dapat hasil yang berbeda!</div>'+
      '<div class="result-actions">'+
        '<button class="btn" id="dl">Download Hasil</button>'+
        '<a class="btn green" id="share-wa" target="_blank" rel="noopener" href="'+KYwa(shareText+'\n'+location.origin+location.pathname+'?id='+quiz.id)+'">Bagikan via WhatsApp</a>'+
        '<button class="btn light" id="again">Main Lagi</button>'+
        '<a class="btn ghost" href="index.html">Lihat Kuis Lainnya</a>'+
      '</div></div>';
    document.getElementById('again').addEventListener('click', function(){ scores=[0,0,0,0]; cur=0; renderQ(); });
    document.getElementById('dl').addEventListener('click', function(){ downloadCard(r); });
    var shareBtn = document.getElementById('share-wa');
    if(shareBtn) shareBtn.addEventListener('click', function(){
      // Koin hanyalah bonus klik — tautan WhatsApp tetap terbuka seperti biasa.
      if(window.KYCoins){
        var sg = KYCoins.awardShare(quiz.id);
        if(sg > 0) setTimeout(function(){ KYCoins.toast('+'+sg+' Koin Kepo!'); }, 500);
      }
      serverAward('share');
    });
    if(window.KYCoins && coinGain > 0){
      setTimeout(function(){ KYCoins.toast('+'+coinGain+' Koin Kepo!'); }, 450);
    }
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
    grad.addColorStop(0,'#7138E8'); grad.addColorStop(1,'#4C1DAB');
    x.fillStyle = grad; x.fillRect(0,0,1080,1350);
    x.fillStyle = 'rgba(255,255,255,.13)';
    x.beginPath(); x.arc(110,150,180,0,7); x.fill();
    x.beginPath(); x.arc(1000,1200,230,0,7); x.fill();
    x.fillStyle = '#FFC531';
    x.beginPath(); x.arc(930,180,54,0,7); x.fill();
    x.beginPath(); x.arc(140,1130,34,0,7); x.fill();
    x.fillStyle = '#fff'; x.textAlign = 'center';
    x.font = '700 52px Fredoka, Arial'; x.fillText('KepoYuk', 540, 128);
    x.font = '600 40px Fredoka, Arial'; x.fillStyle = '#E9E1FF'; x.fillText('Hasil Tes Kamu!', 540, 248);
    x.fillStyle = '#fff';
    if(mascotImg.complete && mascotImg.naturalWidth){
      x.save();
      x.beginPath(); x.arc(540,430,118,0,7); x.clip();
      x.drawImage(mascotImg, 422, 312, 236, 236);
      x.restore();
      x.lineWidth = 10; x.strokeStyle = '#FFC531';
      x.beginPath(); x.arc(540,430,118,0,7); x.stroke();
    } else {
      x.font = '150px Arial'; x.fillText(r.emoji, 540, 490);
    }
    x.font = '700 72px Fredoka, Arial';
    var y = wrap(x, r.name, 540, 660, 880, 84);
    x.font = '400 42px "Plus Jakarta Sans", Arial';
    wrap(x, r.desc, 540, y+30, 860, 58);
    x.font = '600 40px Fredoka, Arial'; x.fillText(quiz.title, 540, 1150);
    x.font = '400 36px "Plus Jakarta Sans", Arial'; x.fillStyle = '#E6DCFF';
    x.fillText('Tes Dirimu, Tantang Temanmu! • KepoYuk • by Ky.id', 540, 1225);
    var a = document.createElement('a');
    a.download = 'hasil-kepoyuk-'+quiz.id+'.png';
    a.href = c.toDataURL('image/png'); a.click();
  }

  renderQ();
})();
