// Bloom English · 英语成长日记 — 原生 JS 单页应用，数据存 localStorage(bloom_v1)
"use strict";
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const todayStr=(d=new Date())=>BloomLogic.localDateStr(d); // 设备当地日历日，不用 UTC
const addDays=(str,n)=>BloomLogic.addDaysStr(str,n);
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
  phonLearned:{},listeningDone:{},readingDone:{},
  dailyPlan:{}, // date -> {review:[],fresh:[],freshPos,pos,mode} 当天新词名单/位置，刷新不改变配额
  dayProgress:{}, // day -> {phon,words,grammar,listening,reading,dictation,quiz} 日课完成情况
  rewarded:{}, // 一次性成长值发放记录，防重复计奖
  dayStart:"", // 7天日课起始日
  dialogue:{start:"",lessons:{}} // 口语优先七天课：起始日 + 每课 {step,turn,ratings,done,doneAt}
});
function normalizeState(raw){
  const st=Object.assign(DEFAULT_STATE(),raw&&typeof raw==="object"?raw:{});
  st.settings=Object.assign(DEFAULT_STATE().settings,st.settings||{});
  st.kkCourse=Object.assign({text:"",pct:0},st.kkCourse||{});
  st.liuCourse=Object.assign({text:"",pct:0},st.liuCourse||{});
  ["words","checkins","studySec","tasks","moduleStats","lessonsDone","diary","phonLearned","listeningDone","readingDone","dailyPlan","dayProgress","rewarded"].forEach(k=>{if(!st[k]||typeof st[k]!=="object")st[k]={};});
  st.dialogue=Object.assign({start:"",lessons:{}},st.dialogue&&typeof st.dialogue==="object"?st.dialogue:{});
  if(!st.dialogue.lessons||typeof st.dialogue.lessons!=="object")st.dialogue.lessons={};
  ["customWords","wrong","scores"].forEach(k=>{if(!Array.isArray(st[k]))st[k]=[];});
  return st;
}
let S;
try{S=normalizeState(JSON.parse(localStorage.getItem("bloom_v1")||"{}"));}catch(e){S=DEFAULT_STATE();}
const save=()=>{try{localStorage.setItem("bloom_v1",JSON.stringify(S));}catch(e){}};
function toast(msg){const t=$("#toast");t.textContent=msg;t.classList.add("show");clearTimeout(t._h);t._h=setTimeout(()=>t.classList.remove("show"),2600);}
// ---------- 语音 ----------
let loopTimer=null,speakToken=0,phonAudioEl=null;
function stopSpeak(){speakToken++;try{speechSynthesis.cancel();}catch(e){}clearInterval(loopTimer);
  stopSynth();
  if(phonAudioEl){try{phonAudioEl.pause();phonAudioEl.currentTime=0;}catch(e){}}}
function utter(text,opts,token,onend){
  const u=new SpeechSynthesisUtterance(text);u.lang="en-US";
  u.rate=(opts.slow?0.55:1)*(opts.rateMul||1)*(S.settings.rate||0.9);
  const v=speechSynthesis.getVoices().find(v=>/en[-_]US/i.test(v.lang))||speechSynthesis.getVoices().find(v=>/^en/i.test(v.lang));
  if(v)u.voice=v;
  u.onend=()=>{if(token===speakToken&&onend)onend();};
  u.onerror=u.onend;
  speechSynthesis.speak(u);
}
function speak(text,opts={}){try{
  stopSpeak();const token=speakToken;
  utter(text,opts,token);
  if(opts.loop){loopTimer=setInterval(()=>{if(token===speakToken&&!speechSynthesis.speaking)utter(text,opts,token);},1600);toast("循环播放中，再点任意播放键停止");}
}catch(e){toast("此浏览器不支持语音合成");}}
// 顺序播放多段（跟读三遍等），快速切换时 stopSpeak 取消旧队列
function speakSeq(items,opts={}){
  stopSpeak();const token=speakToken;let i=0;
  const next=()=>{if(token!==speakToken||i>=items.length)return;
    const it=items[i++];
    if(it.phon){const d=playPhon(it.phon,{inSeq:true,slow:opts.slow});setTimeout(next,d*1000+(opts.gap??450));}
    else if(it.audio){playAudioFile(it.audio,token,()=>setTimeout(next,opts.gap??450));}
    else{try{utter(it.text,opts,token,()=>setTimeout(next,opts.gap??450));}catch(e){toast("此浏览器不支持语音合成");}}};
  next();
}
function playAudioFile(src,token,onend){
  phonAudioEl=new Audio(src);
  phonAudioEl.onended=()=>{if(token===speakToken&&onend)onend();};
  phonAudioEl.onerror=()=>{toast("单音音频加载失败");if(onend)onend();};
  phonAudioEl.play().catch(()=>toast("音频播放被浏览器拦截，请再点一次"));
}
// 单音：PHON_AUDIO 有真人录音时优先播录音；否则用 WebAudio 按 PHON_SYNTH 参数合成示范音
// （共振峰/滤波噪声合成，非真人录音，界面如实标注；绝不用 TTS 读 IPA/字母冒充）
function phonAudioSrc(kk){return (typeof PHON_AUDIO!=="undefined"&&PHON_AUDIO[kk])?"audio/"+PHON_AUDIO[kk]:null;}
let audioCtx=null,masterGain=null,noiseBuf=null;const activeSynths=new Set();
function ensureAudio(){ // 必须在用户手势内创建/resume（iPhone Safari）
  if(!audioCtx){const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return null;
    audioCtx=new AC();masterGain=audioCtx.createGain();masterGain.gain.value=0.9;masterGain.connect(audioCtx.destination);}
  if(audioCtx.state==="suspended")audioCtx.resume();
  return audioCtx;
}
function getNoise(ctx){if(!noiseBuf){noiseBuf=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate);
  const d=noiseBuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;}return noiseBuf;}
function stopSynth(){activeSynths.forEach(s=>{try{const t=audioCtx.currentTime;
  s.out.gain.cancelScheduledValues(t);s.out.gain.setValueAtTime(s.out.gain.value,t);
  s.out.gain.linearRampToValueAtTime(0,t+0.03);
  s.srcs.forEach(n=>{try{n.stop(t+0.05);}catch(e){}});}catch(e){}});activeSynths.clear();}
function phonDur(kk,slow){const p=PHON_SYNTH[kk];if(!p)return 0.5;
  const base=p.type==="seq"?p.parts.reduce((a,x)=>a+phonDur(x,false)*0.75,0):p.dur;
  return base*(slow?1.6:1);}
// 在 t0 时刻合成一个单音，返回结束时间
function synthAt(ctx,out,kk,t0,slow,srcs){
  const p=PHON_SYNTH[kk];if(!p)return t0;
  const dur=(p.dur||0.4)*(slow?1.6:1);
  const env=(g,t,a,peak,r,d=dur)=>{g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(peak,t+a);
    g.gain.setValueAtTime(peak,Math.max(t+a,t+d-r));g.gain.linearRampToValueAtTime(0,t+d);};
  const noise=(t,d)=>{const s=ctx.createBufferSource();s.buffer=getNoise(ctx);s.loop=true;
    s.start(t);s.stop(t+d+0.05);srcs.push(s);return s;};
  const buzz=(t,d,f0)=>{const o=ctx.createOscillator();o.type="sawtooth";
    o.frequency.setValueAtTime(f0||122,t);o.frequency.linearRampToValueAtTime((f0||122)*0.92,t+d);
    o.start(t);o.stop(t+d+0.05);srcs.push(o);return o;};
  // 声源经三路并联共振峰带通（可滑动到 f2）
  const formantVoice=(t,d,f,f2,peak,lowpass)=>{
    const src=buzz(t,d),g=ctx.createGain();env(g,t,0.04,peak,Math.min(0.09,d*0.4),d);
    [1,0.55,0.28].forEach((amp,i)=>{const bp=ctx.createBiquadFilter();bp.type="bandpass";
      bp.frequency.setValueAtTime(f[i],t);bp.Q.value=Math.max(4,f[i]/(90+i*40));
      if(f2)bp.frequency.exponentialRampToValueAtTime(f2[i],t+d*0.92);
      const fg=ctx.createGain();fg.gain.value=amp;src.connect(bp);bp.connect(fg);fg.connect(g);});
    if(lowpass){const lp=ctx.createBiquadFilter();lp.type="lowpass";lp.frequency.value=lowpass;
      const lg=ctx.createGain();lg.gain.value=0.25;src.connect(lp);lp.connect(lg);lg.connect(g);}
    g.connect(out);};
  const fricNoise=(t,d,band,peak,voiced)=>{
    const src=noise(t,d),g=ctx.createGain();env(g,t,0.05,peak,Math.min(0.09,d*0.4),d);
    const hp=ctx.createBiquadFilter();hp.type="highpass";hp.frequency.value=band[0];
    const bp=ctx.createBiquadFilter();bp.type="bandpass";bp.frequency.value=band[1];bp.Q.value=0.8;
    src.connect(hp);hp.connect(bp);bp.connect(g);g.connect(out);
    if(voiced){const b=buzz(t,d,112),lp=ctx.createBiquadFilter();lp.type="lowpass";lp.frequency.value=420;
      const bg=ctx.createGain();env(bg,t,0.04,peak*0.55,Math.min(0.09,d*0.4),d);b.connect(lp);lp.connect(bg);bg.connect(out);}};
  if(p.type==="vowel"||p.type==="diphthong")formantVoice(t0,dur,p.f,p.f2,0.85);
  else if(p.type==="nasal")formantVoice(t0,dur,p.f,null,0.7,1300);
  else if(p.type==="approx")formantVoice(t0,dur,p.f,p.f2,0.75);
  else if(p.type==="fric")fricNoise(t0,dur,p.band,p.gain,p.voiced);
  else if(p.type==="stop"||p.type==="affricate"){
    const placeF={labial:800,alveolar:3800,velar:1900}[p.place||"alveolar"];
    let t=t0;
    if(p.voiced){const b=buzz(t,0.07,105),lp=ctx.createBiquadFilter();lp.type="lowpass";lp.frequency.value=300;
      const bg=ctx.createGain();bg.gain.setValueAtTime(0.16,t);bg.gain.linearRampToValueAtTime(0,t+0.07);
      b.connect(lp);lp.connect(bg);bg.connect(out);t+=0.05;} // voicing bar，闭塞期声带振动
    const burst=noise(t,0.03),bp=ctx.createBiquadFilter();bp.type="bandpass";bp.frequency.value=placeF;bp.Q.value=0.9;
    const bg2=ctx.createGain();bg2.gain.setValueAtTime(0.9,t);bg2.gain.exponentialRampToValueAtTime(0.01,t+0.03);
    burst.connect(bp);bp.connect(bg2);bg2.connect(out);
    if(p.type==="affricate"){fricNoise(t+0.02,dur-0.02,[1600,3000],p.voiced?0.6:0.85,p.voiced);}
    else if(p.asp>0.02){ // 清塞音送气噪声（不是元音尾巴）
      const a=noise(t+0.015,p.asp),hp=ctx.createBiquadFilter();hp.type="highpass";hp.frequency.value=2500;
      const ag=ctx.createGain();ag.gain.setValueAtTime(0.4,t+0.015);
      ag.gain.exponentialRampToValueAtTime(0.01,t+0.015+p.asp);
      a.connect(hp);hp.connect(ag);ag.connect(out);}
    // 部位共振峰短过渡（快速衰减，不构成 /ə/ 元音尾）
    const locus={labial:[350,800,2200],alveolar:[350,1700,2600],velar:[350,2300,2800]}[p.place||"alveolar"];
    formantVoice(t+0.01,0.07,locus,null,0.22);
    return t0+dur;
  }
  else if(p.type==="seq"){let t=t0;p.parts.forEach(x=>{t=synthAt(ctx,out,x,t,slow,srcs)-phonDur(x,slow)*0.25;});return t;}
  return t0+dur;
}
function playPhon(kk,opts={}){
  const src=phonAudioSrc(kk);
  if(!opts.inSeq)stopSpeak();
  if(src){playAudioFile(src,speakToken,opts.onend);return 0.8;}
  const ctx=ensureAudio();if(!ctx){toast("此浏览器不支持音频合成");return 0;}
  const out=ctx.createGain();out.gain.value=1;out.connect(masterGain);
  const entry={out,srcs:[]};activeSynths.add(entry);
  const end=synthAt(ctx,out,kk,ctx.currentTime+0.02,opts.slow,entry.srcs);
  const dur=Math.max(0.1,end-ctx.currentTime);
  setTimeout(()=>activeSynths.delete(entry),dur*1000+200);
  if(opts.loop){const token=speakToken;
    loopTimer=setInterval(()=>{if(token===speakToken)playPhon(kk,{slow:opts.slow,inSeq:true});},dur*1000+550);
    toast("循环播放单音中，点「停止」结束");}
  if(opts.onend)setTimeout(opts.onend,dur*1000);
  return dur;
}
function phonBtnHTML(kk,label){
  return `<button class="btn ghost small" data-phon-single="${esc(kk)}">${label||"▶ 单音 /"+esc(kk)+"/"}</button>`;
}
// ---------- 录音 ----------
let recorder=null,recChunks=[],recUrl=null;
async function startRec(btn){try{
  if(!navigator.mediaDevices||!window.MediaRecorder){toast("此浏览器不支持录音，请用 Safari/Chrome 最新版");return;}
  const stream=await navigator.mediaDevices.getUserMedia({audio:true});
  recChunks=[];recorder=new MediaRecorder(stream);
  recorder.ondataavailable=e=>recChunks.push(e.data);
  recorder.onstop=()=>{stream.getTracks().forEach(t=>t.stop());recUrl=URL.createObjectURL(new Blob(recChunks,{type:recorder.mimeType||"audio/webm"}));toast("录音完成，点「回放我的录音」听");};
  recorder.start();btn.textContent="■ 停止录音";btn.dataset.rec="1";
}catch(e){toast("没拿到麦克风权限也没关系，不录音一样能跟读练习");}}
function stopRec(btn){if(recorder&&recorder.state==="recording")recorder.stop();btn.textContent="● 开始录音";delete btn.dataset.rec;}
function playRec(){if(!recUrl){toast("还没有录音，先录一段");return;}new Audio(recUrl).play();}
function recHTML(origText){return `<div class="btn-row">
  <button class="btn ghost small" data-act="rec">● 开始录音</button>
  <button class="btn ghost small" data-act="playrec">▶ 回放我的录音</button>
  ${origText?`<button class="btn ghost small" data-act="speak" data-text="${esc(origText)}">▶ 原音对比</button>`:""}
  </div><p class="sub">录音只保存在本次打开的页面里，不上传。没有发音评分，请自己对比原音听差别。</p>`;}
