const API=location.origin+"/api";
const $=id=>document.getElementById(id);
async function state(){try{const r=await fetch(API+"/state");if(!r.ok)throw 0;return await r.json()}catch{return null}}
function render(s,game){
 if(!s)return;
 const r=s.roundState||{};
 $("puzzle").textContent=game==="cinema"?(r.display||"?????"): (r.display||"");
 $("clue").textContent=r.clue||"Waiting for the next round…";
 $("round").textContent="ROUND "+String(r.round||"").slice(-5);
 const timer=document.querySelector(".timer span");
 if(timer){const remaining=Math.max(0,Number(r.secondsRemaining??45));timer.style.width=(remaining/45*100)+"%";}
 const timerLabel=$("timerText");
 if(timerLabel)timerLabel.textContent=String(Math.max(0,Number(r.secondsRemaining??45))).padStart(2,"0")+"s";
 const left=Math.max(0,Number(r.secondsRemaining??45));
 const time=$("timeLeft"); if(time) time.textContent=left+"s";
 const bar=document.querySelector(".timer span"); if(bar) bar.style.width=(left/45*100)+"%";
 $("gameLabel").textContent=game==="cinema"?"CINEMA FINDER":"ANAGRAM ARENA";
 $("spotName").textContent=s.spotlight?.name||"Waiting for a winner";
 $("spotPoints").textContent=s.spotlight?String(s.spotlight.points)+" POINTS":"First correct answer gets the spotlight";
 const scores=Object.entries(s.scores||{}).sort((a,b)=>b[1]-a[1]).slice(0,5);
 $("leaderboard").innerHTML=scores.length?scores.map(([n,p],i)=>`<div class="score"><span>${i+1}. ${escapeHtml(n)}</span><b>${p}</b></div>`).join(""):'<div class="muted">No scores yet — be the first!</div>';
}
function escapeHtml(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
const game=document.body.dataset.game;
async function tick(){const s=await state();render(s,game)}
tick();setInterval(tick,1500);
