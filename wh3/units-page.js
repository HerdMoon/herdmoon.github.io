// Units Roster Database Page Template & Logic (Tab 3: #units)
window.UNITS_PAGE_HTML = `
<section class="hero">
  <div class="hero-tags">
    <span class="badge badge-gold">Patch 9.1 实测解包</span>
    <span class="badge badge-jade">25 全可玩种族 · 1,439 支兵种</span>
    <span class="badge badge-azure">隐藏溅射 / 攻速 / 碰撞 / 爆炸数据全公开</span>
    <span class="badge badge-crimson">支持最多 4 兵种同屏横向对比 & 对砍模拟</span>
  </div>
  <h1>全种族兵种数据库（官方简中解包全表）</h1>
  <p>直接提取自本地《全面战争：战锤3》<code>db.pack</code>（含 <code>main_units</code>、<code>land_units</code>、<code>battle_entities</code>、<code>melee_weapons</code>、<code>projectiles</code>、<code>explosions</code> 等核心表，极大规模 Ultra 100% 模组基准）。点击任意兵种行可展开<strong>攻击间隔、溅射上限、碰撞攻击、远程直击/爆炸拆分与实战定位诊断</strong>；勾选左侧「对比」可同屏横向比对。</p>
</section>

<div id="unit-compare-drawer" class="compare-drawer hidden">
  <div class="compare-drawer-header">
    <div>
      <strong>⚔ 兵种横向对比台</strong>
      <span id="compare-count-badge" class="badge badge-gold" style="margin-left:0.5rem;">0 / 4</span>
      <span style="color:var(--text-muted);font-size:0.82rem;margin-left:0.5rem;">自动高亮同项最优数值；选满 2 个以上自动推演首轮近战命中与期望伤害</span>
    </div>
    <div style="display:flex;gap:0.5rem;">
      <button id="btn-clear-compare" class="icon-btn" type="button">清空对比</button>
    </div>
  </div>
  <div id="unit-compare-body"></div>
</div>

<section class="section-card" id="units-Explorer">
  <h2>
    <span>兵种筛选与多维排序总表</span>
    <div style="display:flex;gap:0.5rem;align-items:center;flex-wrap:wrap;">
      <span id="units-result-stat" class="badge badge-jade">加载中...</span>
      <button id="btn-export-units-csv" class="icon-btn" type="button">📥 导出当前筛选 CSV</button>
    </div>
  </h2>

  <div class="db-filter-grid">
    <div class="db-filter-group">
      <label class="db-filter-label">兵种类别筛选</label>
      <div id="unit-cat-pills" class="pill-bar" style="margin-bottom:0;">
        <button class="pill-btn active" data-cat="all" type="button">全部类别</button>
        <button class="pill-btn" data-cat="melee_infantry" type="button">近战步兵</button>
        <button class="pill-btn" data-cat="missile_infantry" type="button">远程步兵</button>
        <button class="pill-btn" data-cat="melee_cavalry" type="button">近战/冲击骑兵</button>
        <button class="pill-btn" data-cat="monstrous_cavalry" type="button">怪物骑兵</button>
        <button class="pill-btn" data-cat="missile_cavalry" type="button">远程骑兵</button>
        <button class="pill-btn" data-cat="monstrous_infantry" type="button">怪物步兵</button>
        <button class="pill-btn" data-cat="monster" type="button">巨兽/怪兽</button>
        <button class="pill-btn" data-cat="war_beast" type="button">战兽</button>
        <button class="pill-btn" data-cat="chariot" type="button">战车</button>
        <button class="pill-btn" data-cat="warmachine" type="button">战争机器</button>
        <button class="pill-btn" data-cat="artillery" type="button">炮兵</button>
      </div>
    </div>

    <div class="db-filter-row">
      <div>
        <label class="db-filter-label" for="unit-tier-sel">等级 (Tier)</label>
        <select id="unit-tier-sel">
          <option value="all">全部等级 (T1–T5)</option>
          <option value="1">T1 基础兵种</option>
          <option value="2">T2 进阶兵种</option>
          <option value="3">T3 中坚兵种</option>
          <option value="4">T4 精锐兵种</option>
          <option value="5">T5 终极兵种</option>
        </select>
      </div>
      <div>
        <label class="db-filter-label" for="unit-ror-sel">招募来源</label>
        <select id="unit-ror-sel">
          <option value="all">全部来源 (常规+精英+特殊)</option>
          <option value="0">仅常规建筑招募</option>
          <option value="1">仅精英部队 (RoR 紫卡)</option>
          <option value="2">仅战役工坊/赐福/选帝侯专属</option>
        </select>
      </div>
      <div>
        <label class="db-filter-label" for="unit-tag-sel">战术词条快筛</label>
        <select id="unit-tag-sel">
          <option value="all">不限战术词条</option>
          <option value="bvl">反大专精 (反大加成 &gt; 0)</option>
          <option value="bvi">反步专精 (反步加成 &gt; 0)</option>
          <option value="ap">高破甲近战 (破甲占比 ≥ 55%)</option>
          <option value="ranged">具备远程射击能力</option>
          <option value="fly">飞行单位</option>
          <option value="mag">魔法攻击 (无视物抗)</option>
          <option value="fire">火焰攻击 (克制再生)</option>
          <option value="shd">持盾防射 (挡箭 ≥ 35%)</option>
          <option value="terror">惊骇 / 永不战败</option>
          <option value="stalk">潜行 / 先锋部署</option>
        </select>
      </div>
      <div>
        <label class="db-filter-label" for="unit-kw-input">名称 / 特性模糊搜索</label>
        <input id="unit-kw-input" class="db-text-input" type="search" placeholder="搜兵种名/种族/中毒/再生/戟兵..." />
      </div>
    </div>
  </div>

  <div id="units-kpi-bar" class="stat-cards" style="margin-top:0.9rem;"></div>

  <div class="table-wrap db-table-wrap">
    <table class="db-table" id="units-table">
      <thead>
        <tr>
          <th style="width:44px;">对比</th>
          <th class="sortable" data-sort="n">兵种名称 / 定位</th>
          <th class="sortable" data-sort="r">种族</th>
          <th class="sortable" data-sort="t">等级</th>
          <th class="sortable active desc" data-sort="cost">造价 / 维护 <span class="sort-ind">▼</span></th>
          <th class="sortable" data-sort="men">模组</th>
          <th class="sortable" data-sort="hp">总生命值</th>
          <th class="sortable" data-sort="arm">护甲/盾</th>
          <th class="sortable" data-sort="ld">领导</th>
          <th class="sortable" data-sort="spd">速度/质量</th>
          <th class="sortable" data-sort="ma">近攻/近防</th>
          <th class="sortable" data-sort="ws">武器威力(破甲)</th>
          <th class="sortable" data-sort="chg">冲锋</th>
          <th class="sortable" data-sort="mdps">远程(射程/威力)</th>
          <th class="sortable" data-sort="res">抗性</th>
        </tr>
      </thead>
      <tbody id="units-tbody"></tbody>
    </table>
  </div>

  <div id="units-more-wrap" style="text-align:center;margin-top:1rem;"></div>
</section>
`;