// ---------- 学习计时（页面可见时真实累计） ----------
setInterval(()=>{if(document.visibilityState!=="visible")return;const d=todayStr();
  if(S.tasks[d]&&S.tasks[d].paused)return; // 暂停计划时同步暂停计时
  S.studySec[d]=(S.studySec[d]||0)+1;if(S.studySec[d]%15===0)save();},1000);
window.addEventListener("beforeunload",save);
// ---------- 统计辅助 ----------
function streak(){let n=0,d=todayStr();if(!S.checkins[d])d=addDays(d,-1);while(S.checkins[d]){n++;d=addDays(d,-1);}return n;}
function masteredCount(){return Object.values(S.words).filter(w=>(w.stage||0)>=3||w.familiar==="known").length;}
function dueWords(){const t=todayStr();return WORDS.filter(w=>{const st=S.words[w.w];return st&&st.due&&st.due<=t;});}
const onceScore=BloomLogic.makeOnceScorer();
// 同一次作答只计分一次：传入唯一 key 时重复调用直接忽略（连点检查按钮无效）
function recordAnswer(cat,right,key){
  if(key&&!onceScore(key))return false;
  const m=S.moduleStats[cat]=S.moduleStats[cat]||{right:0,wrong:0};right?m.right++:m.wrong++;
  if(right)S.growth+=2;save();return true;
}
// 一次性成长值：同一 key 只发一次（同类课/任务不重复计奖）
function awardOnce(key,points){if(S.rewarded[key])return false;S.rewarded[key]=todayStr();S.growth+=points;save();return true;}
function addWrong(cat,q,options,ans,why,extra={}){
  const item=Object.assign({id:Date.now()+Math.random(),key:cat+"|"+q,cat,q,options:options||[],ans,why,
    count:1,fav:false,at:todayStr(),source:extra.source||cat,type:extra.type||(options&&options.length>=2?"choice":"text")},extra);
  BloomLogic.upsertWrong(S.wrong,item);save();return item;
}
const INTERVALS=BloomLogic.INTERVALS;
function srsUpdate(word,right){
  const st=S.words[word]=S.words[word]||{stage:0,seen:true};
  const next=BloomLogic.srsNext(st.stage||0,right,todayStr());
  st.seen=true;st.stage=next.stage;st.due=next.due;save();
  return next; // {stage,interval,due}
}
function fmtMin(sec){return Math.floor(sec/60)+" 分钟";}
// ---------- 每日计划 ----------
const PLAN_MODES={light:{name:"轻松模式",min:20,tasks:[["words","背单词（新词+复习）",8,"words"],["grammar","语法一课",5,"grammar"],["listening","听力一段",4,"listening"],["reading","阅读短文",3,"reading"]]},
standard:{name:"标准模式",min:45,tasks:[["phon","音标跟读",8,"phonetics"],["words","背单词（新词+复习）",12,"words"],["grammar","语法一课",10,"grammar"],["listening","听力训练",8,"listening"],["reading","阅读短文",7,"reading"]]},
intense:{name:"强化模式",min:90,tasks:[["phon","音标跟读+辨音",12,"phonetics"],["words","背单词（新词+复习）",20,"words"],["grammar","语法一课+练习",15,"grammar"],["listening","听力+听写",15,"listening"],["reading","阅读+理解题",13,"reading"],["speaking","口语场景跟读",8,"speaking"],["writing","写作/翻译",7,"writing"]]}};
function todayDayLesson(){
  if(!S.dayStart){S.dayStart=todayStr();save();}
  const diff=Math.round((new Date(todayStr()+"T12:00:00")-new Date(S.dayStart+"T12:00:00"))/864e5);
  const byDate=Math.min(DAYS.length,Math.max(1,diff+1));
  const firstUndone=DAYS.find(d=>!dayComplete(d.day));
  // 有未补完的旧课先补旧课，否则按日期推进
  return firstUndone&&firstUndone.day<byDate?firstUndone:DAYS[byDate-1];
}
function dayComplete(day){const p=S.dayProgress[day]||{};
  return ["phon","words","grammar","listening","reading","dictation","quiz"].every(k=>p[k]);}
function todayTasks(){const d=todayStr();const mode=S.settings.planMode;
  if(!S.tasks[d]||S.tasks[d].mode!==mode){const old=S.tasks[d];S.tasks[d]={mode,done:old?old.done:{},paused:old?old.paused:false};save();}
  const day=todayDayLesson();
  const gIdx=BloomLogic.nextGrammarIdx(GRAMMAR,S.lessonsDone,S.testResult);
  const specific={
    phon:{name:`音标跟读（第${day.day}天 ${day.letters.join("/")}）`,view:"days",arg:day.day},
    words:{name:"背单词（新词+复习）",view:"words"},
    grammar:{name:"语法："+GRAMMAR[gIdx].title,view:"grammar",arg:gIdx},
    listening:{name:"听力："+LISTENING[day.listening].title,view:"listening",arg:day.listening},
    reading:{name:"阅读："+READING[day.reading].title,view:"reading",arg:day.reading},
    speaking:{name:"口语场景跟读",view:"speaking"},
    writing:{name:"写作/翻译",view:"writing"},
  };
  return PLAN_MODES[mode].tasks.map(([id,name,min,view])=>{
    const sp=specific[id]||{};
    return {id,name:sp.name||name,min,view:sp.view||view,arg:sp.arg,done:!!S.tasks[d].done[id]};
  });}
