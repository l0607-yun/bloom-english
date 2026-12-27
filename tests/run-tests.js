// Bloom English 独立回测（不写用户记录）：TZ=Asia/Shanghai node tests/run-tests.js
"use strict";
const fs=require("fs"),path=require("path"),vm=require("vm");
const root=path.join(__dirname,"..");
const Logic=require(path.join(root,"logic.js"));
const sandbox={console};
vm.createContext(sandbox);
vm.runInContext(fs.readFileSync(path.join(root,"data.js"),"utf8")+
  ";globalThis.__D={WORDS,PHONEMES,LETTERS,CONFUSE_PAIRS,PHON_QUIZ,PHON_AUDIO,READING,READING_GLOSS,TRANSLATE,CET4_MOCK,DAYS,GRAMMAR,LISTENING,DIALOGUES};",sandbox);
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
ok(!appSrc.includes("单音待补")&&!appSrc.includes("合成示范音"),"界面无「单音待补/合成示范音」");
ok(!/data-phon-single[^>]*disabled/.test(appSrc),"单音按钮不再 disabled");
ok(appSrc.includes("单音为真人录音（Wikimedia Commons"),"界面标注单音为真人录音并署名");
eq(D.PHONEMES.length,41,"41 个 KK 音标");
// 发布版：41 个 mp3 以 base64 内嵌 audio-data.js（推送通道只支持 UTF-8 文本）
const audioDataSrc=fs.readFileSync(path.join(root,"audio-data.js"),"utf8");
const adSb={window:{}};vm.createContext(adSb);vm.runInContext(audioDataSrc,adSb);
const B64=adSb.window.PHON_AUDIO_B64||{};
eq(Object.keys(B64).length,41,"audio-data.js 内嵌 41 个单音");
eq(Object.keys(B64).sort(),Object.keys(D.PHON_AUDIO).sort(),"内嵌键与 PHON_AUDIO 一致");
let b64Total=0;
D.PHONEMES.forEach(p=>{
  const buf=B64[p.kk]?Buffer.from(B64[p.kk],"base64"):Buffer.alloc(0);
  b64Total+=buf.length;
  const headOk=buf.length>3&&((buf[0]===0x49&&buf[1]===0x44&&buf[2]===0x33)||(buf[0]===0xff&&(buf[1]&0xe0)===0xe0));
  ok(buf.length>1000&&headOk,`/${p.kk}/ 内嵌 base64 解码为 mp3（>1000B 且 ID3/帧同步头）`,`${buf.length}B`);
  // 本地源文件断言（audio/ 为源文件与署名，不随站发布）
  const f=D.PHON_AUDIO[p.kk];
  ok(!!f&&fs.existsSync(path.join(root,"audio",f)),`/${p.kk}/ 本地源文件存在（audio/，非发布断言）`,f||"缺失");});
ok(b64Total>100000&&b64Total<600000,"内嵌音频解码总大小合理",`${b64Total}B`);
ok(Buffer.byteLength(audioDataSrc)<600000,"audio-data.js 文件大小合理",`${Buffer.byteLength(audioDataSrc)}B`);
ok(audioDataSrc.includes("Wikimedia Commons")&&audioDataSrc.includes("audio/CREDITS.md"),"audio-data.js 头注明来源与署名位置");
const indexSrc=fs.readFileSync(path.join(root,"index.html"),"utf8");
ok(indexSrc.indexOf("data.js?v=8")<indexSrc.indexOf("audio-data.js?v=8")&&
   indexSrc.indexOf("audio-data.js?v=8")<indexSrc.indexOf("app.js?v=8"),
  "index.html 加载顺序 data.js → audio-data.js → app.js（?v=8）");
D.LETTERS.forEach(l=>ok(l.kk==="kw"||l.kk==="ks"||!!D.PHON_AUDIO[l.kk],`字母 ${l.L} 常见音 /${l.sound}/ 有录音（Q/X 组合依次播）`));
ok(appSrc.includes('data-phon-tile="${esc(p.kk)}"'),"整张音标卡可点（data-phon-tile）");
ok(appSrc.includes('data-phon-play="${esc(p.kk)}"'),"音标卡上有明确 ▶ 按钮（data-phon-play）");
ok(appSrc.indexOf('closest("[data-phon-single]")')<appSrc.indexOf('closest("[data-act]")'),
  "全局委托先处理 data-phon-single（修单音按钮点不动）");
