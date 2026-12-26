// Bloom English 内容数据（全部原创编写）
// 单词字段: w单词 ipa美式音标 pos词性 cn释义 col搭配 ex例句 excn例句译 cet四级例句 conf易混淆 root词根词缀
const WORDS=[
{w:"apple",ipa:"/ˈæp.əl/",pos:"n.",cn:"苹果",col:"an apple a day 每天一个苹果",ex:"I eat an apple every morning.",excn:"我每天早上吃一个苹果。",cet:"An apple a day keeps the doctor away.",conf:"apply 申请（拼写相近）",root:""},
{w:"book",ipa:"/bʊk/",pos:"n./v.",cn:"书；预订",col:"read a book 读书；book a ticket 订票",ex:"This book is easy to read.",excn:"这本书很容易读。",cet:"Students should book the library seat in advance.",conf:"look 看",root:""},
{w:"cat",ipa:"/kæt/",pos:"n.",cn:"猫",col:"a black cat 一只黑猫",ex:"I have a cat.",excn:"我有一只猫。",cet:"Curiosity killed the cat.",conf:"cut 切；帽子 cap",root:""},
{w:"water",ipa:"/ˈwɔː.t̬ɚ/",pos:"n.",cn:"水",col:"drink water 喝水",ex:"Please drink some water.",excn:"请喝点水。",cet:"Clean water is important for health.",conf:"waiter 服务员",root:""},
{w:"happy",ipa:"/ˈhæp.i/",pos:"adj.",cn:"开心的",col:"feel happy 感到开心",ex:"She looks happy today.",excn:"她今天看起来很开心。",cet:"Happiness does not depend on money alone.",conf:"happen 发生",root:"hap- 运气；-y 形容词后缀"},
{w:"learn",ipa:"/lɝːn/",pos:"v.",cn:"学习",col:"learn English 学英语；learn from 从……学习",ex:"We learn new words every day.",excn:"我们每天学新单词。",cet:"Learning a language takes time and patience.",conf:"teach 教（方向相反）",root:""},
{w:"friend",ipa:"/frend/",pos:"n.",cn:"朋友",col:"make friends 交朋友",ex:"He is my best friend.",excn:"他是我最好的朋友。",cet:"True friends support each other in hard times.",conf:"friendly 友好的（形容词）",root:""},
{w:"school",ipa:"/skuːl/",pos:"n.",cn:"学校",col:"go to school 上学",ex:"Our school is near the park.",excn:"我们学校在公园附近。",cet:"School education shapes a person's future.",conf:"scholar 学者",root:""},
{w:"time",ipa:"/taɪm/",pos:"n.",cn:"时间；次",col:"on time 准时；have time 有时间",ex:"What time is it now?",excn:"现在几点了？",cet:"Time management is a key skill for college students.",conf:"term 学期",root:""},
{w:"day",ipa:"/deɪ/",pos:"n.",cn:"天；白天",col:"every day 每天",ex:"Today is a sunny day.",excn:"今天是晴天。",cet:"Reading every day improves vocabulary.",conf:"date 日期",root:""},
{w:"good",ipa:"/ɡʊd/",pos:"adj.",cn:"好的",col:"be good at 擅长",ex:"She is good at English.",excn:"她擅长英语。",cet:"Good habits lead to good results.",conf:"goods 商品（名词）",root:""},
{w:"morning",ipa:"/ˈmɔːr.nɪŋ/",pos:"n.",cn:"早晨",col:"in the morning 在早上",ex:"Good morning, teacher.",excn:"老师，早上好。",cet:"Morning exercise keeps the body active.",conf:"mourning 哀悼",root:"morn 早晨 + -ing"},
{w:"family",ipa:"/ˈfæm.əl.i/",pos:"n.",cn:"家庭；家人",col:"family member 家庭成员",ex:"My family lives in a small town.",excn:"我家住在一个小镇上。",cet:"Family support matters during difficult periods.",conf:"familiar 熟悉的",root:""},
{w:"people",ipa:"/ˈpiː.pəl/",pos:"n.",cn:"人们",col:"young people 年轻人",ex:"Many people like music.",excn:"很多人喜欢音乐。",cet:"More people now shop online than before.",conf:"person 个人（单数）",root:""},
{w:"work",ipa:"/wɝːk/",pos:"v./n.",cn:"工作；起作用",col:"work hard 努力工作",ex:"My father works in a factory.",excn:"我爸爸在工厂工作。",cet:"Hard work is still the surest path to success.",conf:"walk 走路",root:""},
{w:"study",ipa:"/ˈstʌd.i/",pos:"v./n.",cn:"学习；研究",col:"study hard 努力学习",ex:"I study English at night.",excn:"我晚上学英语。",cet:"A recent study shows sleep affects memory.",conf:"student 学生",root:""},
{w:"speak",ipa:"/spiːk/",pos:"v.",cn:"说（语言）",col:"speak English 说英语",ex:"Can you speak slowly?",excn:"你能说慢一点吗？",cet:"Speaking practice builds confidence quickly.",conf:"talk 交谈；say 说（内容）",root:""},
{w:"listen",ipa:"/ˈlɪs.ən/",pos:"v.",cn:"听",col:"listen to music 听音乐",ex:"Listen to me carefully.",excn:"仔细听我说。",cet:"Listening is the first step in language learning.",conf:"hear 听见（结果）",root:""},
{w:"read",ipa:"/riːd/",pos:"v.",cn:"读",col:"read aloud 朗读",ex:"I read stories before bed.",excn:"我睡前读故事。",cet:"Reading widely broadens one's horizons.",conf:"ready 准备好的",root:""},
{w:"write",ipa:"/raɪt/",pos:"v.",cn:"写",col:"write a diary 写日记",ex:"Write your name here.",excn:"在这里写你的名字。",cet:"Writing regularly improves expression.",conf:"right 正确的；右边（同音）",root:""},
{w:"help",ipa:"/help/",pos:"v./n.",cn:"帮助",col:"help sb. with sth. 帮某人做某事",ex:"Can you help me?",excn:"你能帮我吗？",cet:"Volunteers help elderly people in the community.",conf:"hope 希望",root:""},
{w:"important",ipa:"/ɪmˈpɔːr.tənt/",pos:"adj.",cn:"重要的",col:"play an important role 起重要作用",ex:"Health is very important.",excn:"健康非常重要。",cet:"Vocabulary plays an important role in reading.",conf:"import 进口",root:"im- 进入 + port 携带 + -ant"},
{w:"different",ipa:"/ˈdɪf.ɚ.ənt/",pos:"adj.",cn:"不同的",col:"different from 与……不同",ex:"We have different ideas.",excn:"我们有不同的想法。",cet:"People hold different views on this issue.",conf:"difficult 困难的",root:"dif- 分开 + fer 携带 + -ent"},
{w:"because",ipa:"/bɪˈkʌz/",pos:"conj.",cn:"因为",col:"because of 因为（接名词）",ex:"I stayed home because it rained.",excn:"因为下雨我待在家里。",cet:"He succeeded because he never gave up.",conf:"cause 原因；导致",root:"be- + cause 原因"},
{w:"before",ipa:"/bɪˈfɔːr/",pos:"prep./conj.",cn:"在……之前",col:"before class 上课前",ex:"Wash hands before meals.",excn:"吃饭前洗手。",cet:"Review the notes before the exam.",conf:"after 在……之后（反义）",root:"be- + fore 前面"},
{w:"after",ipa:"/ˈæf.tɚ/",pos:"prep./conj.",cn:"在……之后",col:"after school 放学后",ex:"We play after school.",excn:"我们放学后玩。",cet:"After graduation, she found a job in the city.",conf:"often 经常",root:""},
{w:"always",ipa:"/ˈɔːl.weɪz/",pos:"adv.",cn:"总是",col:"always remember 总是记得",ex:"She always smiles.",excn:"她总是微笑。",cet:"Success always belongs to those who prepare.",conf:"already 已经",root:"all + way + -s"},
{w:"often",ipa:"/ˈɔː.fən/",pos:"adv.",cn:"经常",col:"how often 多久一次",ex:"I often walk to school.",excn:"我经常走路去学校。",cet:"Students often ignore the importance of review.",conf:"after 之后",root:""},
{w:"usually",ipa:"/ˈjuː.ʒu.ə.li/",pos:"adv.",cn:"通常",col:"usually get up at seven 通常七点起",ex:"He usually gets up early.",excn:"他通常起得很早。",cet:"People usually prefer convenient services.",conf:"usual 通常的（形容词）",root:"use 使用 + -ual + -ly"},
{w:"question",ipa:"/ˈkwes.tʃən/",pos:"n.",cn:"问题",col:"ask a question 提问",ex:"I have a question.",excn:"我有个问题。",cet:"Asking questions is part of learning.",conf:"answer 回答（反义）",root:"quest 寻找 + -ion"},
{w:"answer",ipa:"/ˈæn.sɚ/",pos:"n./v.",cn:"回答",col:"answer the phone 接电话",ex:"Please answer in English.",excn:"请用英语回答。",cet:"There is no single answer to this problem.",conf:"question 问题",root:""},
{w:"practice",ipa:"/ˈpræk.tɪs/",pos:"n./v.",cn:"练习",col:"practice speaking 练习口语",ex:"Practice makes perfect.",excn:"熟能生巧。",cet:"Daily practice matters more than talent.",conf:"practical 实用的",root:""},
{w:"remember",ipa:"/rɪˈmem.bɚ/",pos:"v.",cn:"记得",col:"remember to do 记得去做",ex:"Remember to bring your book.",excn:"记得带你的书。",cet:"Remembering words requires repeated review.",conf:"forget 忘记（反义）",root:"re- 再次 + member 成员"},
{w:"forget",ipa:"/fɚˈɡet/",pos:"v.",cn:"忘记",col:"forget to do 忘记去做",ex:"Don't forget your keys.",excn:"别忘了你的钥匙。",cet:"People tend to forget what they rarely use.",conf:"remember 记得",root:"for- + get 得到"},
{w:"understand",ipa:"/ˌʌn.dɚˈstænd/",pos:"v.",cn:"理解",col:"understand each other 互相理解",ex:"I understand now.",excn:"我现在懂了。",cet:"Understanding grammar helps reading comprehension.",conf:"stand 站立",root:"under 下 + stand 站"},
{w:"believe",ipa:"/bɪˈliːv/",pos:"v.",cn:"相信",col:"believe in 信任",ex:"I believe in you.",excn:"我相信你。",cet:"Believe in yourself and keep going.",conf:"receive 收到",root:""},
{w:"decide",ipa:"/dɪˈsaɪd/",pos:"v.",cn:"决定",col:"decide to do 决定做",ex:"We decided to stay.",excn:"我们决定留下。",cet:"Consumers decide based on price and quality.",conf:"decision 决定（名词）",root:"de- 切 + cide 砍"},
{w:"improve",ipa:"/ɪmˈpruːv/",pos:"v.",cn:"提高；改善",col:"improve English 提高英语",ex:"Reading improves my English.",excn:"阅读提高了我的英语。",cet:"Regular exercise improves both body and mind.",conf:"prove 证明",root:"im- + prove 证明"},
{w:"develop",ipa:"/dɪˈvel.əp/",pos:"v.",cn:"发展；养成",col:"develop a habit 养成习惯",ex:"Develop a good habit.",excn:"养成一个好习惯。",cet:"Technology develops faster than expected.",conf:"development 发展（名词）",root:"de- + velop 包裹"},
{w:"increase",ipa:"/ɪnˈkriːs/",pos:"v./n.",cn:"增加",col:"increase by 增加了",ex:"Prices increase every year.",excn:"价格每年上涨。",cet:"Online learning has increased rapidly.",conf:"decrease 减少（反义）",root:"in- + crease 增长"},
{w:"reduce",ipa:"/rɪˈduːs/",pos:"v.",cn:"减少",col:"reduce stress 减轻压力",ex:"Exercise reduces stress.",excn:"运动减轻压力。",cet:"We should reduce plastic waste.",conf:"produce 生产",root:"re- 回 + duce 引导"},
{w:"environment",ipa:"/ɪnˈvaɪ.rən.mənt/",pos:"n.",cn:"环境",col:"protect the environment 保护环境",ex:"We must protect the environment.",excn:"我们必须保护环境。",cet:"A clean environment benefits everyone.",conf:"government 政府",root:"environ 周围 + -ment"},
{w:"society",ipa:"/səˈsaɪ.ə.t̬i/",pos:"n.",cn:"社会",col:"modern society 现代社会",ex:"Society is changing fast.",excn:"社会变化很快。",cet:"Education serves the whole society.",conf:"social 社会的（形容词）",root:"soci- 伙伴 + -ety"},
{w:"technology",ipa:"/tekˈnɑː.lə.dʒi/",pos:"n.",cn:"技术；科技",col:"modern technology 现代科技",ex:"Technology changes our life.",excn:"科技改变我们的生活。",cet:"Technology has transformed education.",conf:"technique 技巧",root:"techno- 技艺 + -logy 学科"},
{w:"education",ipa:"/ˌedʒ.əˈkeɪ.ʃən/",pos:"n.",cn:"教育",col:"higher education 高等教育",ex:"Education is important for all.",excn:"教育对所有人都重要。",cet:"Online education offers flexible learning.",conf:"educate 教育（动词）",root:"e- 出 + duc 引导 + -ation"},
{w:"experience",ipa:"/ɪkˈspɪr.i.əns/",pos:"n./v.",cn:"经验；经历",col:"work experience 工作经验",ex:"He has rich experience.",excn:"他经验丰富。",cet:"Experience teaches more than books sometimes.",conf:"experiment 实验",root:"ex- 出 + peri 尝试 + -ence"},
{w:"knowledge",ipa:"/ˈnɑː.lɪdʒ/",pos:"n.",cn:"知识",col:"gain knowledge 获得知识",ex:"Knowledge is power.",excn:"知识就是力量。",cet:"Knowledge without practice is useless.",conf:"know 知道（动词）",root:"know 知道 + -ledge"},
{w:"opportunity",ipa:"/ˌɑː.pɚˈtuː.nə.t̬i/",pos:"n.",cn:"机会",col:"seize the opportunity 抓住机会",ex:"Don't miss this opportunity.",excn:"别错过这个机会。",cet:"College offers many opportunities to grow.",conf:"chance 机会（更口语）",root:"op- + port 港口 + -unity"},
{w:"challenge",ipa:"/ˈtʃæl.ɪndʒ/",pos:"n./v.",cn:"挑战",col:"face a challenge 面对挑战",ex:"Learning English is a challenge.",excn:"学英语是个挑战。",cet:"Young people should embrace challenges.",conf:"change 改变",root:""},
{w:"achieve",ipa:"/əˈtʃiːv/",pos:"v.",cn:"实现；达到",col:"achieve a goal 实现目标",ex:"You can achieve your goal.",excn:"你能实现你的目标。",cet:"Effort helps people achieve success.",conf:"receive 收到",root:"a- + chief 头（到顶）"},
{w:"available",ipa:"/əˈveɪ.lə.bəl/",pos:"adj.",cn:"可获得的；有空的",col:"be available 有空；可使用",ex:"Are you available tomorrow?",excn:"你明天有空吗？",cet:"Free resources are available online.",conf:"valuable 有价值的",root:"avail 有用 + -able 能"},
{w:"necessary",ipa:"/ˈnes.ə.ser.i/",pos:"adj.",cn:"必要的",col:"it is necessary to do 有必要做",ex:"Sleep is necessary for health.",excn:"睡眠对健康是必要的。",cet:"It is necessary to review regularly.",conf:"necessarily 必然地",root:"ne- 不 + cess 走 + -ary"},
{w:"possible",ipa:"/ˈpɑː.sə.bəl/",pos:"adj.",cn:"可能的",col:"as soon as possible 尽快",ex:"Everything is possible.",excn:"一切皆有可能。",cet:"It is possible to learn English well.",conf:"impossible 不可能的",root:"poss 能 + -ible"},
{w:"common",ipa:"/ˈkɑː.mən/",pos:"adj.",cn:"常见的；共同的",col:"common sense 常识",ex:"This is a common mistake.",excn:"这是个常见错误。",cet:"These words are common in daily life.",conf:"come 来",root:"com- 共同 + mon"},
{w:"recent",ipa:"/ˈriː.sənt/",pos:"adj.",cn:"最近的",col:"recent years 近年",ex:"I read a recent report.",excn:"我读了一份最近的报告。",cet:"Recent research confirms this view.",conf:"recently 最近（副词）",root:"re- + cent 新"},
{w:"general",ipa:"/ˈdʒen.ɚ.əl/",pos:"adj.",cn:"一般的；总体的",col:"in general 总的来说",ex:"In general, I agree.",excn:"总的来说我同意。",cet:"The general public supports this policy.",conf:"generate 产生",root:"gen- 种类 + -eral"},
{w:"particular",ipa:"/pɚˈtɪk.jə.lɚ/",pos:"adj.",cn:"特别的；特定的",col:"in particular 尤其",ex:"I like fruit, apples in particular.",excn:"我喜欢水果，尤其苹果。",cet:"This method works in particular cases.",conf:"especially 尤其（副词）",root:"part 部分 + -icular"},
{w:"consider",ipa:"/kənˈsɪd.ɚ/",pos:"v.",cn:"考虑；认为",col:"consider doing 考虑做",ex:"Consider your future carefully.",excn:"仔细考虑你的未来。",cet:"We should consider both sides of the issue.",conf:"consist 由……组成",root:"con- + sider 星星"},
{w:"suggest",ipa:"/səɡˈdʒest/",pos:"v.",cn:"建议；表明",col:"suggest doing 建议做",ex:"I suggest reading aloud.",excn:"我建议朗读。",cet:"Studies suggest that exercise aids memory.",conf:"advice 建议（名词）",root:"sug- 下 + gest 带来"},
{w:"require",ipa:"/rɪˈkwaɪɚ/",pos:"v.",cn:"需要；要求",col:"require attention 需要注意",ex:"This job requires patience.",excn:"这份工作需要耐心。",cet:"Learning requires consistent effort.",conf:"request 请求",root:"re- + quire 寻求"},
{w:"provide",ipa:"/prəˈvaɪd/",pos:"v.",cn:"提供",col:"provide sth. for sb. 为某人提供",ex:"The school provides free books.",excn:"学校提供免费书籍。",cet:"Libraries provide quiet study space.",conf:"prevent 阻止",root:"pro- 前 + vide 看"},
{w:"support",ipa:"/səˈpɔːrt/",pos:"v./n.",cn:"支持",col:"support each other 互相支持",ex:"My parents support me.",excn:"我父母支持我。",cet:"Public support is essential for reform.",conf:"suppose 假设",root:"sup- 下 + port 携带"},
{w:"effect",ipa:"/ɪˈfekt/",pos:"n.",cn:"影响；效果",col:"have an effect on 对……有影响",ex:"Music has a good effect on me.",excn:"音乐对我有好影响。",cet:"Social media has a deep effect on teenagers.",conf:"affect 影响（动词）",root:"ef- 出 + fect 做"},
{w:"affect",ipa:"/əˈfekt/",pos:"v.",cn:"影响",col:"affect health 影响健康",ex:"Weather affects my mood.",excn:"天气影响我的心情。",cet:"Lack of sleep affects concentration.",conf:"effect 影响（名词）",root:"af- + fect 做"},
{w:"benefit",ipa:"/ˈben.ə.fɪt/",pos:"n./v.",cn:"益处；受益",col:"benefit from 从……受益",ex:"Reading benefits everyone.",excn:"阅读对每个人都有益。",cet:"Students benefit from regular feedback.",conf:"profit 利润",root:"bene- 好 + fit 做"},
{w:"advantage",ipa:"/ədˈvæn.t̬ɪdʒ/",pos:"n.",cn:"优势",col:"take advantage of 利用",ex:"Speaking English is an advantage.",excn:"会说英语是个优势。",cet:"Online courses have the advantage of flexibility.",conf:"disadvantage 劣势",root:"ad- + vant 前 + -age"},
{w:"culture",ipa:"/ˈkʌl.tʃɚ/",pos:"n.",cn:"文化",col:"Chinese culture 中国文化",ex:"I love Chinese culture.",excn:"我热爱中国文化。",cet:"Language and culture are closely linked.",conf:"future 未来",root:"cult 耕作/培养 + -ure"},
{w:"health",ipa:"/helθ/",pos:"n.",cn:"健康",col:"keep healthy 保持健康",ex:"Health comes first.",excn:"健康第一。",cet:"Mental health deserves equal attention.",conf:"healthy 健康的（形容词）",root:"heal 治愈 + -th"},
{w:"habit",ipa:"/ˈhæb.ɪt/",pos:"n.",cn:"习惯",col:"form a habit 养成习惯",ex:"Reading is my habit.",excn:"阅读是我的习惯。",cet:"Good study habits save time.",conf:"hobby 爱好",root:"hab- 拥有 + -it"},
{w:"effort",ipa:"/ˈef.ɚt/",pos:"n.",cn:"努力",col:"make an effort 努力",ex:"Your effort will pay off.",excn:"你的努力会有回报。",cet:"Success requires effort and luck.",conf:"effect 效果",root:"ef- 出 + fort 强"},
{w:"confident",ipa:"/ˈkɑːn.fə.dənt/",pos:"adj.",cn:"自信的",col:"be confident in 对……自信",ex:"Be confident in yourself.",excn:"对自己有信心。",cet:"Confident speakers communicate better.",conf:"confidence 自信（名词）",root:"con- + fid 相信 + -ent"},
{w:"patient",ipa:"/ˈpeɪ.ʃənt/",pos:"adj./n.",cn:"有耐心的；病人",col:"be patient with 对……有耐心",ex:"Be patient with yourself.",excn:"对自己有耐心。",cet:"Learning needs a patient attitude.",conf:"patience 耐心（名词）",root:"pati 忍受 + -ent"},
{w:"future",ipa:"/ˈfjuː.tʃɚ/",pos:"n.",cn:"未来",col:"in the future 将来",ex:"I dream about the future.",excn:"我梦想着未来。",cet:"Planning for the future starts today.",conf:"culture 文化",root:""},
{w:"success",ipa:"/səkˈses/",pos:"n.",cn:"成功",col:"achieve success 取得成功",ex:"Success takes time.",excn:"成功需要时间。",cet:"Success is built on small daily wins.",conf:"succeed 成功（动词）",root:"suc- 下 + cess 走"},
];

