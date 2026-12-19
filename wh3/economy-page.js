window.ECONOMY_TOC = [
  { id: "e-calc", title: "交互式战后/劫掠/烧城/贸易计算器" },
  { id: "e-base", title: "一、背景收入与 9.x 补给线源码" },
  { id: "e-loot", title: "二、战后收入公式与各族隐藏系数" },
  { id: "e-sack", title: "三、劫掠、占领与烧城全族倍率" },
  { id: "e-raid", title: "四、劫掠姿态与奴隶/苦工源码公式" },
  { id: "e-trade", title: "五、贸易双桶公式与商队/车队算法" },
  { id: "e-special", title: "六、异质经济模型专题（农奴/黑湾等）" },
  { id: "e-matrix", title: "全 25 族经济系数解包总表（可筛选）" }
];

window.RACE_ECON_DATA = [
  { race: "震旦天朝 (Grand Cathay)", group: "order", lootMod: 0, lootNote: "标准 100%", sackMult: 1.0, sackTrait: 0, razeMult: 0.2, razeTrait: 0, supply: "常规 (+1%/2%/4%)", trade: "极强 (外贸+象牙路商队)", special: "阴阳建筑联动；元伯石碑可窃取 2500 背景收入" },
  { race: "帝国 (The Empire)", group: "order", lootMod: -50, lootNote: "隐藏 -50%", sackMult: 1.0, sackTrait: 0, razeMult: 0.2, razeTrait: 0, supply: "常规 (+1%/2%/4%)", trade: "强 (高行省基建+特产)", special: "战后底池减半，靠税收、贸易与选帝侯体系支撑" },
  { race: "矮人 (Dwarfs)", group: "order", lootMod: -60, lootNote: "隐藏 -60%", sackMult: 1.0, sackTrait: 0, razeMult: 0.2, razeTrait: 0, supply: "常规 (+1%/2%/4%)", trade: "极强 (高产矿山+深层建筑)", special: "战后惩罚最重(-60%)，靠金矿、贸易与深层(The Deeps)暴富" },
  { race: "高等精灵 (High Elves)", group: "order", lootMod: 0, lootNote: "标准 100%", sackMult: 1.0, sackTrait: 0, razeMult: 0.2, razeTrait: 0, supply: "常规 (+1%/2%/4%)", trade: "T0 霸主 (贸易视野+关税侍女)", special: "无战后惩罚！高公共秩序赋能全产值与顶级外贸" },
  { race: "基斯里夫 (Kislev)", group: "order", lootMod: 0, lootNote: "标准 100%", sackMult: 1.0, sackTrait: 0, razeMult: 0.2, razeTrait: 0, supply: "常规 (+1%/2%/4%)", trade: "中上 (埃伦格勒巨港)", special: "无战后惩罚，三大都城高产值配合以战养战度过前期" },
  { race: "巴托尼亚 (Bretonnia)", group: "special", lootMod: -50, lootNote: "隐藏 -50%", sackMult: 1.0, sackTrait: 100, razeMult: 0.2, razeTrait: 0, supply: "完全豁免补给线！", trade: "中上 (无补给线纯利润)", special: "农奴上限=城数×2+6；底层虽有+100%劫掠但扣骑士道" },
  { race: "蜥蜴人 (Lizardmen)", group: "order", lootMod: 0, lootNote: "标准 100%", sackMult: 1.0, sackTrait: 0, razeMult: 0.2, razeTrait: 0, supply: "常规 (+1%/2%/4%)", trade: "中 (灵脉网放大产金)", special: "高阶灵脉网络放大全行省建筑产值，金矿收益极高" },
  { race: "木精灵 (Wood Elves)", group: "raider", lootMod: 0, lootNote: "标准 100% (官职+25%)", sackMult: 1.0, sackTrait: 0, razeMult: 2.0, razeTrait: 0, supply: "常规 (+1%/2%/4%)", trade: "中 (可与秩序签贸易)", special: "全游第一烧城王！非接壤城烧城乘数 2.0 (普通族10倍)，配官职再翻倍" },
  { race: "恐虐 (Khorne)", group: "raider", lootMod: 0, lootNote: "标准 100% + 高技能加成", sackMult: 2.0, sackTrait: 0, razeMult: 0.4, razeTrait: 0, supply: "常规 (血军免补给线)", trade: "禁止常规贸易", special: "劫掠基础乘数高达 2.0！本土建筑低产，纯靠劫掠+战后+颅骨滚雪球" },
  { race: "绿皮 (Greenskins)", group: "raider", lootMod: 0, lootNote: "标准 100% (铁皮+30%)", sackMult: 1.0, sackTrait: 100, razeMult: 0.2, razeTrait: 0, supply: "常规 (Waaagh军免费)", trade: "禁止常规贸易", special: "隐藏自带 +100% 劫掠、+100% 掳掠占领、+100% 陆海劫掠姿态！" },
  { race: "混沌勇士 (Warriors of Chaos)", group: "raider", lootMod: 0, lootNote: "标准 100%", sackMult: 0.5, sackTrait: 100, razeMult: 0.1, razeTrait: 0, supply: "完全豁免补给线！", trade: "特定资源可贸易", special: "黑暗要塞超高单城产值 + 免补给线 + 隐藏+100%劫掠/掳掠" },
  { race: "诺斯卡 (Norsca)", group: "raider", lootMod: 0, lootNote: "标准 100% (索隆格+10%)", sackMult: 1.6, sackTrait: 0, razeMult: 0.2, razeTrait: 0, supply: "常规 (+1%/2%/4%)", trade: "可贸易 (港口极强)", special: "劫掠基础乘数 1.6！劫掠姿态直接减免自身 -30% 维护费" },
  { race: "野兽人 (Beastmen)", group: "zero", lootMod: 10, lootNote: "隐藏 +10% (月相+50%)", sackMult: 0, sackTrait: 0, razeMult: 1.0, razeTrait: 10, supply: "0 维护费 / 免补给线", trade: "禁止贸易", special: "全军 -1000% 维护费！掠夺毁城乘数 1.0×1.1=1.10 (普通烧城5.5倍)" },
  { race: "黑暗精灵 (Dark Elves)", group: "slave", lootMod: 0, lootNote: "标准 100% + 大量奴隶", sackMult: 1.0, sackTrait: 0, razeMult: 0.2, razeTrait: 0, supply: "常规 (黑方舟免补给线!)", trade: "中上", special: "黑色方舟免补给线且减维护费 + 劫掠/战后奴隶加速全境基建与产金" },
  { race: "混沌矮人 (Chaos Dwarfs)", group: "slave", lootMod: -60, lootNote: "隐藏 -60% (转抓苦工)", sackMult: 0.3, sackTrait: 0, razeMult: 0.3, razeTrait: 0, supply: "完全豁免补给线！", trade: "强 (外贸+军械车队)", special: "战后金币-60%、劫掠烧城仅0.3倍，靠苦工→原材料→工厂/金库工业链印钞" },
  { race: "斯卡文鼠人 (Skaven)", group: "parasite", lootMod: 0, lootNote: "标准 100% (饥荒-25%)", sackMult: 1.0, sackTrait: 0, razeMult: 0.2, razeTrait: 0, supply: "常规 (+1%/2%/4%)", trade: "弱", special: "所有建筑皆产金 + 地下帝国寄生全球巨富省会每回合抽成 50%" },
  { race: "吸血鬼海岸 (Vampire Coast)", group: "parasite", lootMod: -50, lootNote: "隐藏 -50%", sackMult: 1.0, sackTrait: 0, razeMult: 1.0, razeTrait: 0, supply: "常规 (传奇船长半游牧)", trade: "可贸易", special: "建海盗黑湾拿 0.5x 劫掠金并永久抽敌城 50% 产值；烧城乘数高达 1.0" },
  { race: "吸血鬼伯爵 (Vampire Counts)", group: "special", lootMod: -50, lootNote: "隐藏 -50%", sackMult: 1.0, sackTrait: 0, razeMult: 0.2, razeTrait: 0, supply: "常规 (+1%/2%/4%)", trade: "弱", special: "战后减半，前期靠免费骷髅/僵尸低成本铺军，中后期靠高阶主城死灵塔产金" },
  { race: "古墓王 (Tomb Kings)", group: "zero", lootMod: -70, lootNote: "随难度 0% 至 -70%", sackMult: 1.0, sackTrait: -70, razeMult: 0.2, razeTrait: -70, supply: "0 维护费 / 免补给线", trade: "中 (特殊资源造装备)", special: "-100% 背景收入，传奇难度战后与劫掠均 -70%，但全军 0 维护 0 招募费" },
  { race: "纳迦什亡灵军团 (9.0 新增)", group: "special", lootMod: -50, lootNote: "随难度 -30% 至 -50%", sackMult: 1.0, sackTrait: 0, razeMult: 0.2, razeTrait: 0, supply: "常规 (召唤军免费)", trade: "弱", special: "9.0.3 黑金字塔早期节点 -40% 维护费；战后惩罚随难度在 -30%~-50% 动态缩放" },
  { race: "食人魔王国 (Ogre Kingdoms)", group: "raider", lootMod: 0, lootNote: "标准 100% (契约+20%)", sackMult: 1.0, sackTrait: 0, razeMult: 0.2, razeTrait: 0, supply: "常规 (营地免补给线!)", trade: "可贸易", special: "大型营地免补给线且大幅减驻军维护费 + 悬赏契约丰厚赏金" },
  { race: "奸奇 (Tzeentch)", group: "order", lootMod: 0, lootNote: "标准 100%", sackMult: 1.0, sackTrait: 0, razeMult: 0.2, razeTrait: 0, supply: "常规 (+1%/2%/4%)", trade: "不可与常规凡人直贸", special: "高魔风储量增幅行省产值；欺诈者(Changeling)寄生诡计经济且烧城 0.8x" },
  { race: "纳垢 (Nurgle)", group: "special", lootMod: 0, lootNote: "标准 100%", sackMult: 1.0, sackTrait: 0, razeMult: 0.2, razeTrait: 0, supply: "常规 (+1%/2%/4%)", trade: "禁止常规贸易", special: "周期性建筑循环产金波动大，极度依赖战后全额战利品与劫掠回血" },
  { race: "色孽 (Slaanesh)", group: "slave", lootMod: 0, lootNote: "标准 100%", sackMult: 1.0, sackTrait: 0, razeMult: 0.2, razeTrait: 0, supply: "常规 (信徒军免补给线)", trade: "可强迫附庸纳贡", special: "高控制度/低控制度增幅产金 + 大量强迫附庸外交进贡（假面烧城乘数 1.0）" },
  { race: "混沌恶魔 / 恶魔亲王 (Daemons)", group: "raider", lootMod: 0, lootNote: "标准 100% + 献祭加成", sackMult: 1.0, sackTrait: 0, razeMult: 0.2, razeTrait: 0, supply: "常规 (+1%/2%/4%)", trade: "禁止常规贸易", special: "占领城镇可奉献给四神切换不同产金/驻军体系，以战养战强化混沌荣耀" }
];