ok(!appSrc.includes("AudioContext"),"已撤 WebAudio 合成路径");
// DOM 桩：模拟点击音标卡/单音按钮，断言调用录音播放
{
  const played=[];
  class FakeAudio{constructor(src){this.src=src;}play(){played.push(this.src);return Promise.resolve();}pause(){}}
  const handlers={};
  const elStub={classList:{add(){},remove(){}},dataset:{},closest(){return null;}};
  const docStub={addEventListener:(ev,fn)=>{handlers[ev]=fn;},
    querySelectorAll:()=>[],querySelector:()=>null,getElementById:()=>null};
  let blobSeq=0;const blobTypes=[];
  const sb={console,document:docStub,window:{},Audio:FakeAudio,
    atob:s=>Buffer.from(s,"base64").toString("binary"),
    Blob:class{constructor(parts,opts){this.parts=parts;this.type=opts&&opts.type;blobTypes.push(this.type);}},
    URL:{createObjectURL:()=>"blob:fake-"+(++blobSeq)},
    speechSynthesis:{cancel(){},getVoices:()=>[],speak(){}},
    localStorage:{getItem:()=>null,setItem(){}},navigator:{},
    setTimeout,clearTimeout,setInterval,clearInterval,SpeechSynthesisUtterance:class{}};
  sb.window=sb;sb.globalThis=sb;
  vm.createContext(sb);
  try{
    vm.runInContext(fs.readFileSync(path.join(root,"data.js"),"utf8"),sb);
    vm.runInContext(audioDataSrc,sb);
    // 只抽取播放相关函数段执行（避免整 app 依赖 DOM 渲染）
    const seg=appSrc.slice(appSrc.indexOf("let loopTimer"),appSrc.indexOf("// ---------- 录音 ----------"));
    vm.runInContext("function toast(){};const S={settings:{rate:0.9}};"+seg,sb);
    vm.runInContext('playPhon("i")',sb);
    ok(played.length===1&&/^blob:/.test(played[0]),"点击音标 /i/ 走内嵌 base64 的 Blob URL 播放",played[0]||"无");
    eq(blobTypes,["audio/mpeg"],"Blob 类型为 audio/mpeg");
    vm.runInContext('playPhon("i")',sb);
    eq(played[1],played[0],"同单音复用缓存的 Blob URL");
    vm.runInContext('playPhon("kw")',sb);
    ok(/^blob:/.test(played[2])&&played[2]!==played[0],"Q 组合音先播 /k/ 内嵌录音（Blob URL）",played[2]||"无");
  }catch(e){ok(false,"DOM 桩点击模拟执行",String(e&&e.message||e));}
}
ok(appSrc.includes("默认一按直接播常见单音"),"字母默认点按播放常见单音");
ok(appSrc.includes("speakSeq([{phon:l.kk},{phon:l.kk},{phon:l.kk}])"),"跟读三遍只播三次单音不追加例词");
eq([D.LETTERS[0].kk,D.LETTERS[1].kk,D.LETTERS[2].kk],["æ","b","k"],"A/B/C 常见单音 æ/b/k");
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

// 10 口语优先七天课数据完整（清单原文）
eq(D.DIALOGUES.length,7,"口语七天课齐全");
const dlgExpect=[
  ["Class starts at eight forty.","Eight forty. Got it, thanks!"],
  ["Hi, I'm Mia. Are you in my English class?","Nice to meet you, too!"],
  ["Excuse me, where's the library?","Thanks!"],
  ["What can I get you?","To go, please."],
  ["Are you free at six tonight?","That works for me."],
  ["Are you using this?","Sure!"],
  ["Let's go to the beach tomorrow.","Nine fifteen at the bus stop. See you then!"]];