// KK 音标与美式 IPA 对照。group: 长元音/短元音/双元音/儿化元音/辅音
// 字段: kk, ipa, group, tip技巧, mouth嘴型, tongue舌位, mistake常见错误, words代表词, ex例句
const PHONEMES=[
{kk:"i",ipa:"iː",g:"长元音",tip:"像中文“衣”但嘴角更向两边拉，声音拉长。",mouth:"嘴角向两边展开，像微笑，嘴唇扁平。",tongue:"舌尖抵下齿，舌面抬高靠前。",mistake:"不要读成短促的“衣”，要拉长并保持微笑口型。",words:["see","eat","tree","she"],ex:"I see a green tree."},
{kk:"ɪ",ipa:"ɪ",g:"短元音",tip:"短促放松的“衣”，一带而过，不要拉长。",mouth:"嘴唇微微张开，比 /i/ 放松。",tongue:"舌位比 /i/ 略低、略后。",mistake:"最常见错误是读成长音 /i/，ship 会变成 sheep。",words:["sit","big","fish","listen"],ex:"Sit and listen to me."},
{kk:"e",ipa:"eɪ",g:"双元音",tip:"KK 写 e，美式 IPA 写 eɪ：从“诶”滑向“衣”。",mouth:"先半张嘴，再慢慢收小。",tongue:"舌头由中位向前上方滑动。",mistake:"不要只读单个“诶”，要有滑动的尾音。",words:["day","name","cake","great"],ex:"Today is a great day."},
{kk:"ɛ",ipa:"e",g:"短元音",tip:"KK 写 ɛ，IPA 常写 e：像“诶”但更短更开。",mouth:"嘴巴张得比 /eɪ/ 大，嘴角放松。",tongue:"舌面中部抬起，舌尖抵下齿。",mistake:"不要读成 /æ/ 那么大，也不要滑成双元音。",words:["bed","ten","head","friend"],ex:"Ten friends are here."},
{kk:"æ",ipa:"æ",g:"短元音",tip:"嘴张大，像夸张的“哎”，声音扁而亮。",mouth:"嘴巴张大，嘴角向两边拉。",tongue:"舌尖抵下齿，舌面放低靠前。",mistake:"中国学生常读得太小，cat 听起来像 ket。嘴要张够大。",words:["apple","cat","map","bag"],ex:"The cat is on the map."},
{kk:"a",ipa:"ɑː",g:"长元音",tip:"KK 写 a，IPA 写 ɑː：张大嘴发“啊”，声音靠后。",mouth:"嘴巴张大，嘴唇不圆。",tongue:"舌头放低，舌根靠后。",mistake:"不要读成中文拼音 a 的靠前位置，要更靠后更沉。",words:["father","hot","box","job"],ex:"My father has a job."},
{kk:"ɔ",ipa:"ɔː",g:"长元音",tip:"嘴唇收圆发“哦”，声音拉长。",mouth:"嘴唇收成小圆，微微前突。",tongue:"舌头靠后，舌面中部抬起。",mistake:"不要和 /oʊ/ 混淆，这个音不滑动。",words:["law","talk","water","morning"],ex:"We talk in the morning."},
{kk:"o",ipa:"oʊ",g:"双元音",tip:"KK 写 o，IPA 写 oʊ：从“哦”滑向“乌”。",mouth:"嘴唇先圆后收得更小。",tongue:"舌头向后上方滑动。",mistake:"只读“哦”不够，要有收尾的滑动。",words:["go","home","no","phone"],ex:"Let's go home now."},
{kk:"ʊ",ipa:"ʊ",g:"短元音",tip:"短促的“乌”，嘴唇放松不收紧。",mouth:"嘴唇微圆、放松。",tongue:"舌位靠后但不高。",mistake:"不要读成长音 /u/，full 不是 fool。",words:["book","good","look","put"],ex:"Look at this good book."},
{kk:"u",ipa:"uː",g:"长元音",tip:"嘴唇收紧成小圆，拉长发“乌”。",mouth:"嘴唇收紧前突成小圆孔。",tongue:"舌头靠后高高抬起。",mistake:"嘴唇不够圆会像中文“于”。",words:["food","school","blue","you"],ex:"I love blue food? No, blue shoes."},
{kk:"ʌ",ipa:"ʌ",g:"短元音",tip:"短促有力的“啊”，在重读音节里出现。",mouth:"嘴巴半张，放松。",tongue:"舌面中部微微抬起。",mistake:"不要读成 /æ/，嘴不用张那么大。",words:["cup","love","study","mother"],ex:"I love my mother."},
{kk:"ə",ipa:"ə",g:"短元音",tip:"弱读专用：轻轻一带而过的“额”，最常见的音。",mouth:"嘴唇完全放松，微微张开。",tongue:"舌头自然平放。",mistake:"不要每个音节都读满，弱读音节要轻要快。",words:["about","banana","sofa","China"],ex:"Tell me about China."},
{kk:"ɝ",ipa:"ɝː",g:"儿化元音",tip:"重读的儿化音：卷舌发“儿”，拉长。",mouth:"嘴唇微圆，舌尖卷起不碰上颚。",tongue:"舌尖向上卷，舌身绷紧。",mistake:"不要读成 /ə/ 加 /r/ 两段，要融合成一个音。",words:["bird","learn","word","girl"],ex:"Learn a new word."},
{kk:"ɚ",ipa:"ɚ",g:"儿化元音",tip:"弱读的儿化音：轻轻卷舌带过。",mouth:"嘴唇放松，舌尖轻卷。",tongue:"舌尖微卷，力度轻。",mistake:"不要读得太重，它是弱读音节。",words:["teacher","water","mother","never"],ex:"My teacher is never late."},
{kk:"aɪ",ipa:"aɪ",g:"双元音",tip:"从“啊”滑向“衣”，像中文“爱”但更夸张。",mouth:"先张大嘴，再收小。",tongue:"舌头由低向前上方滑动。",mistake:"滑动要完整，不要只读“啊”。",words:["my","time","like","five"],ex:"I like my time here."},
{kk:"aʊ",ipa:"aʊ",g:"双元音",tip:"从“啊”滑向“乌”，像中文“奥”。",mouth:"先张大嘴，再收圆。",tongue:"舌头由低向后上方滑动。",mistake:"结尾嘴唇要收圆。",words:["now","house","out","how"],ex:"How is your house now?"},
{kk:"ɔɪ",ipa:"ɔɪ",g:"双元音",tip:"从“哦”滑向“衣”。",mouth:"先收圆嘴唇，再展开。",tongue:"舌头由后向前滑动。",mistake:"不要读成 /aɪ/。",words:["boy","enjoy","voice","join"],ex:"Enjoy your voice."},
{kk:"p",ipa:"p",g:"辅音",tip:"双唇紧闭后突然放开，送一口气。",mouth:"双唇紧闭，爆破放开。",tongue:"舌头自然放平。",mistake:"词首要送气，paper 的 p 有气流。",words:["pen","apple","happy","map"],ex:"A happy boy has a pen."},
{kk:"b",ipa:"b",g:"辅音",tip:"和 p 同口型，但声带振动，不送气。",mouth:"双唇紧闭后放开。",tongue:"舌头放平，声带振动。",mistake:"不要读成 p，book 不是 pook。",words:["book","big","baby","job"],ex:"A big baby book."},
{kk:"t",ipa:"t",g:"辅音",tip:"舌尖顶上齿龈，爆破送气；美式词中常弱化成闪音。",mouth:"嘴唇微张。",tongue:"舌尖抵上齿龈后弹开。",mistake:"water 里的 t 美式读得像轻轻的 d。",words:["tea","cat","water","time"],ex:"Tea time is at ten."},
{kk:"d",ipa:"d",g:"辅音",tip:"和 t 同位置，声带振动不送气。",mouth:"嘴唇微张。",tongue:"舌尖抵上齿龈后弹开，声带振动。",mistake:"词尾 d 不要加元音，不要读成“得”。",words:["day","good","dog","study"],ex:"Good dog, good day."},
{kk:"k",ipa:"k",g:"辅音",tip:"舌根顶软腭，爆破送气。",mouth:"嘴巴张开。",tongue:"舌根抬起抵软腭后放开。",mistake:"school 里 k 不送气，因为在 s 后面。",words:["cat","book","school","like"],ex:"I like my school."},
{kk:"g",ipa:"g",g:"辅音",tip:"和 k 同位置，声带振动。",mouth:"嘴巴张开。",tongue:"舌根抵软腭后放开，声带振动。",mistake:"词尾 g 不要读成“哥”。",words:["go","big","dog","egg"],ex:"A big dog and an egg."},
{kk:"f",ipa:"f",g:"辅音",tip:"上齿轻咬下唇，吹气。",mouth:"上齿抵下唇。",tongue:"舌头放平，气流从齿唇间摩擦。",mistake:"不要读成 h，food 不是 hood。",words:["fish","food","five","life"],ex:"Five fish for food."},
{kk:"v",ipa:"v",g:"辅音",tip:"和 f 同口型，声带振动。",mouth:"上齿抵下唇。",tongue:"舌头放平，声带振动。",mistake:"不要读成 w，very 不是 wery。",words:["very","love","five","voice"],ex:"I love your voice very much."},
{kk:"θ",ipa:"θ",g:"辅音",tip:"舌尖轻放在上下齿之间，吹气。",mouth:"嘴唇微张，舌尖露出一点。",tongue:"舌尖抵上齿背面，气流摩擦而出。",mistake:"最易读成 s：think 不是 sink。舌尖一定要伸出来。",words:["think","three","thank","month"],ex:"Thank you, I think so."},
{kk:"ð",ipa:"ð",g:"辅音",tip:"和 θ 同口型，声带振动。",mouth:"舌尖在齿间。",tongue:"舌尖抵齿，声带振动。",mistake:"不要读成 d 或 z，the 不是 de。",words:["the","this","mother","weather"],ex:"This is my mother."},
{kk:"s",ipa:"s",g:"辅音",tip:"舌尖靠近上齿龈，气流摩擦，像蛇叫。",mouth:"牙齿微合，嘴角展开。",tongue:"舌尖靠近齿龈不接触。",mistake:"不要读成 θ，两者舌尖位置不同。",words:["see","bus","school","yes"],ex:"Yes, I see a bus."},
{kk:"z",ipa:"z",g:"辅音",tip:"和 s 同口型，声带振动，像蜜蜂叫。",mouth:"牙齿微合。",tongue:"舌尖靠近齿龈，声带振动。",mistake:"词尾 z 不要读成 s，please 结尾是 z。",words:["zoo","please","busy","nose"],ex:"Please go to the zoo."},
{kk:"ʃ",ipa:"ʃ",g:"辅音",tip:"嘴唇前突收圆，发出“嘘”声。",mouth:"嘴唇向前突起成圆。",tongue:"舌面抬起靠近上颚。",mistake:"不要读成中文“西”，嘴唇要前突。",words:["she","fish","English","wash"],ex:"She speaks English."},
{kk:"ʒ",ipa:"ʒ",g:"辅音",tip:"和 ʃ 同口型，声带振动。",mouth:"嘴唇前突。",tongue:"舌面抬起，声带振动。",mistake:"这个音在中文里没有，多听多模仿。",words:["usually","television","measure","decision"],ex:"I usually watch television."},
{kk:"tʃ",ipa:"tʃ",g:"辅音",tip:"先堵住再摩擦放开，像“吃”但嘴唇前突。",mouth:"嘴唇前突收圆。",tongue:"舌面贴上颚后放开摩擦。",mistake:"不要读成中文“七”。",words:["chair","teacher","watch","lunch"],ex:"The teacher watches lunch."},
{kk:"dʒ",ipa:"dʒ",g:"辅音",tip:"和 tʃ 同口型，声带振动。",mouth:"嘴唇前突。",tongue:"舌面贴上颚放开，声带振动。",mistake:"不要读成中文“记”。",words:["job","enjoy","age","June"],ex:"Enjoy your job in June."},
{kk:"m",ipa:"m",g:"辅音",tip:"双唇闭合，气流从鼻子出，哼鸣。",mouth:"双唇紧闭。",tongue:"舌头放平，鼻腔共鸣。",mistake:"词尾 m 要闭唇收尾。",words:["my","mother","time","name"],ex:"My mother knows my name."},
{kk:"n",ipa:"n",g:"辅音",tip:"舌尖抵上齿龈，气流从鼻子出。",mouth:"嘴唇微张。",tongue:"舌尖抵齿龈，鼻腔共鸣。",mistake:"和 ŋ 区分：n 舌尖在前。",words:["no","name","ten","sun"],ex:"Ten suns? No, one sun."},
{kk:"ŋ",ipa:"ŋ",g:"辅音",tip:"舌根抬起，气流从鼻子出，像“嗯”的尾音。",mouth:"嘴巴张开。",tongue:"舌根抵软腭，舌尖放下。",mistake:"不要在后面加 g，sing 不是 sing-g。",words:["sing","morning","English","long"],ex:"Sing in the morning."},
{kk:"l",ipa:"l",g:"辅音",tip:"舌尖抵上齿龈，气流从舌两侧出；词尾 l 舌根抬起。",mouth:"嘴唇微张。",tongue:"舌尖抵齿龈不放下。",mistake:"词尾 l 不要丢，feel 要有尾音。",words:["love","like","school","feel"],ex:"I feel love at school."},
{kk:"r",ipa:"r",g:"辅音",tip:"舌尖卷起不碰上颚，嘴唇微圆。",mouth:"嘴唇微微前突收圆。",tongue:"舌尖卷起悬空，两侧贴上齿。",mistake:"不要读成中文“日”或 l，right 不是 light。",words:["read","right","friend","very"],ex:"Read it right, my friend."},
{kk:"w",ipa:"w",g:"辅音",tip:"嘴唇收紧成小圆，快速滑开。",mouth:"嘴唇收圆前突。",tongue:"舌根抬起，快速滑动。",mistake:"不要读成 v，上齿不碰下唇。",words:["we","water","one","work"],ex:"We work with water."},
{kk:"j",ipa:"j",g:"辅音",tip:"像中文“衣”的开头，快速滑向后面的元音。",mouth:"嘴角展开。",tongue:"舌面抬高靠前，快速滑动。",mistake:"yes 开头是 j，不是“爷”的音。",words:["yes","you","young","year"],ex:"Yes, you are young."},
{kk:"h",ipa:"h",g:"辅音",tip:"轻轻呵气，像哈气擦玻璃。",mouth:"嘴巴自然张开。",tongue:"舌头放平，气流从喉部出。",mistake:"不要读得太重太摩擦。",words:["happy","home","how","hello"],ex:"Hello, how happy you are!"},
];
const LETTERS="ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("").map((L,i)=>({L,name:["eɪ","biː","siː","diː","iː","ef","dʒiː","eɪtʃ","aɪ","dʒeɪ","keɪ","el","em","en","oʊ","piː","kjuː","ɑːr","es","tiː","juː","viː","ˈdʌb.əl.juː","eks","waɪ","ziː"][i],sound:["æ","b","k","d","ɛ","f","ɡ","h","ɪ","dʒ","k","l","m","n","ɑ","p","kw","r","s","t","ʌ","v","w","ks","j","z"][i],kk:["æ","b","k","d","ɛ","f","g","h","ɪ","dʒ","k","l","m","n","a","p","kw","r","s","t","ʌ","v","w","ks","j","z"][i],word:["apple","book","cat","dog","egg","fish","go","happy","it","job","kite","love","my","no","on","pen","queen","read","see","tea","up","very","we","box","yes","zoo"][i],note:{"Q":"Q 几乎总是和 u 一起出现，qu 读组合音 /kw/，如 queen /kwiːn/。","X":"X 在 box 里读词末组合音 /ks/：bo + /ks/。","C":"这里练 C 的常见音 /k/（cat）；C 在 city 里读 /s/。","G":"这里练 G 的常见音 /g/（go）；G 在 age 里读 /dʒ/。","Y":"Y 作辅音时读 /j/（yes）；作元音时读 /aɪ/ 或 /i/。"}[L]||""}));
// 易混淆音对比：left/right 为左右例词，界面文案与播放按钮共用同一值
const CONFUSE_PAIRS=[
{a:"i",b:"ɪ",left:"see",right:"sit",note:"长短不同：see 拉长微笑，sit 短促放松"},
{a:"æ",b:"ɛ",left:"cat",right:"ten",note:"嘴张大程度不同：cat 张大，ten 较小"},
{a:"θ",b:"s",left:"think",right:"sink",note:"舌尖伸不伸：think 舌尖在齿间，sink 舌尖在齿后"},
{a:"ð",b:"d",left:"the",right:"day",note:"舌尖位置不同：the 舌尖在齿间，day 舌尖抵齿龈"},
{a:"v",b:"w",left:"very",right:"we",note:"咬唇还是收圆：very 上齿咬下唇，we 嘴唇收圆"},
{a:"n",b:"ŋ",left:"ten",right:"sing",note:"舌尖还是舌根：ten 舌尖抵齿龈，sing 舌根抬起"},
{a:"r",b:"l",left:"right",right:"light",note:"卷舌还是抵齿：right 舌尖卷起，light 舌尖抵齿龈"},
{a:"ʊ",b:"u",left:"full",right:"fool",note:"短松还是长紧：full 短促放松，fool 拉长收紧"},
];
const PHON_LESSONS=[
{title:"自然拼读入门",body:"自然拼读就是看字母组合猜发音。比如 a_e 结构里 a 读 /eɪ/（name、cake），ee 读 /i/（see、tree），sh 读 /ʃ/（she、fish），ch 读 /tʃ/（chair、watch）。先记最常见的组合，见到生词先试着拼出来，再查音标核对。",ex:[["name cake game","a_e 读 /eɪ/"],["see tree green","ee 读 /i/"],["she fish wash","sh 读 /ʃ/"],["chair watch lunch","ch 读 /tʃ/"]]},
{title:"重音：单词的节拍",body:"每个多音节单词都有一个音节读得最重、最长、最清楚，这叫重音。比如 teacher 重音在前，about 重音在后。重音读错，别人可能听不懂。查单词时看音标里 ˈ 符号，它后面的音节就是重读。",ex:[["teacher","ˈtiː.tʃɚ 重音在前"],["about","əˈbaʊt 重音在后"],["important","ɪmˈpɔːr.tənt 重音在中间"],["photography","重音在第二个音节"]]},
{title:"弱读：小词轻轻带过",body:"a、the、to、of、and 这些小词在句子里通常弱读，元音变成 /ə/，又轻又快。比如 a cup of tea 里 of 读得像“额”。听力里听不清小词很正常，抓住重读的实词就能懂大意。",ex:[["a cup of tea","of 弱读"],["I want to go.","to 弱读"],["bread and butter","and 弱读"],["Tell me about it.","about 首音节弱读"]]},
{title:"连读：词与词连起来",body:"前一个词以辅音结尾、后一个词以元音开头时，美式口语会连起来读。比如 an apple 听起来像 a-napple，pick it up 连成一串。跟读时模仿这种连贯感，听力也会变好。",ex:[["an apple","n 和 a 连读"],["pick it up","k-i、t-u 连读"],["I love it.","v 和 i 连读"],["What is it?","t 和 i 连读"]]},
{title:"失去爆破：堵住不放",body:"p、b、t、d、k、g 后面紧跟另一个辅音时，只摆口型堵住气，不真正爆破出来。比如 good boy 里 d 只停顿不发声，big dog 里 g 也不爆破。听起来像声音突然停了一下。",ex:[["good boy","d 失去爆破"],["big dog","g 失去爆破"],["hot tea","t 失去爆破"],["black cat","k 失去爆破"]]},
];

