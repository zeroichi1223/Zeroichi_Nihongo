const state = {
  vocab: [],
  due: [],
  idx: 0,
  showingBack: false,
  progress: JSON.parse(localStorage.getItem('progress') || '{}') // { [id]: {interval,next,correct,wrong} }
};

function saveProgress(){ localStorage.setItem('progress', JSON.stringify(state.progress)); }

function todayStr(d=new Date()){ return d.toISOString().slice(0,10); }
function addDays(days){ const d=new Date(); d.setDate(d.getDate()+days); return todayStr(d); }

function nextInterval(prev, rating){
  if(!prev) prev = 1;
  if(rating==='easy') return Math.ceil(prev*2.0);
  if(rating==='good') return Math.ceil(prev*1.5);
  if(rating==='hard') return Math.max(1, Math.ceil(prev*1.2));
  return 1; // again
}

function pickDue(){
  const t = todayStr();
  state.due = state.vocab.filter(v => {
    const p = state.progress[v.id];
    return !p || p.next <= t;
  });
  state.idx = 0;
}

function renderStats(){
  const el = document.getElementById('stats');
  el.textContent = `今日の復習: ${state.due.length} 語`;
}

function renderCard(){
  const card = document.getElementById('card');
  const front = card.querySelector('.front');
  const back = card.querySelector('.back');

  const cur = state.due[state.idx];
  if(!cur){
    front.classList.remove('hidden');
    back.classList.add('hidden');
    document.getElementById('wordJa').textContent = '今日は復習はありません';
    document.getElementById('kana').textContent = '';
    document.getElementById('romaji').textContent = '';
    document.getElementById('english').textContent = '';
    document.getElementById('exJa').textContent = '';
    document.getElementById('exEn').textContent = '';
    return;
  }

  if(!state.showingBack){
    front.classList.remove('hidden');
    back.classList.add('hidden');
    document.getElementById('wordJa').textContent = cur.word_ja;
    document.getElementById('kana').textContent = `(${cur.kana}) JLPT: ${cur.JLPT}`;
    document.getElementById('romaji').textContent = cur.romaji;
  } else {
    front.classList.add('hidden');
    back.classList.remove('hidden');
    document.getElementById('english').textContent = cur.english;
    document.getElementById('exJa').textContent = cur.example_ja;
    document.getElementById('exEn').textContent = cur.example_en;
  }
}

function rate(rating){
  const cur = state.due[state.idx];
  if(!cur) return;
  const id = String(cur.id);
  const prev = state.progress[id]?.interval || 0;
  const interval = nextInterval(prev, rating);
  const next = addDays(interval);
  state.progress[id] = {
    interval, next,
    correct: (state.progress[id]?.correct||0) + (rating==='again'?0:1),
    wrong: (state.progress[id]?.wrong||0) + (rating==='again'?1:0)
  };
  saveProgress();
  state.showingBack = false;
  state.idx = Math.min(state.idx+1, state.due.length-1);
  pickDue();
  renderStats();
  renderCard();
}

async function boot(){
  // register service worker
  if('serviceWorker' in navigator){
    try { await navigator.serviceWorker.register('./sw.js'); } catch(e){}
  }
  // load vocab
  const res = await fetch('./vocab.json');
  state.vocab = await res.json();
  pickDue();
  renderStats();
  renderCard();

  // events
  const card = document.getElementById('card');
  card.addEventListener('click', () => { state.showingBack = !state.showingBack; renderCard(); });
  document.getElementById('again').addEventListener('click', ()=>rate('again'));
  document.getElementById('hard').addEventListener('click', ()=>rate('hard'));
  document.getElementById('good').addEventListener('click', ()=>rate('good'));
  document.getElementById('easy').addEventListener('click', ()=>rate('easy'));
  document.getElementById('reset').addEventListener('click', ()=>{
    if(confirm('本当に初期化しますか？')){
      localStorage.removeItem('progress');
      state.progress = {};
      pickDue(); renderStats(); renderCard();
    }
  });
}

boot();
