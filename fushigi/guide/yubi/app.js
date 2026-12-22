"use strict";
/* =====================================================================
   数据区 —— 攻略内容后续填进 DATA 即可，页面自动渲染
   ===================================================================== */
const DATA = {
  game: {
    title: "絶対迷宮 秘密のおやゆび姫",
    cn: "绝对迷宫 秘密的拇指公主",
    developer: "花梨エンターテイメント（Karin Entertainment）",
    platform: "PlayStation Vita",
    release: "2015 年 7 月 30 日",
    price: "通常版 5800 円 / 初回豪華版 7800 円 / 下载版 5300 円",
    genre: "女性向冒险游戏（乙女游戏）",
    cero: "C（15 岁以上）",
    official: "https://oyayubi.labyrinth-of.net/"
  },
  intro: "住在小村庄里活力十足的少女「拇指公主」，某天身体缩小到只有拇指般大小。村庄遭到袭击后，她与卖火柴的男孩一同踏上旅程。途中相遇的「小小的存在」——妖精、花、茶杯、点心……都会被她吸引而求婚。这是一部在童话世界与现实交错的迷宫中，揭开身世之谜的黑暗童话冒险。",
  systems: [
    { name: "求婚系统（プロポーズシステム）", icon: "💍",
      desc: "拇指公主拥有「小小的公主」的资质，旅途中遇到的小小存在（妖精、花、茶杯、点心等）会被她吸引并求婚。求婚场景全部共 30 种。虽然公主都会礼貌地拒绝，但每个场景都各有趣味，值得收集。" },
    { name: "月亮的眷顾（お月様のはからい）", icon: "🌙",
      desc: "序盘回答织月明的问题即可调整内容：缓和女孩子之间的恋爱表现、回避过度流血表现。不适合此类表现的玩家可以放心游玩。注意：该设置会影响 CG 与场景回忆的回收率。" },
    { name: "时限式选项（時限式選択肢）", icon: "⏱",
      desc: "游戏中的选项有时限！表盘转完一圈前不做出选择就会 TIME OVER。犹豫会错过机会，选错也可能影响好感——本站各路线攻略会标注时限选项的正确答案。" },
    { name: "语音收藏（ボイスセーブ）", icon: "🎙",
      desc: "可以把喜欢的角色语音登录收藏、随时回放，还能组合不同角色的语音让它们「对话」。" },
    { name: "道具收集（アイテム収集）", icon: "🎒",
      desc: "章末有时会获得道具。持有特定道具可能改变剧情走向！获得过的道具可以在道具图鉴中查看，配合旅途回忆一起 aiming 全收集。" },
    { name: "奖杯（トロフィー）", icon: "🏆",
      desc: "达成特定条件即可获得 PSV 奖杯，其中有获取条件相当苛刻的存在，是全收集党的最终挑战。" }
  ],
  locations: [
    { name: "拇指公主的村庄", desc: "故事开始的地方，被黑骑士率领的军队袭击后化为旅途的起点。" },
    { name: "温泉街 谢兰（シェラン）", desc: "举办「鸟人竞赛（バードマン・コンテスト）」的温泉街，优胜者可获传说的剑·巴尔蒙克。" },
    { name: "龙之谷", desc: "由龙骑士守护的山谷。" },
    { name: "冰公主的城堡", desc: "广袤城堡中孤独度日的冰之公主的居所。" },
    { name: "欧登塞王国（オーデンセ王国）", desc: "被堕落国王以绝对力量支配的王国，旅途的终点。" }
  ],
  /* ---- 角色 ----
     kind: "heroine"=主角 / "routable"=可攻略 / "npc"=配角（本作全员皆可攻略）
     route: 对应路线页 id */
  characters: [
    { name: "拇指公主", jp: "おやゆび姫", cv: "吉岡麻耶", kind: "heroine", color: "#e0b0c8",
      desc: "本作主角。住在小村庄里活力十足的少女，某天身体缩小到只有拇指般大小。拥有让「小小的存在」向她求婚的特殊资质，身世藏着巨大的秘密。" },
    { name: "卖火柴的男孩", jp: "マッチ売り", cv: "山谷祥生", kind: "routable", route: "match", color: "#e0a24e",
      desc: "住在拇指公主家隔壁的少年，以卖火柴维持生计。村庄被袭后与公主一同踏上旅程，是主线最重要的同伴。" },
    { name: "猎人", jp: "狩人", cv: "小野友樹", kind: "routable", route: "hunter", color: "#8aa96a",
      desc: "本不想与他人有太多牵扯，却受到风的引导加入拇指公主一行人。独来独往的实干家。" },
    { name: "冰公主", jp: "氷姫", cv: "高橋花林", kind: "routable", route: "ice", color: "#7ab8e0",
      desc: "不管碰到什么都会结冰，只能孤独地住在宽广的城堡中。冷淡的外表下，其实有着讨厌寂寞的一面。" },
    { name: "龙骑士", jp: "竜騎士", cv: "飯田利信", kind: "routable", route: "dragon", color: "#6ec2a0",
      desc: "守护龙之谷的龙骑士。个性有点不知变通，是一名充满正义感又可靠的青年。" },
    { name: "人鱼公主", jp: "人魚姫", cv: "髙橋ミナミ", kind: "routable", route: "mermaid", color: "#8fb8dd",
      desc: "个性温柔的人鱼少女。想见识外面的世界、也想帮助拇指公主，于是成为同伴。" },
    { name: "花之王子", jp: "花の王子／ルピアン", cv: "小野賢章", kind: "routable", route: "lupian", color: "#c98ad0",
      desc: "在拇指公主遇到危险时现身的神秘王子，用腰间的剑和花的魔法战斗。他的出身与拇指公主有重大的关联——两人同为由魔法师创造的「魔法种子」所生，他是试作品，而公主是成功的作品。" },
    { name: "丑小鸭", jp: "みにくいアヒルの子", cv: "柿原徹也", kind: "routable", route: "duckling", color: "#a8a0b8",
      desc: "从某个城堡逃出来的灰色雏鸟，成为拇指公主的从者兼「紧急口粮」。超级喜欢女孩子，会连珠炮似地大谈黄色笑话。能够变身为另一个姿态——白鸟骑士。" },
    { name: "白鸟骑士", jp: "白鳥のナイト／アルビレオ", cv: "柿原徹也", kind: "routable", route: "swan", color: "#dcd2e8",
      desc: "飒爽地出现在拇指公主面前、拥有白色美丽羽翼的青年。其实是丑小鸭变身的姿态。自称「很帅的从者」，轻浮而绅士，但剑术确实可靠。" },
    { name: "燕骑士", jp: "ツバメの騎士／ジークヴァルト", cv: "桐本琢也", kind: "routable", route: "siegwald", color: "#7e9cc8",
      desc: "热爱春天的燕子活了百年，身上的魔力使他化为 人形。曾向尚未黑化的国王发誓效忠，为主而生。谈吐温柔的青年，剑术为王国第一。" },
    { name: "黑骑士", jp: "黒騎士", cv: "桐本琢也", kind: "routable", route: "blackknight", color: "#5c5470",
      desc: "国王忠实的部下，率军袭击了拇指公主的家乡。性情冷酷，就算是自己的部下也能轻易斩杀。" },
    { name: "裸之国王", jp: "裸の王様", cv: "黒田崇矢", kind: "routable", route: "king", color: "#c26a4e",
      desc: "曾经温柔爱国的国王得到黑暗的力量后性情大变，妄想用绝对的力量将世界沉入黑暗。他盯上拇指公主的目的——是吃掉她以获得她身上无尽的魔力。" }
  ],
  /* ---- 攻略路线 ----
     每条路线分 common（共通线要点）/ chapters（章节流程）/ choices（关键选项）/ endings（结局），
  */
  routes: [
    { id:"match",    name:"卖火柴的男孩", cv:"山谷祥生", color:"#e0a24e" },
    { id:"hunter",   name:"猎人",         cv:"小野友樹", color:"#8aa96a" },
    { id:"ice",      name:"冰公主",         cv:"高橋花林", color:"#7ab8e0" },
    { id:"dragon",   name:"龙骑士",       cv:"飯田利信", color:"#6ec2a0" },
    { id:"mermaid",  name:"人鱼公主",     cv:"髙橋ミナミ", color:"#8fb8dd" },
    { id:"lupian",   name:"花之王子",     cv:"小野賢章", color:"#c98ad0" },
    { id:"duckling", name:"丑小鸭",       cv:"柿原徹也", color:"#a8a0b8" },
    { id:"swan",     name:"白鸟骑士",     cv:"柿原徹也", color:"#dcd2e8" },
    { id:"siegwald", name:"燕骑士",       cv:"桐本琢也", color:"#7e9cc8" },
    { id:"blackknight", name:"黑骑士",    cv:"桐本琢也", color:"#5c5470" },
    { id:"king",     name:"裸之国王",     cv:"黒田崇矢", color:"#c26a4e" }
  ],
  endings: [
  ],
  items: [
    /* 示例结构：{ chapter:"第一章", name:"道具名", effect:"效果说明" } */
  ],
  trophies: [
    /* 示例结构：{ name:"奖杯名", grade:"金", cond:"获取条件" } */
  ],
};