// 语法课程: stage阶段 title body讲解(HTML) examples[en,cn,标注HTML] mistakes易错 quiz[题,选项,答案idx,解析] similar类似题
const GRAMMAR=[
{stage:1,title:"词性是什么：名词、动词、形容词、副词",body:"<p>把句子想成一幅画：<b>名词</b>是画里的人和东西（apple、teacher）；<b>动词</b>是动作（eat、run）；<b>形容词</b>形容名词长什么样（happy、big）；<b>副词</b>形容动作怎么做（slowly、carefully）。</p><p>口诀：名词是东西，动词是动作，形容词修饰名词，副词修饰动词。</p>",examples:[["The happy girl sings beautifully.","开心的女孩唱得很动听。","<span class='c-adj'>happy 形容词</span> <span class='c-n'>girl 名词</span> <span class='c-v'>sings 动词</span> <span class='c-adv'>beautifully 副词</span>"],["I read books every day.","我每天读书。","<span class='c-v'>read 动词</span> <span class='c-n'>books 名词</span>"]],mistakes:"happy 是形容词，不能直接修饰动词；修饰动词要用副词 happily。",quiz:[["Which word is a verb?（哪个是动词）",["apple","run","happy","slowly"],1,"run 是动作，所以是动词。apple 名词，happy 形容词，slowly 副词。"]],similar:[["Which word is an adjective?（哪个是形容词）",["teacher","eat","beautiful","quickly"],2,"beautiful 形容名词长什么样，是形容词。"]]},
{stage:1,title:"主语、谓语、宾语：句子的骨架",body:"<p>英语句子最基本的骨架是 <b>主语 + 谓语 + 宾语</b>。主语是“谁/什么”，谓语是“做什么”，宾语是“对谁/什么做”。</p><p>比如 I love English：I 是主语，love 是谓语，English 是宾语。和中文语序基本一样，先说谁，再说做什么，最后说对象。</p>",examples:[["She reads a book.","她读一本书。","<span class='c-sub'>She 主语</span> <span class='c-v'>reads 谓语</span> <span class='c-obj'>a book 宾语</span>"],["We learn English.","我们学英语。","<span class='c-sub'>We 主语</span> <span class='c-v'>learn 谓语</span> <span class='c-obj'>English 宾语</span>"]],mistakes:"英语句子不能没有谓语动词。不能说 She a book，必须有 reads。",quiz:[["In 'He eats rice.', what is the object?（宾语是哪个）",["He","eats","rice","."],2,"rice 是“吃什么”的对象，所以是宾语。"]],similar:[["In 'They play football.', what is the subject?（主语是哪个）",["They","play","football","."],0,"They 是“谁在踢”，是主语。"]]},
{stage:1,title:"人称代词 + be 动词",body:"<p>人称代词就是“我、你、他、她、它、我们、他们”：I, you, he, she, it, we, they。</p><p>be 动词有三个样子：<b>I am / he, she, it is / you, we, they are</b>。口诀：我用 am，你用 are，is 跟着他她它，复数全用 are。</p>",examples:[["I am a student.","我是一名学生。","<span class='c-sub'>I</span> <span class='c-v'>am</span>"],["She is my teacher.","她是我的老师。","<span class='c-sub'>She</span> <span class='c-v'>is</span>"],["They are friends.","他们是朋友。","<span class='c-sub'>They</span> <span class='c-v'>are</span>"]],mistakes:"不能说 I is 或 They is。主语和 be 动词必须配对。",quiz:[["She ___ my sister.",["am","is","are","be"],1,"she 是第三人称单数，配 is。"]],similar:[["We ___ good friends.",["am","is","are","be"],2,"we 是复数，配 are。"]]},
{stage:1,title:"冠词、单复数与基本句型",body:"<p><b>a/an</b> 表示“一个”：辅音音素开头用 a（a book），元音音素开头用 an（an apple）。<b>the</b> 表示“那个特定的”。</p><p>名词复数一般加 -s：book→books；以 s、x、ch、sh 结尾加 -es：box→boxes。</p><p>基本句型：主语+动词（Birds fly.）；主语+be+形容词（She is happy.）；主语+动词+宾语（I love you.）。</p>",examples:[["I have an apple.","我有一个苹果。","<span class='c-obj'>an apple</span> apple 元音开头用 an"],["Two boxes are here.","两个盒子在这里。","<span class='c-sub'>Two boxes</span> 复数加 es"]],mistakes:"an hour 里 h 不发音，所以用 an；a university 里 u 发 /juː/ 是辅音音素，用 a。看发音不看字母。",quiz:[["I eat ___ egg every day.",["a","an","the","/"],1,"egg 以元音音素开头，用 an。"]],similar:[["She has ___ dog.",["a","an","the","/"],0,"dog 以辅音音素开头，用 a。"]]},
{stage:2,title:"一般现在时：习惯与事实",body:"<p>表示经常发生的习惯、客观事实，用一般现在时。主语是 he/she/it 时，动词要加 <b>-s/-es</b>：She reads. He watches.</p><p>标志词：every day, always, usually, often。</p>",examples:[["I get up at seven every day.","我每天七点起床。","<span class='c-sub'>I</span> <span class='c-v'>get up</span>"],["He studies English at night.","他晚上学英语。","<span class='c-sub'>He</span> <span class='c-v'>studies</span> 第三人称加 es"]],mistakes:"第三人称单数动词忘加 s 是最常见错误：She read ✗ → She reads ✓。",quiz:[["My mother ___ tea every morning.",["drink","drinks","drinking","drank"],1,"mother 是第三人称单数，动词加 s。"]],similar:[["Tom ___ to school by bus.",["go","goes","going","gone"],1,"Tom 第三人称单数，go 加 es。"]]},
{stage:2,title:"一般过去时：已经发生的事",body:"<p>表示过去发生的事，动词用过去式。规则动词加 <b>-ed</b>：watch→watched；不规则要单独记：go→went, eat→ate, see→saw。</p><p>标志词：yesterday, last night, two days ago。</p>",examples:[["I watched a film yesterday.","我昨天看了一部电影。","<span class='c-v'>watched</span> 规则加 ed"],["She went to school by bus.","她坐公交去了学校。","<span class='c-v'>went</span> go 的过去式"]],mistakes:"有 yesterday 就不能用现在时；did 后面要用动词原形：Did you went ✗ → Did you go ✓。",quiz:[["We ___ to the park last Sunday.",["go","goes","went","going"],2,"last Sunday 是过去时间，go 的过去式是 went。"]],similar:[["He ___ an apple this morning.（今早已吃）",["eat","eats","ate","eating"],2,"已发生的事用过去式 ate。"]]},
{stage:2,title:"疑问句与否定句",body:"<p>否定句：be 动词后加 not（She is not happy.）；实义动词前加 don't/doesn't + 原形（I don't like coffee. He doesn't like tea.）。</p><p>疑问句：be 动词提前（Are you happy?）；实义动词用 Do/Does 开头（Do you like English? Does she read?）。注意 Does 后面动词还原。</p>",examples:[["I don't understand.","我不懂。","<span class='c-v'>don't + 原形</span>"],["Does he speak English?","他说英语吗？","<span class='c-v'>Does + 主语 + 原形</span>"]],mistakes:"Does she reads ✗ → Does she read ✓。does 已经承担了第三人称的 s。",quiz:[["___ you like music?",["Does","Do","Is","Are"],1,"主语 you，实义动词 like，疑问句用 Do 开头。"]],similar:[["He ___ like coffee.（他不喜欢咖啡）",["don't","doesn't","isn't","not"],1,"he 第三人称单数，否定用 doesn't。"]]},
{stage:3,title:"定语从句入门：给名词加说明",body:"<p>定语从句就是跟在名词后面、说明“哪个/什么样的”的一句话，常用 who（指人）、which/that（指物）引导。</p><p>The girl <b>who sings well</b> is my sister.（唱歌好听的那个女孩是我妹妹。）先行词是 girl，who 代替 girl 在从句里作主语。</p><p>四级长难句里定语从句非常常见，认出它，句子就不怕了。</p>",examples:[["The book that I bought is interesting.","我买的那本书很有趣。","<span class='c-obj'>The book</span> <span class='c-adv'>that I bought 定语从句</span>"],["The man who teaches us is kind.","教我们的那位老师很和蔼。","<span class='c-sub'>The man</span> <span class='c-adv'>who teaches us 定语从句</span>"]],mistakes:"定语从句里不要重复代词：the book that I bought it ✗，it 要去掉。",quiz:[["The girl ___ is singing is my friend.",["which","who","whom book","what"],1,"先行词 girl 是人，作主语用 who。"]],similar:[["The house ___ we live in is old.",["who","which","whose man","whom"],1,"先行词 house 是物，用 which。"]]},
];
const GRAMMAR_TOC=[{stage:1,items:["词性：名词动词形容词副词","主语、谓语、宾语：句型骨架","人称代词 + be 动词","冠词、单复数、基本句型"]},{stage:2,items:["一般现在时","一般过去时","疑问句与否定句","一般将来时（目录）","现在进行时（目录）","现在完成时（目录）","情态动词（目录）"]},{stage:3,items:["定语从句入门","被动语态（目录）","非谓语动词（目录）","名词性从句（目录）","状语从句（目录）","虚拟语气（目录）","四级长难句分析（目录）"]}];
// 听力: level, title, sentences[en,cn]
const LISTENING=[
{level:"零基础 · 单词听辨",title:"听单词，选意思",sentences:[["apple","苹果"],["teacher","老师"],["water","水"],["happy","开心的"],["school","学校"]]},
{level:"简单句子",title:"我的日常",sentences:[["I get up at seven.","我七点起床。"],["I eat breakfast at home.","我在家吃早餐。"],["I go to school by bus.","我坐公交去学校。"],["I study English every day.","我每天学英语。"]]},
{level:"日常对话",title:"在咖啡店",sentences:[["Hello, what would you like?","你好，你想要什么？"],["A cup of coffee, please.","请给我一杯咖啡。"],["With milk or sugar?","加牛奶还是糖？"],["With milk, thank you.","加牛奶，谢谢。"],["Here you are.","给你。"]]},
{level:"短文听力",title:"我的朋友小梅",sentences:[["Xiaomei is my best friend.","小梅是我最好的朋友。"],["She studies English every morning.","她每天早上学英语。"],["She reads ten new words a day.","她每天读十个新单词。"],["Now she can speak English well.","现在她英语说得很好。"]]},
];
const READING=[
{title:"A Small Garden（小花园）",level:"入门",sentences:[["Anna has a small garden.","安娜有一个小花园。"],["She plants flowers in spring.","她在春天种花。"],["Every morning, she waters the flowers.","每天早上，她给花浇水。"],["The flowers grow slowly but happily.","花长得慢，但很开心。"],["Anna believes small steps make big changes.","安娜相信，小步子也能带来大改变。"]],quiz:[["What does Anna do every morning?",["She reads books.","She waters the flowers.","She goes shopping.","She sleeps late."],1,"原文第三句：Every morning, she waters the flowers。"],["What does Anna believe?",["Flowers are expensive.","Small steps make big changes.","Spring is cold.","Gardens are useless."],1,"最后一句直接说明了她的信念。"]]},
{title:"Learning English Online（在线学英语）",level:"四级预备",sentences:[["More and more students learn English online.","越来越多的学生在线学英语。"],["Online courses are flexible and often free.","在线课程灵活，而且常常免费。"],["However, self-discipline is necessary.","然而，自律是必要的。"],["Students should make a daily plan and follow it.","学生应该制定每日计划并坚持执行。"],["With steady effort, progress will come.","只要持续努力，进步就会到来。"]],quiz:[["Why do students learn English online?",["It is difficult.","It is flexible and often free.","It needs no plan.","It is only for teachers."],1,"第二句说明了原因。"],["What is necessary for online learning?",["Money","Self-discipline","A big house","Luck"],1,"第三句：self-discipline is necessary。"]]},
];
const SPEAKING=[
{scene:"自我介绍",lines:[["Hello, my name is Xiaoyun.","你好，我叫小云。"],["I am a college student.","我是一名大学生。"],["I am learning English now.","我正在学英语。"],["Nice to meet you.","很高兴认识你。"]]},
{scene:"校园生活",lines:[["Where is the library?","图书馆在哪里？"],["It is next to the classroom building.","它在教学楼旁边。"],["What time does the class start?","课几点开始？"],["It starts at eight in the morning.","早上八点开始。"]]},
{scene:"购物",lines:[["How much is this dress?","这条裙子多少钱？"],["It is ninety-nine yuan.","九十九元。"],["Can I try it on?","我可以试穿吗？"],["Sure, the fitting room is over there.","当然，试衣间在那边。"]]},
{scene:"餐厅点餐",lines:[["A table for two, please.","请给一张两人桌。"],["What would you like to eat?","你想吃什么？"],["I would like noodles and juice.","我想要面条和果汁。"],["The bill, please.","请结账。"]]},
];
// 翻译练习：groups 为要点同义组，每组命中任意表达即可；只作「关键词提示」+自评，不自动计分
const TRANSLATE=[
{cn:"我每天学英语。",en:"I study English every day.",groups:[["i"],["study","learn"],["english"],["every day","daily","each day"]]},
{cn:"她是我的老师。",en:"She is my teacher.",groups:[["she"],["is"],["my"],["teacher"]]},
{cn:"这本书很有趣。",en:"This book is interesting.",groups:[["this"],["book"],["interesting","fun"]]},
{cn:"我想要一杯水。",en:"I would like a glass of water.",groups:[["i"],["want","would like","'d like"],["glass","cup"],["water"]]},
{cn:"健康非常重要。",en:"Health is very important.",groups:[["health"],["very","really"],["important"]]},
{cn:"我们应该保护环境。",en:"We should protect the environment.",groups:[["we"],["should","ought to","must"],["protect"],["environment"]]},
];
const WRITING_PROMPTS=[
{prompt:"用 I like ... 写一句话，说说你喜欢什么。",key:"like",sample:"I like English and music."},
{prompt:"用 every day 写一句话，说说你每天做什么。",key:"every day",sample:"I read English every day."},
{prompt:"用 because 写一句话，说说你为什么学英语。",key:"because",sample:"I learn English because I want to travel."},
];
const ESSAYS=[
{title:"My Daily Plan（范文）",body:"I make a small plan every day. In the morning, I learn ten new words. In the evening, I review them and read a short passage. Small steps every day make a big difference.",note:"积累表达：make a plan 制定计划；make a difference 产生改变。"},
{title:"Why I Learn English（范文）",body:"English is useful in study and work. It helps me read more books and talk with people from other countries. Although it is not easy, I believe practice makes perfect.",note:"积累表达：although 虽然；practice makes perfect 熟能生巧。"},
];
const CET4_MOCK={
cloze:{title:"选词填空（原创模拟题）",passage:"Learning English needs __1__. Students should practice __2__ day. With steady __3__, they will make __4__.",options:["patience","every","effort","progress"],answers:["patience","every","effort","progress"]},
reading:{title:"仔细阅读（原创模拟题）",passage:"Many students find vocabulary difficult. Research shows that reviewing words at spaced intervals works better than reading them many times in one day. Short daily review is the key.",quiz:[["What works better according to research?",["Reading many times in one day","Reviewing at spaced intervals","Never reviewing","Only listening"],1,"原文第二句直接对比说明。"]]},
translate:{title:"汉译英（原创模拟题）",cn:"随着科技的发展，越来越多的人在线学习。",en:"With the development of technology, more and more people learn online.",groups:[["technology","science and technology"],["more and more"],["people"],["learn","study"],["online"]]},
essay:{title:"作文题目（原创模拟题）：The Importance of Daily Habits",sample:"Good habits shape our future. For students, a daily habit of reading and reviewing can bring steady progress. We do not need to do a lot each day; we only need to keep going. Small habits, repeated daily, lead to great success."}
};
// 水平测试 15 题: cat类别 q题 options ans解析 listen听力文本(可选)
const LEVEL_TEST=[
{cat:"字母音标",q:"字母 A 的名称音是？",options:["/æ/","/eɪ/","/ɑː/","/ə/"],ans:1,why:"A 的名称音是 /eɪ/，/æ/ 是它在 apple 里的常见发音。"},
{cat:"字母音标",q:"cat 中 a 的发音是？",options:["/eɪ/","/æ/","/ə/","/aɪ/"],ans:1,why:"cat 里的 a 发 /æ/，嘴要张大。"},
{cat:"字母音标",q:"think 开头的音是？",options:["/s/","/θ/","/t/","/f/"],ans:1,why:"think 开头是 /θ/，舌尖要伸到齿间。"},
{cat:"基础词汇",q:"apple 的意思是？",options:["香蕉","苹果","橙子","葡萄"],ans:1,why:"apple 是苹果。"},
{cat:"基础词汇",q:"“老师”的英文是？",options:["student","doctor","teacher","friend"],ans:2,why:"teacher 是老师。"},
{cat:"基础词汇",q:"important 的意思是？",options:["困难的","重要的","不同的","常见的"],ans:1,why:"important 是重要的。"},
{cat:"基础语法",q:"She ___ a student.",options:["am","is","are","be"],ans:1,why:"she 配 is。"},
{cat:"基础语法",q:"He ___ English every day.",options:["study","studies","studying","studied"],ans:1,why:"一般现在时第三人称单数，study 变 studies。"},
{cat:"基础语法",q:"I ___ to school yesterday.",options:["go","goes","went","going"],ans:2,why:"yesterday 是过去，go 的过去式 went。"},
{cat:"听力理解",q:"听发音，选你听到的单词",options:["book","look","cook","took"],ans:0,why:"播放的是 book。",listen:"book"},
{cat:"听力理解",q:"听句子，选正确意思",options:["我七点起床","我七点睡觉","我去学校","我吃早餐"],ans:0,why:"I get up at seven. 我七点起床。",listen:"I get up at seven."},
{cat:"听力理解",q:"听发音，选你听到的单词",options:["ship","sheep","shop","shape"],ans:1,why:"播放的是 sheep，长音 /i/。",listen:"sheep"},
{cat:"阅读理解",q:"Anna waters flowers every morning. Anna 每天早上做什么？",options:["读书","浇花","跑步","做饭"],ans:1,why:"waters flowers 是给花浇水。"},
{cat:"阅读理解",q:"Online learning is flexible but needs self-discipline. 这句话的意思是？",options:["在线学习灵活但需要自律","在线学习很贵","在线学习不需要计划","在线学习只适合老师"],ans:0,why:"flexible 灵活，self-discipline 自律。"},
{cat:"阅读理解",q:"Small steps make big changes. 最接近的意思是？",options:["小步子没用","积少成多，带来大改变","改变很难","步子要大"],ans:1,why:"small steps 小步子，big changes 大改变。"},
];
const DAILY_SENTENCES=[
["Small steps every day make a big difference.","每天一小步，带来大改变。"],
["Practice makes perfect.","熟能生巧。"],
["Believe in yourself.","相信你自己。"],
["Learning is a lifelong journey.","学习是一生的旅程。"],
["Where there is a will, there is a way.","有志者事竟成。"],
["Bloom where you are planted.","在你扎根的地方开花。"],
["Today is a new beginning.","今天是新的开始。"],
];

