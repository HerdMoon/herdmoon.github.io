// Lords & Heroes Stats, Skills, Mounts & Optimal Build Guide Page (Tab 4: #heroes)
window.HEROES_PAGE_HTML = `
<section class="hero">
  <div class="hero-tags">
    <span class="badge badge-gold">Patch 9.1 全角色解包</span>
    <span class="badge badge-jade">25 种族 · 508 位传奇/通用领主与事务官英雄</span>
    <span class="badge badge-azure">步战 vs 全坐骑面板实测对比</span>
    <span class="badge badge-crimson">专属技能词条 + 互斥锁死提示 + 三阶段加点指南</span>
  </div>
  <h1>全种族领主与英雄数据、技能树及加点指南</h1>
  <p>完整收录《全面战争：战锤3》（含 9.0 终焉之主纳迦什、格洛特三兄弟等最新内容）全部可招募<strong>传奇领主、传奇英雄、通用领主与事务官英雄</strong>。点击任意人物行即可展开其<strong>前/中/后期加点优先级、坐骑解锁后真实攻防血量变化表、互斥锁死分支预警，以及金/红/蓝/紫四线核心技能数值</strong>。</p>
</section>

<section class="section-card" id="heroes-general-principles">
  <h2>
    <span>战锤3 领主与英雄通用加点铁律（战役高难共识）</span>
    <span class="badge badge-gold">先看总纲再查单卡</span>
  </h2>
  <div class="calc-grid" style="margin-top:0.4rem;">
    <div class="callout callout-info" style="margin:0;">
      <div class="callout-title">🔵 蓝线（战略线）优先级定律</div>
      <ul style="margin:0.35rem 0 0;padding-left:1.15rem;font-size:0.86rem;">
        <li><strong>1级铁律</strong>：几乎所有统帅领主第 1 点必点蓝线首格<strong>【赶路人】(+5%移动距离)</strong>，决定追击、撤退与攻城节奏。</li>
        <li><strong>闪击战取舍</strong>：传奇/极难面对 AI 多满编抱团时，蓝线中段<strong>【闪击战】</strong>（点满3级切断敌援军）与后段<strong>【补员速率 / 减维护费】</strong>价值远超普通黄线散点。</li>
      </ul>
    </div>
    <div class="callout callout-warn" style="margin:0;">
      <div class="callout-title">🟡 金色专属线 & 互斥锁死预警</div>
      <ul style="margin:0.35rem 0 0;padding-left:1.15rem;font-size:0.86rem;">
        <li><strong>10–16级质变期</strong>：传奇领主/特殊领主在 10–14 级左右会解锁<strong>金色个人专属线</strong>（提供派系全局加成或核心兵种质变词条），建议提前在 11 级留点，到级立刻点出。</li>
        <li><strong>二选一互斥分支</strong>：下表已从 <code>character_skill_nodes_skill_locks</code> 解包标注全部 <span class="neg">[互斥]</span> 节点，切忌不看主力配兵盲点锁死另一条核心分支！</li>
      </ul>
    </div>
    <div class="callout callout-tip" style="margin:0;">
      <div class="callout-title">🐉 坐骑并非越贵越好（面板陷阱）</div>
      <ul style="margin:0.35rem 0 0;padding-left:1.15rem;font-size:0.86rem;">
        <li><strong>省点跳骑</strong>：9.x 版本无需点前置战马即可在高等级直接点终极坐骑（或自动解锁），前期紧缺的技能点尽量别浪费在过渡马匹上。</li>
        <li><strong>体积与攻防折损</strong>：部分领主骑上巨兽/战车后血量与冲锋暴涨，但<strong>近攻/近防面板反而下降且受弹面积剧增</strong>（如下表坐骑对比所示）；面对火枪海或反大戟兵时可在战前卸下坐骑步战！</li>
      </ul>
    </div>
  </div>
</section>

<section class="section-card" id="heroes-explorer">
  <h2>
    <span>全角色属性、坐骑与加点检索表</span>
    <div style="display:flex;gap:0.5rem;align-items:center;flex-wrap:wrap;">
      <span id="heroes-result-stat" class="badge badge-jade">加载中...</span>
      <button id="btn-export-heroes-csv" class="icon-btn" type="button">📥 导出当前角色表 CSV</button>
    </div>
  </h2>

  <div class="db-filter-grid">
    <div class="db-filter-group">
      <label class="db-filter-label">角色身份筛选</label>
      <div id="hero-role-pills" class="pill-bar" style="margin-bottom:0;">
        <button class="pill-btn active" data-role="all" type="button">全部角色</button>
        <button class="pill-btn" data-role="LL" type="button">👑 传奇领主 (LL)</button>
        <button class="pill-btn" data-role="LH" type="button">🌟 传奇英雄 (LH)</button>
        <button class="pill-btn" data-role="GL" type="button">⚔ 通用领主 (GL)</button>
        <button class="pill-btn" data-role="GH" type="button">🛡 事务官英雄 (GH)</button>
      </div>
    </div>

    <div class="db-filter-row">
      <div>
        <label class="db-filter-label" for="hero-arch-sel">战术流派定位</label>
        <select id="hero-arch-sel">
          <option value="all">全部战术定位</option>
          <option value="caster">全部施法者 (含魔武双修)</option>
          <option value="melee">纯近战 / 巨兽冲阵 / 斩首</option>
          <option value="ranged">远程狙击 / 工程火器支援</option>
          <option value="lock">含二选一互斥分支角色</option>
          <option value="fly">自带或可解锁飞行坐骑</option>
        </select>
      </div>
      <div>
        <label class="db-filter-label" for="hero-lore-sel">魔法派系筛选</label>
        <select id="hero-lore-sel">
          <option value="all">全部魔法系别</option>
        </select>
      </div>
      <div style="grid-column: span 2;">
        <label class="db-filter-label" for="hero-kw-input">角色名 / 技能名 / 红线加成兵种 / 坐骑搜索</label>
        <input id="hero-kw-input" class="db-text-input" type="search" placeholder="试搜：卡尔 / 妙影 / 纳迦什 / 闪击战 / 瑞克禁卫 / 死亡之爪..." />
      </div>
    </div>
  </div>

  <div class="table-wrap db-table-wrap" style="margin-top:0.9rem;">
    <table class="db-table" id="heroes-table">
      <thead>
        <tr>
          <th class="sortable" data-hsort="n">角色名称 / 战术定位</th>
          <th class="sortable" data-hsort="r">种族</th>
          <th class="sortable active asc" data-hsort="role">身份 <span class="sort-ind">▲</span></th>
          <th class="sortable" data-hsort="lore">魔法系别</th>
          <th class="sortable" data-hsort="hp">基础生命</th>
          <th class="sortable" data-hsort="arm">护甲/盾</th>
          <th class="sortable" data-hsort="spd">速度/质量</th>
          <th class="sortable" data-hsort="ma">近攻/近防</th>
          <th class="sortable" data-hsort="ws">武器威力(破甲)</th>
          <th class="sortable" data-hsort="chg">冲锋</th>
          <th class="sortable" data-hsort="res">抗性</th>
          <th>可解锁坐骑路线</th>
          <th style="width:92px;">技能与加点</th>
        </tr>
      </thead>
      <tbody id="heroes-tbody"></tbody>
    </table>
  </div>

  <div id="heroes-more-wrap" style="text-align:center;margin-top:1rem;"></div>
</section>
`;