/* ---- 角色头像（base64 内嵌，build_avatars.py 生成注入） ---- */
const BANNERS = /*__BANNERS__*/{match:"assets/banners/match.jpg",hunter:"assets/banners/hunter.jpg",ice:"assets/banners/ice.jpg",dragon:"assets/banners/dragon.jpg",mermaid:"assets/banners/mermaid.jpg",lupian:"assets/banners/lupian.jpg",duckling:"assets/banners/duckling.jpg",blackknight:"assets/banners/blackknight.jpg",king:"assets/banners/king.jpg",swan:"assets/banners/swan.jpg",siegwald:"assets/banners/siegwald.jpg"};
const AVATARS = /*__AVATARS__*/{match:"assets/avatars/match.png",hunter:"assets/avatars/hunter.png",ice:"assets/avatars/ice.png",dragon:"assets/avatars/dragon.png",mermaid:"assets/avatars/mermaid.png",lupian:"assets/avatars/lupian.png",duckling:"assets/avatars/duckling.png",siegwald:"assets/avatars/siegwald.png",blackknight:"assets/avatars/blackknight.png",swan:"assets/avatars/swan.png",moon:"assets/avatars/moon.png",king:"assets/avatars/king.png",heroine:"assets/avatars/heroine.png"};

/* ---- 全路线攻略数据（由 gen_routes.py 从攻略原文生成并注入） ---- */
const ROUTE_DATA = /*__ROUTE_DATA__*/{"routes":[{"id":"match","name":"卖火柴的男孩","jp":"マッチ売り／ラース","cv":"山谷祥生","color":"#e0a24e","unlock":"2 周目起可攻略","notes":"1 周目不会出现「私の家に寄っても？」选项，因此 1 周目会自动进入 SAD END。SAVE1 之后与花之王子线共用流程。","chapters":[{"text":"郁金香","jp":"チューリップ"},{"text":"相信！","jp":"信じる！"},{"text":"一起去寻找命运的王子殿下吧！","jp":"一緒に運命の王子様を探しに行きましょう！"},{"text":"和小丑去马戏团","jp":"ピエロとサーカスへ行く"},{"text":"轻巧的小刀","jp":"身軽なナイフ"},{"text":"让旅途快乐的伙伴","jp":"旅を楽しくしてくれる友"},{"text":"走左边平缓的路","jp":"左の緩やかな道を行く"},{"text":"木筏","jp":"イカダ"},{"text":"与魔王战斗","jp":"魔王と戦う"},{"text":"自己的血泊中","jp":"自分の血だまりの中"},{"text":"心宿之尾","jp":"アンタレスの尾"},{"text":"绅士而礼貌的那位","jp":"紳士的で丁寧な方"},{"text":"野猪","jp":"イノシシ"},{"text":"自己走过去","jp":"自分で歩いていく"},{"text":"谁？","jp":"誰？"},{"text":"向前前进","jp":"前へ進む"},{"text":"走左边","jp":"左に行く"},{"text":"荆棘","jp":"野茨"},{"text":"向前前进","jp":"前へ進む"},{"text":"走右边","jp":"右に行く"},{"text":"张着蜘蛛网的路","jp":"クモの巣が張っている道"},{"text":"我是花之妖精","jp":"私は花の妖精よ"},{"text":"安静地听曲子","jp":"静かに曲を聴く"},{"text":"冲到卖火柴男孩面前","jp":"マッチ売りの前に飛び出す"},{"text":"蝙蝠","jp":"コウモリ"},{"text":"早有觉悟","jp":"覚悟がある"},{"text":"许恩村为什么会遭到袭击？","jp":"ヒュン村はなぜ襲われたのか"},{"text":"变成人类大小的方法","jp":"人間の大きさになる方法"},{"text":"轻浮的雏鸟","jp":"いやらしそうな雛ね"},{"text":"是来讨伐你的","jp":"貴方を退治しに来たの"},{"text":"黑猫","jp":"黒猫"},{"text":"卖火柴的男孩……！！","jp":"マッチ売り"},{"text":"靠近","jp":"近付く"},{"text":"非常感兴趣","jp":"とても興味がある"},{"text":"请多指教！","jp":"よろしくお願いします！"},{"text":"…………"},{"text":"横向走廊","jp":"横に続く廊下"},{"text":"海天使","jp":"クリオネ"},{"text":"老老实实听从士兵","jp":"大人しく兵士に従う"},{"text":"关于「雾花之露」","jp":"“霧花の雫”について"},{"text":"想要我命的人","jp":"私を狙う者の正体"},{"text":"但我……","jp":"私は……"},{"text":"向鸭子先生搭话","jp":"アヒルさんに声をかける"},{"text":"卖火柴的男孩……！！","jp":"マッチ売り"},{"text":"卖火柴的男孩……！！","jp":"マッチ売り"},{"text":"咏唱温暖咒文","jp":"温もりの呪文を唱える"},{"text":"那火柴最好还是不要拿走","jp":"そのマッチは持っていかないほうがいい"},{"info":true,"tag":"SAVE","text":"在此存档　SAVE1"},{"text":"要来我家坐坐吗？","jp":"私の家に寄っても？"},{"info":true,"tag":"说明","text":"从此处开始与花之王子线共用存档（マッチ売り・花の王子共通SAVE）"},{"text":"给卖火柴男孩治愈咒文","jp":"マッチ売りへ癒しの呪文"},{"text":"花之王子","jp":"花の王子"},{"text":"「要怎么变成大鸭子先生？」","jp":"「大人のアヒルさんになるには？」"},{"info":true,"tag":"SAVE","text":"在此存档　SAVE2"},{"info":true,"tag":"GOOD END","text":"分歧：右门 → 搭话 → 不服从国王"},{"info":true,"tag":"BAD END","text":"（SAVE2 重开）分歧：左门"},{"info":true,"tag":"SAD END","text":"（SAVE1 重开）分歧：你拿着什么呢？"}],"endings":[{"type":"good","name":"GOOD END","cond":"右门 → 搭话 → 不服从国王"},{"type":"bad","name":"BAD END","cond":"（SAVE2 重开）左门"},{"type":"sad","name":"SAD END","cond":"（SAVE1 重开）你拿着什么呢？。1 周目不出现「私の家に寄っても？」选项，自动进入 SAD END"}]},{"id":"hunter","name":"猎人","jp":"狩人／リューン","cv":"小野友樹","color":"#8aa96a","unlock":"1 周目起可攻略","notes":"「アヒルさんに声をかける」选项仅 2 周目以后出现，1 周目请忽略该步。","chapters":[{"text":"瓢虫","jp":"テントウムシ"},{"text":"相信！","jp":"信じる！"},{"text":"一起去寻找命运的王子殿下吧！","jp":"一緒に運命の王子様を探しに行きましょう！"},{"text":"直接回旅店","jp":"まっすぐ宿へ戻る"},{"text":"能远程瞄准的弓箭","jp":"遠くから狙える弓矢"},{"text":"治愈心灵的人","jp":"心を癒してくれる人"},{"text":"走左边平缓的路","jp":"左の緩やかな道をいく"},{"text":"货船","jp":"貨物船"},{"text":"与魔王战斗","jp":"魔王と戦う"},{"text":"自己的血泊中","jp":"自分の血だまりの中"},{"text":"角宿之瞳","jp":"スピカの瞳"},{"text":"绅士而礼貌的那位","jp":"紳士的で丁寧な方"},{"text":"猫……？"},{"text":"坐在青蛙先生的背上","jp":"カエルさんの背中に乗る"},{"text":"蜜蜂","jp":"ミツバチ"},{"text":"向前前进","jp":"前へ進む"},{"text":"走左边","jp":"左へ行く"},{"text":"……光？"},{"text":"向前前进","jp":"前へ進む"},{"text":"走右边","jp":"右へ行く"},{"text":"张着蜘蛛网的路","jp":"クモの巣が張っている道"},{"text":"我是人类","jp":"私は人間よ"},{"text":"和吕恩搭话","jp":"リューンに話かける"},{"text":"相信卖火柴男孩而留下","jp":"マッチ売りを信じて留まる"},{"text":"总觉得害怕","jp":"なんだか怖い"},{"text":"变成人类大小的方法","jp":"人間の大きさになる方法"},{"text":"许恩村为什么会遭到袭击？","jp":"ヒュン村はなぜ襲われたのか"},{"text":"薰衣草","jp":"ラベンダー"},{"text":"凶暴的雏鸟呢","jp":"凶暴そうな雛ね"},{"text":"光苔","jp":"ヒカリゴケ"},{"text":"想和你说话","jp":"貴方と話したいの"},{"text":"吕恩……！","jp":"リューン"},{"text":"狗尾草","jp":"猫じゃらし"},{"text":"不能离开队伍","jp":"列を離れる訳にはいかない"},{"text":"不、可是果然…………","jp":"いえ、でもやっぱり……"},{"text":"……波？"},{"text":"不能想不开","jp":"身投げはいけない"},{"text":"笔直延伸的走廊","jp":"まっすぐ伸びる廊下"},{"text":"鲷鱼","jp":"タイ"},{"text":"老老实实听从士兵","jp":"大人しく兵士に従う"},{"text":"关于「雾花之露」","jp":"“霧花の雫”について"},{"text":"想要我命的人","jp":"私を狙う者の正体"},{"text":"但我……","jp":"私は……"},{"text":"向鸭子先生搭话（仅 2 周目以后出现）","jp":"アヒルさんに声をかける"},{"text":"吕恩……！","jp":"リューン"},{"text":"吕恩……！","jp":"リューン"},{"text":"咏唱温暖咒文","jp":"温もりの呪文を唱える"},{"text":"非常感兴趣","jp":"とても興味がある"},{"info":true,"tag":"SAVE","text":"在此存档　SAVE1"},{"info":true,"tag":"GOOD END","text":"分歧：说服士兵们 → 有你陪着就不怕 → 咏唱咒文"},{"info":true,"tag":"SAD END","text":"（SAVE1 重开）分歧：默默守护 → 旅途中常有的事 → 抵抗加尔谢"}],"endings":[{"type":"good","name":"GOOD END","cond":"说服士兵们 → 有你陪着就不怕 → 咏唱咒文"},{"type":"sad","name":"SAD END","cond":"（SAVE1 重开）默默守护 → 旅途中常有的事 → 抵抗加尔谢"}]},{"id":"ice","name":"冰公主","jp":"氷姫／スヴィア","cv":"高橋花林","color":"#7ab8e0","unlock":"1 周目起可攻略","notes":"","chapters":[{"text":"茶杯","jp":"ティーカップ"},{"text":"相信！","jp":"信じる！"},{"text":"我来成为你命运的王子殿下吧！","jp":"私が運命の王子様になってあげる！！"},{"text":"和小丑去马戏团","jp":"ピエロとサーカスに行く"},{"text":"护身铠甲","jp":"身を守る鎧"},{"text":"让人忍不住想帮助的人","jp":"つい助けてあげたくなる人"},{"text":"走左边平缓的路","jp":"左の緩やかな道をいく"},{"text":"豪华客船","jp":"豪華客船"},{"text":"与魔王战斗","jp":"魔王と戦う"},{"text":"漂亮的床上","jp":"綺麗なベッドの上"},{"text":"雷普斯之耳","jp":"レプスの耳"},{"text":"火柴盒","jp":"マッチ箱"},{"text":"强势引导的那位","jp":"グイグイリードする方"},{"text":"坐在青蛙先生的背上","jp":"カエルさんの背中に乗る"},{"text":"小鸟","jp":"小鳥"},{"text":"向前前进","jp":"前へ進む"},{"text":"走左边","jp":"左に行く"},{"text":"娃娃","jp":"お人形"},{"text":"向前前进","jp":"前へ進む"},{"text":"继续笔直前进","jp":"さらに真っ直ぐ進む"},{"text":"兔子","jp":"ウサギ"},{"text":"向前前进","jp":"前へ進む"},{"text":"走右边","jp":"右に行く"},{"text":"险峻的路","jp":"険しそうな道"},{"text":"普里姆？","jp":"プリムラ？"},{"text":"我是魔女的化身","jp":"私は魔女の化身よ"},{"text":"安静地听曲子","jp":"静かに曲を聴く"},{"text":"相信卖火柴男孩而留下","jp":"マッチ売りを信じて留まる"},{"text":"两匹狼","jp":"二匹の狼"},{"text":"早有觉悟","jp":"覚悟がある"},{"text":"变成人类大小的方法","jp":"人間の大きさになる方法"},{"text":"许恩村为什么会遭到袭击？","jp":"ヒュン村はなぜ襲われたのか"},{"text":"凶暴的雏鸟呢","jp":"凶暴そうな雛ね"},{"text":"玛格丽特","jp":"マーガレット"},{"text":"想和你说话","jp":"貴方と話したいの"},{"text":"话说回来你是男？　还是女？","jp":"それより貴方は男？　それとも女？"},{"text":"不、可是果然…………","jp":"いえ、でもやっぱり……"},{"text":"你好","jp":"こんにちは"},{"text":"笔直延伸的走廊","jp":"まっすぐ伸びる廊下"},{"text":"小丑鱼","jp":"クマノミ"},{"text":"呼喊人鱼姬","jp":"人魚姫に呼びかける"},{"text":"关于「雾花之露」","jp":"“霧花の雫”について"},{"text":"想要我命的人","jp":"私を狙う者の正体"},{"text":"但我……","jp":"私は……"},{"text":"抚摸鸭子先生","jp":"アヒルさんをなでてあげる"},{"info":true,"tag":"说明","text":"此处存档——「氷姫・人魚姫共通SAVE」"},{"text":"其他伙伴","jp":"他の仲間"},{"text":"冰公主……","jp":"氷姫"},{"text":"其他男性","jp":"他の男性"},{"text":"没有在意的男性","jp":"気になる男性はいない"},{"text":"是冰公主吧","jp":"氷姫だと思う"},{"text":"咏唱温暖咒文","jp":"温もりの呪文を唱える"},{"text":"原来是妖精小姐？","jp":"妖精さんだったの？"},{"info":true,"tag":"SAVE","text":"在此存档　SAVE1"},{"info":true,"tag":"GOOD END","text":"分歧：担心格尔达"},{"info":true,"tag":"SAD END","text":"（SAVE1 重开）分歧：帮助冰公主"},{"info":true,"tag":"说明","text":"差分回收：从「アヒル・竜騎士・黒騎士共通SAVE」重开，按同样选项走到「ゲルダの心配をする」再进 GOOD END，可回收差分 CG。"}],"endings":[{"type":"good","name":"GOOD END","cond":"担心格尔达"},{"type":"sad","name":"SAD END","cond":"（SAVE1 重开）帮助冰公主"}]},{"id":"dragon","name":"龙骑士","jp":"竜騎士／シリウス","cv":"飯田利信","color":"#6ec2a0","unlock":"1 周目起可攻略","notes":"","chapters":[{"text":"艾布尔丝琪亚（花妖精）","jp":"エーブルスキア"},{"text":"相信！","jp":"信じる！"},{"text":"一起去寻找命运的王子殿下吧！","jp":"一緒に運命の王子様を探しに行きましょう"},{"text":"和小丑去马戏团","jp":"ピエロとサーカスに行く"},{"text":"气派的剑","jp":"立派な剣"},{"text":"可靠的剑士","jp":"頼もしい剣士"},{"text":"走右边险峻的路","jp":"右の険しい道を行く"},{"text":"木筏","jp":"イカダ"},{"text":"成为魔王的同伴","jp":"魔王の仲間になる"},{"text":"自己的血泊中","jp":"自分の血だまりの中"},{"text":"角宿之瞳","jp":"スピカの瞳"},{"text":"火柴盒","jp":"マッチ箱"},{"text":"绅士而礼貌的那位","jp":"紳士的で丁寧な方"},{"text":"猫……？"},{"text":"自己走过去","jp":"自分で歩いて行く"},{"text":"蜜蜂","jp":"ミツバチ"},{"text":"向前前进","jp":"前へ進む"},{"text":"走左边","jp":"左に行く"},{"text":"……光？"},{"text":"向前前进","jp":"前へ進む"},{"text":"走右边","jp":"右に行く"},{"info":true,"tag":"SAVE","text":"在此存档　SAVE1"},{"text":"张着蜘蛛网的路","jp":"クモの巣が張っている道"},{"text":"我是魔女的化身","jp":"私は魔女の化身よ"},{"text":"安静地听曲子","jp":"静かに曲を聴く"},{"text":"相信卖火柴男孩而留下","jp":"マッチ売りを信じて留まる"},{"text":"早有觉悟","jp":"覚悟がある"},{"text":"变成人类大小的方法","jp":"人間の大きさになる方法"},{"text":"许恩村为什么会遭到袭击？","jp":"ヒュン村はなぜ襲われたのか"},{"text":"薰衣草","jp":"ラベンダー"},{"text":"可爱的雏鸟呢","jp":"可愛らしい雛ね"},{"text":"光苔","jp":"ヒカリゴケ"},{"text":"想和你说话","jp":"貴方と話したいの"},{"text":"鸭子先生……？","jp":"アヒルさん"},{"text":"狗尾草","jp":"猫じゃらし"},{"text":"不能离开队伍","jp":"列を離れる訳にはいかない"},{"text":"不、可是果然…………","jp":"いえ、でもやっぱり……"},{"text":"……波？"},{"text":"你好","jp":"こんにちは"},{"text":"横向走廊","jp":"横に続く廊下"},{"text":"鲷鱼","jp":"タイ"},{"text":"呼喊人鱼姬","jp":"人魚姫に呼びかける"},{"text":"关于「雾花之露」","jp":"“霧花の雫”について"},{"text":"想要我命的人","jp":"私を狙う者の正体"},{"text":"但我……","jp":"私は……"},{"text":"抚摸鸭子先生","jp":"アヒルさんをなでてあげる"},{"info":true,"tag":"说明","text":"此处存档——「アヒル・竜騎士・黒騎士共通SAVE」（人鱼公主、冰公主路线的差分回收也会用到它）"},{"text":"卖火柴的男孩……！！","jp":"マッチ売り"},{"text":"其他男性","jp":"他の男性"},{"text":"龙骑士","jp":"竜騎士"},{"text":"搭话","jp":"声をかける"},{"text":"咏唱温暖咒文","jp":"温もりの呪文を唱える"},{"text":"…………"},{"text":"你拿着什么呢？","jp":"何を持っているの？"},{"text":"制止","jp":"制止する"},{"text":"相信眼前的龙骑士","jp":"目の前の竜騎士さんを信じる"},{"info":true,"tag":"SAVE","text":"在此存档　SAVE2"},{"info":true,"tag":"GOOD END","text":"分歧：向前前进"},{"info":true,"tag":"SAD END","text":"（SAVE2 重开）分歧：回头"}],"endings":[{"type":"good","name":"GOOD END","cond":"向前前进"},{"type":"sad","name":"SAD END","cond":"（SAVE2 重开）回头"}]},{"id":"mermaid","name":"人鱼公主","jp":"人魚姫／エーシェル","cv":"髙橋ミナミ","color":"#8fb8dd","unlock":"1 周目起可攻略","notes":"","chapters":[{"text":"茶杯","jp":"ティーカップ"},{"text":"相信！","jp":"信じる！"},{"text":"我来成为你命运的王子殿下吧！","jp":"私が運命の王子様になってあげる！！"},{"text":"和小丑去马戏团","jp":"ピエロとサーカスに行く"},{"text":"护身铠甲","jp":"身を守る鎧"},{"text":"让人忍不住想帮助的人","jp":"つい助けてあげたくなる人"},{"text":"走左边平缓的路","jp":"左の緩やかな道をいく"},{"text":"豪华客船","jp":"豪華客船"},{"text":"与魔王战斗","jp":"魔王と戦う"},{"text":"漂亮的床上","jp":"綺麗なベッドの上"},{"text":"雷普斯之耳","jp":"レプスの耳"},{"text":"火柴盒","jp":"マッチ箱"},{"text":"强势引导的那位","jp":"グイグイリードする方"},{"text":"坐在青蛙先生的背上","jp":"カエルさんの背中に乗る"},{"text":"小鸟","jp":"小鳥"},{"text":"向前前进","jp":"前へ進む"},{"text":"走左边","jp":"左に行く"},{"text":"娃娃","jp":"お人形"},{"text":"向前前进","jp":"前へ進む"},{"text":"继续笔直前进","jp":"さらに真っ直ぐ進む"},{"text":"兔子","jp":"ウサギ"},{"text":"向前前进","jp":"前へ進む"},{"text":"走右边","jp":"右に行く"},{"text":"险峻的路","jp":"険しそうな道"},{"text":"普里姆？","jp":"プリムラ？"},{"text":"我是魔女的化身","jp":"私は魔女の化身よ"},{"text":"安静地听曲子","jp":"静かに曲を聴く"},{"text":"相信卖火柴男孩而留下","jp":"マッチ売りを信じて留まる"},{"text":"两匹狼","jp":"二匹の狼"},{"text":"早有觉悟","jp":"覚悟がある"},{"text":"变成人类大小的方法","jp":"人間の大きさになる方法"},{"text":"许恩村为什么会遭到袭击？","jp":"ヒュン村はなぜ襲われたのか"},{"text":"凶暴的雏鸟呢","jp":"凶暴そうな雛ね"},{"text":"玛格丽特","jp":"マーガレット"},{"text":"想和你说话","jp":"貴方と話したいの"},{"text":"话说回来你是男？　还是女？","jp":"それより貴方は男？　それとも女？"},{"text":"不、可是果然…………","jp":"いえ、でもやっぱり……"},{"text":"你好","jp":"こんにちは"},{"text":"笔直延伸的走廊","jp":"まっすぐ伸びる廊下"},{"text":"小丑鱼","jp":"クマノミ"},{"text":"呼喊人鱼姬","jp":"人魚姫に呼びかける"},{"text":"关于「雾花之露」","jp":"“霧花の雫”について"},{"text":"想要我命的人","jp":"私を狙う者の正体"},{"text":"但我……","jp":"私は……"},{"text":"抚摸鸭子先生","jp":"アヒルさんをなでてあげる"},{"info":true,"tag":"说明","text":"此处存档——「氷姫・人魚姫共通SAVE」"},{"text":"其他伙伴","jp":"他の仲間"},{"text":"人鱼公主……！？","jp":"人魚姫"},{"text":"其他男性","jp":"他の男性"},{"text":"没有在意的男性","jp":"気になる男性はいない"},{"text":"是人鱼姬","jp":"人魚姫だと思う"},{"text":"咏唱温暖咒文","jp":"温もりの呪文を唱える"},{"info":true,"tag":"SAVE","text":"在此存档　SAVE1"},{"info":true,"tag":"GOOD END","text":"分歧：就这样沿着海边走"},{"info":true,"tag":"SAD END","text":"（SAVE1 重开）分歧：早点回旅店"},{"info":true,"tag":"说明","text":"差分回收：从「アヒル・竜騎士・黒騎士共通SAVE」重开，按同样选项走到「このまま海辺を歩く」再进 GOOD END，可回收差分 CG。"}],"endings":[{"type":"good","name":"GOOD END","cond":"就这样沿着海边走"},{"type":"sad","name":"SAD END","cond":"（SAVE1 重开）早点回旅店"}]},{"id":"lupian","name":"花之王子","jp":"花の王子／ルピアン","cv":"小野賢章","color":"#c98ad0","unlock":"2 周目起可攻略","notes":"与卖火柴的男孩线共用大部分流程（共通 SAVE 可复用），分歧点在中段「黒騎士を呪文で攻撃」之后。","chapters":[{"text":"郁金香","jp":"チューリップ"},{"text":"相信！","jp":"信じる！"},{"text":"一起去寻找命运的王子殿下吧！","jp":"一緒に運命の王子様を探しに行きましょう！"},{"text":"和小丑去马戏团","jp":"ピエロとサーカスへ行く"},{"text":"轻巧的小刀","jp":"身軽なナイフ"},{"text":"让旅途快乐的伙伴","jp":"旅を楽しくしてくれる友"},{"text":"走左边平缓的路","jp":"左の緩やかな道を行く"},{"text":"木筏","jp":"イカダ"},{"text":"与魔王战斗","jp":"魔王と戦う"},{"text":"自己的血泊中","jp":"自分の血だまりの中"},{"text":"心宿之尾","jp":"アンタレスの尾"},{"text":"绅士而礼貌的那位","jp":"紳士的で丁寧な方"},{"text":"野猪","jp":"イノシシ"},{"text":"自己走过去","jp":"自分で歩いていく"},{"text":"谁？","jp":"誰？"},{"text":"向前前进","jp":"前へ進む"},{"text":"走左边","jp":"左に行く"},{"text":"荆棘","jp":"野茨"},{"text":"向前前进","jp":"前へ進む"},{"text":"走右边","jp":"右に行く"},{"text":"张着蜘蛛网的路","jp":"クモの巣が張っている道"},{"text":"我是花之妖精","jp":"私は花の妖精よ"},{"text":"安静地听曲子","jp":"静かに曲を聴く"},{"text":"冲到卖火柴男孩面前","jp":"マッチ売りの前に飛び出す"},{"text":"蝙蝠","jp":"コウモリ"},{"text":"早有觉悟","jp":"覚悟がある"},{"text":"许恩村为什么会遭到袭击？","jp":"ヒュン村はなぜ襲われたのか"},{"text":"变成人类大小的方法","jp":"人間の大きさになる方法"},{"text":"轻浮的雏鸟","jp":"いやらしそうな雛ね"},{"text":"是来讨伐你的","jp":"貴方を退治しに来たの"},{"text":"黑猫","jp":"黒猫"},{"text":"卖火柴的男孩……！！","jp":"マッチ売り"},{"text":"靠近","jp":"近付く"},{"text":"非常感兴趣","jp":"とても興味がある"},{"text":"请多指教！","jp":"よろしくお願いします！"},{"text":"…………"},{"text":"横向走廊","jp":"横に続く廊下"},{"text":"海天使","jp":"クリオネ"},{"text":"老老实实听从士兵","jp":"大人しく兵士に従う"},{"text":"关于「雾花之露」","jp":"“霧花の雫”について"},{"text":"想要我命的人","jp":"私を狙う者の正体"},{"text":"但我……","jp":"私は……"},{"text":"向鸭子先生搭话","jp":"アヒルさんに声をかける"},{"text":"卖火柴的男孩……！！","jp":"マッチ売り"},{"text":"卖火柴的男孩……！！","jp":"マッチ売り"},{"text":"咏唱温暖咒文","jp":"温もりの呪文を唱える"},{"text":"那火柴最好还是不要拿走","jp":"そのマッチは持っていかないほうがいい"},{"info":true,"tag":"SAVE","text":"在此存档　SAVE1"},{"text":"要来我家坐坐吗？","jp":"私の家に寄っても？"},{"info":true,"tag":"说明","text":"从此处开始与卖火柴的男孩线共用存档（マッチ売り・花の王子共通SAVE）"},{"text":"用咒文攻击黑骑士","jp":"黒騎士を呪文で攻撃"},{"text":"花之王子","jp":"花の王子"},{"text":"「要怎么变成大鸭子先生？」","jp":"「大人のアヒルさんになるには？」"},{"text":"咏唱咒文","jp":"呪文を唱える"},{"info":true,"tag":"SAVE","text":"在此存档　SAVE2"},{"info":true,"tag":"GOOD END","text":"分歧：呼唤花之王子"},{"info":true,"tag":"SAD END","text":"（SAVE2 重开）分歧：咏唱咒文"}],"endings":[{"type":"good","name":"GOOD END","cond":"呼唤花之王子"},{"type":"sad","name":"SAD END","cond":"（SAVE2 重开）咏唱咒文"}]},{"id":"duckling","name":"丑小鸭","jp":"みにくいアヒルの子","cv":"柿原徹也","color":"#a8a0b8","unlock":"2 周目起可攻略","notes":"与白鸟骑士（アルビレオ）为同一人的两种姿态，路线内可同时回收两形态剧情。SAVE1 之后另有一个立绘回收分岐。","chapters":[{"text":"艾布尔丝琪亚（花妖精）","jp":"エーブルスキア"},{"text":"相信！","jp":"信じる！"},{"text":"一起去寻找命运的王子殿下吧！","jp":"一緒に運命の王子様を探しに行きましょう"},{"text":"和小丑去马戏团","jp":"ピエロとサーカスに行く"},{"text":"气派的剑","jp":"立派な剣"},{"text":"可靠的剑士","jp":"頼もしい剣士"},{"text":"走右边险峻的路","jp":"右の険しい道を行く"},{"text":"木筏","jp":"イカダ"},{"text":"成为魔王的同伴","jp":"魔王の仲間になる"},{"text":"自己的血泊中","jp":"自分の血だまりの中"},{"text":"角宿之瞳","jp":"スピカの瞳"},{"text":"火柴盒","jp":"マッチ箱"},{"text":"绅士而礼貌的那位","jp":"紳士的で丁寧な方"},{"text":"猫……？"},{"text":"自己走过去","jp":"自分で歩いて行く"},{"text":"蜜蜂","jp":"ミツバチ"},{"text":"向前前进","jp":"前へ進む"},{"text":"走左边","jp":"左に行く"},{"text":"……光？"},{"text":"向前前进","jp":"前へ進む"},{"text":"走右边","jp":"右に行く"},{"info":true,"tag":"SAVE","text":"在此存档　SAVE1"},{"text":"张着蜘蛛网的路","jp":"クモの巣が張っている道"},{"text":"我是魔女的化身","jp":"私は魔女の化身よ"},{"text":"安静地听曲子","jp":"静かに曲を聴く"},{"text":"相信卖火柴男孩而留下","jp":"マッチ売りを信じて留まる"},{"text":"早有觉悟","jp":"覚悟がある"},{"text":"变成人类大小的方法","jp":"人間の大きさになる方法"},{"text":"许恩村为什么会遭到袭击？","jp":"ヒュン村はなぜ襲われたのか"},{"text":"薰衣草","jp":"ラベンダー"},{"text":"可爱的雏鸟呢","jp":"可愛らしい雛ね"},{"text":"光苔","jp":"ヒカリゴケ"},{"text":"想和你说话","jp":"貴方と話したいの"},{"text":"鸭子先生……？","jp":"アヒルさん"},{"text":"狗尾草","jp":"猫じゃらし"},{"text":"不能离开队伍","jp":"列を離れる訳にはいかない"},{"text":"不、可是果然…………","jp":"いえ、でもやっぱり……"},{"text":"……波？"},{"text":"你好","jp":"こんにちは"},{"text":"横向走廊","jp":"横に続く廊下"},{"text":"鲷鱼","jp":"タイ"},{"text":"呼喊人鱼姬","jp":"人魚姫に呼びかける"},{"text":"关于「雾花之露」","jp":"“霧花の雫”について"},{"text":"想要我命的人","jp":"私を狙う者の正体"},{"text":"但我……","jp":"私は……"},{"text":"抚摸鸭子先生","jp":"アヒルさんをなでてあげる"},{"info":true,"tag":"说明","text":"此处存档——「アヒル・竜騎士・黒騎士共通SAVE」（人鱼公主、冰公主路线的差分回收也会用到它）"},{"text":"其他伙伴","jp":"他の仲間"},{"text":"丑小鸭","jp":"みにくいアヒルの子"},{"text":"鸭子先生……？","jp":"アヒルさん"},{"text":"咏唱治愈咒文","jp":"癒しの呪文を唱える"},{"text":"…………"},{"text":"要来我家坐坐吗？","jp":"私の家に寄っても？"},{"text":"用咒文攻击黑骑士","jp":"黒騎士を呪文で攻撃"},{"text":"鸭子先生……？","jp":"アヒルさん"},{"text":"抚摸鸭子先生的背","jp":"アヒルさんの背中をなでる"},{"text":"咏唱温暖咒文","jp":"温もりの呪文を唱える"},{"info":true,"tag":"SAVE","text":"在此存档　SAVE2"},{"info":true,"tag":"GOOD END","text":"分歧：最喜欢眼前的你"},{"info":true,"tag":"SAD END","text":"（SAVE2 重开）分歧：想念鸭子模样的你"},{"info":true,"tag":"说明","text":"立绘分岐（回收用）：从 SAVE1 重开 → 険しそうな道 → ……リス？？　回收立绘后存档退出即可。"}],"endings":[{"type":"good","name":"GOOD END","cond":"最喜欢眼前的你"},{"type":"sad","name":"SAD END","cond":"（SAVE2 重开）想念鸭子模样的你"}]},{"id":"swan","name":"白鸟骑士","jp":"白鳥のナイト／アルビレオ","cv":"柿原徹也","color":"#dcd2e8","unlock":"2 周目起可攻略","notes":"丑小鸭变身后姿态，与「丑小鸭」路线共用同一条攻略流程（见丑小鸭路线页），此页仅作索引。","chapters":[{"info":true,"tag":"说明","text":"※ 攻略流程与「丑小鸭」路线完全相同，请按丑小鸭路线页打勾推进。"}],"endings":[{"type":"good","name":"GOOD END","cond":"同丑小鸭路线：SAVE2 → 目の前の貴方が一番好き（眼前的你最喜欢）"}]},{"id":"siegwald","name":"燕骑士","jp":"ツバメの騎士／ジークヴァルト","cv":"桐本琢也","color":"#7e9cc8","unlock":"2 周目起可攻略","notes":"燕骑士与黑骑士（3 周目解锁）共用同一条流程，结尾 4 个分支分别通向两人的 GOOD/SAD END。「騎士の鍵（骑士之钥）」需在流程中入手，「逃げる/逃げない」的选择仅在入手后出现。","chapters":[{"text":"艾布尔丝琪亚（花妖精）","jp":"エーブルスキア"},{"text":"相信！","jp":"信じる！"},{"text":"一起去寻找命运的王子殿下吧！","jp":"一緒に運命の王子様を探しに行きましょう"},{"text":"和小丑去马戏团","jp":"ピエロとサーカスに行く"},{"text":"气派的剑","jp":"立派な剣"},{"text":"可靠的剑士","jp":"頼もしい剣士"},{"text":"走右边险峻的路","jp":"右の険しい道を行く"},{"text":"木筏","jp":"イカダ"},{"text":"成为魔王的同伴","jp":"魔王の仲間になる"},{"text":"自己的血泊中","jp":"自分の血だまりの中"},{"text":"角宿之瞳","jp":"スピカの瞳"},{"text":"火柴盒","jp":"マッチ箱"},{"text":"绅士而礼貌的那位","jp":"紳士的で丁寧な方"},{"text":"猫……？"},{"text":"自己走过去","jp":"自分で歩いて行く"},{"text":"蜜蜂","jp":"ミツバチ"},{"text":"向前前进","jp":"前へ進む"},{"text":"走左边","jp":"左に行く"},{"text":"……光？"},{"text":"向前前进","jp":"前へ進む"},{"text":"走右边","jp":"右に行く"},{"info":true,"tag":"SAVE","text":"在此存档　SAVE1"},{"text":"张着蜘蛛网的路","jp":"クモの巣が張っている道"},{"text":"我是魔女的化身","jp":"私は魔女の化身よ"},{"text":"安静地听曲子","jp":"静かに曲を聴く"},{"text":"相信卖火柴男孩而留下","jp":"マッチ売りを信じて留まる"},{"text":"早有觉悟","jp":"覚悟がある"},{"text":"变成人类大小的方法","jp":"人間の大きさになる方法"},{"text":"许恩村为什么会遭到袭击？","jp":"ヒュン村はなぜ襲われたのか"},{"text":"薰衣草","jp":"ラベンダー"},{"text":"可爱的雏鸟呢","jp":"可愛らしい雛ね"},{"text":"光苔","jp":"ヒカリゴケ"},{"text":"想和你说话","jp":"貴方と話したいの"},{"text":"鸭子先生……？","jp":"アヒルさん"},{"text":"狗尾草","jp":"猫じゃらし"},{"text":"不能离开队伍","jp":"列を離れる訳にはいかない"},{"text":"不、可是果然…………","jp":"いえ、でもやっぱり……"},{"text":"……波？"},{"text":"你好","jp":"こんにちは"},{"text":"横向走廊","jp":"横に続く廊下"},{"text":"鲷鱼","jp":"タイ"},{"text":"呼喊人鱼姬","jp":"人魚姫に呼びかける"},{"text":"关于「雾花之露」","jp":"“霧花の雫”について"},{"text":"想要我命的人","jp":"私を狙う者の正体"},{"text":"但我……","jp":"私は……"},{"text":"抚摸鸭子先生","jp":"アヒルさんをなでてあげる"},{"info":true,"tag":"说明","text":"此处存档——「アヒル・竜騎士・黒騎士共通SAVE」（人鱼公主、冰公主路线的差分回收也会用到它）"},{"text":"卖火柴的男孩……！！","jp":"マッチ売り"},{"text":"其他男性","jp":"他の男性"},{"text":"黑骑士……？","jp":"黒騎士"},{"text":"咏唱温暖咒文","jp":"温もりの呪文を唱える"},{"text":"…………"},{"text":"要来我家坐坐吗？","jp":"私の家に寄っても？"},{"text":"用咒文攻击黑骑士","jp":"黒騎士を呪文で攻撃"},{"info":true,"tag":"说明","text":"此处存档——「ツバメ／黒騎士・裸の王様共通SAVE」"},{"text":"为什么救我呢？","jp":"どうして助けてくれたの？"},{"info":true,"tag":"SAVE","text":"在此存档　SAVE2"},{"text":"黑骑士的话不会输","jp":"黒騎士なら負けないはず"},{"info":true,"tag":"SAVE","text":"在此存档　SAVE3"},{"info":true,"tag":"GOOD END","text":"（SAVE3 重开）分歧：逃跑"},{"info":true,"tag":"SAD END","text":"（SAVE2 重开）分歧：得快逃！ → 逃跑"},{"info":true,"tag":"GOOD END","text":"（SAVE3 重开）分歧：不逃"},{"info":true,"tag":"SAD END","text":"（SAVE2 重开）分歧：得快逃！ → 不逃"}],"endings":[{"type":"good","name":"燕骑士 GOOD END","cond":"（SAVE3 重开）逃跑。需已入手「騎士の鍵（骑士之钥）」"},{"type":"sad","name":"燕骑士 SAD END","cond":"（SAVE2 重开）得快逃！ → 逃跑"},{"type":"good","name":"黑骑士 GOOD END","cond":"（SAVE3 重开）不逃。需已入手「騎士の鍵（骑士之钥）」"},{"type":"sad","name":"黑骑士 SAD END","cond":"（SAVE2 重开）得快逃！ → 不逃"}]},{"id":"blackknight","name":"黑骑士","jp":"黒騎士（ジークヴァルト）","cv":"桐本琢也","color":"#5c5470","unlock":"3 周目起可攻略","notes":"与燕骑士共用同一条攻略流程（见燕骑士路线页），结尾分支通向黑骑士的 GOOD/SAD END。此页仅作索引。","chapters":[{"info":true,"tag":"说明","text":"※ 攻略流程与「燕骑士」路线完全相同（3 周目解锁后按同一流程推进），请按燕骑士路线页打勾，在结尾选择黑骑士分支。"}],"endings":[{"type":"good","name":"GOOD END","cond":"同燕骑士路线：SAVE3 重开 → 逃げない（不逃跑，需已入手骑士之钥）"},{"type":"sad","name":"SAD END","cond":"同燕骑士路线：SAVE2 重开 → 逃げなきゃ！ → 逃げない"}]},{"id":"king","name":"裸之国王","jp":"裸の王様","cv":"黒田崇矢","color":"#c26a4e","unlock":"3 周目起可攻略","notes":"前半与燕骑士/黑骑士线共用（共通 SAVE 可复用），中段起进入国王专属流程，结尾三分支。","chapters":[{"text":"艾布尔丝琪亚（花妖精）","jp":"エーブルスキア"},{"text":"相信！","jp":"信じる！"},{"text":"一起去寻找命运的王子殿下吧！","jp":"一緒に運命の王子様を探しに行きましょう"},{"text":"和小丑去马戏团","jp":"ピエロとサーカスに行く"},{"text":"气派的剑","jp":"立派な剣"},{"text":"可靠的剑士","jp":"頼もしい剣士"},{"text":"走右边险峻的路","jp":"右の険しい道を行く"},{"text":"木筏","jp":"イカダ"},{"text":"成为魔王的同伴","jp":"魔王の仲間になる"},{"text":"自己的血泊中","jp":"自分の血だまりの中"},{"text":"角宿之瞳","jp":"スピカの瞳"},{"text":"火柴盒","jp":"マッチ箱"},{"text":"绅士而礼貌的那位","jp":"紳士的で丁寧な方"},{"text":"猫……？"},{"text":"自己走过去","jp":"自分で歩いて行く"},{"text":"蜜蜂","jp":"ミツバチ"},{"text":"向前前进","jp":"前へ進む"},{"text":"走左边","jp":"左に行く"},{"text":"……光？"},{"text":"向前前进","jp":"前へ進む"},{"text":"走右边","jp":"右に行く"},{"info":true,"tag":"SAVE","text":"在此存档　SAVE1"},{"text":"张着蜘蛛网的路","jp":"クモの巣が張っている道"},{"text":"我是魔女的化身","jp":"私は魔女の化身よ"},{"text":"安静地听曲子","jp":"静かに曲を聴く"},{"text":"相信卖火柴男孩而留下","jp":"マッチ売りを信じて留まる"},{"text":"早有觉悟","jp":"覚悟がある"},{"text":"变成人类大小的方法","jp":"人間の大きさになる方法"},{"text":"许恩村为什么会遭到袭击？","jp":"ヒュン村はなぜ襲われたのか"},{"text":"薰衣草","jp":"ラベンダー"},{"text":"可爱的雏鸟呢","jp":"可愛らしい雛ね"},{"text":"光苔","jp":"ヒカリゴケ"},{"text":"想和你说话","jp":"貴方と話したいの"},{"text":"鸭子先生……？","jp":"アヒルさん"},{"text":"狗尾草","jp":"猫じゃらし"},{"text":"不能离开队伍","jp":"列を離れる訳にはいかない"},{"text":"不、可是果然…………","jp":"いえ、でもやっぱり……"},{"text":"……波？"},{"text":"你好","jp":"こんにちは"},{"text":"横向走廊","jp":"横に続く廊下"},{"text":"鲷鱼","jp":"タイ"},{"text":"呼喊人鱼姬","jp":"人魚姫に呼びかける"},{"text":"关于「雾花之露」","jp":"“霧花の雫”について"},{"text":"想要我命的人","jp":"私を狙う者の正体"},{"text":"但我……","jp":"私は……"},{"text":"抚摸鸭子先生","jp":"アヒルさんをなでてあげる"},{"info":true,"tag":"说明","text":"此处存档——「アヒル・竜騎士・黒騎士共通SAVE」（人鱼公主、冰公主路线的差分回收也会用到它）"},{"text":"卖火柴的男孩……！！","jp":"マッチ売り"},{"text":"其他男性","jp":"他の男性"},{"text":"黑骑士……？","jp":"黒騎士"},{"text":"咏唱温暖咒文","jp":"温もりの呪文を唱える"},{"text":"…………"},{"text":"要来我家坐坐吗？","jp":"私の家に寄っても？"},{"text":"用咒文攻击黑骑士","jp":"黒騎士を呪文で攻撃"},{"info":true,"tag":"说明","text":"此处存档——「ツバメ／黒騎士・裸の王様共通SAVE」"},{"text":"瞪他一眼","jp":"睨みつける"},{"text":"得快逃！","jp":"逃げなきゃ！"},{"text":"拇指姑娘，愿您安康。","jp":"ご機嫌麗しく"},{"text":"和国王谈谈","jp":"王様にお話しする"},{"text":"和国王谈谈","jp":"王様にお話しする"},{"info":true,"tag":"SAVE","text":"在此存档　SAVE2"},{"info":true,"tag":"GOOD END","text":"分歧：和国王谈谈 → 下定决心祈祷 → 救救国王"},{"info":true,"tag":"说明","text":"通往 BAD/SAD 的路径：从 SAVE2 重开 → ここから逃げる → 逃げる → 助けて → 存档 SAVE3"},{"info":true,"tag":"BAD END","text":"（SAVE3 重开）分歧：向洛基求救"},{"info":true,"tag":"SAD END","text":"（SAVE3 重开）分歧：抱住芙蕾雅"}],"endings":[{"type":"good","name":"GOOD END","cond":"和国王谈谈 → 下定决心祈祷 → 救救国王"},{"type":"bad","name":"BAD END","cond":"（SAVE3 重开）向洛基求救"},{"type":"sad","name":"SAD END","cond":"（SAVE3 重开）抱住芙蕾雅"}]},{"id":"moon","name":"月·Grand Final","jp":"月／グランドファイナル","cv":"—","color":"#efe3b8","unlock":"全员攻略后解锁","notes":"※ 需全路线攻略完成后才可进入的真最终章。","chapters":[{"text":"瓢虫","jp":"テントウムシ"},{"info":true,"tag":"SAVE","text":"在此存档　SAVE1"},{"text":"不，还没有","jp":"いいえ、まだしていないわ"},{"text":"直接回旅店","jp":"まっすぐ宿へ戻る"},{"text":"能远程瞄准的弓箭","jp":"遠くから狙える弓矢"},{"text":"治愈心灵的人","jp":"心を癒してくれる人"},{"text":"张着蜘蛛网的路","jp":"クモの巣が張っている道"},{"text":"我是人类","jp":"私は人間よ"},{"text":"和吕恩搭话","jp":"リューンに話かける"},{"text":"相信卖火柴男孩而留下","jp":"マッチ売りを信じて留まる"},{"text":"蝙蝠","jp":"コウモリ"},{"text":"总觉得害怕","jp":"なんだか怖い"},{"text":"变成人类大小的方法","jp":"人間の大きさになる方法"},{"text":"许恩村为什么会遭到袭击？","jp":"ヒュン村はなぜ襲われたのか"},{"text":"薰衣草","jp":"ラベンダー"},{"text":"凶暴的雏鸟呢","jp":"凶暴そうな雛ね"},{"text":"光苔","jp":"ヒカリゴケ"},{"text":"想和你说话","jp":"貴方と話したいの"},{"text":"吕恩……！","jp":"リューン"},{"text":"询问","jp":"尋ねる"},{"text":"接受","jp":"受ける"},{"info":true,"tag":"GOOD END","text":"（SAVE1 重开）分歧：ええ、してきたわ"}],"endings":[{"type":"good","name":"GRAND FINAL","cond":"（SAVE1 重开）ええ、してきたわ"}]}]};
if (ROUTE_DATA){
  const byId = {};
  DATA.characters.forEach(c => { if (c.route) byId[c.route] = c; });
  for (const r of ROUTE_DATA.routes){
    if (byId[r.id] && r.jp) byId[r.id].jp = r.jp;
  }
  DATA.routes = ROUTE_DATA.routes.map(r => Object.assign({}, r));

}