// 单音示范音频：kk -> audio/ 下文件名。无经核听的美式单音录音时保持为空，
// 界面明确标「单音待补」并禁用单音按钮，绝不用 TTS 读 IPA/字母冒充单音。
const PHON_AUDIO={};
// 辨音题：每题问法锁定一个目标音（第一个元音/开头/结尾等），只有一个正确答案。
// [kk, 例词, 问法]；teacher 末尾归 /ɚ/，/ə/ 用 about 首音。
const PHON_QUIZ=[
["i","see","see 中 ee 的发音是什么？"],["ɪ","sit","sit 中 i 的发音是什么？"],
["e","day","day 中 ay 的发音是什么？"],["ɛ","ten","ten 中 e 的发音是什么？"],
["æ","apple","apple 第一个元音（字母 a）是什么？"],["a","father","father 第一个元音是什么？"],
["ɔ","law","law 中 aw 的发音是什么？"],["o","go","go 中 o 的发音是什么？"],
["ʊ","book","book 中 oo 的发音是什么？"],["u","food","food 中 oo 的发音是什么？"],
["ʌ","cup","cup 中 u 的发音是什么？"],["ə","about","about 第一个音（弱读的 a）是什么？"],
["ɝ","bird","bird 中 ir 的发音是什么？"],["ɚ","teacher","teacher 末尾 er 的发音是什么？"],
["aɪ","my","my 中 y 的发音是什么？"],["aʊ","now","now 中 ow 的发音是什么？"],
["ɔɪ","boy","boy 中 oy 的发音是什么？"],["p","pen","pen 开头的音是什么？"],
["b","book","book 开头的音是什么？"],["t","tea","tea 开头的音是什么？"],
["d","day","day 开头的音是什么？"],["k","cat","cat 开头的音是什么？"],
["g","go","go 开头的音是什么？"],["f","fish","fish 开头的音是什么？"],
["v","very","very 开头的音是什么？"],["θ","think","think 开头的音是什么？"],
["ð","the","the 开头的音是什么？"],["s","see","see 开头的音是什么？"],
["z","zoo","zoo 开头的音是什么？"],["ʃ","she","she 开头的音是什么？"],
["ʒ","usually","usually 中间的 s 发什么音？"],["tʃ","chair","chair 开头的音是什么？"],
["dʒ","job","job 开头的音是什么？"],["m","my","my 开头的音是什么？"],
["n","no","no 开头的音是什么？"],["ŋ","sing","sing 结尾的音是什么？"],
["l","love","love 开头的音是什么？"],["r","read","read 开头的音是什么？"],
["w","we","we 开头的音是什么？"],["j","yes","yes 开头的音是什么？"],
["h","happy","happy 开头的音是什么？"],
];
// 阅读课内词表：每篇逐词释义（本句词义/原形/词性），人名 Anna 除外；覆盖率由 tests 回测 100%
const READING_GLOSS=[
{has:{base:"have",pos:"v.三单",cn:"有"},a:{base:"a",pos:"art.",cn:"一个"},small:{base:"small",pos:"adj.",cn:"小的"},
garden:{base:"garden",pos:"n.",cn:"花园"},she:{base:"she",pos:"pron.",cn:"她"},plants:{base:"plant",pos:"v.三单",cn:"种植"},
flowers:{base:"flower",pos:"n.复数",cn:"花"},in:{base:"in",pos:"prep.",cn:"在……里/在（季节）"},spring:{base:"spring",pos:"n.",cn:"春天"},
every:{base:"every",pos:"det.",cn:"每一"},morning:{base:"morning",pos:"n.",cn:"早晨"},waters:{base:"water",pos:"v.三单",cn:"给……浇水"},
the:{base:"the",pos:"art.",cn:"这/那（特指）"},grow:{base:"grow",pos:"v.",cn:"生长"},slowly:{base:"slowly",pos:"adv.",cn:"慢慢地"},
but:{base:"but",pos:"conj.",cn:"但是"},happily:{base:"happily",pos:"adv.",cn:"开心地"},believes:{base:"believe",pos:"v.三单",cn:"相信"},
steps:{base:"step",pos:"n.复数",cn:"步子"},make:{base:"make",pos:"v.",cn:"带来；使"},big:{base:"big",pos:"adj.",cn:"大的"},
changes:{base:"change",pos:"n.复数",cn:"改变"}},
{more:{base:"more",pos:"det.",cn:"更多（more and more 越来越多）"},and:{base:"and",pos:"conj.",cn:"和；与"},
students:{base:"student",pos:"n.复数",cn:"学生"},learn:{base:"learn",pos:"v.",cn:"学习"},english:{base:"English",pos:"n.",cn:"英语"},
online:{base:"online",pos:"adv.",cn:"在线地"},courses:{base:"course",pos:"n.复数",cn:"课程"},are:{base:"be",pos:"v.",cn:"是（复数）"},
flexible:{base:"flexible",pos:"adj.",cn:"灵活的"},often:{base:"often",pos:"adv.",cn:"常常"},free:{base:"free",pos:"adj.",cn:"免费的"},
however:{base:"however",pos:"adv.",cn:"然而"},'self-discipline':{base:"self-discipline",pos:"n.",cn:"自律"},
is:{base:"be",pos:"v.",cn:"是（单数）"},necessary:{base:"necessary",pos:"adj.",cn:"必要的"},
should:{base:"should",pos:"modal v.",cn:"应该"},make:{base:"make",pos:"v.",cn:"制定（make a plan）"},
a:{base:"a",pos:"art.",cn:"一个"},daily:{base:"daily",pos:"adj.",cn:"每日的"},plan:{base:"plan",pos:"n.",cn:"计划"},
follow:{base:"follow",pos:"v.",cn:"遵循；坚持"},it:{base:"it",pos:"pron.",cn:"它（指计划）"},with:{base:"with",pos:"prep.",cn:"凭借；有"},
steady:{base:"steady",pos:"adj.",cn:"持续稳定的"},effort:{base:"effort",pos:"n.",cn:"努力"},progress:{base:"progress",pos:"n.",cn:"进步"},
will:{base:"will",pos:"modal v.",cn:"将要"},come:{base:"come",pos:"v.",cn:"到来"}},
];
// 7 天日课：发音/词汇/语法/听力/阅读/听写/理解题，含旧词复习；grammar/listening/reading 为对应数组下标
const DAYS=[
{day:1,title:"从 A、B、C 开始",letters:["A","B","C"],phonemes:["æ","b","k"],words:["apple","book","cat","water","happy","learn","friend","school","time","day"],review:[],grammar:0,listening:0,reading:0,dictation:"I have a book.",quiz:["I have a book. 的意思是？",["我有一本书。","我读一本书。","这本书是我的。"],0,"have 是「有」，a book 是一本书。"]},
{day:2,title:"元音初体验",letters:["D","E","F","G"],phonemes:["d","ɛ","f","g"],words:["good","morning","family","people","work","study","speak","listen","read","write"],review:["apple","book","cat"],grammar:1,listening:1,reading:0,dictation:"I study English every day.",quiz:["study 的意思是？",["学习","工作","阅读"],0,"study 是学习。"]},
{day:3,title:"辅音跟读",letters:["H","I","J","K"],phonemes:["h","ɪ","dʒ","k"],words:["help","important","different","because","before","after","always","often","usually","question"],review:["good","morning","study"],grammar:2,listening:1,reading:1,dictation:"She is my teacher.",quiz:["She is my teacher. 中 is 的意思是？",["是","有","去"],0,"be 动词 is 表示「是」。"]},
{day:4,title:"长短元音对比",letters:["L","M","N","O"],phonemes:["i","ɪ","æ","ɛ"],words:["answer","practice","remember","forget","understand","believe","decide","improve","develop","increase"],review:["help","important","always"],grammar:3,listening:2,reading:1,dictation:"Please drink some water.",quiz:["practice 的意思是？",["练习","忘记","回答"],0,"practice 是练习。"]},
{day:5,title:"齿间音与卷舌",letters:["P","Q","R","S"],phonemes:["θ","ð","r","l"],words:["reduce","environment","society","technology","education","experience","knowledge","opportunity","challenge","achieve"],review:["answer","practice","believe"],grammar:4,listening:2,reading:0,dictation:"He studies English at night.",quiz:["He studies 中 studies 为什么加 es？",["第三人称单数","过去式","复数"],0,"一般现在时第三人称单数动词加 s/es。"]},
{day:6,title:"双元音滑动",letters:["T","U","V","W"],phonemes:["e","aɪ","aʊ","ɔɪ"],words:["available","necessary","possible","common","recent","general","particular","consider","suggest","require"],review:["environment","education","knowledge"],grammar:5,listening:3,reading:1,dictation:"I watched a film yesterday.",quiz:["yesterday 提示用什么时态？",["一般过去时","一般现在时","将来时"],0,"yesterday 是过去时间，用过去式。"]},
{day:7,title:"一周复习与整合",letters:["X","Y","Z"],phonemes:["ə","ɚ","ŋ","ʃ"],words:["provide","support","effect","affect","benefit","advantage","culture","health","habit","effort"],review:["available","necessary","possible","apple","book","cat"],grammar:6,listening:3,reading:1,dictation:"Small steps make big changes.",quiz:["Do you like English? 属于什么句型？",["疑问句","否定句","感叹句"],0,"Do 开头是一般疑问句。"]},
];

