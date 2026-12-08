// KepoYuk — Koin Kepo: poin HIBURAN murni (bukan uang, tidak bisa ditukar apa pun).
// Semua data hanya disimpan di LocalStorage browser pengunjung — tidak pernah dikirim ke server.
(function(){
  var KEY_COINS = 'kepoyuk_coins';
  var KEY_DONE  = 'kepoyuk_done';
  var KEY_SHARED = 'kepoyuk_shared';

  var LEVELS = [
    { min: 0,   name: 'Kepo Pemula' },
    { min: 50,  name: 'Penasaran' },
    { min: 120, name: 'Kepo' },
    { min: 250, name: 'Super Kepo' },
    { min: 400, name: 'Master Kepo' },
    { min: 600, name: 'Legenda Kepo' }
  ];

  function lsGet(key, fallback){
    try{
      var v = localStorage.getItem(key);
      return v === null ? fallback : JSON.parse(v);
    }catch(_){ return fallback; }
  }
  function lsSet(key, val){
    try{ localStorage.setItem(key, JSON.stringify(val)); }catch(_){}
  }

  function getCoins(){
    var n = parseInt(lsGet(KEY_COINS, 0), 10);
    return isNaN(n) || n < 0 ? 0 : n;
  }
  function getDone(){ var d = lsGet(KEY_DONE, {}); return (d && typeof d === 'object') ? d : {}; }
  function getShared(){ var s = lsGet(KEY_SHARED, {}); return (s && typeof s === 'object') ? s : {}; }

  function setCoins(n){
    lsSet(KEY_COINS, n);
    updateChip();
  }
  function addCoins(n){
    var total = getCoins() + n;
    setCoins(total);
    return total;
  }

  // Level info untuk sejumlah koin: {index, name, min, nextMin, nextName, progress(0..1), toNext}
  function levelFor(coins){
    var idx = 0;
    for(var i = 0; i < LEVELS.length; i++){ if(coins >= LEVELS[i].min) idx = i; }
    var cur = LEVELS[idx];
    var next = (idx + 1 < LEVELS.length) ? LEVELS[idx + 1] : null;
    var progress = 1, toNext = 0;
    if(next){
      progress = (coins - cur.min) / (next.min - cur.min);
      if(progress < 0) progress = 0; if(progress > 1) progress = 1;
      toNext = next.min - coins;
    }
    return {
      index: idx, name: cur.name, min: cur.min,
      nextMin: next ? next.min : null, nextName: next ? next.name : null,
      progress: progress, toNext: toNext, isMax: !next
    };
  }

  // Selesaikan kuis: +10 pertama kali per kuis, +2 untuk pengulangan.
  function awardComplete(quizId){
    if(!quizId) return 0;
    var done = getDone();
    var first = !done[quizId];
    var amount = first ? 10 : 2;
    done[quizId] = (done[quizId] || 0) + 1;
    lsSet(KEY_DONE, done);
    addCoins(amount);
    return amount;
  }

  // Bagikan hasil via WhatsApp: +5, hanya sekali per kuis.
  function awardShare(quizId){
    if(!quizId) return 0;
    var shared = getShared();
    if(shared[quizId]) return 0;
    shared[quizId] = true;
    lsSet(KEY_SHARED, shared);
    addCoins(5);
    return 5;
  }

  function updateChip(){
    var el = document.getElementById('coin-balance');
    if(el) el.textContent = getCoins();
  }

  // Toast stiker kecil untuk memberi tahu perolehan koin.
  function toast(text){
    var t = document.querySelector('.coin-toast');
    if(!t){
      t = document.createElement('div');
      t.className = 'coin-toast';
      t.setAttribute('role', 'status');
      document.body.appendChild(t);
    }
    t.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#FFC531" stroke="#F5A623" stroke-width="2"/><path d="M12 5.5l1.9 3.9 4.3.6-3.1 3 0.7 4.3L12 15.2l-3.8 2.1 0.7-4.3-3.1-3 4.3-.6z" fill="#171638"/></svg><span></span>';
    t.querySelector('span').textContent = text;
    t.classList.remove('show');
    void t.offsetWidth; // restart animasi
    t.classList.add('show');
    clearTimeout(t._kyTimer);
    t._kyTimer = setTimeout(function(){ t.classList.remove('show'); }, 2600);
  }

  window.KYCoins = {
    LEVELS: LEVELS,
    getCoins: getCoins,
    getDone: getDone,
    getShared: getShared,
    levelFor: levelFor,
    awardComplete: awardComplete,
    awardShare: awardShare,
    toast: toast,
    updateChip: updateChip
  };

  updateChip();
})();
