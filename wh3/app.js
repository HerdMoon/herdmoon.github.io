(function () {
  const CARAVAN_DURATION_MODS = {
    4: 0, 5: 10, 6: 21, 7: 33, 8: 46, 9: 61,
    10: 77, 11: 95, 12: 114, 13: 136, 14: 159
  };

  const VALID_PAGES = ["combat", "economy", "units", "heroes"];
  let currentPage = "combat";
  let currentEconGroupFilter = "all";

  // Shared Race Selection for Units & Heroes tabs ("all" or race code like "emp", "cth", "nag")
  let selectedRace = "all";

  // Units tab state
  let unitCatFilter = "all";
  let unitTierFilter = "all";
  let unitRorFilter = "all";
  let unitTagFilter = "all";
  let unitKeyword = "";
  let unitSortKey = "cost";
  let unitSortAsc = false;
  let unitRenderLimit = 150;
  let expandedUnitKeys = new Set();
  let comparedUnitKeys = []; // ["rc|id", ...] max 4

  // Heroes tab state
  let heroRoleFilter = "all";
  let heroArchFilter = "all";
  let heroLoreFilter = "all";
  let heroKeyword = "";
  let heroSortKey = "role";
  let heroSortAsc = true;
  let heroRenderLimit = 120;
  let expandedHeroKeys = new Set();

  // Fast race lookup
  const raceMap = {};
  (window.WH3_RACES || []).forEach((r, idx) => {
    raceMap[r.id] = { ...r, order: idx };
  });

  function raceName(rc) {
    return raceMap[rc] ? raceMap[rc].name : rc;
  }

  function escHtml(s) {
    if (s === null || s === undefined) return "";
    return String(s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  function fmt(n) {
    return Math.round(n || 0).toLocaleString("zh-CN");
  }

  function expectedArmourMitigation(armour) {
    if (armour <= 0) return 0;
    const lo = 0.5 * armour;
    const hi = 1.0 * armour;
    if (hi <= 100) return 0.75 * armour;
    if (lo >= 100) return 100;
    const belowWeight = (100 - lo) / (hi - lo);
    const aboveWeight = (hi - 100) / (hi - lo);
    return belowWeight * ((lo + 100) / 2) + aboveWeight * 100;
  }

  function renderResBadges(item) {
    const parts = [];
    if (item.wrd > 0) parts.push(`<span class="mini-tag gold" title="特殊保护 (全伤减免)">特保${item.wrd}%</span>`);
    if (item.phy > 0) parts.push(`<span class="mini-tag" title="物理抗性">物抗${item.phy}%</span>`);
    if (item.mis > 0) parts.push(`<span class="mini-tag camp" title="远程抗性">远抗${item.mis}%</span>`);
    if (item.splr > 0) parts.push(`<span class="mini-tag mag" title="法术抗性">法抗${item.splr}%</span>`);
    if (item.fir > 0) parts.push(`<span class="mini-tag fire" title="火焰抗性">火抗${item.fir}%</span>`);
    else if (item.fir < 0) parts.push(`<span class="mini-tag fire" title="弱火易伤">弱火${item.fir}%</span>`);
    return parts.length ? parts.join("") : `<span style="color:var(--text-dim)">—</span>`;
  }

  function totalResScore(item) {
    return (item.wrd || 0) * 1.5 + (item.phy || 0) + (item.mis || 0) * 0.8 + (item.splr || 0) * 0.5 + Math.max(0, item.fir || 0) * 0.3;
  }

  // ==================== SIDEBAR RENDERING ====================
  function renderRaceSidebar(mode) {
    const tocHeading = document.getElementById("toc-heading");
    const tocEl = document.getElementById("toc-list");
    const dataset = mode === "units" ? (window.WH3_UNITS || []) : (window.WH3_CHARS || []);
    const counts = {};
    dataset.forEach((x) => {
      counts[x.r] = (counts[x.r] || 0) + 1;
    });

    tocHeading.textContent = mode === "units" ? "按种族筛选兵种 (25族)" : "按种族筛选领主英雄 (25族)";

    let html = `<li>
      <button type="button" class="race-nav-btn ${selectedRace === "all" ? "active" : ""}" data-rc="all">
        <span>🌐 全部 25 个种族</span>
        <span class="race-cnt">${dataset.length}</span>
      </button>
    </li>`;

    let lastGroup = "";
    (window.WH3_RACES || []).forEach((r) => {
      if (r.group !== lastGroup) {
        lastGroup = r.group;
        html += `<li class="race-group-label">${escHtml(lastGroup)}</li>`;
      }
      const cnt = counts[r.id] || 0;
      html += `<li>
        <button type="button" class="race-nav-btn ${selectedRace === r.id ? "active" : ""}" data-rc="${escHtml(r.id)}">
          <span>${escHtml(r.name)}</span>
          <span class="race-cnt">${cnt}</span>
        </button>
      </li>`;
    });

    tocEl.innerHTML = html;
    tocEl.querySelectorAll(".race-nav-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        selectedRace = btn.dataset.rc;
        tocEl.querySelectorAll(".race-nav-btn").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        if (currentPage === "units") {
          unitRenderLimit = 150;
          renderUnitsTable();
        } else if (currentPage === "heroes") {
          heroRenderLimit = 120;
          renderHeroesTable();
        }
      });
    });
  }

  // ==================== MAIN PAGE ROUTER ====================
  function renderPage(page, skipScroll) {
    currentPage = VALID_PAGES.includes(page) ? page : "combat";
    const mainEl = document.getElementById("main-content");
    const tocEl = document.getElementById("toc-list");
    const tocHeading = document.getElementById("toc-heading");
    const searchBox = document.getElementById("search-box");

    document.querySelectorAll(".nav-tab").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.page === currentPage);
    });

    if (currentPage === "combat" || currentPage === "economy") {
      searchBox.placeholder = currentPage === "combat"
        ? "搜索战斗章节 (如 溅射/护甲/冲锋)..."
        : "搜索经济章节 (如 劫掠/烧城/商队)...";

      const tocItems = currentPage === "economy" ? window.ECONOMY_TOC : window.COMBAT_TOC;
      tocHeading.textContent = currentPage === "economy" ? "经济百科目录" : "战斗手册目录";
      mainEl.innerHTML = currentPage === "economy" ? window.ECONOMY_HTML : window.COMBAT_HTML;

      tocEl.innerHTML = tocItems
        .map((item) => `<li><a class="toc-link" href="#${item.id}" data-target="${item.id}">${item.title}</a></li>`)
        .join("");

      tocEl.querySelectorAll(".toc-link").forEach((a) => {
        a.addEventListener("click", (e) => {
          e.preventDefault();
          const target = document.getElementById(a.dataset.target);
          if (target) {
            target.scrollIntoView({ behavior: "smooth", block: "start" });
            tocEl.querySelectorAll(".toc-link").forEach((x) => x.classList.remove("active"));
            a.classList.add("active");
          }
        });
      });

      if (currentPage === "combat") {
        bindCombatCalc();
      } else {
        bindEconomyCalc();
        renderRaceMatrix(currentEconGroupFilter);
        bindRaceFilterPills();
      }
      applySectionSearchFilter(searchBox.value);
    } else if (currentPage === "units") {
      searchBox.placeholder = "快速搜兵种 / 种族 / 词条 (如 玉勇/火攻)...";
      searchBox.value = unitKeyword;
      mainEl.innerHTML = window.UNITS_PAGE_HTML;
      renderRaceSidebar("units");
      bindUnitsPageEvents();
      renderCompareDrawer();
      renderUnitsTable();
    } else if (currentPage === "heroes") {
      searchBox.placeholder = "快速搜领主英雄 / 技能 / 坐骑...";
      searchBox.value = heroKeyword;
      mainEl.innerHTML = window.HEROES_PAGE_HTML;
      renderRaceSidebar("heroes");
      bindHeroesPageEvents();
      renderHeroesTable();
    }

    if (!skipScroll) window.scrollTo({ top: 0, behavior: "smooth" });
  }

  // ==================== TAB 3: UNITS DATABASE ====================
  function getFilteredUnits() {
    const q = (unitKeyword || "").trim().toLowerCase();
    const list = (window.WH3_UNITS || []).filter((u) => {
      if (selectedRace !== "all" && u.r !== selectedRace) return false;
      if (unitCatFilter !== "all" && u.cat !== unitCatFilter) return false;
      if (unitTierFilter !== "all" && String(u.t) !== unitTierFilter) return false;
      if (unitRorFilter !== "all" && String(u.ror) !== unitRorFilter) return false;

      if (unitTagFilter !== "all") {
        const ws = u.mb + u.map;
        if (unitTagFilter === "bvl" && u.bvl <= 0 && u.pbvl <= 0) return false;
        if (unitTagFilter === "bvi" && u.bvi <= 0 && u.pbvi <= 0) return false;
        if (unitTagFilter === "ap" && (ws <= 0 || u.map / ws < 0.55)) return false;
        if (unitTagFilter === "ranged" && u.rng <= 0) return false;
        if (unitTagFilter === "fly" && !u.fly) return false;
        if (unitTagFilter === "mag" && !u.mfl.includes("魔攻") && !u.pfl.includes("魔攻")) return false;
        if (unitTagFilter === "fire" && !u.mfl.includes("火攻") && !u.pfl.includes("火攻")) return false;
        if (unitTagFilter === "shd" && u.shd < 35) return false;
        if (unitTagFilter === "terror" && !u.attr.includes("惊骇") && !u.attr.includes("永不战败")) return false;
        if (unitTagFilter === "stalk" && !u.attr.includes("潜行") && !u.attr.includes("先锋部署")) return false;
      }

      if (q) {
        const hay = `${u.n} ${raceName(u.r)} ${u.catCn} ${u.role} ${u.mfl.join(" ")} ${u.pfl.join(" ")} ${u.attr.join(" ")}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const dir = unitSortAsc ? 1 : -1;
    list.sort((a, b) => {
      let va, vb;
      switch (unitSortKey) {
        case "n": return dir * a.n.localeCompare(b.n, "zh-CN");
        case "r": return dir * ((raceMap[a.r]?.order ?? 99) - (raceMap[b.r]?.order ?? 99) || a.cost - b.cost);
        case "ws": va = a.mb + a.map + Math.max(a.bvi, a.bvl); vb = b.mb + b.map + Math.max(b.bvi, b.bvl); break;
        case "res": va = totalResScore(a); vb = totalResScore(b); break;
        default: va = a[unitSortKey] || 0; vb = b[unitSortKey] || 0; break;
      }
      if (va !== vb) return dir * (va - vb);
      return a.cost - b.cost;
    });

    return list;
  }

  function buildUnitTacticalDiagnosis(u) {
    const tips = [];
    const ws = u.mb + u.map;
    const apPct = ws > 0 ? Math.round((u.map / ws) * 100) : 0;
    if (apPct >= 65) tips.push(`近战破甲占比高达 ${apPct}%，专门克制重甲精锐（100+甲目标）。`);
    else if (apPct <= 30 && ws > 0) tips.push(`基础伤害占比较高（破甲仅 ${apPct}%），砍轻甲肉搏效率极佳，但面对100+重甲目标会严重刮痧。`);

    if (u.bvl >= 12) tips.push(`具备 +${u.bvl} 反大加成（同时提升对大型命中率与武器伤害），对骑兵/巨兽威胁极大。`);
    if (u.bvi >= 10) tips.push(`具备 +${u.bvi} 反步加成，切入敌方步兵战线清兵效率优异。`);
    if (u.col > 0) tips.push(`拥有隐藏碰撞攻击机制（上限 ${u.col} 目标），反复拉扯冲锋践踏步兵海收益远高于原地站桩。`);
    if (u.spl >= 4 && u.men <= 16) tips.push(`单模组最多溅射分摊 ${u.spl} 个目标，清杂兵不易溢出，但单挑高血量单体时注意贴身确保主目标受击。`);
    if (u.rng >= 140 && u.pap + u.eap > u.pb + u.eb) tips.push(`远程高破甲火力（射程 ${u.rng}m），适合优先集火敌方巨兽、重甲骑兵与高价值领主。`);
    if (u.bar > 0) tips.push(`自带 ${u.bar} 点可再生护盾（脱战充能），极其适合打一波脱离回盾循环耗血。`);
    if (u.phy >= 20 && u.wrd === 0) tips.push(`依赖 ${u.phy}% 物理抗性抗伤，切忌正面对抗带【魔攻】词条的恶魔/精锐或直接吃法术轰炸。`);
    if (u.fir < 0) tips.push(`存在 ${u.fir}% 弱火易伤（如再生/木质/干尸），需严防敌方火焰箭矢与火法。`);
    if (!tips.length) tips.push(`均衡型常规战列兵种，建议结合领主红线三点加成与侧翼包抄发挥性价比。`);
    return tips.join(" ");
  }

  function renderUnitDetailRow(u) {
    const ws = u.mb + u.map;
    const apPct = ws > 0 ? Math.round((u.map / ws) * 100) : 0;
    const armMit = expectedArmourMitigation(u.arm).toFixed(1);
    const mFlagsStr = u.mfl.length ? u.mfl.join("、") : "普通物理";
    const pFlagsStr = u.pfl.length ? u.pfl.join("、") : "普通物理";
    const attrsStr = u.attr.length ? u.attr.map((x) => `<span class="mini-tag">${escHtml(x)}</span>`).join(" ") : "无特殊被动词条";

    const rangedHtml = u.rng > 0
      ? `<div class="kv-list">
          <div class="kv-item"><span>有效射程</span><span>${u.rng} m</span></div>
          <div class="kv-item"><span>弹药容量</span><span>${u.ammo}</span></div>
          <div class="kv-item"><span>实效装填间隔</span><span>${u.rld} s</span></div>
          <div class="kv-item"><span>十秒远程威力</span><span class="hl">${u.mdps}</span></div>
          <div class="kv-item"><span>直击 (基础/破甲)</span><span>${u.pb} / <strong class="hl">${u.pap}</strong></span></div>
          <div class="kv-item"><span>爆炸 (基础/破甲)</span><span>${u.eb} / <strong class="hl">${u.eap}</strong></span></div>
          <div class="kv-item"><span>远程反步 / 反大</span><span>+${u.pbvi} / +${u.pbvl}</span></div>
          <div class="kv-item"><span>弹体附魔特效</span><span>${escHtml(pFlagsStr)}</span></div>
        </div>`
      : `<div style="color:var(--text-dim);font-size:0.82rem;padding:0.4rem 0;">该兵种无常规远程武器（纯近战/冲阵单位）。</div>`;

    return `<tr class="detail-row">
      <td colspan="15">
        <div class="detail-grid">
          <div class="detail-box">
            <h4>🗡 近战与隐藏解包参数（<code>melee_weapons</code>）</h4>
            <div class="kv-list">
              <div class="kv-item"><span>基础 / 破甲杀伤</span><span>${u.mb} / <strong class="hl">${u.map}</strong> (${apPct}%)</span></div>
              <div class="kv-item"><span>攻击间隔 (攻速)</span><span>${u.atk} s</span></div>
              <div class="kv-item"><span>反步 / 反大加成</span><span>+${u.bvi} / +${u.bvl}</span></div>
              <div class="kv-item"><span>最大溅射目标上限</span><span>${u.spl || 1} 个模组</span></div>
              <div class="kv-item"><span>碰撞攻击上限</span><span>${u.col > 0 ? u.col + " 目标/轮" : "无"}</span></div>
              <div class="kv-item"><span>近战附魔属性</span><span>${escHtml(mFlagsStr)}</span></div>
              <div class="kv-item"><span>单模组均摊血量</span><span>${Math.round(u.hp / Math.max(1, u.men))} HP</span></div>
              <div class="kv-item"><span>护甲期望减伤率</span><span>${armMit}% (非破甲)</span></div>
            </div>
          </div>
          <div class="detail-box">
            <h4>🏹 远程投射与爆炸拆分（<code>projectiles</code>）</h4>
            ${rangedHtml}
          </div>
          <div class="detail-box">
            <h4>🛡 抗性、被动特性与实战诊断</h4>
            <div style="margin-bottom:0.5rem;">${attrsStr}</div>
            <p style="margin:0;font-size:0.81rem;color:var(--text-muted);line-height:1.55;">
              <strong style="color:var(--jade);">实战定位评析：</strong>${escHtml(buildUnitTacticalDiagnosis(u))}
            </p>
            <div style="margin-top:0.45rem;font-size:0.72rem;color:var(--text-dim);">内部键值：<code>${escHtml(u.id)}</code> | 战役招募费：${u.rcost} | 回合维护费：${u.upk}</div>
          </div>
        </div>
      </td>
    </tr>`;
  }

  function renderUnitsTable() {
    const filtered = getFilteredUnits();
    const statBadge = document.getElementById("units-result-stat");
    const kpiBar = document.getElementById("units-kpi-bar");
    const tbody = document.getElementById("units-tbody");
    const moreWrap = document.getElementById("units-more-wrap");
    if (!tbody) return;

    statBadge.textContent = `当前匹配 ${fmt(filtered.length)} 支兵种`;

    if (filtered.length > 0) {
      const avgCost = Math.round(filtered.reduce((s, x) => s + x.cost, 0) / filtered.length);
      const avgHp = Math.round(filtered.reduce((s, x) => s + x.hp, 0) / filtered.length);
      const avgArm = Math.round(filtered.reduce((s, x) => s + x.arm, 0) / filtered.length);
      const rangedCnt = filtered.filter((x) => x.rng > 0).length;
      kpiBar.innerHTML = `
        <div class="stat-box"><div class="stat-box-label">匹配兵种总数</div><div class="stat-box-val hl">${fmt(filtered.length)}</div></div>
        <div class="stat-box"><div class="stat-box-label">平均造价</div><div class="stat-box-val">${fmt(avgCost)}</div></div>
        <div class="stat-box"><div class="stat-box-label">平均总生命值</div><div class="stat-box-val pos">${fmt(avgHp)}</div></div>
        <div class="stat-box"><div class="stat-box-label">平均护甲强度</div><div class="stat-box-val">${avgArm}</div></div>
        <div class="stat-box"><div class="stat-box-label">含远程火力单位</div><div class="stat-box-val" style="color:var(--azure)">${rangedCnt}</div></div>
      `;
    } else {
      kpiBar.innerHTML = "";
    }

    const slice = filtered.slice(0, unitRenderLimit);
    let html = "";
    slice.forEach((u) => {
      const rowKey = `${u.r}|${u.id}`;
      const isExp = expandedUnitKeys.has(rowKey);
      const isCmp = comparedUnitKeys.includes(rowKey);
      const ws = u.mb + u.map;

      let badges = "";
      if (u.ror === 1) badges += `<span class="mini-tag ror">精英RoR</span>`;
      else if (u.ror === 2) badges += `<span class="mini-tag camp">战役特殊</span>`;
      if (u.fly) badges += `<span class="mini-tag fly">飞行</span>`;
      u.mfl.forEach((f) => {
        badges += `<span class="mini-tag ${f === "火攻" ? "fire" : "mag"}">${escHtml(f)}</span>`;
      });

      let bonusTag = "";
      if (u.bvl > 0) bonusTag += ` <span class="pos" title="对抗大型加成">+${u.bvl}大</span>`;
      if (u.bvi > 0) bonusTag += ` <span class="hl" title="对抗步兵加成">+${u.bvi}步</span>`;

      const hpExtra = (u.bar > 0 ? `<div style="font-size:0.7rem;color:var(--azure)">+${u.bar}护盾</div>` : "") +
                      (u.ehp > 0 ? `<div style="font-size:0.7rem;color:var(--text-dim)">+${u.ehp}炮架</div>` : "");
      const shdTxt = u.shd > 0 ? ` <span class="pos" title="正面远程格挡率">🛡${u.shd}%</span>` : "";
      const rangedCol = u.rng > 0
        ? `<span class="num">${u.rng}m</span> / <strong class="hl num">${u.mdps}</strong>`
        : `<span style="color:var(--text-dim)">—</span>`;

      html += `<tr class="db-row ${isExp ? "expanded" : ""}" data-ukey="${escHtml(rowKey)}">
        <td class="cmp-cell" style="text-align:center;">
          <input type="checkbox" class="cmp-chk" data-cmpkey="${escHtml(rowKey)}" ${isCmp ? "checked" : ""} title="加入横向对比 (最多4个)" />
        </td>
        <td>
          <div><strong>${escHtml(u.n)}</strong></div>
          <div style="font-size:0.73rem;color:var(--text-muted);">${escHtml(u.catCn)}${u.role ? " · " + escHtml(u.role) : ""} ${badges}</div>
        </td>
        <td><strong>${escHtml(raceName(u.r))}</strong></td>
        <td class="num"><span class="badge ${u.t >= 4 ? "badge-gold" : "badge-azure"}">T${u.t}</span></td>
        <td class="num"><strong>${fmt(u.cost)}</strong><div style="font-size:0.71rem;color:var(--text-dim);">维护 ${u.upk}</div></td>
        <td class="num">${escHtml(u.menLbl)} <span class="mini-tag">${u.sz === "L" ? "大型" : "小型"}</span></td>
        <td class="num"><strong>${fmt(u.hp)}</strong>${hpExtra}</td>
        <td class="num">${u.arm}${shdTxt}</td>
        <td class="num">${u.ld}</td>
        <td class="num">${u.spd}<div style="font-size:0.71rem;color:var(--text-dim);">质量 ${fmt(u.mass)}</div></td>
        <td class="num"><strong>${u.ma}</strong> / ${u.md}</td>
        <td class="num"><strong>${ws}</strong> <span style="color:var(--text-muted);font-size:0.74rem;">(破${u.map})</span>${bonusTag}</td>
        <td class="num">${u.chg}</td>
        <td>${rangedCol}</td>
        <td>${renderResBadges(u)}</td>
      </tr>`;

      if (isExp) {
        html += renderUnitDetailRow(u);
      }
    });

    if (!slice.length) {
      html = `<tr><td colspan="15" style="text-align:center;padding:2rem;color:var(--text-muted);">未找到符合当前筛选条件的兵种，请放宽筛选词条或切换左侧种族。</td></tr>`;
    }
    tbody.innerHTML = html;

    if (filtered.length > unitRenderLimit) {
      moreWrap.innerHTML = `
        <button id="btn-units-more" class="icon-btn" type="button" style="padding:0.55rem 1.2rem;">
          已显示前 ${unitRenderLimit} / ${filtered.length} 支兵种 — 点击加载更多 (+200)
        </button>
        <button id="btn-units-all" class="icon-btn" type="button" style="padding:0.55rem 1.2rem;margin-left:0.5rem;">
          显示全部 ${filtered.length} 条
        </button>`;
      document.getElementById("btn-units-more").addEventListener("click", () => {
        unitRenderLimit += 200;
        renderUnitsTable();
      });
      document.getElementById("btn-units-all").addEventListener("click", () => {
        unitRenderLimit = 9999;
        renderUnitsTable();
      });
    } else {
      moreWrap.innerHTML = "";
    }

    // Row click expand & compare checkbox
    tbody.querySelectorAll(".cmp-chk").forEach((chk) => {
      chk.addEventListener("click", (e) => {
        e.stopPropagation();
        const k = chk.dataset.cmpkey;
        const idx = comparedUnitKeys.indexOf(k);
        if (chk.checked && idx < 0) {
          if (comparedUnitKeys.length >= 4) {
            chk.checked = false;
            alert("横向对比台最多同时放置 4 支兵种，请先取消一个已选兵种。");
            return;
          }
          comparedUnitKeys.push(k);
        } else if (!chk.checked && idx >= 0) {
          comparedUnitKeys.splice(idx, 1);
        }
        renderCompareDrawer();
      });
    });

    tbody.querySelectorAll(".db-row").forEach((tr) => {
      tr.addEventListener("click", (e) => {
        if (e.target.closest(".cmp-cell")) return;
        const k = tr.dataset.ukey;
        if (expandedUnitKeys.has(k)) expandedUnitKeys.delete(k);
        else expandedUnitKeys.add(k);
        renderUnitsTable();
      });
    });
  }

  function renderCompareDrawer() {
    const drawer = document.getElementById("unit-compare-drawer");
    const body = document.getElementById("unit-compare-body");
    const badge = document.getElementById("compare-count-badge");
    if (!drawer || !body) return;

    if (comparedUnitKeys.length === 0) {
      drawer.classList.add("hidden");
      return;
    }
    drawer.classList.remove("hidden");
    badge.textContent = `${comparedUnitKeys.length} / 4`;

    const unitLookup = {};
    (window.WH3_UNITS || []).forEach((u) => { unitLookup[`${u.r}|${u.id}`] = u; });
    const units = comparedUnitKeys.map((k) => unitLookup[k]).filter(Boolean);

    const metrics = [
      { label: "造价 (低优)", fn: (u) => u.cost, lowBetter: true },
      { label: "总生命值", fn: (u) => u.hp + u.bar },
      { label: "模组数", fn: (u) => u.men },
      { label: "护甲强度", fn: (u) => u.arm },
      { label: "远程挡箭%", fn: (u) => u.shd },
      { label: "领导力", fn: (u) => u.ld },
      { label: "移动速度", fn: (u) => u.spd },
      { label: "单模组质量", fn: (u) => u.mass },
      { label: "近战攻击", fn: (u) => u.ma },
      { label: "近战防御", fn: (u) => u.md },
      { label: "武器总威力", fn: (u) => u.mb + u.map },
      { label: "近战破甲伤", fn: (u) => u.map },
      { label: "冲锋加成", fn: (u) => u.chg },
      { label: "十秒远程伤", fn: (u) => u.mdps }
    ];

    let tbl = `<div class="table-wrap" style="margin:0.4rem 0;"><table style="min-width:600px;font-size:0.81rem;"><thead><tr><th>对比维度</th>`;
    units.forEach((u, i) => {
      tbl += `<th><strong>${escHtml(u.n)}</strong> <span style="color:var(--gold)">(${escHtml(raceName(u.r))})</span>
        <button type="button" class="icon-btn btn-rm-cmp" data-rmidx="${i}" style="padding:0.1rem 0.4rem;font-size:0.7rem;margin-left:0.3rem;">移除</button></th>`;
    });
    tbl += `</tr></thead><tbody>`;

    metrics.forEach((m) => {
      const vals = units.map(m.fn);
      const best = m.lowBetter ? Math.min(...vals) : Math.max(...vals);
      tbl += `<tr><td style="color:var(--text-muted);font-weight:600;">${escHtml(m.label)}</td>`;
      vals.forEach((v) => {
        const win = units.length > 1 && v === best && v > 0;
        tbl += `<td class="num ${win ? "pos" : ""}">${fmt(v)}${win ? " ★" : ""}</td>`;
      });
      tbl += `</tr>`;
    });
    tbl += `</tbody></table></div>`;

    // 1v1 Melee Matchup Quick Sim between first two selected units
    if (units.length >= 2) {
      const A = units[0], B = units[1];
      const calcSwing = (att, def, charging) => {
        const bonusTarget = (def.sz === "L" ? att.bvl : att.bvi) + (charging ? att.chg : 0);
        const ws = att.mb + att.map;
        const apShare = ws > 0 ? att.map / ws : 0.5;
        const effBase = att.mb + bonusTarget * (1 - apShare);
        const effAp = att.map + bonusTarget * apShare;
        const hit = clamp(35 + att.ma + bonusTarget - def.md, 8, 90);
        const armMit = expectedArmourMitigation(def.arm);
        const isMag = att.mfl.includes("魔攻");
        const isFire = att.mfl.includes("火攻");
        const res = clamp(def.wrd + (isMag ? 0 : def.phy) + (isFire ? def.fir : 0), -100, 90);
        const postArm = effBase * (1 - armMit / 100) + effAp;
        const expDmg = Math.max(1, postArm * (1 - res / 100)) * (hit / 100);
        return { hit, expDmg: expDmg.toFixed(1) };
      };
      const abNorm = calcSwing(A, B, false), abChg = calcSwing(A, B, true);
      const baNorm = calcSwing(B, A, false), baChg = calcSwing(B, A, true);
      tbl += `<div class="callout callout-info" style="margin:0.5rem 0 0;font-size:0.81rem;">
        <div class="callout-title">⚔ 前两支兵种正面对砍数学期望速算（【${escHtml(A.n)}】 vs 【${escHtml(B.n)}】）</div>
        <div>• <strong>${escHtml(A.n)} 砍 ${escHtml(B.n)}</strong>：常态命中率 <strong>${abNorm.hit}%</strong>（单刀期望 <strong>${abNorm.expDmg}</strong> HP）｜满冲锋命中率 <strong class="pos">${abChg.hit}%</strong>（单刀期望 <strong class="pos">${abChg.expDmg}</strong> HP）</div>
        <div>• <strong>${escHtml(B.n)} 砍 ${escHtml(A.n)}</strong>：常态命中率 <strong>${baNorm.hit}%</strong>（单刀期望 <strong>${baNorm.expDmg}</strong> HP）｜满冲锋命中率 <strong class="pos">${baChg.hit}%</strong>（单刀期望 <strong class="pos">${baChg.expDmg}</strong> HP）</div>
      </div>`;
    }

    body.innerHTML = tbl;
    body.querySelectorAll(".btn-rm-cmp").forEach((btn) => {
      btn.addEventListener("click", () => {
        comparedUnitKeys.splice(+btn.dataset.rmidx, 1);
        renderCompareDrawer();
        renderUnitsTable();
      });
    });
  }

  function bindUnitsPageEvents() {
    const catBar = document.getElementById("unit-cat-pills");
    catBar.querySelectorAll(".pill-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.cat === unitCatFilter);
      btn.addEventListener("click", () => {
        unitCatFilter = btn.dataset.cat;
        unitRenderLimit = 150;
        catBar.querySelectorAll(".pill-btn").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        renderUnitsTable();
      });
    });

    const tierSel = document.getElementById("unit-tier-sel");
    const rorSel = document.getElementById("unit-ror-sel");
    const tagSel = document.getElementById("unit-tag-sel");
    const kwInput = document.getElementById("unit-kw-input");

    tierSel.value = unitTierFilter;
    rorSel.value = unitRorFilter;
    tagSel.value = unitTagFilter;
    kwInput.value = unitKeyword;

    tierSel.addEventListener("change", () => { unitTierFilter = tierSel.value; unitRenderLimit = 150; renderUnitsTable(); });
    rorSel.addEventListener("change", () => { unitRorFilter = rorSel.value; unitRenderLimit = 150; renderUnitsTable(); });
    tagSel.addEventListener("change", () => { unitTagFilter = tagSel.value; unitRenderLimit = 150; renderUnitsTable(); });
    kwInput.addEventListener("input", () => {
      unitKeyword = kwInput.value;
      document.getElementById("search-box").value = unitKeyword;
      unitRenderLimit = 150;
      renderUnitsTable();
    });

    document.querySelectorAll("#units-table th.sortable").forEach((th) => {
      th.addEventListener("click", () => {
        const k = th.dataset.sort;
        if (unitSortKey === k) unitSortAsc = !unitSortAsc;
        else { unitSortKey = k; unitSortAsc = k === "n" || k === "r"; }
        document.querySelectorAll("#units-table th.sortable").forEach((x) => {
          x.classList.remove("active");
          const sp = x.querySelector(".sort-ind");
          if (sp) sp.remove();
        });
        th.classList.add("active");
        th.insertAdjacentHTML("beforeend", ` <span class="sort-ind">${unitSortAsc ? "▲" : "▼"}</span>`);
        renderUnitsTable();
      });
    });

    document.getElementById("btn-clear-compare").addEventListener("click", () => {
      comparedUnitKeys = [];
      renderCompareDrawer();
      renderUnitsTable();
    });

    document.getElementById("btn-export-units-csv").addEventListener("click", () => {
      const rows = getFilteredUnits();
      const header = ["种族", "兵种名称", "类别", "定位", "等级", "来源", "自定义造价", "战役招募费", "维护费", "模组", "体型", "总生命值", "护盾", "护甲", "远程格挡%", "领导力", "速度", "飞行", "质量", "近战攻击", "近战防御", "基础杀伤", "破甲杀伤", "反步加成", "反大加成", "攻击间隔", "溅射上限", "冲锋加成", "弹药", "射程", "十秒远程伤", "特保%", "物抗%", "远抗%", "法抗%", "火抗%", "特性"];
      const lines = [header.join(",")];
      rows.forEach((u) => {
        const src = u.ror === 1 ? "精英RoR" : u.ror === 2 ? "战役特殊" : "常规";
        const vals = [
          raceName(u.r), u.n, u.catCn, u.role, "T" + u.t, src, u.cost, u.rcost, u.upk,
          u.menLbl, u.sz === "L" ? "大型" : "小型", u.hp, u.bar, u.arm, u.shd, u.ld,
          u.spd, u.fly ? "是" : "否", u.mass, u.ma, u.md, u.mb, u.map, u.bvi, u.bvl,
          u.atk, u.spl, u.chg, u.ammo, u.rng, u.mdps, u.wrd, u.phy, u.mis, u.splr, u.fir,
          (u.mfl.concat(u.attr)).join("/")
        ];
        lines.push(vals.map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`).join(","));
      });
      downloadCsv(lines.join("\r\n"), `wh3_units_${selectedRace}_patch9.1.csv`);
    });
  }

  // ==================== TAB 4: LORDS & HEROES DATABASE ====================
  const ROLE_ORDER = { LL: 1, LH: 2, GL: 3, GH: 4 };

  function getFilteredHeroes() {
    const q = (heroKeyword || "").trim().toLowerCase();
    const list = (window.WH3_CHARS || []).filter((c) => {
      if (selectedRace !== "all" && c.r !== selectedRace) return false;
      if (heroRoleFilter !== "all" && c.role !== heroRoleFilter) return false;
      if (heroLoreFilter !== "all" && c.lore !== heroLoreFilter) return false;

      if (heroArchFilter !== "all") {
        if (heroArchFilter === "caster" && !c.caster) return false;
        if (heroArchFilter === "melee" && (c.caster || c.rng >= 70)) return false;
        if (heroArchFilter === "ranged" && c.rng < 70 && !c.arch.includes("工程")) return false;
        if (heroArchFilter === "lock" && !c.uniq.some((s) => s.lk && s.lk.length > 0)) return false;
        if (heroArchFilter === "fly" && !c.fly && !c.mounts.some((m) => m.fly)) return false;
      }

      if (q) {
        const mntTxt = c.mounts.map((m) => m.n).join(" ");
        const uniqTxt = c.uniq.map((s) => s.n + " " + s.ef.join(" ")).join(" ");
        const redTxt = c.red.map((s) => s.n + " " + s.ef.join(" ")).join(" ");
        const magTxt = c.magic.map((s) => s.n).join(" ");
        const hay = `${c.n} ${raceName(c.r)} ${c.roleCn} ${c.lore} ${c.arch} ${mntTxt} ${uniqTxt} ${redTxt} ${magTxt}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const dir = heroSortAsc ? 1 : -1;
    list.sort((a, b) => {
      let va, vb;
      switch (heroSortKey) {
        case "n": return dir * a.n.localeCompare(b.n, "zh-CN");
        case "r": return dir * ((raceMap[a.r]?.order ?? 99) - (raceMap[b.r]?.order ?? 99) || (ROLE_ORDER[a.role] - ROLE_ORDER[b.role]));
        case "role": return dir * ((ROLE_ORDER[a.role] - ROLE_ORDER[b.role]) || (raceMap[a.r]?.order ?? 99) - (raceMap[b.r]?.order ?? 99));
        case "lore": return dir * (a.lore || "zzz").localeCompare(b.lore || "zzz", "zh-CN");
        case "ws": va = a.mb + a.map + Math.max(a.bvi, a.bvl); vb = b.mb + b.map + Math.max(b.bvi, b.bvl); break;
        case "res": va = totalResScore(a); vb = totalResScore(b); break;
        default: va = a[heroSortKey] || 0; vb = b[heroSortKey] || 0; break;
      }
      if (va !== vb) return dir * (va - vb);
      return a.n.localeCompare(b.n, "zh-CN");
    });

    return list;
  }

  function renderSkillCol(title, colorVar, items, emptyNote) {
    if (!items || !items.length) {
      return `<div class="skill-col-box">
        <div class="skill-col-title" style="color:${colorVar};"><span>${title}</span><span class="badge">0</span></div>
        <div style="color:var(--text-dim);font-size:0.78rem;">${emptyNote}</div>
      </div>`;
    }
    const nodesHtml = items.map((s) => {
      const rkBadge = s.rk > 0 ? `<span class="mini-tag gold">Lv.${s.rk} 解锁</span>` : "";
      const lkBadge = s.lk && s.lk.length > 0
        ? `<span class="mini-tag fire" title="点出此技能将永久锁定互斥技能">互斥锁死: ${escHtml(s.lk.join(" / "))}</span>`
        : "";
      const effHtml = s.ef && s.ef.length
        ? s.ef.map((e) => `<div>• ${escHtml(e)}</div>`).join("")
        : `<div style="color:var(--text-dim)">主动/被动战技（详见游戏内战斗技能面板）</div>`;
      return `<div class="skill-node-item">
        <div class="skill-node-head">
          <span>${escHtml(s.n)}</span>
          <span>${rkBadge}${lkBadge}</span>
        </div>
        <div class="skill-node-eff">${effHtml}</div>
      </div>`;
    }).join("");

    return `<div class="skill-col-box">
      <div class="skill-col-title" style="color:${colorVar};"><span>${title}</span><span class="badge">${items.length} 项</span></div>
      ${nodesHtml}
    </div>`;
  }

  function renderHeroDetailRow(c) {
    const baseWs = c.mb + c.map;
    // Mount comparison table
    let mountSection = "";
    if (c.mounts && c.mounts.length > 0 && c.mounts.some((m) => m.hp > 0)) {
      const deltaCls = (v, base) => (v > base ? "pos" : v < base ? "neg" : "");
      let mRows = `<tr style="background:var(--gold-soft);">
        <td><strong>🚶 步战 / 初始躯体</strong></td>
        <td class="num">初始</td>
        <td class="num"><strong>${fmt(c.hp)}</strong></td>
        <td class="num">${c.arm}</td>
        <td class="num">${c.spd}${c.fly ? " (飞)" : ""}</td>
        <td class="num">${fmt(c.mass)}</td>
        <td class="num">${c.ma}</td>
        <td class="num">${c.md}</td>
        <td class="num">${baseWs} (破${c.map})</td>
        <td class="num">${c.chg}</td>
      </tr>`;

      c.mounts.forEach((m) => {
        if (m.hp <= 0) return;
        mRows += `<tr>
          <td><strong>🐎 ${escHtml(m.n)}</strong></td>
          <td class="num">${m.rk > 0 ? "Lv." + m.rk : "自带/任务"}</td>
          <td class="num ${deltaCls(m.hp, c.hp)}"><strong>${fmt(m.hp)}</strong></td>
          <td class="num ${deltaCls(m.arm, c.arm)}">${m.arm}</td>
          <td class="num ${deltaCls(m.spd, c.spd)}">${m.spd}${m.fly ? ' <span class="mini-tag fly">飞</span>' : ""}</td>
          <td class="num ${deltaCls(m.mass, c.mass)}">${fmt(m.mass)}</td>
          <td class="num ${deltaCls(m.ma, c.ma)}">${m.ma}</td>
          <td class="num ${deltaCls(m.md, c.md)}">${m.md}</td>
          <td class="num ${deltaCls(m.ws, baseWs)}">${m.ws} (破${m.ap})</td>
          <td class="num ${deltaCls(m.chg, c.chg)}">${m.chg}</td>
        </tr>`;
      });

      mountSection = `<div style="margin:0.85rem 0;">
        <div style="font-weight:700;font-size:0.86rem;color:var(--gold);margin-bottom:0.4rem;">🐉 步战 vs 各阶坐骑实测面板对比（绿字提升 / 红字折损，谨防盲目上坐骑降攻防！）</div>
        <div class="table-wrap" style="margin:0;">
          <table style="min-width:680px;font-size:0.79rem;">
            <thead><tr><th>形态 / 坐骑名称</th><th>解锁等级</th><th>生命值</th><th>护甲</th><th>速度</th><th>质量</th><th>近攻</th><th>近防</th><th>武器威力(破甲)</th><th>冲锋</th></tr></thead>
            <tbody>${mRows}</tbody>
          </table>
        </div>
      </div>`;
    }

    return `<tr class="detail-row">
      <td colspan="13">
        <div style="margin-bottom:0.55rem;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:0.5rem;">
          <div>
            <strong style="font-size:1rem;color:var(--gold);">${escHtml(c.n)}</strong>
            <span class="badge badge-gold" style="margin-left:0.4rem;">${escHtml(c.roleCn)}</span>
            <span class="badge badge-azure" style="margin-left:0.3rem;">${escHtml(c.arch)}</span>
            ${c.lore ? `<span class="badge badge-jade" style="margin-left:0.3rem;">${escHtml(c.lore)}</span>` : ""}
          </div>
          <span style="font-size:0.74rem;color:var(--text-dim);">键值：<code>${escHtml(c.id)}</code> | 自定义造价：${fmt(c.cost)}</span>
        </div>

        <div class="build-steps-grid">
          <div class="build-step-card blue-step">
            <div class="build-step-title">① 前期开荒加点 (Lv.1–11)</div>
            <div>${escHtml(c.build.early)}</div>
          </div>
          <div class="build-step-card">
            <div class="build-step-title">② 中期核心质变 (Lv.12–22)</div>
            <div>${escHtml(c.build.mid)}</div>
          </div>
          <div class="build-step-card jade-step">
            <div class="build-step-title">③ 后期满配成型 (Lv.23–40+)</div>
            <div>${escHtml(c.build.late)}</div>
          </div>
          <div class="build-step-card crimson-step">
            <div class="build-step-title">④ 坐骑取舍 & 互斥分支预警</div>
            <div style="margin-bottom:0.3rem;"><strong>坐骑：</strong>${escHtml(c.build.mount)}</div>
            <div><strong>分支：</strong>${escHtml(c.build.lock)}</div>
          </div>
        </div>

        ${mountSection}

        <div class="skill-columns">
          ${renderSkillCol("🟡 专属特殊线 & 个人核心技能", "var(--gold)", c.uniq, "通用基础模板角色，核心强度集中在法术/红蓝黄通用线。")}
          ${c.caster || (c.magic && c.magic.length > 0)
            ? renderSkillCol("🟣 法术 / 符文 / 绑定技能线", "var(--violet)", c.magic, "自带特殊施法体系或神器绑定法术。")
            : ""}
          ${c.role === "LL" || c.role === "GL"
            ? renderSkillCol("🔴 红线（全军兵种加成一览）", "var(--crimson)", c.red, "特殊统帅（无标准通用红线或整合至个人专属线）。")
            : ""}
          ${renderSkillCol(c.role === "LL" || c.role === "GL" ? "🔵 蓝线（战略行军/闪击/补员）" : "🔵 随军与战略地图事务官技能", "var(--azure)", c.blue, "无独立蓝线节点。")}
        </div>
      </td>
    </tr>`;
  }

  function renderHeroesTable() {
    const filtered = getFilteredHeroes();
    const statBadge = document.getElementById("heroes-result-stat");
    const tbody = document.getElementById("heroes-tbody");
    const moreWrap = document.getElementById("heroes-more-wrap");
    if (!tbody) return;

    statBadge.textContent = `当前匹配 ${fmt(filtered.length)} 位领主与英雄`;

    const slice = filtered.slice(0, heroRenderLimit);
    let html = "";
    slice.forEach((c) => {
      const rowKey = `${c.r}|${c.id}`;
      const isExp = expandedHeroKeys.has(rowKey);
      const ws = c.mb + c.map;
      const roleBadgeCls = c.role === "LL" ? "badge-gold" : c.role === "LH" ? "badge-crimson" : c.role === "GL" ? "badge-azure" : "badge-jade";
      const hasLock = c.uniq.some((s) => s.lk && s.lk.length > 0);

      const mntSummary = c.mounts && c.mounts.length
        ? c.mounts.map((m) => `<span class="mini-tag ${m.fly ? "fly" : ""}">${m.rk > 0 ? "Lv." + m.rk + " " : ""}${escHtml(m.n)}</span>`).join(" ")
        : (c.fly ? `<span class="mini-tag fly">天生飞行</span>` : `<span style="color:var(--text-dim);font-size:0.76rem;">无额外坐骑</span>`);

      html += `<tr class="db-row ${isExp ? "expanded" : ""}" data-hkey="${escHtml(rowKey)}">
        <td>
          <div><strong>${escHtml(c.n)}</strong> ${hasLock ? `<span class="mini-tag fire" title="包含互斥二选一技能分支">含互斥分支</span>` : ""}</div>
          <div style="font-size:0.73rem;color:var(--text-muted);">${escHtml(c.arch)}</div>
        </td>
        <td><strong>${escHtml(raceName(c.r))}</strong></td>
        <td><span class="badge ${roleBadgeCls}">${escHtml(c.roleCn)}</span></td>
        <td>${c.lore ? `<span class="mini-tag mag">${escHtml(c.lore)}</span>` : (c.caster ? `<span class="mini-tag mag">特殊施法</span>` : `<span style="color:var(--text-dim)">—</span>`)}</td>
        <td class="num"><strong>${fmt(c.hp)}</strong>${c.bar > 0 ? `<div style="font-size:0.7rem;color:var(--azure)">+${c.bar}盾</div>` : ""}</td>
        <td class="num">${c.arm}${c.shd > 0 ? ` <span class="pos">🛡${c.shd}%</span>` : ""}</td>
        <td class="num">${c.spd}${c.fly ? ' <span class="mini-tag fly">飞</span>' : ""}<div style="font-size:0.71rem;color:var(--text-dim);">质量 ${fmt(c.mass)}</div></td>
        <td class="num"><strong>${c.ma}</strong> / ${c.md}</td>
        <td class="num"><strong>${ws}</strong> <span style="color:var(--text-muted);font-size:0.74rem;">(破${c.map})</span></td>
        <td class="num">${c.chg}</td>
        <td>${renderResBadges(c)}</td>
        <td style="max-width:220px;">${mntSummary}</td>
        <td style="text-align:center;"><button type="button" class="expand-btn">${isExp ? "收起详情 ▲" : "加点详情 ▼"}</button></td>
      </tr>`;

      if (isExp) {
        html += renderHeroDetailRow(c);
      }
    });

    if (!slice.length) {
      html = `<tr><td colspan="13" style="text-align:center;padding:2rem;color:var(--text-muted);">未找到匹配的角色，请尝试清空关键词或切换左侧种族。</td></tr>`;
    }
    tbody.innerHTML = html;

    if (filtered.length > heroRenderLimit) {
      moreWrap.innerHTML = `
        <button id="btn-heroes-more" class="icon-btn" type="button" style="padding:0.55rem 1.2rem;">
          已显示前 ${heroRenderLimit} / ${filtered.length} 位角色 — 点击显示全部 ${filtered.length} 位
        </button>`;
      document.getElementById("btn-heroes-more").addEventListener("click", () => {
        heroRenderLimit = 9999;
        renderHeroesTable();
      });
    } else {
      moreWrap.innerHTML = "";
    }

    tbody.querySelectorAll(".db-row").forEach((tr) => {
      tr.addEventListener("click", () => {
        const k = tr.dataset.hkey;
        if (expandedHeroKeys.has(k)) expandedHeroKeys.delete(k);
        else expandedHeroKeys.add(k);
        renderHeroesTable();
      });
    });
  }

  function bindHeroesPageEvents() {
    // Populate distinct lores
    const loreSel = document.getElementById("hero-lore-sel");
    const lores = Array.from(new Set((window.WH3_CHARS || []).map((c) => c.lore).filter(Boolean))).sort((a, b) => a.localeCompare(b, "zh-CN"));
    loreSel.innerHTML = `<option value="all">全部魔法系别 (${lores.length}系)</option>` +
      lores.map((l) => `<option value="${escHtml(l)}">${escHtml(l)}</option>`).join("");
    loreSel.value = lores.includes(heroLoreFilter) ? heroLoreFilter : "all";

    const roleBar = document.getElementById("hero-role-pills");
    roleBar.querySelectorAll(".pill-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.role === heroRoleFilter);
      btn.addEventListener("click", () => {
        heroRoleFilter = btn.dataset.role;
        heroRenderLimit = 120;
        roleBar.querySelectorAll(".pill-btn").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        renderHeroesTable();
      });
    });

    const archSel = document.getElementById("hero-arch-sel");
    const kwInput = document.getElementById("hero-kw-input");
    archSel.value = heroArchFilter;
    kwInput.value = heroKeyword;

    archSel.addEventListener("change", () => { heroArchFilter = archSel.value; heroRenderLimit = 120; renderHeroesTable(); });
    loreSel.addEventListener("change", () => { heroLoreFilter = loreSel.value; heroRenderLimit = 120; renderHeroesTable(); });
    kwInput.addEventListener("input", () => {
      heroKeyword = kwInput.value;
      document.getElementById("search-box").value = heroKeyword;
      heroRenderLimit = 120;
      renderHeroesTable();
    });

    document.querySelectorAll("#heroes-table th.sortable").forEach((th) => {
      th.addEventListener("click", () => {
        const k = th.dataset.hsort;
        if (heroSortKey === k) heroSortAsc = !heroSortAsc;
        else { heroSortKey = k; heroSortAsc = (k === "n" || k === "r" || k === "role" || k === "lore"); }
        document.querySelectorAll("#heroes-table th.sortable").forEach((x) => {
          x.classList.remove("active");
          const sp = x.querySelector(".sort-ind");
          if (sp) sp.remove();
        });
        th.classList.add("active");
        th.insertAdjacentHTML("beforeend", ` <span class="sort-ind">${heroSortAsc ? "▲" : "▼"}</span>`);
        renderHeroesTable();
      });
    });

    document.getElementById("btn-export-heroes-csv").addEventListener("click", () => {
      const rows = getFilteredHeroes();
      const header = ["种族", "角色名称", "身份", "战术定位", "魔法系别", "基础生命", "护甲", "格挡%", "速度", "质量", "近战攻击", "近战防御", "基础杀伤", "破甲杀伤", "冲锋加成", "特保%", "物抗%", "远抗%", "法抗%", "解锁坐骑", "核心专属技能", "前期加点建议", "中期加点建议", "坐骑建议"];
      const lines = [header.join(",")];
      rows.forEach((c) => {
        const vals = [
          raceName(c.r), c.n, c.roleCn, c.arch, c.lore || "无",
          c.hp, c.arm, c.shd, c.spd, c.mass, c.ma, c.md, c.mb, c.map, c.chg,
          c.wrd, c.phy, c.mis, c.splr,
          c.mounts.map((m) => (m.rk > 0 ? `Lv.${m.rk}` : "") + m.n).join(" → "),
          c.uniq.map((s) => s.n).join(" / "),
          c.build.early, c.build.mid, c.build.mount
        ];
        lines.push(vals.map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`).join(","));
      });
      downloadCsv(lines.join("\r\n"), `wh3_lords_heroes_${selectedRace}_patch9.1.csv`);
    });
  }

  function downloadCsv(csvContent, filename) {
    const blob = new Blob(["\uFEFF" + csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  // ==================== TAB 1 & 2: COMBAT & ECONOMY CALCULATORS ====================
  function bindCombatCalc() {
    const ids = ["in-ma", "in-base", "in-ap", "in-bonus", "in-elev", "in-mag", "in-fire", "in-md", "in-face", "in-arm", "in-ward", "in-phys", "in-fres"];
    const update = () => {
      const ma = +document.getElementById("in-ma").value;
      const base = +document.getElementById("in-base").value;
      const ap = +document.getElementById("in-ap").value;
      const bonus = +document.getElementById("in-bonus").value;
      const elev = +document.getElementById("in-elev").value;
      const isMag = document.getElementById("in-mag").checked;
      const isFire = document.getElementById("in-fire").checked;
      const md = +document.getElementById("in-md").value;
      const face = +document.getElementById("in-face").value;
      const arm = +document.getElementById("in-arm").value;
      const ward = +document.getElementById("in-ward").value;
      const phys = +document.getElementById("in-phys").value;
      const fres = +document.getElementById("in-fres").value;

      document.getElementById("v-ma").textContent = ma;
      document.getElementById("v-base").textContent = base;
      document.getElementById("v-ap").textContent = ap;
      document.getElementById("v-bonus").textContent = "+" + bonus;
      document.getElementById("v-elev").textContent = (elev >= 0 ? "+" : "") + elev + "%";
      document.getElementById("v-md").textContent = md;
      document.getElementById("v-face-txt").textContent =
        face === 1 ? "正面 (100% MD)" : face === 0.6 ? "侧面 (60% MD)" : "背面 (30% MD)";
      document.getElementById("v-arm").textContent = arm;
      document.getElementById("v-ward").textContent = ward + "%";
      document.getElementById("v-phys").textContent = isMag ? phys + "% (已被魔攻废除!)" : phys + "%";
      document.getElementById("v-fres").textContent = (fres >= 0 ? "+" : "") + fres + "%";

      const rawWS = base + ap;
      const apShare = rawWS > 0 ? ap / rawWS : 0.5;
      const effBase = (base + bonus * (1 - apShare)) * (1 + elev / 100);
      const effAP = (ap + bonus * apShare) * (1 + elev / 100);
      const effMA = ma + bonus;
      const effMD = Math.round(md * face);
      const hitChance = clamp(35 + effMA - effMD, 8, 90);

      const armMit = expectedArmourMitigation(arm);
      const activePhys = isMag ? 0 : phys;
      const activeFire = isFire ? fres : 0;
      const totalRes = clamp(ward + activePhys + activeFire, -100, 90);

      const postArmourDmg = effBase * (1 - armMit / 100) + effAP;
      const dmgOnHit = Math.max(1, postArmourDmg * (1 - totalRes / 100));
      const expectedSwing = dmgOnHit * (hitChance / 100);
      const ehpMult = totalRes < 100 ? 1 / (1 - totalRes / 100) : 10;

      document.getElementById("out-hit").textContent = hitChance + "%";
      document.getElementById("out-arm").textContent = armMit.toFixed(1) + "%";
      document.getElementById("out-res").textContent = totalRes + "%";
      document.getElementById("out-ehp").textContent = ehpMult.toFixed(2) + "x";

      document.getElementById("out-breakdown").innerHTML =
        `有效近攻 <strong>${effMA}</strong> vs 朝向后近防 <strong>${effMD}</strong> → 命中率 <strong>${hitChance}%</strong><br/>` +
        `单刀折后基础伤 <strong>${(effBase * (1 - armMit / 100)).toFixed(1)}</strong> + 破甲伤 <strong>${effAP.toFixed(1)}</strong> = 护甲后 <strong>${postArmourDmg.toFixed(1)}</strong><br/>` +
        `经 <strong>${totalRes}%</strong> 抗性结算：命中实伤 <strong>${dmgOnHit.toFixed(1)}</strong> | <strong>每刀数学期望：${expectedSwing.toFixed(1)} HP</strong>`;
    };

    ids.forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.addEventListener("input", update);
      if (el) el.addEventListener("change", update);
    });
    update();
  }

  function bindEconomyCalc() {
    const sel = document.getElementById("in-erace");
    sel.innerHTML = window.RACE_ECON_DATA
      .map((r, i) => `<option value="${i}">${r.race}</option>`)
      .join("");

    const ids = ["in-erace", "in-killval", "in-routval", "in-lootbuff", "in-cityval", "in-sackbuff", "in-crates", "in-tariff", "in-tradebuff", "in-cdur"];
    const update = () => {
      const r = window.RACE_ECON_DATA[+sel.value] || window.RACE_ECON_DATA[0];
      const killVal = +document.getElementById("in-killval").value;
      const routVal = +document.getElementById("in-routval").value;
      const lootBuff = +document.getElementById("in-lootbuff").value;
      const cityVal = +document.getElementById("in-cityval").value;
      const sackBuff = +document.getElementById("in-sackbuff").value;
      const crates = +document.getElementById("in-crates").value;
      const tariff = +document.getElementById("in-tariff").value;
      const tradeBuff = +document.getElementById("in-tradebuff").value;
      const cdur = +document.getElementById("in-cdur").value;

      document.getElementById("v-erace-tag").textContent = r.lootNote;
      document.getElementById("v-killval").textContent = fmt(killVal);
      document.getElementById("v-routval").textContent = fmt(routVal);
      document.getElementById("v-lootbuff").textContent = "+" + lootBuff + "%";
      document.getElementById("v-cityval").textContent = fmt(cityVal);
      document.getElementById("v-sackbuff").textContent = "+" + sackBuff + "%";
      document.getElementById("v-crates").textContent = crates + " 箱";
      document.getElementById("v-tariff").textContent = fmt(tariff);
      document.getElementById("v-tradebuff").textContent = "+" + tradeBuff + "%";
      const durMod = CARAVAN_DURATION_MODS[cdur] || 0;
      document.getElementById("v-cdur").textContent = `${cdur} 回合 (+${durMod}%)`;

      const basePool = 0.10 * killVal + 0.05 * routVal;
      let pbMult = Math.max(0.05, 1 + (r.lootMod + lootBuff) / 100);
      if (r.race.indexOf("混沌矮人") >= 0) {
        pbMult = 0.40 * (1 + lootBuff / 100);
      }
      const pbLoot = basePool * pbMult;
      const pbRansom = pbLoot + killVal * 0.10;

      const baseCityAction = cityVal * 0.5;
      const sackGold = baseCityAction * r.sackMult * Math.max(0, 1 + (r.sackTrait + sackBuff) / 100);
      const razeGold = baseCityAction * r.razeMult * Math.max(0, 1 + (r.razeTrait + sackBuff) / 100);

      document.getElementById("out-pbloot").textContent = fmt(pbLoot);
      document.getElementById("out-pbransom").textContent = fmt(pbRansom);
      document.getElementById("out-sack").textContent = r.sackMult > 0 ? fmt(sackGold) : "无此项";
      document.getElementById("out-raze").textContent = fmt(razeGold);

      const ratioWarn =
        razeGold > sackGold
          ? `<span class="pos">★ 该族烧城收益高于普通劫掠（烧城霸主）！</span>`
          : r.sackMult > 0 && razeGold <= sackGold * 0.25
          ? `<span class="neg">⚠ 警告：该族直接烧城仅得劫掠的 ${Math.round((razeGold / sackGold) * 100)}%，切勿直接点烧城！应先劫掠再烧或卖城！</span>`
          : `<span>该族攻城主要联动特殊资源（苦工/颅骨/黑湾等）。</span>`;

      document.getElementById("out-econ-note").innerHTML =
        `<strong>${r.race}</strong> | 补给线：${r.supply}<br/>` +
        `战后实效倍率：<strong>${(pbMult * 100).toFixed(0)}%</strong> | 劫掠乘数：<code>${r.sackMult}</code> (天赋 ${r.sackTrait >= 0 ? "+" : ""}${r.sackTrait}%) | 烧城乘数：<code>${r.razeMult}</code><br/>` +
        `${ratioWarn}<br/><span style="color:var(--text-muted)">${r.special}</span>`;

      const tradeTotal = (tariff + crates * 50) * (1 + tradeBuff / 100);
      const caravanPayout = 2000 * (1 + durMod / 100);
      document.getElementById("out-trade").textContent = fmt(tradeTotal);
      document.getElementById("out-caravan").textContent = fmt(caravanPayout);
    };

    ids.forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.addEventListener("input", update);
      if (el) el.addEventListener("change", update);
    });
    update();
  }

  function renderRaceMatrix(groupFilter) {
    const tbody = document.getElementById("race-econ-tbody");
    if (!tbody) return;
    const rows = window.RACE_ECON_DATA.filter((r) => groupFilter === "all" || r.group === groupFilter);
    tbody.innerHTML = rows
      .map((r) => {
        const lootCls = r.lootMod > 0 ? "pos" : r.lootMod < 0 ? "neg" : "";
        const sackPct = r.sackMult > 0 ? Math.round(r.sackMult * (1 + r.sackTrait / 100) * 100) + "%" : "—";
        const razePct = Math.round(r.razeMult * (1 + r.razeTrait / 100) * 100) + "%";
        return `<tr>
          <td><strong>${r.race}</strong></td>
          <td class="num ${lootCls}">${r.lootNote}</td>
          <td class="num ${r.sackMult * (1 + r.sackTrait / 100) >= 1.5 ? "pos" : r.sackMult < 0.5 ? "neg" : ""}">${sackPct}</td>
          <td class="num ${r.razeMult >= 1.0 ? "pos" : "neg"}">${razePct}</td>
          <td>${r.supply}</td>
          <td>${r.trade}</td>
          <td>${r.special}</td>
        </tr>`;
      })
      .join("");
  }

  function bindRaceFilterPills() {
    const bar = document.getElementById("econ-pills");
    if (!bar) return;
    bar.querySelectorAll(".pill-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        currentEconGroupFilter = btn.dataset.group;
        bar.querySelectorAll(".pill-btn").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        renderRaceMatrix(currentEconGroupFilter);
      });
    });
  }

  function applySectionSearchFilter(query) {
    const q = (query || "").trim().toLowerCase();
    document.querySelectorAll("#main-content .section-card").forEach((sec) => {
      if (!q) {
        sec.classList.remove("hidden");
      } else {
        const match = sec.textContent.toLowerCase().indexOf(q) >= 0;
        sec.classList.toggle("hidden", !match);
      }
    });
  }

  // ==================== INITIALIZATION ====================
  document.addEventListener("DOMContentLoaded", () => {
    document.querySelectorAll(".nav-tab").forEach((btn) => {
      btn.addEventListener("click", () => {
        const p = btn.dataset.page;
        window.location.hash = p;
        renderPage(p);
      });
    });

    document.getElementById("search-box").addEventListener("input", (e) => {
      const val = e.target.value;
      if (currentPage === "units") {
        unitKeyword = val;
        const kw = document.getElementById("unit-kw-input");
        if (kw) kw.value = val;
        unitRenderLimit = 150;
        renderUnitsTable();
      } else if (currentPage === "heroes") {
        heroKeyword = val;
        const kw = document.getElementById("hero-kw-input");
        if (kw) kw.value = val;
        heroRenderLimit = 120;
        renderHeroesTable();
      } else {
        applySectionSearchFilter(val);
      }
    });

    document.getElementById("theme-toggle").addEventListener("click", () => {
      const html = document.documentElement;
      const next = html.getAttribute("data-theme") === "light" ? "dark" : "light";
      html.setAttribute("data-theme", next);
      document.getElementById("theme-toggle").textContent = next === "light" ? "切换暗色" : "切换亮色";
    });

    window.addEventListener("hashchange", () => {
      const h = window.location.hash.replace("#", "");
      if (VALID_PAGES.includes(h) && h !== currentPage) {
        renderPage(h, true);
      }
    });

    const initialHash = window.location.hash.replace("#", "");
    renderPage(VALID_PAGES.includes(initialHash) ? initialHash : "combat", true);
  });
})();