if (typeof BANNERS === "object" && BANNERS){
  DATA.routes.forEach(r => { r.banner = BANNERS[r.id] || null; });
}
if (typeof AVATARS === "object" && AVATARS){
  DATA.routes.forEach(r => { r.av = AVATARS[r.id] || null; });
  DATA.characters.forEach(c => { c.av = (c.route && AVATARS[c.route]) || (c.kind === "heroine" ? AVATARS.heroine : null) || null; });
}

/* 同人路线合并：丑小鸭+白鸟骑士、燕骑士+黑骑士为同一人的两种姿态，共用同一攻略流程。
   放在 ROUTE_DATA/BANNERS/AVATARS 合并之后，任何生成脚本重跑后依然生效。 */
(function(){
  const MERGE = { swan:"duckling", blackknight:"siegwald" };
  const byId = {};
  DATA.routes.forEach(r => { byId[r.id] = r; });
  for (const from of Object.keys(MERGE)){
    const src = byId[from], dst = byId[MERGE[from]];
    if (!src || !dst) continue;
    dst.banners = [dst.banner || src.banner].filter(Boolean);
    if (src.av && src.av !== dst.av) dst.av2 = src.av;
    DATA.characters.forEach(c => { if (c.route === from) c.route = MERGE[from]; });
  }
  DATA.routes = DATA.routes.filter(r => !MERGE[r.id]);
  const d = byId.duckling, s = byId.siegwald;
  if (d){ d.name = "丑小鸭／白鸟骑士"; d.jp = "みにくいアヒルの子／白鳥のナイト（アルビレオ）"; }
  if (s){ s.name = "燕骑士／黑骑士"; s.jp = "ツバメの騎士／黒騎士（ジークヴァルト）";
          s.unlock = "燕骑士 2 周目起／黑骑士 3 周目起可攻略"; }
})();