D.DIALOGUES.forEach((d,i)=>{
  eq(d.day,i+1,`第${i+1}天课次正确`);
  ok(d.title&&d.scene&&d.goal,`第${d.day}天有标题/场景/目标`);
  ok(d.lines.length>=4&&d.lines.every(l=>(l.who==="other"||l.who==="me")&&l.en&&l.cn),
    `第${d.day}天台词齐全（对方/我+英文+中文）`);
  ok(d.lines.some(l=>l.who==="me")&&d.lines.some(l=>l.who==="other"),`第${d.day}天双方台词都有`);
  eq(d.lines[0].en,dlgExpect[i][0],`第${d.day}天首句与清单原文一致`);
  eq(d.lines[d.lines.length-1].en,dlgExpect[i][1],`第${d.day}天末句与清单原文一致`);
  ok(d.variant&&d.variant.task&&d.variant.refs.length&&d.variant.refCn,`第${d.day}天换一换+参考齐全`);
  ok(d.pattern&&d.pattern.length>10,`第${d.day}天句型讲解齐全`);
  ok(d.words.length>=4&&d.words.every(w=>w.w&&w.ipa&&w.pos&&w.cn&&w.col),`第${d.day}天对话词条可查（音标/词性/意思/搭配）`);
  ok(d.phonTips.length>=2&&d.phonTips.every(t=>t.en&&t.ipa&&t.tip),`第${d.day}天关键句发音提示齐全`);
  ok(D.LISTENING[d.extra.listening]&&D.READING[d.extra.reading]&&d.extra.translateEn,`第${d.day}天可选四级听力/阅读/翻译入口有效`);
});
eq(D.DIALOGUES[0].qa.a,"At eight forty.","第1天听后问答答案");
eq(D.DIALOGUES[0].variant.otherEn,"Class starts at nine fifteen.","第1天换一换对方台词");
eq(D.DIALOGUES[6].variant.refs,["Sorry, could you say that again?","Ten o'clock outside the library. See you then!"],
  "第7天独立挑战参考回答");
ok(D.DIALOGUES[0].pattern.includes("Could you speak more slowly?"),"第1天句型含清单例句");
ok(D.DIALOGUES[5].pattern.includes("two sets left"),"第6天句型 one/two set(s) left");

// 11 对话进度保存与隔天复习队列
eq(Logic.dialogueCurrentDay(null,"2026-12-27",7),1,"新用户直达第1天对话");
eq(Logic.dialogueCurrentDay({start:"",lessons:{}},"2026-12-27",7),1,"未开始过也是第1天");
const dlg={start:"2026-12-27",lessons:{1:{step:4,turn:4,ratings:{},done:true,doneAt:"2026-12-27"}}};
eq(Logic.dialogueCurrentDay(dlg,"2026-12-27",7),1,"当天完成第1天仍停在第1天（可复习）");
eq(Logic.dialogueCurrentDay(dlg,"2026-12-28",7),2,"隔天进入第2天");
const dlgBehind={start:"2026-12-27",lessons:{1:{step:2,turn:1,ratings:{},done:false}}};
eq(Logic.dialogueCurrentDay(dlgBehind,"2026-12-30",7),1,"落下的旧课先补，不跳课");
eq(Logic.lessonProg(dlgBehind,1).step,2,"进度按场景保存 step，刷新可继续");
eq(Logic.lessonProg(dlgBehind,1).turn,1,"进度按轮次保存 turn");
let dlg2={start:"2026-12-27",lessons:{}};
Logic.applySelfRating(dlg2,1,1,"hint","2026-12-27");
Logic.applySelfRating(dlg2,1,3,"again","2026-12-27");
Logic.applySelfRating(dlg2,1,0,"can","2026-12-27");
eq(Logic.dialogueReviewQueue(dlg2,"2026-12-27"),[],"当天标的句子当天不进复习队列");
eq(Logic.dialogueReviewQueue(dlg2,"2026-12-28").map(x=>x.line),[1,3],
  "隔天先复习「需要提示/再练一次」的句子");
Logic.applySelfRating(dlg2,1,1,"can","2026-12-28");
eq(Logic.dialogueReviewQueue(dlg2,"2026-12-29").map(x=>x.line),[3],
  "重评「能自己说」后离开复习队列");
eq(Logic.SPEAK_RATINGS,["can","hint","again"],"自评三档齐全");
Logic.applySelfRating(dlg2,1,3,"bogus","2026-12-28");
eq(dlg2.lessons[1].ratings[3].r,"again","非法自评值不写入");
eq(Logic.hintText("Sorry, could you say that again?",1),"Sorry, could you …","提示先给句首");
eq(Logic.hintText("Sorry, could you say that again?",2),"Sorry, could you say that again?","提示再给整句");

// 12 首页入口不被测试阻挡（逻辑层+静态核对）
eq(Logic.homeFirstStep(null,"2026-12-27",7),{view:"dialogue",day:1,blockedByTest:false},
  "新用户首页第一步=第1天对话，不被测试阻挡");
