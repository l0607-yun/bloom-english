// Bloom English 纯逻辑（无 DOM 依赖，可被 tests/ 直接加载回测）
"use strict";
const BloomLogic=(()=>{
  // 设备当地日历日（不用 UTC 截取）：北京时间 23:59 仍是当天，00:01 进入下一天
  function localDateStr(d=new Date()){
    const p=n=>String(n).padStart(2,"0");
    return d.getFullYear()+"-"+p(d.getMonth()+1)+"-"+p(d.getDate());
  }
  function addDaysStr(str,n){
    const [y,m,dd]=str.split("-").map(Number);
    const d=new Date(y,m-1,dd,12,0,0); // 当地正午，避免夏令时/时区边界
    d.setDate(d.getDate()+n);
    return localDateStr(d);
  }
  const INTERVALS=[1,3,7,14,30];
  // stage = 已连续答对并排过期的次数（0=新词）。首次答对 1 天后复习，之后 3/7/14/30；答错次日。
  function srsNext(stage,right,today){
    stage=stage||0;
    if(right){
      const interval=INTERVALS[Math.min(stage,INTERVALS.length-1)];
      return {stage:Math.min(stage+1,INTERVALS.length),interval,due:addDaysStr(today,interval)};
    }
    return {stage:Math.max(0,stage-1),interval:1,due:addDaysStr(today,1)};
  }
  function normText(s){
    return String(s??"").toLowerCase().replace(/[’]/g,"'").replace(/[^a-z0-9' ]/g," ").replace(/\s+/g," ").trim();
  }
  // groups: [[同义表达,...],...] 每组命中任意一个即算命中该要点；整词/短语边界匹配
  function keywordCheck(groups,input){
    const text=" "+normText(input)+" ";
    const hits=groups.map(g=>g.some(k=>{
      const kk=normText(k);
      return kk&&text.includes(" "+kk+" ");
    }));
    return {hits,hit:hits.filter(Boolean).length,total:groups.length,ok:hits.every(Boolean)};
  }
  // 错题去重：同 key 只保留一条并累加错次，更新用户原答案
  function upsertWrong(list,item){
    const ex=list.find(w=>w.key===item.key);
    if(ex){ex.count=(ex.count||1)+1;ex.at=item.at;if(item.userAnswer!==undefined)ex.userAnswer=item.userAnswer;return ex;}
    list.push(item);return item;
  }
  // 防重复计分：同一 key 只放行第一次
  function makeOnceScorer(){
    const seen=new Set();
    return key=>{if(seen.has(key))return false;seen.add(key);return true;};
  }
  // 当天新词名单构建（仅在当天尚无保存名单时调用一次，之后以保存名单为准）
  // 迁移兼容：升级当天若已有词被学过且到期日为明天（如刚学完 apple），把它算进当天名单并跳过已学位置，
  // 避免刷新后新词从 book 重新编号、配额变成 10 个全新词。
  function buildDailyPlan(allWords,wordState,quota,today){
    const due=allWords.filter(w=>{const st=wordState[w];return st&&st.due&&st.due<=today;});
    const tomorrow=addDaysStr(today,1);
    const fresh=[];
    for(const w of allWords){
      if(fresh.length>=quota)break;
      const st=wordState[w];
      if(!st||!st.seen)fresh.push(w);
      else if(st.due===tomorrow&&due.indexOf(w)<0)fresh.push(w); // 今天刚学/刚错、排到明天复习的，仍属当天名单
    }
    let freshPos=0;
    while(freshPos<fresh.length&&wordState[fresh[freshPos]]&&wordState[fresh[freshPos]].seen)freshPos++;
    return {date:today,review:due,fresh,freshPos,pos:0,mode:"card"};
  }
  // 辨音题选项：正确答案 + 同组确定性干扰项，保证唯一、互不重复
  function phonQuizOptions(phonemes,kk){
    const p=phonemes.find(x=>x.kk===kk);if(!p)return[];
    const same=phonemes.filter(x=>x.g===p.g&&x.kk!==kk);
    const pool=same.length>=2?same:phonemes.filter(x=>x.kk!==kk);
    const i=pool.findIndex(x=>x.kk>kk);
    const picks=[];
    for(let k=0;picks.length<2&&k<pool.length;k++){
      const cand=pool[(Math.max(i,0)+k)%pool.length];
      if(!picks.includes(cand.kk))picks.push(cand.kk);
    }
    return [kk,...picks];
  }
  // 按水平测试薄弱项决定语法选课顺序，返回下一节未完成课的下标
  function nextGrammarIdx(grammar,lessonsDone,testResult){
    const weak=(testResult&&testResult.weak)||[];
    let order=grammar.map((g,i)=>i);
    if(testResult&&!weak.includes("基础语法")&&testResult.score>=12){
      order=[...order.filter(i=>grammar[i].stage>=2),...order.filter(i=>grammar[i].stage<2)];
    }
    const next=order.find(i=>!lessonsDone[i]);
    return next===undefined?order[order.length-1]:next;
  }
  // ---- 拼写订正状态机：首次检查只计分一次；订正可反复输入，
  // 订正检查必须先读输入再决定是否清空（旧 bug 是双重绑定导致先清空后读取，拼对也报错）
  function spellFlow(target){
    const t=String(target).toLowerCase();
    let phase="first"; // first -> awaitRetry -> correction -> done
    let firstRight=null,correctionRight=false,scoredCount=0;
    return {
      get phase(){return phase;},
      get firstRight(){return firstRight;},
      get scoredCount(){return scoredCount;},
      check(input){
        if(phase!=="first")return {ignored:true,phase};
        const right=String(input??"").trim().toLowerCase()===t;
        firstRight=right;scoredCount=1;
        phase=right?"done":"awaitRetry";
        return {right,scoredNow:true,phase};
      },
      beginRetry(){
        if(phase!=="awaitRetry")return false;
        phase="correction";return true;
      },
      checkCorrection(input){
        if(phase!=="correction")return {ignored:true,phase};
        const right=String(input??"").trim().toLowerCase()===t;
        if(right){correctionRight=true;phase="done";}
        // 订正不计分、不推进 SRS；重复点击不重复计数
        return {right,scoredNow:false,phase,firstRight};
      },
      get correctionRight(){return correctionRight;}
    };
  }
  // ---- 语法首页状态：已完成打勾；下一课 = 已完成最高课之后第一节未完成课
  // （完成「主谓宾」idx1 后，下一课是「人称代词+be动词」idx2，未完成不打勾）
  function grammarHomeState(grammar,lessonsDone){
    const done=grammar.map((g,i)=>i).filter(i=>lessonsDone&&lessonsDone[i]);
    let next=null;
    if(done.length<grammar.length){
      const maxDone=done.length?Math.max(...done):-1;
      next=grammar.findIndex((g,i)=>i>maxDone&&!(lessonsDone&&lessonsDone[i]));
      if(next<0)next=grammar.findIndex((g,i)=>!(lessonsDone&&lessonsDone[i]));
    }
    return {done,next};
  }
  // ---- 口语优先七天课 ----
  const SPEAK_RATINGS=["can","hint","again"]; // 能自己说 / 需要提示 / 再练一次
  function emptyDialogue(){return {start:"",lessons:{}};}
  function lessonProg(dlg,day){
    dlg=dlg||emptyDialogue();dlg.lessons=dlg.lessons||{};
    return dlg.lessons[day]||{step:0,turn:0,ratings:{},done:false,doneAt:""};
  }
  // 今天该上第几天：新用户第 1 天；按起始日推进；落下的旧课先补（同日课逻辑）
  function dialogueCurrentDay(dlg,today,totalDays){
    totalDays=totalDays||7;
    if(!dlg||!dlg.start)return 1;
    const diff=Math.round((new Date(today+"T12:00:00")-new Date(dlg.start+"T12:00:00"))/864e5);
    const scheduled=Math.min(totalDays,Math.max(1,diff+1));
    for(let d=1;d<scheduled;d++){
      if(!lessonProg(dlg,d).done)return d;
    }
    return scheduled;
  }
  // 隔天复习队列：之前日期标了「需要提示/再练一次」的句子，今天先复习再进新情境
  function dialogueReviewQueue(dlg,today){
    const out=[];
    if(!dlg||!dlg.lessons)return out;
    Object.keys(dlg.lessons).map(Number).sort((a,b)=>a-b).forEach(day=>{
      const ratings=(dlg.lessons[day]||{}).ratings||{};
      Object.keys(ratings).map(Number).sort((a,b)=>a-b).forEach(line=>{
        const r=ratings[line];
        if(r&&(r.r==="hint"||r.r==="again")&&r.at&&r.at<today)out.push({day,line,rating:r.r,at:r.at});
      });
    });
    return out;
  }
  // 自评三档：写入进度（不改其他记录）；评「能自己说」后该句离开复习队列
  function applySelfRating(dlg,day,line,rating,today){
    if(!SPEAK_RATINGS.includes(rating))return dlg;
    dlg=dlg||emptyDialogue();dlg.lessons=dlg.lessons||{};
    const p=dlg.lessons[day]=Object.assign({step:0,turn:0,ratings:{},done:false,doneAt:""},dlg.lessons[day]);
    p.ratings=p.ratings||{};
    p.ratings[line]={r:rating,at:today};
    return dlg;
  }
  // 提示分级：先给句首，再给整句
  function hintText(en,level){
    const words=String(en).trim().split(/\s+/);
    if(level<=0)return "";
    if(level===1)return words.slice(0,Math.min(3,words.length)).join(" ")+(words.length>3?" …":"");
    return en;
  }
  // 首页第一步：永远是今日对话，不被水平测试/字母/单词阻挡
  function homeFirstStep(dlg,today,totalDays){
    return {view:"dialogue",day:dialogueCurrentDay(dlg,today,totalDays),blockedByTest:false};
  }
  return {localDateStr,addDaysStr,INTERVALS,srsNext,normText,keywordCheck,upsertWrong,makeOnceScorer,buildDailyPlan,phonQuizOptions,nextGrammarIdx,
    spellFlow,grammarHomeState,SPEAK_RATINGS,emptyDialogue,lessonProg,dialogueCurrentDay,dialogueReviewQueue,applySelfRating,hintText,homeFirstStep};
})();
if(typeof module!=="undefined"&&module.exports)module.exports=BloomLogic;
