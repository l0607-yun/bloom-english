// Bloom English · 英语成长日记 — 原生 JS 单页应用，数据存 localStorage(bloom_v1)
"use strict";
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const todayStr=(d=new Date())=>d.toISOString().slice(0,10);
const addDays=(str,n)=>{const d=new Date(str+"T12:00:00");d.setDate(d.getDate()+n);return todayStr(d);};
const esc=s=>String(s??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
const DEFAULT_STATE=()=>({
  settings:{nickname:"",dailyGoalMin:45,dailyWords:10,rate:0.9,fontSize:16,theme:"auto",accent:"rose",examDate:"",planMode:"standard"},
  seenIntro:false,testResult:null,
  words:{}, // word -> {stage,due,fav,familiar,seen}
  customWords:[],wrong:[], // {id,cat,q,options,ans,why,count,fav,at}
  checkins:{},studySec:{},tasks:{}, // date -> {mode,done:{id:true},paused}
  moduleStats:{}, // cat -> {right,wrong}
  growth:0,lessonsDone:{},diary:{},scores:[],kkCourse:{text:"",pct:0},liuCourse:{text:"",pct:0},
  phonLearned:{},listeningDone:{},readingDone:{}
});
let S;
try{S=Object.assign(DEFAULT_STATE(),JSON.parse(localStorage.getItem("bloom_v1")||"{}"));}catch(e){S=DEFAULT_STATE();}
S.settings=Object.assign(DEFAULT_STATE().settings,S.settings||{});
const save=()=>{try{localStorage.setItem("bloom_v1",JSON.stringify(S));}catch(e){}};
function toast(msg){const t=$("#toast");t.textContent=msg;t.classList.add("show");clearTimeout(t._h);t._h=setTimeout(()=>t.classList.remove("show"),2600);}
// ---------- 语音 ----------
let loopTimer=null;
function speak(text,opts={}){try{
  speechSynthesis.cancel();clearInterval(loopTimer);
  const u=new SpeechSynthesisUtterance(text);u.lang="en-US";
  u.rate=(opts.slow?0.55:1)*(S.settings.rate||0.9);
  const v=speechSynthesis.getVoices().find(v=>/en[-_]US/i.test(v.lang))||speechSynthesis.getVoices().find(v=>/^en/i.test(v.lang));
  if(v)u.voice=v;
  speechSynthesis.speak(u);
  if(opts.loop){loopTimer=setInterval(()=>{if(!speechSynthesis.speaking){const u2=new SpeechSynthesisUtterance(text);u2.lang="en-US";u2.rate=u.rate;if(v)u2.voice=v;speechSynthesis.speak(u2);}},1600);toast("循环播放中，再点任意播放键停止");}
}catch(e){toast("此浏览器不支持语音合成");}}
function stopSpeak(){try{speechSynthesis.cancel();}catch(e){}clearInterval(loopTimer);}
// ---------- 录音 ----------
let recorder=null,recChunks=[],recUrl=null;
async function startRec(btn){try{
  if(!navigator.mediaDevices||!window.MediaRecorder){toast("此浏览器不支持录音，请用 Safari/Chrome 最新版");return;}
  const stream=await navigator.mediaDevices.getUserMedia({audio:true});
  recChunks=[];recorder=new MediaRecorder(stream);
  recorder.ondataavailable=e=>recChunks.push(e.data);
  recorder.onstop=()=>{stream.getTracks().forEach(t=>t.stop());recUrl=URL.createObjectURL(new Blob(recChunks,{type:recorder.mimeType||"audio/webm"}));toast("录音完成，点「回放我的录音」听");};
  recorder.start();btn.textContent="■ 停止录音";btn.dataset.rec="1";
}catch(e){toast("没有麦克风权限，请在浏览器设置里允许麦克风");}}
function stopRec(btn){if(recorder&&recorder.state==="recording")recorder.stop();btn.textContent="● 开始录音";delete btn.dataset.rec;}
function playRec(){if(!recUrl){toast("还没有录音，先录一段");return;}new Audio(recUrl).play();}
function recHTML(origText){return `<div class="btn-row">
  <button class="btn ghost small" data-act="rec">● 开始录音</button>
  <button class="btn ghost small" data-act="playrec">▶ 回放我的录音</button>
  ${origText?`<button class="btn ghost small" data-act="speak" data-text="${esc(origText)}">▶ 原音对比</button>`:""}
  </div><p class="sub">录音只保存在本次打开的页面里，不上传。没有发音评分，请自己对比原音听差别。</p>`;}
// ---------- 学习计时（页面可见时真实累计） ----------
setInterval(()=>{if(document.visibilityState==="visible"){const d=todayStr();S.studySec[d]=(S.studySec[d]||0)+1;if(S.studySec[d]%15===0)save();}},1000);
window.addEventListener("beforeunload",save);
// ---------- 统计辅助 ----------
function streak(){let n=0,d=todayStr();if(!S.checkins[d])d=addDays(d,-1);while(S.checkins[d]){n++;d=addDays(d,-1);}return n;}
function masteredCount(){return Object.values(S.words).filter(w=>(w.stage||0)>=3||w.familiar==="known").length;}
function dueWords(){const t=todayStr();return WORDS.filter(w=>{const st=S.words[w.w];return st&&st.due&&st.due<=t;});}
function recordAnswer(cat,right){const m=S.moduleStats[cat]=S.moduleStats[cat]||{right:0,wrong:0};right?m.right++:m.wrong++;if(right)S.growth+=2;save();}
function addWrong(cat,q,options,ans,why){const key=cat+"|"+q;const ex=S.wrong.find(w=>w.key===key);
  if(ex){ex.count++;ex.at=todayStr();}else S.wrong.push({id:Date.now()+Math.random(),key,cat,q,options,ans,why,count:1,fav:false,at:todayStr()});save();}
const INTERVALS=[1,3,7,14,30];
function srsUpdate(word,right){const st=S.words[word]=S.words[word]||{stage:0,seen:true};
  st.seen=true;st.stage=right?Math.min(4,(st.stage||0)+1):Math.max(0,(st.stage||0)-1);
  st.due=addDays(todayStr(),right?INTERVALS[st.stage]:1);save();}
function fmtMin(sec){return Math.floor(sec/60)+" 分钟";}
// ---------- 每日计划 ----------
const PLAN_MODES={light:{name:"轻松模式",min:20,tasks:[["words","背单词（新词+复习）",8,"words"],["grammar","语法一课",5,"grammar"],["listening","听力一段",4,"listening"],["reading","阅读短文",3,"reading"]]},
standard:{name:"标准模式",min:45,tasks:[["phon","音标跟读",8,"phonetics"],["words","背单词（新词+复习）",12,"words"],["grammar","语法一课",10,"grammar"],["listening","听力训练",8,"listening"],["reading","阅读短文",7,"reading"]]},
intense:{name:"强化模式",min:90,tasks:[["phon","音标跟读+辨音",12,"phonetics"],["words","背单词（新词+复习）",20,"words"],["grammar","语法一课+练习",15,"grammar"],["listening","听力+听写",15,"listening"],["reading","阅读+理解题",13,"reading"],["speaking","口语场景跟读",8,"speaking"],["writing","写作/翻译",7,"writing"]]}};
function todayTasks(){const d=todayStr();const mode=S.settings.planMode;
  if(!S.tasks[d]||S.tasks[d].mode!==mode){const old=S.tasks[d];S.tasks[d]={mode,done:old?old.done:{},paused:old?old.paused:false};save();}
  return PLAN_MODES[mode].tasks.map(([id,name,min,view])=>({id,name,min,view,done:!!S.tasks[d].done[id]}));}
function taskProgress(){const t=todayTasks();return{done:t.filter(x=>x.done).length,total:t.length};}
// ---------- 导航 ----------
let currentView="home";
const NAV_VIEWS=["home","phonetics","words","grammar","me"];
function go(view,arg){stopSpeak();currentView=view;
  $$("#tabbar .tab").forEach(b=>b.classList.toggle("active",b.dataset.nav===view||(view!=="home"&&!NAV_VIEWS.includes(view)&&b.dataset.nav==="me")));
  moveIndicator();
  const app=$("#app");app.innerHTML="";const v=document.createElement("div");v.className="view";app.appendChild(v);
  (VIEWS[view]||VIEWS.home)(v,arg);window.scrollTo({top:0});}
let indPos=null,indVel=0,indAnim=null;
function moveIndicator(){const tab=$("#tabbar .tab.active"),ind=$("#tabIndicator");if(!tab||!ind)return;
  const target={x:tab.offsetLeft,w:tab.offsetWidth};
  if(indPos===null||matchMedia("(prefers-reduced-motion: reduce)").matches){indPos=target;ind.style.left=target.x+"px";ind.style.width=target.w+"px";return;}
  cancelAnimationFrame(indAnim);
  const step=()=>{const k=0.16,damp=0.72;
    indVel=(indVel+(target.x-indPos.x)*k)*damp;indPos.x+=indVel;
    indPos.w+=(target.w-indPos.w)*0.2;
    const stretch=Math.min(14,Math.abs(indVel)*1.6);
    ind.style.left=(indPos.x-stretch/2)+"px";ind.style.width=(indPos.w+stretch)+"px";
    if(Math.abs(target.x-indPos.x)>0.5||Math.abs(indVel)>0.5)indAnim=requestAnimationFrame(step);
    else{indPos=target;ind.style.left=target.x+"px";ind.style.width=target.w+"px";}};
  indAnim=requestAnimationFrame(step);}
$$("#tabbar .tab").forEach(b=>b.addEventListener("click",()=>go(b.dataset.nav)));
window.addEventListener("resize",()=>{indPos=null;moveIndicator();});
// ---------- 主题 ----------
function applyTheme(){const t=S.settings.theme;const dark=t==="dark"||(t==="auto"&&matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.dataset.theme=dark?"dark":"light";
  document.documentElement.style.setProperty("--font-size",(S.settings.fontSize||16)+"px");
  const accents={rose:"#e58aa5",pink:"#e58aa5",green:"#6fa37c",lavender:"#9a86c8"};
  document.documentElement.style.setProperty("--accent",accents[S.settings.accent]||"#e58aa5");}
$("#themeBtn").addEventListener("click",()=>{const cur=document.documentElement.dataset.theme;
  S.settings.theme=cur==="dark"?"light":"dark";save();applyTheme();toast(cur==="dark"?"已切换浅色模式":"已切换深色模式");});
function modal(html){const r=$("#modalRoot");r.innerHTML=`<div class="modal-mask"><div class="modal">${html}</div></div>`;
  $(".modal-mask",r).addEventListener("click",e=>{if(e.target.classList.contains("modal-mask"))closeModal();});return $(".modal",r);}
function closeModal(){$("#modalRoot").innerHTML="";}
// 全局按钮委托: data-act
document.addEventListener("click",e=>{const b=e.target.closest("[data-act]");if(!b)return;const act=b.dataset.act;
  if(act==="speak")speak(b.dataset.text,{slow:b.dataset.slow==="1",loop:b.dataset.loop==="1"});
  else if(act==="go")go(b.dataset.view,b.dataset.arg);
  else if(act==="rec")b.dataset.rec?stopRec(b):startRec(b);
  else if(act==="playrec")playRec();
  else if(act==="closeModal")closeModal();
});
// ================= 视图 =================
const VIEWS={};
VIEWS.home=function(v){
  const now=new Date(),h=now.getHours();
  const greet=h<6?"夜深了":h<12?"早上好":h<14?"中午好":h<18?"下午好":"晚上好";
  const dateStr=now.toLocaleDateString("zh-CN",{month:"long",day:"numeric",weekday:"long"});
  const tp=taskProgress(),tasks=todayTasks();
  const sent=DAILY_SENTENCES[Math.floor(now.getTime()/864e5)%DAILY_SENTENCES.length];
  let countdown="未设置考试日期";
  if(S.settings.examDate){const diff=Math.ceil((new Date(S.settings.examDate)-new Date(todayStr()))/864e5);
    countdown=diff>0?`距离四级考试还有 <b>${diff}</b> 天`:diff===0?"今天就是考试日，加油！":"考试日期已过，可在设置里更新";}
  const nextTask=tasks.find(t=>!t.done);
  v.innerHTML=`
  <div class="hero">
    <div class="sub">${dateStr}</div>
    <h1>${greet}${S.settings.nickname?"，"+esc(S.settings.nickname):""} ✿</h1>
    <p style="margin:.3em 0">“${esc(sent[0])}”<button class="speak-btn" data-act="speak" data-text="${esc(sent[0])}">▶ 听发音</button><br><span class="sub">${esc(sent[1])}</span></p>
    <p class="sub">${countdown}</p>
    <div class="progress" style="margin:12px 0"><i style="width:${tp.total?tp.done/tp.total*100:0}%"></i></div>
    <p class="sub">今日任务 ${tp.done}/${tp.total} · ${PLAN_MODES[S.settings.planMode].name}（${PLAN_MODES[S.settings.planMode].min} 分钟）</p>
    <div class="btn-row">
      <button class="btn" data-act="go" data-view="${nextTask?nextTask.view:"words"}">${nextTask?"继续学习："+esc(nextTask.name):"今日任务已完成，再背几个词"}</button>
      <button class="btn ghost" id="checkinBtn">${S.checkins[todayStr()]?"✓ 今日已打卡":"今日打卡"}</button>
    </div>
  </div>
  <div class="stat-row">
    <div class="stat"><b>${streak()}</b><span>连续学习天数</span></div>
    <div class="stat"><b>${fmtMin(S.studySec[todayStr()]||0)}</b><span>今日学习时长</span></div>
    <div class="stat"><b>${masteredCount()}</b><span>累计掌握单词</span></div>
    <div class="stat"><b>${dueWords().length}</b><span>待复习单词</span></div>
  </div>
  ${S.kkCourse.text?`<div class="card"><b>周育如 KK 音标进度</b><p class="sub">${esc(S.kkCourse.text)}（${S.kkCourse.pct}%）</p><div class="progress"><i style="width:${S.kkCourse.pct}%"></i></div></div>`:""}
  <h2>今日学习任务</h2>
  <div class="card" style="padding:8px 18px">${tasks.map(t=>`
    <div class="task ${t.done?"done":""}">
      <button class="check" data-task="${t.id}" aria-label="标记完成">${t.done?"✓":""}</button>
      <span class="task-name" data-act="go" data-view="${t.view}">${esc(t.name)}</span><small>约 ${t.min} 分钟</small>
    </div>`).join("")}
    <div class="btn-row"><button class="btn ghost small" data-act="go" data-view="plan">调整计划 / 补学</button></div>
  </div>
  <h2>学习模块</h2>
  <div class="grid">
    ${[["phonetics","♪","音标","KK + IPA"],["words","✿","单词","每日新词"],["grammar","✎","语法","从零开始"],["listening","🎧","听力","分级训练"],["speaking","❀","口语","场景跟读"],["reading","📖","阅读","点词查义"],["writing","✉","写作","日记造句"],["translate","⇄","翻译","句子练习"],["cet4","🎓","四级专区","原创模拟题"],["wrong","✗","错题本",S.wrong.length+" 道待复习"],["stats","🌱","统计花园","成长记录"],["settings","⚙","设置","目标与数据"]].map(([view,ico,name,sub])=>`
    <button class="tile" data-act="go" data-view="${view}"><span class="t-ico">${ico}</span>${name}<small>${sub}</small></button>`).join("")}
  </div>
  ${S.testResult?`<div class="card"><b>我的水平测试</b><p class="sub">得分 ${S.testResult.score}/${S.testResult.total} · 薄弱项：${esc(S.testResult.weak.join("、")||"暂无明显短板")}</p><button class="btn ghost small" data-act="go" data-view="test">重新测试</button></div>`
  :`<div class="card"><b>还没做水平测试</b><p class="sub">15 道小题，测出你的薄弱项，帮你定计划。</p><button class="btn small" data-act="go" data-view="test">开始测试</button></div>`}`;
  $$("[data-task]",v).forEach(b=>b.addEventListener("click",()=>{const d=todayStr();
    S.tasks[d].done[b.dataset.task]=!S.tasks[d].done[b.dataset.task];
    if(S.tasks[d].done[b.dataset.task]){S.growth+=5;S.checkins[d]=true;}
    save();go("home");}));
  $("#checkinBtn",v).addEventListener("click",()=>{if(S.checkins[todayStr()]){toast("今天已经打过卡啦");return;}
    S.checkins[todayStr()]=true;S.growth+=3;save();toast("打卡成功，花园又长大一点 🌱");go("home");});
};
// ---------- 水平测试 ----------
VIEWS.test=function(v){
  let idx=0;const answers=[];
  function renderQ(){const q=LEVEL_TEST[idx];
    v.innerHTML=`<h1>英语水平测试</h1><p class="sub">第 ${idx+1}/${LEVEL_TEST.length} 题 · ${esc(q.cat)}</p>
    <div class="progress"><i style="width:${idx/LEVEL_TEST.length*100}%"></i></div>
    <div class="card"><p style="font-size:1.08rem"><b>${esc(q.q)}</b></p>
    ${q.listen?`<button class="btn small" data-act="speak" data-text="${esc(q.listen)}">▶ 播放听力</button>`:""}
    <div id="opts">${q.options.map((o,i)=>`<button class="opt" data-i="${i}">${esc(o)}</button>`).join("")}</div>
    <div id="fb"></div></div>
    <button class="btn ghost small" id="skipTest">跳过测试</button>`;
    $("#skipTest",v).addEventListener("click",()=>{S.seenIntro=true;save();go("home");});
    $$("#opts .opt",v).forEach(b=>b.addEventListener("click",()=>{
      const i=+b.dataset.i,right=i===q.ans;answers.push({cat:q.cat,right});
      $$("#opts .opt",v).forEach((o,j)=>{o.disabled=true;if(j===q.ans)o.classList.add("right");else if(j===i)o.classList.add("wrong");});
      $("#fb",v).innerHTML=`<div class="feedback ${right?"":"bad"}">${right?"答对了 ✓":"答错了"} ${esc(q.why)}</div>
      <button class="btn" id="nextQ">${idx+1<LEVEL_TEST.length?"下一题":"查看结果"}</button>`;
      $("#nextQ",v).addEventListener("click",()=>{idx++;idx<LEVEL_TEST.length?renderQ():renderResult();});
    }));}
  function renderResult(){const score=answers.filter(a=>a.right).length;
    const byCat={};answers.forEach(a=>{byCat[a.cat]=byCat[a.cat]||{r:0,t:0};byCat[a.cat].t++;if(a.right)byCat[a.cat].r++;});
    const weak=Object.entries(byCat).filter(([,s])=>s.r/s.t<0.67).map(([c])=>c);
    S.testResult={score,total:LEVEL_TEST.length,weak,at:todayStr()};S.seenIntro=true;save();
    const plan=weak.includes("字母音标")?"先主攻音标：每天一组音标跟读，配合每日 10 个单词。":
      weak.includes("基础语法")?"先补语法第一阶段，同时坚持每日单词和听力。":
      weak.includes("听力理解")?"每天加一段听力跟读，单词照常背。":
      "基础不错：按标准模式推进，逐步增加四级题量。";
    v.innerHTML=`<h1>测试结果</h1><div class="card" style="text-align:center">
      <div class="big-word">${score} / ${LEVEL_TEST.length}</div>
      ${Object.entries(byCat).map(([c,s])=>`<div class="line-row"><span>${esc(c)}</span><span>${s.r}/${s.t}</span></div>`).join("")}
      <p>薄弱项：<b>${esc(weak.join("、")||"暂无明显短板")}</b></p><p class="sub">${plan}</p>
      <div class="btn-row" style="justify-content:center"><button class="btn" data-act="go" data-view="home">按计划开始学习</button>
      <button class="btn ghost" id="retest">重新测试</button></div></div>`;
    $("#retest",v).addEventListener("click",()=>go("test"));}
  renderQ();
};
// ---------- 音标 ----------
VIEWS.phonetics=function(v,arg){
  if(arg)return phonDetail(v,arg);
  const groups=[...new Set(PHONEMES.map(p=>p.g))];
  v.innerHTML=`<h1>音标学习</h1><p class="sub">跟着周育如老师学 KK 音标（通用美式）。点音标直接听读法，点「讲解」看嘴型、技巧和跟读练习。</p>
  <div class="card"><b>我的 KK 课程进度</b>
    <label class="f">当前学到哪里（自己填写）</label>
    <input type="text" id="kkText" placeholder="例如：第 5 课 长元音" value="${esc(S.kkCourse.text)}">
    <label class="f">完成百分比：<span id="kkPctVal">${S.kkCourse.pct}</span>%</label>
    <input type="range" id="kkPct" min="0" max="100" value="${S.kkCourse.pct}">
    <div class="btn-row"><button class="btn small" id="kkSave">保存进度</button></div></div>
  <h2>26 个字母：名称音 vs 常见发音</h2>
  <p class="sub">名称音是念字母表时的音，常见发音是它在单词里最常发的音，两者不一样。比如 A 念 /eɪ/，但在 apple 里发 /æ/。</p>
  <div class="letter-grid">${LETTERS.map(l=>`<button class="letter-tile" data-letter="${l.L}"><b>${l.L}</b><small>/${l.name}/ · /${l.sound}/</small></button>`).join("")}</div>
  <div id="letterInfo"></div>
  ${groups.map(g=>`<h2>${g}</h2><div class="phon-grid">${PHONEMES.filter(p=>p.g===g).map(p=>`
    <div class="phon-tile"><button class="phon-play" data-phon-play="${esc(p.kk)}" aria-label="听 /${esc(p.kk)}/ 的读法"><b>/${esc(p.kk)}/</b><small>${S.phonLearned[p.kk]?"✓ 已学 · ":""}▶ ${esc(p.words[0])}</small></button><button class="phon-more" data-phon="${esc(p.kk)}">讲解 ›</button></div>`).join("")}</div>`).join("")}
  <h2>易混淆音对比</h2>
  <div class="card" style="padding:8px 18px">${CONFUSE_PAIRS.map(([a,b,note])=>`
    <div class="line-row"><span><b>/${a}/</b> vs <b>/${b}/</b><br><small class="sub">${esc(note)}</small></span>
    <span><button class="speak-btn" data-phon-play="${a}">▶ /${a}/</button><button class="speak-btn" data-phon-play="${b}">▶ /${b}/</button></span></div>`).join("")}</div>
  <h2>KK 与美式 IPA 对照表</h2>
  <p class="sub">KK 是周育如老师课程用的标音系统，IPA 是国际音标。发音相同，只是写法不同，别混淆。</p>
  <div class="card"><table class="kk"><tr><th>KK</th><th>美式 IPA</th><th>例词</th></tr>
  ${PHONEMES.map(p=>`<tr><td>/${esc(p.kk)}/</td><td>/${esc(p.ipa)}/</td><td>${esc(p.words[0])}</td></tr>`).join("")}</table></div>
  <h2>发音小课堂</h2>
  ${PHON_LESSONS.map((l,i)=>`<div class="card"><b>${esc(l.title)}</b><p>${esc(l.body)}</p>
    ${l.ex.map(([en,note])=>`<div class="ex"><span class="en">${esc(en)}</span><button class="speak-btn" data-act="speak" data-text="${esc(en.replace(/[^A-Za-z ]/g,""))}">▶ 听</button><br><span class="sub">${esc(note)}</span></div>`).join("")}</div>`).join("")}`;
  $("#kkPct",v).addEventListener("input",e=>$("#kkPctVal",v).textContent=e.target.value);
  $("#kkSave",v).addEventListener("click",()=>{S.kkCourse={text:$("#kkText",v).value.trim(),pct:+$("#kkPct",v).value};save();toast("KK 课程进度已保存");});
  $$("[data-letter]",v).forEach(b=>b.addEventListener("click",()=>{const l=LETTERS.find(x=>x.L===b.dataset.letter);
    speak(l.L);
    $("#letterInfo",v).innerHTML=`<div class="card"><b>字母 ${l.L}</b>
    <p>名称音 /${l.name}/ <button class="speak-btn" data-act="speak" data-text="${l.L}">▶ 听名称音</button><br>
    常见发音 /${l.sound}/，例词 <b>${esc(l.word)}</b> <button class="speak-btn" data-act="speak" data-text="${esc(l.word)}">▶ 听例词</button></p></div>`;
    $("#letterInfo",v).scrollIntoView({behavior:"smooth",block:"nearest"});}));
  $$("[data-phon-play]",v).forEach(b=>b.addEventListener("click",()=>{const p=PHONEMES.find(x=>x.kk===b.dataset.phonPlay);if(p)speak(p.words[0],{slow:true});}));
  $$("[data-phon]",v).forEach(b=>b.addEventListener("click",()=>go("phonetics",b.dataset.phon)));
};
function phonDetail(v,kk){
  const p=PHONEMES.find(x=>x.kk===kk);if(!p)return go("phonetics");
  const others=shuffle(PHONEMES.filter(x=>x.kk!==kk&&x.g===p.g)).slice(0,2);
  const quizWord=p.words[Math.floor(Math.random()*p.words.length)];
  const quizOpts=shuffle([p,...others]);
  v.innerHTML=`<button class="btn ghost small" data-act="go" data-view="phonetics">← 返回音标</button>
  <div class="card" style="text-align:center">
    <div class="big-word">/${esc(p.kk)}/</div>
    <p class="sub">KK /${esc(p.kk)}/ · 美式 IPA /${esc(p.ipa)}/ · ${esc(p.g)}</p>
    <div class="btn-row" style="justify-content:center">
      <button class="btn small" data-act="speak" data-text="${esc(p.words[0])}">▶ 单次播放例词</button>
      <button class="btn ghost small" data-act="speak" data-text="${esc(p.words[0])}" data-loop="1">↻ 循环播放</button>
      <button class="btn ghost small" data-act="speak" data-text="${esc(p.words[0])}" data-slow="1">🐢 慢速播放</button>
      <button class="btn ghost small" id="stopBtn">■ 停止</button>
    </div>
    <button class="btn ${S.phonLearned[p.kk]?"green":"ghost"} small" id="learnedBtn">${S.phonLearned[p.kk]?"✓ 已学会":"标记已学会"}</button>
  </div>
  <div class="card">
    <p><b>发音技巧：</b>${esc(p.tip)}</p><p><b>嘴型：</b>${esc(p.mouth)}</p>
    <p><b>舌头位置：</b>${esc(p.tongue)}</p><p><b>常见错误：</b>${esc(p.mistake)}</p>
  </div>
  <h2>代表单词跟读</h2>
  <div class="grid">${p.words.map(w=>`<button class="tile" data-act="speak" data-text="${esc(w)}"><span class="t-ico">▶</span>${esc(w)}</button>`).join("")}</div>
  <div class="card"><b>例句跟读</b><div class="ex"><span class="en">${esc(p.ex)}</span>
    <button class="speak-btn" data-act="speak" data-text="${esc(p.ex)}">▶ 听例句</button>
    <button class="speak-btn" data-act="speak" data-text="${esc(p.ex)}" data-slow="1">🐢 慢速</button></div>
    ${recHTML(p.ex)}</div>
  <h2>听音辨别小练习</h2>
  <div class="card"><p>点播放，听到的单词里含有哪个音标？</p>
    <button class="btn small" data-act="speak" data-text="${esc(quizWord)}">▶ 播放单词</button>
    <div id="phonQuiz">${quizOpts.map(o=>`<button class="opt" data-kk="${esc(o.kk)}">/${esc(o.kk)}/（如 ${esc(o.words[0])}）</button>`).join("")}</div>
    <div id="phonFb"></div></div>`;
  $("#stopBtn",v).addEventListener("click",stopSpeak);
  $("#learnedBtn",v).addEventListener("click",()=>{S.phonLearned[p.kk]=!S.phonLearned[p.kk];if(S.phonLearned[p.kk])S.growth+=3;save();go("phonetics",kk);});
  $$("#phonQuiz .opt",v).forEach(b=>b.addEventListener("click",()=>{
    const right=b.dataset.kk===p.kk;recordAnswer("音标",right);
    $$("#phonQuiz .opt",v).forEach(o=>{o.disabled=true;if(o.dataset.kk===p.kk)o.classList.add("right");else if(o===b)o.classList.add("wrong");});
    if(!right)addWrong("音标",`听单词 ${quizWord}，选所含音标`,quizOpts.map(o=>"/"+o.kk+"/"),quizOpts.findIndex(o=>o.kk===p.kk),`${quizWord} 含有 /${p.kk}/。${p.tip}`);
    $("#phonFb",v).innerHTML=`<div class="feedback ${right?"":"bad"}">${right?"答对了 ✓":"答错了"} 单词是 <b>${esc(quizWord)}</b>，含有 /${esc(p.kk)}/。</div>
    <button class="btn ghost small" id="againQuiz">再来一题</button>`;
    $("#againQuiz",v).addEventListener("click",()=>go("phonetics",kk));}));
}
// ---------- 单词 ----------
function wordQueue(){const due=dueWords();
  const unseen=WORDS.filter(w=>!S.words[w.w]||!S.words[w.w].seen);
  const fresh=unseen.slice(0,S.settings.dailyWords);
  const queue=[...due,...fresh.filter(w=>!due.includes(w))];
  return{queue:queue.length?queue:shuffle(WORDS).slice(0,S.settings.dailyWords),dueCount:due.length,freshCount:fresh.length};}
VIEWS.words=function(v){
  const {queue,dueCount,freshCount}=wordQueue();
  let mode="card",idx=0;
  const modes=[["card","卡片"],["en2cn","看英选中文"],["cn2en","看中文选英文"],["listen","听音选词"],["spell","拼写"],["fill","例句填空"],["random","随机测试"]];
  v.innerHTML=`<h1>每日单词</h1>
  <p class="sub">今日队列 ${queue.length} 个（到期复习 ${dueCount} · 新词 ${freshCount}）。复习周期 1/3/7/14/30 天，答对自动延后，答错明天再复习。</p>
  <div class="seg" id="wordModes">${modes.map(([m,n])=>`<button data-mode="${m}" class="${m===mode?"active":""}">${n}</button>`).join("")}</div>
  <div id="wordArea"></div>
  <div class="card"><b>我的收藏</b><div id="favList"></div></div>`;
  function renderFavs(){const favs=WORDS.filter(w=>S.words[w.w]&&S.words[w.w].fav);
    $("#favList",v).innerHTML=favs.length?favs.map(w=>`<span class="chip">${esc(w.w)} ${esc(w.cn)}</span>`).join("")+S.customWords.map(w=>`<span class="chip green">${esc(w)}</span>`).join(""):'<p class="sub">还没有收藏，学单词时点 ☆ 收藏。</p>';}
  renderFavs();
  function wordDetailHTML(w){const st=S.words[w.w]||{};
    return `<p><b>${esc(w.pos)}</b> ${esc(w.cn)}</p>
    <p class="sub">搭配：${esc(w.col)}</p>
    <div class="ex"><span class="en">${esc(w.ex)}</span><button class="speak-btn" data-act="speak" data-text="${esc(w.ex)}">▶</button><br><span class="sub">${esc(w.excn)}</span></div>
    <div class="ex"><span class="en">${esc(w.cet)}</span><button class="speak-btn" data-act="speak" data-text="${esc(w.cet)}">▶</button><br><span class="sub">四级常用例句</span></div>
    <p class="sub">易混淆：${esc(w.conf)}${w.root?"<br>词根词缀："+esc(w.root):""}</p>
    <div class="btn-row">
      <button class="btn ghost small" id="favBtn">${st.fav?"★ 已收藏":"☆ 收藏"}</button>
      ${["陌生","有点印象","熟悉"].map((n,i)=>`<button class="btn ${st.familiar===["new","half","known"][i]?"green":"ghost"} small" data-fam="${["new","half","known"][i]}">${n}</button>`).join("")}
    </div>`;
  }
  function bindDetail(w){const fb=$("#favBtn",v);if(fb)fb.addEventListener("click",()=>{const st=S.words[w.w]=S.words[w.w]||{stage:0};st.fav=!st.fav;save();render();renderFavs();});
    $$("[data-fam]",v).forEach(b=>b.addEventListener("click",()=>{const st=S.words[w.w]=S.words[w.w]||{stage:0};st.familiar=b.dataset.fam;st.seen=true;save();render();}));}
  function next(){idx++;if(idx>=queue.length){$("#wordArea",v).innerHTML=`<div class="card empty">✿ 今日单词队列学完了<br><button class="btn" style="margin-top:12px" id="againWords">再来一组</button></div>`;
      $("#againWords",v).addEventListener("click",()=>go("words"));return;}render();}
  function answer(w,right,why){recordAnswer("单词",right);srsUpdate(w.w,right);
    if(!right)addWrong("单词",`${w.w} ${w.ipa} 的意思是？`,[w.cn],0,why||`${w.w} = ${w.cn}。${w.ex}`);}
  function render(){const w=queue[idx];const area=$("#wordArea",v);
    const head=`<p class="sub">第 ${idx+1}/${queue.length} 个</p><div class="progress"><i style="width:${idx/queue.length*100}%"></i></div>`;
    const m=mode==="random"?["en2cn","cn2en","listen","spell","fill"][Math.floor(Math.random()*5)]:mode;
    if(m==="card"){area.innerHTML=head+`<div class="card flashcard" id="fc"><div class="flash-inner">
      <div class="flash-face"><div class="big-word">${esc(w.w)}</div><div class="ipa">${esc(w.ipa)}</div>
      <button class="btn small" data-act="speak" data-text="${esc(w.w)}">▶ 听发音</button><p class="sub">点卡片翻面看释义</p></div>
      <div class="flash-face flash-back" style="overflow:auto;justify-content:flex-start;text-align:left">${wordDetailHTML(w)}</div>
      </div></div>
      <div class="btn-row"><button class="btn green" id="knowBtn">认识 ✓</button><button class="btn ghost" id="unknowBtn">不认识</button></div>`;
      $("#fc",v).addEventListener("click",e=>{if(!e.target.closest("button"))$("#fc",v).classList.toggle("flipped");});
      bindDetail(w);
      $("#knowBtn",v).addEventListener("click",()=>{answer(w,true);next();});
      $("#unknowBtn",v).addEventListener("click",()=>{answer(w,false);toast("已加入错题本，明天复习");next();});
    }else if(m==="spell"||m==="fill"){
      const isFill=m==="fill";
      const prompt=isFill?w.ex.replace(new RegExp(w.w,"i"),"_____"):null;
      area.innerHTML=head+`<div class="card">${isFill?`<p>例句填空：</p><p class="en" style="font-size:1.1rem"><b>${esc(prompt)}</b></p><p class="sub">${esc(w.excn)}（提示：${esc(w.cn)}）</p>`
        :`<p>听发音，拼写单词（${esc(w.cn)}）</p><button class="btn small" data-act="speak" data-text="${esc(w.w)}">▶ 听发音</button>`}
        <label class="f">输入英文单词</label><input type="text" id="spellInput" autocomplete="off" autocapitalize="none">
        <div class="btn-row"><button class="btn" id="spellCheck">检查</button></div><div id="spellFb"></div></div>`;
      $("#spellCheck",v).addEventListener("click",()=>{
        const val=$("#spellInput",v).value.trim().toLowerCase(),right=val===w.w.toLowerCase();
        answer(w,right,`正确拼写是 ${w.w}。`);
        $("#spellFb",v).innerHTML=`<div class="feedback ${right?"":"bad"}">${right?"拼对了 ✓":"不对，正确拼写是 <b>"+esc(w.w)+"</b>"} ${esc(w.ipa)} ${esc(w.cn)}</div>
        <button class="btn" id="spellNext">下一个</button>`;
        $("#spellNext",v).addEventListener("click",next);});
    }else{
      const others=shuffle(WORDS.filter(x=>x.w!==w.w)).slice(0,3);
      const opts=shuffle([w,...others]);
      const qHTML=m==="en2cn"?`<div class="big-word">${esc(w.w)}</div><div class="ipa">${esc(w.ipa)}</div><p style="text-align:center">选出中文意思</p>`
        :m==="cn2en"?`<div class="big-word" style="font-size:1.7rem">${esc(w.cn)}</div><p style="text-align:center">选出英文单词</p>`
        :`<p style="text-align:center">听发音，选出你听到的单词</p><div style="text-align:center"><button class="btn" data-act="speak" data-text="${esc(w.w)}">▶ 播放</button></div>`;
      area.innerHTML=head+`<div class="card">${qHTML}<div id="wOpts">
        ${opts.map(o=>`<button class="opt" data-w="${esc(o.w)}">${m==="en2cn"?esc(o.cn):esc(o.w)}</button>`).join("")}</div><div id="wFb"></div></div>`;
      if(m==="listen")setTimeout(()=>speak(w.w),350);
      $$("#wOpts .opt",v).forEach(b=>b.addEventListener("click",()=>{
        const right=b.dataset.w===w.w;answer(w,right);
        $$("#wOpts .opt",v).forEach(o=>{o.disabled=true;if(o.dataset.w===w.w)o.classList.add("right");else if(o===b)o.classList.add("wrong");});
        $("#wFb",v).innerHTML=`<div class="feedback ${right?"":"bad"}">${right?"答对了 ✓":"答错了"} <b>${esc(w.w)}</b> ${esc(w.ipa)} ${esc(w.pos)} ${esc(w.cn)}</div>
        <button class="btn" id="wNext">下一个</button>`;
        $("#wNext",v).addEventListener("click",next);}));
    }}
  $$("#wordModes button",v).forEach(b=>b.addEventListener("click",()=>{mode=b.dataset.mode;idx=0;
    $$("#wordModes button",v).forEach(x=>x.classList.toggle("active",x===b));render();}));
  render();
};
// ---------- 语法 ----------
VIEWS.grammar=function(v,arg){
  if(arg!==undefined&&arg!==null&&arg!=="")return grammarLesson(v,+arg);
  v.innerHTML=`<h1>语法学习</h1><p class="sub">从零基础开始，一课一课来。标「目录」的课程会在后续版本补齐，先学已有的完整课。</p>
  ${GRAMMAR_TOC.map(t=>`<h2>第${["一","二","三"][t.stage-1]}阶段</h2>
    <div class="card" style="padding:8px 18px">${t.items.map(name=>{
      const li=GRAMMAR.findIndex(g=>g.stage===t.stage&&name.startsWith(g.title.split("：")[0].slice(0,4)))>=0?
        GRAMMAR.findIndex(g=>g.stage===t.stage&&g.title.includes(name.replace("（目录）","").slice(0,4))):-1;
      const lesson=GRAMMAR.find(g=>g.stage===t.stage&&name.replace("（目录）","").split("：")[0]&&g.title.startsWith(name.replace("（目录）","").split("：")[0].slice(0,3)));
      const idx=lesson?GRAMMAR.indexOf(lesson):-1;
      return `<div class="line-row"><span>${esc(name)} ${idx>=0&&S.lessonsDone[idx]?"<span class='chip green'>✓ 已完成</span>":""}</span>
      ${idx>=0?`<button class="btn ghost small" data-lesson="${idx}">学习</button>`:`<span class="sub">待更新</span>`}</div>`;}).join("")}</div>`).join("")}`;
  $$("[data-lesson]",v).forEach(b=>b.addEventListener("click",()=>go("grammar",b.dataset.lesson)));
};
function grammarLesson(v,idx){const g=GRAMMAR[idx];if(!g)return go("grammar");
  v.innerHTML=`<button class="btn ghost small" data-act="go" data-view="grammar">← 返回语法目录</button>
  <h1>${esc(g.title)}</h1><div class="card">${g.body}
  <h3>例句</h3>${g.examples.map(([en,cn,note])=>`<div class="ex"><span class="en">${esc(en)}</span>
    <button class="speak-btn" data-act="speak" data-text="${esc(en)}">▶ 听</button><br>${esc(cn)}<br><span class="sub">${note}</span></div>`).join("")}
  <h3>易错点</h3><p>${esc(g.mistakes)}</p></div>
  <h2>随堂练习（原创模拟题）</h2><div class="card" id="gQuiz"></div>
  <button class="btn ${S.lessonsDone[idx]?"green":""}" id="doneLesson">${S.lessonsDone[idx]?"✓ 已完成本课":"标记完成本课"}</button>`;
  $("#doneLesson",v).addEventListener("click",()=>{S.lessonsDone[idx]=!S.lessonsDone[idx];if(S.lessonsDone[idx])S.growth+=8;save();go("grammar",idx);});
  let stage=0;const qs=[...g.quiz,...g.similar];
  function renderQ(){const [q,opts,ans,why]=qs[stage];
    $("#gQuiz",v).innerHTML=`<p><b>${stage===0?"练习题":"巩固题（类似题）"}：</b>${esc(q)}</p>
    ${opts.map((o,i)=>`<button class="opt" data-i="${i}">${esc(o)}</button>`).join("")}<div id="gFb"></div>`;
    $$("#gQuiz .opt",v).forEach(b=>b.addEventListener("click",()=>{
      const i=+b.dataset.i,right=i===ans;recordAnswer("语法",right);
      $$("#gQuiz .opt",v).forEach((o,j)=>{o.disabled=true;if(j===ans)o.classList.add("right");else if(j===i)o.classList.add("wrong");});
      if(!right)addWrong("语法",q,opts,ans,why);
      $("#gFb",v).innerHTML=`<div class="feedback ${right?"":"bad"}">${right?"答对了 ✓":"答错了。为什么这样选："}${esc(why)}</div>
      ${stage+1<qs.length?`<button class="btn" id="gNext">${right?"再做一道巩固题":"做一道类似题巩固"}</button>`:`<p class="sub">本课练习完成 ✿</p>`}`;
      const nb=$("#gNext",v);if(nb)nb.addEventListener("click",()=>{stage++;renderQ();});}));}
  renderQ();
}
// ---------- 听力 ----------
VIEWS.listening=function(v,arg){
  if(arg!==undefined&&arg!==null&&arg!=="")return listeningDetail(v,+arg);
  v.innerHTML=`<h1>听力训练</h1><p class="sub">从单词听辨到短文，逐句播放、变速、循环、听写、跟读。</p>
  ${LISTENING.map((l,i)=>`<div class="card"><span class="chip">${esc(l.level)}</span><h3 style="margin:.4em 0">${esc(l.title)}</h3>
  <p class="sub">${l.sentences.length} 句 ${S.listeningDone[i]?"· ✓ 已完成":""}</p>
  <button class="btn small" data-listen="${i}">开始听力</button></div>`).join("")}
  <div class="card"><b>四级题型听力</b><p class="sub">在四级专区有原创模拟题；真题请用官方资料练习，本站不冒充真题。</p>
  <button class="btn ghost small" data-act="go" data-view="cet4">去四级专区</button></div>`;
  $$("[data-listen]",v).forEach(b=>b.addEventListener("click",()=>go("listening",b.dataset.listen)));
};
function listeningDetail(v,idx){const l=LISTENING[idx];if(!l)return go("listening");
  let showEn=false,showCn=false,speed=1;
  v.innerHTML=`<button class="btn ghost small" data-act="go" data-view="listening">← 返回听力</button>
  <h1>${esc(l.title)}</h1><p class="sub">${esc(l.level)}</p>
  <div class="card"><b>播放速度</b><div class="seg" id="speedSeg">
    ${[[0.6,"慢速 0.6×"],[0.85,"稍慢 0.85×"],[1,"正常 1×"],[1.2,"快速 1.2×"]].map(([s,n])=>`<button data-speed="${s}" class="${s===1?"active":""}">${n}</button>`).join("")}</div>
    <div class="btn-row"><button class="btn ghost small" id="toggleEn">显示英文原文</button>
    <button class="btn ghost small" id="toggleCn">显示中文翻译</button>
    <button class="btn ghost small" id="playAll">▶ 逐句播放全部</button></div></div>
  <div id="sentList"></div>
  <div class="card"><b>听写训练</b><p class="sub">播放任意一句，把听到的英文写下来（不区分大小写和标点）。</p>
    <label class="f">选择句子序号</label><select id="dictIdx">${l.sentences.map((_,i)=>`<option value="${i}">第 ${i+1} 句</option>`).join("")}</select>
    <div class="btn-row"><button class="btn small" id="dictPlay">▶ 播放这句</button></div>
    <input type="text" id="dictInput" placeholder="写下你听到的英文" autocomplete="off" autocapitalize="none">
    <div class="btn-row"><button class="btn" id="dictCheck">检查听写</button></div><div id="dictFb"></div></div>
  <div class="card"><b>跟读训练</b>${recHTML(l.sentences[0][0])}</div>
  <button class="btn ${S.listeningDone[idx]?"green":""}" id="doneListen">${S.listeningDone[idx]?"✓ 已完成":"标记完成"}</button>`;
  function renderSents(){$("#sentList",v).innerHTML=l.sentences.map(([en,cn],i)=>`<div class="card" style="padding:14px 18px">
    <b>第 ${i+1} 句</b> ${showEn?`<span class="en">${esc(en)}</span>`:'<span class="sub">（原文已隐藏）</span>'}
    ${showCn?`<br><span class="sub">${esc(cn)}</span>`:""}
    <div class="btn-row"><button class="btn ghost small" data-play="${i}">▶ 播放</button>
    <button class="btn ghost small" data-loop="${i}">↻ 单句循环</button></div></div>`).join("");
    $$("[data-play]",v).forEach(b=>b.addEventListener("click",()=>{const old=S.settings.rate;S.settings.rate=old*speed;speak(l.sentences[+b.dataset.play][0]);S.settings.rate=old;}));
    $$("[data-loop]",v).forEach(b=>b.addEventListener("click",()=>speak(l.sentences[+b.dataset.loop][0],{loop:true})));}
  renderSents();
  $$("#speedSeg button",v).forEach(b=>b.addEventListener("click",()=>{speed=+b.dataset.speed;
    $$("#speedSeg button",v).forEach(x=>x.classList.toggle("active",x===b));toast("速度已设为 "+speed+"×");}));
  $("#toggleEn",v).addEventListener("click",e=>{showEn=!showEn;e.target.textContent=showEn?"隐藏英文原文":"显示英文原文";renderSents();});
  $("#toggleCn",v).addEventListener("click",e=>{showCn=!showCn;e.target.textContent=showCn?"隐藏中文翻译":"显示中文翻译";renderSents();});
  $("#playAll",v).addEventListener("click",()=>{let i=0;const playNext=()=>{if(i>=l.sentences.length)return;
    const u=new SpeechSynthesisUtterance(l.sentences[i][0]);u.lang="en-US";u.rate=S.settings.rate*speed;
    u.onend=()=>{i++;setTimeout(playNext,500);};speechSynthesis.speak(u);};
    stopSpeak();playNext();});
  $("#dictPlay",v).addEventListener("click",()=>speak(l.sentences[+$("#dictIdx",v).value][0]));
  $("#dictCheck",v).addEventListener("click",()=>{const target=l.sentences[+$("#dictIdx",v).value][0];
    const norm=s=>s.toLowerCase().replace(/[^a-z ]/g,"").replace(/\s+/g," ").trim();
    const right=norm($("#dictInput",v).value)===norm(target);recordAnswer("听力",right);
    if(!right)addWrong("听力","听写："+target,[],0,"正确原文："+target);
    $("#dictFb",v).innerHTML=`<div class="feedback ${right?"":"bad"}">${right?"听写完全正确 ✓":"有出入，正确原文是：<b>"+esc(target)+"</b>"}</div>`;});
  $("#doneListen",v).addEventListener("click",()=>{S.listeningDone[idx]=!S.listeningDone[idx];if(S.listeningDone[idx])S.growth+=6;save();go("listening",idx);});
}
// ---------- 阅读 ----------
VIEWS.reading=function(v,arg){
  if(arg!==undefined&&arg!==null&&arg!=="")return readingDetail(v,+arg);
  v.innerHTML=`<h1>阅读</h1><p class="sub">点任意单词看释义和发音，逐句翻译可开关，生词一键收藏。</p>
  ${READING.map((r,i)=>`<div class="card"><span class="chip">${esc(r.level)}</span><h3 style="margin:.4em 0">${esc(r.title)}</h3>
  <button class="btn small" data-read="${i}">开始阅读</button></div>`).join("")}`;
  $$("[data-read]",v).forEach(b=>b.addEventListener("click",()=>go("reading",b.dataset.read)));
};
function readingDetail(v,idx){const r=READING[idx];if(!r)return go("reading");
  let showCn=false;
  function render(){v.innerHTML=`<button class="btn ghost small" data-act="go" data-view="reading">← 返回阅读</button>
  <h1 style="font-size:1.3rem">${esc(r.title)}</h1>
  <div class="btn-row"><button class="btn ghost small" id="toggleCn">${showCn?"隐藏逐句翻译":"显示逐句翻译"}</button>
  <button class="btn ghost small" data-act="speak" data-text="${esc(r.sentences.map(s=>s[0]).join(" "))}">▶ 朗读全文</button></div>
  <div class="card">${r.sentences.map(([en,cn])=>`<p>${en.split(" ").map(wd=>`<span class="word-tap" data-word="${esc(wd.replace(/[^A-Za-z'-]/g,""))}">${esc(wd)}</span>`).join(" ")}
    ${showCn?`<br><span class="sub">${esc(cn)}</span>`:""}</p>`).join("")}
  <div id="wordInfo"><p class="sub">点任意单词查看释义。</p></div></div>
  <h2>理解题（原创模拟题）</h2><div class="card" id="rQuiz"></div>`;
    $("#toggleCn",v).addEventListener("click",()=>{showCn=!showCn;render();});
    $$("[data-word]",v).forEach(s=>s.addEventListener("click",()=>{const wd=s.dataset.word.toLowerCase();if(!wd)return;
      const found=WORDS.find(w=>w.w===wd);
      $("#wordInfo",v).innerHTML=`<div class="feedback"><b>${esc(wd)}</b> ${found?esc(found.ipa)+" "+esc(found.pos)+" "+esc(found.cn):"（本站词库未收录，先听发音跟读）"}
      <button class="speak-btn" data-act="speak" data-text="${esc(wd)}">▶ 发音</button>
      <button class="speak-btn" id="collectWord">☆ 收藏生词</button></div>`;
      speak(wd);
      $("#collectWord",v).addEventListener("click",()=>{if(found){const st=S.words[wd]=S.words[wd]||{stage:0};st.fav=true;}
        else if(!S.customWords.includes(wd))S.customWords.push(wd);save();toast("已收藏生词 "+wd);});}));
    let qi=0;function renderQ(){if(qi>=r.quiz.length){$("#rQuiz",v).innerHTML='<p class="sub">理解题完成 ✿</p>';return;}
      const [q,opts,ans,why]=r.quiz[qi];
      $("#rQuiz",v).innerHTML=`<p><b>${esc(q)}</b></p>${opts.map((o,i)=>`<button class="opt" data-i="${i}">${esc(o)}</button>`).join("")}<div id="rFb"></div>`;
      $$("#rQuiz .opt",v).forEach(b=>b.addEventListener("click",()=>{const i=+b.dataset.i,right=i===ans;
        recordAnswer("阅读",right);if(!right)addWrong("阅读",q,opts,ans,why);
        $$("#rQuiz .opt",v).forEach((o,j)=>{o.disabled=true;if(j===ans)o.classList.add("right");else if(j===i)o.classList.add("wrong");});
        $("#rFb",v).innerHTML=`<div class="feedback ${right?"":"bad"}">${right?"答对了 ✓":"答错了"} ${esc(why)}</div><button class="btn" id="rNext">下一题</button>`;
        $("#rNext",v).addEventListener("click",()=>{qi++;renderQ();});}));}
    renderQ();}
  render();
}
// ---------- 口语 ----------
VIEWS.speaking=function(v,arg){
  if(arg!==undefined&&arg!==null&&arg!==""){const s=SPEAKING[+arg];if(!s)return go("speaking");
    v.innerHTML=`<button class="btn ghost small" data-act="go" data-view="speaking">← 返回口语场景</button>
    <h1>${esc(s.scene)}</h1><p class="sub">逐句听原音、跟读、录音回放对比。本站没有 AI 发音评分，不会编造分数。</p>
    ${s.lines.map(([en,cn])=>`<div class="card" style="padding:14px 18px"><span class="en"><b>${esc(en)}</b></span>
      <button class="speak-btn" data-act="speak" data-text="${esc(en)}">▶ 原音</button>
      <button class="speak-btn" data-act="speak" data-text="${esc(en)}" data-slow="1">🐢 慢速</button>
      <br><span class="sub">${esc(cn)}</span></div>`).join("")}
    <div class="card"><b>录音跟读</b>${recHTML(s.lines[0][0])}</div>`;return;}
  v.innerHTML=`<h1>口语训练</h1><p class="sub">真实生活场景，逐句跟读 + 录音回放。无发音评分，自己对比原音。</p>
  <div class="grid">${SPEAKING.map((s,i)=>`<button class="tile" data-scene="${i}"><span class="t-ico">❀</span>${esc(s.scene)}<small>${s.lines.length} 句对话</small></button>`).join("")}</div>
  <div class="card"><b>更多场景</b><p class="sub">机场旅行、酒店入住、健身房、工作面试、日常聊天将在后续版本加入。</p></div>`;
  $$("[data-scene]",v).forEach(b=>b.addEventListener("click",()=>go("speaking",b.dataset.scene)));
};
// ---------- 写作 / 翻译 ----------
VIEWS.writing=function(v){
  const d=todayStr();
  v.innerHTML=`<h1>写作</h1>
  <div class="card"><b>每日英语日记</b><p class="sub">哪怕只写一句也好。保存在本机浏览器。</p>
    <textarea id="diary" placeholder="Today I ...">${esc(S.diary[d]||"")}</textarea>
    <div class="btn-row"><button class="btn small" id="saveDiary">保存日记</button>
    <button class="btn ghost small" id="speakDiary">▶ 朗读我的日记</button></div>
    <p class="sub">已写日记 ${Object.keys(S.diary).filter(k=>S.diary[k]).length} 天</p></div>
  <h2>造句练习</h2>
  ${WRITING_PROMPTS.map((p,i)=>`<div class="card"><p>${esc(p.prompt)}</p>
    <input type="text" id="wp${i}" placeholder="在这里写你的句子" autocapitalize="none">
    <div class="btn-row"><button class="btn small" data-wp="${i}">检查</button></div><div id="wpFb${i}"></div></div>`).join("")}
  <h2>范文与表达积累</h2>
  ${ESSAYS.map(e=>`<div class="card"><b>${esc(e.title)}</b><p>${esc(e.body)}</p>
    <button class="btn ghost small" data-act="speak" data-text="${esc(e.body)}">▶ 朗读范文</button>
    <p class="sub">${esc(e.note)}</p></div>`).join("")}
  <div class="card"><b>看图写句子 / 四级作文</b><p class="sub">四级作文题目与范文在四级专区；看图写句将在后续版本加入。</p>
  <button class="btn ghost small" data-act="go" data-view="cet4">去四级专区</button></div>`;
  $("#saveDiary",v).addEventListener("click",()=>{S.diary[d]=$("#diary",v).value;S.growth+=3;save();toast("日记已保存 ✿");});
  $("#speakDiary",v).addEventListener("click",()=>{const t=$("#diary",v).value.trim();t?speak(t):toast("先写一句日记吧");});
  $$("[data-wp]",v).forEach(b=>b.addEventListener("click",()=>{const i=+b.dataset.wp,p=WRITING_PROMPTS[i];
    const val=$("#wp"+i,v).value.toLowerCase(),right=val.includes(p.key);recordAnswer("写作",right);
    $("#wpFb"+i,v).innerHTML=`<div class="feedback ${right?"":"bad"}">${right?"用上了目标表达 ✓":"还没用上「"+esc(p.key)+"」，再试试。"} 参考句：${esc(p.sample)}</div>`;}));
};
VIEWS.translate=function(v){
  let idx=0;
  function render(){const t=TRANSLATE[idx%TRANSLATE.length];
    v.innerHTML=`<h1>翻译练习</h1><p class="sub">把中文译成英文。判分按关键词匹配，最后看参考答案对照。四级汉译英专项在四级专区。</p>
    <div class="card"><p style="font-size:1.15rem"><b>${esc(t.cn)}</b></p>
    <input type="text" id="trInput" placeholder="输入你的英文翻译" autocapitalize="none">
    <div class="btn-row"><button class="btn" id="trCheck">检查</button>
    <button class="btn ghost" id="trNext">换一句</button></div><div id="trFb"></div></div>`;
    $("#trNext",v).addEventListener("click",()=>{idx++;render();});
    $("#trCheck",v).addEventListener("click",()=>{const val=$("#trInput",v).value.toLowerCase();
      const hit=t.keys.filter(k=>val.includes(k));const right=hit.length===t.keys.length;
      recordAnswer("翻译",right);if(!right)addWrong("翻译",t.cn,[],0,"参考答案："+t.en);
      $("#trFb",v).innerHTML=`<div class="feedback ${right?"":"bad"}">关键词命中 ${hit.length}/${t.keys.length}。
      参考答案：<b>${esc(t.en)}</b><button class="speak-btn" data-act="speak" data-text="${esc(t.en)}">▶ 听</button></div>`;});}
  render();
};
// ---------- 四级专区 ----------
VIEWS.cet4=function(v){
  const m=CET4_MOCK;
  v.innerHTML=`<h1>四级专区</h1><p class="sub">以下练习均为<b>原创模拟题</b>，不是历年真题。真题请使用官方资料。</p>
  <div class="card"><b>四级核心词汇</b><p class="sub">本站词库从基础高频过渡到四级词（共 ${WORDS.length} 词，后续扩充）。</p>
  <button class="btn small" data-act="go" data-view="words">去背单词</button>
  <button class="btn ghost small" data-act="go" data-view="listening">四级听力预备</button></div>
  <div class="card"><b>${esc(m.cloze.title)}</b><p>${esc(m.cloze.passage)}</p>
    <p class="sub">词库：${m.cloze.options.join(" / ")}</p>
    ${m.cloze.answers.map((_,i)=>`<label class="f">第 ${i+1} 空</label><select id="cloze${i}"><option value="">请选择</option>${m.cloze.options.map(o=>`<option>${o}</option>`).join("")}</select>`).join("")}
    <div class="btn-row"><button class="btn small" id="clozeCheck">检查选词填空</button></div><div id="clozeFb"></div></div>
  <div class="card"><b>${esc(m.reading.title)}</b><p>${esc(m.reading.passage)}</p><div id="cetRead"></div></div>
  <div class="card"><b>${esc(m.translate.title)}</b><p>${esc(m.translate.cn)}</p>
    <input type="text" id="cetTr" placeholder="输入你的翻译" autocapitalize="none">
    <div class="btn-row"><button class="btn small" id="cetTrCheck">检查汉译英</button></div><div id="cetTrFb"></div></div>
  <div class="card"><b>${esc(m.essay.title)}</b><p class="sub">先自己写 30 分钟，再看范文对照。</p>
    <textarea id="cetEssay" placeholder="Write your essay here..."></textarea>
    <div class="btn-row"><button class="btn ghost small" id="showSample">看范文</button></div>
    <div id="sampleBox"></div></div>
  <div class="card"><b>刘晓艳老师四级课程进度</b>
    <label class="f">当前学到哪里</label><input type="text" id="liuText" value="${esc(S.liuCourse.text)}" placeholder="例如：阅读课第 3 节">
    <label class="f">完成百分比：<span id="liuPctVal">${S.liuCourse.pct}</span>%</label>
    <input type="range" id="liuPct" min="0" max="100" value="${S.liuCourse.pct}">
    <div class="btn-row"><button class="btn small" id="liuSave">保存进度</button></div></div>
  <div class="card"><b>模拟成绩记录</b><p class="sub">手动录入你做模拟卷的分数，看趋势。</p>
    <div id="scoreChart"></div>
    <label class="f">日期</label><input type="date" id="scoreDate" value="${todayStr()}">
    <label class="f">分数（满分 710）</label><input type="number" id="scoreVal" min="0" max="710" placeholder="例如 425">
    <div class="btn-row"><button class="btn small" id="scoreAdd">录入成绩</button></div>
    <div id="scoreList"></div></div>
  <div class="card"><b>薄弱知识点分析</b><div id="weakBox"></div></div>`;
  $("#clozeCheck",v).addEventListener("click",()=>{let right=0;
    m.cloze.answers.forEach((a,i)=>{if($("#cloze"+i,v).value===a)right++;});
    recordAnswer("阅读",right===m.cloze.answers.length);
    if(right<m.cloze.answers.length)addWrong("阅读","选词填空："+m.cloze.passage,[],0,"答案顺序："+m.cloze.answers.join(", "));
    $("#clozeFb",v).innerHTML=`<div class="feedback ${right===4?"":"bad"}">答对 ${right}/4。正确答案顺序：${m.cloze.answers.join(" → ")}</div>`;});
  const [q,opts,ans,why]=m.reading.quiz[0];
  $("#cetRead",v).innerHTML=`<p><b>${esc(q)}</b></p>${opts.map((o,i)=>`<button class="opt" data-i="${i}">${esc(o)}</button>`).join("")}<div id="cetReadFb"></div>`;
  $$("#cetRead .opt",v).forEach(b=>b.addEventListener("click",()=>{const i=+b.dataset.i,right=i===ans;
    recordAnswer("阅读",right);if(!right)addWrong("阅读",q,opts,ans,why);
    $$("#cetRead .opt",v).forEach((o,j)=>{o.disabled=true;if(j===ans)o.classList.add("right");else if(j===i)o.classList.add("wrong");});
    $("#cetReadFb",v).innerHTML=`<div class="feedback ${right?"":"bad"}">${right?"答对了 ✓":"答错了"} ${esc(why)}</div>`;}));
  $("#cetTrCheck",v).addEventListener("click",()=>{const val=$("#cetTr",v).value.toLowerCase();
    const hit=m.translate.keys.filter(k=>val.includes(k));recordAnswer("翻译",hit.length===m.translate.keys.length);
    $("#cetTrFb",v).innerHTML=`<div class="feedback ${hit.length===3?"":"bad"}">关键词命中 ${hit.length}/3。参考：<b>${esc(m.translate.en)}</b></div>`;});
  $("#showSample",v).addEventListener("click",()=>{$("#sampleBox",v).innerHTML=`<div class="ex">${esc(m.essay.sample)}</div>`;});
  $("#liuPct",v).addEventListener("input",e=>$("#liuPctVal",v).textContent=e.target.value);
  $("#liuSave",v).addEventListener("click",()=>{S.liuCourse={text:$("#liuText",v).value.trim(),pct:+$("#liuPct",v).value};save();toast("课程进度已保存");});
  function renderScores(){const sc=[...S.scores].sort((a,b)=>a.date.localeCompare(b.date));
    $("#scoreList",v).innerHTML=sc.length?sc.map((s,i)=>`<div class="line-row"><span>${esc(s.date)}</span><span><b>${s.score}</b> 分 <button class="speak-btn" data-del-score="${i}">删除</button></span></div>`).join(""):'<p class="sub">还没有成绩记录。</p>';
    $$("[data-del-score]",v).forEach(b=>b.addEventListener("click",()=>{S.scores.splice(S.scores.indexOf(sc[+b.dataset.delScore]),1);save();renderScores();}));
    if(sc.length<2){$("#scoreChart",v).innerHTML='<p class="sub">录入至少 2 次成绩后显示趋势图。</p>';return;}
    const W=320,H=120,max=710,pts=sc.map((s,i)=>`${20+i*(W-40)/(sc.length-1)},${H-15-(s.score/max)*(H-35)}`).join(" ");
    $("#scoreChart",v).innerHTML=`<svg viewBox="0 0 ${W} ${H}" style="width:100%"><polyline points="${pts}" fill="none" stroke="#e58aa5" stroke-width="3" stroke-linecap="round"/>
    ${sc.map((s,i)=>`<circle cx="${20+i*(W-40)/(sc.length-1)}" cy="${H-15-(s.score/max)*(H-35)}" r="4" fill="#f2a7bb"/><text x="${20+i*(W-40)/(sc.length-1)}" y="${H-22-(s.score/max)*(H-35)}" text-anchor="middle" font-size="11" fill="currentColor">${s.score}</text>`).join("")}</svg>`;}
  renderScores();
  $("#scoreAdd",v).addEventListener("click",()=>{const val=+$("#scoreVal",v).value,date=$("#scoreDate",v).value;
    if(!date||!(val>=0&&val<=710)){toast("请填写日期和 0–710 的分数");return;}
    S.scores.push({date,score:val});save();renderScores();toast("成绩已录入");});
  const weak=Object.entries(S.moduleStats).map(([c,s])=>[c,s.right+s.wrong?s.right/(s.right+s.wrong):1,s.right+s.wrong])
    .filter(([, ,t])=>t>0).sort((a,b)=>a[1]-b[1]);
  $("#weakBox",v).innerHTML=weak.length?weak.map(([c,r,t])=>`<div class="line-row"><span>${esc(c)}</span><span>正确率 ${Math.round(r*100)}%（${t} 题）</span></div>`).join("")
    +`<p class="sub">最需要加强：<b>${esc(weak[0][0])}</b>，建议在每日计划里优先安排。</p>`:'<p class="sub">还没有答题数据，先去做几道题再来看分析。</p>';
};
// ---------- 每日计划 ----------
VIEWS.plan=function(v){
  const tasks=todayTasks(),d=todayStr(),yesterday=addDays(d,-1);
  const yTasks=S.tasks[yesterday]?PLAN_MODES[S.tasks[yesterday].mode].tasks.filter(([id])=>!S.tasks[yesterday].done[id]):[];
  v.innerHTML=`<h1>每日学习计划</h1><p class="sub">根据你的节奏选模式。每日包含词汇、语法、听力、阅读，并穿插音标、口语、写作。</p>
  <div class="seg" id="planModes">${Object.entries(PLAN_MODES).map(([k,m])=>`<button data-mode="${k}" class="${S.settings.planMode===k?"active":""}">${m.name} ${m.min}分钟</button>`).join("")}</div>
  <div class="card" style="padding:8px 18px">
    <div class="line-row"><span>今日状态</span><button class="btn ghost small" id="pauseBtn">${S.tasks[d]&&S.tasks[d].paused?"▶ 继续学习":"⏸ 暂停今日计划"}</button></div>
    ${tasks.map(t=>`<div class="task ${t.done?"done":""}"><button class="check" data-task="${t.id}">${t.done?"✓":""}</button>
      <span class="task-name" data-act="go" data-view="${t.view}">${esc(t.name)}</span><small>约 ${t.min} 分钟</small></div>`).join("")}
  </div>
  <div class="card"><b>补学：昨日未完成</b>
  ${yTasks.length?yTasks.map(([id,name,min,view])=>`<div class="line-row"><span>${esc(name)}（约 ${min} 分钟）</span><button class="btn ghost small" data-act="go" data-view="${view}">去补学</button></div>`).join("")
    :'<p class="sub">昨天没有未完成的任务，或昨天还没有计划记录。</p>'}</div>`;
  $$("#planModes button",v).forEach(b=>b.addEventListener("click",()=>{S.settings.planMode=b.dataset.mode;save();go("plan");}));
  $$("[data-task]",v).forEach(b=>b.addEventListener("click",()=>{S.tasks[d].done[b.dataset.task]=!S.tasks[d].done[b.dataset.task];
    if(S.tasks[d].done[b.dataset.task]){S.growth+=5;S.checkins[d]=true;}save();go("plan");}));
  $("#pauseBtn",v).addEventListener("click",()=>{if(!S.tasks[d])todayTasks();S.tasks[d].paused=!S.tasks[d].paused;save();
    toast(S.tasks[d].paused?"已暂停，休息一下也没关系":"继续学习，加油 ✿");go("plan");});
};
// ---------- 错题本 ----------
VIEWS.wrong=function(v){
  const cats=["全部","单词","音标","语法","听力","阅读","写作","翻译"];
  let filter="全部";
  function render(){const list=S.wrong.filter(w=>filter==="全部"||w.cat===filter);
    v.innerHTML=`<h1>智能错题本</h1><p class="sub">所有答错的题自动收录。重练答对或标记掌握后可移出。</p>
    <div class="seg" id="wrongCats">${cats.map(c=>`<button data-cat="${c}" class="${filter===c?"active":""}">${c}</button>`).join("")}</div>
    ${list.length?list.map(w=>`<div class="card"><span class="chip">${esc(w.cat)}</span><span class="chip green">错 ${w.count} 次</span>
      <span class="sub">${esc(w.at)}</span><p><b>${esc(w.q)}</b></p>
      ${w.options&&w.options.length?`<p class="sub">选项：${w.options.map(esc).join(" / ")}<br>正确答案：<b>${esc(w.options[w.ans]||"")}</b></p>`:""}
      <p class="sub">解析：${esc(w.why)}</p>
      <div class="btn-row"><button class="btn ghost small" data-fav="${w.id}">${w.fav?"★ 已收藏":"☆ 收藏"}</button>
      <button class="btn ghost small" data-retry="${w.id}">重练</button>
      <button class="btn green small" data-master="${w.id}">已掌握，移出</button></div>
      <div id="retry-${w.id}"></div></div>`).join(""):'<div class="card empty">✿ 这个分类暂时没有错题，继续保持。</div>'}`;
    $$("#wrongCats button",v).forEach(b=>b.addEventListener("click",()=>{filter=b.dataset.cat;render();}));
    $$("[data-fav]",v).forEach(b=>b.addEventListener("click",()=>{const w=S.wrong.find(x=>String(x.id)===b.dataset.fav);w.fav=!w.fav;save();render();}));
    $$("[data-master]",v).forEach(b=>b.addEventListener("click",()=>{S.wrong=S.wrong.filter(x=>String(x.id)!==b.dataset.master);S.growth+=4;save();toast("已移出错题本，花园成长 +4 🌱");render();}));
    $$("[data-retry]",v).forEach(b=>b.addEventListener("click",()=>{const w=S.wrong.find(x=>String(x.id)===b.dataset.retry);
      const box=document.getElementById("retry-"+w.id);
      if(!w.options||w.options.length<2){box.innerHTML=`<div class="feedback">这道题没有选项可重练，请看解析复习：${esc(w.why)}</div>`;return;}
      box.innerHTML=`<p><b>重练：</b>${esc(w.q)}</p>${w.options.map((o,i)=>`<button class="opt" data-i="${i}">${esc(o)}</button>`).join("")}<div class="retryFb"></div>`;
      $$(".opt",box).forEach(o=>o.addEventListener("click",()=>{const i=+o.dataset.i,right=i===w.ans;
        recordAnswer(w.cat,right);
        $$(".opt",box).forEach((x,j)=>{x.disabled=true;if(j===w.ans)x.classList.add("right");else if(j===i)x.classList.add("wrong");});
        $(".retryFb",box).innerHTML=`<div class="feedback ${right?"":"bad"}">${right?"答对了，可以点「已掌握」移出 ✓":"还是错了："+esc(w.why)}</div>`;}));}));}
  render();
};
// ---------- 统计与花园 ----------
function gardenSVG(growth){
  const stage=growth>=120?4:growth>=70?3:growth>=35?2:growth>=12?1:0;
  const names=["种子","发芽","长叶","含苞","开花"];
  const monthFlower=["梅花","樱花","桃花","郁金香","蔷薇","绣球","荷花","向日葵","桂花","菊花","山茶","水仙"][new Date().getMonth()];
  const petals=stage>=4?`<g fill="#f2a7bb"><ellipse cx="100" cy="42" rx="14" ry="20"/><ellipse cx="100" cy="86" rx="14" ry="20"/><ellipse cx="78" cy="64" rx="20" ry="14"/><ellipse cx="122" cy="64" rx="20" ry="14"/></g><circle cx="100" cy="64" r="11" fill="#f7d774"/>`
    :stage===3?`<ellipse cx="100" cy="58" rx="15" ry="22" fill="#f2a7bb"/>`:"";
  const leaves=stage>=2?`<path d="M100 130 Q70 115 62 92 Q92 96 100 118" fill="#a8cbb0"/><path d="M100 142 Q132 128 140 104 Q108 108 100 132" fill="#8fbc9c"/>`:"";
  const sprout=stage>=1?`<path d="M100 158 Q100 120 100 ${stage>=3?82:104}" stroke="#7fae8b" stroke-width="6" fill="none" stroke-linecap="round"/>`:"";
  const seed=stage===0?`<ellipse cx="100" cy="156" rx="11" ry="8" fill="#c9a186"/>`:"";
  return {svg:`<svg viewBox="0 0 200 190" style="width:200px;max-width:70vw">${petals}${leaves}${sprout}${seed}
    <path d="M40 168 Q100 152 160 168 L150 186 L50 186 Z" fill="#e8c4b8"/></svg>`,
    label:`成长阶段：${names[stage]} · 成长值 ${growth} · 本月花卉：${monthFlower}`};
}
VIEWS.stats=function(v){
  const now=new Date(),y=now.getFullYear(),mo=now.getMonth();
  const first=new Date(y,mo,1),days=new Date(y,mo+1,0).getDate(),startDow=(first.getDay()+6)%7;
  let cal="";["一","二","三","四","五","六","日"].forEach(d=>cal+=`<div class="dow">${d}</div>`);
  for(let i=0;i<startDow;i++)cal+="<div></div>";
  for(let d=1;d<=days;d++){const ds=`${y}-${String(mo+1).padStart(2,"0")}-${String(d).padStart(2,"0")}`;
    cal+=`<div class="${S.checkins[ds]?"on":""} ${ds===todayStr()?"today":""}">${d}${S.checkins[ds]?" ✿":""}</div>`;}
  const totalSec=Object.values(S.studySec).reduce((a,b)=>a+b,0);
  const sumRange=n=>{let sec=0,daysOn=0;for(let i=0;i<n;i++){const ds=addDays(todayStr(),-i);sec+=S.studySec[ds]||0;if(S.checkins[ds])daysOn++;}return{sec,daysOn};};
  const wk=sumRange(7),mt=sumRange(30);
  const cats=["单词","音标","语法","听力","阅读","写作","翻译"];
  const acc=cats.map(c=>{const s=S.moduleStats[c];return s&&s.right+s.wrong?s.right/(s.right+s.wrong):null;});
  const hasData=acc.some(a=>a!==null);
  let radar="";
  if(hasData){const cx=110,cy=100,R=72,n=cats.length;
    const pt=(i,r)=>`${cx+r*Math.cos(-Math.PI/2+i*2*Math.PI/n)},${cy+r*Math.sin(-Math.PI/2+i*2*Math.PI/n)}`;
    radar=`<svg viewBox="0 0 220 205" style="width:250px;max-width:80vw">
    ${[0.33,0.66,1].map(f=>`<polygon points="${cats.map((_,i)=>pt(i,R*f)).join(" ")}" fill="none" stroke="#f0d5dc"/>`).join("")}
    <polygon points="${cats.map((_,i)=>pt(i,R*(acc[i]??0))).join(" ")}" fill="rgba(242,167,187,.45)" stroke="#e58aa5" stroke-width="2"/>
    ${cats.map((c,i)=>{const[x,y]=pt(i,R+18).split(",");return `<text x="${x}" y="${y}" text-anchor="middle" font-size="12" fill="currentColor">${c}${acc[i]===null?"":" "+Math.round(acc[i]*100)+"%"}</text>`;}).join("")}</svg>`;}
  const g=gardenSVG(S.growth);
  const badges=[["🌱","初次打卡",Object.keys(S.checkins).length>=1],["🔥","连续 3 天",streak()>=3],
    ["🌸","连续 7 天",streak()>=7],["📚","掌握 10 词",masteredCount()>=10],["🎓","掌握 50 词",masteredCount()>=50],
    ["♪","学会 10 个音标",Object.values(S.phonLearned).filter(Boolean).length>=10],
    ["✎","完成 3 节语法",Object.values(S.lessonsDone).filter(Boolean).length>=3],
    ["🌻","成长值 100",S.growth>=100]];
  v.innerHTML=`<h1>学习统计与成长花园</h1>
  <div class="card garden-wrap"><h2 style="margin-top:0">我的成长花园</h2>${g.svg}
    <p class="sub">${g.label}<br>完成任务、答对题目、打卡都会增加成长值，让花慢慢开。</p></div>
  <div class="stat-row">
    <div class="stat"><b>${streak()}</b><span>连续天数</span></div>
    <div class="stat"><b>${fmtMin(totalSec)}</b><span>累计学习时长</span></div>
    <div class="stat"><b>${masteredCount()}</b><span>掌握单词</span></div>
    <div class="stat"><b>${S.wrong.length}</b><span>错题待复习</span></div>
  </div>
  <div class="card"><b>本周（近 7 天）</b><p class="sub">学习 ${wk.daysOn} 天 · 共 ${fmtMin(wk.sec)}</p>
  <b>本月（近 30 天）</b><p class="sub">学习 ${mt.daysOn} 天 · 共 ${fmtMin(mt.sec)}</p>
  <b>单词掌握进度</b><div class="progress" style="margin:8px 0"><i style="width:${WORDS.length?masteredCount()/WORDS.length*100:0}%"></i></div>
  <p class="sub">${masteredCount()} / ${WORDS.length} 词</p></div>
  <div class="card"><b>${y} 年 ${mo+1} 月打卡日历</b><div class="cal" style="margin-top:12px">${cal}</div></div>
  <div class="card" style="text-align:center"><b>能力雷达图</b>
  ${hasData?radar:'<p class="sub">还没有答题数据。去背单词、做练习后，这里会根据你的真实正确率生成雷达图。</p>'}
  ${cats.map((c,i)=>acc[i]!==null?`<div class="line-row"><span>${c}</span><span>正确率 ${Math.round(acc[i]*100)}%</span></div>`:"").join("")}</div>
  <h2>成就徽章</h2><div class="badge-grid">
  ${badges.map(([ico,name,got])=>`<div class="badge ${got?"got":""}"><span class="b-ico">${ico}</span>${name}<small>${got?"已解锁":"未解锁"}</small></div>`).join("")}</div>`;
};
// ---------- 我的 / 设置 ----------
VIEWS.me=function(v){
  v.innerHTML=`<h1>我的</h1>
  <div class="hero"><b>${esc(S.settings.nickname||"Bloom 学习者")} ✿</b>
  <p class="sub">连续学习 ${streak()} 天 · 成长值 ${S.growth} · 掌握单词 ${masteredCount()} 个</p>
  <button class="btn small" id="checkinBtn2">${S.checkins[todayStr()]?"✓ 今日已打卡":"今日打卡"}</button></div>
  <div class="grid">
    ${[["plan","✿","每日计划"],["stats","🌱","统计花园"],["wrong","✗","错题本"],["test","◎","水平测试"],["cet4","🎓","四级专区"],["settings","⚙","设置"]].map(([view,ico,name])=>`
    <button class="tile" data-act="go" data-view="${view}"><span class="t-ico">${ico}</span>${name}</button>`).join("")}
  </div>`;
  $("#checkinBtn2",v).addEventListener("click",()=>{if(S.checkins[todayStr()]){toast("今天已经打过卡啦");return;}
    S.checkins[todayStr()]=true;S.growth+=3;save();go("me");});
};
VIEWS.settings=function(v){
  const s=S.settings;
  v.innerHTML=`<h1>设置</h1><div class="card">
  <label class="f">昵称</label><input type="text" id="setNick" value="${esc(s.nickname)}" placeholder="你的昵称">
  <label class="f">每日学习目标（分钟）</label><input type="number" id="setGoal" value="${s.dailyGoalMin}" min="5" max="300">
  <label class="f">每日新单词数量</label><input type="number" id="setWords" value="${s.dailyWords}" min="1" max="50">
  <label class="f">发音速度：<span id="rateVal">${s.rate}</span>×</label>
  <input type="range" id="setRate" min="0.5" max="1.3" step="0.05" value="${s.rate}">
  <button class="btn ghost small" id="rateTest">▶ 试听发音速度</button>
  <label class="f">字体大小</label>
  <div class="seg" id="fontSeg">${[[15,"小"],[16,"标准"],[18,"大"]].map(([n,t])=>`<button data-font="${n}" class="${s.fontSize===n?"active":""}">${t}</button>`).join("")}</div>
  <label class="f">主题</label>
  <div class="seg" id="themeSeg">${[["auto","跟随系统"],["light","浅色"],["dark","深色"]].map(([n,t])=>`<button data-theme-set="${n}" class="${s.theme===n?"active":""}">${t}</button>`).join("")}</div>
  <label class="f">强调色</label>
  <div class="seg" id="accentSeg">${[["rose","樱花粉"],["green","浅绿色"],["lavender","淡紫色"]].map(([n,t])=>`<button data-accent="${n}" class="${s.accent===n?"active":""}">${t}</button>`).join("")}</div>
  <label class="f">四级考试日期</label><input type="date" id="setExam" value="${esc(s.examDate)}">
  <div class="switch-row"><span>学习提醒</span><span class="sub">网页无法主动推送，请把网站添加到主屏幕，每天打开打卡</span></div>
  <div class="btn-row"><button class="btn" id="saveSettings">保存设置</button></div></div>
  <div class="card"><b>数据备份与恢复</b>
  <p class="sub">学习记录保存在本机浏览器（localStorage）。导出 JSON 可备份，导入可恢复到另一台设备。</p>
  <div class="btn-row"><button class="btn ghost small" id="exportBtn">导出学习数据</button>
  <label class="btn ghost small" style="cursor:pointer">导入学习数据<input type="file" id="importFile" accept="application/json" hidden></label></div>
  <div class="btn-row"><button class="btn ghost small" id="resetBtn" style="color:#c05050;border-color:#e5a3a3">重置全部学习数据</button></div></div>`;
  $("#setRate",v).addEventListener("input",e=>$("#rateVal",v).textContent=e.target.value);
  $("#rateTest",v).addEventListener("click",()=>{const old=S.settings.rate;S.settings.rate=+$("#setRate",v).value;
    speak("Hello, let's learn English together.");S.settings.rate=old;});
  const segBind=(id,attr,fn)=>$$(id+" button",v).forEach(b=>b.addEventListener("click",()=>{
    $$(id+" button",v).forEach(x=>x.classList.toggle("active",x===b));fn(b.dataset[attr]);}));
  segBind("#fontSeg","font",val=>{S.settings.fontSize=+val;save();applyTheme();});
  segBind("#themeSeg","themeSet",val=>{S.settings.theme=val;save();applyTheme();});
  segBind("#accentSeg","accent",val=>{S.settings.accent=val;save();applyTheme();});
  $("#saveSettings",v).addEventListener("click",()=>{
    S.settings.nickname=$("#setNick",v).value.trim();
    S.settings.dailyGoalMin=Math.max(5,+$("#setGoal",v).value||45);
    S.settings.dailyWords=Math.min(50,Math.max(1,+$("#setWords",v).value||10));
    S.settings.rate=+$("#setRate",v).value;
    S.settings.examDate=$("#setExam",v).value;
    save();applyTheme();toast("设置已保存 ✿");});
  $("#exportBtn",v).addEventListener("click",()=>{
    const blob=new Blob([JSON.stringify(S,null,2)],{type:"application/json"});
    const a=document.createElement("a");a.href=URL.createObjectURL(blob);
    a.download="bloom-english-backup-"+todayStr()+".json";a.click();URL.revokeObjectURL(a.href);
    toast("已导出备份文件");});
  $("#importFile",v).addEventListener("change",e=>{const f=e.target.files[0];if(!f)return;
    f.text().then(txt=>{try{const data=JSON.parse(txt);
      if(!data||typeof data!=="object"||!("settings" in data))throw new Error("bad");
      S=Object.assign(DEFAULT_STATE(),data);S.settings=Object.assign(DEFAULT_STATE().settings,S.settings);
      save();applyTheme();toast("导入成功，学习记录已恢复");go("home");
    }catch(err){toast("导入失败：文件格式不正确");}});});
  $("#resetBtn",v).addEventListener("click",()=>{
    const m=modal(`<h2 style="margin-top:0">重置全部学习数据？</h2>
    <p class="sub">单词进度、错题、打卡、统计都会清空，无法恢复。建议先导出备份。</p>
    <div class="btn-row"><button class="btn ghost" data-act="closeModal">取消</button>
    <button class="btn" id="confirmReset" style="background:#c05050">确认重置</button></div>`);
    $("#confirmReset",m).addEventListener("click",()=>{S=DEFAULT_STATE();save();closeModal();applyTheme();toast("已重置，从新的种子开始 🌱");go("home");});});
};
// ---------- 初始化 ----------
applyTheme();
go("home");
if(!S.seenIntro&&!S.testResult){
  const m=modal(`<div style="text-align:center"><div style="font-size:2.4rem">✿</div>
  <h2 style="margin:.2em 0">欢迎来到 Bloom English</h2>
  <p class="sub">英语成长日记：陪你从音标和单词开始，一步步走向四级和自由交流。<br>先做一个 15 题小测试，看看你的薄弱项在哪里？</p>
  <div class="btn-row" style="justify-content:center">
    <button class="btn" id="introTest">开始水平测试</button>
    <button class="btn ghost" id="introSkip">跳过，先逛逛</button></div></div>`);
  $("#introTest",m).addEventListener("click",()=>{closeModal();go("test");});
  $("#introSkip",m).addEventListener("click",()=>{S.seenIntro=true;save();closeModal();});
}
if("serviceWorker" in navigator&&location.protocol.startsWith("http")){
  navigator.serviceWorker.register("sw.js").catch(()=>{});
}