/* ---------- 世界地图（游戏内旅程地图） ---------- */
const MAP_LEGEND = [
  ["Jællands", "耶兰兹"],
  ["Fika", "菲卡"],
  ["Castle of Køenhavn", "克厄恩哈文城（哥本哈根）"],
  ["Castle of Isjomfruen", "冰之少女城（is+jomfrue＝冰少女，冰公主的城堡）"],
  ["Castle of Misglebrind", "米丝格里布林德城"],
  ["Witch of havet", "海之魔女（havet＝海）"],
  ["Witch of trøje", "特罗耶之魔女"],
  ["Odense Kingdom", "欧登塞王国（安徒生的故乡）"],
  ["Fog of grå", "灰之雾（grå＝灰）"],
  ["Plains of vind", "风之平原（vind＝风）"],
  ["Vittra", "维特拉"],
  ["Lapland", "拉普兰"],
  ["Spitsbergen", "斯匹次卑尔根"],
  ["Truskov", "特鲁斯科夫"],
  ["Tarnov", "塔尔诺夫"],
  ["Fyn", "菲恩"],
  ["Balnibarbi", "巴尔尼巴比（《格列佛游记》地名）"],
  ["Land af Blomster", "花之国"],
  ["Hill of øø", "岛之丘（ø＝岛）"],
  ["Stratosphere · Maned", "高空·月（måne＝月亮）"],
  ["300 km mod syd", "向南 300 公里"]
];
const WORLD_MAP = /*__WORLDMAP__*/"assets/world-map.jpg";/*__WORLDMAP_END__*/
const ORDER_IMG = /*__ORDER__*/"assets/route-order.jpg";/*__ORDER_END__*/