function taskProgress(){const t=todayTasks();return{done:t.filter(x=>x.done).length,total:t.length};}
// 完成模块学习时同步首页任务/打卡/成长值（同任务同日只计奖一次）
function completeTask(id){
  const d=todayStr();todayTasks();
  if(!PLAN_MODES[S.settings.planMode].tasks.some(([tid])=>tid===id))return;
  if(!S.tasks[d].done[id]){S.tasks[d].done[id]=true;S.checkins[d]=true;awardOnce("task|"+d+"|"+id,5);save();}
}
// ---------- 导航 ----------
let currentView="home";
let dlgTimer=null; // 对话课跟读间隔计时，离开页面时清理
const NAV_VIEWS=["home","phonetics","words","grammar","me"];
function go(view,arg){stopSpeak();clearInterval(dlgTimer);dlgTimer=null;currentView=view;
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
  const ps=e.target.closest("[data-phon-single]");
  if(ps)playPhon(ps.dataset.phonSingle);
});
// ================= 视图 =================
const VIEWS={};
VIEWS.home=function(v){
  const now=new Date(),h=now.getHours();
  const greet=h<6?"夜深了":h<12?"早上好":h<14?"中午好":h<18?"下午好":"晚上好";
  const dateStr=now.toLocaleDateString("zh-CN",{month:"long",day:"numeric",weekday:"long"});
  const tp=taskProgress(),tasks=todayTasks();
  const sent=DAILY_SENTENCES[Math.floor((new Date(todayStr()+"T12:00:00")-new Date(2026,0,1,12))/864e5)%DAILY_SENTENCES.length];
  let countdown="未设置考试日期";
  if(S.settings.examDate){const diff=Math.ceil((new Date(S.settings.examDate)-new Date(todayStr()))/864e5);
    countdown=diff>0?`距离四级考试还有 <b>${diff}</b> 天`:diff===0?"今天就是考试日，加油！":"考试日期已过，可在设置里更新";}
  const nextTask=tasks.find(t=>!t.done);
  const first=BloomLogic.homeFirstStep(S.dialogue,todayStr(),DIALOGUES.length);
  const dlg=DIALOGUES[first.day-1],dlgProg=BloomLogic.lessonProg(S.dialogue,first.day);
  const reviewQ=BloomLogic.dialogueReviewQueue(S.dialogue,todayStr());
  const stepNames=["先听","跟着说","轮到我","换个说法","明天再练"];
  v.innerHTML=`
  <div class="hero dlg-hero">
    <div class="sub">${dateStr} · 口语优先 · 约 15 分钟</div>
    <h1>${greet}${S.settings.nickname?"，"+esc(S.settings.nickname):""} ✿</h1>
    <p style="margin:.3em 0"><span class="chip">第 ${dlg.day} 天</span><b>${esc(dlg.title)}</b></p>
    <p class="sub" style="margin:.2em 0">场景：${esc(dlg.scene)}<br>今天要做成的一件事：<b>${esc(dlg.goal)}</b></p>
    ${reviewQ.length?`<p class="sub">先复习之前标了「需要提示/再练一次」的 ${reviewQ.length} 句，再进入今天的情境。</p>`:""}
    <div class="btn-row">
      <button class="btn dlg-start" data-act="go" data-view="dialogue" data-arg="${dlg.day}">${dlgProg.done?"复习今日对话":(dlgProg.step||dlgProg.turn)?"继续练习（"+stepNames[dlgProg.step||0]+"）":"开始今日对话"}</button>
      <button class="btn ghost" data-act="go" data-view="dialogue">七天对话课</button>
    </div>
    <p class="sub">不用先做测试、学字母或背单词，点一次就能听见对方说话。</p>
  </div>
  <div class="hero" style="margin-top:14px">
    <p style="margin:.3em 0">“${esc(sent[0])}”<button class="speak-btn" data-act="speak" data-text="${esc(sent[0])}">▶ 听发音</button><br><span class="sub">${esc(sent[1])}</span></p>
    <p class="sub">${countdown}</p>
    <div class="progress" style="margin:12px 0"><i style="width:${tp.total?tp.done/tp.total*100:0}%"></i></div>
    <p class="sub">今日任务 ${tp.done}/${tp.total} · ${PLAN_MODES[S.settings.planMode].name}（${PLAN_MODES[S.settings.planMode].min} 分钟）</p>
    <div class="btn-row">
      <button class="btn" data-act="go" data-view="${nextTask?nextTask.view:"words"}" ${nextTask&&nextTask.arg!==undefined?`data-arg="${nextTask.arg}"`:""}>${nextTask?"继续学习："+esc(nextTask.name):"今日任务已完成，再背几个词"}</button>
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
      <span class="task-name" data-act="go" data-view="${t.view}" ${t.arg!==undefined?`data-arg="${t.arg}"`:""}>${esc(t.name)}</span><small>约 ${t.min} 分钟</small>
    </div>`).join("")}
    <div class="btn-row"><button class="btn ghost small" data-act="go" data-view="plan">调整计划 / 补学</button></div>
  </div>
  ${(()=>{const day=todayDayLesson();const prog=S.dayProgress[day.day]||{};
    const doneN=["phon","words","grammar","listening","reading","dictation","quiz"].filter(k=>prog[k]).length;
    return `<div class="card"><b>7 天日课 · 第 ${day.day} 天：${esc(day.title)}</b>
    <p class="sub">发音 ${day.letters.join("/")} · 单词 ${day.words.length} 个 · 语法/听力/阅读/听写各一段（${doneN}/7）</p>
    <div class="progress" style="margin:8px 0"><i style="width:${doneN/7*100}%"></i></div>
    <button class="btn small" data-act="go" data-view="days" data-arg="${day.day}">打开今天的日课</button>
    <button class="btn ghost small" data-act="go" data-view="days">全部 7 天 / 补学</button></div>`;})()}
  ${(()=>{const gs=BloomLogic.grammarHomeState(GRAMMAR,S.lessonsDone);
    return `<div class="card"><b>语法进度</b>
    ${gs.done.length?gs.done.map(i=>`<div class="line-row"><span>✓ ${esc(GRAMMAR[i].title)}</span><span class="chip green">已完成</span></div>`).join("")
      :'<p class="sub">还没有完成的语法课。</p>'}
    ${gs.next!==null?`<div class="line-row"><span>${esc(GRAMMAR[gs.next].title)}</span>
      <span><span class="chip">下一课</span><button class="btn ghost small" data-act="go" data-view="grammar" data-arg="${gs.next}">去学</button></span></div>`
      :'<p class="sub">完整语法课已全部完成 ✿</p>'}
    </div>`;})()}
  <h2>学习模块</h2>
  <div class="grid">
    ${[["dialogue","❀","今日对话","口语优先"],["days","✿","7天日课","每天一课"],["phonetics","♪","音标","KK + IPA"],["words","✿","单词","每日新词"],["grammar","✎","语法","从零开始"],["listening","🎧","听力","分级训练"],["speaking","❀","口语","场景跟读"],["reading","📖","阅读","点词查义"],["writing","✉","写作","日记造句"],["translate","⇄","翻译","句子练习"],["cet4","🎓","四级专区","原创模拟题"],["wrong","✗","错题本",S.wrong.length+" 道待复习"],["stats","🌱","统计花园","成长记录"],["settings","⚙","设置","目标与数据"]].map(([view,ico,name,sub])=>`
    <button class="tile" data-act="go" data-view="${view}"><span class="t-ico">${ico}</span>${name}<small>${sub}</small></button>`).join("")}
  </div>
  ${S.testResult?`<div class="card"><b>我的水平测试</b><p class="sub">得分 ${S.testResult.score}/${S.testResult.total} · 薄弱项：${esc(S.testResult.weak.join("、")||"暂无明显短板")}</p><button class="btn ghost small" data-act="go" data-view="test">重新测试</button></div>`
  :`<div class="card"><b>还没做水平测试</b><p class="sub">15 道小题，测出你的薄弱项，帮你定计划。</p><button class="btn small" data-act="go" data-view="test">开始测试</button></div>`}`;
  $$("[data-task]",v).forEach(b=>b.addEventListener("click",()=>{const d=todayStr();
    S.tasks[d].done[b.dataset.task]=!S.tasks[d].done[b.dataset.task];
    if(S.tasks[d].done[b.dataset.task]){awardOnce("task|"+d+"|"+b.dataset.task,5);S.checkins[d]=true;}
    save();go("home");}));
  $("#checkinBtn",v).addEventListener("click",()=>{if(S.checkins[todayStr()]){toast("今天已经打过卡啦");return;}
    S.checkins[todayStr()]=true;awardOnce("checkin|"+todayStr(),3);save();toast("打卡成功，花园又长大一点 🌱");go("home");});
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
      if(!right)addWrong(q.cat==="字母音标"?"音标":q.cat==="基础词汇"?"单词":q.cat==="基础语法"?"语法":q.cat==="听力理解"?"听力":"阅读",
        q.q,q.options,q.ans,q.why,{source:"入学测试",type:q.listen?"listen-choice":"choice",listenText:q.listen||"",userAnswer:q.options[i]});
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
  if(arg&&String(arg).startsWith("letter:")){/* 从日课跳来时预选字母 */ }
  else if(arg)return phonDetail(v,arg);
  const groups=[...new Set(PHONEMES.map(p=>p.g))];
  const preselect=arg&&String(arg).startsWith("letter:")?String(arg).slice(7):null;
  v.innerHTML=`<h1>音标学习</h1><p class="sub">跟着周育如老师学 KK 音标（通用美式）。点音标直接听单音，「讲解」单独打开嘴型与跟读。<br>单音为合成示范音，非真人录音；例词为系统美式朗读。</p>
  <div class="card"><b>我的 KK 课程进度</b>
    <label class="f">当前学到哪里（自己填写）</label>
    <input type="text" id="kkText" placeholder="例如：第 5 课 长元音" value="${esc(S.kkCourse.text)}">
    <label class="f">完成百分比：<span id="kkPctVal">${S.kkCourse.pct}</span>%</label>
    <input type="range" id="kkPct" min="0" max="100" value="${S.kkCourse.pct}">
    <div class="btn-row"><button class="btn small" id="kkSave">保存进度</button></div></div>
  <h2>26 个字母：名称音 vs 常见发音</h2>
  <p class="sub">点字母卡听字母的名称音（如 A 念 /eɪ/）。展开后可听单音、例词，或跟读三遍；常见发音是它在单词里的音（如 A 在 apple 里的 /æ/）。</p>
  <div class="letter-grid">${LETTERS.map(l=>`<button class="letter-tile" data-letter="${l.L}" aria-label="字母 ${l.L}，常见发音 /${esc(l.sound)}/"><b>${l.L}</b><small>/${esc(l.name)}/ · /${esc(l.sound)}/</small></button>`).join("")}</div>
  <div id="letterInfo"></div>
  ${groups.map(g=>`<h2>${g}</h2><div class="phon-grid">${PHONEMES.filter(p=>p.g===g).map(p=>`
    <div class="phon-tile"><button class="phon-play" data-phon-play="${esc(p.kk)}" aria-label="听 /${esc(p.kk)}/"><b>/${esc(p.kk)}/</b><small>${S.phonLearned[p.kk]?"✓ 已学 · ":""}▶ 单音</small></button><button class="phon-more" data-phon="${esc(p.kk)}">讲解 ›</button></div>`).join("")}</div>`).join("")}
  <h2>易混淆音对比</h2>
  <div class="card" style="padding:8px 18px">${CONFUSE_PAIRS.map(pr=>`
    <div class="line-row"><span><b>/${pr.a}/</b> ${esc(pr.left)} vs <b>/${pr.b}/</b> ${esc(pr.right)}<br><small class="sub">${esc(pr.note)}</small></span>
    <span><button class="speak-btn" data-phon-single="${esc(pr.a)}">▶ 单音 /${esc(pr.a)}/</button><button class="speak-btn" data-phon-single="${esc(pr.b)}">▶ 单音 /${esc(pr.b)}/</button><button class="speak-btn" data-confuse-word="${esc(pr.left)}">▶ 听 ${esc(pr.left)}</button><button class="speak-btn" data-confuse-word="${esc(pr.right)}">▶ 听 ${esc(pr.right)}</button></span></div>`).join("")}</div>
  <h2>KK 与美式 IPA 对照表</h2>
  <p class="sub">KK 是周育如老师课程用的标音系统，IPA 是国际音标。发音相同，只是写法不同，别混淆。</p>
  <div class="card"><table class="kk"><tr><th>KK</th><th>美式 IPA</th><th>例词</th></tr>
  ${PHONEMES.map(p=>`<tr><td>/${esc(p.kk)}/</td><td>/${esc(p.ipa)}/</td><td>${esc(p.words[0])}</td></tr>`).join("")}</table></div>
  <h2>发音小课堂</h2>
  ${PHON_LESSONS.map(l=>`<div class="card"><b>${esc(l.title)}</b><p>${esc(l.body)}</p>
    ${l.ex.map(([en,note])=>`<div class="ex"><span class="en">${esc(en)}</span><button class="speak-btn" data-act="speak" data-text="${esc(en.replace(/[^A-Za-z ]/g,""))}">▶ 听</button><br><span class="sub">${esc(note)}</span></div>`).join("")}</div>`).join("")}`;
  $("#kkPct",v).addEventListener("input",e=>$("#kkPctVal",v).textContent=e.target.value);
  $("#kkSave",v).addEventListener("click",()=>{S.kkCourse={text:$("#kkText",v).value.trim(),pct:+$("#kkPct",v).value};save();toast("KK 课程进度已保存");});
  function selectLetter(l,play=true){
    $$("[data-letter]",v).forEach(b=>b.classList.toggle("selected",b.dataset.letter===l.L));
    $("#letterInfo",v).innerHTML=`<div class="card letter-panel"><b style="font-size:1.3rem">字母 ${l.L}</b>
    <p>当前发音（常见音）<b>/${esc(l.sound)}/</b> · 例词 <b>${esc(l.word)}</b><br>
    <span class="sub">名称音 /${esc(l.name)}/（念字母表时的音）${l.note?"<br>"+esc(l.note):""}</span></p>
    <div class="btn-row">
      <button class="btn ghost small" id="ltName">▶ 名称音 /${esc(l.name)}/</button>
      <button class="btn ghost small" data-phon-single="${esc(l.kk)}">▶ 单音 /${esc(l.sound)}/</button>
      <button class="btn ghost small" id="ltWord">▶ 例词 ${esc(l.word)}</button>
      <button class="btn small" id="ltFollow">跟读三遍 /${esc(l.sound)}/ ×3 + ${esc(l.word)}</button>
      <button class="btn ghost small" id="ltStop">■ 停止</button>
    </div>
    <p class="sub">单音为合成示范音，非真人录音；例词为系统美式朗读。</p>
    </div>`;
    $("#ltName",v).addEventListener("click",()=>speak(l.L));
    $("#ltWord",v).addEventListener("click",()=>speak(l.word,{slow:true}));
    $("#ltStop",v).addEventListener("click",stopSpeak);
    $("#ltFollow",v).addEventListener("click",()=>
      speakSeq([{phon:l.kk},{phon:l.kk},{phon:l.kk},{text:l.word}]));
    if(play){ // 默认一按听字母名称音；常见单音/例词在展开按钮里单独听
      speak(l.L);
    }
  }
  $$("[data-letter]",v).forEach(b=>b.addEventListener("click",()=>{
    const l=LETTERS.find(x=>x.L===b.dataset.letter);selectLetter(l,true);
    $("#letterInfo",v).scrollIntoView({behavior:"smooth",block:"start"});
  }));
  if(preselect){const l=LETTERS.find(x=>x.L===preselect);if(l)selectLetter(l,false);}
  $$("[data-phon-play]",v).forEach(b=>b.addEventListener("click",()=>playPhon(b.dataset.phonPlay)));
  $$("[data-confuse-word]",v).forEach(b=>b.addEventListener("click",()=>speak(b.dataset.confuseWord,{slow:true})));
  $$("[data-phon]",v).forEach(b=>b.addEventListener("click",()=>go("phonetics",b.dataset.phon)));
};
function phonDetail(v,kk){
  const unscored=String(kk).endsWith("|retry");kk=String(kk).replace("|retry","");
  const p=PHONEMES.find(x=>x.kk===kk);if(!p)return go("phonetics");
  const quiz=PHON_QUIZ.find(q=>q[0]===kk);
  const quizWord=quiz?quiz[1]:p.words[0];
  const quizAsk=quiz?quiz[2]:`${quizWord} 里目标音是什么？`;
  const optKks=BloomLogic.phonQuizOptions(PHONEMES,kk);
  const quizOpts=shuffle(optKks.map(k=>PHONEMES.find(x=>x.kk===k)));
  const scoredKey="phonquiz|"+kk+"|"+Date.now();
  v.innerHTML=`<button class="btn ghost small" data-act="go" data-view="phonetics">← 返回音标</button>
  <div class="card" style="text-align:center">
    <div class="big-word">/${esc(p.kk)}/</div>
    <div class="line-row"><span>KK（周育如课程）</span><b>/${esc(p.kk)}/</b></div>
    <div class="line-row"><span>美式 IPA</span><b>/${esc(p.ipa)}/</b></div>
    <p class="sub">${esc(p.g)} · 发音相同，写法不同</p>
    <div class="btn-row" style="justify-content:center">
      ${phonBtnHTML(p.kk,"▶ 单音 /"+p.kk+"/")}
      <button class="btn ghost small" id="phonLoop">↻ 循环单音</button>
      <button class="btn ghost small" id="phonSlow">🐢 慢速单音</button>
      <button class="btn small" data-act="speak" data-text="${esc(p.words[0])}">▶ 例词 ${esc(p.words[0])}</button>
      <button class="btn ghost small" id="stopBtn">■ 停止</button>
    </div>
    <p class="sub">单音为合成示范音，非真人录音；例词为系统美式朗读。</p>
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
  <div class="card"><p><b>${esc(quizAsk)}</b></p>
    <button class="btn small" data-act="speak" data-text="${esc(quizWord)}">▶ 播放 ${esc(quizWord)}</button>
    <div id="phonQuiz">${quizOpts.map(o=>`<button class="opt" data-kk="${esc(o.kk)}">KK /${esc(o.kk)}/ · IPA /${esc(o.ipa)}/</button>`).join("")}</div>
    <div id="phonFb"></div></div>`;
  $("#stopBtn",v).addEventListener("click",stopSpeak);
  $("#phonLoop",v).addEventListener("click",()=>playPhon(p.kk,{loop:true}));
  $("#phonSlow",v).addEventListener("click",()=>playPhon(p.kk,{slow:true}));
  $("#learnedBtn",v).addEventListener("click",()=>{
    if(!S.phonLearned[p.kk]){S.phonLearned[p.kk]=true;awardOnce("phon|"+p.kk,3);completeTask("phon");save();}
    go("phonetics",kk);});
  $$("#phonQuiz .opt",v).forEach(b=>b.addEventListener("click",()=>{
    const right=b.dataset.kk===p.kk;
    if(unscored){/* 订正练习不计分、不入错题 */}
    else if(!recordAnswer("音标",right,scoredKey))return;
    $$("#phonQuiz .opt",v).forEach(o=>{o.disabled=true;if(o.dataset.kk===p.kk)o.classList.add("right");else if(o===b)o.classList.add("wrong");});
    if(!right&&!unscored)addWrong("音标",quizAsk,quizOpts.map(o=>"KK /"+o.kk+"/"),quizOpts.findIndex(o=>o.kk===p.kk),
      `${quizWord} 的目标音是 KK /${p.kk}/（IPA /${p.ipa}/）。${p.tip}`,
      {source:"音标辨音",type:"listen-choice",listenText:quizWord,userAnswer:"/"+b.dataset.kk+"/"});
    $("#phonFb",v).innerHTML=`<div class="feedback ${right?"":"bad"}">${right?"答对了 ✓":"答错了"} ${esc(quizAsk)} 答案是 <b>KK /${esc(p.kk)}/</b>（IPA /${esc(p.ipa)}/）。</div>
    <button class="btn ghost small" id="againQuiz">再来一题（不计分订正）</button>`;
    $("#againQuiz",v).addEventListener("click",()=>go("phonetics",kk+"|retry"));}));
}
// ---------- 单词 ----------
function getDailyPlan(){
  const d=todayStr();
  if(!S.dailyPlan[d]){
    S.dailyPlan[d]=BloomLogic.buildDailyPlan(WORDS.map(w=>w.w),S.words,S.settings.dailyWords,d);
    save();
  }
  return S.dailyPlan[d];
}
function glossLookup(word){
  const wd=String(word).toLowerCase();
  for(let i=0;i<READING_GLOSS.length;i++)if(READING_GLOSS[i][wd])return READING_GLOSS[i][wd];
  const w=WORDS.find(x=>x.w===wd);
  if(w)return {base:w.w,pos:w.pos,cn:w.cn,ipa:w.ipa};
  return null;
}
VIEWS.words=function(v){
  const plan=getDailyPlan();
  const byName=n=>WORDS.find(w=>w.w===n);
  const queue=[...plan.review,...plan.fresh.slice(plan.freshPos||0)].map(byName).filter(Boolean);
  let mode=plan.mode||"card";
  let idx=Math.min(plan.pos||0,queue.length);
  const modes=[["card","卡片"],["en2cn","看英选中文"],["cn2en","看中文选英文"],["listen","听音选词"],["spell","拼写"],["fill","例句填空"],["random","随机测试"]];
  const learnedToday=(plan.freshPos||0)+Math.max(0,idx-plan.review.length);
  v.innerHTML=`<h1>每日单词</h1>
  <p class="sub">今日新词 ${plan.fresh.length} 个（已学 ${Math.min(learnedToday,plan.fresh.length)}）· 到期复习 ${plan.review.length} 个。名单与位置按日期保存，刷新/切换模式不改变配额。复习周期 1/3/7/14/30 天，答错次日复习。</p>
  <div class="seg" id="wordModes">${modes.map(([m,n])=>`<button data-mode="${m}" class="${m===mode?"active":""}">${n}</button>`).join("")}</div>
  <div id="wordArea"></div>
  <div class="card"><b>我的收藏 / 生词本</b><p class="sub">点生词可重新打开复习。</p><div id="favList"></div><div id="favDetail"></div></div>`;
  function renderFavs(){
    const favs=WORDS.filter(w=>S.words[w.w]&&S.words[w.w].fav);
    const customs=S.customWords.filter(w=>!WORDS.some(x=>x.w===w));
    $("#favList",v).innerHTML=(favs.length||customs.length)
      ?favs.map(w=>`<button class="chip chip-btn" data-fav-word="${esc(w.w)}">${esc(w.w)} ${esc(w.cn)}</button>`).join("")
       +customs.map(w=>{const g=glossLookup(w);return `<button class="chip green chip-btn" data-fav-word="${esc(w)}">${esc(w)}${g?" "+esc(g.cn):""}</button>`;}).join("")
      :'<p class="sub">还没有收藏，学单词时点 ☆ 收藏，阅读里点词也能收藏。</p>';
    $$("[data-fav-word]",v).forEach(b=>b.addEventListener("click",()=>{
      const wd=b.dataset.favWord,g=glossLookup(wd),w=byName(wd);
      $("#favDetail",v).innerHTML=`<div class="feedback"><b>${esc(wd)}</b> ${w?esc(w.ipa):""} ${g?esc(g.pos)+" "+esc(g.cn)+(g.base!==wd?"（原形 "+esc(g.base)+"）":""):""}
      <button class="speak-btn" data-act="speak" data-text="${esc(wd)}">▶ 发音</button>
      ${w?`<br><span class="sub">${esc(w.ex)} ${esc(w.excn)}</span>`:""}
      <br><button class="speak-btn" id="unfav">移出收藏</button></div>`;
      speak(wd);
      $("#unfav",v).addEventListener("click",()=>{
        if(S.words[wd])S.words[wd].fav=false;
        S.customWords=S.customWords.filter(x=>x!==wd);save();renderFavs();$("#favDetail",v).innerHTML="";});
    }));
  }
  renderFavs();
  function wordDetailHTML(w){const st=S.words[w.w]||{};
    return `<p><b>${esc(w.pos)}</b> ${esc(w.cn)}</p>
    <p class="sub">搭配：${esc(w.col)}${st.due?`<br>下次复习：<b>${esc(st.due)}</b>`:""}</p>
    <div class="ex"><span class="en">${esc(w.ex)}</span><button class="speak-btn" data-act="speak" data-text="${esc(w.ex)}">▶</button><br><span class="sub">${esc(w.excn)}</span></div>
    <div class="ex"><span class="en">${esc(w.cet)}</span><button class="speak-btn" data-act="speak" data-text="${esc(w.cet)}">▶</button><br><span class="sub">四级常用例句</span></div>
    <p class="sub">易混淆：${esc(w.conf)}${w.root?"<br>词根词缀："+esc(w.root):""}</p>
    <div class="btn-row">
      <button class="btn ghost small" id="favBtn">${st.fav?"★ 已收藏":"☆ 收藏"}</button>
      ${["陌生","有点印象","熟悉"].map((n,i)=>`<button class="btn ${st.familiar===["new","half","known"][i]?"green":"ghost"} small" data-fam="${["new","half","known"][i]}">${n}</button>`).join("")}
    </div>`;
  }
  function bindDetail(w){const fb=$("#favBtn",v);if(fb)fb.addEventListener("click",()=>{const st=S.words[w.w]=S.words[w.w]||{stage:0};st.fav=!st.fav;save();render(false);renderFavs();});
    $$("[data-fam]",v).forEach(b=>b.addEventListener("click",()=>{const st=S.words[w.w]=S.words[w.w]||{stage:0};st.familiar=b.dataset.fam;save();render(false);}));}
  function persistPos(){plan.pos=idx;plan.mode=mode;save();}
  function next(){idx++;persistPos();render(true);}
  // 计分入口：同一次作答只计一次；订正走 correction，不进这里
  function answer(w,right,extra={}){
    plan.answered=plan.answered||{};
    if(plan.answered[idx])return {due:(S.words[w.w]||{}).due||""};
    plan.answered[idx]=true;save();
    const key="word|"+todayStr()+"|"+idx+"|"+w.w;
    if(!recordAnswer("单词",right,key))return {due:(S.words[w.w]||{}).due||""};
    const srs=srsUpdate(w.w,right);
    if(!right)addWrong("单词",extra.q||`${w.w} ${w.ipa} 的意思是？`,extra.options||[w.cn],extra.ans??0,
      extra.why||`${w.w} = ${w.cn}。${w.ex}`,
      {source:"每日单词",type:extra.type||"choice",listenText:extra.listenText||"",userAnswer:extra.userAnswer??"",answerText:w.w});
    return srs;
  }
  function render(advance){
    const area=$("#wordArea",v);
    if(idx>=queue.length){
      completeTask("words");
      area.innerHTML=`<div class="card empty">✿ 今日单词学完了（新词 ${plan.fresh.length} 个${plan.review.length?"，复习 "+plan.review.length+" 个":""}）<br>
      <span class="sub">下次复习日期已按 1/3/7/14/30 天排好。想多练可以去错题本重练，或打开今天的日课。</span>
      <div class="btn-row" style="justify-content:center"><button class="btn ghost" data-act="go" data-view="wrong">去错题本</button>
      <button class="btn" data-act="go" data-view="days" data-arg="${todayDayLesson().day}">今天的日课</button></div></div>`;
      return;
    }
    const w=queue[idx];
    if(plan.answered&&plan.answered[idx]){
      area.innerHTML=`<div class="card"><p class="sub">第 ${idx+1}/${queue.length} 个 · 本题已作答计分，换模式/刷新不重复计分</p>
      <div class="big-word">${esc(w.w)}</div><div class="ipa">${esc(w.ipa)}</div>${wordDetailHTML(w)}
      <button class="btn" id="answeredNext">下一个</button></div>`;
      bindDetail(w);
      $("#answeredNext",v).addEventListener("click",next);return;
    }
    const isReview=idx<plan.review.length;
    const head=`<p class="sub">${isReview?"复习":"新词"} · 第 ${idx+1}/${queue.length} 个</p><div class="progress"><i style="width:${idx/queue.length*100}%"></i></div>`;
    const m=mode==="random"?["en2cn","cn2en","listen","spell","fill"][idx%5]:mode;
    let scored=false; // 本题是否已计分，订正不重复计分、不推进 SRS
    if(m==="card"){area.innerHTML=head+`<div class="card flashcard" id="fc"><div class="flash-inner">
      <div class="flash-face"><div class="big-word">${esc(w.w)}</div><div class="ipa">${esc(w.ipa)}</div>
      <button class="btn small" data-act="speak" data-text="${esc(w.w)}">▶ 听发音</button><p class="sub">点卡片翻面看释义</p></div>
      <div class="flash-face flash-back" style="overflow:auto;justify-content:flex-start;text-align:left">${wordDetailHTML(w)}</div>
      </div></div><div id="cardFb"></div>
      <div class="btn-row"><button class="btn green" id="knowBtn">认识 ✓</button><button class="btn ghost" id="unknowBtn">不认识</button></div>`;
      $("#fc",v).addEventListener("click",e=>{if(!e.target.closest("button"))$("#fc",v).classList.toggle("flipped");});
      bindDetail(w);
      const judge=right=>{if(scored)return;scored=true;
        $("#knowBtn",v).disabled=true;$("#unknowBtn",v).disabled=true;
        const srs=answer(w,right);
        $("#cardFb",v).innerHTML=`<div class="feedback ${right?"":"bad"}">${right?"认识 ✓":"已加入错题本"} · 下次复习：<b>${srs?srs.due:""}</b></div>
        <button class="btn" id="cardNext">下一个</button>`;
        $("#cardNext",v).addEventListener("click",next);};
      $("#knowBtn",v).addEventListener("click",()=>judge(true));
      $("#unknowBtn",v).addEventListener("click",()=>judge(false));
    }else if(m==="spell"||m==="fill"){
      const isFill=m==="fill";
      const prompt=isFill?w.ex.replace(new RegExp("\\b"+w.w+"\\b","i"),"_____"):null;
      area.innerHTML=head+`<div class="card">${isFill?`<p>例句填空：</p><p class="en" style="font-size:1.1rem"><b>${esc(prompt)}</b></p><p class="sub">${esc(w.excn)}（提示：${esc(w.cn)}）</p>`
        :`<p>听发音，拼写单词（${esc(w.cn)} ${esc(w.ipa)}）</p><button class="btn small" data-act="speak" data-text="${esc(w.w)}">▶ 听发音</button>`}
        <label class="f">输入英文单词</label><input type="text" id="spellInput" autocomplete="off" autocapitalize="none">
        <div class="btn-row"><button class="btn" id="spellCheck">检查</button></div><div id="spellFb"></div></div>`;
      const flow=BloomLogic.spellFlow(w.w);
      $("#spellCheck",v).addEventListener("click",()=>{
        const val=$("#spellInput",v).value.trim();
        const res=flow.check(val);
        if(res.ignored)return; // 同一次作答只计分一次，连点无效
        scored=true;$("#spellCheck",v).disabled=true;$("#spellInput",v).disabled=true;
        const right=res.right;
        const srs=answer(w,right,{type:isFill?"fill":"spell",q:isFill?`例句填空：${prompt}（${w.cn}）`:`拼写：${w.cn} ${w.ipa}`,
          options:[],why:`正确拼写是 ${w.w} ${w.ipa}，${w.cn}。`,listenText:isFill?"":w.w,userAnswer:val});
        $("#spellFb",v).innerHTML=`<div class="feedback ${right?"":"bad"}">${right?"拼对了 ✓":"不对，你写的是 <b>"+esc(val)+"</b>，正确拼写是 <b>"+esc(w.w)+"</b>（第一次错误已留在错题本）"} ${esc(w.ipa)} ${esc(w.cn)} · 下次复习：<b>${srs?srs.due:""}</b></div>
        ${right?"":'<button class="btn ghost" id="spellRetry">订正：再拼一次（不计分）</button><div id="spellRetryFb"></div>'} <button class="btn" id="spellNext">下一个</button>`;
        $("#spellNext",v).addEventListener("click",next);
        const rt=$("#spellRetry",v);
        if(rt)rt.addEventListener("click",()=>{ // 单一处理函数按状态机分发，绝不先清空再读
          if(flow.phase==="awaitRetry"){
            flow.beginRetry();
            $("#spellInput",v).disabled=false;$("#spellInput",v).value="";$("#spellInput",v).focus();
            rt.textContent="检查订正";
            $("#spellRetryFb",v).innerHTML='<p class="sub">照着正确拼写再拼一次，拼完点「检查订正」。</p>';
          }else if(flow.phase==="correction"){
            const v2=$("#spellInput",v).value.trim(); // 先读输入
            const r2=flow.checkCorrection(v2);
            if(r2.right){
              $("#spellInput",v).disabled=true;rt.disabled=true;
              $("#spellRetryFb",v).innerHTML='<div class="feedback">订正正确 ✓ 就是 <b>'+esc(w.w)+'</b>（订正不计分、不推进复习）</div>';
            }else{
              $("#spellRetryFb",v).innerHTML='<div class="feedback bad">还不对，你写的是 <b>'+esc(v2)+'</b>，正确拼写是 <b>'+esc(w.w)+'</b>，再试一次。</div>';
              $("#spellInput",v).focus();$("#spellInput",v).select();
            }
          }
          // phase=done 时重复点击不做任何事、不重复计数
        });
      });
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
        if(scored)return;scored=true;
        const right=b.dataset.w===w.w;
        const srs=answer(w,right,{type:m==="listen"?"listen-choice":"choice",
          q:m==="en2cn"?`${w.w} ${w.ipa} 的意思是？`:m==="cn2en"?`“${w.cn}”的英文是？`:"听发音，选出你听到的单词",
          options:opts.map(o=>m==="en2cn"?o.cn:o.w),ans:opts.findIndex(o=>o.w===w.w),
          listenText:m==="listen"?w.w:"",userAnswer:m==="en2cn"?(WORDS.find(x=>x.w===b.dataset.w)||{}).cn:b.dataset.w});
        $$("#wOpts .opt",v).forEach(o=>{o.disabled=true;if(o.dataset.w===w.w)o.classList.add("right");else if(o===b)o.classList.add("wrong");});
        $("#wFb",v).innerHTML=`<div class="feedback ${right?"":"bad"}">${right?"答对了 ✓":"答错了"} <b>${esc(w.w)}</b> ${esc(w.ipa)} ${esc(w.pos)} ${esc(w.cn)} · 下次复习：<b>${srs?srs.due:""}</b></div>
        <button class="btn" id="wNext">下一个</button>`;
        $("#wNext",v).addEventListener("click",next);}));
    }}
  $$("#wordModes button",v).forEach(b=>b.addEventListener("click",()=>{mode=b.dataset.mode;persistPos(); // 切换模式不重置位置/配额
    $$("#wordModes button",v).forEach(x=>x.classList.toggle("active",x===b));render(false);}));
  render(true);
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
      const gNext=BloomLogic.grammarHomeState(GRAMMAR,S.lessonsDone).next;
      return `<div class="line-row"><span>${idx>=0&&S.lessonsDone[idx]?"✓ ":""}${esc(name)} ${idx>=0&&S.lessonsDone[idx]?"<span class='chip green'>已完成</span>":idx>=0&&idx===gNext?"<span class='chip'>下一课</span>":""}</span>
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
  $("#doneLesson",v).addEventListener("click",()=>{
    if(!S.lessonsDone[idx]){S.lessonsDone[idx]=true;awardOnce("grammar|"+idx,8);completeTask("grammar");save();
      toast("本课完成，首页今日任务已同步 ✿");}
    go("grammar",idx);});
  let stage=0;const qs=[...g.quiz,...g.similar];
  function renderQ(){const [q,opts,ans,why]=qs[stage];
    $("#gQuiz",v).innerHTML=`<p><b>${stage===0?"练习题":"巩固题（类似题）"}：</b>${esc(q)}</p>
    ${opts.map((o,i)=>`<button class="opt" data-i="${i}">${esc(o)}</button>`).join("")}<div id="gFb"></div>`;
    let gScored=false;
    $$("#gQuiz .opt",v).forEach(b=>b.addEventListener("click",()=>{
      if(gScored)return;gScored=true;
      const i=+b.dataset.i,right=i===ans;recordAnswer("语法",right,"grammar|"+idx+"|"+stage+"|"+Date.now());
      $$("#gQuiz .opt",v).forEach((o,j)=>{o.disabled=true;if(j===ans)o.classList.add("right");else if(j===i)o.classList.add("wrong");});
      if(!right)addWrong("语法",q,opts,ans,why,{source:"语法课",type:"choice",userAnswer:opts[i]});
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
  <div class="card"><b>跟读训练</b>
    <label class="f">选择要跟读的句子</label><select id="recIdx">${l.sentences.map((_,i)=>`<option value="${i}">第 ${i+1} 句</option>`).join("")}</select>
    <div id="recBox"></div></div>
  <button class="btn ${S.listeningDone[idx]?"green":""}" id="doneListen">${S.listeningDone[idx]?"✓ 已完成":"标记完成"}</button>`;
  function renderSents(){$("#sentList",v).innerHTML=l.sentences.map(([en,cn],i)=>`<div class="card" style="padding:14px 18px">
    <b>第 ${i+1} 句</b> ${showEn?`<span class="en">${esc(en)}</span>`:'<span class="sub">（原文已隐藏）</span>'}
    ${showCn?`<br><span class="sub">${esc(cn)}</span>`:""}
    <div class="btn-row"><button class="btn ghost small" data-play="${i}">▶ 播放</button>
    <button class="btn ghost small" data-loop="${i}">↻ 单句循环</button></div></div>`).join("");
    $$("[data-play]",v).forEach(b=>b.addEventListener("click",()=>speak(l.sentences[+b.dataset.play][0],{rateMul:speed})));
    $$("[data-loop]",v).forEach(b=>b.addEventListener("click",()=>speak(l.sentences[+b.dataset.loop][0],{loop:true,rateMul:speed})));}
  renderSents();
  $$("#speedSeg button",v).forEach(b=>b.addEventListener("click",()=>{speed=+b.dataset.speed;
    $$("#speedSeg button",v).forEach(x=>x.classList.toggle("active",x===b));toast("速度已设为 "+speed+"×");renderRec();}));
  $("#toggleEn",v).addEventListener("click",e=>{showEn=!showEn;e.target.textContent=showEn?"隐藏英文原文":"显示英文原文";renderSents();});
  $("#toggleCn",v).addEventListener("click",e=>{showCn=!showCn;e.target.textContent=showCn?"隐藏中文翻译":"显示中文翻译";renderSents();});
  $("#playAll",v).addEventListener("click",()=>{let i=0;const playNext=()=>{if(i>=l.sentences.length)return;
    const u=new SpeechSynthesisUtterance(l.sentences[i][0]);u.lang="en-US";u.rate=S.settings.rate*speed;
    u.onend=()=>{i++;setTimeout(playNext,500);};speechSynthesis.speak(u);};
    stopSpeak();playNext();});
  function renderRec(){const i=+$("#recIdx",v).value;
    $("#recBox",v).innerHTML=`<div class="btn-row">
      <button class="btn ghost small" data-act="rec">● 开始录音</button>
      <button class="btn ghost small" data-act="playrec">▶ 回放我的录音</button>
      <button class="btn ghost small" id="origBtn">▶ 原音对比（当前句）</button></div>
      <p class="sub">原音按当前选定速度 ${speed}× 播放第 ${i+1} 句。录音只保存在本次页面，不上传、无评分。</p>`;
    $("#origBtn",v).addEventListener("click",()=>speak(l.sentences[+$("#recIdx",v).value][0],{rateMul:speed}));}
  renderRec();
  $("#recIdx",v).addEventListener("change",renderRec);
  $("#dictPlay",v).addEventListener("click",()=>speak(l.sentences[+$("#dictIdx",v).value][0],{rateMul:speed}));
  let dictScoredFor=-1;
  $("#dictIdx",v).addEventListener("change",()=>{dictScoredFor=-1;$("#dictInput",v).disabled=false;$("#dictCheck",v).disabled=false;$("#dictFb",v).innerHTML="";});
  $("#dictCheck",v).addEventListener("click",()=>{const di=+$("#dictIdx",v).value,target=l.sentences[di][0];
    if(dictScoredFor===di)return;dictScoredFor=di;
    $("#dictCheck",v).disabled=true;$("#dictInput",v).disabled=true;
    const norm=x=>BloomLogic.normText(x);
    const val=$("#dictInput",v).value;
    const right=norm(val)===norm(target);recordAnswer("听力",right,"dict|"+idx+"|"+di+"|"+Date.now());
    if(!right)addWrong("听力","听写一句英文（点重练可重播）",[],0,"正确原文："+target+"（"+l.sentences[di][1]+"）",
      {source:"听力听写",type:"dictation",listenText:target,userAnswer:val,answerText:target});
    $("#dictFb",v).innerHTML=`<div class="feedback ${right?"":"bad"}">${right?"听写完全正确 ✓":"有出入，正确原文是：<b>"+esc(target)+"</b>"}<br><span class="sub">换一句可继续听写；订正请在错题本重练。</span></div>`;});
  $("#doneListen",v).addEventListener("click",()=>{
    if(!S.listeningDone[idx]){S.listeningDone[idx]=true;awardOnce("listening|"+idx,6);completeTask("listening");save();}
    go("listening",idx);});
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
    $$("[data-word]",v).forEach(el=>el.addEventListener("click",()=>{const wd=el.dataset.word.toLowerCase();if(!wd)return;
      $$("[data-word]",v).forEach(x=>x.classList.toggle("selected",x===el));
      const found=WORDS.find(w=>w.w===wd);
      const gloss=(READING_GLOSS[idx]||{})[wd]||glossLookup(wd);
      $("#wordInfo",v).innerHTML=`<div class="feedback"><b>${esc(wd)}</b> ${found?esc(found.ipa):""}
      ${gloss?esc(gloss.pos)+" <b>"+esc(gloss.cn)+"</b>"+(gloss.base&&gloss.base.toLowerCase()!==wd?"（原形 "+esc(gloss.base)+"）":"")
        :(wd==="anna"?"人名 Anna（安娜）":"（待补词义，先听发音跟读）")}
      <button class="speak-btn" data-act="speak" data-text="${esc(wd)}">▶ 发音</button>
      <button class="speak-btn" id="collectWord">☆ 收藏生词</button></div>`;
      speak(wd);
      $("#collectWord",v).addEventListener("click",()=>{if(found){const st=S.words[wd]=S.words[wd]||{stage:0};st.fav=true;}
        else if(!S.customWords.includes(wd))S.customWords.push(wd);save();toast("已收藏生词 "+wd+"，在单词页生词本可重开");});}));
    let qi=0;function renderQ(){if(qi>=r.quiz.length){completeTask("reading");awardOnce("reading|"+idx,5);
      $("#rQuiz",v).innerHTML='<p class="sub">理解题完成 ✿ 今日阅读任务已同步</p>';return;}
      const [q,opts,ans,why]=r.quiz[qi];
      $("#rQuiz",v).innerHTML=`<p><b>${esc(q)}</b></p>${opts.map((o,i)=>`<button class="opt" data-i="${i}">${esc(o)}</button>`).join("")}<div id="rFb"></div>`;
      let rScored=false;
      $$("#rQuiz .opt",v).forEach(b=>b.addEventListener("click",()=>{if(rScored)return;rScored=true;
        const i=+b.dataset.i,right=i===ans;
        recordAnswer("阅读",right,"reading|"+idx+"|"+qi+"|"+Date.now());
        if(!right)addWrong("阅读",q,opts,ans,why,{source:"阅读理解",type:"choice",userAnswer:opts[i]});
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
    <div class="card"><b>录音跟读</b>
      <label class="f">选择要跟读的句子</label><select id="spRecIdx">${s.lines.map((_,i)=>`<option value="${i}">第 ${i+1} 句</option>`).join("")}</select>
      <div class="btn-row"><button class="btn ghost small" data-act="rec">● 开始录音</button>
      <button class="btn ghost small" data-act="playrec">▶ 回放我的录音</button>
      <button class="btn ghost small" id="spOrig">▶ 原音对比（当前句）</button></div>
      <p class="sub">录音只保存在本次页面，不上传。没有发音评分，请自己对比原音。</p></div>`;
    $("#spOrig",v).addEventListener("click",()=>speak(s.lines[+$("#spRecIdx",v).value][0]));
    return;}
  v.innerHTML=`<h1>口语训练</h1><p class="sub">真实生活场景，逐句跟读 + 录音回放。无发音评分，自己对比原音。</p>
  <div class="card"><b>口语优先七天课</b><p class="sub">每天一段日常对话：先听、跟着说、轮到我、换个说法、明天再练。</p>
  <button class="btn small" data-act="go" data-view="dialogue">开始今日对话</button></div>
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
  $("#saveDiary",v).addEventListener("click",()=>{S.diary[d]=$("#diary",v).value;
    if($("#diary",v).value.trim()){awardOnce("diary|"+d,3);completeTask("writing");}
    save();toast("日记已保存 ✿");});
  $("#speakDiary",v).addEventListener("click",()=>{const t=$("#diary",v).value.trim();t?speak(t):toast("先写一句日记吧");});
  $$("[data-wp]",v).forEach(b=>b.addEventListener("click",()=>{const i=+b.dataset.wp,p=WRITING_PROMPTS[i];
    const res=BloomLogic.keywordCheck([[p.key]],$("#wp"+i,v).value);
    $("#wpFb"+i,v).innerHTML=`<div class="feedback ${res.ok?"":"bad"}"><b>关键词提示</b>：${res.ok?"用上了目标表达「"+esc(p.key)+"」✓":"还没用上「"+esc(p.key)+"」，再试试。"}
    <br>参考句：${esc(p.sample)}<br><span class="sub">对照参考句自评，不自动计入准确率。</span>
    <div class="btn-row"><button class="btn ghost small" data-self="ok">我写对了</button><button class="btn ghost small" data-self="again">还需练习</button></div></div>`;
    $$("#wpFb"+i+" [data-self]",v).forEach(sb=>sb.addEventListener("click",()=>{
      if(sb.dataset.self==="ok")completeTask("writing");
      toast(sb.dataset.self==="ok"?"好，继续保持 ✿":"没关系，照参考句再写一遍");}));}));
};
VIEWS.translate=function(v){
  let idx=0;
  function render(){const t=TRANSLATE[idx%TRANSLATE.length];
    v.innerHTML=`<h1>翻译练习</h1><p class="sub">把中文译成英文。系统只给<b>关键词提示</b>（接受同义表达），请对照参考译文自评，不自动计入准确率或错题本。四级汉译英专项在四级专区。</p>
    <div class="card"><p style="font-size:1.15rem"><b>${esc(t.cn)}</b></p>
    <input type="text" id="trInput" placeholder="输入你的英文翻译" autocapitalize="none">
    <div class="btn-row"><button class="btn" id="trCheck">看关键词提示</button>
    <button class="btn ghost" id="trNext">换一句</button></div><div id="trFb"></div></div>`;
    $("#trNext",v).addEventListener("click",()=>{idx++;render();});
    $("#trCheck",v).addEventListener("click",()=>{
      const res=BloomLogic.keywordCheck(t.groups,$("#trInput",v).value);
      const miss=t.groups.filter((g,i)=>!res.hits[i]).map(g=>g[0]);
      $("#trFb",v).innerHTML=`<div class="feedback ${res.ok?"":"bad"}"><b>关键词提示</b>：要点命中 ${res.hit}/${res.total}${miss.length?"，可能缺少："+esc(miss.join("、")):"，要点齐全 ✓"}
      <br>参考译文：<b>${esc(t.en)}</b><button class="speak-btn" data-act="speak" data-text="${esc(t.en)}">▶ 听</button>
      <br><span class="sub">同义表达也算对（如 learn/study）。请对照参考译文自评。</span>
      <div class="btn-row"><button class="btn ghost small" data-self="ok">我译对了</button><button class="btn ghost small" data-self="again">还需练习</button></div></div>`;
      $$("#trFb [data-self]",v).forEach(sb=>sb.addEventListener("click",()=>{
        if(sb.dataset.self==="ok")completeTask("writing");
        toast(sb.dataset.self==="ok"?"好，下一句 ✿":"照参考译文再译一遍");}));});}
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
  let clozeScored=false;
  $("#clozeCheck",v).addEventListener("click",()=>{if(clozeScored)return;clozeScored=true;$("#clozeCheck",v).disabled=true;
    let right=0;
    m.cloze.answers.forEach((a,i)=>{if($("#cloze"+i,v).value===a)right++;});
    recordAnswer("阅读",right===m.cloze.answers.length,"cetcloze|"+Date.now());
    if(right<m.cloze.answers.length)addWrong("阅读","选词填空："+m.cloze.passage,[],0,"答案顺序："+m.cloze.answers.join(", "),
      {source:"四级原创模拟题",type:"text",userAnswer:m.cloze.answers.map((_,i)=>$("#cloze"+i,v).value).join(", "),answerText:m.cloze.answers.join(", ")});
    $("#clozeFb",v).innerHTML=`<div class="feedback ${right===4?"":"bad"}">答对 ${right}/4。正确答案顺序：${m.cloze.answers.join(" → ")}</div>`;});
  const [q,opts,ans,why]=m.reading.quiz[0];
  $("#cetRead",v).innerHTML=`<p><b>${esc(q)}</b></p>${opts.map((o,i)=>`<button class="opt" data-i="${i}">${esc(o)}</button>`).join("")}<div id="cetReadFb"></div>`;
  let cetReadScored=false;
  $$("#cetRead .opt",v).forEach(b=>b.addEventListener("click",()=>{if(cetReadScored)return;cetReadScored=true;
    const i=+b.dataset.i,right=i===ans;
    recordAnswer("阅读",right,"cetread|"+Date.now());
    if(!right)addWrong("阅读",q,opts,ans,why,{source:"四级原创模拟题",type:"choice",userAnswer:opts[i]});
    $$("#cetRead .opt",v).forEach((o,j)=>{o.disabled=true;if(j===ans)o.classList.add("right");else if(j===i)o.classList.add("wrong");});
    $("#cetReadFb",v).innerHTML=`<div class="feedback ${right?"":"bad"}">${right?"答对了 ✓":"答错了"} ${esc(why)}</div>`;}));
  $("#cetTrCheck",v).addEventListener("click",()=>{
    const res=BloomLogic.keywordCheck(m.translate.groups,$("#cetTr",v).value);
    const miss=m.translate.groups.filter((g,i)=>!res.hits[i]).map(g=>g[0]);
    $("#cetTrFb",v).innerHTML=`<div class="feedback ${res.ok?"":"bad"}"><b>关键词提示</b>：要点命中 ${res.hit}/${res.total}${miss.length?"，可能缺少："+esc(miss.join("、")):"，要点齐全 ✓"}
    <br>参考译文：<b>${esc(m.translate.en)}</b><br><span class="sub">对照参考译文自评，不自动计入准确率或错题本。</span></div>`;});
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
    if(S.tasks[d].done[b.dataset.task]){awardOnce("task|"+d+"|"+b.dataset.task,5);S.checkins[d]=true;}save();go("plan");}));
  $("#pauseBtn",v).addEventListener("click",()=>{if(!S.tasks[d])todayTasks();S.tasks[d].paused=!S.tasks[d].paused;save();
    toast(S.tasks[d].paused?"已暂停，休息一下也没关系":"继续学习，加油 ✿");go("plan");});
};
// ---------- 错题本 ----------
VIEWS.wrong=function(v){
  const cats=["全部","单词","音标","语法","听力","阅读","写作","翻译"];
  let filter="全部";
  function render(){const list=S.wrong.filter(w=>filter==="全部"||w.cat===filter);
    v.innerHTML=`<h1>智能错题本</h1><p class="sub">答错自动收录，按题去重并记错次。点「重练」先自己作答，答案与解析作答后才显示。</p>
    <div class="seg" id="wrongCats">${cats.map(c=>`<button data-cat="${c}" class="${filter===c?"active":""}">${c}</button>`).join("")}</div>
    ${list.length?list.map(w=>`<div class="card"><span class="chip">${esc(w.cat)}</span><span class="chip green">错 ${w.count} 次</span>
      <span class="chip">${esc(w.source||w.cat)}</span><span class="sub">${esc(w.at)}</span>
      <p><b>${esc(w.q)}</b></p>
      <div class="btn-row"><button class="btn ghost small" data-fav="${w.id}">${w.fav?"★ 已收藏":"☆ 收藏"}</button>
      <button class="btn ghost small" data-retry="${w.id}">重练</button>
      <button class="btn green small" data-master="${w.id}">已掌握，移出</button></div>
      <div id="retry-${w.id}"></div></div>`).join(""):'<div class="card empty">✿ 这个分类暂时没有错题，继续保持。</div>'}`;
    $$("#wrongCats button",v).forEach(b=>b.addEventListener("click",()=>{filter=b.dataset.cat;render();}));
    $$("[data-fav]",v).forEach(b=>b.addEventListener("click",()=>{const w=S.wrong.find(x=>String(x.id)===b.dataset.fav);w.fav=!w.fav;save();render();}));
    $$("[data-master]",v).forEach(b=>b.addEventListener("click",()=>{S.wrong=S.wrong.filter(x=>String(x.id)!==b.dataset.master);awardOnce("wrongmaster|"+b.dataset.master,4);save();toast("已移出错题本 🌱");render();}));
    $$("[data-retry]",v).forEach(b=>b.addEventListener("click",()=>renderRetry(S.wrong.find(x=>String(x.id)===b.dataset.retry))));}
  function renderRetry(w){
    const box=document.getElementById("retry-"+w.id);if(!box)return;
    let scored=false;
    const listenBtn=w.listenText?`<button class="btn small" id="retryPlay">▶ 重播听力</button>`:"";
    const type=w.type||(w.options&&w.options.length>=2?"choice":"text");
    if(type==="choice"||type==="listen-choice"){
      box.innerHTML=`<p><b>重练：</b>${esc(w.q)}</p>${listenBtn}
      ${(w.options||[]).map((o,i)=>`<button class="opt" data-i="${i}">${esc(o)}</button>`).join("")}<div class="retryFb"></div>`;
      const pb=$("#retryPlay",box);if(pb)pb.addEventListener("click",()=>speak(w.listenText));
      $$(".opt",box).forEach(o=>o.addEventListener("click",()=>{
        if(scored)return;scored=true;
        const i=+o.dataset.i,right=i===w.ans;
        recordAnswer(w.cat,right,"wrongretry|"+w.id+"|"+Date.now());
        $$(".opt",box).forEach((x,j)=>{x.disabled=true;if(j===w.ans)x.classList.add("right");else if(j===i)x.classList.add("wrong");});
        if(!right){w.count++;w.at=todayStr();w.userAnswer=w.options[i];save();}
        $(".retryFb",box).innerHTML=`<div class="feedback ${right?"":"bad"}">${right?"答对了，可以点「已掌握」移出 ✓":"还是错了。"}
        <br>正确答案：<b>${esc((w.options||[])[w.ans]||"")}</b>${w.userAnswer?`<br>你上次的答案：${esc(w.userAnswer)}`:""}
        <br>解析：${esc(w.why)}</div>`;}));
    }else{
      // 拼写/填空/听写：保留原题型，重新输入；听写可重播且不提前显示原文
      box.innerHTML=`<p><b>重练：</b>${esc(w.q)}</p>${listenBtn}
      <label class="f">${type==="dictation"?"写下你听到的英文":"输入英文"}</label>
      <input type="text" class="retryInput" autocomplete="off" autocapitalize="none" placeholder="在这里重新作答">
      <div class="btn-row"><button class="btn small retryCheck">检查</button></div><div class="retryFb"></div>`;
      const pb=$("#retryPlay",box);if(pb)pb.addEventListener("click",()=>speak(w.listenText));
      $(".retryCheck",box).addEventListener("click",()=>{
        if(scored)return;scored=true;
        const val=$(".retryInput",box).value.trim();
        const target=w.answerText||"";
        const right=target&&BloomLogic.normText(val)===BloomLogic.normText(target);
        $(".retryCheck",box).disabled=true;$(".retryInput",box).disabled=true;
        recordAnswer(w.cat,!!right,"wrongretry|"+w.id+"|"+Date.now());
        if(!right){w.count++;w.at=todayStr();save();}
        $(".retryFb",box).innerHTML=`<div class="feedback ${right?"":"bad"}">${right?"答对了，可以点「已掌握」移出 ✓":"还是不对。"}
        ${target?`<br>正确答案：<b>${esc(target)}</b>`:""}${w.userAnswer?`<br>你上次的答案：${esc(w.userAnswer)}`:""}
        <br>解析：${esc(w.why)}</div>`;});
    }
  }
  render();
};
// ---------- 7 天日课 ----------
VIEWS.days=function(v,arg){
  if(arg!==undefined&&arg!==null&&arg!=="")return dayDetail(v,+arg);
  const today=todayDayLesson();
  v.innerHTML=`<h1>7 天日课</h1><p class="sub">每天一段：发音、词汇、语法、听力、阅读、听写、理解题，含旧词复习。没学完的可以补学。</p>
  ${DAYS.map(d=>{const p=S.dayProgress[d.day]||{};
    const doneN=["phon","words","grammar","listening","reading","dictation","quiz"].filter(k=>p[k]).length;
    const isToday=d.day===today.day,complete=doneN===7;
    return `<div class="card"><span class="chip ${complete?"green":""}">${complete?"✓ 已完成":isToday?"今天":"第 "+d.day+" 天"}</span>
    <h3 style="margin:.4em 0">第 ${d.day} 天 · ${esc(d.title)}</h3>
    <p class="sub">发音 ${d.letters.join("/")} · 单词 ${d.words.slice(0,3).join("、")}… · 语法「${esc(GRAMMAR[d.grammar].title)}」</p>
    <div class="progress" style="margin:8px 0"><i style="width:${doneN/7*100}%"></i></div>
    <button class="btn ${isToday?"":"ghost"} small" data-day="${d.day}">${complete?"复习这一课":doneN?"继续 / 补学":"开始这一课"}（${doneN}/7）</button></div>`;}).join("")}
  <div class="card"><b>后续内容</b><p class="sub">第 8 天起的日课、语法二/三阶段剩余课程、更多口语场景：<b>待更新</b>。</p></div>`;
  $$("[data-day]",v).forEach(b=>b.addEventListener("click",()=>go("days",b.dataset.day)));
};
function dayDetail(v,dayNum){
  const d=DAYS.find(x=>x.day===dayNum);if(!d)return go("days");
  const prog=S.dayProgress[d.day]=S.dayProgress[d.day]||{};
  const sections=[["phon","发音"],["words","词汇"],["grammar","语法"],["listening","听力"],["reading","阅读"],["dictation","听写"],["quiz","理解题"]];
  function mark(key){
    if(!prog[key]){prog[key]=true;awardOnce("day|"+d.day+"|"+key,3);save();}
    if(dayComplete(d.day))awardOnce("daycomplete|"+d.day,10);
    dayDetail(v,dayNum);
  }
  const doneN=sections.filter(([k])=>prog[k]).length;
  const nextDay=DAYS.find(x=>x.day===d.day+1);
  v.innerHTML=`<button class="btn ghost small" data-act="go" data-view="days">← 全部日课</button>
  <h1>第 ${d.day} 天 · ${esc(d.title)}</h1>
  <div class="progress" style="margin:10px 0"><i style="width:${doneN/7*100}%"></i></div>
  <p class="sub">完成 ${doneN}/7${dayComplete(d.day)?" · 本课已完成 ✿":""}</p>
  <div class="card"><b>1. 发音：字母 ${d.letters.join(" / ")}</b>
    <p class="sub">${d.letters.map(L=>{const l=LETTERS.find(x=>x.L===L);return `${L} 常见音 /${esc(l.sound)}/（${esc(l.word)}）`;}).join(" · ")}</p>
    <div class="btn-row">${d.letters.map(L=>`<button class="btn ghost small" data-day-letter="${L}">▶ ${L}</button>`).join("")}
    <button class="btn ghost small" data-act="go" data-view="phonetics" data-arg="letter:${d.letters[0]}">去音标页跟读</button>
    <button class="btn small" data-mark="phon">${prog.phon?"✓ 发音完成":"标记发音完成"}</button></div></div>
  <div class="card"><b>2. 词汇：今日 ${d.words.length} 词</b>
    <div>${d.words.map(w=>{const wd=WORDS.find(x=>x.w===w);return wd?`<button class="chip chip-btn" data-day-word="${esc(w)}">▶ ${esc(w)} ${esc(wd.cn)}</button>`:"";}).join("")}</div>
    ${d.review.length?`<p class="sub">旧词复习：${d.review.map(w=>`<button class="chip green chip-btn" data-day-word="${esc(w)}">▶ ${esc(w)}</button>`).join("")}</p>`:""}
    <div class="btn-row"><button class="btn ghost small" data-act="go" data-view="words">去背单词（今日配额）</button>
    <button class="btn small" data-mark="words">${prog.words?"✓ 词汇完成":"标记词汇完成"}</button></div></div>
  <div class="card"><b>3. 语法：${esc(GRAMMAR[d.grammar].title)}</b>
    <div class="btn-row"><button class="btn ghost small" data-act="go" data-view="grammar" data-arg="${d.grammar}">打开这一课</button>
    <button class="btn small" data-mark="grammar">${prog.grammar||S.lessonsDone[d.grammar]?"✓ 语法完成":"标记语法完成"}</button></div></div>
  <div class="card"><b>4. 听力：${esc(LISTENING[d.listening].title)}</b>
    <div class="btn-row"><button class="btn ghost small" data-act="go" data-view="listening" data-arg="${d.listening}">打开听力</button>
    <button class="btn small" data-mark="listening">${prog.listening||S.listeningDone[d.listening]?"✓ 听力完成":"标记听力完成"}</button></div></div>
  <div class="card"><b>5. 阅读：${esc(READING[d.reading].title)}</b>
    <div class="btn-row"><button class="btn ghost small" data-act="go" data-view="reading" data-arg="${d.reading}">打开阅读（可点词查义）</button>
    <button class="btn small" data-mark="reading">${prog.reading?"✓ 阅读完成":"标记阅读完成"}</button></div></div>
  <div class="card"><b>6. 听写</b><p class="sub">播放句子，把听到的英文写下来。</p>
    <button class="btn small" id="dayDictPlay">▶ 播放听写句</button>
    <label class="f">你的听写</label><input type="text" id="dayDictInput" autocomplete="off" autocapitalize="none" ${prog.dictation?"disabled":""}>
    <div class="btn-row"><button class="btn" id="dayDictCheck" ${prog.dictation?"disabled":""}>检查听写</button></div>
    <div id="dayDictFb">${prog.dictation?`<div class="feedback">听写已完成 ✓ 原句：<b>${esc(d.dictation)}</b></div>`:""}</div></div>
  <div class="card"><b>7. 理解题（原创模拟题）</b><p><b>${esc(d.quiz[0])}</b></p>
    <div id="dayQuiz">${d.quiz[1].map((o,i)=>`<button class="opt" data-i="${i}" ${prog.quiz?"disabled":""}>${esc(o)}</button>`).join("")}</div>
    <div id="dayQuizFb">${prog.quiz?`<div class="feedback">理解题已完成 ✓ ${esc(d.quiz[3])}</div>`:""}</div></div>
  ${dayComplete(d.day)?`<div class="card" style="text-align:center"><b>第 ${d.day} 天完成 ✿</b>
    ${nextDay?`<p class="sub">下一课：第 ${nextDay.day} 天 · ${esc(nextDay.title)}</p>
    <button class="btn" data-act="go" data-view="days" data-arg="${nextDay.day}">看下一课</button>`
    :'<p class="sub">7 天日课全部完成！后续日课待更新，先按每日计划复习。</p>'}</div>`:""}`;
  // 已在模块里完成的语法/听力自动同步到日课
  let synced=false;
  if(S.lessonsDone[d.grammar]&&!prog.grammar){prog.grammar=true;synced=true;}
  if(S.listeningDone[d.listening]&&!prog.listening){prog.listening=true;synced=true;}
  if(synced){save();dayDetail(v,dayNum);return;}
  $$("[data-mark]",v).forEach(b=>b.addEventListener("click",()=>{
    const key=b.dataset.mark;
    if(key==="grammar")completeTask("grammar");
    if(key==="listening")completeTask("listening");
    if(key==="reading")completeTask("reading");
    if(key==="words")completeTask("words");
    if(key==="phon")completeTask("phon");
    mark(key);}));
  $$("[data-day-letter]",v).forEach(b=>b.addEventListener("click",()=>{
    const l=LETTERS.find(x=>x.L===b.dataset.dayLetter);
    playPhon(l.kk);}));
  $$("[data-day-word]",v).forEach(b=>b.addEventListener("click",()=>speak(b.dataset.dayWord,{slow:true})));
  $("#dayDictPlay",v).addEventListener("click",()=>speak(d.dictation,{slow:true}));
  const dc=$("#dayDictCheck",v);
  if(dc&&!prog.dictation)dc.addEventListener("click",()=>{
    const val=$("#dayDictInput",v).value;
    const right=BloomLogic.normText(val)===BloomLogic.normText(d.dictation);
    recordAnswer("听力",right,"daydict|"+d.day+"|"+Date.now());
    if(!right)addWrong("听力","听写一句英文（点重练可重播）",[],0,"正确原文："+d.dictation,
      {source:"日课听写",type:"dictation",listenText:d.dictation,userAnswer:val,answerText:d.dictation});
    $("#dayDictFb",v).innerHTML=`<div class="feedback ${right?"":"bad"}">${right?"听写正确 ✓":"有出入，原句是：<b>"+esc(d.dictation)+"</b>"}</div>`;
    mark("dictation");});
  let qScored=!!prog.quiz;
  $$("#dayQuiz .opt",v).forEach(b=>b.addEventListener("click",()=>{
    if(qScored)return;qScored=true;
    const i=+b.dataset.i,right=i===d.quiz[2];
    recordAnswer("阅读",right,"dayquiz|"+d.day+"|"+Date.now());
    $$("#dayQuiz .opt",v).forEach((o,j)=>{o.disabled=true;if(j===d.quiz[2])o.classList.add("right");else if(j===i)o.classList.add("wrong");});
    if(!right)addWrong("阅读",d.quiz[0],d.quiz[1],d.quiz[2],d.quiz[3],{source:"日课理解题",type:"choice",userAnswer:d.quiz[1][i]});
    $("#dayQuizFb",v).innerHTML=`<div class="feedback ${right?"":"bad"}">${right?"答对了 ✓":"答错了"} ${esc(d.quiz[3])}</div>`;
    mark("quiz");}));
}
// ---------- 口语优先七天课 ----------
const DLG_STEPS=["先听","跟着说","轮到我","换个说法","明天再练"];
const RATING_LABEL={can:"能自己说",hint:"需要提示",again:"再练一次"};
function dlgProg(day){
  if(!S.dialogue.start){S.dialogue.start=todayStr();}
  const p=S.dialogue.lessons[day]=Object.assign({step:0,turn:0,followIdx:0,ratings:{},done:false,doneAt:"",variantDone:false},
    S.dialogue.lessons[day]||{});
  if(!p.ratings||typeof p.ratings!=="object")p.ratings={};
  save();return p;
}
function speakEnd(text,opts,onend){try{stopSpeak();utter(text,opts||{},speakToken,onend);}
  catch(e){toast("此浏览器不支持语音合成");if(onend)onend();}}
VIEWS.dialogue=function(v,arg){
  if(arg===undefined||arg===null||arg===""){
    const cur=BloomLogic.dialogueCurrentDay(S.dialogue,todayStr(),DIALOGUES.length);
    const q=BloomLogic.dialogueReviewQueue(S.dialogue,todayStr());
    v.innerHTML=`<h1>口语优先七天课</h1><p class="sub">每天约 15 分钟一段对话：先听、跟着说、轮到我、换个说法、明天再练。不用先做测试或背单词。</p>
    ${q.length?`<div class="card"><b>先复习 ${q.length} 句</b><p class="sub">这些是之前标了「需要提示/再练一次」的句子，打开今天的课先复习它们。</p>
    <button class="btn small" data-act="go" data-view="dialogue" data-arg="${cur}">去复习并开始第 ${cur} 天</button></div>`:""}
    ${DIALOGUES.map(d=>{const p=BloomLogic.lessonProg(S.dialogue,d.day);
      return `<div class="card"><span class="chip ${p.done?"green":""}">${p.done?"✓ 已完成":d.day===cur?"今天":"第 "+d.day+" 天"}</span>
      <h3 style="margin:.4em 0">第 ${d.day} 天 · ${esc(d.title)}</h3>
      <p class="sub">${esc(d.scene)}<br>目标：${esc(d.goal)}${p.step&&!p.done?"<br>进度："+DLG_STEPS[p.step]:""}</p>
      <button class="btn ${d.day===cur?"":"ghost"} small" data-dlg-day="${d.day}">${p.done?"复习这一课":p.step||p.turn?"继续练习":"开始这一课"}</button></div>`;}).join("")}
    <div class="card"><b>后续内容</b><p class="sub">第 8 天起的对话课：<b>待更新</b>。音标、词汇、语法、四级入口都在首页，随时可以查。</p></div>`;
    $$("[data-dlg-day]",v).forEach(b=>b.addEventListener("click",()=>go("dialogue",b.dataset.dlgDay)));
    return;
  }
  const lesson=DIALOGUES[+arg-1];if(!lesson)return go("dialogue");
  const prog=dlgProg(lesson.day);
  let hintLevel=0,showEn=false,showCn=false,refShown=false,patternShown=!!prog.variantDone;
  const meLines=lesson.lines.map((l,i)=>({...l,i})).filter(l=>l.who==="me");
  function saveProg(){save();}
  function phonTipHTML(en){
    const t=lesson.phonTips.find(x=>x.en===en);if(!t)return "";
    return `<div class="phon-tip" hidden><p class="sub">美式音标 ${esc(t.ipa)}<br>${esc(t.tip)}</p></div>
    <button class="speak-btn" data-phontip>发音提示</button>`;
  }
  function bindPhonTips(root){
    $$("[data-phontip]",root).forEach(b=>b.addEventListener("click",()=>{
      const box=b.parentElement.querySelector(".phon-tip");if(box)box.hidden=!box.hidden;}));
  }
  function reviewCardHTML(){
    const q=BloomLogic.dialogueReviewQueue(S.dialogue,todayStr());
    if(!q.length)return "";
    return `<div class="card" id="reviewCard"><b>先复习之前的句子（${q.length}）</b>
    <p class="sub">听一遍、自己说一遍，再重新选一次。选「能自己说」后这句就离开复习队列。</p>
    ${q.map((it,qi)=>{const l=DIALOGUES[it.day-1].lines[it.line];
      return `<div class="line-row"><span>第 ${it.day} 天 · ${esc(l.cn)}<br><span class="sub">${esc(l.en)}</span></span>
      <span><button class="speak-btn" data-review-play="${qi}">▶ 听</button></span></div>
      <div class="btn-row">${Object.entries(RATING_LABEL).map(([r,label])=>
        `<button class="btn ghost small" data-review-rate="${qi}|${r}">${label}</button>`).join("")}</div>`;}).join("")}
    </div>`;
  }
  function bindReview(){
    const q=BloomLogic.dialogueReviewQueue(S.dialogue,todayStr());
    $$("[data-review-play]",v).forEach(b=>b.addEventListener("click",()=>{
      const it=q[+b.dataset.reviewPlay];speak(DIALOGUES[it.day-1].lines[it.line].en);}));
    $$("[data-review-rate]",v).forEach(b=>b.addEventListener("click",()=>{
      const [qi,r]=b.dataset.reviewRate.split("|");const it=q[+qi];
      BloomLogic.applySelfRating(S.dialogue,it.day,it.line,r,todayStr());save();
      toast(r==="can"?"好，这句过关了 ✿":"已记录，明天再复习这句");render();}));
  }
  function wordsCardHTML(){
    return `<div class="card"><b>今天对话里的词</b><p class="sub">点词听发音、看词性意思和搭配。</p>
    <div>${lesson.words.map((w,i)=>`<button class="chip chip-btn" data-dlg-word="${i}">▶ ${esc(w.w)}</button>`).join("")}</div>
    <div id="dlgWordInfo"></div></div>`;
  }
  function bindWords(){
    $$("[data-dlg-word]",v).forEach(b=>b.addEventListener("click",()=>{
      const w=lesson.words[+b.dataset.dlgWord];
      $("#dlgWordInfo",v).innerHTML=`<div class="feedback"><b>${esc(w.w)}</b> ${esc(w.ipa)} ${esc(w.pos)} <b>${esc(w.cn)}</b>
      <button class="speak-btn" data-act="speak" data-text="${esc(w.w)}">▶ 发音</button>
      <br><span class="sub">搭配：${esc(w.col)}</span></div>`;
      speak(w.w);}));
  }
  function extraCardHTML(){
    const ex=lesson.extra;
    return `<div class="card"><b>可选加练（同一场景）</b><p class="sub">时间充裕时再做，不做也不影响今天的对话。</p>
    <div class="btn-row">
      <button class="btn ghost small" data-act="go" data-view="listening" data-arg="${ex.listening}">四级听力预备：${esc(LISTENING[ex.listening].title)}</button>
      <button class="btn ghost small" data-act="go" data-view="reading" data-arg="${ex.reading}">短阅读：${esc(READING[ex.reading].title)}</button>
      <button class="btn ghost small" data-act="go" data-view="cet4">四级专区</button>
    </div>
    <p class="sub">翻译一句：${esc(ex.translateCn)}
    <button class="speak-btn" id="extraTrBtn">看参考译文</button></p>
    <div id="extraTr"></div></div>`;
  }
  function bindExtra(){
    const b=$("#extraTrBtn",v);
    if(b)b.addEventListener("click",()=>{
      $("#extraTr",v).innerHTML=`<div class="feedback">${esc(lesson.extra.translateEn)}
      <button class="speak-btn" data-act="speak" data-text="${esc(lesson.extra.translateEn)}">▶ 听</button></div>`;});
  }
  function stepNavHTML(){
    return `<div class="seg" id="dlgSteps">${DLG_STEPS.map((n,i)=>
      `<button data-step="${i}" class="${prog.step===i?"active":""}">${i+1}. ${n}</button>`).join("")}</div>
    <div class="progress" style="margin:8px 0"><i style="width:${prog.done?100:(prog.step)/5*100}%"></i></div>`;
  }
  function gotoStep(i){prog.step=Math.max(0,Math.min(4,i));hintLevel=0;refShown=false;saveProg();render();}
  function render(){
    clearInterval(dlgTimer);dlgTimer=null;
    v.innerHTML=`<button class="btn ghost small" data-act="go" data-view="dialogue">← 七天对话课</button>
    <h1>第 ${lesson.day} 天 · ${esc(lesson.title)}</h1>
    <p class="sub">场景：${esc(lesson.scene)}<br>今天要做成的一件事：<b>${esc(lesson.goal)}</b>${prog.done?" · ✓ 已完成":""}</p>
    ${prog.step===0?reviewCardHTML():""}
    ${stepNavHTML()}
    <div id="dlgBody"></div>
    ${wordsCardHTML()}
    ${extraCardHTML()}`;
    $$("#dlgSteps button",v).forEach(b=>b.addEventListener("click",()=>gotoStep(+b.dataset.step)));
    bindReview();bindWords();bindExtra();
    [stepListen,stepFollow,stepRole,stepVariant,stepRate][prog.step]($("#dlgBody",v));
  }
  // 第一步：先听
  function stepListen(body){
    body.innerHTML=`<div class="card"><b>1. 先听（约 2 分钟）</b>
    <p>${esc(lesson.scene)}先听整段对话，不用看英文，听懂大意就行。可以不限次数重听。</p>
    <div class="btn-row">
      <button class="btn" id="playAllDlg">▶ 播放整段对话</button>
      <button class="btn ghost" id="stopDlg">■ 停止</button>
      <button class="btn ghost" id="toggleDlgEn">${showEn?"隐藏英文":"展开英文"}</button>
      <button class="btn ghost" id="toggleDlgCn">${showCn?"隐藏中文":"展开中文"}</button>
    </div>
    <div id="dlgLines">${lesson.lines.map(l=>`<div class="line-row"><span>
      <span class="chip ${l.who==="me"?"green":""}">${l.who==="me"?"我":"对方"}</span>
      ${showEn?`<span class="en">${esc(l.en)}</span>`:'<span class="sub">（英文已隐藏，先听）</span>'}
      ${showCn?`<br><span class="sub">${esc(l.cn)}</span>`:""}</span>
      <button class="speak-btn" data-line-play="${esc(l.en)}">▶</button></div>`).join("")}</div>
    ${lesson.qa?`<div class="ex"><b>听后问答</b><br>
      <button class="btn ghost small" id="qaPlay">▶ 听问题</button>
      <span class="sub">${esc(lesson.qa.qcn)}</span>
      <div class="btn-row"><button class="btn ghost small" id="qaShow">看答案</button></div>
      <div id="qaAns"></div></div>`:""}
    <div class="btn-row"><button class="btn" id="toFollow">听懂大意了，下一步：跟着说</button></div></div>`;
    $("#playAllDlg",body).addEventListener("click",()=>
      speakSeq(lesson.lines.map(l=>({text:l.en})),{gap:650}));
    $("#stopDlg",body).addEventListener("click",stopSpeak);
    $("#toggleDlgEn",body).addEventListener("click",()=>{showEn=!showEn;render();});
    $("#toggleDlgCn",body).addEventListener("click",()=>{showCn=!showCn;render();});
    $$("[data-line-play]",body).forEach(b=>b.addEventListener("click",()=>speak(b.dataset.linePlay)));
    const qa=$("#qaPlay",body);
    if(qa){qa.addEventListener("click",()=>speak(lesson.qa.q));
      $("#qaShow",body).addEventListener("click",()=>{
        $("#qaAns",body).innerHTML=`<div class="feedback">${esc(lesson.qa.q)}<br><b>${esc(lesson.qa.a)}</b>（${esc(lesson.qa.acn)}）
        <button class="speak-btn" data-act="speak" data-text="${esc(lesson.qa.a)}">▶ 听答案</button></div>`;});}
    $("#toFollow",body).addEventListener("click",()=>gotoStep(1));
  }
  // 第二步：跟着说
  function stepFollow(body){
    const idx=Math.min(prog.followIdx||0,lesson.lines.length-1);
    const l=lesson.lines[idx];
    body.innerHTML=`<div class="card"><b>2. 跟着说（约 3 分钟）</b>
    <p class="sub">第 ${idx+1}/${lesson.lines.length} 句 · ${l.who==="me"?"我的台词":"对方的台词"}。听一句，播完后留 5 秒，你跟着说一遍。</p>
    <p style="font-size:1.2rem"><b>${esc(l.en)}</b><br><span class="sub">${esc(l.cn)}</span></p>
    ${phonTipHTML(l.en)}
    <div class="btn-row">
      <button class="btn" id="followPlay">▶ 正常语速</button>
      <button class="btn ghost" id="followSlow">🐢 慢速</button>
      <button class="btn ghost" id="followAgain">↻ 再听一次</button>
      <button class="btn ghost" id="followPause" disabled>⏸ 暂停等待</button>
    </div>
    <p class="sub" id="followWait">点播放，播完开始跟读倒计时。</p>
    <div class="btn-row">
      <button class="btn ghost" id="followPrev" ${idx===0?"disabled":""}>上一句</button>
      ${idx+1<lesson.lines.length?`<button class="btn" id="followNext">下一句</button>`
        :`<button class="btn" id="followDone">跟读完了，下一步：轮到我</button>`}
    </div>
    <div class="card" style="box-shadow:none"><b>录音可选</b>
      <div class="btn-row"><button class="btn ghost small" data-act="rec">● 开始录音</button>
      <button class="btn ghost small" data-act="playrec">▶ 回放我的录音</button>
      <button class="btn ghost small" data-act="speak" data-text="${esc(l.en)}">▶ 原音对比</button></div>
      <p class="sub">只在你点录音时才申请麦克风权限；拒绝也没关系，不录音一样能练。没有发音分数，自己对比原音听。</p></div>
    </div>`;
    bindPhonTips(body);
    let waitLeft=0,paused=false;
    function startWait(){
      clearInterval(dlgTimer);waitLeft=5;paused=false;
      const pb=$("#followPause",body);pb.disabled=false;pb.textContent="⏸ 暂停等待";
      const tick=()=>{const w=$("#followWait",body);if(!w){clearInterval(dlgTimer);return;}
        w.textContent=paused?`已暂停，剩 ${waitLeft} 秒，说完点继续。`:`跟读时间：剩 ${waitLeft} 秒，大声说出来。`;};
      tick();
      dlgTimer=setInterval(()=>{if(paused)return;waitLeft--;
        if(waitLeft<=0){clearInterval(dlgTimer);dlgTimer=null;
          const w=$("#followWait",body);if(w)w.textContent="说完了？可以再听一次，或去下一句。";
          const pb2=$("#followPause",body);if(pb2)pb2.disabled=true;return;}
        tick();},1000);
    }
    const play=slow=>speakEnd(l.en,{slow},startWait);
    $("#followPlay",body).addEventListener("click",()=>play(false));
    $("#followSlow",body).addEventListener("click",()=>play(true));
    $("#followAgain",body).addEventListener("click",()=>play(false));
    $("#followPause",body).addEventListener("click",e=>{
      paused=!paused;e.target.textContent=paused?"▶ 继续等待":"⏸ 暂停等待";});
    const prev=$("#followPrev",body);
    if(prev)prev.addEventListener("click",()=>{prog.followIdx=idx-1;saveProg();render();});
    const nx=$("#followNext",body);
    if(nx)nx.addEventListener("click",()=>{prog.followIdx=idx+1;saveProg();render();});
    const dn=$("#followDone",body);
    if(dn)dn.addEventListener("click",()=>gotoStep(2));
  }
  // 第三步：轮到我
  function stepRole(body){
    const turn=Math.min(prog.turn||0,lesson.lines.length);
    if(turn>=lesson.lines.length){
      body.innerHTML=`<div class="card"><b>3. 轮到我（约 5 分钟）</b>
      <p>整段对话接完了 ✿ 下一步换个说法再练一次。</p>
      <div class="btn-row"><button class="btn ghost" id="roleRestart">再接一遍</button>
      <button class="btn" id="roleDone">下一步：换个说法</button></div></div>`;
      $("#roleRestart",body).addEventListener("click",()=>{prog.turn=0;saveProg();render();});
      $("#roleDone",body).addEventListener("click",()=>gotoStep(3));
      return;
    }
    const l=lesson.lines[turn];
    const history=lesson.lines.slice(0,turn).map(x=>
      `<div class="line-row"><span><span class="chip ${x.who==="me"?"green":""}">${x.who==="me"?"我":"对方"}</span> ${esc(x.en)}</span></div>`).join("");
    if(l.who==="other"){
      body.innerHTML=`<div class="card"><b>3. 轮到我（约 5 分钟）</b>
      <p class="sub">网站扮演对方，只播对方的台词。先听，听完点继续。</p>
      ${history}
      <p><span class="chip">对方</span> <span class="sub">（先听，不看英文）</span></p>
      <div class="btn-row">
        <button class="btn" id="rolePlay">▶ 听对方说</button>
        <button class="btn ghost" id="roleSlow">🐢 慢速再听</button>
        <button class="btn ghost" id="roleShow">看英文和中文</button>
      </div><div id="roleText"></div>
      <div class="btn-row"><button class="btn" id="roleNext">听完了，继续</button></div></div>`;
      $("#rolePlay",body).addEventListener("click",()=>speak(l.en));
      $("#roleSlow",body).addEventListener("click",()=>speak(l.en,{slow:true}));
      $("#roleShow",body).addEventListener("click",()=>{
        $("#roleText",body).innerHTML=`<div class="feedback"><b>${esc(l.en)}</b><br><span class="sub">${esc(l.cn)}</span></div>`;});
      $("#roleNext",body).addEventListener("click",()=>{prog.turn=turn+1;saveProg();render();});
    }else{
      body.innerHTML=`<div class="card"><b>3. 轮到我（约 5 分钟）</b>
      ${history}
      <p><span class="chip green">轮到我</span></p>
      <p style="font-size:1.15rem">你要说：<b>${esc(l.cn)}</b></p>
      <p class="sub">先自己开口说，英文参考先藏着。说完再听参考回答对照。</p>
      <div id="hintBox"></div>
      <div class="btn-row">
        <button class="btn ghost" id="hintBtn">给点提示</button>
        <button class="btn" id="refBtn">听参考回答</button>
        <button class="btn ghost" id="roleNext">继续</button>
      </div>
      <div id="refBox"></div>
      <div class="card" style="box-shadow:none"><b>录音可选</b>
        <div class="btn-row"><button class="btn ghost small" data-act="rec">● 开始录音</button>
        <button class="btn ghost small" data-act="playrec">▶ 回放我的录音</button></div>
        <p class="sub">只在点录音时申请权限，拒绝后照样继续练习。无发音分数。</p></div>
      </div>`;
      $("#hintBtn",body).addEventListener("click",()=>{
        hintLevel=Math.min(2,hintLevel+1);
        $("#hintBox",body).innerHTML=`<div class="feedback">${hintLevel===1?"句首提示":"整句提示"}：<b>${esc(BloomLogic.hintText(l.en,hintLevel))}</b></div>`;});
      $("#refBtn",body).addEventListener("click",()=>{
        refShown=true;speak(l.en);
        $("#refBox",body).innerHTML=`<div class="feedback">参考回答：<b>${esc(l.en)}</b><br><span class="sub">${esc(l.cn)}</span>
        ${phonTipHTML(l.en)}</div>`;
        bindPhonTips(body);});
      $("#roleNext",body).addEventListener("click",()=>{prog.turn=turn+1;hintLevel=0;saveProg();render();});
    }
  }
  // 第四步：换个说法
  function stepVariant(body){
    const va=lesson.variant;
    body.innerHTML=`<div class="card"><b>4. 换个说法（约 3 分钟）</b>
    <p>${esc(va.task)}</p>
    <p class="sub">只换一个时间、物品或地点。允许多种自然回答，不判对错，自己说完再听参考。</p>
    ${va.otherEn?`<div class="btn-row">
      <button class="btn" id="varPlay">▶ 听对方新台词</button>
      <button class="btn ghost" id="varSlow">🐢 慢速</button>
      <button class="btn ghost" id="varShow">看英文和中文</button></div><div id="varText"></div>`:""}
    <div id="varHint"></div>
    <div class="btn-row">
      <button class="btn ghost" id="varHintBtn">给点提示</button>
      <button class="btn" id="varRefBtn">听参考回答</button>
    </div>
    <div id="varRef"></div>
    <div class="btn-row"><button class="btn ghost" id="patternBtn">${patternShown?"收起句型讲解":"说完了，看句型讲解"}</button></div>
    <div id="patternBox">${patternShown?`<div class="feedback"><b>句型：</b>${esc(lesson.pattern)}</div>`:""}</div>
    <div class="btn-row"><button class="btn" id="varDone">下一步：明天再练（自评）</button></div></div>`;
    if(va.otherEn){
      $("#varPlay",body).addEventListener("click",()=>speak(va.otherEn));
      $("#varSlow",body).addEventListener("click",()=>speak(va.otherEn,{slow:true}));
      $("#varShow",body).addEventListener("click",()=>{
        $("#varText",body).innerHTML=`<div class="feedback"><b>${esc(va.otherEn)}</b><br><span class="sub">${esc(va.otherCn)}</span></div>`;});
    }
    $("#varHintBtn",body).addEventListener("click",()=>{
      hintLevel=Math.min(2,hintLevel+1);
      $("#varHint",body).innerHTML=`<div class="feedback">${hintLevel===1?"句首提示":"整句提示"}：<b>${esc(va.refs.map(r=>BloomLogic.hintText(r,hintLevel)).join(" / "))}</b></div>`;});
    $("#varRefBtn",body).addEventListener("click",()=>{
      speakSeq(va.refs.map(r=>({text:r.replace(/___/g,"Lin")})),{gap:650});
      $("#varRef",body).innerHTML=`<div class="feedback">参考回答：<b>${esc(va.refs.join(" / "))}</b><br><span class="sub">${esc(va.refCn)}</span></div>`;});
    $("#patternBtn",body).addEventListener("click",()=>{patternShown=!patternShown;render();});
    $("#varDone",body).addEventListener("click",()=>{prog.variantDone=true;saveProg();gotoStep(4);});
  }
  // 第五步：明天再练（自评）
  function stepRate(body){
    const next=DIALOGUES[lesson.day]; // 下一天（day 为 1 起）
    body.innerHTML=`<div class="card"><b>5. 明天再练（约 2 分钟）</b>
    <p class="sub">给今天你要说的每句选一个。标「需要提示/再练一次」的句子，明天会先复习，再进入新情境。自评不用录音、没有分数。</p>
    ${meLines.map(l=>{const cur=(prog.ratings[l.i]||{}).r;
      return `<div class="line-row"><span><b>${esc(l.en)}</b><br><span class="sub">${esc(l.cn)}</span></span>
      <button class="speak-btn" data-rate-play="${esc(l.en)}">▶ 听</button></div>
      <div class="btn-row">${Object.entries(RATING_LABEL).map(([r,label])=>
        `<button class="btn ${cur===r?"green":"ghost"} small" data-rate="${l.i}|${r}">${cur===r?"✓ ":""}${label}</button>`).join("")}</div>`;}).join("")}
    <div id="rateFb">${prog.done?`<div class="feedback">第 ${lesson.day} 天已完成 ✿${next?` 明天：第 ${next.day} 天 · ${esc(next.title)}`:" 七天对话课全部完成，后续待更新。"}</div>`:""}</div>
    <div class="btn-row">
      ${prog.done
        ?`${next?`<button class="btn" data-act="go" data-view="dialogue" data-arg="${next.day}">看下一课</button>`:""}
          <button class="btn ghost" data-act="go" data-view="home">回首页</button>`
        :`<button class="btn" id="dlgComplete">完成今天的对话</button>`}
    </div></div>`;
    $$("[data-rate-play]",body).forEach(b=>b.addEventListener("click",()=>speak(b.dataset.ratePlay)));
    $$("[data-rate]",body).forEach(b=>b.addEventListener("click",()=>{
      const [line,r]=b.dataset.rate.split("|");
      BloomLogic.applySelfRating(S.dialogue,lesson.day,+line,r,todayStr());
      prog.ratings=S.dialogue.lessons[lesson.day].ratings;save();render();}));
    const doneBtn=$("#dlgComplete",body);
    if(doneBtn)doneBtn.addEventListener("click",()=>{
      const unrated=meLines.filter(l=>!prog.ratings[l.i]);
      if(unrated.length){toast("先给每句选一下：能自己说 / 需要提示 / 再练一次");return;}
      prog.done=true;prog.doneAt=todayStr();save();
      awardOnce("dialogue|"+lesson.day,10);S.checkins[todayStr()]=true;completeTask("speaking");save();
      toast("今天的对话完成了，花园又长大一点 🌱");render();});
  }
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
    S.checkins[todayStr()]=true;awardOnce("checkin|"+todayStr(),3);save();go("me");});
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
      S=normalizeState(data);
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
// 口语优先：首次进入不弹水平测试、不挡「开始今日对话」。
// 测试是可选项，入口在首页下方与「我的」里，做不做都不影响开始对话。
if("serviceWorker" in navigator&&location.protocol.startsWith("http")){
  navigator.serviceWorker.register("sw.js").catch(()=>{});
}
