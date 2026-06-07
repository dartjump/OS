const state={module:null,questions:[],idx:0,answers:{},locked:{},scores:{}};
function esc(s){return(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')}
function render(){
  const q=state.questions[state.idx],idx=state.idx,total=state.questions.length;
  const locked=state.locked[idx],chosen=state.answers[idx];
  const letters=['A','B','C','D'];
  const answered=Object.keys(state.locked).length;
  document.getElementById('progress-fill').style.width=`${(answered/total)*100}%`;
  document.getElementById('progress-label').textContent=`Question ${idx+1} / ${total} · ${answered} répondues`;
  document.getElementById('q-counter').textContent=`${idx+1} / ${total}`;
  let optHTML='';
  q.options.forEach((opt,i)=>{
    let cls='option';
    if(locked){cls+=' locked';if(i===q.answer)cls+=' correct';else if(i===chosen&&chosen!==q.answer)cls+=' wrong';}
    else if(i===chosen)cls+=' selected';
    optHTML+=`<div class="${cls}" onclick="pick(${i})"><span class="opt-letter">${letters[i]}</span><span>${esc(opt)}</span></div>`;
  });
  const explContent=locked?`<strong>${chosen===q.answer?'✓ Correct !':'✗ Incorrect.'}</strong> ${esc(q.explanation)}`:'';
  document.getElementById('question-container').innerHTML=`
    <div class="question-card">
      <div class="q-number">Question ${idx+1} · ${state.module.name}</div>
      <div class="q-text">${esc(q.q)}</div>
      <div class="options">${optHTML}</div>
      <div class="explanation ${locked?'show':''}">${explContent}</div>
    </div>`;
  document.getElementById('btn-prev').disabled=idx===0;
  document.getElementById('btn-next').textContent=idx===total-1?'Voir les résultats →':'Suivant →';
}
function pick(i){
  const idx=state.idx;
  if(state.locked[idx])return;
  state.answers[idx]=i;state.locked[idx]=true;
  const sc=JSON.parse(localStorage.getItem('quiz_scores')||'{}');
  sc[state.module.id]=sc[state.module.id]||{correct:0,wrong:0,total:0};
  if(i===state.questions[idx].answer)sc[state.module.id].correct++;
  else sc[state.module.id].wrong++;
  sc[state.module.id].total++;
  localStorage.setItem('quiz_scores',JSON.stringify(sc));
  document.getElementById('total-done').textContent=(parseInt(document.getElementById('total-done').textContent)||0)+1;
  if(i===state.questions[idx].answer)document.getElementById('total-correct').textContent=(parseInt(document.getElementById('total-correct').textContent)||0)+1;
  render();
}
function navigate(dir){state.idx=Math.max(0,Math.min(state.questions.length-1,state.idx+dir));render();}
function handleNext(){
  const total=state.questions.length;
  if(state.idx===total-1){
    const firstUn=state.questions.findIndex((_,i)=>!state.locked[i]);
    if(firstUn!==-1){toast(`${state.questions.filter((_,i)=>!state.locked[i]).length} question(s) sans réponse`);state.idx=firstUn;render();return;}
    showResults();
  }else{navigate(1);}
}
function showResults(){
  const qs=state.questions;
  let correct=0,wrong=0,skip=0;
  qs.forEach((q,i)=>{if(!state.locked[i])skip++;else if(state.answers[i]===q.answer)correct++;else wrong++;});
  const pct=Math.round(correct/qs.length*100);
  document.getElementById('quiz-area').style.display='none';
  document.getElementById('results-panel').style.display='block';
  setTimeout(()=>{
    const circ=295.3,ring=document.getElementById('ring-fill');
    ring.style.stroke=pct>=70?'#10b981':pct>=50?'#f59e0b':'#ef4444';
    ring.style.strokeDashoffset=circ-(pct/100)*circ;
  },100);
  document.getElementById('score-pct').textContent=pct+'%';
  document.getElementById('stat-correct').textContent=correct;
  document.getElementById('stat-wrong').textContent=wrong;
  document.getElementById('stat-skip').textContent=skip;
  const[title,sub]=pct>=80?['🏆 Excellent !','Très bonne maîtrise du module.']:pct>=65?['👍 Bien !','Quelques révisions utiles.']:pct>=50?['📚 Passable','Revoyez les notions clés.']:['⚡ À retravailler','Relisez attentivement le cours.'];
  document.getElementById('results-title').textContent=title;
  document.getElementById('results-sub').textContent=sub;
  const c=pct>=70?'#10b981':pct>=50?'#f59e0b':'#ef4444';
  document.getElementById('perf-section').innerHTML=`
    <div class="perf-bar" style="margin-top:14px">
      <div class="perf-bar-label"><span>Taux de réussite</span><span>${pct}%</span></div>
      <div class="perf-bar-track"><div class="perf-bar-fill" id="pf" style="width:0%;background:${c}"></div></div>
    </div>
    <div class="perf-bar" style="margin-top:7px">
      <div class="perf-bar-label"><span style="color:#10b981">✅ Correctes</span><span style="color:#10b981">${correct}/${qs.length}</span></div>
      <div class="perf-bar-track"><div style="width:0%;background:#10b981;height:7px;border-radius:4px;transition:width 1s ease" id="pf2"></div></div>
    </div>
    <div class="perf-bar" style="margin-top:7px">
      <div class="perf-bar-label"><span style="color:#ef4444">❌ Incorrectes</span><span style="color:#ef4444">${wrong}/${qs.length}</span></div>
      <div class="perf-bar-track"><div style="width:0%;background:#ef4444;height:7px;border-radius:4px;transition:width 1s ease" id="pf3"></div></div>
    </div>`;
  setTimeout(()=>{
    document.getElementById('pf').style.width=pct+'%';
    document.getElementById('pf2').style.width=(correct/qs.length*100)+'%';
    document.getElementById('pf3').style.width=(wrong/qs.length*100)+'%';
  },200);
  const letters=['A','B','C','D'];
  document.getElementById('review-list').innerHTML=qs.map((q,i)=>{
    if(!state.locked[i])return'';
    const ok=state.answers[i]===q.answer;
    return`<div class="review-item ${ok?'ri-correct':'ri-wrong'}" onclick="jumpTo(${i})">
      <span class="ri-tag">${ok?'✓':'✗'}</span>
      <div class="ri-q">${i+1}. ${esc(q.q.substring(0,110))}${q.q.length>110?'…':''}</div>
      <div class="ri-ans">${!ok?`Votre réponse: ${letters[state.answers[i]]}. `:''}Bonne: ${letters[q.answer]}. ${esc((q.explanation||'').substring(0,90))}</div>
    </div>`;
  }).join('')||'<p style="color:var(--muted);text-align:center;padding:20px">Aucune réponse.</p>';
}
function jumpTo(i){state.idx=i;document.getElementById('results-panel').style.display='none';document.getElementById('quiz-area').style.display='block';render();}
function startQuiz(mod){
  state.module=mod;
  state.questions=[...mod.questions].sort(()=>Math.random()-.5);
  state.idx=0;state.answers={};state.locked={};
  document.getElementById('quiz-title').textContent=`${mod.icon} ${mod.name}`;
  document.getElementById('results-panel').style.display='none';
  document.getElementById('quiz-area').style.display='block';
  render();
}
function toast(msg){const t=document.getElementById('toast');t.textContent=msg;t.classList.add('show');setTimeout(()=>t.classList.remove('show'),3000);}
document.addEventListener('DOMContentLoaded',()=>{
  document.getElementById('btn-prev').onclick=()=>navigate(-1);
  document.getElementById('btn-next').onclick=handleNext;
  document.getElementById('btn-restart').onclick=()=>{document.getElementById('results-panel').style.display='none';startQuiz(state.module);};
  if(document.getElementById('btn-back-index'))document.getElementById('btn-back-index').onclick=()=>window.location.href='index.html';
  startQuiz(window.QUIZ_MODULE);
});