/* =====================================================================
   以下为渲染逻辑，一般无需改动
   ===================================================================== */
const $ = s => document.querySelector(s);
const esc = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;" }[c]));

const PAGES = [
  { id:"home",     name:"首页",       group:"指南" },
  { id:"story",    name:"世界观·舞台", group:"指南" },
  { id:"system",   name:"系统说明",   group:"指南" },
  { id:"routes",   name:"攻略路线",   group:"攻略" },
];
const ROUTE_PAGES = DATA.routes.map(r => ({ id:"route-"+r.id, name:r.name, route:r.id, hidden:true }));

/* ---------- nav ---------- */
function renderNav(){
  let lastGroup = null, html = "", mobile = "";
  for (const p of PAGES){
    if (p.group !== lastGroup){ html += `<div class="group">${p.group}</div>`; lastGroup = p.group; }
    html += `<a href="#/${p.id}" data-page="${p.id}">${p.name}</a>`;
    mobile += `<a href="#/${p.id}" data-page="${p.id}">${p.name}</a>`;
  }
  html += `<div class="group">各角色路线</div>`;
  for (const r of DATA.routes){
    const av = (typeof AVATARS === "object" && AVATARS) ? AVATARS[r.id] : null;
    html += `<a href="#/route-${r.id}" data-page="route-${r.id}" class="sub" style="font-size:13px">${av ? `<img class="nav-av" src="${av}" alt="">` : ""}${esc(r.name)}</a>`;
    mobile += `<a href="#/route-${r.id}" data-page="route-${r.id}">${esc(r.name)}</a>`;
  }
  $("#nav").innerHTML = html;
  $("#mobileNav").innerHTML = mobile;
}

