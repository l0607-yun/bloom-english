// Bloom English 独立回测（不写用户记录）：TZ=Asia/Shanghai node tests/run-tests.js
"use strict";
const fs=require("fs"),path=require("path"),vm=require("vm");
const root=path.join(__dirname,"..");
const Logic=require(path.join(root,"logic.js"));
const sandbox={console};
vm.createContext(sandbox);
vm.runInContext(fs.readFileSync(path.join(root,"data.js"),"utf8")+
  ";globalThis.__D={WORDS,PHONEMES,LETTERS,CONFUSE_PAIRS,PHON_QUIZ,PHON_AUDIO,READING,READING_GLOSS,TRANSLATE,CET4_MOCK,DAYS,GRAMMAR,LISTENING};",sandbox);
const D=sandbox.__D;
const appSrc=fs.readFileSync(path.join(root,"app.js"),"utf8");
let pass=0,fail=0;
function ok(cond,name,extra=""){
  if(cond){pass++;console.log("PASS",name,extra);}
  else{fail++;console.log("FAIL",name,extra);}
}
function eq(a,b,name){ok(JSON.stringify(a)===JSON.stringify(b),name,`got=${JSON.stringify(a)} want=${JSON.stringify(b)}`);}

// 1 字母/单音
eq(D.LETTERS.length,26,"26 字母齐全");
eq(D.LETTERS[0].sound,"æ","A 常见音 /æ/");
eq(D.LETTERS[16].note.includes("/kw/"),true,"Q 标明 qu 组合音 /kw/");
eq(D.LETTERS[23].note.includes("/ks/"),true,"X 标明词末 /ks/");
ok(appSrc.includes("单音待补"),"单音缺失时界面标「单音待补」");
ok(!/speak\(l\.L\)/.test(appSrc.replace('$("#ltName",v).addEventListener("click",()=>speak(l.L));',"")),
  "字母默认点按不把字母交给 TTS（仅名称音按钮用）");
ok(appSrc.includes("data-confuse-word"),"易混淆按钮用 data-confuse-word 播放屏幕例词");

// 2 易混淆 8 组 16 按钮数据对应
eq(D.CONFUSE_PAIRS.length,8,"易混淆 8 组");
const expected=[["see","sit"],["cat","ten"],["think","sink"],["the","day"],["very","we"],["ten","sing"],["right","light"],["full","fool"]];
D.CONFUSE_PAIRS.forEach((p,i)=>{
  eq([p.left,p.right],expected[i],`易混淆第${i+1}组左右例词 /${p.a}/ vs /${p.b}/`);
  ok(p.note.includes(p.left)&&p.note.includes(p.right),`第${i+1}组文案含左右例词`);
});
ok(appSrc.includes('▶ 听 ${esc(pr.left)}')&&appSrc.includes('▶ 听 ${esc(pr.right)}'),
  "按钮标「听 right / 听 light」式样且与播放共用 left/right");
ok(!appSrc.includes("data-phon-play=\"${a}\""),"已去掉从音标表取第一个例词的辨音播放逻辑");

// 3 辨音题唯一答案
eq(D.PHON_QUIZ.length,D.PHONEMES.length,"每个音标都有一道辨音题");
const quizByKk={};D.PHON_QUIZ.forEach(([kk,word,ask])=>quizByKk[kk]={word,ask});
D.PHONEMES.forEach(p=>{
  const q=quizByKk[p.kk];
  ok(!!q,`/${p.kk}/ 有辨音题`);
  if(!q)return;
  ok(q.ask.includes(q.word),`/${p.kk}/ 问法锁定例词 ${q.word}`);
  const opts=Logic.phonQuizOptions(D.PHONEMES,p.kk);
  eq(opts[0],p.kk,`/${p.kk}/ 正确项为目标音`);
  eq(new Set(opts).size,3,`/${p.kk}/ 三个选项互不重复（唯一答案）`);
});
eq(quizByKk["ɚ"].word,"teacher","teacher 末尾归 /ɚ/");
eq(quizByKk["ə"].word,"about","/ə/ 用 about 首音");
ok(quizByKk["æ"].ask.includes("第一个元音"),"apple 问第一个元音，无 /æ/ 与 /ə/ 歧义");
ok(!D.PHONEMES.find(p=>p.kk==="ə").words.includes("teacher"),"/ə/ 例词不再含 teacher");

