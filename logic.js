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
  return {localDateStr,addDaysStr,INTERVALS,srsNext,normText,keywordCheck,upsertWrong,makeOnceScorer,buildDailyPlan,phonQuizOptions,nextGrammarIdx};
})();
if(typeof module!=="undefined"&&module.exports)module.exports=BloomLogic;