/* ---------- home ---------- */
function pageHome(){
  const g = DATA.game;
  return `
  <div class="hero">
    <h1>${esc(g.cn)}</h1>
    <div class="jp">${esc(g.title)}</div>
    <div class="divider"></div>
    <p>${esc(DATA.intro)}</p>
  </div>
  <h2>游戏信息</h2>
  <div class="card"><dl class="kv">
    <dt>开发·发售</dt><dd>${esc(g.developer)}</dd>
    <dt>平台</dt><dd>${esc(g.platform)}</dd>
    <dt>发售日</dt><dd>${esc(g.release)}</dd>
    <dt>价格</dt><dd>${esc(g.price)}</dd>
    <dt>类型</dt><dd>${esc(g.genre)}</dd>
    <dt>分级</dt><dd>${esc(g.cero)}</dd>
    <dt>官网</dt><dd><a class="link" href="${esc(g.official)}" target="_blank" rel="noopener">${esc(g.official)}</a></dd>
  </dl></div>
  <h2>快速导航</h2>
  <div class="grid c3">
    <div class="card"><h3 style="margin-top:0">🗼 开始攻略</h3><p class="dim small">共 ${DATA.routes.length} 条可攻略路线（本作全员皆可攻略）。从 <a class="link" href="#/routes">攻略路线</a> 选择目标角色，按章节清单逐项打勾推进。</p></div>
    <div class="card"><h3 style="margin-top:0">⏱ 时限式选项</h3><p class="dim small">本作选项有限时，注意各路线攻略中标出的「时限选项」，犹豫会 TIME OVER。</p></div>
    <div class="card"><h3 style="margin-top:0">🌙 月亮的眷顾</h3><p class="dim small">序盘问答可调整敏感内容。注意它会关掉部分 CG 与场景的回收入口，全收集玩家应选不缓和的选项。</p></div>
  </div>`;
}