ok(appSrc.includes("开始今日对话"),"首页有「开始今日对话」入口");
ok(!appSrc.includes('id="introTest"'),"首次进入不再弹水平测试挡住对话入口");
ok(appSrc.includes("不用先做测试、学字母或背单词"),"首页明示对话不设前置条件");
ok(appSrc.includes("先听")&&appSrc.includes("跟着说")&&appSrc.includes("轮到我")&&
   appSrc.includes("换个说法")&&appSrc.includes("明天再练"),"五步流程齐全");
ok(appSrc.includes("给点提示")&&appSrc.includes("听参考回答"),"轮到我有提示与参考回答");
ok(appSrc.includes("能自己说")||appSrc.includes("RATING_LABEL"),"自评三档文案存在");
ok(appSrc.includes("拒绝也没关系")||appSrc.includes("拒绝后照样继续"),"录音拒绝后能继续练习");
ok(!appSrc.includes("发音分数")||appSrc.includes("没有发音分数")||appSrc.includes("无发音分数"),"无发音分数");

// 13 拼写订正回归：kat 检查 -> 订正 -> cat 检查订正
const flow=Logic.spellFlow("cat");
const r1=flow.check("kat");
eq([r1.right,r1.scoredNow,flow.phase],[false,true,"awaitRetry"],"输入 kat 检查：错、计分一次、进入待订正");
eq(flow.check("kat").ignored,true,"首次检查连点被忽略，不重复计数");
eq(flow.beginRetry(),true,"点「订正再拼一次」进入订正");
const r2=flow.checkCorrection("cat");
eq([r2.right,r2.scoredNow,flow.phase],[true,false,"done"],"订正输入 cat：拼对、成功反馈、不计分");
eq(flow.scoredCount,1,"整个流程只计分一次");
eq(flow.checkCorrection("cat").ignored,true,"订正成功后重复点击不重复计数");
eq(flow.firstRight,false,"第一次错误保留在记录中");
const flow2=Logic.spellFlow("cat");
flow2.check("kat");flow2.beginRetry();
eq(flow2.checkCorrection("kat").right,false,"订正仍拼错如实报错");
eq(flow2.phase,"correction","订正拼错可继续订正");
eq(flow2.checkCorrection("Cat").right,true,"订正大小写不敏感");
ok(!appSrc.includes("rt.onclick"),"已移除 spellRetry 双重绑定（旧 bug 根源）");
ok(appSrc.includes("订正正确"),"正确订正给成功反馈");

// 14 语法完成打勾与下一课判定
const gs1=Logic.grammarHomeState(D.GRAMMAR,{0:true,1:true});
eq(gs1.done,[0,1],"已完成课列表（含主谓宾 idx1）");
eq(gs1.next,2,"完成主谓宾后下一课=人称代词+be动词 idx2");
ok(D.GRAMMAR[1].title.includes("主语、谓语、宾语")&&D.GRAMMAR[2].title.includes("人称代词"),
  "idx1 主谓宾 / idx2 人称代词+be 与清单一致");
eq(Logic.grammarHomeState(D.GRAMMAR,{}).next,0,"没学过时下一课是第一节");
eq(Logic.grammarHomeState(D.GRAMMAR,Object.fromEntries(D.GRAMMAR.map((_,i)=>[i,true]))).next,null,
  "全部完成无下一课");
ok(appSrc.includes("grammarHomeState"),"首页/目录共用同一语法进度判定（刷新一致）");
ok(appSrc.includes("下一课"),"未完成课显示为下一课、不打勾");

// 15 兼容与缓存
ok(appSrc.includes("dialogue:{start:\"\",lessons:{}}"),"dialogue 新增字段有迁移默认值");
const swSrc=fs.readFileSync(path.join(root,"sw.js"),"utf8");
ok(swSrc.includes("bloom-v8"),"SW 缓存已升版本");
ok(swSrc.includes('"audio-data.js?v=8"')&&!swSrc.includes(".mp3"),"SW 预缓存含 audio-data.js?v=8 且无 mp3");
ok(swSrc.includes("网络优先"),"SW 网络优先，旧缓存能更新到新课程");

console.log(`\n结果：${pass} 通过，${fail} 失败`);
process.exit(fail?1:0);