// 4 翻译判分两例
const t0=D.TRANSLATE[0],t3=D.TRANSLATE[3];
ok(Logic.keywordCheck(t0.groups,"I learn English every day.").ok,"「我每天学英语」I learn English every day 判要点齐全");
ok(Logic.keywordCheck(t0.groups,"I study English daily").ok,"同义 study/daily 也通过");
ok(!Logic.keywordCheck(t3.groups,"water").ok,"「我想要一杯水」只写 water 不通过");
ok(Logic.keywordCheck(t3.groups,"I want a cup of water").ok,"I want a cup of water 通过");
ok(appSrc.includes("关键词提示")&&appSrc.includes("不自动计入准确率"),
  "翻译/写作/汉译英改为关键词提示+自评文案");
ok(!/VIEWS\.translate[\s\S]*?recordAnswer\("翻译"/.test(appSrc.split("// ---------- 四级专区")[0].split("VIEWS.translate")[1]||""),
  "翻译练习不自动计入准确率");
ok(Logic.keywordCheck(D.CET4_MOCK.translate.groups,
  "With the development of technology, more and more people learn online.").ok,"四级汉译英参考译文要点齐全");

// 5 错题去重/保留题型
const wrongList=[];
Logic.upsertWrong(wrongList,{key:"单词|拼写：苹果",cat:"单词",q:"拼写：苹果",type:"spell",userAnswer:"aple",count:1,at:"2026-12-26"});
Logic.upsertWrong(wrongList,{key:"单词|拼写：苹果",cat:"单词",q:"拼写：苹果",type:"spell",userAnswer:"appel",count:1,at:"2026-12-26"});
eq(wrongList.length,1,"错题按题去重");
eq(wrongList[0].count,2,"错题记错次");
eq(wrongList[0].type,"spell","保留原题型（拼写仍是拼写题）");
ok(appSrc.includes('source:"入学测试"'),"入学测试错题按来源保存");
ok(appSrc.includes("重播听力"),"听辨错题可重播");
ok(!appSrc.includes("正确答案：<b>${esc(w.options[w.ans]"),
  "错题列表不再提前显示正确答案（作答后才显示）");

// 6 阅读词表覆盖率 100%
D.READING.forEach((r,i)=>{
  const toks=new Set();
  r.sentences.forEach(([en])=>en.split(/\s+/).forEach(w=>{
    const t=w.replace(/[^A-Za-z'-]/g,"").toLowerCase();if(t)toks.add(t);
  }));
  const missing=[...toks].filter(t=>t!=="anna"&&!D.READING_GLOSS[i][t]);
  eq(missing,[],`阅读${i+1}《${r.title}》词表覆盖率 100%（${toks.size} 词）`);
});
eq(D.READING_GLOSS[0].waters.cn,"给……浇水","waters=给……浇水");
eq(D.READING_GLOSS[0].waters.base,"water","waters 原形 water");
eq(D.READING_GLOSS[0].plants.cn,"种植","plants=种植");
eq(D.READING_GLOSS[0].flowers.cn,"花","flowers=花（复数）");

// 7 防重复计分 / SRS / 当天名单 / 当地日期
const once=Logic.makeOnceScorer();
eq([once("book-spell"),once("book-spell"),once("book-spell")],[true,false,false],
  "同一次作答连点 3 次只计分一次");
let stage=0;const seq=[];
for(let i=0;i<5;i++){const n=Logic.srsNext(stage,true,"2026-12-26");seq.push(n.interval);stage=n.stage;}
eq(seq,[1,3,7,14,30],"SRS 首次答对 1 天，再 3/7/14/30");
eq(Logic.srsNext(0,true,"2026-12-26").due,"2026-12-27","首次答对次日复习");
eq(Logic.srsNext(3,false,"2026-12-26").due,"2026-12-27","答错次日复习");
const allWords=D.WORDS.map(w=>w.w);
const plan1=Logic.buildDailyPlan(allWords,{apple:{seen:true,stage:1,due:"2026-12-27"}},10,"2026-12-26");
eq(plan1.fresh.length,10,"已学 apple 后当天新词仍是 10 个");
eq(plan1.fresh[0],"apple","当天名单含已学的 apple");
eq(plan1.freshPos,1,"位置保留：刷新后从 book 继续而非重新编号");
eq(plan1.fresh[1],"book","下一个新词是 book");
const planFresh=Logic.buildDailyPlan(allWords,{},10,"2026-12-26");
eq(planFresh.fresh.slice(0,3),["apple","book","cat"],"全新用户第 1 天 apple/book/cat 起步");
// 当地日期（需 TZ=Asia/Shanghai 运行）
if(process.env.TZ==="Asia/Shanghai"){
  eq(Logic.localDateStr(new Date("2026-12-26T23:59:00+08:00")),"2026-12-26","北京时间 23:59 归当天");
  eq(Logic.localDateStr(new Date("2026-12-27T00:01:00+08:00")),"2026-12-27","北京时间 00:01 归下一天");
  eq(Logic.localDateStr(new Date("2026-12-27T07:59:00+08:00")),"2026-12-27","北京时间 07:59 归当天（旧 UTC 截取会错一天）");
}else{
  console.log("SKIP 当地日期断言（请用 TZ=Asia/Shanghai 运行）");
}
eq(Logic.addDaysStr("2026-12-31",1),"2027-01-01","跨年加一天");

// 8 课程/任务打通（静态核对）
ok(appSrc.includes('completeTask("grammar")'),"完成语法课同步首页任务");
ok(appSrc.includes('awardOnce("grammar|"'),"同类课不重复计奖");
ok(appSrc.includes("nextGrammarIdx"),"水平测试建议落实到选课顺序");
ok(appSrc.includes("S.tasks[d].paused)return"),"暂停同步暂停计时");
ok(appSrc.includes("rateMul:speed"),"听力循环/听写/原音遵循选定速度");
ok(appSrc.includes("原音对比（当前句）"),"原音对比播放当前句");

// 9 七天日课
eq(D.DAYS.length,7,"7 天日课齐全");
D.DAYS.forEach(d=>{
  ok(d.letters.length&&d.words.length===10&&D.GRAMMAR[d.grammar]&&D.LISTENING[d.listening]&&D.READING[d.reading]&&d.dictation&&d.quiz,
    `第${d.day}天含发音/词汇/语法/听力/阅读/听写/理解题`);
  ok(d.words.every(w=>allWords.includes(w)),`第${d.day}天单词都在词库中`);
});
eq(D.DAYS[0].letters,["A","B","C"],"第 1 天 A/B/C 常见音");
eq(D.DAYS[0].words.slice(0,3),["apple","book","cat"],"第 1 天 apple/book/cat");
eq(D.DAYS[0].dictation,"I have a book.","第 1 天听写 I have a book.");
ok(D.DAYS[1].review.length>0,"第 2 天起含旧词复习");
ok(appSrc.includes("下一课"),"学完能看到下一课");
ok(appSrc.includes("待更新"),"未完成功能标待更新");

// 兼容性：旧字段语义未改、新增字段有默认值
ok(appSrc.includes("dailyPlan:{}")&&appSrc.includes("dayProgress:{}")&&appSrc.includes("rewarded:{}"),
  "新增字段有迁移默认值");
ok(appSrc.includes("normalizeState"),"加载/导入走迁移归一化，不清旧记录");

console.log(`\n结果：${pass} 通过，${fail} 失败`);
process.exit(fail?1:0);