/* ---------- story ---------- */
function pageStory(){
  return `
  <h1>世界观 · 舞台<span class="badge gold">安徒生童话的黑暗面</span></h1>
  <p>${esc(DATA.intro)}</p>
  <h2>旅途地图</h2>
  ${typeof WORLD_MAP === "string" && WORLD_MAP ? `
  <img class="story-map" src="${WORLD_MAP}" alt="世界地图">
  <div class="card map-legend">
    <h3 style="margin-top:0">🗺 地图地名对照</h3>
    <div class="legend-grid">
      ${MAP_LEGEND.map(x => `<div class="lg-item"><b>${esc(x[0])}</b><span>${esc(x[1])}</span></div>`).join("")}
    </div>
    <p class="dim small">地图上的粉色虚线即拇指公主的旅程路线；地名多为丹麦语/北欧语拼写（grå=灰、vind=风、mod syd=向南）。</p>
  </div>` : ""}
  <div class="grid c2">
    ${DATA.locations.map(l => `
      <div class="card"><h3 style="margin-top:0">${esc(l.name)}</h3>
      <p class="dim small">${esc(l.desc)}</p></div>`).join("")}
  </div>
  <h2>故事的关键词</h2>
  <div class="card">
    <p><b style="color:var(--gold-bright)">魔法种子</b> —— 拇指公主与花之王子均为魔法师所创造的「魔法种子」所生。公主是成功的作品，王子是试作品。</p>
    <p><b style="color:var(--gold-bright)">闇之契约</b> —— 国王与闇之者缔结契约获得强大魔力，性情大变，企图让世界沉入黑暗。</p>
    <p><b style="color:var(--gold-bright)">小小的存在</b> —— 妖精、花、茶杯、点心等因公主的资质而被吸引，向她求婚的奇妙存在（求婚场景共 30 种）。</p>
  </div>`;
}