window.ECONOMY_HTML = `
<div class="hero">
  <div class="hero-tags">
    <span class="badge badge-gold">本地 db.pack & data_script.pack 实测解包</span>
    <span class="badge badge-crimson">揭秘 UI 隐藏种族系数</span>
    <span class="badge badge-jade">同步 9.0.3 / 9.1 最新经济表</span>
  </div>
  <h1>《全面战争：战锤3》全派系经济机制与解包数据百科</h1>
  <p>直接解包游戏目录 <code>data\\db.pack</code>（<code>campaign_variables</code>、<code>resources_tables</code>、<code>effect_bundles</code>、<code>culture_settlement_occupation_options</code>）与 <code>data_script.pack</code> Lua 源码，结合社区逆向实测，完整拆解战后收入、劫掠、烧城、贸易与异质经济公式。</p>
</div>

<section class="section-card" id="e-calc">
  <h2><span>交互式战后战利品 & 攻城（劫掠 vs 烧城）& 贸易模拟器</span><span class="badge badge-gold">解包数据驱动</span></h2>
  <div class="calc-grid">
    <div class="calc-panel">
      <div class="calc-row">
        <div class="calc-label"><span>选择你的派系种族</span><span id="v-erace-tag">标准 100%</span></div>
        <select id="in-erace"></select>
      </div>
      <div class="calc-row">
        <div class="calc-label"><span>击杀敌军模组总招募造价</span><span id="v-killval">12,000</span></div>
        <input type="range" id="in-killval" min="1000" max="60000" step="500" value="12000" />
      </div>
      <div class="calc-row">
        <div class="calc-label"><span>溃逃未死敌军单位造价 + 事务官等级</span><span id="v-routval">3,000</span></div>
        <input type="range" id="in-routval" min="0" max="20000" step="500" value="3000" />
      </div>
      <div class="calc-row">
        <div class="calc-label"><span>领主蓝线/科技/随从“战后战利品加成”</span><span id="v-lootbuff">+25%</span></div>
        <input type="range" id="in-lootbuff" min="0" max="150" step="5" value="25" />
      </div>
      <div class="calc-row">
        <div class="calc-label"><span>目标城市建筑累计基础价值池 (V_city)</span><span id="v-cityval">16,000</span></div>
        <input type="range" id="in-cityval" min="2000" max="80000" step="1000" value="16000" />
      </div>
      <div class="calc-row">
        <div class="calc-label"><span>技能/科技“劫掠/烧城额外加成”</span><span id="v-sackbuff">+0%</span></div>
        <input type="range" id="in-sackbuff" min="0" max="150" step="5" value="0" />
      </div>
    </div>

    <div class="calc-panel">
      <div class="stat-cards">
        <div class="stat-box">
          <div class="stat-box-label">战后战利品 (不含赎金)</div>
          <div class="stat-box-val hl" id="out-pbloot">1,688</div>
        </div>
        <div class="stat-box">
          <div class="stat-box-label">选“索取赎金”总计约</div>
          <div class="stat-box-val pos" id="out-pbransom">2,888</div>
        </div>
        <div class="stat-box">
          <div class="stat-box-label">攻城：劫掠 (Sack)</div>
          <div class="stat-box-val hl" id="out-sack">8,000</div>
        </div>
        <div class="stat-box">
          <div class="stat-box-label">攻城：直接烧城 (Raze)</div>
          <div class="stat-box-val neg" id="out-raze">1,600</div>
        </div>
      </div>
      <div class="formula-box" style="margin:0;">
        <span class="formula-label">当前种族解包系数诊断</span>
        <div id="out-econ-note"></div>
      </div>
    </div>

    <div class="calc-panel">
      <div style="font-weight:700; font-size:0.9rem; color:var(--gold); margin-bottom:0.6rem;">外贸出口 & 震旦/混矮商队速算</div>
      <div class="calc-row">
        <div class="calc-label"><span>已售出特产总箱数 (全特产统一 50 金/箱)</span><span id="v-crates">80 箱</span></div>
        <input type="range" id="in-crates" min="0" max="500" step="5" value="80" />
      </div>
      <div class="calc-row">
        <div class="calc-label"><span>基础贸易关税总额 (Tariffs)</span><span id="v-tariff">350</span></div>
        <input type="range" id="in-tariff" min="50" max="3000" step="50" value="350" />
      </div>
      <div class="calc-row">
        <div class="calc-label"><span>派系贸易收入加成 (%)</span><span id="v-tradebuff">+20%</span></div>
        <input type="range" id="in-tradebuff" min="0" max="150" step="5" value="20" />
      </div>
      <div class="calc-row">
        <div class="calc-label"><span>商队路程回合数 (1000 基础货值)</span><span id="v-cdur">10 回合 (+77%)</span></div>
        <input type="range" id="in-cdur" min="4" max="14" step="1" value="10" />
      </div>
      <div class="stat-cards" style="margin-bottom:0; margin-top:0.5rem;">
        <div class="stat-box">
          <div class="stat-box-label">每回合外贸总收入</div>
          <div class="stat-box-val pos" id="out-trade">5,150</div>
        </div>
        <div class="stat-box">
          <div class="stat-box-label">商队单趟基础回款</div>
          <div class="stat-box-val hl" id="out-caravan">3,540</div>
        </div>
      </div>
    </div>
  </div>
</section>

<section class="section-card" id="e-base">
  <h2><span>第一章：财政底座——背景收入、赋税与 9.x 补给线源码</span></h2>
  <h3>1.1 派系背景收入（Background Income）</h3>
  <ul>
    <li><strong>全局基准</strong>：解包 <code>campaign_variables_tables</code> 中 <code>faction_gdp_other = 3000</code>（主流派系玩家默认实得基础背景收入为 <strong>2,500 ~ 3,000 金/回合</strong>，简单难度开局额外补 <code>+2,000</code>，普通难度 <code>+1,000</code>）。即使你只剩 1 座小村，这笔保底钱也能养活第一支基础军队。</li>
    <li><strong>古墓王唯一清零</strong>：解包 <code>wh2_dlc09_faction_trait_tomb_kings</code> 带有隐藏词条 <code>background_income_mod = -100%</code>，背景收入被扣光，但换来了全军 <code>upkeep = -1000%</code>（永久 0 维护费、0 募兵费）。</li>
  </ul>

  <h3>1.2 补给线惩罚（Supply Lines —— 解包 <code>wh_campaign_setup.lua:1214-1300</code>）</h3>
  <p>每招募第 <code>N</code> 支常规军队（<code>N ≥ 2</code>），全军所有单位基础维护费增加 <code>(N - 1) × 难度惩罚系数</code>。相比《战锤2》传奇难度残暴的每队 +15%，《战锤3》极难/传奇仅 <strong>+4%</strong>，彻底解放了多线分兵战术：</p>
  <div class="table-wrap">
    <table>
      <thead>
        <tr><th>战役难度</th><th>每多 1 支常规军队的全局维护费惩罚</th><th>完全豁免补给线的种族与特殊编制（源码白名单）</th></tr>
      </thead>
      <tbody>
        <tr><td>简单 / 普通 (Easy / Normal)</td><td class="num pos">+1% / 队</td><td rowspan="3">
          <strong>免补给线五大种族</strong>：巴托尼亚、混沌勇士、混沌矮人、古墓王、野兽人。<br/>
          <strong>源码豁免特殊编制</strong>（不增加计数也不吃惩罚）：暗精<strong>黑色方舟</strong>、<strong>高崔克</strong>、震旦<strong>商队</strong>、混矮<strong>车队</strong>、食人魔<strong>营地</strong>、恐虐<strong>血军</strong>、色孽<strong>信徒军</strong>、绿皮<strong>Waaagh!附庸军</strong>。
        </td></tr>
        <tr><td>困难 (Hard)</td><td class="num hl">+2% / 队</td></tr>
        <tr><td>极难 / 传奇 (Very Hard / Legendary)</td><td class="num neg">+4% / 队</td></tr>
      </tbody>
    </table>
  </div>
</section>

<section class="section-card" id="e-loot">
  <h2><span>第二章：战后收入（Post-Battle Loot）底层公式与各族隐藏系数</span></h2>
  <h3>2.1 解包战后现金双层结算公式</h3>
  <p>打赢一场野战或攻城战后，系统先发一笔<strong>无条件到账的“基础战后战利品”</strong>，随后若你在三选一战俘处置中点击“索取赎金/贩卖俘虏”，再额外发第二笔<strong>“战俘赎金”</strong>：</p>
  <div class="formula-box">
    <span class="formula-label">解包 campaign_variables_tables 第 189、639-641 行</span>
    1. 基础战利品底池 L_base = (0.10 × 敌军阵亡模组总招募造价) + (0.05 × 敌军溃逃存活单位造价) + (50 × 敌方参战事务官总等级)<br/>
    2. 实得战后战利品 = L_base × ( 1 + M_种族隐藏系数 + M_领主蓝线/科技/随从加成 )<br/>
    3. 战俘赎金选项额外现金 ≈ 被俘敌军模组总造价 × 10% (captured_units_prize_money_percent = 10)
  </div>
  <ul>
    <li><strong>追杀白旗就是捡真金白银</strong>：敌军高阶兵（如神选者、巨龙）如果亮白旗跑掉没被你追死，不仅少拿 <code>10%</code> 阵亡底池，<strong>战俘数量（Captives）更是严格挂钩你在敌军白旗溃逃阶段追上砍死的模组数</strong>！但打亡灵/恶魔时，因其原地崩解不走常规白旗被俘逻辑，赎金收益天然偏低。</li>
    <li><strong>战俘回血上限随难度递减</strong>：选“征募/奴役回血”时，每名俘虏恢复 <strong>30 点 HP</strong>（<code>enslave_captives_hitpoints_replenished_per_man_captured = 30</code>），单场最大回血上限按难度锁死为：<strong>简单 20% / 普通 15% / 困难 12% / 极难 10% / 传奇 8%</strong>！</li>
  </ul>

  <h3>2.2 为什么帝国/矮人打仗不赚钱，绿皮/震旦越打越富？（隐藏系数揭秘）</h3>
  <p>解包 <code>effect_bundles_to_effects_junctions_tables</code> 发现，CA 给部分老牌种族挂载了 <code>faction_to_faction_own_unseen</code>（<strong>UI 界面完全不可见！</strong>）的全局战后惩罚：</p>
  <ul>
    <li><strong>矮人 & 混沌矮人</strong>：隐藏自带 <strong class="neg">-60%</strong>（仅拿 <code>0.4x</code> 底池；混矮改为掠夺苦工）；</li>
    <li><strong>帝国、巴托尼亚、吸血鬼伯爵、吸血鬼海岸</strong>：隐藏自带 <strong class="neg">-50%</strong>（仅拿 <code>0.5x</code> 底池）；</li>
    <li><strong>纳迦什（9.0/9.0.3 新增脚本缩放）</strong>：简单 <code>-30%</code>、普通 <code>-40%</code>、困难 <code>-45%</code>、极难/传奇 <strong class="neg">-50%</strong>；</li>
    <li><strong>古墓王</strong>：简单 <code>0%</code>、普通 <code>-20%</code>、困难 <code>-50%</code>、极难 <code>-60%</code>、传奇 <strong class="neg">-70%</strong>（仅剩 <code>0.3x</code>）；</li>
    <li><strong>高精、暗精、蜥蜴人、鼠人、木精、绿皮、混勇、诺斯卡、震旦、基斯里夫、食人魔、四神恶魔</strong>：<strong>均为 <code>0%</code> 无任何惩罚（<code>1.0x</code> 满额底池）</strong>！野兽人更是隐藏自带 <strong class="pos">+10%</strong>（配合月相直冲 <code>1.6x</code>）！</li>
  </ul>
  <div class="callout callout-tip">
    <div class="callout-title">加算乘区神级技巧：被隐藏减半的种族点“战后战利品”收益反而翻倍！</div>
    除混沌矮人使用独立 <code>_mod_base</code> 外，帝国（<code>-50%</code>）与矮人（<code>-60%</code>）的隐藏惩罚与领主技能处于<strong>同一加算乘区</strong>！当矮人领主叠出 <code>+40% 战后战利品</code> 时，实际系数从 <code>0.40</code> 跃升至 <code>0.80</code>——<strong>真金白银到手直接翻了整整一倍（+100% 相对收益）</strong>！
  </div>
</section>

<section class="section-card" id="e-sack">
  <h2><span>第三章：攻城结算——劫掠（Sack）、掳掠占领与烧城（Raze）全族解包</span></h2>
  <h3>3.1 城市价值池与“10 回合肥羊恢复定律”</h3>
  <div class="formula-box">
    <span class="formula-label">解包 campaign_variables_tables & culture_settlement_occupation_options_tables</span>
    实得攻城现金 = 城市建筑累计价值池 V_city × 全局动作基准 (0.5) × 种族动作专属乘数 (lootMult) × ( 1 + 种族隐藏天赋 + 技能/科技加成 )
  </div>
  <ul>
    <li><strong>切忌连锤同一座空城刷钱</strong>：解包常量 <code>settlement_loot_value_multiplier_replenish_per_round = 0.1</code>——城市被劫掠后，不仅建筑承受 <code>75% ± 15%</code> 损毁并降 1 级，其可劫掠价值倍率每回合仅恢复 <strong>10%</strong>（需 10 个回合才恢复满额）。</li>
    <li><strong>标准定居种族头号误区——直接点烧城血亏 80%！</strong>：解包证实，帝国、震旦、高精、暗精、矮人、基斯里夫、鼠人、绿皮等绝大多数种族的<strong>劫掠（Sack）专属乘数为 <code>1.0</code>，而直接烧城（Raze）专属乘数仅为 <code>0.2</code>（只有劫掠的五分之一！）</strong>。如果不想要某块红地，正确操作永远是：<strong>本回合先点“劫掠（Sack）”拿走 100% 巨款 → 下回合再烧城，或低价占领后通过外交“转让定居点”卖给邻近 AI 换取巨款与同盟！</strong></li>
  </ul>

  <h3>3.2 攻城收益特殊种族排行榜（解包 <code>lootMult × 种族隐藏天赋</code>）</h3>
  <div class="table-wrap">
    <table>
      <thead>
        <tr><th>排名与种族</th><th>劫掠 (Sack) 实际倍率</th><th>烧城 (Raze) 实际倍率</th><th>底层解包机制说明</th></tr>
      </thead>
      <tbody>
        <tr><td><strong>1. 木精灵 (烧城特化)</strong></td><td class="num">100% (1.0)</td><td class="num pos">200% (lootMult=2.0！)</td><td>非森林接壤城烧城底池高达普通族 10 倍，挂上狂猎之主官职(+100%)一城烧出五六万金！</td></tr>
        <tr><td><strong>2. 恐虐 (劫掠特化)</strong></td><td class="num pos">200% (lootMult=2.0！)</td><td class="num">40% (0.4 + 颅骨/血军)</td><td>全游最高裸劫掠乘数 <code>2.0</code>；先劫掠大城提款，再烧城召唤血军永动推进</td></tr>
        <tr><td><strong>3. 绿皮 (双料暴利)</strong></td><td class="num pos">200% (1.0 × 隐藏+100%)</td><td class="num neg">20% (0.2)</td><td><code>faction_trait_greenskins</code> 隐藏白送 +100% 劫掠与 +100% 掳掠占领！叠搞毛桩子瞬间暴富</td></tr>
        <tr><td><strong>4. 诺斯卡 (海盗提款)</strong></td><td class="num pos">160% (lootMult=1.6)</td><td class="num neg">20% (0.2 + 四神献祭)</td><td>天生 1.6 倍劫掠底池，沿海洗劫大港效率极高</td></tr>
        <tr><td><strong>5. 野兽人 (毁城专精)</strong></td><td class="num">—</td><td class="num pos">110% (掠夺毁城 1.0×1.1)</td><td>选“掠夺并毁城”享受 1.0 乘数 + 10% 种族天赋（亵渎毁城仅 0.2，立赫德石为 0）</td></tr>
        <tr><td><strong>6. 吸血鬼海岸 / 色孽假面</strong></td><td class="num">100% (建黑湾 50%)</td><td class="num pos">100% (lootMult=1.0)</td><td>烧城不打二折保留 100%；欺诈者(Changeling)烧城亦高达 80% (0.8)</td></tr>
        <tr><td><strong>7. 混沌矮人 (苦工转化)</strong></td><td class="num neg">30% (lootMult=0.3)</td><td class="num neg">30% (lootMult=0.3)</td><td>攻城直接金币被压至 30%，核心收益为掠夺成百上千苦工投入矿厂</td></tr>
      </tbody>
    </table>
  </div>
</section>

<section class="section-card" id="e-raid">
  <h2><span>第四章：劫掠姿态（Raiding Stance）与奴隶/苦工源码公式</span></h2>
  <h3>4.1 常规金币劫掠规则</h3>
  <ul>
    <li><strong>只看脚下单一地区（Region）GDP</strong>：解包常量 <code>raid_settlement_gdp_income_percentage = 25</code>、<code>raid_settlement_trade_income_percentage = 10</code>、<code>raid_settlement_building_value_exponent = 0.6</code>。站在富庶省会领地内劫掠收益远高于穷县城；若该城正被围城导致产值冻结，劫掠金也会随之暴跌。</li>
    <li><strong>按兵牌槽位（20/20）缩放，与兵种贵贱无关</strong>：20 队廉价哥布林与 20 队神选者抢到的基础金币完全一样！</li>
    <li><strong>同区多军递减与自劫掠惩罚</strong>：多支军队挤在同一地区劫掠按 <code>0.85^k</code> 递减；在自己领土开劫掠仅得 <strong>25%</strong>（<code>raid_own_faction_trade_route_value_mod = 0.25</code>）。绿皮、野兽人、混勇、巴托底层自带 <code>+100% 劫掠姿态收入</code>；诺斯卡劫掠姿态自带 <code>-30% 维护费</code>。</li>
  </ul>

  <h3>4.2 混沌矮人劫掠苦工 & 黑暗精灵劫掠奴隶精确源码公式</h3>
  <div class="formula-box">
    <span class="formula-label">解包 data_script.pack: wh3_dlc23_labour_raid.lua & wh3_campaign_def_slaves.lua</span>
    每回合掠得苦工/奴隶 = floor( ( (当地地区GDP ÷ 同区我方劫掠军数) × 军队兵牌数 ÷ 100 ) + 军队兵牌数 + (军队总战力值 ÷ 200000) )
  </div>
  <p>CA 设计师在 Lua 源码注释中明确说明：公式中间的 <code>+ 军队兵牌数</code> 保证了哪怕在 0 产值荒地，20 满编每回合也保底抢到至少 <strong>20 名苦工/奴隶</strong>；末尾极小的 <code>战力 ÷ 200000</code> 则让精锐部队比纯农奴队略微多抓几人。</p>
</section>

<section class="section-card" id="e-trade">
  <h2><span>第五章：贸易收入（Trade Income）与商队/车队算法</span></h2>
  <h3>5.1 颠覆二代老攻略的解包真相：全特产统一单价 50 金/箱！</h3>
  <div class="callout callout-info">
    <div class="callout-title">解包 resources_tables.bin 实锤纠偏</div>
    许多网上流传的旧表仍沿用《战锤2》的“铁 10 金、酒 12 金、宝石 20 金”。而解包《战锤3》最新 <code>resources_tables.bin</code> 证实：<strong>全部 17 种可贸易特产（动物、染料、宝石、金偶像、象牙、草药、黑曜石、毛皮、玻璃、生铁、铅、大理石、纺织品、木材、美酒、香料、饰品）的基础单价（unitPrice）已全部统一为 <code>50 金/箱</code>！</strong>（金矿 <code>res_gold</code> 单价为 0，因其直接提供高额本地固定产金）。
  </div>
  <div class="formula-box">
    <span class="formula-label">外交贸易每回合总收入公式</span>
    贸易总收入 = 基础关税 × (1 + 关税加成 + 0.5% × 持续回合数) + ( ∑ 实际出口特产箱数 × 50 ) × (1 + 贸易收入加成%)
  </div>
  <ul>
    <li><strong>进口需求上限（Demand Cap）</strong>：单个 AI 伙伴能吃下的特产箱数取决于其<strong>拥有的城镇数量</strong>。当你发现外交面板显示“资源出口比例 &lt; 100%”时，说明现有贸易伙伴买不动你的库存了——多签几个领土大国贸易伙伴即可瞬间拉满 100% 出口额！</li>
    <li><strong>无需连首都</strong>：《战锤3》已彻底废除二代“首都被围或海路不连首都即断绝全球贸易”的设定。</li>
  </ul>

  <h3>5.2 震旦商队 & 混沌矮人车队利润源码（<code>wh3_campaign_caravans_core.lua</code>）</h3>
  <ul>
    <li><strong>路程回合溢价表（<code>deal_duration_mods</code>）</strong>：4回合 <code>+0%</code>、6回合 <code>+21%</code>、8回合 <code>+46%</code>、10回合 <code>+77%</code>、12回合 <code>+114%</code>、<strong>14回合高达 <code>+159%</code></strong>！（混矮车队额外乘 <code>0.9~1.2</code> 随机波动）。</li>
    <li><strong>供需暴跌与回暖机制</strong>：商队抵达某终点成交货值 <code>Cargo</code> 后，该终点需求立刻扣除 <strong><code>-floor(Cargo / 18)</code></strong>（最低跌至 <code>-60%</code>）；同时全图所有终点每回合自动回暖 <strong><code>+2%</code></strong>（最高涨至 <strong><code>+200%</code></strong>）。<strong>轮换不同远途终点发车，才能每趟吃满高溢价并集齐各终点专属神装！</strong></li>
  </ul>
</section>

<section class="section-card" id="e-special">
  <h2><span>第六章：异质经济模型专题速查</span></h2>
  <ul>
    <li><strong>巴托尼亚农奴经济（解包 <code>wh_dlc07_peasant_economy.lua</code>）</strong>：免费农奴兵牌额度 = <code>拥有城镇数 × 2 + 6（派系基础）</code>。包括农奴弓手、投石机、步战侍从、圣骸匣在内共 16 种兵牌计入农奴；一旦超编，全境农业收入按超出百分比等比扣除（最高 <code>-100%</code>），<strong>但工业路线建筑与金矿完全不受农奴超编影响</strong>！</li>
    <li><strong>混沌矮人三角工业链</strong>：野战/劫掠抓<strong>苦工（Labour）</strong> → 投入露天矿场产出<strong>原材料（Raw Materials）</strong> → 泵入工厂转化为<strong>军备（解锁兵种上限与地狱熔炉）</strong>与高额金库税收。</li>
    <li><strong>鼠人地下城 & 海岸海盗黑湾寄生流</strong>：优先派事务官在<strong>洛瑟恩、马里恩堡、巍京、卡拉兹·阿·卡拉克、纳迦隆德</strong>等 AI 巨富省会建立“抽取 50% 城市收入”建筑，白嫖高难度 AI 的产值加成，单城每回合稳定提款 1,500~3,000+ 金！</li>
  </ul>
</section>

<section class="section-card" id="e-matrix">
  <h2><span>全 24 族经济系数解包总表（支持分类筛选）</span></h2>
  <div class="pill-bar" id="econ-pills">
    <button class="pill-btn active" data-group="all">全部种族 (24)</button>
    <button class="pill-btn" data-group="order">贸易与税收秩序系</button>
    <button class="pill-btn" data-group="raider">以战养战掠夺/毁城系</button>
    <button class="pill-btn" data-group="slave">奴隶/苦工/附庸系</button>
    <button class="pill-btn" data-group="parasite">地下城/黑湾寄生系</button>
    <button class="pill-btn" data-group="zero">零维护费特殊系</button>
    <button class="pill-btn" data-group="special">其他混合机制系</button>
  </div>
  <div class="table-wrap">
    <table id="race-econ-table">
      <thead>
        <tr>
          <th>种族 / 派系</th>
          <th>战后战利品隐藏系数</th>
          <th>劫掠 (Sack) 倍率</th>
          <th>烧城 (Raze) 倍率</th>
          <th>补给线规则</th>
          <th>贸易能力</th>
          <th>核心发财手段与解包备注</th>
        </tr>
      </thead>
      <tbody id="race-econ-tbody"></tbody>
    </table>
  </div>
</section>
`;