// ---- 口语优先七天课（清单原文录入）----
// lines: who=other 由网站播放，who=me 是参考回答（角色练习时隐藏，先显示中文任务）
// variant: 换个说法（只换一个时间/物品/地点）；refs 为参考回答，允许多种自然回答，不判死
// words: 从当天对话里选的词，点词查发音/词性/意思/搭配
// phonTips: 关键句发音提示（美式音标/口型/例词），点开再看
// extra: 可选同场景四级听力/短阅读/翻译入口（listening/reading 为对应数组下标）
const DIALOGUES=[
{day:1,title:"上课没听清，请对方重复",scene:"上课前，老师刚说完上课时间，你没听清。",goal:"没听清时，礼貌地请对方再说一遍，并确认时间。",
lines:[
{who:"other",en:"Class starts at eight forty.",cn:"八点四十上课。"},
{who:"me",en:"Sorry, could you say that again?",cn:"不好意思，能再说一遍吗？"},
{who:"other",en:"Sure. Class starts at eight forty.",cn:"当然。八点四十上课。"},
{who:"me",en:"Eight forty. Got it, thanks!",cn:"八点四十。知道了，谢谢！"}],
qa:{q:"What time does class start?",qcn:"几点上课？",a:"At eight forty.",acn:"八点四十。"},
variant:{task:"这次对方说 Class starts at nine fifteen. 请先让对方重复，再回答几点上课。",
otherEn:"Class starts at nine fifteen.",otherCn:"九点十五上课。",
refs:["Sorry, could you say that again?","At nine fifteen."],refCn:"不好意思，能再说一遍吗？/ 九点十五。"},
pattern:"Could you 后面接动词原形，可以礼貌地请人帮忙。Could you speak more slowly? 是「你能说慢一点吗？」",
words:[
{w:"class",ipa:"/klæs/",pos:"n.",cn:"课；班级",col:"English class 英语课；in class 在课堂上"},
{w:"start",ipa:"/stɑːrt/",pos:"v.",cn:"开始",col:"class starts 上课；start at eight 八点开始"},
{w:"sorry",ipa:"/ˈsɑː.ri/",pos:"adj./感叹",cn:"不好意思；对不起",col:"I'm sorry. 对不起。"},
{w:"again",ipa:"/əˈɡen/",pos:"adv.",cn:"再一次",col:"say that again 再说一遍"},
{w:"sure",ipa:"/ʃʊr/",pos:"adv.",cn:"当然；好的",col:"Sure! 当然可以！"}],
phonTips:[
{en:"Sorry, could you say that again?",ipa:"/ˈsɑː.ri kʊd ju seɪ ðæt əˈɡen/",tip:"could you 连读接近「库久」；again 重音在第二音节，首音是弱读 /ə/。例词：about 的第一个音。"},
{en:"Eight forty. Got it, thanks!",ipa:"/eɪt ˈfɔːr.t̬i ɡɑːt ɪt θæŋks/",tip:"forty 中间的 t 在美式里读得像快速的 d（闪音）；thanks 开头 /θ/ 舌尖伸到齿间。例词：think。"}],
extra:{listening:1,reading:0,translateCn:"不好意思，能再说一遍吗？",translateEn:"Sorry, could you say that again?"}},
{day:2,title:"认识新同学，互相介绍",scene:"英语课上，旁边坐了一位新同学，她先跟你打招呼。",goal:"介绍自己的名字，并确认你们是不是同班。",
lines:[
{who:"other",en:"Hi, I'm Mia. Are you in my English class?",cn:"你好，我叫米娅。我们是同一个英语班的吗？"},
{who:"me",en:"Yes, I am. I'm Lin.",cn:"是的。我叫小林。"},
{who:"other",en:"Nice to meet you!",cn:"很高兴认识你！"},
{who:"me",en:"Nice to meet you, too!",cn:"我也很高兴认识你！"}],
variant:{task:"用自己的名字回答，再主动问对方是不是跟你同班。",
otherEn:"",otherCn:"",
refs:["Hi, I'm ___. Are you in my English class?"],refCn:"你好，我叫 ___。我们是同一个英语班的吗？（把 ___ 换成你的名字）"},
pattern:"对方问 Are you ...?，回答自己时可以说 Yes, I am. 或 No, I'm not.",
words:[
{w:"meet",ipa:"/miːt/",pos:"v.",cn:"遇见；认识",col:"nice to meet you 很高兴认识你"},
{w:"class",ipa:"/klæs/",pos:"n.",cn:"课；班级",col:"English class 英语班"},
{w:"name",ipa:"/neɪm/",pos:"n.",cn:"名字",col:"my name is … 我叫……"},
{w:"too",ipa:"/tuː/",pos:"adv.",cn:"也",col:"me too 我也是"}],
phonTips:[
{en:"Yes, I am. I'm Lin.",ipa:"/jes aɪ æm aɪm lɪn/",tip:"I'm 是 I am 的缩略，读 /aɪm/ 一个音节；回答 Yes, I am 时 am 不要缩略。"},
{en:"Nice to meet you, too!",ipa:"/naɪs tə miːt ju tuː/",tip:"nice to 里的 to 弱读成 /tə/；meet 的长音 /i/ 嘴角向两边拉。例词：see。"}],
extra:{listening:0,reading:0,translateCn:"很高兴认识你！",translateEn:"Nice to meet you!"}},
{day:3,title:"在校园里问路",scene:"你在校园里找不到图书馆，拦住一位同学问路。",goal:"问清图书馆在哪儿，并升调确认一遍。",
lines:[
{who:"me",en:"Excuse me, where's the library?",cn:"打扰一下，图书馆在哪儿？"},
{who:"other",en:"It's next to the gym.",cn:"在体育馆旁边。"},
{who:"me",en:"Next to the gym?",cn:"体育馆旁边？"},
{who:"other",en:"That's right.",cn:"对。"},
{who:"me",en:"Thanks!",cn:"谢谢！"}],
variant:{task:"改问食堂在哪儿。对方说 It's next to the library. 请用升调确认。",
otherEn:"It's next to the library.",otherCn:"在图书馆旁边。",
refs:["Where's the cafeteria?","Next to the library?"],refCn:"食堂在哪儿？/ 图书馆旁边？"},
pattern:"Where's 就是 Where is，后面接想找的地点。",
words:[
{w:"excuse",ipa:"/ɪkˈskjuːz/",pos:"v.",cn:"原谅；打扰（Excuse me）",col:"Excuse me, … 打扰一下，……"},
{w:"library",ipa:"/ˈlaɪ.brer.i/",pos:"n.",cn:"图书馆",col:"in the library 在图书馆"},
{w:"next",ipa:"/nekst/",pos:"adj./prep.",cn:"紧挨着的；旁边（next to）",col:"next to the gym 在体育馆旁边"},
{w:"gym",ipa:"/dʒɪm/",pos:"n.",cn:"体育馆；健身房",col:"go to the gym 去健身房"},
{w:"cafeteria",ipa:"/ˌkæf.əˈtɪr.i.ə/",pos:"n.",cn:"食堂；自助餐厅",col:"school cafeteria 学校食堂"}],
phonTips:[
{en:"Excuse me, where's the library?",ipa:"/ɪkˈskjuːz mi werz ðə ˈlaɪ.brer.i/",tip:"where's = where is，读 /werz/；library 三个音节，重音在第一音节，别读成四个音节。"},
{en:"Next to the gym?",ipa:"/nekst tə ðə dʒɪm/",tip:"确认时句末升调 ↗；next to 里的 to 弱读 /tə/。"}],
extra:{listening:1,reading:0,translateCn:"图书馆在哪儿？",translateEn:"Where's the library?"}},
{day:4,title:"买早餐，说明要打包",scene:"早上在早餐店，店员问你想来点什么。",goal:"点一份三明治，并说明要打包带走。",
lines:[
{who:"other",en:"What can I get you?",cn:"你想来点什么？"},
{who:"me",en:"Can I get a sandwich, please?",cn:"请给我一个三明治，好吗？"},
{who:"other",en:"For here or to go?",cn:"在这儿吃还是带走？"},
{who:"me",en:"To go, please.",cn:"请帮我打包。"}],
variant:{task:"这次点一杯热茶，在店里喝。",
otherEn:"For here or to go?",otherCn:"在这儿吃还是带走？",
refs:["Can I get a cup of hot tea, please?","For here, please."],refCn:"请给我一杯热茶，好吗？/ 在这儿喝，谢谢。"},
pattern:"点单时用 Can I get ...?，把想要的东西放在 get 后面。",
words:[
{w:"sandwich",ipa:"/ˈsæn.wɪtʃ/",pos:"n.",cn:"三明治",col:"a chicken sandwich 鸡肉三明治"},
{w:"get",ipa:"/ɡet/",pos:"v.",cn:"得到；点（餐）",col:"Can I get …? 请给我……"},
{w:"cup",ipa:"/kʌp/",pos:"n.",cn:"杯子；一杯",col:"a cup of tea 一杯茶"},
{w:"hot",ipa:"/hɑːt/",pos:"adj.",cn:"热的",col:"hot tea 热茶"},
{w:"tea",ipa:"/tiː/",pos:"n.",cn:"茶",col:"drink tea 喝茶"}],
phonTips:[
{en:"Can I get a sandwich, please?",ipa:"/kən aɪ ɡet ə ˈsæn.wɪtʃ pliz/",tip:"can 在句中常弱读 /kən/；sandwich 重音在第一音节，d 基本不发音。"},
{en:"To go, please.",ipa:"/tə ɡoʊ pliz/",tip:"to 弱读 /tə/；for here 是「在这儿吃」，to go 是「打包带走」，成对记。"}],
extra:{listening:2,reading:0,translateCn:"请给我一杯热茶。",translateEn:"Can I get a cup of hot tea, please?"}},
{day:5,title:"有兼职，和同学另约时间",scene:"同学约你今晚六点见面，可你五点到八点要兼职上班。",goal:"说明自己没空的原因，并接受另约的时间。",
lines:[
{who:"other",en:"Are you free at six tonight?",cn:"你今晚六点有空吗？"},
{who:"me",en:"Sorry, I work from five to eight.",cn:"不好意思，我五点到八点要上班。"},
{who:"other",en:"How about tomorrow morning?",cn:"明天早上呢？"},
{who:"me",en:"That works for me.",cn:"我可以。"}],
variant:{task:"明早也没空，主动提议改到下午两点。",
otherEn:"How about tomorrow morning?",otherCn:"明天早上呢？",
refs:["How about two tomorrow afternoon?"],refCn:"明天下午两点怎么样？（也可以说 Sorry, I'm busy tomorrow morning. How about two in the afternoon?）"},
pattern:"How about 加时间，就能问对方换到这个时间行不行。",
words:[
{w:"free",ipa:"/friː/",pos:"adj.",cn:"有空的；免费的",col:"Are you free? 你有空吗？"},
{w:"tonight",ipa:"/təˈnaɪt/",pos:"adv./n.",cn:"今晚",col:"at six tonight 今晚六点"},
{w:"work",ipa:"/wɝːk/",pos:"v./n.",cn:"工作；上班",col:"work from five to eight 五点到八点上班"},
{w:"tomorrow",ipa:"/təˈmɑːr.oʊ/",pos:"adv./n.",cn:"明天",col:"tomorrow morning 明天早上"},
{w:"morning",ipa:"/ˈmɔːr.nɪŋ/",pos:"n.",cn:"早上",col:"in the morning 在早上"}],
phonTips:[
{en:"Sorry, I work from five to eight.",ipa:"/ˈsɑː.ri aɪ wɝːk frəm faɪv tə eɪt/",tip:"from…to… 都弱读（/frəm/、/tə/）；work 的元音 /ɝː/ 舌头卷起，例词 bird。"},
{en:"That works for me.",ipa:"/ðæt wɝːks fər mi/",tip:"works for me 是固定说法「对我行得通」；for 弱读 /fər/。"}],
extra:{listening:1,reading:1,translateCn:"明天早上怎么样？",translateEn:"How about tomorrow morning?"}},
{day:6,title:"健身房里轮流用器械",scene:"健身房里你想用一台器械，旁边有人正在用。",goal:"礼貌地问对方是否在用，并排上队。",
lines:[
{who:"me",en:"Are you using this?",cn:"你在用这台器械吗？"},
{who:"other",en:"Yes, I have one set left.",cn:"对，我还剩一组。"},
{who:"me",en:"Can I go next?",cn:"我能下一个用吗？"},
{who:"other",en:"Sure!",cn:"当然可以！"}],
variant:{task:"交换角色。别人问 Are you using this? 你还剩两组，告诉对方。",
otherEn:"Are you using this?",otherCn:"你在用这台器械吗？",
refs:["Yes, I have two sets left."],refCn:"对，我还剩两组。"},
pattern:"剩一组用 one set left，剩两组用 two sets left。",
words:[
{w:"using",ipa:"/ˈjuː.zɪŋ/",pos:"v.",cn:"正在使用（use 的 -ing）",col:"Are you using this? 你在用这个吗？"},
{w:"set",ipa:"/set/",pos:"n.",cn:"一组（健身）",col:"one set left 还剩一组"},
{w:"left",ipa:"/left/",pos:"adj.",cn:"剩下的",col:"two sets left 还剩两组"},
{w:"next",ipa:"/nekst/",pos:"adv.",cn:"下一个；接下来",col:"go next 下一个用"}],
phonTips:[
{en:"Are you using this?",ipa:"/ɑːr ju ˈjuː.zɪŋ ðɪs/",tip:"using 开头是 /j/（像「优」）；this 开头 /ð/ 舌尖轻咬齿间、声带振动，例词 the。"},
{en:"Can I go next?",ipa:"/kən aɪ ɡoʊ nekst/",tip:"can 弱读 /kən/；next 结尾 /kst/ 三个辅音连着读，别加元音。"}],
extra:{listening:0,reading:1,translateCn:"我能下一个用吗？",translateEn:"Can I go next?"}},
{day:7,title:"和同学约去海边，确认集合地点和时间",scene:"同学约你明天去海边，你要确认在哪儿见、几点见。",goal:"确认集合地点和时间，没听清时请对方重复，最后道别。",
lines:[
{who:"other",en:"Let's go to the beach tomorrow.",cn:"明天一起去海边吧。"},
{who:"me",en:"Sounds good! Where should we meet?",cn:"好呀！我们在哪儿见？"},
{who:"other",en:"At the bus stop at nine fifteen.",cn:"九点十五在公交站见。"},
{who:"me",en:"Sorry, could you say that again?",cn:"不好意思，能再说一遍吗？"},
{who:"other",en:"Sure. At the bus stop at nine fifteen.",cn:"好。九点十五在公交站见。"},
{who:"me",en:"Nine fifteen at the bus stop. See you then!",cn:"九点十五，公交站。到时见！"}],
variant:{task:"独立挑战：隐藏英文。网站另播 Let's meet outside the library at ten. 请你先请求重复，听完再确认时间、地点并道别。",
otherEn:"Let's meet outside the library at ten.",otherCn:"十点在图书馆外面见。（挑战时先只听，不看中文）",
refs:["Sorry, could you say that again?","Ten o'clock outside the library. See you then!"],
refCn:"不好意思，能再说一遍吗？/ 十点，图书馆外面。到时见！"},
pattern:"Where should we meet? 问在哪儿见，把 Where 换成 When 就能问什么时候见。",
words:[
{w:"beach",ipa:"/biːtʃ/",pos:"n.",cn:"海滩",col:"go to the beach 去海边"},
{w:"meet",ipa:"/miːt/",pos:"v.",cn:"见面；集合",col:"Where should we meet? 我们在哪儿见？"},
{w:"bus",ipa:"/bʌs/",pos:"n.",cn:"公交车",col:"bus stop 公交站"},
{w:"stop",ipa:"/stɑːp/",pos:"n./v.",cn:"车站；停下",col:"at the bus stop 在公交站"},
{w:"outside",ipa:"/ˌaʊtˈsaɪd/",pos:"prep./adv.",cn:"在……外面",col:"outside the library 在图书馆外面"}],
phonTips:[
{en:"Sounds good! Where should we meet?",ipa:"/saʊndz ɡʊd wer ʃʊd wi miːt/",tip:"should 弱读 /ʃəd/ 也可以；meet 长音 /i/，和 sit 的短音 /ɪ/ 分开。"},
{en:"Nine fifteen at the bus stop. See you then!",ipa:"/naɪn ˈfɪfˈtin æt ðə bʌs stɑːp si ju ðen/",tip:"fifteen 重音在后面（fif-TEEN），和 fifty 区分；then 开头 /ð/ 声带振动。"}],
extra:{listening:3,reading:1,translateCn:"我们在哪儿见？",translateEn:"Where should we meet?"}}
];