/* ---------- system ---------- */
function pageSystem(){
  return `
  <h1>系统说明</h1>
  <p class="dim small">以下系统信息均来自官网 System 页介绍。</p>
  ${DATA.systems.map(s => `
    <div class="card"><h3 style="margin-top:0">${s.icon} ${esc(s.name)}</h3>
    <p class="small" style="color:var(--text)">${esc(s.desc)}</p></div>`).join("")}
  <h2>冒险的流程（冒険の流れ）</h2>
  <div class="card">
    <p><b style="color:var(--gold-bright)">① 读取章节剧情</b> → <b style="color:var(--gold-bright)">② 时限式选项 / 好感分支</b> → <b style="color:var(--gold-bright)">③ 章末获得道具</b> → <b style="color:var(--gold-bright)">④ 分歧进入各角色路线</b> → <b style="color:var(--gold-bright)">⑤ 结局</b></p>
    <p class="dim small">通用功能：存/读档、快速存读档、回到上一个选项、自动模式、已读跳过、回溯对话、CG 鉴赏、场景回想、系统设置等。</p>
  </div>`;
}

/* ---------- routes index ---------- */
function pageRoutes(){
  const card = r => `
      <a class="route-card" href="#/route-${r.id}">
        ${r.unlock ? `<div class="r-cv"><span class="badge blue">${esc(r.unlock)}</span></div>` : ""}
        <div class="r-name">${esc(r.name)}</div>
        ${r.av ? `<img class="rc-av" src="${r.av}" alt="">` : ""}
        <div class="r-cv">CV ${esc(r.cv)}</div>
        <div class="route-color" style="background:${r.color};margin:0 0 8px"></div>
        <div class="r-prog">${routeProgressText(r.id)}</div>
      </a>`;
  const groups = [
    { title: "🌱 1 周目 · 开局即可攻略", ids: ["hunter", "ice", "dragon", "mermaid"] },
    { title: "🌙 2 周目 · 解锁可攻略角色", ids: ["match", "duckling", "lupian", "siegwald"] },
    { title: "🕯 3 周目 · 解锁可攻略角色", ids: ["king"] },
    { title: "👑 最终章 · 全员 GOOD END 后解锁", ids: ["moon"] }
  ];
  return `
  <h1>攻略路线<span class="badge gold">${DATA.routes.length} 条</span></h1>
  <p class="dim small">选择攻略对象进入路线页。路线页含完整选项流程（可打勾记进度）、存档点与结局分歧。</p>
  ${(() => {
    const s = overallProgress();
    if (!s.total) return "";
    return `
  <div class="card overall-card">
    <div class="ov-head"><b>🧭 总攻略进度</b><span class="badge gold">${s.done}/${s.total} 步 · ${s.pct}%</span></div>
    <div class="progress" style="margin:8px 0 0"><i style="width:${s.pct}%"></i></div>
  </div>`;
  })()}
  <div class="notice">🔓 <b>周目解锁规则</b>：1 周目可攻略 <b>猎人 / 冰公主 / 龙骑士 / 人鱼公主</b>；
  2 周目解锁 <b>卖火柴的男孩 / 丑小鸭·白鸟骑士 / 花之王子 / 燕骑士</b>；
  3 周目解锁 <b>黑骑士 / 裸之国王</b>；<b>全员攻略后</b>开放最终章 <b>月·Grand Final</b>。Extra Story 中也有立绘可收集。</div>
  ${typeof ORDER_IMG === "string" && ORDER_IMG ? `
  <div class="card order-card">
    <img class="order-map" src="${ORDER_IMG}" alt="攻略顺序：共通路线 → 首周目 → 二周目 → 三周目 → 全员GOOD END后……！？">
    <p class="dim small">🧭 共通路线 → 首周目（猎人 / 冰公主 / 龙骑士 / 人鱼公主）→ 二周目（卖火柴的男孩 / 丑小鸭 / 花之王子 / 燕骑士）→ 三周目（黑骑士 / 裸之国王）→ 全员 GOOD END 后开放最终章「月」。</p>
  </div>` : ""}
  ${groups.map(g => {
    const list = g.ids.map(id => DATA.routes.find(r => r.id === id)).filter(Boolean);
    if (!list.length) return "";
    return `
  <h2 class="group-title">${g.title}<span class="badge gold">${list.length} 条</span></h2>
  <div class="route-grid">
    ${list.map(card).join("")}
  </div>`;
  }).join("")}`;
}

/* ---------- route detail ---------- */
const LS_KEY = "oyayubi-route-progress";
function loadProgress(){ try { return JSON.parse(localStorage.getItem(LS_KEY) || "{}"); } catch { return {}; } }
function saveProgress(p){ localStorage.setItem(LS_KEY, JSON.stringify(p)); }
function routeProgress(route){
  const steps = route.chapters || [];
  const done = steps.filter(s => s.done && !s.info).length;
  const total = steps.filter(s => !s.info).length;
  return { done, total };
}
function routeProgressText(id){
  const r = DATA.routes.find(x => x.id === id); if (!r) return "";
  const { done, total } = routeProgress(r);
  return total ? `进度 ${done}/${total}（${Math.round(done / total * 100)}%）` : "";
}
function overallProgress(){
  let done = 0, total = 0;
  DATA.routes.forEach(r => { const s = routeProgress(r); done += s.done; total += s.total; });
  return { done, total, pct: total ? Math.round(done / total * 100) : 0 };
}
function pageRoute(id){
  const r = DATA.routes.find(x => x.id === id); if (!r) return pageRoutes();
  const chars = DATA.characters.filter(c => c.route === id);
  const sec = (title, arr, key) => {
    if (!arr || !arr.length) return "";
    const done = arr.filter(s=>s.done && !s.info).length;
    const total = arr.filter(s=>!s.info).length;
    const pct = total ? Math.round(done / total * 100) : 0;
    return `
      <h2>${title} <span class="badge gold">${done}/${total}（${pct}%）</span></h2>
      <div class="progress"><i style="width:${pct}%"></i></div>
      ${arr.map((s, i) => `
        <div class="step ${s.done ? "done" : ""}">
          ${s.info ? "" : `<input type="checkbox" ${s.done ? "checked" : ""} onchange="toggleStep('${id}','${key}',${i})">`}
          <div class="s-t">${s.text}${s.jp ? ` <span class="jp">（${esc(s.jp)}）</span>` : ""}</div>
          ${s.tag ? `<div class="s-tag">${esc(s.tag)}</div>` : ""}
        </div>`).join("")}`;
  };
  const endings = (r.endings && r.endings.length) ? `
    <h2>结局分歧</h2>
    <table><tr><th>结局</th><th>类型</th><th>达成条件</th></tr>
    ${r.endings.map(e => `
      <tr><td><b>${esc(e.name)}</b></td>
      <td><span class="end-badge ${e.type}">${{good:"GOOD",normal:"NORMAL",bad:"BAD",sad:"SAD"}[e.type] || esc(e.type)}</span></td>
      <td>${esc(e.cond || "")}</td></tr>`).join("")}</table>`
    : "";
  const notes = r.notes ? `<div class="notice">📌 ${esc(r.notes)}</div>` : "";
  return `
  ${(r.banners || [r.banner]).filter(Boolean).map(b => `<img class="rh-banner" src="${b}" alt="${esc(r.name)}">`).join("")}
  <div class="route-head">
    <h1>${r.av ? `<img class="rh-av" src="${r.av}" alt="">` : ""}${r.av2 ? `<img class="rh-av" src="${r.av2}" alt="">` : ""}${esc(r.name)}${r.id === "moon" ? "" : "路线"}</h1><span class="dim">CV ${esc(r.cv)}</span>
    ${r.unlock ? `<span class="badge blue">${esc(r.unlock)}</span>` : ""}
  </div>
  <div class="route-color" style="background:${r.color}"></div>
  ${chars.length ? chars.map(c => `<p class="dim small">${esc(c.desc)}</p>`).join("") : ""}
  ${notes}
  ${(() => {
    const s = routeProgress(r);
    if (!s.total) return "";
    const pct = Math.round(s.done / s.total * 100);
    return `
  <div class="card overall-card">
    <div class="ov-head"><b>🧭 本路线攻略进度</b><span class="badge gold">${s.done}/${s.total} 步 · ${pct}%</span></div>
    <div class="progress" style="margin:8px 0 0"><i style="width:${pct}%"></i></div>
  </div>`;
  })()}
  ${sec("攻略流程（按顺序选择）", r.chapters, "chapters")}
  ${endings}`;
}
window.toggleStep = function(routeId, key, index){
  const r = DATA.routes.find(x => x.id === routeId); if (!r) return;
  const arr = r[key]; if (!arr || !arr[index]) return;
  arr[index].done = !arr[index].done;
  saveProgress({ ...(loadProgress()), [routeId + ":" + key]: true });
  render();
};


/* ---------- router ---------- */
function currentRoute(){ return (location.hash || "#/home").replace(/^#\//, ""); }
function render(){
  const page = currentRoute();
  const html = page.startsWith("route-") ? pageRoute(page.slice(6))
    : { home:pageHome, story:pageStory, system:pageSystem, routes:pageRoutes }[page]?.() || pageHome();
  $("#main").innerHTML = `<section class="active">${html}</section>`;
  document.querySelectorAll("[data-page]").forEach(a => a.classList.toggle("active", a.dataset.page === page));
  window.scrollTo(0, 0);
  if (page.startsWith("route-")){
    const r = DATA.routes.find(x => "route-" + x.id === page);
    if (r) document.title = r.name + "路线 · 绝对迷宫攻略站";
  } else document.title = "绝对迷宫 秘密的拇指公主 · 攻略站";
}
window.addEventListener("hashchange", render);
renderNav();
render();
