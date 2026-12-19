window.COMBAT_TOC = [
  { id: "c-calc", title: "交互式伤害与抗性模拟器" },
  { id: "c-index", title: "导读：讲武堂全集对照表" },
  { id: "c-melee", title: "一、近战面板与命中结算" },
  { id: "c-armour", title: "二、护甲、伤害类型与抗性" },
  { id: "c-charge", title: "三、冲锋、冲击骑兵与战车" },
  { id: "c-splash", title: "四、溅射机制与怪步/怪骑" },
  { id: "c-ranged", title: "五、远程规则、火枪与游射" },
  { id: "c-terrain", title: "六、地形、反斜面与扛射运动战" },
  { id: "c-magic", title: "七、法术机制、蓝量与法伤" },
  { id: "c-morale", title: "八、士气、惊骇崩盘与追逃" },
  { id: "c-patches", title: "附录一：1.1–9.1 机制补丁演进" },
  { id: "c-check", title: "附录二：指挥官实战检查清单" }
];

window.COMBAT_HTML = `
<div class="hero">
  <div class="hero-tags">
    <span class="badge badge-gold">【巍京讲武堂】全集整理</span>
    <span class="badge badge-jade">同步至 9.0.3 / 9.1 补丁</span>
    <span class="badge badge-azure">_kv_rules 底层公式核验</span>
  </div>
  <h1>《全面战争：战锤3》战斗机制与实战战术手册</h1>
  <p>以 B 站 UP 主 <strong>代号GYT-战研所</strong>【巍京讲武堂】第 1～10 节正篇及番外实测、反斜面破直射、扛射运动战为核心骨架，融合底层数据库解包公式与 1.1 至 9.1 版本机制演进编写。</p>
</div>

<section class="section-card" id="c-calc">
  <h2><span>实时近战命中、护甲减免与有效生命值（EHP）模拟器</span><span class="badge badge-azure">交互工具</span></h2>
  <div class="calc-grid">
    <div class="calc-panel">
      <div class="calc-row">
        <div class="calc-label"><span>攻击方近战攻击 (MA)</span><span id="v-ma">42</span></div>
        <input type="range" id="in-ma" min="5" max="120" value="42" />
      </div>
      <div class="calc-row">
        <div class="calc-label"><span>基础武器伤害 (Base WS)</span><span id="v-base">28</span></div>
        <input type="range" id="in-base" min="0" max="300" value="28" />
      </div>
      <div class="calc-row">
        <div class="calc-label"><span>破甲武器伤害 (AP WS)</span><span id="v-ap">18</span></div>
        <input type="range" id="in-ap" min="0" max="400" value="18" />
      </div>
      <div class="calc-row">
        <div class="calc-label"><span>反大/反步 + 当前冲锋加成</span><span id="v-bonus">20</span></div>
        <input type="range" id="in-bonus" min="0" max="140" value="20" />
      </div>
      <div class="calc-row">
        <div class="calc-label"><span>高地伤害修正 (%)</span><span id="v-elev">0%</span></div>
        <input type="range" id="in-elev" min="-30" max="30" value="0" />
      </div>
      <div class="calc-row" style="flex-direction:row; gap:1rem; flex-wrap:wrap; margin-top:0.5rem;">
        <label style="font-size:0.83rem; cursor:pointer;"><input type="checkbox" id="in-mag" /> 魔法攻击 (破除物抗)</label>
        <label style="font-size:0.83rem; cursor:pointer;"><input type="checkbox" id="in-fire" /> 火焰攻击</label>
      </div>
    </div>

    <div class="calc-panel">
      <div class="calc-row">
        <div class="calc-label"><span>受击方近战防御 (MD)</span><span id="v-md">38</span></div>
        <input type="range" id="in-md" min="0" max="120" value="38" />
      </div>
      <div class="calc-row">
        <div class="calc-label"><span>受击朝向</span><span id="v-face-txt">正面 (100% MD)</span></div>
        <select id="in-face">
          <option value="1">正面受击 (保留 100% 近防)</option>
          <option value="0.6">侧面受击 (保留 60% 近防)</option>
          <option value="0.3">背面受击 (保留 30% 近防！)</option>
        </select>
      </div>
      <div class="calc-row">
        <div class="calc-label"><span>受击方护甲强度 (Armour)</span><span id="v-arm">100</span></div>
        <input type="range" id="in-arm" min="0" max="200" value="100" />
      </div>
      <div class="calc-row">
        <div class="calc-label"><span>特殊保护 (特保 Ward Save)</span><span id="v-ward">10%</span></div>
        <input type="range" id="in-ward" min="0" max="90" value="10" />
      </div>
      <div class="calc-row">
        <div class="calc-label"><span>物理抗性 (Phys Res)</span><span id="v-phys">20%</span></div>
        <input type="range" id="in-phys" min="0" max="90" value="20" />
      </div>
      <div class="calc-row">
        <div class="calc-label"><span>火焰抗性 (负数为火弱)</span><span id="v-fres">0%</span></div>
        <input type="range" id="in-fres" min="-40" max="90" value="0" />
      </div>
    </div>

    <div class="calc-panel" style="display:flex; flex-direction:column; justify-content:space-between;">
      <div>
        <div class="stat-cards">
          <div class="stat-box">
            <div class="stat-box-label">实际命中率</div>
            <div class="stat-box-val hl" id="out-hit">59%</div>
          </div>
          <div class="stat-box">
            <div class="stat-box-label">护甲期望减免基础伤</div>
            <div class="stat-box-val" id="out-arm">75.0%</div>
          </div>
          <div class="stat-box">
            <div class="stat-box-label">生效总抗性 (上限90%)</div>
            <div class="stat-box-val pos" id="out-res">30%</div>
          </div>
          <div class="stat-box">
            <div class="stat-box-label">抗性放大等效血量</div>
            <div class="stat-box-val" id="out-ehp">1.43x</div>
          </div>
        </div>
        <div class="formula-box" style="margin:0;">
          <span class="formula-label">单次挥击期望伤害明细</span>
          <div id="out-breakdown"></div>
        </div>
      </div>
      <p style="font-size:0.78rem; color:var(--text-muted); margin:0.6rem 0 0;">提示：勾选“魔法攻击”观察高物抗恶魔/灵体的期望承伤瞬间暴增；切换“背面受击”观察高近防重步兵被背刺时的命中率跃升。</p>
    </div>
  </div>
</section>

<section class="section-card" id="c-index">
  <h2><span>导读：【巍京讲武堂】原片课时与章节索引</span></h2>
  <div class="table-wrap">
    <table>
      <thead>
        <tr><th>手册模块</th><th>对应【巍京讲武堂】原片课时</th><th>核心解决的实战痛点</th></tr>
      </thead>
      <tbody>
        <tr><td><strong>第一章：近战面板与命中</strong></td><td>第七节：战锤3近战面板数据详解</td><td>误信面板“每10秒伤害”、忽略反大/反步同时加命中与按比例破甲、忽视爬梯/奔跑疲劳崩盘</td></tr>
        <tr><td><strong>第二章：护甲与抗性体系</strong></td><td>第十节（上）：抗性规则详解 + 跨集汇总</td><td>混淆二/三代“法术抗性”与“魔法攻击”、不理解 100 甲阈值与 80%→90% 抗性的翻倍收益</td></tr>
        <tr><td><strong>第三章：冲击骑兵与战车</strong></td><td>第一节：冲击骑兵 (<a href="https://www.bilibili.com/video/BV13d4y1Y7hF/" target="_blank" rel="noopener">BV13d4y1Y7hF</a>)；第四节：战车碰撞攻击；番外：坠落测试</td><td>骑兵黏人堆暴毙、不懂 13 秒冲锋衰减与站定质量乘区、战车按 J 原地掉头卡死、误判摔落伤害</td></tr>
        <tr><td><strong>第四章：溅射与怪步/怪骑</strong></td><td>第三节：怪步怪骑，溅射伤害机制与系统性应用</td><td>怪步单独抗线秒融、巨兽拍飞步兵却不死人、不懂“步兵藏怪步”与“怪步垫脚”</td></tr>
        <tr><td><strong>第五章：远程、火枪与游射</strong></td><td>第二节：步射火枪应用；第六节：机动远程规则；第八节：远程射击规则</td><td>火枪举枪发呆哑火、乱开自动规避近战、不懂校准距离与盾牌侧背盲区</td></tr>
        <tr><td><strong>第六章：地形与扛射运动战</strong></td><td>第五节：高度优势与地形词条；实战：反斜面破混矮直射；进阶：扛射运动战</td><td>平地一字长蛇对射换不过 AI、不会用树林废敌骑炮、不会用浅滩废敌步兵</td></tr>
        <tr><td><strong>第七章：法术机制与法伤</strong></td><td>第九节：法术机制详解，法强、蓝量与法术伤害原理</td><td>无脑超载亏蓝自爆、拿多模组直伤刮单体领主、9.0 隔墙盲放法术受限</td></tr>
        <tr><td><strong>第八章：士气规则与追逃</strong></td><td>第十节（下）：士气规则详解</td><td>不会打“恐怖炸弹”瞬秒白旗、放任白旗重整返场、不懂骗弹药打全军破敌</td></tr>
      </tbody>
    </table>
  </div>
</section>

<section class="section-card" id="c-melee">
  <h2><span>第一章：近战面板数据与命中结算（对应第七节）</span></h2>
  <p>在《战锤3》中，一切伤害均精确到<strong>单个实体模组（Entity）</strong>独立计算。单次近战挥砍的完整流水线如下：</p>
  <div class="flow-steps">
    <div class="flow-node">1. 动作命中帧</div><span class="flow-arrow">→</span>
    <div class="flow-node">2. 冲锋 + 反大/反步加成</div><span class="flow-arrow">→</span>
    <div class="flow-node">3. 命中掷骰 (35%+MA-MD)</div><span class="flow-arrow">→</span>
    <div class="flow-node">4. 溅射均摊 (÷N)</div><span class="flow-arrow">→</span>
    <div class="flow-node">5. 高地修正 (±30%)</div><span class="flow-arrow">→</span>
    <div class="flow-node">6. 护甲减免基础伤</div><span class="flow-arrow">→</span>
    <div class="flow-node">7. 抗性结算 (≤90%)</div>
  </div>

  <h3>1.1 命中率公式与背袭惩罚</h3>
  <div class="formula-box">
    <span class="formula-label">底层命中率公式 (_kv_rules_tables)</span>
    实际命中率 P_hit = clamp( 35% + 攻击方有效 MA - 受击方有效 MD , 8% , 90% )
  </div>
  <ul>
    <li><strong>攻防相等仅 35% 命中</strong>：双方同为 30 攻 30 防时，平均三刀才中一刀；上限锁死 <strong>90%</strong>，下限保底 <strong>8%</strong>（再肉的单体被几百杂兵围殴也会因 8% 保底命中慢性掉血）。</li>
    <li><strong>朝向对近战防御（MD）的折损</strong>：正面受击保留 <code>100% MD</code>；<strong>侧面受击仅保留 <code>60% MD</code></strong>（削减 40%）；<strong>背面受击仅保留 <code>30% MD</code></strong>（暴削 70%！60 防铁罐头背身只剩 18 防）。</li>
  </ul>

  <h3>1.2 武器威力、攻击间隔陷阱与“反大/反步”双重收益</h3>
  <ul>
    <li><strong>面板“每 10 秒伤害”误区</strong>：UI 按理论攻击间隔（常见 <code>3.8s~4.8s</code>）折算均值，但实战输出速度取决于<strong>攻击动画全长 + 攻击间隔 + 推挤寻路</strong>。动作干脆的单位实战输出远超花哨翻滚的巨兽。</li>
    <li><strong>反大型 / 反步兵（Bonus vs. Large / Infantry）的双重放大</strong>：若拥有 <code>+20 反大型</code>，面对马匹及更大体型目标时，<strong>不仅近战攻击（MA）+20，武器威力（WS）也同时 +20，且新增的 20 点威力严格按该单位原本的基础/破甲比例分配</strong>！高破甲戟兵的反大加成几乎全是实打实的破甲伤害。</li>
  </ul>

  <h3>1.3 关键接触效果与疲劳系统（Fatigue）</h3>
  <ul>
    <li><strong>四大核心接触减益</strong>（命中 1 点血即挂上，友军误伤同样给友军挂 Debuff！）：<strong>淬毒</strong>（<code>-15%</code> 移速与全伤害）、<strong>霜冻</strong>（<code>-30%~-35%</code> 移速）、<strong>破甲 Sundering</strong>（<code>-30</code> 护甲）、以及 9.0.3 强化的 <strong>阵型瓦解 Disorganized!</strong>（<code>-6</code> 士气，且<strong>直接剥夺“抵御大型冲锋/专家级抵御冲锋”</strong>，投石机砸一轮即可让骑兵正冲枪阵！）。</li>
    <li><strong>筋疲力竭（Exhausted）的毁灭性惩罚</strong>：移速 <code>-15%</code>、<strong>近战攻击 <code>-30%</code></strong>、近战防御 <code>-10%~-15%</code>、<strong>护甲强度 <code>-25%</code></strong>、冲锋加成 <code>-30%</code>、<strong>远程装填 <code>-35%</code></strong>！</li>
  </ul>
  <div class="callout callout-warn">
    <div class="callout-title">体力管理与 9.1 攻城梯子新规</div>
    ① 按 <code>R</code> 键切换<strong>步行推进完全不消耗体力</strong>；② 攀爬云梯会让满体力步兵登墙瞬间跌入“筋疲力竭”；③ <strong>9.1 攻城重做</strong>已默认移除步兵随身“屁股梯”（设置保留旧版开关），同时大幅提升了城门对小步兵/战犬啃门的抗性，攻城务必建造<strong>攻城塔（登墙不掉体力且防射击）</strong>、冲车或用火炮轰墙！
  </div>
</section>

<section class="section-card" id="c-armour">
  <h2><span>第二章：护甲、伤害类型与抗性减伤体系（对应第十节上）</span></h2>
  <h3>2.1 护甲随机减伤区间与 100 甲黄金阈值</h3>
  <div class="formula-box">
    <span class="formula-label">护甲减免公式（仅对基础伤害生效，破甲伤害 100% 无视护甲）</span>
    单次基础伤害减免率 ~ Uniform( 0.5 × 护甲% , min(100%, 1.0 × 护甲%) )
  </div>
  <div class="table-wrap">
    <table>
      <thead>
        <tr><th>护甲值</th><th>单次基础伤害减免浮动范围</th><th>数学期望减免率</th><th>实战定位与边际效应解析</th></tr>
      </thead>
      <tbody>
        <tr><td class="num">30 甲</td><td class="num">15% ~ 30%</td><td class="num">22.5%</td><td>轻甲单位，极怕无破甲弓箭齐射与轻骑洗礼</td></tr>
        <tr><td class="num">60 甲</td><td class="num">30% ~ 60%</td><td class="num">45.0%</td><td>中甲分水岭</td></tr>
        <tr><td class="num hl">100 甲</td><td class="num">50% ~ 100%</td><td class="num hl">75.0%</td><td><strong>黄金性价比点</strong>：0~100 甲每点稳定提供 0.75% 期望减伤</td></tr>
        <tr><td class="num">120 甲</td><td class="num">60% ~ 120% (超100按100计)</td><td class="num">86.7%</td><td>1/3 概率抽到 100~120 段直接全免，2/3 概率在 60%~100% 间均值 80%</td></tr>
        <tr><td class="num">150 甲</td><td class="num">75% ~ 150% (超100按100计)</td><td class="num">95.8%</td><td>超重甲铁罐头（神选者/铁锤勇士），非破甲武器彻底刮痧</td></tr>
        <tr><td class="num">200 甲</td><td class="num">100% ~ 100%</td><td class="num">100% (保底1点)</td><td>基础伤害理论全免（注：单次命中总伤害最低保底结算 1 点）</td></tr>
      </tbody>
    </table>
  </div>

  <h3>2.2 《战锤3》五大抗性与“魔攻 vs 法抗”解耦</h3>
  <ul>
    <li><strong>特殊保护（特保 / Ward Save）</strong>：全能减伤，减免一切物理、魔法、近战、远程与法术伤害。</li>
    <li><strong>物理抗性（Physical Res）</strong>：减免一切非魔法伤害；<strong>一旦攻击方带有“魔法攻击（Magical Attacks）”图标，受击方物抗直接归零失效！</strong></li>
    <li><strong>法术抗性（Spell Res —— 三代核心重做）</strong>：<strong>仅减免主动法术与类法术伤害技能</strong>，对带“魔法攻击”的普通平A和远程箭矢<strong>完全无效</strong>！（矮人高法抗防炸但照吃恶魔平A；恶魔高物抗极怕魔攻平A）。</li>
    <li><strong>远程抗性（Missile Res）</strong>：减免一切远程投射物与炮弹（无论物理或魔法），在盾牌格挡判定未通过后结算。</li>
    <li><strong>火焰抗性 / 弱点（Fire Res / Weakness）</strong>：带“再生”或木系单位自带 <code>20%~25% 火弱</code>，火攻与阳系法术对其造成额外增伤。</li>
    <li><strong>魔屏（Barrier）</strong>：蓝色护盾条同样享受护甲与抗性减免，脱离受击约 <strong>15 秒</strong>快速回满，反复拉扯等于无伤白嫖。</li>
  </ul>
  <div class="callout callout-danger">
    <div class="callout-title">抗性加算 90% 上限与“边际收益递增定律”</div>
    同乘区加算：<code>总抗性 = min(90%, 特保 + 物抗 + 远抗 + 法抗 + 火抗 - 火弱)</code>。从 0% 到 10% 抗性仅减伤 10%；但<strong>从 80% 堆到 90% 抗性，承受伤害直接从 20% 降为 10%（等效生命值翻倍！）</strong>。面对高物抗领主/恶魔，挂一个廉价“附魔武器（赋予魔法攻击）”即可瞬间废掉其全部物抗！
  </div>
</section>

<section class="section-card" id="c-charge">
  <h2><span>第三章：冲锋、冲击骑兵与战车碰撞机制（对应第一、四节及番外）</span></h2>
  <h3>3.1 骑兵与战车的“三重造伤机制”</h3>
  <ol>
    <li><strong>第一重：冲锋冲击伤害（Impact Damage / 撞击动能）</strong>——仅在大体型冲撞小体型瞬间触发，<strong>固定 70% 破甲伤害 + 30% 基础伤害</strong>（单次上限 70）：
      <div class="formula-box">Impact Damage = min( 70 , ( (冲锋方速度 + 受击方速度) × (冲锋方质量 / 受击方质量) )^0.8 × 0.6 )</div>
      切忌操作步兵迎着骑兵发起<strong>对冲</strong>！对冲不仅让步兵失去站定质量乘区，双方相对速度还会相加，导致前排瞬间蒸发。
    </li>
    <li><strong>第二重：冲锋加成（Charge Bonus）挥砍期</strong>——接敌后同时加到 <code>MA</code> 与 <code>WS（按原破甲比切分）</code>，在 <strong>13 秒内线性衰减至 0</strong>（<code>荣耀冲锋</code>延长至 26 秒；<code>毁灭侧翼</code>侧背冲锋数值翻倍）。通常第 1 刀吃 90%、第 2 刀吃 55%，<strong>接敌 8~10 秒是按 J 键或右键拉出重冲的黄金窗口</strong>！</li>
    <li><strong>第三重：碰撞攻击（Collision Attacks —— 第四节战车核心 & 5.1 补丁普及）</strong>——无需挥砍动画，贴身移动挤压时按内置目标池（<code>Max Targets</code> + <code>Cooldown</code>）自动高频出伤。<strong>战车微操铁律：撞穿敌阵不回头，画圆弧保持高速，严禁按 J 原地 180° 掉头减速卡死！</strong></li>
  </ol>

  <h3>3.2 击飞无敌帧与“斜坡坠落测试”真相（番外篇）</h3>
  <ul>
    <li><strong>无垂直摔落扣血</strong>：斜坡滑落或被击飞上天本身<strong>不产生摔落伤害</strong>；视觉上的“落地成盒”其实是在起飞瞬间已被冲击伤害判定致死（唯一真秒杀是坠出悬崖不可通行边界或城墙坍塌）。</li>
    <li><strong>倒地无敌帧陷阱</strong>：小体型领主被巨兽撞飞倒地期间免疫普通挥砍，抓步兵领主时避免用高击飞怪兽乱撞帮倒忙。</li>
  </ul>

  <h3>3.3 站定抵御冲锋（Bracing）与枪戟克制表</h3>
  <div class="table-wrap">
    <table>
      <thead>
        <tr><th>受击方状态</th><th>生效条件</th><th>质量（Mass）乘区</th><th>对敌方冲锋加成的影响</th></tr>
      </thead>
      <tbody>
        <tr><td>移动中 / 侧背受击</td><td>跑动中或被侧冲、背冲</td><td class="num neg">1.0x 基础质量</td><td>敌方吃满 100% 冲锋加成与高额撞击伤</td></tr>
        <tr><td>普通步兵站定</td><td>≥75% 模组静止 + 正面迎敌</td><td class="num">按排数最高 4.0x (8排满)</td><td>大幅压低撞击伤，但敌方仍保留冲锋加成</td></tr>
        <tr><td>抵御大型 / 所有冲锋</td><td>站定 + 正面迎击对应目标</td><td class="num pos">纵深乘区 × 2.0 倍质量</td><td class="pos">敌方冲锋加成直接归零！</td></tr>
        <tr><td>冲锋反弹 (如玉勇枪)</td><td>站定 + 正面迎击大型目标</td><td class="num pos">高倍率质量乘区</td><td class="hl">废除敌方冲锋加成，且自身伤害反获强化！</td></tr>
      </tbody>
    </table>
  </div>
</section>

<section class="section-card" id="c-splash">
  <h2><span>第四章：溅射伤害与怪步/怪骑系统性应用（对应第三节）</span></h2>
  <h3>4.1 溅射分摊（Splash Attack）为什么会“拍飞一片却不死人”？</h3>
  <ul>
    <li><strong>均摊而非复制</strong>：若怪步武器威力为 <code>120</code>，隐藏参数 <code>Splash Attack Max Attacks = 4</code>，一锤砸中 4 个步兵时<strong>每人仅分摊 <code>120 ÷ 4 = 30</code> 点面板威力</strong>（再各自算闪避与护甲），打 80 血模组一锤一个都打不死！</li>
    <li><strong>可溅射体型上限（<code>Target Size = Medium</code>）的反直觉现象</strong>：绝大多数巨兽只能对步兵体型溅射。当 500 威力的巨兽去砍<strong>骑兵（Large 体型，超出溅射上限）</strong>时，500 点伤害无法分摊而是<strong>独灌在 1 个骑兵模组头上当场秒杀</strong>！因此巨兽打精锐骑兵往往比清步兵海更快。</li>
    <li><strong>高威胁单体（<code>High Threat</code>）规则</strong>：右键点杀敌方领主/巨兽时，主目标独自吃满全额伤害，周围杂兵无法替领主分摊。</li>
  </ul>

  <h3>4.2 “步兵藏怪步”与“怪步垫脚”协同体系</h3>
  <div class="callout callout-tip">
    <div class="callout-title">怪步实战黄金法则：绝不单独拉第一排抗线！</div>
    <strong>步兵藏怪步</strong>：让一队廉价剑盾/长枪步兵与怪步（巨魔、牛头怪、食人魔、龙裔）<strong>重叠站位</strong>（普通步兵略靠前半分身位）。小步兵替低近防的怪步吃下敌方箭雨与近战锁定，怪步凭借更长的攻击距离隔着友军头顶安全挥出高破甲重锤！<br/>
    <strong>怪步垫脚</strong>：当敌方战车或重骑兵企图撞穿薄弱步兵线时，将高质量的怪步顶在接触点吃下撞击动能，把敌骑死死卡在阵前集火融化。
  </div>
</section>

<section class="section-card" id="c-ranged">
  <h2><span>第五章：远程规则、火枪射击窗口与机动游射（对应第二、六、八节）</span></h2>
  <h3>5.1 远程四大底层概念（第八节）</h3>
  <ul>
    <li><strong>校准距离（Calibration Distance）与金杠质变</strong>：校准距离（约最大射程的 60%~75%）内散布极小，极限射程散布暴增；升至金杠（9级）可大幅缩小散布圆并加快装填速率。</li>
    <li><strong>穿透（Penetration）与侧射串糖葫芦</strong>：大炮、鹤铳（抬枪）、弩炮从侧翼顺着敌军横队平射可连续击穿十余个模组。</li>
    <li><strong>盾牌三档格挡与盲区</strong>：铜盾（常见 <code>35%</code>）、银盾（<code>55%</code>）、金盾（<code>75%+</code>），<strong>仅对正面约 120° 锥形射界的小型投射物生效</strong>，侧背射击格挡率为 <code>0%</code>，且无法格挡炮弹与法术；5.0 新增蒸汽坦克等载具的 <code>Directional Shield</code>（正 1.0x / 侧 0.5x / 背 0.1x）。</li>
  </ul>

  <h3>5.2 步射火枪排障与四大“射击窗口”阵法（第二节）</h3>
  <ul>
    <li><strong>解决火枪举枪发呆三要素</strong>：① <strong>压低镜头到士兵膝盖高度查微地形土包</strong>；② 拉成<strong>窄方阵</strong>减少尾兵转身等待时间；③ <strong>进场立刻关掉“自动规避近战”、打开“坚守阵地（盾锁）”</strong>。</li>
    <li><strong>创造直射窗口四大阵型</strong>：
      <ol>
        <li><strong>棋盘格阵（Checkerboard）</strong>：前排方块间隔一队宽走廊，敌兵包裹方块侧面时暴露侧背给二线火枪；</li>
        <li><strong>倒 V 漏斗交叉火力（Chevron）</strong>：八字抗线（<code>／ ＼</code>），左翼火枪平射右斜线敌军后背，右翼火枪打左斜线敌军后背；</li>
        <li><strong>高防单体领主聚怪抗线</strong>：单模组完全不挡弹道，后排火枪铁雹全功率洗礼；</li>
        <li><strong>侧翼迂回包抄平射（Enfilade）</strong>：绕至交战线侧面顺着敌军长条横队齐射，绕盾 + 穿纵深瞬间打白。</li>
      </ol>
    </li>
  </ul>

  <h3>5.3 机动远程风筝规则与 9.0 失控修正（第六节）</h3>
  <p>严格区分 <strong>360° 全向移动射击</strong>（手枪骑兵、巡林客，可背身直线风筝）与 <strong>前向锥形移动射击</strong>（部分投矛/弩骑，必须贴侧翼绕圈平行跑动才能开火）。切忌多队抱团开自动规避，应分两路交叉掩护拉扯。<em>注：9.0 补丁起，处于自动规避后撤中的游骑兵一旦吃下“失控（Rampage）”，将立即中断风筝强制冲向敌军肉搏。</em></p>
</section>

<section class="section-card" id="c-terrain">
  <h2><span>第六章：地形词条、反斜面与扛射运动战（对应第五节及实战篇）</span></h2>
  <h3>6.1 高地优势与“林水体型剪刀差”</h3>
  <ul>
    <li><strong>高度优势（Height Advantage）</strong>：按单模组海拔差实时结算，最高 <strong>+30% 独立增伤</strong>（远程需 <strong>40 米落差</strong>封顶，悬停飞行自带约 +12%；近战仅需约 <strong>1 米坡差</strong>即可拉满！）。带 <code>神行客（Strider）</code> 无视一切坡度与林水惩罚。</li>
    <li><strong>森林（Forest）克大型</strong>：大型单位（骑/车/怪步/巨兽）进林承受 <strong><code>-20% 移速、-20% 近战攻击</code></strong>，树干还能物理挡掉大半炮弹箭矢；小型步兵无惩罚！</li>
    <li><strong>浅滩（Shallow Water）克步兵</strong>：小型步兵下水承受 <strong><code>-20% 移速、-20% 近战攻击</code></strong>；大型单位涉水如履平地！（9.0 补丁已移除无提示的“尖锐碎石地”隐藏减速）。</li>
  </ul>

  <h3>6.2 反斜面阵地战（专破混沌矮人/火药优势直射）</h3>
  <p>面对压倒性火炮与火枪时，<strong>绝不站山脊最高棱线</strong>，而是全军退至山脊背坡（Reverse Slope）。敌方直射火力被山脊遮挡彻底哑火，被迫翻山；先翻过山顶露头的孤立敌军会遭到我方背坡全军集火 + 下坡冲锋逐批吃掉。</p>

  <h3>6.3 扛射运动战：远程斜击 + 近战纵深</h3>
  <ol>
    <li><strong>远程斜击（Oblique Order）</strong>：拒绝平行一字长蛇均势换血！全军主力向一翼斜切，集中 3~4 队远程在 15 秒内秒融敌军最外侧 1 队远程，制造多打少滚雪球横卷侧翼；</li>
    <li><strong>主动扛射抢校准位</strong>：用高盾/高甲/魔屏前排硬吃敌军第一轮齐射，掩护主力远程一步到位走进最佳校准射程；</li>
    <li><strong>近战纵深（Defense in Depth）</strong>：抗线不拉薄皮长线，采用“一线盾兵接冲锋 + 二线藏怪步/戟兵反制 + 侧后骑兵反扣”的多层海绵纵深。</li>
  </ol>
</section>

<section class="section-card" id="c-magic">
  <h2><span>第七章：法术机制、蓝量运作与法伤结算（对应第九节）</span></h2>
  <ul>
    <li><strong>双池充能与法术强度（上限 200%）</strong>：战役魔风储备按速率注入战场可用池；法强（Spell Intensity）直接按百分比放大伤害与治疗（200% 法强 = 1 蓝当 2 蓝花）。</li>
    <li><strong>超载（Overcast）取舍</strong>：仅对“加破甲、单变群、游走变固定”的质变法术超载，普通数值微增法术平放更省蓝且无自爆风险。</li>
    <li><strong>9.0 施法视线（LoS）新规</strong>：9.0 补丁封堵了隔建筑/城墙盲卡超距施法——当施法路径视线被建筑阻挡时无法强行越界释放，巷战更需飞行法师高空视野。</li>
    <li><strong>直伤法术头号大坑</strong>：<code>灵魂汲取</code>等<strong>单体直伤</strong>（100% 无视护甲）专秒领主巨兽，丢步兵只死一两人；<code>生命汲取 / 居留地居民</code>等<strong>多模组直伤</strong>（同时跳 18~24 模组）专融重甲精锐步骑，丢单体领主只跳 1 个模组纯刮痧！放风系/漩涡前务必核对破甲比例（如<em>燃烧头颅</em> 0% 破甲打不动重甲，<em>死亡之风/摆锤/黑洞</em>高破甲专切重甲）。</li>
  </ul>
</section>

<section class="section-card" id="c-morale">
  <h2><span>第八章：士气规则、惊骇崩盘与终局收割（对应第十节下）</span></h2>
  <ul>
    <li><strong>短时爆发扣士气远超慢速磨血</strong>：5 秒内同步打出“背冲（<code>-14</code>）+ 侧袭（<code>-5</code>）+ 火枪齐射 + 法术轰炸”，瞬时近期战损惩罚可直接击穿满编精锐意志。</li>
    <li><strong>恐惧（<code>-8</code> 光环）与惊骇（<code>≤13</code> 领导力强制白旗斩杀线）</strong>：正在与带<code>引起惊骇</code>单位近战的敌军，只要当前士气跌至 <strong>13 点及以下</strong>立即强制白旗溃逃（“恐怖炸弹”连锁瞬白核心原理）。</li>
    <li><strong>三次溃逃必碎与全军破敌（Army Losses）骗弹药秘技</strong>：同一支部队单场累计<strong>第 3 次白旗</strong>必定变为骷髅白旗彻底战碎；战场顶部战力条包含<strong>敌军剩余弹药与魔风权重</strong>——残局派小体型高速领主扭秧歌骗光敌方火炮弓手弹药，可直接打崩敌方战力估值触发全军大溃败！</li>
  </ul>
</section>

<section class="section-card" id="c-patches">
  <h2><span>附录一：1.1 – 9.1 版本核心战斗机制补丁演进表</span></h2>
  <div class="table-wrap">
    <table>
      <thead>
        <tr><th>版本号</th><th>核心战斗与战场机制改动</th><th>实战战术影响</th></tr>
      </thead>
      <tbody>
        <tr><td class="num hl">1.1</td><td>修复冲击伤害误将攻击方质量作为受击方分母计算的 Bug</td><td>重骑与战车撞击轻步兵动能回归正常物理逻辑</td></tr>
        <tr><td class="num hl">5.0</td><td>移除追逃时“仅 35% 模组允许出手”限制；新增载具方向性护盾 (Directional Shield)</td><td>轻骑、战犬追杀白旗效率翻倍；打蒸汽坦克需绕侧背射击</td></tr>
        <tr><td class="num hl">5.1–5.3</td><td>为大量巨兽、怪骑与坐骑实装独立<strong>碰撞攻击 (Collision Attacks)</strong></td><td>大幅缓解巨兽“推开小兵挥空刮痧”顽疾，贴身挤压稳定出伤</td></tr>
        <tr><td class="num hl">6.0–6.1</td><td>6.0 尝试按每 100 威力动态增加溅射人数致巨兽/混沌卵刮痧，6.0.1/6.1 紧急回滚</td><td>溅射回归经典静态 <code>Max Attacks</code> 均摊规则</td></tr>
        <tr><td class="num hl">7.0–7.2</td><td>飞行巨兽基础质量（Mass）整体上调 <strong>25% ~ 34%</strong>（如星龙 4400→5900）</td><td>巨龙俯冲破阵更稳，不再轻易被箭雨打出连续硬直或落地卡死</td></tr>
        <tr><td class="num hl">8.0–8.1</td><td>震旦科技拆分为军事/省份双树，龙马骑兵下调至 4 本；优化后期 AI 军团抱团发呆</td><td>震旦中前期空地协同提速，战役中后期野战强度提升</td></tr>
        <tr><td class="num hl">9.0–9.0.3</td><td><strong>建筑阻挡视线时禁止超距施法</strong>；自动规避可被失控打断；移除碎石地隐藏减速；新增名望军团编队上限；投石机新增 <code>Disorganized!</code> 破抵御冲锋</td><td>封堵隔墙盲炸与全精英瞬招救火；开创“投石机破枪阵站定 + 重骑正冲”新配合</td></tr>
        <tr><td class="num hl">9.1</td><td><strong>攻城重做：默认移除步兵随身“屁股梯”</strong>（保留开关）；大幅强化城门抗步兵啃咬耐久，缩短箭塔射程并提高单发伤害，buff 冲车与攻城塔</td><td>终结无脑全线贴墙爬梯，攻城回归火炮轰墙、冲车破门与攻城塔登城</td></tr>
      </tbody>
    </table>
  </div>
</section>

<section class="section-card" id="c-check">
  <h2><span>附录二：战场指挥官战前与接敌自检清单（可勾选）</span></h2>
  <ul class="checklist">
    <li><input type="checkbox" /> <span><strong>压低视角查土包</strong>：把摄像机贴到火枪/火炮膝盖高度顺枪口看，确认无微地形棱线挡弹道，必要时退居反斜面。</span></li>
    <li><input type="checkbox" /> <span><strong>检查远程双开关</strong>：所有步射远程<strong>关闭“自动规避近战”、开启“坚守阵地（盾锁）”</strong>，阵型拉成窄方块。</span></li>
    <li><input type="checkbox" /> <span><strong>重叠部署藏怪步</strong>：将怪步叠放在抗线步兵阵中，利用林（克敌大型）/ 水（克敌步兵）地形剪刀差选址。</span></li>
    <li><input type="checkbox" /> <span><strong>步行推进省体力</strong>：接敌前按 <code>R</code> 保持步行，枪戟兵在敌骑撞击前 3~4 秒彻底停止拖动确保 75%+ 模组站定。</span></li>
    <li><input type="checkbox" /> <span><strong>集中斜击破一翼 + 8~10 秒拉出骑兵</strong>：远程集火融化敌军一侧制造缺口；冲击骑兵打完两刀立刻拉出循环冲锋，派轻骑把白旗追出红线或追满 3 溃！</span></li>
  </ul>
</section>
`;
