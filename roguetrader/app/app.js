/*
 * Warhammer 40,000: Rogue Trader — Multi-Branch Nonlinear Truth Compendium SPA
 * Pure declarative consumer of window.RT_DB (compiled strictly from data/rt_truth.sqlite).
 * Zero monkey-patching, offline file:// compatible.
 */
(function () {
  "use strict";

  const DB = window.RT_DB || {};
  const CoreMeta = DB.coreMeta || {};
  const Walkthrough = DB.walkthrough || {};
  const Combat = DB.combat || {};
  const Catalog = DB.catalog || {};
  const World = DB.world || {};
  const Builds = DB.builds || {};
  const AreaMaps = DB.areaMaps || {};

  // Unobtainable NPC / test statuses hidden from Catalog table & grid by default
  // (Still 100% indexed in ITEM_BY_GUID / CODE / NAME so all hyperlinks open their detail page!)
  const UNOBTAINABLE_ITEM_STATUSES = new Set([
    "NPC 禁搜刮",
    "NPC专属禁搜刮",
    "未开放/测试或敌舰内部配置",
    "NPC配装或随机掉落池待实机确认",
  ]);

  function isPlayerObtainableItem(it) {
    return it && !UNOBTAINABLE_ITEM_STATUSES.has(it.status);
  }

  // Fast O(1) Lookup Indexes built once at startup (indexes ALL 2,860 items for hyperlink safety)
  const ITEM_BY_GUID = new Map();
  const ITEM_BY_CODE = new Map();
  const ITEM_BY_NAME = new Map();
  (Catalog.items || []).forEach((it) => {
    ITEM_BY_GUID.set(it.guid, it);
    ITEM_BY_CODE.set(it.code, it);
    if (!ITEM_BY_NAME.has(it.name)) ITEM_BY_NAME.set(it.name, it);
  });

  const EXCLUSIVE_BY_GUID = new Map();
  (Walkthrough.exclusiveItems || []).forEach((ex) => {
    if (ex.item_guid) EXCLUSIVE_BY_GUID.set(ex.item_guid, ex);
  });

  const STEP_BY_ID = new Map();
  (Walkthrough.steps || []).forEach((s, idx) => {
    s._globalIdx = idx;
    STEP_BY_ID.set(s.step_id, s);
  });

  const HUB_BY_ID = new Map();
  const STEPS_BY_HUB = new Map();
  (Walkthrough.campaignHubs || []).forEach((h) => {
    HUB_BY_ID.set(h.hub_id, h);
    STEPS_BY_HUB.set(
      h.hub_id,
      (h.step_ids || []).map((sid) => STEP_BY_ID.get(sid)).filter(Boolean)
    );
  });

  const DECISION_BY_KEY = new Map();
  (Walkthrough.decisions || []).forEach((d) => DECISION_BY_KEY.set(d.decision_key, d));

  const LOCK_BY_ID = new Map();
  (Walkthrough.longRangeLocks || []).forEach((lk) => LOCK_BY_ID.set(lk.lock_id, lk));

  const BOSS_BY_UID = new Map();
  (Combat.bosses || []).forEach((b) => BOSS_BY_UID.set(Number(b.unit_id), b));

  const MACRO_PAGE_BY_ID = new Map();
  (Walkthrough.macroChapters || []).forEach((ch) => {
    (ch.pages || []).forEach((pg) => MACRO_PAGE_BY_ID.set(pg.page_id, pg));
  });

  const BUILD_BY_ID = new Map();
  (Builds.masterBuilds || []).forEach((b) => BUILD_BY_ID.set(b.build_id, b));

  const ARCHIVE_BY_ID = new Map();
  (Builds.historicalArchive || []).forEach((p) => ARCHIVE_BY_ID.set(p.id, p));
  const NODE_CATALOG = Builds.nodeCatalog || {};

  // Unified 3,136 Build Features O(1) Lookup Indexes (Abilities, Talents, Archetypes, Origins, Homeworlds, Familiars, Stats, Rules)
  const FEATURE_LIST = Builds.features || [];
  const FEATURE_META = Builds.featureMeta || {};
  const STAT_ZH_TO_NID = Object.assign(
    {
      弹道技能: "2", 敏捷: "3", 感知: "4", 力量: "5", 社交: "6", 智力: "7", 坚韧: "8", 武器技能: "9", 意志: "10", 意志抗性: "10",
      运动: "11", 警觉: "12", 坚忍: "13", 饮酒: "13", 胁迫: "14", 商业: "15", 爆破: "16", 逻辑: "17",
      "知识（帝国）": "18", "知识（异形）": "19", 医疗: "20", 劝说: "21", 科技使用: "22", "知识（亚空间）": "632",
    },
    FEATURE_META.stat_display_to_node_id || {}
  );
  const ROLE_ZH_TO_NID = FEATURE_META.role_to_node_id || {};

  const FEATURE_BY_ID = new Map();
  const FEATURE_BY_NAME = new Map();
  FEATURE_LIST.forEach((f) => {
    const fid = String(f.id);
    FEATURE_BY_ID.set(fid, f);
    if (f.n) {
      const prev = FEATURE_BY_NAME.get(f.n);
      if (!prev || (!prev.pf && f.pf) || (prev.pf === f.pf && f.mCnt > prev.mCnt)) {
        FEATURE_BY_NAME.set(f.n, f);
      }
    }
    if (f.en) {
      const enKey = f.en.toLowerCase();
      if (!FEATURE_BY_NAME.has(enKey)) FEATURE_BY_NAME.set(enKey, f);
    }
  });

  const FEATURE_UI_GROUPS = [
    ["all", "📚 全部词条类型"],
    ["ability", "🔴 主动能力与英雄壮举"],
    ["career_talent", "🟡 职业与典范专属天赋"],
    ["common_talent", "🔵 通用·灵能·母星·出身天赋"],
    ["origin_archetype", "🧬 职业·母星·出身·信念阶位"],
    ["familiar", "🦅 使仆协议与能力（DLC2）"],
    ["trait", "✨ 角色与同伴固有特性"],
    ["stat_skill", "🟢 九大属性与十三项技能"],
    ["rule_status", "📐 战斗规则与状态效果"],
  ];
  const FEATURE_GROUP_LABEL = Object.fromEntries(FEATURE_UI_GROUPS);

  // Character Roster Groups for BD Academy Sidebar
  const CHARACTER_TIERS = [
    {
      tierId: "protagonist",
      title: "👑 领主舰长（主角流派）",
      subjects: ["领主舰长"],
    },
    {
      tierId: "act1",
      title: "⚔ 第一章入队同伴（7人）",
      subjects: ["阿贝拉德", "伊迪拉", "阿洁塔", "卡西娅", "帕斯卡", "海因里希", "绮贝菈"],
    },
    {
      tierId: "act2",
      title: "🌌 第二章与DLC同伴（5人）",
      subjects: ["婕伊", "伊莉耶特", "索罗蒙", "伊奥贡", "斯特拉"],
    },
    {
      tierId: "late",
      title: "💀 中后期与隐藏同伴（5人）",
      subjects: ["乌尔法", "玛拉斋", "卡里戈斯·温特斯凯尔", "因森蒂娅·库尔达", "残暴者乌拉隆"],
    },
  ];

  const ALL_13_SKILLS = [
    "运动", "坚忍", "警觉", "科技使用", "逻辑", "爆破", "医疗",
    "知识（帝国）", "知识（亚空间）", "知识（异形）", "劝说", "胁迫", "商业",
  ];

  // Persistent local reading progress, playthrough branch state & BD level bookmarks
  const STORAGE_KEY = "rt_compendium_done_steps_v1";
  const BRANCH_STORAGE_KEY = "rt_compendium_branch_state_v1";
  const BD_LV_STORAGE_KEY = "rt_compendium_bd_levels_v1";

  let doneSteps = new Set();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) doneSteps = new Set(JSON.parse(raw));
  } catch (_) {}

  let bdLevelMarks = {};
  try {
    const rawLv = localStorage.getItem(BD_LV_STORAGE_KEY);
    if (rawLv) bdLevelMarks = JSON.parse(rawLv) || {};
  } catch (_) {}

  let branchState = {
    dlcs: { 1: true, 2: true, 3: true, 4: true },
    act1Order: "",
    hideExcludedSteps: false,
    hideExcludedProse: false,
    decisions: {},
  };
  try {
    const rawB = localStorage.getItem(BRANCH_STORAGE_KEY);
    if (rawB) {
      const parsed = JSON.parse(rawB);
      if (parsed && typeof parsed === "object") {
        branchState = {
          dlcs: Object.assign({ 1: true, 2: true, 3: true, 4: true }, parsed.dlcs || {}),
          act1Order: String(parsed.act1Order || ""),
          hideExcludedSteps: Boolean(parsed.hideExcludedSteps),
          hideExcludedProse: Boolean(parsed.hideExcludedProse),
          decisions: Object.assign({}, parsed.decisions || {}),
        };
      }
    }
  } catch (_) {}

  function saveDoneSteps() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(Array.from(doneSteps))); } catch (_) {}
  }

  function saveBdLevelMarks() {
    try { localStorage.setItem(BD_LV_STORAGE_KEY, JSON.stringify(bdLevelMarks)); } catch (_) {}
  }

  function saveBranchState() {
    try { localStorage.setItem(BRANCH_STORAGE_KEY, JSON.stringify(branchState)); } catch (_) {}
    updateBranchHeaderBadge();
  }

  function updateBranchHeaderBadge() {
    const btn = document.getElementById("branchStateBtn");
    const span = document.getElementById("branchStateSummary");
    if (!btn || !span) return;
    const decCnt = Object.keys(branchState.decisions || {}).length;
    const offDlcs = [1, 2, 3, 4].filter((d) => !branchState.dlcs[d]);
    const parts = [];
    if (branchState.act1Order) parts.push(`第1章:${branchState.act1Order}`);
    if (decCnt > 0) parts.push(`已定${decCnt}项抉择`);
    if (offDlcs.length > 0) parts.push(`关${offDlcs.length}部DLC`);
    if (parts.length > 0) {
      btn.classList.add("has-active");
      span.textContent = `周目降噪：${parts.join(" · ")}`;
    } else {
      btn.classList.remove("has-active");
      span.textContent = "周目状态：全分支并列";
    }
  }

  // Application State
  const firstHubId = (Walkthrough.campaignHubs && Walkthrough.campaignHubs[0] && Walkthrough.campaignHubs[0].hub_id) || "all";
  const state = {
    tab: "walkthrough", // walkthrough | space_boss | catalog | world | builds | engine
    wtMode: "topology", // topology | interrupts | steps | decisions | macro
    topoAct: "all",
    topoLane: "all", // all | main_station | ship_sandbox | companion_dlc | ponr
    topoDlc: "all",
    topoQuery: "",
    collapsedActs: {},
    evacSide: "平民",
    evacCap: "2",

    intAct: "all",
    intDlc: "all",
    intUrgency: "all",
    intQuery: "",

    wtHub: firstHubId,
    wtVol: "all",
    wtDlc: "all",
    wtFilter: "",
    wtOnlyCombat: false,
    wtOnlyDespawnLoot: false,
    wtSplitMap: true, // Left prose + Right sticky Auspex map on wide screens
    currentStepId: (Walkthrough.steps && Walkthrough.steps[0] && Walkthrough.steps[0].step_id) || "P01",

    decSub: "matrix", // matrix | exclusives | locks
    decAct: "all",
    decOnlyItemImpact: false,
    decExStatus: "all", // all | locked_in | open | forfeited
    decQuery: "",

    macroSub: "guides", // guides | cutoffs
    currentMacroPageId: (Walkthrough.macroChapters && Walkthrough.macroChapters[0] && Walkthrough.macroChapters[0].pages[0] && Walkthrough.macroChapters[0].pages[0].page_id) || 0,
    cutoffChapterFilter: "all",
    cutoffQuery: "",

    mapStepId: "",
    mapPointIdx: 0,
    mapHighlightPinIdxs: [],
    mapShowCargo: true,
    mapFocusCenterIdx: -1,
    mapAngleOffset: 0,
    mapFloorOnly: false,
    mapShowEnemies: true,
    mapWaveIdx: -1,
    mapZoom: 1.0,
    mapPanX: 0,
    mapPanY: 0,

    sbSub: "space", // space | boss
    bossFilter: "",
    bossRankFilter: "all",
    shipFaction: "all",

    catSub: "items", // items | vendors | bestiary | audit
    itemQuery: "",
    itemCat: "all",
    itemRarity: "all",
    itemAct: "all",
    itemTag: "all", // all | psy | pen | ap | crit | heavy | conviction | exclusive
    itemView: "cards", // cards | table
    itemIncludeNpc: false, // Default FALSE: hide unobtainable NPC/test items from list, keep pages for hyperlinks
    itemPage: 1,
    vendorFaction: "all",
    vendorQuery: "",
    vendorMaxPf: 0, // 0 = no limit
    unitQuery: "",
    unitRankFilter: "all",
    unitSort: "rank",
    auditQuery: "",

    worldSub: "colonies", // colonies | resources | systems | rumors
    colonyFilter: "all",
    sysAct: "all",
    sysQuery: "",

    bdSub: "master", // master | features | parties | starship | archive
    selectedBuildId: (Builds.masterBuilds && Builds.masterBuilds[0] && Builds.masterBuilds[0].build_id) || "",
    bdSubjectFilter: "all",
    bdQuery: "",
    bdTierTab: "all", // all | t1 | t2 | t3
    bdCompactMode: true, // Default TRUE: scannable 1-screen cheat-sheet mode with expandable rows!
    bdExpandedLevels: {}, // level -> bool
    featQuery: "",
    featGroup: "all",
    featTag: "all",
    featScaleStat: "all",
    featSort: "master_hot", // master_hot | archive_hot | id_asc
    featView: "table", // table | cards
    featIncludeEnemy: false,
    featOnlyBdUsed: false,
    featPage: 1,
    selectedArchiveId: "", // "" = archive card grid; plan id = full per-level archive detail view
    archiveSubjectFilter: "all",
    archiveTierFilter: "all",
    archiveAuthorFilter: "all",
    archiveQuery: "",
  };

  function esc(val) {
    if (val === null || val === undefined) return "";
    return String(val)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function nl2br(s) {
    return esc(s).replace(/\n/g, "<br>");
  }

  function highlightNumbersHtml(rawText) {
    return nl2br(rawText).replace(
      /([+-]?\d+(?:\.\d+)?%?|×\d+)/g,
      `<strong style="color:var(--gold-bright);font-family:var(--font-mono)">$1</strong>`
    );
  }

  // Turn CSV/encyclopedia `#<node_id>` references (e.g. `双武器战斗 #763`) into clickable feature chips
  function linkifyFeatureRefsHtml(rawText) {
    if (!rawText) return "";
    const pattern = /([^\s、，,；;（()）#]{1,32}?)\s*#(\d+)/g;
    let out = "";
    let lastIdx = 0;
    let m;
    const src = String(rawText);
    while ((m = pattern.exec(src)) !== null) {
      out += nl2br(src.slice(lastIdx, m.index));
      const lbl = m[1];
      const nid = m[2];
      if (FEATURE_BY_ID.has(nid)) {
        out += `<span class="entity-chip" onclick="RTApp.openFeature('${esc(nid)}', event)">${esc(lbl)} <small>#${esc(nid)}</small></span>`;
      } else {
        out += esc(m[0]);
      }
      lastIdx = pattern.lastIndex;
    }
    out += nl2br(src.slice(lastIdx));
    return out;
  }

  // Auto-link `「...」` / `【...】` quoted terms AND build-specific picked talents/items inside BD tactical prose!
  function linkifyBuildProseHtml(rawText, extraNameToActionMap) {
    if (!rawText) return "";
    const src = String(rawText);
    const resolveTermChip = (term) => {
      const clean = term.trim();
      if (!clean || clean.length < 2) return null;
      if (extraNameToActionMap && extraNameToActionMap.has(clean)) {
        const act = extraNameToActionMap.get(clean);
        return act.kind === "item"
          ? `<span class="inline-feat-link" onclick="RTApp.openItem('${esc(act.id)}')" title="点击查看装备详情">🎁${esc(clean)}</span>`
          : `<span class="inline-feat-link" onclick="RTApp.openFeature('${esc(act.id)}', event)" title="点击查看词条机制说明">${esc(clean)}</span>`;
      }
      if (STAT_ZH_TO_NID[clean]) {
        return `<span class="inline-feat-link" onclick="RTApp.openFeature('${esc(STAT_ZH_TO_NID[clean])}', event)" title="点击查看属性/技能规则">${esc(clean)}</span>`;
      }
      const fHit = FEATURE_BY_NAME.get(clean);
      if (fHit) {
        return `<span class="inline-feat-link" onclick="RTApp.openFeature('${esc(fHit.id)}', event)" title="点击查看词条机制说明">${esc(clean)}</span>`;
      }
      const iHit = ITEM_BY_NAME.get(clean);
      if (iHit) {
        return `<span class="inline-feat-link" onclick="RTApp.openItem('${esc(iHit.guid)}')" title="点击查看装备详情">🎁${esc(clean)}</span>`;
      }
      return null;
    };

    const linkPlainChunk = (plainSegment) => {
      if (!plainSegment) return "";
      if (!extraNameToActionMap || extraNameToActionMap.size === 0) return nl2br(plainSegment);
      const keys = Array.from(extraNameToActionMap.keys()).filter((k) => k.length >= 2).sort((a, b) => b.length - a.length);
      if (!keys.length) return nl2br(plainSegment);
      const escapedKeys = keys.map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
      const rx = new RegExp(escapedKeys.join("|"), "g");
      let res = "";
      let pIdx = 0;
      let pm;
      while ((pm = rx.exec(plainSegment)) !== null) {
        res += nl2br(plainSegment.slice(pIdx, pm.index));
        const chip = resolveTermChip(pm[0]);
        res += chip || esc(pm[0]);
        pIdx = rx.lastIndex;
      }
      res += nl2br(plainSegment.slice(pIdx));
      return res;
    };

    const quoteRx = /([「【])([^」】]{2,48})([」】])/g;
    let htmlOut = "";
    let cursor = 0;
    let qm;
    while ((qm = quoteRx.exec(src)) !== null) {
      htmlOut += linkPlainChunk(src.slice(cursor, qm.index));
      const openBr = qm[1];
      const inner = qm[2];
      const closeBr = qm[3];
      const direct = resolveTermChip(inner);
      if (direct) {
        htmlOut += esc(openBr) + direct + esc(closeBr);
      } else if (/[+/→、]/.test(inner)) {
        const subParts = inner.split(/(\s*[+/→、]\s*)/);
        const linkedSub = subParts
          .map((sp) => {
            if (/^\s*[+/→、]\s*$/.test(sp)) return esc(sp);
            return resolveTermChip(sp) || esc(sp);
          })
          .join("");
        htmlOut += esc(openBr) + linkedSub + esc(closeBr);
      } else {
        htmlOut += esc(openBr) + linkPlainChunk(inner) + esc(closeBr);
      }
      cursor = quoteRx.lastIndex;
    }
    htmlOut += linkPlainChunk(src.slice(cursor));
    return htmlOut;
  }

  function buildContextTermMapForMaster(bd) {
    const mp = new Map();
    if (!bd) return mp;
    [
      [bd.tier1_archetype_zh, bd.tier1_node_id],
      [bd.tier2_archetype_zh, bd.tier2_node_id],
      [bd.tier3_archetype_zh, bd.tier3_node_id],
      [bd.homeworld_zh, bd.homeworld_node_id],
      [bd.origin_zh, bd.origin_node_id],
    ].forEach(([nm, nid]) => {
      if (nm && nid) mp.set(nm, { kind: "feat", id: String(nid) });
    });
    (bd.level_progression_1_55 || []).forEach((row) => {
      (row.auto_grants || []).forEach((ag) => {
        if (ag.name_zh && ag.node_id) mp.set(ag.name_zh, { kind: "feat", id: String(ag.node_id) });
      });
      (row.picks || []).forEach((pk) => {
        if (pk.primary && pk.primary.name_zh && pk.primary.node_id !== null && !pk.primary.stat_key) {
          mp.set(pk.primary.name_zh, { kind: "feat", id: String(pk.primary.node_id) });
        }
        (pk.alternatives_resolved || []).forEach((al) => {
          if (al.name_zh && al.node_id) mp.set(al.name_zh, { kind: "feat", id: String(al.node_id) });
        });
      });
    });
    Object.values(bd.gear_progression || {}).forEach((slots) => {
      (slots || []).forEach((sl) => {
        (sl.items || []).forEach((it) => {
          if (it.guid && it.name_zh) mp.set(it.name_zh, { kind: "item", id: it.guid });
        });
      });
    });
    return mp;
  }

  // =========================================================================
  // PLAYTHROUGH STATE & BRANCH COMPATIBILITY EVALUATOR
  // =========================================================================
  function evalDecisionMapMatch(reqObj) {
    if (!reqObj || typeof reqObj !== "object") return { status: "open", reasons: [] };
    const matched = [];
    const conflicts = [];
    for (const [dkey, expected] of Object.entries(reqObj)) {
      if (branchState.decisions[dkey] === undefined) continue;
      const chosen = Number(branchState.decisions[dkey]);
      const dMeta = DECISION_BY_KEY.get(dkey);
      const dTitle = dMeta ? dMeta.title_zh : dkey;
      const chosenLabel = dMeta && dMeta.options[chosen] ? dMeta.options[chosen].label_zh : `#${chosen}`;
      const ok = Array.isArray(expected)
        ? expected.map(Number).includes(chosen)
        : Number(expected) === chosen;
      if (ok) {
        matched.push(`${dTitle}：${chosenLabel}`);
      } else {
        const expIndices = Array.isArray(expected) ? expected.map(Number) : [Number(expected)];
        const expLabels = expIndices
          .map((ix) => (dMeta && dMeta.options[ix] ? dMeta.options[ix].label_zh : `#${ix}`))
          .join(" / ");
        conflicts.push(`需「${dTitle} = ${expLabels}」（当前已选：${chosenLabel}）`);
      }
    }
    if (conflicts.length > 0) return { status: "excluded", reasons: conflicts };
    if (matched.length > 0) return { status: "matched", reasons: matched };
    return { status: "open", reasons: [] };
  }

  function evalStepEligibility(st) {
    if (st.dlc_id && !branchState.dlcs[st.dlc_id]) {
      return { status: "excluded", reasons: [`已在周目状态关闭 DLC${st.dlc_id}（${st.dlc_name}）`] };
    }
    return evalDecisionMapMatch(st.requires);
  }

  function evalProseCondition(condKey) {
    const ord = branchState.act1Order;
    const dec = branchState.decisions;
    if (condKey === "lex") return branchState.dlcs[2] ? "matched" : "excluded";
    if (ord) {
      if (condKey === "firstN") return ord.startsWith("N") ? "matched" : "excluded";
      if (condKey === "lateN") return !ord.startsWith("N") ? "matched" : "excluded";
      if (condKey === "earlyS") return ord.startsWith("S") ? "matched" : "excluded";
      if (condKey === "!earlyS") return !ord.startsWith("S") ? "matched" : "excluded";
      if (condKey === "code") return ord.startsWith("J") ? "matched" : "excluded";
      if (condKey === "pilotlater" || condKey === "report") {
        return ord.indexOf("J") < ord.indexOf("S") ? "matched" : "excluded";
      }
    }
    if (dec.fire !== undefined) {
      const f = Number(dec.fire);
      if (condKey === "secret") return f === 0 ? "matched" : "excluded";
      if (condKey === "!secret") return f !== 0 ? "matched" : "excluded";
      if (condKey === "faithpath") return f === 1 ? "matched" : "excluded";
      if (condKey === "rescue") return f === 2 ? "matched" : "excluded";
    }
    if (condKey === "lost" && dec.earlyShard !== undefined) {
      return Number(dec.earlyShard) !== 0 ? "matched" : "excluded";
    }
    return "open";
  }

  function evalExclusiveItemStatus(ex) {
    const paths = ex.required_decision_paths || [];
    if (!paths.length) return "open";
    let anyPossible = false;
    let anyLocked = false;
    for (const p of paths) {
      const keys = Object.keys(p);
      let pathBroken = false;
      let allMatched = keys.length > 0;
      for (const k of keys) {
        if (branchState.decisions[k] === undefined) {
          allMatched = false;
        } else if (Number(branchState.decisions[k]) !== Number(p[k])) {
          pathBroken = true;
          allMatched = false;
          break;
        }
      }
      if (!pathBroken) anyPossible = true;
      if (allMatched) anyLocked = true;
    }
    if (anyLocked) return "locked_in";
    if (!anyPossible) return "forfeited";
    return "open";
  }

  function formatDecisionPathZh(pathObj) {
    return Object.entries(pathObj || {})
      .map(([k, v]) => {
        const d = DECISION_BY_KEY.get(k);
        if (!d) return `${k}=${v}`;
        const opt = d.options[Number(v)];
        return `${d.title_zh} →「${opt ? opt.label_zh : v}」`;
      })
      .join(" 且 ");
  }

  function tierBadge(tier, hasSpatialRes) {
    if (tier === "T4_OPEN_ISSUE" && hasSpatialRes) {
      return `<span class="badge badge-cyan" title="已通过 E19 场景图谱补齐多入口/高低差空间状态机">空间状态机已核实 (E19)</span>`;
    }
    const map = {
      T1: ["badge-green", "T1 存档与蓝图实证"],
      T1_SAVE_AND_BP: ["badge-green", "T1 存档与蓝图实证"],
      T2: ["badge-cyan", "T2 蓝图与地形核实"],
      T2_BP_AND_GRID: ["badge-cyan", "T2 蓝图与地形核实"],
      T3: ["badge-gold", "T3 蓝图基线核实"],
      T3_V8_BASELINE: ["badge-gold", "T3 蓝图基线核实"],
      T4: ["badge-red", "T4 边界待验"],
      T4_OPEN_ISSUE: ["badge-red", "T4 边界待验"],
    };
    const [cls, lbl] = map[tier] || ["badge-dim", tier || "标准"];
    return `<span class="badge ${cls}">${esc(lbl)}</span>`;
  }

  function hubKindMeta(kind) {
    const map = {
      main_linear: ["badge-gold", "hub-main", "主线推进区域"],
      open_sandbox_hub: ["badge-green", "hub-sandbox", "开放星图枢纽"],
      open_sandbox: ["badge-green", "hub-sandbox", "开放星图枢纽"],
      parallel_station: ["badge-cyan", "hub-parallel", "并发登陆站点"],
      shipboard_region: ["badge-cyan", "hub-parallel", "旗舰独立舱段"],
      orbital_encounter: ["badge-gold", "hub-parallel", "星系轨道遭遇"],
      companion_quest: ["badge-purple", "hub-dlc", "同伴与机魂专线"],
      companion_or_dlc: ["badge-purple", "hub-dlc", "同伴与DLC专线"],
      dlc_arc: ["badge-purple", "hub-dlc", "DLC 独立区域线"],
      point_of_no_return: ["badge-red", "hub-ponr", "终幕跨章不归点"],
    };
    return map[kind] || ["badge-dim", "hub-main", kind || "区域枢纽"];
  }

  function hubLaneCategory(kind) {
    if (kind === "point_of_no_return") return "ponr";
    if (kind === "main_linear" || kind === "parallel_station") return "main_station";
    if (kind === "companion_quest" || kind === "dlc_arc" || kind === "companion_or_dlc") return "companion_dlc";
    return "ship_sandbox";
  }

  function actLabelZh(act) {
    const map = {
      0: "序章 · 旗舰叛乱（单向火场三岔路）",
      1: "第一章 · 莱卡德星系（三站 6 排列并发 + 旗舰独立舱段 + 庆典死线）",
      2: "第二章 · 科罗努斯扩区开放沙盒（60+星系并发 · CR 15–32 · 加冕死线）",
      3: "第三章 · 科摩罗暗黑之城（双入口伏击 + 歌剧院领装救人 + 三轮竞技场）",
      4: "第四章 · 远征与大审判开放沙盒（CR 34–46 · 科罗努斯星门终极不归点）",
      5: "第五章 · 太空死灵墓穴星域与荒垄碑碣终局（诺莫斯/特拉金终幕锁）",
    };
    return map[Number(act)] || `第 ${act} 章`;
  }

  function actShortZh(act) {
    const map = {
      0: "序章 · 旗舰叛乱",
      1: "第一章 · 莱卡德星系",
      2: "第二章 · 科罗努斯扩区",
      3: "第三章 · 科摩罗",
      4: "第四章 · 远征与大审判",
      5: "第五章 · 荒垄碑碣终局",
    };
    return map[Number(act)] || `第 ${act} 章`;
  }

  function rarityBadge(r) {
    const cls = r === "独特" ? "badge-gold" : r === "任务" ? "badge-purple" : r === "制式" ? "badge-cyan" : "badge-dim";
    return `<span class="badge ${cls}">${esc(r || "普通")}</span>`;
  }

  function pickTypeStyle(typeZh) {
    if (["能力", "英雄升级", "使仆"].includes(typeZh)) return ["pick-active", "🔴 " + typeZh];
    if (["天赋", "典范天赋", "特殊选点", "固定特性"].includes(typeZh)) return ["pick-talent", "🟡 " + typeZh];
    if (typeZh === "通用天赋") return ["pick-common", "🔵 " + typeZh];
    return ["pick-stat", "🟢 " + typeZh];
  }

  function pointKindLabel(k) {
    const map = {
      "@": "人物/地标锚点",
      "*": "物资搜取",
      "+": "机关/环境互动",
      "?": "任务触发区",
      ">": "区域转场口",
      "#": "目标/群组位置",
      "^": "关键剧情点",
      "!": "陷阱与险情",
    };
    return map[k] || k || "标点";
  }

  const PROSE_COND_LABELS = {
    loot: ["badge-gold", "可选搜查支路"],
    "!loot": ["badge-dim", "速通直行路线"],
    lex: ["badge-purple", "需《帝国法典》DLC"],
    secret: ["badge-purple", "火场跟随幻象分支"],
    "!secret": ["badge-cyan", "常规主升降机分支"],
    rescue: ["badge-green", "火场疏散船员分支"],
    faithpath: ["badge-gold", "火场穿过火海分支"],
    firstN: ["badge-cyan", "首站先访欧拉克五号"],
    lateN: ["badge-gold", "非首站到欧拉克五号"],
    earlyS: ["badge-cyan", "首站先访小莱卡德"],
    "!earlyS": ["badge-gold", "非首站到小莱卡德"],
    friendly: ["badge-green", "费雷克友善可交谈"],
    "!friendly": ["badge-red", "费雷克敌对或已死"],
    code: ["badge-cyan", "首站监狱星救艾维尼得暗语"],
    help: ["badge-green", "初见已承诺增援马尔加"],
    commended: ["badge-green", "已答应为马尔加记功"],
    pilotlater: ["badge-cyan", "先去监狱星再去星港"],
    report: ["badge-cyan", "已在监狱星询问女飞行员"],
    sabotage: ["badge-purple", "已接设备破坏任务"],
    "!sabotage": ["badge-dim", "未接设备破坏任务"],
    lost: ["badge-red", "未持有序章利刃碎片"],
  };

  function formatInlineStepSpan(raw, points) {
    let out = esc(raw);
    const hasCurly = /\{\d+[^}]*\}/.test(out);
    out = out.replace(/\{(\d+)([^}]*)\}/g, (_, pno, lbl) => {
      const idx0 = Math.max(0, Number(pno) - 1);
      return `<span class="entity-chip" style="color:var(--gold-bright);border-color:var(--border-gold)" onclick="RTApp.selectMapPin(${idx0}, true)" title="点击在右侧地形图聚焦点位 #${pno}">📍#${pno} ${lbl.trim()}</span>`;
    });
    out = out.replace(/\*([^*]+)\*/g, `<strong style="color:var(--gold-bright)">$1</strong>`);
    if (!hasCurly && Array.isArray(points) && points.length) {
      const used = new Set();
      points.forEach((p, idx0) => {
        const lbl = (p.label_zh || "").trim();
        if (!lbl || lbl.length < 2 || lbl === "互动位置" || used.has(lbl)) return;
        const eLbl = esc(lbl);
        if (out.includes(eLbl) && ![...used].some((x) => x.includes(lbl) || lbl.includes(x))) {
          used.add(lbl);
          out = out.replace(
            eLbl,
            `<span class="entity-chip" style="color:var(--gold-bright);border-color:var(--border-gold)" onclick="RTApp.selectMapPin(${idx0}, true)" title="点击在右侧地形图聚焦点位 #${p.point_no}">📍#${p.point_no} ${eLbl}</span>`
          );
        }
      });
    }
    return out;
  }

  function renderStepBodyRich(st) {
    const paras = Array.isArray(st.paragraphs_zh) && st.paragraphs_zh.length
      ? st.paragraphs_zh
      : (st.body_zh || "").split(/\n+/).filter(Boolean);
    let orderNo = 0;
    let hiddenBranchLines = 0;
    const blocks = paras.map((rawLine) => {
      let t = String(rawLine || "").trim();
      if (!t) return "";
      let condBadge = "";
      let condStatus = "open";
      if (t.startsWith("?")) {
        const colon = t.indexOf(":");
        if (colon > 1 && colon < 18) {
          const key = t.slice(1, colon);
          const meta = PROSE_COND_LABELS[key] || ["badge-cyan", `分支 ${key}`];
          condStatus = evalProseCondition(key);
          if (condStatus === "excluded" && branchState.hideExcludedProse) {
            hiddenBranchLines += 1;
            return "";
          }
          const stateTag =
            condStatus === "matched"
              ? " · ✓本周目生效"
              : condStatus === "excluded"
              ? " · 异线分支"
              : "";
          const badgeCls = condStatus === "matched" ? "badge-green" : condStatus === "excluded" ? "badge-dim" : meta[0];
          condBadge = `<span class="badge ${badgeCls}" style="margin-right:6px">${esc(meta[1] + stateTag)}</span>`;
          t = t.slice(colon + 1).trim();
        }
      }
      const wrapCls = condStatus === "excluded" ? " class=\"branch-dimmed\"" : "";
      if (t === "=mixture" && Array.isArray(st.lab_recipes) && st.lab_recipes.length) {
        const hdr = st.lab_recipes[0];
        const rows = st.lab_recipes.slice(1);
        return `<table class="data-table" style="margin:10px 0"><thead><tr>${hdr.map((c) => `<th>${esc(c)}</th>`).join("")}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
      }
      if (t === "=panels") {
        return `<div style="margin:8px 0;display:flex;gap:6px;align-items:center;flex-wrap:wrap"><span style="color:var(--gold-bright);font-size:13px">定位六座反应堆立柱：</span>${[1, 2, 3, 4, 5, 6]
          .map((i) => {
            const pIdxFound = (st.points || []).findIndex((p) => (p.label_zh || "").includes("立柱 " + i));
            const pIdx = pIdxFound >= 0 ? pIdxFound : i;
            const pNo = st.points && st.points[pIdx] ? st.points[pIdx].point_no : i + 1;
            return `<button class="map-ctrl-btn" onclick="RTApp.selectMapPin(${pIdx}, true)">立柱 ${i} (📍#${pNo})</button>`;
          })
          .join("")}</div>`;
      }
      if (t.startsWith("+") && t.includes("/")) {
        const sl = t.indexOf("/");
        const head = t.slice(1, sl).trim();
        const rest = t.slice(sl + 1).trim();
        return `<div${wrapCls} style="padding:8px 13px;border-left:3px solid var(--gold-bright);background:rgba(230,189,104,0.09);margin:8px 0;border-radius:0 6px 6px 0">${condBadge}<strong style="color:var(--gold-bright)">${esc(head)}</strong>：${formatInlineStepSpan(rest, st.points)}</div>`;
      }
      if (t.startsWith("!")) {
        return `<div${wrapCls} style="padding:8px 13px;border-left:3px solid var(--crimson);background:var(--crimson-bg);margin:8px 0;font-size:14px">${condBadge}⚠️ ${formatInlineStepSpan(t.slice(1).trim(), st.points)}</div>`;
      }
      if (t.startsWith(">")) {
        orderNo += 1;
        return `<div${wrapCls} style="display:flex;gap:9px;align-items:baseline;margin:7px 0"><span class="badge badge-gold">${orderNo}</span><div>${condBadge}${formatInlineStepSpan(t.slice(1).trim(), st.points)}</div></div>`;
      }
      return `<p${wrapCls} style="margin:8px 0">${condBadge}${formatInlineStepSpan(t, st.points)}</p>`;
    });
    if (hiddenBranchLines > 0) {
      blocks.push(
        `<div style="margin-top:8px;font-size:12.5px;color:var(--text-dim)">已按当前周目状态折叠 ${hiddenBranchLines} 条异线差分段落 · <span style="color:var(--gold-bright);cursor:pointer;text-decoration:underline" onclick="RTApp.toggleHideExcludedProse()">点击并列展开全部异线段落</span></div>`
      );
    }
    if (st.binary_code) {
      blocks.push(
        `<details style="margin-top:8px;font-size:12.5px"><summary style="cursor:pointer;color:var(--gold-bright)">🔢 展开沉思者二进制完整密码串</summary><code style="display:block;padding:8px;background:var(--bg-deep);border:1px solid var(--border-subtle);border-radius:6px;margin-top:4px;word-break:break-all">${esc(st.binary_code)}</code></details>`
      );
    }
    return blocks.join("");
  }

  function renderDecisionCardHtml(d, compact) {
    const chosenIdx = branchState.decisions[d.decision_key];
    const hasChoice = chosenIdx !== undefined;
    return `
      <div class="card ${hasChoice ? "card-gold" : ""}" style="${compact ? "margin:10px 0;padding:12px 14px" : ""}">
        <div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;align-items:center">
          <div>
            <span class="badge badge-gold">第 ${d.act} 章抉择</span>
            ${d.anchor_step_id ? `<span class="entity-chip" onclick="RTApp.goStep('${esc(d.anchor_step_id)}')">📍 发生步骤 ${esc(d.anchor_step_id)}</span>` : ""}
            ${(d.downstream_gated_steps || []).length ? `<span class="badge badge-purple">影响后续 ${d.downstream_gated_steps.length} 个分支步骤</span>` : ""}
            <strong style="font-size:15px;color:var(--gold-bright);margin-left:6px">${esc(d.title_zh)}</strong>
          </div>
          <div>
            ${hasChoice
              ? `<button class="map-ctrl-btn" onclick="RTApp.setDecision('${esc(d.decision_key)}', null)">恢复未定·并列展示</button>`
              : `<span style="font-size:11.5px;color:var(--text-dim)">未定：并列展示各分支收益与互斥代价</span>`}
          </div>
        </div>
        <div class="decision-opt-grid">
          ${(d.options || [])
            .map((opt) => {
              const isChosen = hasChoice && Number(chosenIdx) === Number(opt.option_idx);
              const isOther = hasChoice && !isChosen;
              const prereqHtml = (opt.prerequisites || []).length
                ? `<div style="font-size:11.5px;color:#cfb2ff"><strong>前置锁：</strong>${opt.prerequisites.map((pr) => `${esc(pr.decision_title_zh)}=「${esc(pr.option_label_zh)}」`).join("；")}</div>`
                : "";
              const gainHtml = (opt.unlocks_exclusive_items || []).length
                ? `<div style="font-size:12px;color:#72e5ab"><strong>🎁 关联互斥孤品：</strong>${opt.unlocks_exclusive_items.map((it) => `<span class="entity-chip" onclick="RTApp.openItem('${esc(it.guid || it.code)}')">${esc(it.name_zh)}</span>`).join("")}</div>`
                : "";
              const lossHtml = (opt.forfeits_exclusive_items || []).length
                ? `<div style="font-size:12px;color:#ff9494"><strong>❌ 选此项永久错失：</strong>${opt.forfeits_exclusive_items.map((it) => `<span class="entity-chip" style="border-color:rgba(207,70,70,0.5);color:#ffadad" onclick="RTApp.openItem('${esc(it.guid || it.code)}')">${esc(it.name_zh)}</span>`).join("")}</div>`
                : "";
              return `
                <div class="decision-opt-box ${isChosen ? "chosen" : ""} ${isOther ? "excluded" : ""}">
                  <div>
                    <div style="display:flex;justify-content:space-between;gap:6px;align-items:center;margin-bottom:4px">
                      <strong style="color:${isChosen ? "#82f5bb" : "var(--text-main)"};font-size:13.5px">${isChosen ? "✓ " : ""}${esc(opt.label_zh)}</strong>
                      <button class="map-ctrl-btn ${isChosen ? "active" : ""}" onclick="RTApp.setDecision('${esc(d.decision_key)}', ${isChosen ? "null" : opt.option_idx})">
                        ${isChosen ? "本周目已选" : "设为本周目选择"}
                      </button>
                    </div>
                    <div style="font-size:13px;color:var(--text-sec)">${esc(opt.consequence_zh)}</div>
                  </div>
                  ${prereqHtml || gainHtml || lossHtml ? `<div style="display:flex;flex-direction:column;gap:4px;padding-top:6px;border-top:1px dashed var(--border-subtle)">${prereqHtml}${gainHtml}${lossHtml}</div>` : ""}
                </div>
              `;
            })
            .join("")}
        </div>
      </div>
    `;
  }

  // =========================================================================
  // MODAL SYSTEM (Item / Unit / Playthrough Branch Console / Global Search)
  // =========================================================================
  const modalBackdrop = document.getElementById("modalBackdrop");
  const modalContent = document.getElementById("modalContent");

  function openModal(html) {
    modalContent.innerHTML = html;
    modalBackdrop.classList.add("open");
  }

  function closeModal() {
    modalBackdrop.classList.remove("open");
  }

  modalBackdrop.addEventListener("click", (e) => {
    if (e.target === modalBackdrop) closeModal();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeModal();
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      document.getElementById("globalSearchInput").focus();
    }
  });

  function openBranchConsoleModal() {
    const decCnt = Object.keys(branchState.decisions || {}).length;
    const lockedItems = (Walkthrough.exclusiveItems || []).filter((x) => evalExclusiveItemStatus(x) === "locked_in");
    const forfeitedItems = (Walkthrough.exclusiveItems || []).filter((x) => evalExclusiveItemStatus(x) === "forfeited");
    const chosenRows = Object.entries(branchState.decisions || {}).map(([dk, oidx]) => {
      const d = DECISION_BY_KEY.get(dk);
      const opt = d && d.options[Number(oidx)];
      return `<span class="badge badge-green" style="margin:3px;padding:4px 8px">
        ${esc(d ? d.title_zh : dk)}：${esc(opt ? opt.label_zh : oidx)}
        <span style="margin-left:6px;cursor:pointer;color:#ffadad" onclick="RTApp.setDecision('${esc(dk)}', null, true)">✕</span>
      </span>`;
    });

    openModal(`
      <div class="card-header">
        <div>
          <h2 class="card-title" style="font-size:19px">🎛 周目状态与多分支降噪控制台</h2>
          <div style="font-size:13px;color:var(--text-sec);margin-top:3px">
            《行商浪人》不存在唯一线性路线。未选时全站默认<strong>并列展示所有分支收益与互斥代价</strong>；登记你本局已做出的选择后，可自动高亮生效路线、降噪异线干扰并实时核算孤品得失。
          </div>
        </div>
        <button class="btn-action" onclick="RTApp.closeModal()">关闭 ✕</button>
      </div>

      <div class="card" style="padding:12px 14px">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
          <strong style="color:var(--gold-bright)">1. 本周目启用 DLC 范围</strong>
          <button class="map-ctrl-btn" onclick="RTApp.resetBranchState()">一键清空全部选择（恢复全并列）</button>
        </div>
        <div style="display:flex;gap:14px;flex-wrap:wrap;margin-top:8px;font-size:13px">
          ${[
            [1, "DLC1 虚空之影 (绮贝菈/教派)"],
            [2, "DLC2 帝国法典 (索罗蒙/无心号)"],
            [3, "DLC3 无限藏馆 (特拉金展馆)"],
            [4, "DLC4 亡者行军 (斯特拉/虚空猎犬号)"],
          ]
            .map(
              ([id, lbl]) => `<label style="display:flex;align-items:center;gap:5px;cursor:pointer">
                <input type="checkbox" ${branchState.dlcs[id] ? "checked" : ""} onchange="RTApp.toggleDlcState(${id}, this.checked)">
                ${esc(lbl)}
              </label>`
            )
            .join("")}
        </div>
      </div>

      <div class="card" style="padding:12px 14px">
        <strong style="color:var(--gold-bright)">2. 第一章莱卡德三站登陆顺序（6 种合法排列）</strong>
        <div style="font-size:12.5px;color:var(--text-sec);margin:4px 0 8px">选定后自动同步首站救援分支及欧拉克早/晚到、监狱星艾维尼暗语、星港防空炮状态提示：</div>
        <div style="display:flex;gap:6px;flex-wrap:wrap">
          <button class="map-ctrl-btn ${!branchState.act1Order ? "active" : ""}" onclick="RTApp.setAct1Order('', true)">未定（并列展示全部早/晚到差分）</button>
          ${(Walkthrough.act1Permutations || [])
            .map(
              (p) => `<button class="map-ctrl-btn ${branchState.act1Order === p.order_code ? "active" : ""}" onclick="RTApp.setAct1Order('${esc(p.order_code)}', true)">
                ${esc(p.order_code)}（${esc(p.sequence_zh.replace(/① |② |③ /g, ""))}）
              </button>`
            )
            .join("")}
        </div>
      </div>

      <div class="card" style="padding:12px 14px">
        <strong style="color:var(--gold-bright)">3. 异线内容展示策略</strong>
        <div style="display:flex;gap:16px;flex-wrap:wrap;margin-top:8px;font-size:13px">
          <label style="display:flex;align-items:center;gap:6px;cursor:pointer">
            <input type="checkbox" ${branchState.hideExcludedSteps ? "checked" : ""} onchange="RTApp.setBranchHideFlag('hideExcludedSteps', this.checked)">
            在侧栏步骤列表中隐藏与已选抉择互斥的异线步骤（默认保留但淡化标注）
          </label>
          <label style="display:flex;align-items:center;gap:6px;cursor:pointer">
            <input type="checkbox" ${branchState.hideExcludedProse ? "checked" : ""} onchange="RTApp.setBranchHideFlag('hideExcludedProse', this.checked)">
            在步骤正文中折叠异线 <code>?分支:</code> 段落（保留一键展开入口）
          </label>
        </div>
      </div>

      <div class="card" style="padding:12px 14px">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap">
          <strong style="color:var(--gold-bright)">4. 已登记剧情抉择（${decCnt} / ${(Walkthrough.decisions || []).length}）与互斥孤品实时核算</strong>
          <button class="btn-action" onclick="RTApp.openDecisionsWorkspace()">前往 91 项完整抉择矩阵 →</button>
        </div>
        <div style="margin-top:8px">
          ${chosenRows.length ? chosenRows.join("") : '<span style="color:var(--text-dim);font-size:12.5px">暂未锁定任何具体抉择（所有路线与孤品当前均并列开放）。</span>'}
        </div>
        ${(lockedItems.length || forfeitedItems.length) ? `
          <div style="margin-top:10px;padding-top:8px;border-top:1px solid var(--border-subtle);font-size:12.5px">
            ${lockedItems.length ? `<div style="color:#72e5ab;margin-bottom:4px"><strong>✅ 已满足前置锁定的互斥孤品（${lockedItems.length}）：</strong>${lockedItems.map((x) => `<span class="entity-chip" onclick="RTApp.openItem('${esc(x.item_guid || x.alias_code)}')">${esc(x.name_zh)}</span>`).join("")}</div>` : ""}
            ${forfeitedItems.length ? `<div style="color:#ff9494"><strong>❌ 因当前已选路线放弃的互斥孤品（${forfeitedItems.length}）：</strong>${forfeitedItems.map((x) => `<span class="entity-chip" onclick="RTApp.openItem('${esc(x.item_guid || x.alias_code)}')">${esc(x.name_zh)}</span>`).join("")}</div>` : ""}
          </div>
        ` : ""}
      </div>
    `);
  }

  document.getElementById("branchStateBtn").addEventListener("click", openBranchConsoleModal);

  window.RTApp = {
    closeModal,
    openBranchConsoleModal,

    toggleDlcState(dlcId, enabled) {
      branchState.dlcs[dlcId] = Boolean(enabled);
      saveBranchState();
      renderAll();
    },

    setAct1Order(orderCode, reopenModal) {
      branchState.act1Order = orderCode || "";
      if (!orderCode) {
        delete branchState.decisions.first;
      } else if (orderCode.startsWith("J")) {
        branchState.decisions.first = 0;
      } else if (orderCode.startsWith("N")) {
        branchState.decisions.first = 1;
      } else if (orderCode.startsWith("S")) {
        branchState.decisions.first = 2;
      }
      saveBranchState();
      renderAll();
      if (reopenModal) openBranchConsoleModal();
    },

    setDecision(dkey, optIdx, reopenModal) {
      if (optIdx === null || optIdx === undefined || optIdx === "") {
        delete branchState.decisions[dkey];
        if (dkey === "first") branchState.act1Order = "";
      } else {
        branchState.decisions[dkey] = Number(optIdx);
      }
      saveBranchState();
      renderAll();
      if (reopenModal) openBranchConsoleModal();
    },

    setBranchHideFlag(prop, val) {
      branchState[prop] = Boolean(val);
      saveBranchState();
      renderAll();
    },

    toggleHideExcludedProse() {
      branchState.hideExcludedProse = !branchState.hideExcludedProse;
      saveBranchState();
      renderAll();
    },

    resetBranchState() {
      branchState = {
        dlcs: { 1: true, 2: true, 3: true, 4: true },
        act1Order: "",
        hideExcludedSteps: false,
        hideExcludedProse: false,
        decisions: {},
      };
      saveBranchState();
      renderAll();
      openBranchConsoleModal();
    },

    openDecisionsWorkspace() {
      closeModal();
      state.tab = "walkthrough";
      state.wtMode = "decisions";
      renderAll();
    },

    jumpToTopoAct(actKey) {
      state.tab = "walkthrough";
      state.wtMode = "topology";
      if (actKey === "all") {
        state.topoAct = "all";
        renderAll();
        window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }
      // Keep full page visible if topoAct === 'all', uncollapse target act, and scroll smoothly to anchor!
      delete state.collapsedActs[String(actKey)];
      if (state.topoAct !== "all" && state.topoAct !== String(actKey)) {
        state.topoAct = "all";
      }
      renderAll();
      const targetEl = document.getElementById(`topo-act-${actKey}`);
      if (targetEl) targetEl.scrollIntoView({ behavior: "smooth", block: "start" });
    },

    scrollToHubCard(hubId) {
      const hub = HUB_BY_ID.get(hubId);
      if (!hub) return;
      delete state.collapsedActs[String(hub.act)];
      if (state.topoAct !== "all" && state.topoAct !== String(hub.act)) state.topoAct = "all";
      state.topoLane = "all";
      renderAll();
      const el = document.getElementById(`hub-card-${hubId}`);
      if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
    },

    toggleActCollapse(actNum) {
      const k = String(actNum);
      state.collapsedActs[k] = !state.collapsedActs[k];
      renderAll();
    },

    openHub(hubId, targetStepId) {
      const hub = HUB_BY_ID.get(hubId);
      if (!hub) return;
      closeModal();
      state.tab = "walkthrough";
      state.wtMode = "steps";
      state.wtHub = hubId;
      state.wtVol = "all";
      state.wtDlc = "all";
      state.wtFilter = "";
      state.currentStepId = targetStepId && STEP_BY_ID.has(targetStepId) ? targetStepId : (hub.step_ids[0] || state.currentStepId);
      renderAll();
      window.scrollTo({ top: 0, behavior: "smooth" });
    },

    toggleSplitMap() {
      state.wtSplitMap = !state.wtSplitMap;
      renderAll();
    },

    openItem(ref) {
      const it = ITEM_BY_GUID.get(ref) || ITEM_BY_CODE.get(ref) || ITEM_BY_NAME.get(ref);
      if (!it) return;
      const obtainable = isPlayerObtainableItem(it);
      const statsHtml = (it.stats || [])
        .map(([k, v]) => `<div class="stat-pill"><span class="stat-pill-lbl">${esc(k)}</span><span class="stat-pill-val">${esc(v)}</span></div>`)
        .join("");
      const reqsHtml = (it.reqs || []).map((r) => `<span class="badge badge-red" style="margin:2px">${esc(r)}</span>`).join("");
      const perksHtml = (it.perks || []).map((p) => `<span class="badge badge-cyan" style="margin:2px">${esc(p)}</span>`).join("");
      const dropsHtml = (it.drops || [])
        .map((sid) => `<span class="entity-chip" onclick="RTApp.goStep('${esc(sid)}')">📍 步骤 ${esc(sid)}</span>`)
        .join("");
      const vendorsHtml = (it.vendors || [])
        .map((v) => `<span class="badge badge-gold" style="margin:2px">⚖ ${esc(v.vendor)} · ${esc(v.shop)} (PF≥${esc(v.pf)} / 声望≥${esc(v.rep)})</span>`)
        .join("");
      const colHtml = (it.colonies || [])
        .map((c) => `<span class="badge badge-green" style="margin:2px">🏛 殖民地：${esc(c.colony_zh)} · ${esc(c.project_name_zh)} (${c.rank}阶)</span>`)
        .join("");
      const poiHtml = (it.planets || [])
        .map((p) => `<span class="badge badge-purple" style="margin:2px">🪐 星图：${esc(p.system_zh)} · ${esc(p.planet_zh)} (${esc(p.poi_name_zh)})</span>`)
        .join("");

      const exRule = EXCLUSIVE_BY_GUID.get(it.guid) || (Walkthrough.exclusiveItems || []).find((x) => x.alias_code === it.code);
      const exHtml = exRule
        ? `<div class="card card-gold" style="padding:10px 14px;margin:10px 0;font-size:13px">
            <strong>⚖️ 抉择互斥孤品条件：</strong>必须满足 ${(exRule.required_decision_paths || []).map((p) => `<span class="badge badge-purple" style="margin:2px">${esc(formatDecisionPathZh(p))}</span>`).join(" 或 ")}
          </div>`
        : "";
      const npcNoticeHtml = !obtainable
        ? `<div class="card card-danger" style="padding:10px 14px;margin:10px 0;font-size:13px">
            <strong>🔒 非玩家常规获取条目（${esc(it.status)}）：</strong>本物品已从装备总库主列表默认隐去，仅保留此独立详情页供敌人随身配装或考据超链接查阅。
          </div>`
        : "";

      openModal(`
        <div class="card-header">
          <div>
            <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-bottom:6px">
              ${rarityBadge(it.rarity)}
              <span class="badge badge-cyan">${esc(it.cat)} · ${esc(it.subcat)}</span>
              <span class="badge ${obtainable ? "badge-green" : "badge-red"}">${esc(it.actLabel)}</span>
              <span class="badge badge-dim">${esc(it.code)}</span>
              ${it.keep ? `<span class="badge badge-gold">建议：${esc(it.keep)}</span>` : ""}
            </div>
            <h2 class="card-title" style="font-size:20px">${esc(it.name)}</h2>
            ${it.en ? `<div style="color:var(--text-dim);font-size:12.5px">${esc(it.en)}</div>` : ""}
          </div>
          <button class="btn-action" onclick="RTApp.closeModal()">关闭 ✕</button>
        </div>
        ${npcNoticeHtml}
        ${exHtml}
        ${it.caution ? `<div class="card card-danger" style="padding:10px 14px;margin:10px 0"><strong>配置提示：</strong>${esc(it.caution)}</div>` : ""}
        ${it.astNote ? `<div class="card card-gold" style="padding:10px 14px;margin:10px 0"><strong>底层蓝图 AST 校验发现：</strong>${esc(it.astNote)}</div>` : ""}
        ${statsHtml ? `<div class="stat-strip">${statsHtml}</div>` : ""}
        ${reqsHtml ? `<div style="margin:8px 0"><strong>穿戴与限制：</strong>${reqsHtml}</div>` : ""}
        ${perksHtml ? `<div style="margin:8px 0"><strong>可用武器动作：</strong>${perksHtml}</div>` : ""}
        <div class="section-heading">完整机制与效果说明（已展开全部动态公式）</div>
        <div style="background:var(--bg-deep);padding:13px 15px;border-radius:6px;border:1px solid var(--border-subtle);line-height:1.75">${highlightNumbersHtml(it.text)}</div>
        ${it.read ? `<div class="section-heading">游戏内文献全文</div><div style="background:var(--bg-deep);padding:12px;border-radius:6px;color:var(--text-sec);max-height:220px;overflow-y:auto">${nl2br(it.read)}</div>` : ""}
        <div class="section-heading">获取途径核查（${esc(it.status)}）</div>
        <div>
          ${dropsHtml || vendorsHtml || colHtml || poiHtml || (it.channels && it.channels.length)
            ? `${dropsHtml}${vendorsHtml}${colHtml}${poiHtml}${!dropsHtml && !vendorsHtml && !colHtml && !poiHtml ? it.channels.map((c) => `<span class="badge badge-dim" style="margin:2px">${esc(c)}</span>`).join("") : ""}`
            : `<span style="color:var(--text-dim)">无常规玩家获取记录（NPC配装或禁搜刮条目）</span>`}
        </div>
      `);
    },

    openUnit(uid) {
      const u = (Combat.units || {})[String(uid)];
      if (!u) return;
      const p = u.profile || {};
      const boss = BOSS_BY_UID.get(Number(uid));
      const attrs = (p.attributes || [])
        .map(([k, v]) => `<div class="stat-pill"><span class="stat-pill-lbl">${esc(k)}</span><span class="stat-pill-val">${esc(v)}</span></div>`)
        .join("");
      const skills = (p.skills || [])
        .map(
          (s) => `<div style="padding:7px 10px;background:var(--bg-deep);border:1px solid var(--border-subtle);border-radius:6px;margin-bottom:6px">
            <div style="display:flex;justify-content:space-between;gap:8px">
              <strong style="color:var(--gold-bright)">${esc(s.name_zh || s.bp_name)}</strong>
              <span class="badge badge-dim">${esc(s.tag)} ${s.meta ? "· " + esc(s.meta) : ""}</span>
            </div>
            ${s.effect_zh ? `<div style="color:var(--text-sec);font-size:13px;margin-top:4px">${nl2br(s.effect_zh)}</div>` : ""}
          </div>`
        )
        .join("");
      const gear = (p.equipped_gear || [])
        .map((g) => `<span class="entity-chip" onclick="RTApp.openItem('${esc(g.item_guid || "i" + g.cid_2970)}')">${esc(g.name_zh || "i" + g.cid_2970)} ${g.slot_tag ? "(" + esc(g.slot_tag) + ")" : ""}</span>`)
        .join("");

      openModal(`
        <div class="card-header">
          <div>
            <div style="display:flex;gap:6px;margin-bottom:6px">
              <span class="badge badge-red">冒险/核心难度 1.0x 真实面板</span>
              ${p.rank_zh ? `<span class="badge badge-gold">${esc(p.rank_zh)}</span>` : ""}
              <span class="badge badge-dim">${esc(u.code)}</span>
            </div>
            <h2 class="card-title" style="font-size:20px">${esc(u.name)}</h2>
            ${u.en ? `<div style="color:var(--text-dim);font-size:12px">${esc(u.en)}</div>` : ""}
          </div>
          <button class="btn-action" onclick="RTApp.closeModal()">关闭 ✕</button>
        </div>
        <div class="stat-strip">
          <div class="stat-pill"><span class="stat-pill-lbl">核心生命值</span><span class="stat-pill-val" style="color:#ff8e8e">${esc(p.hp)}</span></div>
          <div class="stat-pill"><span class="stat-pill-lbl">护甲减伤</span><span class="stat-pill-val">${esc(p.armor_absorption_pct)}%</span></div>
          <div class="stat-pill"><span class="stat-pill-lbl">固定偏转</span><span class="stat-pill-val">${esc(p.deflection)}</span></div>
          <div class="stat-pill"><span class="stat-pill-lbl">基础闪避</span><span class="stat-pill-val">${esc(p.dodge_base)}%</span></div>
          <div class="stat-pill"><span class="stat-pill-lbl">基础招架</span><span class="stat-pill-val">${esc(p.parry_base)}%</span></div>
          <div class="stat-pill"><span class="stat-pill-lbl">蓝MP / 黄AP</span><span class="stat-pill-val">${esc((p.ap_blue_yellow || [6, 6]).join(" / "))}</span></div>
        </div>
        ${attrs ? `<div class="stat-strip">${attrs}</div>` : ""}
        ${(p.resistances_and_immunities || []).length ? `<div style="margin:8px 0"><strong>抗性与免疫：</strong>${p.resistances_and_immunities.map((r) => `<span class="badge badge-purple" style="margin:2px">${esc(r)}</span>`).join("")}</div>` : ""}
        ${boss ? `
          <div class="card card-gold" style="margin-top:12px">
            <strong style="color:var(--gold-bright)">BlueprintBrain 首领 AI 仇恨与冒险/核心难度反制：</strong>
            <div style="margin-top:6px;font-size:13px"><strong>AI 选标逻辑：</strong>${boss.brain_target_priority_zh.map(esc).join(" → ")}</div>
            ${boss.hp_phase_triggers_zh.length ? `<div style="margin-top:4px;color:#ff8e8e"><strong>锁血/阶段触发：</strong>${boss.hp_phase_triggers_zh.map(esc).join("；")}</div>` : ""}
            <ul style="margin:6px 0 0;padding-left:18px;color:var(--text-sec)">
              ${boss.core_difficulty_counterplay_zh.map((c) => `<li>${esc(c)}</li>`).join("")}
            </ul>
          </div>
        ` : ""}
        ${gear ? `<div class="section-heading">随身装备（点击可查阅词条详情页）</div><div>${gear}</div>` : ""}
        ${skills ? `<div class="section-heading">技能与特性列表（${(p.skills || []).length}）</div>${skills}` : ""}
      `);
    },

    goStep(sid) {
      const st = STEP_BY_ID.get(sid);
      if (!st) return;
      closeModal();
      state.tab = "walkthrough";
      state.wtMode = "steps";
      if (st.hub_id && state.wtHub !== "all") state.wtHub = st.hub_id;
      state.wtVol = "all";
      state.wtDlc = "all";
      state.wtFilter = "";
      state.currentStepId = sid;
      renderAll();
    },

    goMacroPage(pid) {
      if (!MACRO_PAGE_BY_ID.has(Number(pid))) return;
      closeModal();
      state.tab = "walkthrough";
      state.wtMode = "macro";
      state.macroSub = "guides";
      state.currentMacroPageId = Number(pid);
      renderAll();
    },

    goBuild(bid, highlightLv) {
      if (!BUILD_BY_ID.has(bid)) return;
      closeModal();
      state.tab = "builds";
      state.bdSub = "master";
      state.selectedBuildId = bid;
      state.bdTierTab = "all";
      state.bdExpandedLevels = {};
      if (highlightLv && Number(highlightLv) >= 1) {
        state.bdExpandedLevels[Number(highlightLv)] = true;
      }
      renderAll();
      if (highlightLv && Number(highlightLv) >= 1) {
        setTimeout(() => {
          const el = document.getElementById(`bd-lv-row-${Number(highlightLv)}`);
          if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
        }, 30);
      } else {
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    },

    openFeature(ref, ev) {
      if (ev && typeof ev.stopPropagation === "function") ev.stopPropagation();
      if (ref === null || ref === undefined || ref === "") return;
      const key = String(ref).trim();
      const f =
        FEATURE_BY_ID.get(key) ||
        FEATURE_BY_NAME.get(key) ||
        FEATURE_BY_NAME.get(key.toLowerCase()) ||
        (STAT_ZH_TO_NID[key] ? FEATURE_BY_ID.get(STAT_ZH_TO_NID[key]) : null) ||
        (ROLE_ZH_TO_NID[key] ? FEATURE_BY_ID.get(String(ROLE_ZH_TO_NID[key])) : null);
      if (!f) return;

      const grpBadgeMap = {
        ability: ["badge-red", "🔴 主动能力 / 英雄壮举"],
        career_talent: ["badge-gold", "🟡 职业 / 典范专属天赋"],
        common_talent: ["badge-cyan", "🔵 通用 / 灵能 / 背景天赋"],
        origin_archetype: ["badge-purple", "🧬 职业 · 母星 · 出身 · 信念"],
        familiar: ["badge-green", "🦅 使仆协议与能力（DLC2）"],
        trait: ["badge-dim", "✨ 角色与同伴固有特性"],
        stat_skill: ["badge-green", "🟢 基础属性与检定技能"],
        rule_status: ["badge-dim", "📐 战斗规则与状态效果"],
      };
      const [gBadgeCls, gBadgeLbl] = grpBadgeMap[f.grp] || ["badge-dim", f.t];

      const abStripHtml = (f.ab || []).length
        ? `<div class="feat-ab-strip">
            ${f.ab
              .map(
                (a) => `
                  <div class="feat-ab-pill">
                    <div>
                      <strong style="color:#ffadad">⚡ ${esc(a.name_zh)}</strong>
                      <span class="badge badge-gold" style="margin-left:6px">${a.ap} AP</span>
                      <span class="badge badge-cyan" style="margin-left:4px">射程/目标：${esc(a.range_zh)}</span>
                    </div>
                    ${a.desc_zh && a.desc_zh !== f.d ? `<div style="margin-top:5px;color:var(--text-sec);line-height:1.6">${highlightNumbersHtml(a.desc_zh)}</div>` : ""}
                  </div>
                `
              )
              .join("")}
          </div>`
        : "";

      const scaleHtml = (f.scale || []).length
        ? `<div style="margin:8px 0;font-size:13px">
            <strong style="color:var(--text-sec)">📈 受益属性/技能缩放：</strong>
            ${f.scale
              .map(
                (sc) => `<span class="entity-chip" onclick="RTApp.openFeature('${esc(sc.node_id)}', event)">🟢 ${esc(sc.name_zh)} <small>#${esc(sc.node_id)}</small></span>`
              )
              .join("")}
          </div>`
        : "";

      const tagsHtml = (f.tags || []).length
        ? `<div style="margin:8px 0;font-size:13px">
            <strong style="color:var(--text-sec)">🏷 所属职业与体系（点击可在总表中筛看同系词条）：</strong>
            ${f.tags
              .map(
                (tg) => `<span class="entity-chip" onclick="RTApp.filterFeaturesByTag('${esc(tg)}')">${esc(tg)} ↗</span>`
              )
              .join("")}
          </div>`
        : "";

      const enemyNoticeHtml = !f.pf
        ? `<div class="card card-danger" style="padding:10px 14px;margin:10px 0;font-size:13px">
            <strong>⚠️ 敌方专属技能或底层战场状态（${esc(f.cat)} · ${esc(f.srcGrp)}）：</strong>本词条非玩家升级栏常驻选点，默认从总表隐藏，供首领机制考据与状态反查使用。
          </div>`
        : "";

      const aud = f.audit;
      const auditHtml = aud
        ? `<div class="card ${aud.retired ? "card-danger" : "card-gold"}" style="padding:11px 14px;margin:10px 0;font-size:13px">
            <div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:4px">
              <strong style="color:${aud.retired ? "#ffadad" : "var(--gold-bright)"}">🔍 1.7.2.2639 蓝图实证与版本校勘 · ${esc(aud.kind || "核查记录")}</strong>
              ${aud.strength_zh ? `<span class="badge badge-cyan">证据源：${esc(aud.strength_zh)}</span>` : ""}
            </div>
            ${aud.label_note_zh ? `<div style="color:#8ad2fc;margin-bottom:4px">${esc(aud.label_note_zh)}</div>` : ""}
            ${aud.desc_zh ? `<div style="line-height:1.7">${nl2br(aud.desc_zh)}</div>` : ""}
            ${aud.evidence_zh ? `<div style="margin-top:5px;font-size:12px;color:var(--text-dim);font-family:var(--font-mono)">底层依据：${esc(aud.evidence_zh)}</div>` : ""}
          </div>`
        : "";

      const relRows = [];
      if (f.cond) relRows.push(["前置与互斥条件", linkifyFeatureRefsHtml(f.cond)]);
      if (f.fixLv) relRows.push(["职业固定授予等级", linkifyFeatureRefsHtml(f.fixLv)]);
      if (f.src) relRows.push(["升级与建角候选池", linkifyFeatureRefsHtml(f.src)]);
      if (f.comp) relRows.push(["同伴预设 / 自动路线", linkifyFeatureRefsHtml(f.comp)]);
      if (f.grants) relRows.push(["随附自动授予词条", linkifyFeatureRefsHtml(f.grants)]);
      if (f.by) relRows.push(["上级授予来源", linkifyFeatureRefsHtml(f.by)]);
      if (f.rev) relRows.push(["以此为前置或互斥的词条", linkifyFeatureRefsHtml(f.rev)]);
      if (f.heroes) {
        relRows.push([
          "可获取此词条的角色范围",
          f.heroes.length > 120
            ? `<details><summary style="cursor:pointer;color:#8ad2fc">展开全部合格角色名单（${esc(f.heroes.slice(0, 42))}...）</summary><div style="margin-top:4px;color:var(--text-sec)">${esc(f.heroes)}</div></details>`
            : esc(f.heroes),
        ]);
      }
      if (f.path) relRows.push(["游戏蓝图资产路径", `<code style="font-size:12px;word-break:break-all;color:var(--text-dim)">${esc(f.path)}</code>`]);

      const relTableHtml = relRows.length
        ? `<div class="section-heading"><span>解锁来源、前置条件与词条派生关系链（点击 #编号 可连环跳转）</span></div>
           <table class="data-table" style="font-size:13px">
             <tbody>
               ${relRows
                 .map(
                   ([kLbl, vHtml]) => `<tr>
                     <td style="width:165px;color:var(--gold-bright);font-weight:600">${esc(kLbl)}</td>
                     <td>${vHtml}</td>
                   </tr>`
                 )
                 .join("")}
             </tbody>
           </table>`
        : "";

      const relItemsHtml = (f.items || []).length
        ? `<div class="section-heading"><span>关联可获取装备与物品动作（${f.items.length} 件 · 点击查入手途径）</span></div>
           <div>
             ${f.items
               .map(
                 (it) => `<span class="entity-chip" onclick="RTApp.openItem('${esc(it.guid)}')">🎁 ${esc(it.name_zh)} <small>(${esc(it.category_zh)} · ${esc(it.act_zh)})</small></span>`
               )
               .join("")}
           </div>`
        : "";

      const kindLabelMap = {
        primary_pick: "核心选点",
        alt_pick: "备选推荐",
        auto_grant: "职业自动获得",
        origin_or_career: "出身/母星/职业基石",
      };
      const bdUses = f.mUses || [];
      const bdUsesHtml = `
        <div class="section-heading">
          <span>实战 BD 选用记录（33套核心精修采用 ${f.mCnt} 套 · ${(Builds.historicalArchive || []).length}套历史归档采用 ${f.aCnt} 套）</span>
        </div>
        ${bdUses.length
          ? `<div style="display:flex;flex-wrap:wrap;gap:6px">
              ${bdUses
                .map(
                  (u) => `
                    <span class="entity-chip" onclick="RTApp.goBuild('${esc(u.build_id)}', ${u.first_level || 0})" title="点击直达该BD并定位到对应等级">
                      ⚔ <strong>${esc(u.subject_zh)}</strong> · ${esc(u.role_summary_zh)}
                      <small style="color:var(--gold-bright)">(${u.first_level ? `Lv${u.first_level} ` : ""}${esc(kindLabelMap[u.kind] || "选用")})</small>
                    </span>
                  `
                )
                .join("")}
            </div>`
          : `<div style="font-size:13px;color:var(--text-dim)">
              当前 33 套冒险/核心主修 BD 未直接选用此词条${f.aCnt ? `（外部作者历史归档中有 <strong>${f.aCnt}</strong> 套方案选用）` : ""}。
            </div>`}
      `;

      openModal(`
        <div class="card-header">
          <div>
            <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-bottom:6px">
              <span class="badge ${gBadgeCls}">${gBadgeLbl}</span>
              <span class="badge badge-dim">${esc(f.cat)} · ${esc(f.srcGrp)}</span>
              <span class="badge badge-gold">#${esc(f.id)}</span>
              ${f.mCnt ? `<span class="badge badge-green">核心BD选用 ×${f.mCnt}</span>` : ""}
              ${f.aCnt ? `<span class="badge badge-cyan">历史归档 ×${f.aCnt}</span>` : ""}
            </div>
            <h2 class="card-title" style="font-size:21px">${esc(f.n)}</h2>
            <div style="color:var(--text-dim);font-size:12.5px;margin-top:2px">
              ${f.en ? `<strong>${esc(f.en)}</strong>` : ""}
              ${f.bp ? `${f.en ? " · " : ""}<code>${esc(f.bp)}</code>` : ""}
            </div>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            <button class="map-ctrl-btn" onclick="RTApp.locateFeatureInTable('${esc(f.id)}')">📖 在总表中查看 ↗</button>
            <button class="btn-action" onclick="RTApp.closeModal()">关闭 ✕</button>
          </div>
        </div>
        ${enemyNoticeHtml}
        ${abStripHtml}
        ${scaleHtml}
        ${tagsHtml}
        ${auditHtml}
        <div class="section-heading"><span>完整机制与数值说明（1.7.2.2639 蓝图真值）</span></div>
        <div style="background:var(--bg-deep);padding:13px 15px;border-radius:6px;border:1px solid var(--border-subtle);line-height:1.78;font-size:14px">${highlightNumbersHtml(f.d)}</div>
        ${relTableHtml}
        ${relItemsHtml}
        ${bdUsesHtml}
      `);
    },

    locateFeatureInTable(nid) {
      const f = FEATURE_BY_ID.get(String(nid));
      closeModal();
      state.tab = "builds";
      state.bdSub = "features";
      state.featGroup = "all";
      state.featTag = "all";
      state.featScaleStat = "all";
      state.featOnlyBdUsed = false;
      if (f && !f.pf) state.featIncludeEnemy = true;
      state.featQuery = f ? f.n : String(nid);
      state.featPage = 1;
      renderAll();
      window.scrollTo({ top: 0, behavior: "smooth" });
    },

    filterFeaturesByTag(tag) {
      closeModal();
      state.tab = "builds";
      state.bdSub = "features";
      state.featGroup = "all";
      state.featTag = tag || "all";
      state.featScaleStat = "all";
      state.featQuery = "";
      state.featPage = 1;
      renderAll();
      window.scrollTo({ top: 0, behavior: "smooth" });
    },

    setFeaturePage(pg) {
      state.featPage = Math.max(1, Number(pg) || 1);
      renderAll();
      window.scrollTo({ top: 0, behavior: "smooth" });
    },

    resetFeatureFilters() {
      state.featQuery = "";
      state.featGroup = "all";
      state.featTag = "all";
      state.featScaleStat = "all";
      state.featOnlyBdUsed = false;
      state.featIncludeEnemy = false;
      state.featPage = 1;
      renderAll();
    },

    openArchiveBuild(aid) {
      if (!ARCHIVE_BY_ID.has(aid)) return;
      closeModal();
      state.tab = "builds";
      state.bdSub = "archive";
      state.selectedArchiveId = aid;
      state.bdTierTab = "all";
      state.bdExpandedLevels = {};
      renderAll();
      window.scrollTo({ top: 0, behavior: "smooth" });
    },

    closeArchiveBuild() {
      state.selectedArchiveId = "";
      state.bdExpandedLevels = {};
      renderAll();
    },

    toggleBdLevelExpand(lv) {
      state.bdExpandedLevels[lv] = !state.bdExpandedLevels[lv];
      renderAll();
    },

    markBdReachedLevel(buildId, lv, ev) {
      if (ev) ev.stopPropagation();
      if (bdLevelMarks[buildId] === lv) delete bdLevelMarks[buildId];
      else bdLevelMarks[buildId] = lv;
      saveBdLevelMarks();
      renderAll();
    },

    setCatalogPage(pg) {
      state.itemPage = Math.max(1, Number(pg) || 1);
      renderAll();
      window.scrollTo({ top: 0, behavior: "smooth" });
    },

    scrollToId(domId) {
      const el = document.getElementById(domId);
      if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
    },

    toggleStepDone(sid, ev) {
      if (ev) ev.stopPropagation();
      if (doneSteps.has(sid)) doneSteps.delete(sid);
      else doneSteps.add(sid);
      saveDoneSteps();
      renderAll();
    },

    selectMapPin(idx0, focusZoom) {
      const stCur = STEP_BY_ID.get(state.currentStepId);
      const ptObj = stCur && stCur.points ? stCur.points[idx0] : null;
      if (ptObj && ptObj.point_tier === "cargo_minor" && !state.mapShowCargo) {
        state.mapShowCargo = true;
      }
      state.mapPointIdx = idx0;
      state.mapHighlightPinIdxs = [idx0];
      if (focusZoom) {
        state.mapZoom = Math.max(state.mapZoom, 2.4);
        state.mapFocusCenterIdx = idx0;
        state.mapPanX = 0;
        state.mapPanY = 0;
      }
      document.querySelectorAll(".map-pin-strip .map-ctrl-btn[data-pin-idx]").forEach((b) => {
        b.classList.toggle("active", Number(b.getAttribute("data-pin-idx")) === idx0);
      });
      paintTacticalCanvas();
      if (!state.wtSplitMap) {
        const cv = document.getElementById("tacticalMapBox");
        if (cv && focusZoom) cv.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }
    },

    selectMapPhasePins(idxList, focusZoom) {
      if (!Array.isArray(idxList) || !idxList.length) return;
      const stCur = STEP_BY_ID.get(state.currentStepId);
      const hasCargo = idxList.some((ix) => stCur && stCur.points && stCur.points[ix] && stCur.points[ix].point_tier === "cargo_minor");
      if (hasCargo && !state.mapShowCargo) {
        state.mapShowCargo = true;
      }
      state.mapPointIdx = idxList[0];
      state.mapHighlightPinIdxs = idxList.slice();
      if (focusZoom) {
        state.mapZoom = Math.max(state.mapZoom, 2.2);
        state.mapFocusCenterIdx = idxList[0];
        state.mapPanX = 0;
        state.mapPanY = 0;
      }
      renderAll();
      if (!state.wtSplitMap) {
        const cv = document.getElementById("tacticalMapBox");
        if (cv && focusZoom) cv.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }
    },

    getRenderedCanvasPinPositions() {
      return currentCanvasHitPins
        .slice()
        .sort((a, b) => a.idx - b.idx)
        .map((p) => ({
          idx: p.idx,
          point_no: p.point_no,
          tier: p.tier,
          x: Number(p.x.toFixed(2)),
          y: Number(p.y.toFixed(2)),
          ox: Number(p.ox.toFixed(2)),
          oy: Number(p.oy.toFixed(2)),
        }));
    },

    selectMapWave(waveIdx0) {
      state.mapWaveIdx = waveIdx0;
      state.mapShowEnemies = true;
      renderAll();
      if (!state.wtSplitMap) {
        const cv = document.getElementById("tacticalMapBox");
        if (cv) cv.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }
    },

    backToTopology() {
      state.tab = "walkthrough";
      state.wtMode = "topology";
      renderAll();
    },
  };

  // =========================================================================
  // GLOBAL INSTANT SEARCH (Hubs, Decisions, Steps, Obtainable Items, Bosses, Builds)
  // =========================================================================
  document.getElementById("globalSearchInput").addEventListener("keydown", (e) => {
    if (e.key !== "Enter") return;
    const q = e.target.value.trim().toLowerCase();
    if (!q) return;

    const hitHubs = (Walkthrough.campaignHubs || [])
      .filter((h) => (h.title_zh + " " + h.topology_note_zh + " " + h.unlock_condition_zh).toLowerCase().includes(q))
      .slice(0, 8);
    const hitDecs = (Walkthrough.decisions || [])
      .filter((d) => (d.decision_key + " " + d.title_zh + " " + JSON.stringify(d.options)).toLowerCase().includes(q))
      .slice(0, 8);
    const hitSteps = (Walkthrough.steps || [])
      .filter((s) => (s.step_id + " " + s.title_zh + " " + s.location_zh + " " + s.body_zh).toLowerCase().includes(q))
      .slice(0, 12);
    const hitItems = (Catalog.items || [])
      .filter((i) => isPlayerObtainableItem(i) && (i.code + " " + i.name + " " + i.en + " " + i.text).toLowerCase().includes(q))
      .slice(0, 14);
    const hitBuilds = (Builds.masterBuilds || [])
      .filter((b) => (b.subject_zh + " " + b.title_zh + " " + b.role_summary_zh).toLowerCase().includes(q))
      .slice(0, 6);
    const hitFeatures = FEATURE_LIST
      .filter((f) => (f.n + " " + (f.en || "") + " " + (f.bp || "") + " " + f.d).toLowerCase().includes(q))
      .sort((a, b) => (Number(b.pf) - Number(a.pf)) || (b.mCnt - a.mCnt) || (b.aCnt - a.aCnt))
      .slice(0, 14);
    const hitBosses = (Combat.bosses || [])
      .filter((b) => (b.name_zh + " " + b.name_en).toLowerCase().includes(q))
      .slice(0, 6);

    openModal(`
      <div class="card-header">
        <h2 class="card-title">全局跨库检索：「${esc(e.target.value.trim())}」</h2>
        <button class="btn-action" onclick="RTApp.closeModal()">关闭 ✕</button>
      </div>
      <div class="section-heading">战役区域枢纽命中（${hitHubs.length}）</div>
      <div>${hitHubs.length ? hitHubs.map((h) => `<span class="entity-chip" onclick="RTApp.openHub('${esc(h.hub_id)}')">🗺 第${h.act}章 · ${esc(h.title_zh)} (${h.step_count}步)</span>`).join("") : '<span style="color:var(--text-dim)">无匹配枢纽</span>'}</div>
      <div class="section-heading">关键剧情抉择命中（${hitDecs.length}）</div>
      <div>${hitDecs.length ? hitDecs.map((d) => `<span class="entity-chip" onclick="RTApp.openDecisionsWorkspace()">⚖️ 第${d.act}章 · ${esc(d.title_zh)}</span>`).join("") : '<span style="color:var(--text-dim)">无匹配抉择</span>'}</div>
      <div class="section-heading">区域战术步骤命中（${hitSteps.length}）</div>
      <div>${hitSteps.length ? hitSteps.map((s) => `<span class="entity-chip" onclick="RTApp.goStep('${esc(s.step_id)}')">[${esc(s.step_id)}] ${esc(s.location_zh)} · ${esc(s.title_zh)}</span>`).join("") : '<span style="color:var(--text-dim)">无匹配步骤</span>'}</div>
      <div class="section-heading">能力 · 天赋 · 特性词条命中（${hitFeatures.length}）</div>
      <div>${hitFeatures.length ? hitFeatures.map((f) => `<span class="entity-chip" onclick="RTApp.openFeature('${esc(f.id)}', event)">📖 ${esc(f.n)}${f.en ? ` <small>(${esc(f.en)})</small>` : ""} <small>[${esc(f.t)}]</small></span>`).join("") : '<span style="color:var(--text-dim)">无匹配能力或天赋词条</span>'}</div>
      <div class="section-heading">玩家可获取装备命中（${hitItems.length}）</div>
      <div>${hitItems.length ? hitItems.map((i) => `<span class="entity-chip" onclick="RTApp.openItem('${esc(i.guid)}')">${esc(i.name)} (${esc(i.cat)} · ${esc(i.actLabel)})</span>`).join("") : '<span style="color:var(--text-dim)">无匹配可获取物品</span>'}</div>
      <div class="section-heading">1–55 核心 BD 与首领命中（${hitBuilds.length + hitBosses.length}）</div>
      <div>
        ${hitBuilds.map((b) => `<span class="entity-chip" onclick="RTApp.goBuild('${esc(b.build_id)}')">🛡 ${esc(b.subject_zh)} · ${esc(b.role_summary_zh)}</span>`).join("")}
        ${hitBosses.map((b) => `<span class="entity-chip" onclick="RTApp.openUnit(${b.unit_id})">👑 ${esc(b.name_zh)} (${esc(b.rank_zh)} · ${b.core_hp} HP)</span>`).join("")}
        ${!hitBuilds.length && !hitBosses.length ? '<span style="color:var(--text-dim)">无匹配构筑或首领</span>' : ""}
      </div>
    `);
  });

  // =========================================================================
  // REAL IN-GAME NAVMESH / RLE ARCHITECTURAL TACTICAL MAP ENGINE (182 AREAS)
  // =========================================================================
  const DECODED_AREA_CACHE = new Map();
  let currentCanvasHitPins = [];
  let currentCanvasHitEnemies = [];

  function getDecodedArea(areaCode) {
    if (DECODED_AREA_CACHE.has(areaCode)) return DECODED_AREA_CACHE.get(areaCode);
    const raw = AreaMaps[areaCode] || { title_zh: areaCode, cell_size: 1.35, default_angle: 0, grid_3d: [], rle: [], cuts: [], stars: [] };
    const cell = Number(raw.cell_size) || 1.35;
    const hc = cell * 0.5;
    const tiles = [];
    const walls = [];
    const ridges = [];
    let mode = "none";

    if (Array.isArray(raw.rle) && raw.rle.length === 6) {
      mode = "rle";
      const [W, H, x0, z0, cSize, b64] = raw.rle;
      const rCell = Number(cSize) || cell;
      const rHc = rCell * 0.5;
      const buf = new Uint8Array(W * H);
      const bin = atob(b64);
      let ix = 0;
      for (let k = 0; k < bin.length; k++) {
        const b = bin.charCodeAt(k);
        const run = 1 + (b & 31);
        const val = b >> 5;
        buf.fill(val, ix, Math.min(W * H, ix + run));
        ix += run;
      }
      for (let row = 0; row < H; row++) {
        const wy = -z0 - row * rCell;
        for (let col = 0; col < W; col++) {
          const idx = row * W + col;
          const c = buf[idx];
          if (c < 2) continue;
          const wx = x0 + col * rCell;
          tiles.push([wx, wy, 0, c]);

          const left = col > 0 ? buf[idx - 1] : 0;
          const right = col + 1 < W ? buf[idx + 1] : 0;
          const up = row > 0 ? buf[idx - W] : 0;
          const down = row + 1 < H ? buf[idx + W] : 0;

          if (left < 2) walls.push([wx - rHc, wy - rHc, wx - rHc, wy + rHc, 0]);
          else if (c > left + 1) ridges.push([wx - rHc, wy - rHc, wx - rHc, wy + rHc, 0]);

          if (right < 2) walls.push([wx + rHc, wy - rHc, wx + rHc, wy + rHc, 0]);
          else if (c > right + 1) ridges.push([wx + rHc, wy - rHc, wx + rHc, wy + rHc, 0]);

          if (up < 2) walls.push([wx - rHc, wy + rHc, wx + rHc, wy + rHc, 0]);
          else if (c > up + 1) ridges.push([wx - rHc, wy + rHc, wx + rHc, wy + rHc, 0]);

          if (down < 2) walls.push([wx - rHc, wy - rHc, wx + rHc, wy - rHc, 0]);
          else if (c > down + 1) ridges.push([wx - rHc, wy - rHc, wx + rHc, wy - rHc, 0]);
        }
      }
    } else if (Array.isArray(raw.grid_3d) && raw.grid_3d.length > 0) {
      mode = "grid3d";
      const gridMap = new Map();
      for (let i = 0; i < raw.grid_3d.length; i++) {
        const [wx, wy, h] = raw.grid_3d[i];
        tiles.push([wx, wy, h, 3]);
        const qx = Math.round(wx / cell);
        const qy = Math.round(wy / cell);
        const key = qx + "," + qy;
        if (!gridMap.has(key)) gridMap.set(key, []);
        gridMap.get(key).push(h);
      }
      const hasNeighborAtHeight = (qx, qy, h) => {
        const arr = gridMap.get(qx + "," + qy);
        if (!arr) return false;
        for (let k = 0; k < arr.length; k++) {
          if (Math.abs(arr[k] - h) <= 1.8) return true;
        }
        return false;
      };
      for (let i = 0; i < tiles.length; i++) {
        const [wx, wy, h] = tiles[i];
        const qx = Math.round(wx / cell);
        const qy = Math.round(wy / cell);
        if (!hasNeighborAtHeight(qx - 1, qy, h)) walls.push([wx - hc, wy - hc, wx - hc, wy + hc, h]);
        if (!hasNeighborAtHeight(qx + 1, qy, h)) walls.push([wx + hc, wy - hc, wx + hc, wy + hc, h]);
        if (!hasNeighborAtHeight(qx, qy + 1, h)) walls.push([wx - hc, wy + hc, wx + hc, wy + hc, h]);
        if (!hasNeighborAtHeight(qx, qy - 1, h)) walls.push([wx - hc, wy - hc, wx + hc, wy - hc, h]);
      }
    } else if (Array.isArray(raw.stars) && raw.stars.length > 0) {
      const isStarSys = raw.map_kind === "star_system" || (areaCode.startsWith("m") && Number(areaCode.slice(1)) >= 232);
      mode = isStarSys ? "star_system" : "area_landmarks";
    }

    const decoded = {
      areaCode,
      title: raw.title_zh || areaCode,
      cell,
      defaultAngle: Number(raw.default_angle) || 0,
      mode,
      tiles,
      walls,
      ridges,
      cuts: raw.cuts || [],
      stars: raw.stars || [],
      dynamicBridges: raw.dynamic_bridges || [],
      portals: raw.portals || [],
    };
    DECODED_AREA_CACHE.set(areaCode, decoded);
    return decoded;
  }

  function hasStepVisualMap(st) {
    const area = getDecodedArea(st.area_code);
    const pts = st.points || [];
    const wavesWithPos = (st.combat_waves || []).filter((w) => w.positions_xyh && w.positions_xyh.length);
    return Boolean(pts.length || area.mode !== "none" || wavesWithPos.length);
  }

  function renderTacticalMapSection(st) {
    if (state.mapStepId !== st.step_id) {
      state.mapStepId = st.step_id;
      state.mapPointIdx = 0;
      state.mapHighlightPinIdxs = [0];
      state.mapFocusCenterIdx = -1;
      state.mapAngleOffset = 0;
      state.mapFloorOnly = false;
      state.mapWaveIdx = -1;
      state.mapZoom = 1.0;
      state.mapPanX = 0;
      state.mapPanY = 0;
    }

    if (!hasStepVisualMap(st)) {
      return `<div class="card" style="padding:10px 14px;color:var(--text-dim);font-size:13px">🗺 本步为舰桥通讯或星图事件节点，无地面走位坐标。</div>`;
    }

    const area = getDecodedArea(st.area_code);
    const pts = st.points || [];
    const cargoCnt = pts.filter((p) => p.point_tier === "cargo_minor").length;
    const wavesWithPos = (st.combat_waves || []).filter((w) => w.positions_xyh && w.positions_xyh.length);

    const modeBadge =
      area.mode === "grid3d"
        ? "三维多层走廊"
        : area.mode === "rle"
        ? "房间掩体地形"
        : area.mode === "star_system"
        ? "星系星轨海图"
        : area.mode === "area_landmarks"
        ? "全区地标底图"
        : "室外世界坐标";

    const formatWaveRoleZh = (w, allW) => {
      if (w && w.semantic_role_zh) return w.semantic_role_zh;
      const pt = ((w && w.phase_type) || "").toLowerCase();
      if (pt === "side") return "在场友军";
      if (pt === "objective") return "关键目标";
      if (["later", "next", "rise"].includes(pt)) return "后续增援";
      if (pt === "start") return (allW && allW.length > 1) ? "开场主力" : "驻守敌群";
      if (pt === "branch") return (allW && allW.length === 1) ? "必经拦路" : "分路/条件敌群";
      return `敌群 #${(w && w.wave_no) || 1}`;
    };

    const waveOptions = wavesWithPos.length
      ? `<select id="mapWaveSel" style="padding:3px 8px;font-size:12px">
           <option value="-1" ${state.mapWaveIdx === -1 ? "selected" : ""}>全部参战单位 (${wavesWithPos.reduce((n, w) => n + w.positions_xyh.length, 0)})</option>
           ${(st.combat_waves || [])
             .map((w, idx) =>
               w.positions_xyh && w.positions_xyh.length
                 ? `<option value="${idx}" ${state.mapWaveIdx === idx ? "selected" : ""}>[${esc(formatWaveRoleZh(w, st.combat_waves))}] ${esc(w.title_zh)} (${w.positions_xyh.length})</option>`
                 : ""
             )
             .join("")}
         </select>`
      : "";

    const hlSet = new Set(state.mapHighlightPinIdxs && state.mapHighlightPinIdxs.length ? state.mapHighlightPinIdxs : [state.mapPointIdx]);
    const pinButtons = pts
      .map((p, idx) => ({ p, idx }))
      .filter(({ p, idx }) => p.point_tier !== "cargo_minor" || state.mapShowCargo || idx === state.mapPointIdx || hlSet.has(idx))
      .map(({ p, idx }) => {
        const isCargo = p.point_tier === "cargo_minor";
        const isWarn = Boolean(p.is_warning_reset_only);
        const isRef = Boolean(p.is_reference_only);
        const hasLoot = p.loot && p.loot.length;
        const active = idx === state.mapPointIdx || hlSet.has(idx);
        const iconPrefix = isWarn ? "⚠️" : isRef ? "🧭" : isCargo ? "📦" : "";
        return `<button class="map-ctrl-btn ${isCargo ? "pin-cargo" : ""} ${active ? "active" : ""}" data-pin-idx="${idx}" onclick="RTApp.selectMapPin(${idx}, false)" title="#${p.point_no} ${esc(p.label_zh || "")}">
          ${iconPrefix}#${p.point_no} ${esc((p.label_zh || pointKindLabel(p.kind)).slice(0, 12))}${!isCargo && hasLoot ? " 🎁" : ""}${isWarn ? " [勿乱点]" : isRef ? " [参考]" : p.not_in_combat_required && !isCargo ? " [脱战]" : ""}
        </button>`;
      })
      .join("");

    return `
      <div class="tactical-map-box" id="tacticalMapBox">
        <div class="map-toolbar">
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
            <strong style="color:var(--gold-bright);font-size:13.5px">🗺 战术鸟卜仪 · ${esc(area.title)}</strong>
            <span class="badge badge-cyan">${modeBadge}</span>
          </div>
          <div style="display:flex;gap:4px;flex-wrap:wrap;align-items:center">
            ${waveOptions}
            ${wavesWithPos.length ? `<button class="map-ctrl-btn ${state.mapShowEnemies ? "active" : ""}" id="mapToggleEnemyBtn">${state.mapShowEnemies ? "⚔敌军" : "⚔显敌"}</button>` : ""}
            ${cargoCnt > 0 ? `<button class="map-ctrl-btn ${state.mapShowCargo ? "active" : ""}" id="mapCargoBtn" title="切换显示或隐藏纯船货补给箱">📦船货(${cargoCnt})</button>` : ""}
            ${area.mode === "grid3d" ? `<button class="map-ctrl-btn ${state.mapFloorOnly ? "active" : ""}" id="mapFloorBtn">同层</button>` : ""}
            <button class="map-ctrl-btn" id="mapFocusBtn">聚焦</button>
            <button class="map-ctrl-btn" id="mapResetBtn">复位</button>
            <button class="map-ctrl-btn" id="mapRotBtn">↻90°</button>
          </div>
        </div>
        <div class="tactical-canvas-wrap">
          <canvas id="tacticalCanvas" class="tactical-canvas"></canvas>
        </div>
        ${pinButtons ? `<div class="map-pin-strip">${pinButtons}</div>` : ""}
        <div class="map-inspector-bar" id="mapInspectorBar"></div>
      </div>
    `;
  }

  function paintTacticalCanvas(hoverText) {
    const canvas = document.getElementById("tacticalCanvas");
    if (!canvas) return;
    const st = STEP_BY_ID.get(state.currentStepId);
    if (!st) return;

    const area = getDecodedArea(st.area_code);
    const pts = st.points || [];
    const activePt = pts[state.mapPointIdx] || pts[0] || null;
    const targetH = activePt ? Number(activePt.height || 0) : 0;
    const inBand = (h) => Math.abs(Number(h || 0) - targetH) <= 2.5;

    const rect = canvas.parentElement.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    const W = Math.max(300, Math.floor(rect.width));
    const H = Math.max(300, Math.floor(rect.height));
    if (canvas.width !== Math.floor(W * dpr) || canvas.height !== Math.floor(H * dpr)) {
      canvas.width = Math.floor(W * dpr);
      canvas.height = Math.floor(H * dpr);
    }

    const ctx = canvas.getContext("2d");
    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, W, H);

    ctx.fillStyle = "#080d14";
    ctx.fillRect(0, 0, W, H);

    const angle = ((area.defaultAngle + state.mapAngleOffset) % 4 + 4) % 4;
    const rotXY = (wx, wy) => {
      let j = wx;
      let k = wy;
      for (let r = 0; r < angle; r++) {
        const tmp = -k;
        k = j;
        j = tmp;
      }
      return [j, k];
    };

    let minRX = Infinity, maxRX = -Infinity, minRY = Infinity, maxRY = -Infinity;
    const includeWorldPt = (wx, wy) => {
      const [rx, ry] = rotXY(wx, wy);
      if (rx < minRX) minRX = rx;
      if (rx > maxRX) maxRX = rx;
      if (ry < minRY) minRY = ry;
      if (ry > maxRY) maxRY = ry;
    };

    const visibleTiles = area.mode === "grid3d" && state.mapFloorOnly
      ? area.tiles.filter((t) => inBand(t[2]))
      : area.tiles;

    for (let i = 0; i < visibleTiles.length; i++) includeWorldPt(visibleTiles[i][0], visibleTiles[i][1]);
    for (let i = 0; i < area.stars.length; i++) includeWorldPt(area.stars[i][0], area.stars[i][1]);
    for (let i = 0; i < pts.length; i++) {
      if (!state.mapFloorOnly || inBand(pts[i].height) || i === state.mapPointIdx) {
        includeWorldPt(pts[i].x, pts[i].y);
      }
    }
    const activeWaves = state.mapShowEnemies
      ? (st.combat_waves || []).filter((_, idx) => state.mapWaveIdx === -1 || state.mapWaveIdx === idx)
      : [];
    activeWaves.forEach((w) => {
      (w.positions_xyh || []).forEach((e) => {
        if (!state.mapFloorOnly || inBand(e[3])) includeWorldPt(e[1], e[2]);
      });
    });

    if (st.area_code === "D") {
      includeWorldPt(-155, -64);
      includeWorldPt(-92, 25);
    }
    if (!isFinite(minRX)) {
      minRX = -20; maxRX = 20; minRY = -20; maxRY = 20;
    }

    const spanX = Math.max(maxRX - minRX, 10);
    const spanY = Math.max(maxRY - minRY, 10);
    const baseScale = Math.min((W - 76) / spanX, (H - 76) / spanY);
    const scale = baseScale * state.mapZoom;

    let centerRX = (minRX + maxRX) * 0.5;
    let centerRY = (minRY + maxRY) * 0.5;
    const focusPt = state.mapFocusCenterIdx >= 0 ? pts[state.mapFocusCenterIdx] : null;
    if (state.mapZoom >= 2.0 && focusPt) {
      const [arx, ary] = rotXY(focusPt.x, focusPt.y);
      centerRX = arx;
      centerRY = ary;
    }

    const toScreen = (wx, wy) => {
      const [rx, ry] = rotXY(wx, wy);
      return [
        W * 0.5 + (rx - centerRX) * scale + state.mapPanX,
        H * 0.5 + (ry - centerRY) * scale + state.mapPanY,
      ];
    };

    const gridStepPx = Math.max(24, 10 * scale);
    ctx.strokeStyle = "rgba(42, 62, 88, 0.22)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let gx = (W * 0.5 + state.mapPanX) % gridStepPx; gx < W; gx += gridStepPx) {
      ctx.moveTo(gx, 0); ctx.lineTo(gx, H);
    }
    for (let gy = (H * 0.5 + state.mapPanY) % gridStepPx; gy < H; gy += gridStepPx) {
      ctx.moveTo(0, gy); ctx.lineTo(W, gy);
    }
    ctx.stroke();

    if (area.mode === "star_system") {
      const [cx, cy] = [W * 0.5 + state.mapPanX, H * 0.5 + state.mapPanY];
      ctx.strokeStyle = "rgba(94, 234, 212, 0.16)";
      ctx.lineWidth = 1.2;
      [60, 120, 185, 250].forEach((rad) => {
        ctx.beginPath();
        ctx.arc(cx, cy, rad * Math.sqrt(state.mapZoom), 0, Math.PI * 2);
        ctx.stroke();
      });
      area.stars.forEach(([sx, sy]) => {
        const [px, py] = toScreen(sx, sy);
        ctx.beginPath();
        ctx.arc(px, py, 6.5, 0, Math.PI * 2);
        ctx.fillStyle = "#397a73";
        ctx.fill();
        ctx.strokeStyle = "#7dd3fc";
        ctx.lineWidth = 1.5;
        ctx.stroke();
      });
    } else if (area.mode === "area_landmarks") {
      const lmSz = Math.max(7, Math.min(14, area.cell * scale * 2.2));
      area.stars.forEach(([sx, sy]) => {
        const [px, py] = toScreen(sx, sy);
        if (px < -20 || px > W + 20 || py < -20 || py > H + 20) return;
        ctx.fillStyle = "rgba(35, 83, 75, 0.72)";
        ctx.strokeStyle = "rgba(103, 232, 185, 0.55)";
        ctx.lineWidth = 1.2;
        ctx.fillRect(px - lmSz * 0.5, py - lmSz * 0.5, lmSz, lmSz);
        ctx.strokeRect(px - lmSz * 0.5, py - lmSz * 0.5, lmSz, lmSz);
      });
    }

    const tilePx = Math.max(1.2, area.cell * scale);
    if (visibleTiles.length > 0) {
      for (let i = 0; i < visibleTiles.length; i++) {
        const [wx, wy, h, tier] = visibleTiles[i];
        const [sx, sy] = toScreen(wx, wy);
        if (sx < -tilePx || sx > W + tilePx || sy < -tilePx || sy > H + tilePx) continue;
        if (area.mode === "grid3d") {
          ctx.fillStyle = !activePt || inBand(h) ? "#23534b" : "#122629";
        } else {
          ctx.fillStyle = tier >= 5 ? "#2d6a5e" : tier >= 3 ? "#22524a" : "#1b423c";
        }
        ctx.fillRect(sx - tilePx * 0.5, sy - tilePx * 0.5, tilePx + 0.45, tilePx + 0.45);
      }

      if (area.ridges.length > 0) {
        ctx.strokeStyle = "rgba(8, 20, 24, 0.72)";
        ctx.lineWidth = Math.max(1, Math.min(2.2, scale * 0.16));
        ctx.beginPath();
        for (let i = 0; i < area.ridges.length; i++) {
          const [x1, y1, x2, y2] = area.ridges[i];
          const [sx1, sy1] = toScreen(x1, y1);
          const [sx2, sy2] = toScreen(x2, y2);
          ctx.moveTo(sx1, sy1);
          ctx.lineTo(sx2, sy2);
        }
        ctx.stroke();
      }

      if (area.walls.length > 0) {
        ctx.strokeStyle = "rgba(103, 232, 185, 0.74)";
        ctx.lineWidth = Math.max(1.3, Math.min(2.8, scale * 0.22));
        ctx.beginPath();
        for (let i = 0; i < area.walls.length; i++) {
          const [x1, y1, x2, y2, wh] = area.walls[i];
          if (area.mode === "grid3d" && activePt && state.mapFloorOnly && !inBand(wh)) continue;
          const [sx1, sy1] = toScreen(x1, y1);
          const [sx2, sy2] = toScreen(x2, y2);
          if ((sx1 < -20 && sx2 < -20) || (sx1 > W + 20 && sx2 > W + 20)) continue;
          ctx.moveTo(sx1, sy1);
          ctx.lineTo(sx2, sy2);
        }
        ctx.stroke();
      }

      if (area.cuts && area.cuts.length > 0) {
        ctx.fillStyle = "rgba(230, 189, 104, 0.55)";
        const cutSz = Math.max(2.5, tilePx * 0.72);
        for (let i = 0; i < area.cuts.length; i++) {
          const [cx, cy] = area.cuts[i];
          const [sx, sy] = toScreen(cx, cy);
          ctx.fillRect(sx - cutSz * 0.5, sy - cutSz * 0.5, cutSz, cutSz);
        }
      }

      if (area.dynamicBridges && area.dynamicBridges.length > 0) {
        ctx.save();
        area.dynamicBridges.forEach((br) => {
          if (Array.isArray(br.bank_a_xyh) && Array.isArray(br.bank_b_xyh)) {
            const [ax, ay] = toScreen(br.bank_a_xyh[0], br.bank_a_xyh[1]);
            const [bx, by] = toScreen(br.bank_b_xyh[0], br.bank_b_xyh[1]);
            ctx.strokeStyle = "#38f8c2";
            ctx.lineWidth = 3.2;
            ctx.setLineDash([6, 4]);
            ctx.beginPath();
            ctx.moveTo(ax, ay);
            ctx.lineTo(bx, by);
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.fillStyle = "#38f8c2";
            ctx.beginPath(); ctx.arc(ax, ay, 4.2, 0, Math.PI * 2); ctx.fill();
            ctx.beginPath(); ctx.arc(bx, by, 4.2, 0, Math.PI * 2); ctx.fill();
          } else if (br.bridge_type === "subtractive_bridge" && Array.isArray(br.span_xyh)) {
            const [sx, sy] = toScreen(br.span_xyh[0], br.span_xyh[1]);
            ctx.strokeStyle = "#38f8c2";
            ctx.lineWidth = 1.8;
            ctx.strokeRect(sx - 6, sy - 6, 12, 12);
          }
        });
        ctx.restore();
      }
    } else if (area.mode === "none") {
      ctx.fillStyle = "rgba(230, 189, 104, 0.85)";
      ctx.font = "600 12.5px sans-serif";
      ctx.fillText("室外开阔场景（按真实世界坐标投影点位）", 14, 22);
    }

    const traces = st.route_traces || [];
    if (traces.length && activePt) {
      const tr = traces.find((t) => t[2] === activePt.point_no) || traces[0];
      if (tr && Array.isArray(tr[4]) && tr[4].length > 1) {
        ctx.save();
        ctx.strokeStyle = "#7dd3fc";
        ctx.lineWidth = 2.6;
        ctx.setLineDash([7, 6]);
        ctx.beginPath();
        tr[4].forEach((wp, idx) => {
          const [sx, sy] = toScreen(wp[0], wp[1]);
          if (idx === 0) ctx.moveTo(sx, sy);
          else ctx.lineTo(sx, sy);
        });
        ctx.stroke();
        ctx.restore();
      }
    }

    currentCanvasHitEnemies = [];
    activeWaves.forEach((wv) => {
      if (wv.patrol_paths && wv.patrol_paths.length) {
        ctx.save();
        ctx.strokeStyle = "#ffbf68";
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 4]);
        wv.patrol_paths.forEach(([, legs]) => {
          (legs || []).forEach(([a, b]) => {
            const [ax, ay] = toScreen(a[0], a[1]);
            const [bx, by] = toScreen(b[0], b[1]);
            ctx.beginPath();
            ctx.moveTo(ax, ay);
            ctx.lineTo(bx, by);
            ctx.stroke();
          });
        });
        ctx.restore();
      }

      const isReinf = ["later", "next", "rise"].includes(wv.phase_type);
      const isSide = ["side", "objective"].includes(wv.phase_type);
      (wv.positions_xyh || []).forEach(([uid, ex, ey, eh]) => {
        if (state.mapFloorOnly && activePt && !inBand(eh)) return;
        const [sx, sy] = toScreen(ex, ey);
        if (sx < -16 || sx > W + 16 || sy < -16 || sy > H + 16) return;
        const isBoss = BOSS_BY_UID.has(Number(uid));
        const r = isBoss ? 10.5 : 7.5;
        currentCanvasHitEnemies.push({ x: sx, y: sy, r: r + 4, uid: Number(uid), waveTitle: wv.title_zh });

        ctx.beginPath();
        if (isReinf) {
          ctx.moveTo(sx, sy - r);
          ctx.lineTo(sx + r * 0.95, sy + r * 0.75);
          ctx.lineTo(sx - r * 0.95, sy + r * 0.75);
        } else if (isSide) {
          ctx.rect(sx - r * 0.75, sy - r * 0.75, r * 1.5, r * 1.5);
        } else {
          ctx.moveTo(sx, sy - r);
          ctx.lineTo(sx + r * 0.9, sy);
          ctx.lineTo(sx, sy + r);
          ctx.lineTo(sx - r * 0.9, sy);
        }
        ctx.closePath();
        ctx.fillStyle = isBoss ? "#ff3b5c" : isSide ? "#7ac7f0" : isReinf ? "#ffb057" : "#ff6b57";
        ctx.fill();
        ctx.strokeStyle = isBoss ? "#ffe066" : "#0b1017";
        ctx.lineWidth = isBoss ? 2.4 : 2;
        ctx.stroke();
      });
    });

    currentCanvasHitPins = [];
    const hlPinSet = new Set(
      state.mapHighlightPinIdxs && state.mapHighlightPinIdxs.length ? state.mapHighlightPinIdxs : [state.mapPointIdx]
    );

    // 1. Selection-Invariant Canonical Pin Set (strictly ordered by ascending idx = 0..N-1, NEVER sorted by mapPointIdx!)
    const pinItems = pts
      .map((pt, idx) => ({ pt, idx }))
      .filter(
        ({ pt, idx }) =>
          (!state.mapFloorOnly || inBand(pt.height)) &&
          (pt.point_tier !== "cargo_minor" || state.mapShowCargo || idx === state.mapPointIdx || hlPinSet.has(idx))
      );

    // 2. Draw Subtle Directional Tactical Route Polyline connecting primary non-reference pins (#1 -> #2 -> ... -> #K)
    // Exclude cargo_minor, reference-only orientation pins, and `!` warning/reset-only switches from the tactical route polyline,
    // and never chain terminal `出口 -> 出口` segments across alternative exit doors!
    const rawPrimaryRoutePts = pinItems.filter(
      ({ pt }) => pt.point_tier !== "cargo_minor" && !pt.is_reference_only && !pt.is_warning_reset_only
    );
    const primaryRoutePts = [];
    let reachedTerminalExit = false;
    for (let rIdx = 0; rIdx < rawPrimaryRoutePts.length; rIdx++) {
      const item = rawPrimaryRoutePts[rIdx];
      const isExitPin = item.pt.kind === "出口" || item.pt.kind === ">";
      if (isExitPin && rIdx > 0) {
        if (reachedTerminalExit) continue;
        reachedTerminalExit = true;
      }
      primaryRoutePts.push(item);
    }
    if (primaryRoutePts.length >= 2 && area.mode !== "star_system") {
      ctx.save();
      ctx.strokeStyle = "rgba(125, 211, 252, 0.34)";
      ctx.lineWidth = 1.9;
      ctx.setLineDash([6, 5]);
      ctx.beginPath();
      const routeScr = primaryRoutePts.map(({ pt }) => toScreen(pt.x, pt.y));
      routeScr.forEach(([sx, sy], rIdx) => {
        if (rIdx === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      });
      ctx.stroke();
      ctx.setLineDash([]);
      // Midpoint directional chevrons along non-trivial legs
      ctx.fillStyle = "rgba(125, 211, 252, 0.62)";
      for (let rIdx = 0; rIdx < routeScr.length - 1; rIdx++) {
        const [x1, y1] = routeScr[rIdx];
        const [x2, y2] = routeScr[rIdx + 1];
        const segLen = Math.hypot(x2 - x1, y2 - y1);
        if (segLen < 36) continue;
        const mx = (x1 + x2) * 0.5;
        const my = (y1 + y2) * 0.5;
        const ang = Math.atan2(y2 - y1, x2 - x1);
        ctx.save();
        ctx.translate(mx, my);
        ctx.rotate(ang);
        ctx.beginPath();
        ctx.moveTo(4.5, 0);
        ctx.lineTo(-3.5, -3.4);
        ctx.lineTo(-1.8, 0);
        ctx.lineTo(-3.5, 3.4);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    }

    // 3. Deterministic Co-Located Ground Anchor Clustering & Collision Layout (0.0px shift on selection!)
    const placedLabels = [];
    const computedPins = [];
    const assigned = new Set();

    const fitsAt = (a, b, minSep) =>
      a > 16 &&
      a < W - 16 &&
      b > 16 &&
      b < H - 16 &&
      placedLabels.every((t) => Math.hypot(t.u - a, t.v - b) > Math.max(minSep, t.sep));

    for (let i = 0; i < pinItems.length; i++) {
      if (assigned.has(i)) continue;
      const baseItem = pinItems[i];
      const [bx, by] = toScreen(baseItem.pt.x, baseItem.pt.y);
      if (bx < -45 || bx > W + 45 || by < -45 || by > H + 45) {
        assigned.add(i);
        continue;
      }

      // Group co-located pins (world distance <= 2.2m & same height band, or screen distance <= 14px)
      const cluster = [{ ...baseItem, ox: bx, oy: by }];
      assigned.add(i);
      for (let j = i + 1; j < pinItems.length; j++) {
        if (assigned.has(j)) continue;
        const cand = pinItems[j];
        const wDist = Math.hypot(cand.pt.x - baseItem.pt.x, cand.pt.y - baseItem.pt.y);
        const hDiff = Math.abs(Number(cand.pt.height || 0) - Number(baseItem.pt.height || 0));
        const [cx, cy] = toScreen(cand.pt.x, cand.pt.y);
        const sDist = Math.hypot(cx - bx, cy - by);
        if ((wDist <= 2.2 && hDiff <= 1.8) || (sDist <= 14 && hDiff <= 1.8)) {
          cluster.push({ ...cand, ox: cx, oy: cy });
          assigned.add(j);
        }
      }

      if (cluster.length >= 2) {
        const gx = cluster.reduce((s, c) => s + c.ox, 0) / cluster.length;
        const gy = cluster.reduce((s, c) => s + c.oy, 0) / cluster.length;
        const m = cluster.length;
        const spreadX = 15;
        // Deterministic candidate fan templates: prefer side-by-side above anchor (#3 left, #4 right), then below, then wider
        const fanTemplates = [
          (k) => [gx + (k - (m - 1) * 0.5) * (spreadX * 2), gy - 18],
          (k) => [gx + (k - (m - 1) * 0.5) * (spreadX * 2), gy + 18],
          (k) => [gx + (k - (m - 1) * 0.5) * (spreadX * 2.25), gy - 26],
          (k) => [gx + (k - (m - 1) * 0.5) * (spreadX * 2.25), gy + 26],
        ];
        let chosenCoords = null;
        for (let tIdx = 0; tIdx < fanTemplates.length; tIdx++) {
          const fn = fanTemplates[tIdx];
          const coords = cluster.map((_, k) => fn(k));
          if (coords.every(([a, b]) => fitsAt(a, b, 24))) {
            chosenCoords = coords;
            break;
          }
        }
        cluster.forEach((cItem, k) => {
          const isCargo = cItem.pt.point_tier === "cargo_minor";
          const sep = isCargo ? 21 : 25;
          let u, v;
          if (chosenCoords) {
            [u, v] = chosenCoords[k];
          } else {
            u = Math.max(18, Math.min(W - 18, gx + (k - (m - 1) * 0.5) * 28));
            v = Math.max(18, Math.min(H - 18, gy - 18));
            if (!fitsAt(u, v, sep)) {
              for (let rad = 28; rad <= 112; rad += 16) {
                let ok = false;
                for (let aIdx = 0; aIdx < 16; aIdx++) {
                  const ang = ((aIdx + k * 2) * Math.PI) / 8;
                  const ca = gx + Math.cos(ang) * rad;
                  const cb = gy + Math.sin(ang) * rad;
                  if (fitsAt(ca, cb, sep)) {
                    u = ca; v = cb; ok = true; break;
                  }
                }
                if (ok) break;
              }
            }
          }
          placedLabels.push({ u, v, sep });
          computedPins.push({ ...cItem, gx, gy, u, v, isClustered: true });
        });
      } else {
        const single = cluster[0];
        const isCargo = single.pt.point_tier === "cargo_minor";
        const sep = isCargo ? 20 : 26;
        let u = single.ox;
        let v = single.oy;
        if (!fitsAt(u, v, sep)) {
          for (let rad = 26; rad <= 106; rad += 16) {
            let found = false;
            for (let aIdx = 0; aIdx < 16; aIdx++) {
              const ca = single.ox + Math.cos((aIdx * Math.PI) / 8) * rad;
              const cb = single.oy + Math.sin((aIdx * Math.PI) / 8) * rad;
              if (fitsAt(ca, cb, sep)) {
                u = ca; v = cb; found = true; break;
              }
            }
            if (found) break;
          }
        }
        placedLabels.push({ u, v, sep });
        computedPins.push({ ...single, gx: single.ox, gy: single.oy, u, v, isClustered: false });
      }
    }

    // 4. Paint Pass (Z-ordered: unselected cargo/ref -> unselected primary -> phase-highlighted -> active selected on top)
    const paintStyled = computedPins.map((item) => {
      const { pt, idx } = item;
      const isCargo = pt.point_tier === "cargo_minor";
      const isWarn = Boolean(pt.is_warning_reset_only);
      const isRef = Boolean(pt.is_reference_only);
      const isAct = idx === state.mapPointIdx;
      const isHl = !isAct && hlPinSet.has(idx);
      const sameFl = !activePt || inBand(pt.height);
      const hasLoot = pt.loot && pt.loot.length;
      const color = isAct
        ? "#ffca65"
        : isHl
        ? "#7dd3fc"
        : !sameFl
        ? "#6b828e"
        : isWarn
        ? "#f87171"
        : isRef
        ? "#94a3b8"
        : isCargo
        ? "rgba(196, 165, 102, 0.80)"
        : hasLoot
        ? "#e6bd68"
        : pt.not_in_combat_required
        ? "#8ad2fc"
        : "#72e5ab";
      const zTier = isAct ? 3 : isHl ? 2 : (isCargo || isRef) ? 0 : 1;
      return { ...item, isCargo, isWarn, isRef, isAct, isHl, color, zTier };
    });

    paintStyled.sort((a, b) => a.zTier - b.zTier || b.idx - a.idx);

    const hitListTopFirst = [];
    paintStyled.forEach(({ pt, idx, ox, oy, gx, gy, u, v, isCargo, isAct, isHl, color }) => {
      const anchorX = gx !== undefined ? gx : ox;
      const anchorY = gy !== undefined ? gy : oy;
      if (Math.hypot(u - anchorX, v - anchorY) > 2.5) {
        ctx.beginPath();
        ctx.moveTo(anchorX, anchorY);
        ctx.lineTo(u, v);
        ctx.strokeStyle = color;
        ctx.lineWidth = isAct || isHl ? 2.0 : 1.5;
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(anchorX, anchorY, 3.0, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.fill();
      }

      if (isCargo && !isAct && !isHl) {
        const half = 9.2;
        ctx.beginPath();
        if (typeof ctx.roundRect === "function") {
          ctx.roundRect(u - half, v - half, half * 2, half * 2, 4);
        } else {
          ctx.rect(u - half, v - half, half * 2, half * 2);
        }
        ctx.fillStyle = color;
        ctx.fill();
        ctx.strokeStyle = "#071318";
        ctx.lineWidth = 1.6;
        ctx.stroke();

        ctx.fillStyle = "#081317";
        ctx.font = "700 10.2px sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(String(pt.point_no), u, v + 0.5);
        hitListTopFirst.unshift({ x: u, y: v, ox, oy, r: half + 3, idx, point_no: pt.point_no, tier: "cargo_minor" });
      } else {
        const rad = isAct ? 14.5 : isHl ? 13.2 : 12;
        if (isAct || isHl) {
          ctx.beginPath();
          ctx.arc(u, v, rad + 3.2, 0, Math.PI * 2);
          ctx.strokeStyle = isAct ? "rgba(255, 202, 101, 0.36)" : "rgba(125, 211, 252, 0.35)";
          ctx.lineWidth = 3;
          ctx.stroke();
        }
        ctx.beginPath();
        ctx.arc(u, v, rad, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.fill();
        ctx.strokeStyle = isAct || isHl ? "#ffffff" : "#071318";
        ctx.lineWidth = isAct ? 2.6 : isHl ? 2.2 : 2;
        ctx.stroke();

        ctx.fillStyle = "#081317";
        ctx.font = `700 ${isAct ? 12.5 : 11.5}px sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(String(pt.point_no), u, v + 0.5);
        hitListTopFirst.unshift({ x: u, y: v, ox, oy, r: rad + 3, idx, point_no: pt.point_no, tier: pt.point_tier || "primary" });
      }
    });
    currentCanvasHitPins = hitListTopFirst;

    ctx.fillStyle = "rgba(10, 15, 22, 0.84)";
    ctx.fillRect(W - 294, 8, 286, 24);
    ctx.font = "11px sans-serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#72e5ab"; ctx.fillText("●主线锚点", W - 286, 20);
    ctx.fillStyle = "#e6bd68"; ctx.fillText("■船货/拾取", W - 222, 20);
    ctx.fillStyle = "#ff6b57"; ctx.fillText("◆开场敌军", W - 148, 20);
    ctx.fillStyle = "#ffb057"; ctx.fillText("▲后续增援", W - 82, 20);

    ctx.restore();

    const insp = document.getElementById("mapInspectorBar");
    if (insp) {
      if (hoverText) {
        insp.innerHTML = hoverText;
      } else if (activePt) {
        const lootStr = (activePt.loot || []).map((l) => `${l.name_zh}×${l.count}`).join("、");
        const chkStr = (activePt.skill_checks || []).join("、");
        insp.innerHTML = `
          <div>
            <strong style="color:var(--gold-bright)">#${activePt.point_no} ${esc(activePt.label_zh)}</strong>
            <span class="badge badge-dim" style="margin-left:4px">${esc(pointKindLabel(activePt.kind))}</span>
            ${activePt.is_warning_reset_only ? `<span class="badge badge-red" style="margin-left:4px">⚠️ 误触重置开关（正常勿点）</span>` : ""}
            ${activePt.is_reference_only ? `<span class="badge badge-dim" style="margin-left:4px">🧭 方位参考锚点</span>` : ""}
            ${activePt.not_in_combat_required ? `<span class="badge badge-cyan" style="margin-left:4px">需脱战</span>` : ""}
            ${chkStr ? `<span class="badge badge-purple" style="margin-left:4px">${esc(chkStr)}</span>` : ""}
            ${lootStr ? `<span style="color:#72e5ab;margin-left:6px">🎁 ${esc(lootStr)}</span>` : ""}
          </div>
          <div style="font-family:var(--font-mono);font-size:11px;color:var(--text-dim)">
            (${activePt.x.toFixed(1)}, ${activePt.y.toFixed(1)}) · h=${activePt.height.toFixed(1)}m · ${state.mapZoom.toFixed(1)}x
          </div>
        `;
      } else {
        insp.textContent = `地形区域：${area.title}（${area.tiles.length} 格可行走地形）`;
      }
    }
  }

  function bindTacticalCanvasEvents() {
    const canvas = document.getElementById("tacticalCanvas");
    if (!canvas) return;

    const btnEnemy = document.getElementById("mapToggleEnemyBtn");
    if (btnEnemy) btnEnemy.onclick = () => { state.mapShowEnemies = !state.mapShowEnemies; renderAll(); };
    const btnCargo = document.getElementById("mapCargoBtn");
    if (btnCargo) btnCargo.onclick = () => { state.mapShowCargo = !state.mapShowCargo; renderAll(); };
    const btnFloor = document.getElementById("mapFloorBtn");
    if (btnFloor) btnFloor.onclick = () => { state.mapFloorOnly = !state.mapFloorOnly; renderAll(); };
    const btnFocus = document.getElementById("mapFocusBtn");
    if (btnFocus) btnFocus.onclick = () => { state.mapZoom = 2.4; state.mapFocusCenterIdx = state.mapPointIdx; state.mapPanX = 0; state.mapPanY = 0; paintTacticalCanvas(); };
    const btnReset = document.getElementById("mapResetBtn");
    if (btnReset) btnReset.onclick = () => { state.mapZoom = 1.0; state.mapFocusCenterIdx = -1; state.mapPanX = 0; state.mapPanY = 0; paintTacticalCanvas(); };
    const btnRot = document.getElementById("mapRotBtn");
    if (btnRot) btnRot.onclick = () => { state.mapAngleOffset = (state.mapAngleOffset + 1) % 4; paintTacticalCanvas(); };
    const waveSel = document.getElementById("mapWaveSel");
    if (waveSel) waveSel.onchange = (e) => { state.mapWaveIdx = Number(e.target.value); state.mapShowEnemies = true; paintTacticalCanvas(); };

    let dragging = false;
    let moved = false;
    let wasHovering = false;
    let startX = 0, startY = 0;

    canvas.addEventListener("wheel", (e) => {
      e.preventDefault();
      const factor = e.deltaY < 0 ? 1.18 : 0.85;
      state.mapZoom = Math.max(0.55, Math.min(8.0, state.mapZoom * factor));
      paintTacticalCanvas();
    }, { passive: false });

    canvas.addEventListener("pointerdown", (e) => {
      dragging = true;
      moved = false;
      startX = e.clientX;
      startY = e.clientY;
      try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
    });

    canvas.addEventListener("pointerup", (e) => {
      dragging = false;
      try { canvas.releasePointerCapture(e.pointerId); } catch (_) {}
    });

    canvas.addEventListener("pointercancel", () => { dragging = false; });

    canvas.addEventListener("pointermove", (e) => {
      const r = canvas.getBoundingClientRect();
      const mx = e.clientX - r.left;
      const my = e.clientY - r.top;

      if (dragging) {
        const dx = e.clientX - startX;
        const dy = e.clientY - startY;
        if (Math.hypot(dx, dy) > 3) moved = true;
        state.mapPanX += dx;
        state.mapPanY += dy;
        startX = e.clientX;
        startY = e.clientY;
        paintTacticalCanvas();
        return;
      }

      const hitPin = currentCanvasHitPins.find((p) => Math.hypot(p.x - mx, p.y - my) <= p.r);
      const hitEnemy = !hitPin && currentCanvasHitEnemies.find((en) => Math.hypot(en.x - mx, en.y - my) <= en.r);
      canvas.style.cursor = hitPin || hitEnemy ? "pointer" : "grab";
      if (hitPin) {
        wasHovering = true;
        const stCur = STEP_BY_ID.get(state.currentStepId);
        const p = stCur && stCur.points ? stCur.points[hitPin.idx] : null;
        if (p) {
          const lootStr = (p.loot || []).map((l) => `${l.name_zh}×${l.count}`).join("、");
          paintTacticalCanvas(
            `<div><strong style="color:var(--gold-bright)">📍 点位 #${p.point_no}：${esc(p.label_zh)}</strong> <span class="badge badge-dim">${esc(pointKindLabel(p.kind))}</span> ${lootStr ? `<span style="color:#72e5ab">🎁 ${esc(lootStr)}</span>` : ""}</div><div style="color:var(--text-sec)">点击切换高亮锚点</div>`
          );
        }
      } else if (hitEnemy) {
        wasHovering = true;
        const u = (Combat.units || {})[String(hitEnemy.uid)];
        const hp = u && u.profile ? u.profile.hp : "?";
        paintTacticalCanvas(
          `<div><strong style="color:#ff8e8e">⚔ ${esc(u ? u.name : "单位#" + hitEnemy.uid)}</strong> <span class="badge badge-red">${hp} HP</span> <span class="badge badge-dim">${esc(hitEnemy.waveTitle)}</span></div><div style="color:var(--gold-bright)">点击查看 1.0x 核心战斗面板 ↗</div>`
        );
      } else if (wasHovering) {
        wasHovering = false;
        paintTacticalCanvas();
      }
    });

    canvas.addEventListener("click", (e) => {
      if (moved) return;
      const r = canvas.getBoundingClientRect();
      const mx = e.clientX - r.left;
      const my = e.clientY - r.top;
      const hitPin = currentCanvasHitPins.find((p) => Math.hypot(p.x - mx, p.y - my) <= p.r);
      if (hitPin) {
        state.mapPointIdx = hitPin.idx;
        state.mapHighlightPinIdxs = [hitPin.idx];
        renderAll();
        return;
      }
      const hitEnemy = currentCanvasHitEnemies.find((en) => Math.hypot(en.x - mx, en.y - my) <= en.r);
      if (hitEnemy) RTApp.openUnit(hitEnemy.uid);
    });

    paintTacticalCanvas();
  }

  // =========================================================================
  // WORKSPACE 1: MULTI-BRANCH NONLINEAR CAMPAIGN TOPOLOGY & REGIONAL GUIDE
  // =========================================================================
  function renderWalkthrough(shell, sidebar, content) {
    shell.classList.remove("single-col");
    sidebar.style.display = "flex";

    const hubTotal = (Walkthrough.campaignHubs || []).length;
    const intTotal = (Walkthrough.asyncInterrupts || []).length;
    const modeTabsHtml = `
      <div class="subtab-bar">
        <button class="subtab-btn ${state.wtMode === "topology" ? "active" : ""}" data-wm="topology">🗺 战役解锁拓扑与死线图 (5章${hubTotal}枢纽)</button>
        <button class="subtab-btn ${state.wtMode === "interrupts" ? "active" : ""}" data-wm="interrupts">📡 异步舰桥来讯卡组 (${intTotal}张)</button>
        <button class="subtab-btn ${state.wtMode === "steps" ? "active" : ""}" data-wm="steps">🧭 区域空间与战术地图 (按枢纽分治)</button>
        <button class="subtab-btn ${state.wtMode === "decisions" ? "active" : ""}" data-wm="decisions">⚖️ 91项抉择 & 52孤品互斥</button>
        <button class="subtab-btn ${state.wtMode === "macro" ? "active" : ""}" data-wm="macro">📖 67篇章节导读 & 293任务失效表</button>
      </div>
    `;

    let bodyHtml = "";

    // -----------------------------------------------------------------------
    // MODE 1: 5-ACT 50-HUB TOPOLOGY (Persistent Chapter-Jump & Facet Sidebar + Swimlanes)
    // -----------------------------------------------------------------------
    if (state.wtMode === "topology") {
      const activeDlcHubs = (Walkthrough.campaignHubs || []).filter(
        (h) => !(h.dlc_id > 0 && !branchState.dlcs[h.dlc_id])
      );
      const qTopo = state.topoQuery.trim().toLowerCase();
      const hubs = activeDlcHubs.filter((h) => {
        if (state.topoAct !== "all" && String(h.act) !== state.topoAct) return false;
        if (state.topoDlc !== "all" && String(h.dlc_id) !== state.topoDlc) return false;
        if (state.topoLane !== "all" && hubLaneCategory(h.hub_kind) !== state.topoLane) return false;
        if (qTopo && !(h.title_zh + " " + h.topology_note_zh + " " + h.unlock_condition_zh).toLowerCase().includes(qTopo)) return false;
        return true;
      });

      // Sidebar: Chapter Jump Outline + Lane/DLC Filters + Direct Hub Directory
      const actStats = [0, 1, 2, 3, 4, 5].map((a) => {
        const hs = activeDlcHubs.filter((h) => h.act === a);
        const totalSt = hs.reduce((n, h) => n + h.step_count, 0);
        const doneSt = hs.reduce((n, h) => n + (h.step_ids || []).filter((sid) => doneSteps.has(sid)).length, 0);
        return { act: a, hubCnt: hs.length, totalSt, doneSt, hubs: hs };
      });

      const laneCounts = {
        all: activeDlcHubs.length,
        main_station: activeDlcHubs.filter((h) => hubLaneCategory(h.hub_kind) === "main_station").length,
        ship_sandbox: activeDlcHubs.filter((h) => hubLaneCategory(h.hub_kind) === "ship_sandbox").length,
        companion_dlc: activeDlcHubs.filter((h) => hubLaneCategory(h.hub_kind) === "companion_dlc").length,
        ponr: activeDlcHubs.filter((h) => hubLaneCategory(h.hub_kind) === "ponr").length,
      };

      const totalStepCnt = (Walkthrough.steps || []).length;
      const compSum = Walkthrough.compilerSummary || {};
      sidebar.innerHTML = `
        <div class="sidebar-controls">
          <input type="text" id="topoSearchInp" placeholder="检索区域枢纽 / 解锁条件..." value="${esc(state.topoQuery)}">
          <div style="font-size:11.5px;color:var(--text-dim);display:flex;justify-content:space-between">
            <span>显示 ${hubs.length} / ${activeDlcHubs.length} 枢纽</span>
            <span>总进度 ${doneSteps.size} / ${totalStepCnt}</span>
          </div>
        </div>
        <div class="sidebar-list">
          <div class="sb-section">
            <div class="sb-section-title"><span>📍 章节快速跳转定位</span></div>
            <div class="sb-facet-list">
              <button class="sb-facet-btn ${state.topoAct === "all" ? "active" : ""}" onclick="RTApp.jumpToTopoAct('all')">
                <span>全部章节总览</span><span class="sb-count">${activeDlcHubs.length}枢纽</span>
              </button>
              ${actStats
                .map(
                  (as) => `
                  <button class="sb-facet-btn" onclick="RTApp.jumpToTopoAct(${as.act})">
                    <span>${esc(actShortZh(as.act))}</span>
                    <span class="sb-count">${as.doneSt}/${as.totalSt}步</span>
                  </button>`
                )
                .join("")}
            </div>
          </div>

          <div class="sb-section">
            <div class="sb-section-title"><span>🧭 按区域性质筛选</span></div>
            <div class="sb-facet-list">
              ${[
                ["all", "全部区域类型", laneCounts.all],
                ["main_station", "🌟 主线与并发登陆站点", laneCounts.main_station],
                ["ship_sandbox", "🚀 开放星区与旗舰舱段", laneCounts.ship_sandbox],
                ["companion_dlc", "🔮 同伴与 DLC 独立区域", laneCounts.companion_dlc],
                ["ponr", "🛑 各章终幕不归点", laneCounts.ponr],
              ]
                .map(
                  ([k, lbl, cnt]) => `<button class="sb-facet-btn ${state.topoLane === k ? "active" : ""}" data-tlane="${k}">
                    <span>${lbl}</span><span class="sb-count">${cnt}</span>
                  </button>`
                )
                .join("")}
            </div>
          </div>

          <div class="sb-section">
            <div class="sb-section-title"><span>🧩 按本体 / DLC 筛选</span></div>
            <div class="sb-tag-wrap">
              ${[
                ["all", "全部"],
                ["0", "本篇"],
                ["1", "DLC1 虚空之影"],
                ["2", "DLC2 帝国法典"],
                ["3", "DLC3 无限藏馆"],
                ["4", "DLC4 亡者行军"],
              ]
                .map(
                  ([k, lbl]) => `<button class="sb-tag-pill ${state.topoDlc === k ? "active" : ""}" data-tdlc="${k}">${lbl}</button>`
                )
                .join("")}
            </div>
          </div>

          <div class="sb-section">
            <div class="sb-section-title"><span>🗂 ${hubTotal} 枢纽直达目录</span></div>
            ${actStats
              .map(
                (as) => `
                <details class="sb-char-tier" ${as.act <= 1 ? "open" : ""}>
                  <summary>${esc(actShortZh(as.act))} (${as.hubCnt})</summary>
                  <div style="padding:4px 6px">
                    ${as.hubs
                      .map(
                        (h) => `<button class="sb-facet-btn" style="padding:4px 7px;font-size:12px" onclick="RTApp.scrollToHubCard('${esc(h.hub_id)}')">
                          <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(h.title_zh.split("·").pop().trim())}</span>
                          <span class="sb-count">${h.step_count}</span>
                        </button>`
                      )
                      .join("")}
                  </div>
                </details>`
              )
              .join("")}
          </div>
        </div>
      `;

      const actsToShow = Array.from(new Set(hubs.map((h) => h.act))).sort((a, b) => a - b);

      const renderRouteDrawer = (rt) => `
        <details class="card card-gold" style="margin-bottom:12px">
          <summary style="cursor:pointer;font-weight:700;color:var(--gold-bright)">🧭 ${esc(rt.title_zh)}（点击展开 CR 梯度参考航线）</summary>
          <p style="color:var(--text-sec);margin:8px 0">${esc(rt.principles_zh)}</p>
          ${rt.stages
            .map(
              (st) => `
                <div class="phase-row" style="margin-bottom:8px;padding:8px 12px">
                  <span class="badge badge-gold">参考梯队 ${st.order}</span>
                  <div style="flex:1">
                    <div style="display:flex;justify-content:space-between;flex-wrap:wrap">
                      <strong style="color:var(--text-main)">${esc(st.target_zh)}</strong>
                      <span class="badge badge-red">${esc(st.cr_range)}</span>
                    </div>
                    <div style="color:var(--text-sec);font-size:13px;margin-top:3px">${esc(st.why_zh)}</div>
                  </div>
                </div>
              `
            )
            .join("")}
        </details>
      `;

      const evacRows = (Walkthrough.act1EvacOutcomes || []).filter(
        (r) => (state.evacSide === "all" || r.side === state.evacSide) && (state.evacCap === "all" || String(r.capacity) === state.evacCap)
      );

      const act1SpecialMatrixHtml = `
        <details class="card card-gold" style="margin-bottom:12px">
          <summary style="cursor:pointer;font-weight:700;color:var(--gold-bright);font-size:14.5px">
            🔀 第一章三站 6 种登陆排列优劣对照矩阵（点击展开对比 · 可一键设为本周目顺序）
          </summary>
          <div style="font-size:12.5px;color:var(--text-sec);margin:8px 0 10px">
            舰桥简报（B03）后，欧拉克五号（N）、监狱星（J）、小莱卡德星港（S）三站完全并发开放，先后顺序会永久改变驻军死活、敌人配置与专属掉落：
          </div>
          <div class="grid-3">
            ${(Walkthrough.act1Permutations || [])
              .map((p) => {
                const isCur = branchState.act1Order === p.order_code;
                return `
                  <div class="card ${isCur ? "card-gold" : ""}" style="margin:0;padding:12px 14px;background:var(--bg-deep)">
                    <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:6px">
                      <strong style="color:${isCur ? "#82f5bb" : "var(--gold-bright)"};font-size:14.5px">${isCur ? "✓ " : ""}排列 ${esc(p.order_code)}</strong>
                      <button class="map-ctrl-btn ${isCur ? "active" : ""}" onclick="RTApp.setAct1Order('${isCur ? "" : esc(p.order_code)}')">
                        ${isCur ? "本周目已启用" : "设为本周目顺序"}
                      </button>
                    </div>
                    <div style="font-size:12.5px;font-weight:600;margin-bottom:6px">${esc(p.sequence_zh)}</div>
                    <div style="display:flex;gap:4px;flex-wrap:wrap;margin-bottom:6px">
                      <span class="badge badge-cyan">N：${esc(p.station_states.N)}</span>
                      <span class="badge badge-purple">J：${esc(p.station_states.J)}</span>
                      <span class="badge badge-gold">S：${esc(p.station_states.S)}</span>
                    </div>
                    <div style="font-size:12px;color:#72e5ab;margin-bottom:4px"><strong>优势：</strong>${esc(p.pros_zh)}</div>
                    <div style="font-size:12px;color:#ff9494"><strong>代价：</strong>${esc(p.cons_zh)}</div>
                  </div>
                `;
              })
              .join("")}
          </div>
        </details>

        <details class="card" style="margin-bottom:12px">
          <summary style="cursor:pointer;font-weight:700;color:#8ad2fc">🚀 第一章终幕：小莱卡德停机坪穿梭机撤离 48 种舱位分配结果速查表</summary>
          <div class="filter-bar" style="margin-top:10px">
            <span style="font-size:12.5px">穿梭机阵营前提：</span>
            <select id="evacSideSel">
              <option value="all" ${state.evacSide === "all" ? "selected" : ""}>全部（48种组合）</option>
              <option value="平民" ${state.evacSide === "平民" ? "selected" : ""}>偏向平民线</option>
              <option value="贵族" ${state.evacSide === "贵族" ? "selected" : ""}>偏向贵族线</option>
              <option value="未确认" ${state.evacSide === "未确认" ? "selected" : ""}>通用/未指定</option>
            </select>
            <span style="font-size:12.5px">可用撤离运力：</span>
            <select id="evacCapSel">
              <option value="all" ${state.evacCap === "all" ? "selected" : ""}>全部运力 (0–3)</option>
              <option value="1" ${state.evacCap === "1" ? "selected" : ""}>1 舱位</option>
              <option value="2" ${state.evacCap === "2" ? "selected" : ""}>2 舱位</option>
              <option value="3" ${state.evacCap === "3" ? "selected" : ""}>3 舱位</option>
            </select>
          </div>
          <table class="data-table">
            <thead><tr><th>路线倾向</th><th>可用舱位</th><th>下令先后</th><th>救出平民批次</th><th>救出贵族批次</th><th>抢救反应堆</th><th>剩余空位</th></tr></thead>
            <tbody>
              ${evacRows
                .map(
                  (r) => `<tr>
                    <td>${esc(r.side)}</td>
                    <td style="font-family:var(--font-mono)">${r.capacity}</td>
                    <td><strong style="color:var(--gold-bright)">${esc(r.orders)}</strong></td>
                    <td>${r.people ? "✅ 已撤离" : "—"}</td>
                    <td>${r.nobles ? "✅ 已撤离" : "—"}</td>
                    <td>${r.reactor ? "✅ 已抢出奇迹反应堆" : "—"}</td>
                    <td>${r.remaining}</td>
                  </tr>`
                )
                .join("")}
            </tbody>
          </table>
        </details>
      `;

      const renderHubCard = (h, fullWidth) => {
        const [bCls, cardCls, kindLbl] = hubKindMeta(h.hub_kind);
        const doneInHub = (h.step_ids || []).filter((sid) => doneSteps.has(sid)).length;
        const pct = h.step_count ? Math.round((doneInHub * 100) / h.step_count) : 0;
        const lockAlerts = (h.lock_ids || [])
          .map((lid) => LOCK_BY_ID.get(lid))
          .filter(Boolean)
          .map((lk) => `<div style="font-size:12px;color:#ff9494;margin-top:3px">🔒 ${esc(lk.title_zh)}</div>`)
          .join("");
        const prereqChips = (h.prerequisite_hub_ids || [])
          .map((pid) => {
            const ph = HUB_BY_ID.get(pid);
            return ph
              ? `<span class="entity-chip" style="font-size:11.5px;padding:1px 6px" onclick="RTApp.scrollToHubCard('${esc(pid)}')">前置：${esc(ph.title_zh.split("·").pop().trim())}</span>`
              : "";
          })
          .join("");
        return `
          <div class="hub-card ${cardCls}" id="hub-card-${esc(h.hub_id)}" style="${fullWidth ? "grid-column: 1 / -1" : ""}">
            <div>
              <div style="display:flex;justify-content:space-between;gap:6px;flex-wrap:wrap;margin-bottom:5px">
                <div style="display:flex;gap:5px;flex-wrap:wrap">
                  <span class="badge ${bCls}">${esc(kindLbl)}</span>
                  <span class="badge badge-red">CR ${h.cr_min === h.cr_max ? h.cr_min : `${h.cr_min}–${h.cr_max}`} · 困难检定≥${h.core_hard_skill_100pct_target}</span>
                  ${h.dlc_id > 0 ? `<span class="badge badge-purple">DLC${h.dlc_id}</span>` : ""}
                </div>
                <div style="display:flex;align-items:center;gap:6px;font-size:11.5px;color:var(--text-dim)">
                  <span>${doneInHub}/${h.step_count}步</span>
                  <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>
                </div>
              </div>
              <h3 class="card-title" style="font-size:15.5px;margin-bottom:5px">${esc(h.title_zh)}</h3>
              <div style="font-size:12.5px;color:#8ad2fc"><strong>🔓 解锁：</strong>${esc(h.unlock_condition_zh)}</div>
              <div style="font-size:12.5px;color:#ffadad;margin-top:2px">
                <strong>⏰ 死线：</strong>${esc(h.cutoff_deadline_zh)}
                ${h.cutoff_step_id ? `<span class="entity-chip" style="font-size:11px;padding:0 5px" onclick="RTApp.goStep('${esc(h.cutoff_step_id)}')">${esc(h.cutoff_step_id)}</span>` : ""}
              </div>
              ${lockAlerts}
              <details style="margin-top:6px;font-size:12.5px">
                <summary style="cursor:pointer;color:var(--text-dim)">展开区域战术要点与前置关系</summary>
                <div style="color:var(--text-sec);margin-top:4px">${esc(h.topology_note_zh)}</div>
                ${prereqChips ? `<div style="margin-top:5px">${prereqChips}</div>` : ""}
              </details>
            </div>
            <div style="display:flex;justify-content:space-between;align-items:center;padding-top:7px;border-top:1px solid var(--border-subtle)">
              <span style="font-size:12px;color:var(--text-dim)">⚔ ${h.combat_step_count} 场战斗 · ${(h.decision_keys || []).length} 项抉择</span>
              <button class="btn-action" onclick="RTApp.openHub('${esc(h.hub_id)}')">进入区域攻略 (${h.step_count}步) →</button>
            </div>
          </div>
        `;
      };

      bodyHtml = `
        <div class="card card-gold" style="padding:13px 18px">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap">
            <div>
              <h2 class="card-title" style="font-size:17.5px">五公理空间-因果动态图编译架构：左侧栏直跳各章节与 ${hubTotal} 枢纽，章内按「并发站点 → 支线/DLC → 终幕不归点」分泳道排布</h2>
              <div style="color:var(--text-sec);font-size:13px;margin-top:2px">
                全五章 + 4 部 DLC 已按三维导航网格与动态拓扑图 <code>G(S_t)</code> 统一重编译（覆盖 ${compSum.total_steps_compiled || totalStepCnt} 步 · ${compSum.total_compiled_micro_phases || "2500+"} 处核验微阶段${compSum.total_walk_saved_m ? ` · 净省折返步行 ${compSum.total_walk_saved_m}m / 跨区折返 -${compSum.total_zone_backtracks_eliminated} 次` : ""}）。
              </div>
            </div>
            <button class="btn-action" onclick="RTApp.openBranchConsoleModal()">🎛 周目状态与降噪</button>
          </div>
        </div>

        ${actsToShow
          .map((actNum) => {
            const actHubs = hubs.filter((h) => h.act === actNum);
            const isCollapsed = Boolean(state.collapsedActs[String(actNum)]);
            const laneMain = actHubs.filter((h) => ["main_station", "ship_sandbox"].includes(hubLaneCategory(h.hub_kind)) && (h.hub_kind === "main_linear" || h.hub_kind === "parallel_station" || h.hub_id.endsWith("_hub") || h.hub_id.endsWith("_muster") || h.hub_id.endsWith("_sweeps")));
            const mainIds = new Set(laneMain.map((h) => h.hub_id));
            const lanePonr = actHubs.filter((h) => h.hub_kind === "point_of_no_return");
            const ponrIds = new Set(lanePonr.map((h) => h.hub_id));
            const laneSide = actHubs.filter((h) => !mainIds.has(h.hub_id) && !ponrIds.has(h.hub_id));
            const actTotalSteps = actHubs.reduce((n, x) => n + x.step_count, 0);
            const actDoneSteps = actHubs.reduce((n, x) => n + (x.step_ids || []).filter((s) => doneSteps.has(s)).length, 0);

            return `
              <div class="hub-act-band" id="topo-act-${actNum}">
                <div class="hub-act-header" onclick="RTApp.toggleActCollapse(${actNum})">
                  <strong style="font-size:16.5px;color:var(--gold-bright)">${isCollapsed ? "▸" : "▾"} ${esc(actLabelZh(actNum))}</strong>
                  <div style="display:flex;gap:8px;align-items:center">
                    <span class="badge badge-green">已完成 ${actDoneSteps} / ${actTotalSteps} 步</span>
                    <span class="badge badge-dim">${actHubs.length} 个枢纽 · ${isCollapsed ? "点击展开" : "点击折叠"}</span>
                  </div>
                </div>
                ${isCollapsed ? "" : `
                  ${actNum === 1 ? act1SpecialMatrixHtml : ""}
                  ${actNum === 2 && Walkthrough.starMapRoutes ? renderRouteDrawer(Walkthrough.starMapRoutes.act2_core_route) : ""}
                  ${actNum === 4 && Walkthrough.starMapRoutes ? renderRouteDrawer(Walkthrough.starMapRoutes.act4_core_route) : ""}
                  ${laneMain.length ? `<div class="hub-lane-label">🌟 主线推进与并发登陆站点（${laneMain.length}）</div><div class="grid-2">${laneMain.map((h) => renderHubCard(h, false)).join("")}</div>` : ""}
                  ${laneSide.length ? `<div class="hub-lane-label">🚀 旗舰舱段、开放星系与同伴 / DLC 独立区域（${laneSide.length}）</div><div class="grid-2">${laneSide.map((h) => renderHubCard(h, false)).join("")}</div>` : ""}
                  ${lanePonr.length ? `<div class="hub-lane-label" style="color:#ff9494">🛑 本章终幕决战与跨章不归点（跨线前请清完上方区域）</div><div class="grid-2">${lanePonr.map((h) => renderHubCard(h, true)).join("")}</div>` : ""}
                `}
              </div>
            `;
          })
          .join("")}
      `;
    }

    // -----------------------------------------------------------------------
    // MODE 2: ASYNC BRIDGE VOX & WARP INTERRUPT DECK (59 CARDS + SIDEBAR FACETS)
    // -----------------------------------------------------------------------
    else if (state.wtMode === "interrupts") {
      const activePool = (Walkthrough.asyncInterrupts || []).filter(
        (c) => !(c.dlc_id > 0 && !branchState.dlcs[c.dlc_id])
      );
      const q = state.intQuery.trim().toLowerCase();
      const cards = activePool.filter((c) => {
        if (state.intAct !== "all" && String(c.act) !== state.intAct) return false;
        if (state.intDlc !== "all" && String(c.dlc_id) !== state.intDlc) return false;
        if (state.intUrgency === "urgent" && c.can_defer_safely) return false;
        if (state.intUrgency === "deferrable" && !c.can_defer_safely) return false;
        if (q) {
          const hay = `${c.title_zh} ${c.trigger_condition_zh} ${c.defer_advice_zh} ${c.step_ids.join(" ")}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });

      sidebar.innerHTML = `
        <div class="sidebar-controls">
          <input type="text" id="intSearchInp" placeholder="搜来讯名 / 触发条件 / 步骤..." value="${esc(state.intQuery)}">
          <div style="font-size:11.5px;color:var(--text-dim)">匹配 ${cards.length} / ${activePool.length} 张来讯卡</div>
        </div>
        <div class="sidebar-list">
          <div class="sb-section">
            <div class="sb-section-title"><span>📡 按发生章节筛选</span></div>
            <div class="sb-facet-list">
              ${[["all", "全部章节来讯"], ["1", "第一章 · 莱卡德航行"], ["2", "第二章 · 扩区跃迁汇报"], ["3", "第三章 · 科摩罗事件"], ["4", "第四章 · 远征舰桥急报"], ["5", "第五章 · 终局死灵星域"]]
                .map(([k, lbl]) => {
                  const cnt = activePool.filter((c) => k === "all" || String(c.act) === k).length;
                  return `<button class="sb-facet-btn ${state.intAct === k ? "active" : ""}" data-iact="${k}"><span>${lbl}</span><span class="sb-count">${cnt}</span></button>`;
                })
                .join("")}
            </div>
          </div>
          <div class="sb-section">
            <div class="sb-section-title"><span>⏰ 按缓急等级筛选</span></div>
            <div class="sb-facet-list">
              <button class="sb-facet-btn ${state.intUrgency === "all" ? "active" : ""}" data-iurg="all"><span>全部缓急等级</span><span class="sb-count">${activePool.length}</span></button>
              <button class="sb-facet-btn ${state.intUrgency === "urgent" ? "active" : ""}" data-iurg="urgent"><span>⚠️ 急报 / 禁拖延事项</span><span class="sb-count">${activePool.filter((c) => !c.can_defer_safely).length}</span></button>
              <button class="sb-facet-btn ${state.intUrgency === "deferrable" ? "active" : ""}" data-iurg="deferrable"><span>✅ 可安全暂缓至死线前</span><span class="sb-count">${activePool.filter((c) => c.can_defer_safely).length}</span></button>
            </div>
          </div>
          <div class="sb-section">
            <div class="sb-section-title"><span>🧩 按本体 / DLC 筛选</span></div>
            <div class="sb-tag-wrap">
              ${[["all", "全部"], ["0", "本篇"], ["1", "DLC1"], ["2", "DLC2"], ["3", "DLC3"], ["4", "DLC4"]]
                .map(([k, lbl]) => `<button class="sb-tag-pill ${state.intDlc === k ? "active" : ""}" data-idlc="${k}">${lbl}</button>`)
                .join("")}
            </div>
          </div>
        </div>
      `;

      bodyHtml = `
        <div class="card card-gold" style="padding:13px 18px">
          <h2 class="card-title" style="font-size:17.5px">异步舰桥来讯与亚空间跃迁事件触发器卡组（匹配 ${cards.length} 张）</h2>
          <div style="color:var(--text-sec);font-size:13px;margin-top:3px">
            舰桥汇报、甲板危机与同伴委托由<strong>特定旗标、背包信物（如序章小碎片 <code>i2939</code>）或星图跃迁距离</strong>异步唤醒。接报时速查<strong>能否暂缓</strong>与<strong>失效死线</strong>，点击右下角可直入对应独立区域枢纽。
          </div>
        </div>
        <div class="grid-2">
          ${cards
            .map(
              (c) => `
                <div class="card ${c.can_defer_safely ? "" : "card-danger"}" style="margin:0">
                  <div style="display:flex;justify-content:space-between;gap:6px;flex-wrap:wrap;margin-bottom:6px">
                    <div style="display:flex;gap:5px;flex-wrap:wrap">
                      <span class="badge badge-gold">第 ${c.act} 章</span>
                      <span class="badge ${c.dlc_id ? "badge-purple" : "badge-dim"}">${esc(c.dlc_name)}</span>
                      ${c.max_area_cr ? `<span class="badge badge-red">最高 CR ${c.max_area_cr}</span>` : ""}
                    </div>
                    <span class="badge ${c.can_defer_safely ? "badge-green" : "badge-red"}">
                      ${c.can_defer_safely ? "✅ 可暂缓（死线前办妥）" : "⚠️ 优先响应 / 禁错选"}
                    </span>
                  </div>
                  <h3 class="card-title" style="font-size:16px">${esc(c.title_zh)}</h3>
                  <div style="font-size:13px;color:#8ad2fc;margin-top:6px"><strong>📡 触发时机：</strong>${esc(c.trigger_condition_zh)}</div>
                  <div style="font-size:13px;color:var(--text-sec);margin-top:4px"><strong>💡 处置建议：</strong>${esc(c.defer_advice_zh)}</div>
                  <div style="font-size:12.5px;color:#ffadad;margin-top:4px">
                    <strong>⏰ 最晚死线：</strong>${esc(c.cutoff_deadline_zh)}
                    ${c.cutoff_step_id ? `<span class="entity-chip" style="font-size:11px;padding:0 5px" onclick="RTApp.goStep('${esc(c.cutoff_step_id)}')">${esc(c.cutoff_step_id)}</span>` : ""}
                  </div>
                  <div style="margin-top:8px;padding-top:6px;border-top:1px solid var(--border-subtle);display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
                    <div>
                      ${(c.step_ids || []).slice(0, 5).map((sid) => `<span class="entity-chip" onclick="RTApp.goStep('${esc(sid)}')">${esc(sid)} ${esc((STEP_BY_ID.get(sid) || {}).title_zh || "")}</span>`).join("")}
                      ${(c.step_ids || []).length > 5 ? `<span class="badge badge-dim">+${(c.step_ids || []).length - 5}步</span>` : ""}
                    </div>
                    ${c.hub_id && HUB_BY_ID.has(c.hub_id) ? `<button class="btn-action" onclick="RTApp.openHub('${esc(c.hub_id)}', '${esc((c.step_ids || [])[0] || "")}')">进入所属区域枢纽 ↗</button>` : ""}
                  </div>
                </div>
              `
            )
            .join("")}
        </div>
      `;
    }

    // -----------------------------------------------------------------------
    // MODE 3: REGIONAL SPATIAL GUIDE + LEFT-TEXT / RIGHT-STICKY-MAP SPLIT VIEW
    // -----------------------------------------------------------------------
    else if (state.wtMode === "steps") {
      const curStepObj = STEP_BY_ID.get(state.currentStepId) || Walkthrough.steps[0];
      if (state.wtHub !== "all" && !HUB_BY_ID.has(state.wtHub)) {
        state.wtHub = curStepObj.hub_id || "all";
      }

      const filteredSteps = (Walkthrough.steps || []).filter((s) => {
        if (state.wtHub !== "all" && s.hub_id !== state.wtHub) return false;
        if (state.wtVol !== "all" && String(s.volume) !== state.wtVol) return false;
        if (state.wtDlc !== "all" && String(s.dlc_id) !== state.wtDlc) return false;
        if (state.wtOnlyCombat && (!s.combat_waves || !s.combat_waves.length)) return false;
        if (state.wtOnlyDespawnLoot && !s.has_despawn_risk_loot) return false;
        const elig = evalStepEligibility(s);
        if (branchState.hideExcludedSteps && elig.status === "excluded") return false;
        if (state.wtFilter) {
          const q = state.wtFilter.toLowerCase();
          const hay = `${s.step_id} ${s.title_zh} ${s.location_zh} ${s.body_zh}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });

      // Group sidebar step items cleanly by compiled causal sub-arc (`sub_arc_title_zh || location_zh || map_title_zh`)!
      const totalStepCnt = (Walkthrough.steps || []).length;
      let lastLoc = "";
      const getGroupHeader = (s) =>
        state.wtHub !== "all"
          ? (s.sub_arc_title_zh || s.location_zh || s.map_title_zh || "当前阶段")
          : (s.location_zh || s.map_title_zh || "当前区域");
      const distinctLocs = new Set(filteredSteps.map(getGroupHeader)).size;
      const stepNavHtml = filteredSteps
        .map((s) => {
          const locName = getGroupHeader(s);
          let headerHtml = "";
          if (distinctLocs > 1 && locName !== lastLoc) {
            lastLoc = locName;
            headerHtml = `<div class="sb-loc-header"><span>📍 ${esc(locName)}</span></div>`;
          }
          const isAct = s.step_id === state.currentStepId;
          const isDone = doneSteps.has(s.step_id);
          const elig = evalStepEligibility(s);
          return (
            headerHtml +
            `<div class="step-nav-item ${isAct ? "active" : ""} ${isDone ? "done" : ""}" style="${elig.status === "excluded" ? "opacity:0.45" : ""}" data-sid="${esc(s.step_id)}">
              <input type="checkbox" class="step-check" ${isDone ? "checked" : ""} onclick="RTApp.toggleStepDone('${esc(s.step_id)}', event)">
              <div class="step-nav-body">
                <div class="step-nav-meta">
                  <span style="font-family:var(--font-mono);color:var(--gold-muted)">${esc(s.step_id)}</span>
                  ${distinctLocs <= 1 ? `<span>${esc(s.location_zh || s.map_title_zh)}</span>` : ""}
                  ${s.combat_waves && s.combat_waves.length ? `<span style="color:#ff8e8e">⚔${s.combat_waves.length}</span>` : ""}
                  ${s.dynamic_shortcut_note_zh || s.is_compiler_synthesized ? `<span style="color:#38f8c2" title="含动态地形吊桥/升降捷径">🌉捷径</span>` : ""}
                  ${s.capability_lookahead_notes && s.capability_lookahead_notes.length ? `<span style="color:#cfb2ff" title="含能力前瞻分流提示">🔮前瞻</span>` : ""}
                  ${s.has_despawn_risk_loot ? `<span style="color:#ffb057" title="含过场/离场后永久消失物资">⚠️限时物</span>` : ""}
                  ${s.spatial_resolution ? `<span style="color:#8ad2fc" title="含多入口/高低差空间状态机">🧭多入口</span>` : ""}
                  ${elig.status === "matched" ? `<span style="color:#72e5ab">✓本周目</span>` : elig.status === "excluded" ? `<span>异线</span>` : ""}
                </div>
                <div class="step-nav-title">${esc(s.title_zh)}</div>
              </div>
            </div>`
          );
        })
        .join("");

      sidebar.innerHTML = `
        <div class="sidebar-controls">
          <div style="display:flex;justify-content:space-between;align-items:center">
            <strong style="font-size:12px;color:var(--gold-bright)">当前区域枢纽导航</strong>
            <button class="map-ctrl-btn" style="padding:2px 7px;font-size:11.5px" onclick="RTApp.backToTopology()">← 返回${hubTotal}枢纽图</button>
          </div>
          <select id="wtHubSel">
            <option value="all" ${state.wtHub === "all" ? "selected" : ""}>🌐 跨枢纽全库检索（全部 ${totalStepCnt} 步）</option>
            ${(Walkthrough.campaignHubs || [])
              .map(
                (h) => `<option value="${esc(h.hub_id)}" ${state.wtHub === h.hub_id ? "selected" : ""}>
                  [第${h.act}章] ${esc(h.title_zh)} (${h.step_count}步)
                </option>`
              )
              .join("")}
          </select>
          <div style="display:flex;gap:10px;flex-wrap:wrap;font-size:12px;color:var(--text-sec)">
            <label style="display:flex;align-items:center;gap:4px;cursor:pointer">
              <input type="checkbox" id="wtCombatChk" ${state.wtOnlyCombat ? "checked" : ""}>仅战斗
            </label>
            <label style="display:flex;align-items:center;gap:4px;cursor:pointer">
              <input type="checkbox" id="wtDespawnChk" ${state.wtOnlyDespawnLoot ? "checked" : ""}>⚠️仅限时撤下物
            </label>
          </div>
          <input type="text" id="wtSearchInp" placeholder="筛选步骤号 / 子阶段 / 关键词..." value="${esc(state.wtFilter)}">
          <div style="font-size:11.5px;color:var(--text-dim);display:flex;justify-content:space-between">
            <span>当前列表 ${filteredSteps.length} 步</span>
            <span>已完成 ${doneSteps.size} / ${totalStepCnt}</span>
          </div>
        </div>
        <div class="sidebar-list" id="wtStepList">${stepNavHtml}</div>
      `;

      document.getElementById("wtHubSel").onchange = (e) => {
        state.wtHub = e.target.value;
        if (state.wtHub !== "all") {
          const hSteps = STEPS_BY_HUB.get(state.wtHub) || [];
          if (hSteps.length && !hSteps.some((x) => x.step_id === state.currentStepId)) {
            state.currentStepId = hSteps[0].step_id;
          }
        }
        renderAll();
      };
      document.getElementById("wtCombatChk").onchange = (e) => { state.wtOnlyCombat = e.target.checked; renderAll(); };
      document.getElementById("wtDespawnChk").onchange = (e) => { state.wtOnlyDespawnLoot = e.target.checked; renderAll(); };
      document.getElementById("wtSearchInp").oninput = (e) => { state.wtFilter = e.target.value; renderAll(); };
      sidebar.querySelectorAll(".step-nav-item").forEach((el) => {
        el.addEventListener("click", () => {
          state.currentStepId = el.getAttribute("data-sid");
          renderAll();
        });
      });

      const st = STEP_BY_ID.get(state.currentStepId) || filteredSteps[0] || Walkthrough.steps[0];
      const hubObj = HUB_BY_ID.get(st.hub_id);
      const hubSteps = hubObj ? STEPS_BY_HUB.get(hubObj.hub_id) || [] : Walkthrough.steps;
      const idxInHub = hubSteps.findIndex((x) => x.step_id === st.step_id);
      const prevInHub = idxInHub > 0 ? hubSteps[idxInHub - 1] : null;
      const nextInHub = idxInHub >= 0 && idxInHub + 1 < hubSteps.length ? hubSteps[idxInHub + 1] : null;
      const stepElig = evalStepEligibility(st);
      const useSplit = state.wtSplitMap && hasStepVisualMap(st);

      const branchEligibilityBanner =
        stepElig.status === "excluded"
          ? `<div class="card card-danger" style="padding:10px 14px;margin-bottom:12px;font-size:13px">
              <strong>🔀 异线互斥提示：</strong>本步骤属于另一条分支路线（${stepElig.reasons.map(esc).join("；")}），在你当前登记的周目状态下不会触发，仅供对照参考。
            </div>`
          : stepElig.status === "matched"
          ? `<div class="card" style="padding:9px 14px;margin-bottom:12px;border-color:var(--emerald);background:var(--emerald-bg);font-size:13px">
              <strong style="color:#82f5bb">✓ 当前周目分支已激活：</strong>满足已选前置（${stepElig.reasons.map(esc).join("；")}）。
            </div>`
          : Object.keys(st.requires || {}).length
          ? `<div class="card" style="padding:9px 14px;margin-bottom:12px;border-color:var(--purple);background:var(--purple-bg);font-size:13px">
              <strong style="color:#cfb2ff">🔀 条件分支节点：</strong>本步仅在满足 ${esc(formatDecisionPathZh(st.requires))} 时进入。
            </div>`
          : "";

      const sr = st.spatial_resolution;
      const spatialCardHtml = sr
        ? `<div class="card" style="border-color:var(--cyan);background:rgba(82,172,224,0.09)">
            <div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:6px">
              <strong style="color:#8fd6ff;font-size:14.5px">🧭 空间拓扑与多入口 / 高低差触发边界（E19 实证）</strong>
              <span class="badge badge-cyan">门禁/感应区 ${sr.scene_gate_and_zone_object_count} 处</span>
            </div>
            <div style="font-size:14px;line-height:1.75">${esc(sr.player_spatial_guide_zh)}</div>
            ${(sr.e19_verified_objects || []).length ? `
              <details style="margin-top:8px;font-size:12px">
                <summary style="cursor:pointer;color:var(--text-dim)">展开底层 Unity 场景对象坐标与触发链（${sr.e19_verified_objects.length} 处实例）</summary>
                <div class="grid-2" style="margin-top:8px">
                  ${sr.e19_verified_objects
                    .map(
                      (o) => `<div style="padding:7px 10px;background:var(--bg-deep);border:1px solid var(--border-subtle);border-radius:5px">
                        <div><strong style="color:var(--gold-bright)">E19#${o.e19_node_id}</strong> <code>${esc(o.name)}</code> <span class="badge badge-dim">${o.initial_active ? "初始启用" : "初始隐藏"}</span></div>
                        ${o.coords_xyh && o.coords_xyh.length ? `<div style="font-family:var(--font-mono);color:var(--text-dim);margin-top:2px">坐标 (${o.coords_xyh.join(", ")})</div>` : ""}
                        ${o.triggered_actions && o.triggered_actions.length ? `<div style="color:#72e5ab;margin-top:2px">触发：${o.triggered_actions.slice(0, 3).map(esc).join("；")}</div>` : ""}
                      </div>`
                    )
                    .join("")}
                </div>
              </details>
            ` : ""}
          </div>`
        : "";

      const notableLoots = st.notable_loot_audits || [];
      const notableLootHtml = notableLoots.length
        ? `<div class="card ${st.has_despawn_risk_loot ? "card-danger" : "card-gold"}">
            <strong style="color:${st.has_despawn_risk_loot ? "#ffadad" : "var(--gold-bright)"};font-size:14.5px">
              🎁 重点物资拾取时机与冒险/核心必过检定门槛（${notableLoots.length} 处）
            </strong>
            <div style="display:flex;flex-direction:column;gap:8px;margin-top:8px">
              ${notableLoots
                .map(
                  (nl) => `<div style="padding:9px 11px;background:var(--bg-deep);border:1px solid ${nl.has_despawn_off_action ? "var(--crimson)" : "var(--border-subtle)"};border-radius:6px;font-size:13px">
                    <div style="display:flex;justify-content:space-between;gap:6px;flex-wrap:wrap;margin-bottom:4px">
                      <span class="badge ${nl.has_despawn_off_action ? "badge-red" : "badge-gold"}">${esc(nl.timing_badge_zh)}</span>
                      <span class="badge badge-dim">点位 ${esc(nl.map_pin)} · ${esc(nl.interaction_mode_zh)}</span>
                    </div>
                    <div>
                      ${(nl.notable_items_zh || []).map((nm, ix) => {
                        const g = (nl.notable_item_guids || [])[ix];
                        return g
                          ? `<span class="entity-chip" onclick="RTApp.openItem('${esc(g)}')">🎁 ${esc(nm)}</span>`
                          : `<strong style="color:var(--gold-bright)">${esc(nm)}</strong>`;
                      }).join(" ")}
                    </div>
                    ${nl.walk_hint_zh ? `<div style="color:var(--text-sec);margin-top:3px">走法：${esc(nl.walk_hint_zh)}</div>` : ""}
                    ${(nl.core_check_benchmarks || []).length ? `<div style="color:#8ad2fc;margin-top:4px">🎲 冒险/核心(+20) 100%必过面板：${nl.core_check_benchmarks.map((ck) => `<strong>${esc(ck.skill_zh)} ≥ ${ck.core_100pct_panel_target}</strong>${ck.once_only ? " (单次)" : ""}`).join("；")}</div>` : ""}
                  </div>`
                )
                .join("")}
            </div>
          </div>`
        : "";

      const inlineDecKeys = Array.from(new Set([...(st.anchored_decisions || []), ...(st.decisions_defined || [])]));
      const inlineDecHtml = inlineDecKeys
        .map((dk) => DECISION_BY_KEY.get(dk))
        .filter(Boolean)
        .map((d) => renderDecisionCardHtml(d, true))
        .join("");

      const locksHtml = (st.long_range_locks || [])
        .map(
          (lk) => `
            <div class="card card-danger" style="padding:11px 14px">
              <div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap">
                <strong style="color:#ff9b9b">${esc(lk.title_zh)}</strong>
                <span class="badge badge-red">最后挽回：${esc(lk.deadline_zh)}</span>
              </div>
              <div style="margin-top:5px;font-size:13.5px">${esc(lk.warning_zh)}</div>
            </div>
          `
        )
        .join("");

      const dynamicShortcutHtml = st.dynamic_shortcut_note_zh
        ? `<div class="card" style="padding:10px 14px;margin-bottom:12px;border-color:#38f8c2;background:rgba(56,248,194,0.09);font-size:13.5px">
            <strong style="color:#38f8c2">公理五 · 动态地形捷径（G(S_t) 实证）：</strong>${esc(st.dynamic_shortcut_note_zh)}
          </div>`
        : "";

      const interleavedBannerHtml = st.interleaved_flow_note_zh
        ? `<div class="card" style="padding:10px 14px;margin-bottom:12px;border-color:var(--cyan);background:rgba(82,172,224,0.09);font-size:13px">
            <strong style="color:#8ad2fc">${esc(st.interleaved_flow_note_zh)}</strong>
          </div>`
        : "";

      const lookaheadBannerHtml = (st.capability_lookahead_notes || []).length
        ? `<div class="card" style="padding:10px 14px;margin-bottom:12px;border-color:var(--purple);background:var(--purple-bg);font-size:13.5px">
            <strong style="color:#cfb2ff">🔮 公理四 · 同图队友能力与资源前瞻分流：</strong>
            ${st.capability_lookahead_notes.map((n) => `<div style="margin-top:4px">📍 点位 #${n.point_no}：${esc(n.note_zh)}</div>`).join("")}
          </div>`
        : "";

      const xorInfo = st.xor_branch_info;
      const xorBannerHtml = xorInfo
        ? `<div class="card" style="padding:9px 14px;margin-bottom:12px;border-color:var(--gold-muted);background:rgba(230,189,104,0.08);font-size:13px">
            <strong style="color:var(--gold-bright)">⚖️ 互斥分支树（${esc(xorInfo.group_title_zh)}）：</strong>当前为「${esc(xorInfo.branch_label_zh)}」
            ${(xorInfo.sibling_step_ids || []).length ? ` · 对照异线步骤：${xorInfo.sibling_step_ids.map((sib) => `<span class="entity-chip" onclick="RTApp.goStep('${esc(sib)}')">${esc(sib)} ${esc((STEP_BY_ID.get(sib) || {}).title_zh || "")}</span>`).join(" ")}` : ""}
          </div>`
        : "";

      const crossVolPair = st.cross_volume_pair;
      const crossVolHtml = crossVolPair
        ? `<div style="margin-top:6px;font-size:12.5px;color:#8ad2fc">🔗 <strong>跨卷同源关联：</strong>${esc(crossVolPair.note_zh)} → <span class="entity-chip" onclick="RTApp.goStep('${esc(crossVolPair.peer_step_id)}')">${esc(crossVolPair.peer_step_id)}</span></div>`
        : "";

      const formatPhaseRefsChip = (pRefs, isCargoSweep) => {
        if (!Array.isArray(pRefs) || !pRefs.length) return "";
        const isContig = pRefs.length >= 2 && pRefs.every((v, idx) => idx === 0 || v === pRefs[idx - 1] + 1);
        if (isCargoSweep) {
          const txt = isContig ? `#${pRefs[0]}～#${pRefs[pRefs.length - 1]}` : pRefs.map((n) => `#${n}`).join("、");
          return `<span class="badge badge-dim" style="color:var(--gold-bright);border-color:var(--border-gold)">📦 点位 ${txt}</span>`;
        }
        const txt = pRefs.map((n) => `#${n}`).join(" → ");
        return `<span class="badge badge-cyan">📍 点位 ${txt}</span>`;
      };

      const curHlSet = new Set(
        state.mapHighlightPinIdxs && state.mapHighlightPinIdxs.length ? state.mapHighlightPinIdxs : [state.mapPointIdx]
      );
      const phasesHtml = (st.phases || []).length
        ? `<div class="card">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px">
              <strong style="color:var(--gold-bright);font-size:14.5px">⚡ 行动步骤与地图点位对应关系（共 ${st.phases.length} 步 · 点击高亮对应地图点位）</strong>
              <span class="badge ${st.phases[0].phase_origin === "a45_verified" ? "badge-green" : "badge-cyan"}">
                ${st.phases[0].phase_origin === "a45_verified" ? "A45 存档实证阶段" : "五公理空间因果编译阶段"}
              </span>
            </div>
            ${st.phases
              .map((ph) => {
                const isBattle = ph.action_code === "b";
                const pRefs = ph.point_refs || [];
                const pIdxs0 = pRefs.map((n) => Math.max(0, Number(n) - 1));
                const isCargoSweep =
                  ph.phase_origin === "compiler_cargo_sweep" ||
                  (pIdxs0.length > 0 && pIdxs0.every((ix) => st.points && st.points[ix] && st.points[ix].point_tier === "cargo_minor"));
                const isPhaseHl = !isBattle && pIdxs0.length > 0 && pIdxs0.every((ix) => curHlSet.has(ix)) && pIdxs0.length === curHlSet.size;
                const clickAttr = isBattle && ph.wave_refs && ph.wave_refs.length
                  ? `style="cursor:pointer" onclick="RTApp.selectMapWave(${Math.max(0, ph.wave_refs[0] - 1)})"`
                  : !isBattle && pIdxs0.length
                  ? `style="cursor:pointer" onclick="RTApp.selectMapPhasePins([${pIdxs0.join(",")}], false)"`
                  : "";
                const wObjsRef = isBattle && ph.wave_refs && ph.wave_refs.length
                  ? ph.wave_refs.map((wn) => (st.combat_waves || []).find((x) => Number(x.wave_no) === Number(wn)) || (st.combat_waves || [])[Math.max(0, Number(wn) - 1)]).filter(Boolean)
                  : [];
                const targetChipHtml = wObjsRef.length === 1
                  ? `<span class="badge badge-red">⚔ ${esc(wObjsRef[0].semantic_role_zh || "迎战")} · ${esc(wObjsRef[0].title_zh)} (${wObjsRef[0].total_headcount}人)</span>`
                  : wObjsRef.length > 1
                  ? `<span class="badge badge-red">⚔ 参战敌群 (${wObjsRef.reduce((s, x) => s + Number(x.total_headcount || 0), 0)}人)</span>`
                  : formatPhaseRefsChip(pRefs, isCargoSweep);
                return `
                  <div class="phase-row ${isBattle ? "phase-battle" : ""} ${isPhaseHl ? "phase-active" : ""}" ${clickAttr}>
                    <span class="phase-no">步骤 ${ph.phase_no}</span>
                    <span class="badge ${isBattle ? "badge-red" : "badge-gold"}">${esc(ph.relation_name)}</span>
                    ${targetChipHtml}
                    <div style="flex:1">
                      <div>${esc(ph.instruction_zh)}</div>
                      ${ph.compiler_note_zh ? `<div style="font-size:12px;color:#82f5bb;margin-top:2px">${esc(ph.compiler_note_zh)}</div>` : ""}
                    </div>
                  </div>
                `;
              })
              .join("")}
          </div>`
        : "";

      const allLoot = [];
      (st.points || []).forEach((pt) => {
        (pt.loot || []).forEach((lt) => allLoot.push({ pt, lt }));
      });
      const lootHtml = allLoot.length
        ? `<details class="card" ${allLoot.length <= 6 ? "open" : ""}>
             <summary style="cursor:pointer;font-weight:700;color:var(--gold-bright)">🎁 本步现场全部战利品与容器核对（${allLoot.length} 项）</summary>
             <div class="grid-3" style="margin-top:10px">
               ${allLoot
                 .map(
                   ({ pt, lt }) => `
                     <div style="padding:8px 10px;background:var(--bg-deep);border:1px solid var(--border-subtle);border-radius:6px">
                       <div style="font-size:11.5px;color:var(--text-dim);margin-bottom:3px">
                         #${pt.point_no} ${esc(pt.label_zh)}
                         ${pt.not_in_combat_required ? `<span class="badge badge-cyan">需脱战</span>` : ""}
                       </div>
                       <span class="entity-chip" onclick="RTApp.openItem('${esc(lt.item_guid)}')">🎁 ${esc(lt.name_zh)} ×${lt.count}</span>
                     </div>
                   `
                 )
                 .join("")}
             </div>
           </details>`
        : "";

      const wavesHtml = (st.combat_waves || []).length
        ? `<div class="card" style="border-color:rgba(207,70,70,0.5)">
            <strong style="color:#ff9b9b;font-size:14.5px;display:block;margin-bottom:8px">⚔ 现场参战敌群与战术分组（${st.combat_waves.length} 组 · 1.0x 核心满额属性）</strong>
            ${st.combat_waves
              .map((wv, wIdx) => {
                const roleLabel = wv.semantic_role_zh || (
                  wv.phase_type === "side" ? "在场友军" :
                  wv.phase_type === "objective" ? "关键目标" :
                  ["later", "next", "rise"].includes(wv.phase_type) ? "后续增援" :
                  wv.phase_type === "start" ? (st.combat_waves.length > 1 ? "开场主力" : "驻守敌群") :
                  (st.combat_waves.length === 1 ? "必经拦路" : "分路/条件敌群")
                );
                const isFriendly = wv.phase_type === "side" || wv.phase_type === "objective";
                const unitChips = (wv.units || [])
                  .map((u) => {
                    const uRec = (Combat.units || {})[String(u.unit_id)];
                    const uName = u.name_zh || (uRec ? uRec.name : `单位#${u.unit_id}`);
                    const hp = uRec && uRec.profile ? uRec.profile.hp : "?";
                    const rk = uRec && uRec.profile ? uRec.profile.rank_zh : "";
                    const isBoss = BOSS_BY_UID.has(Number(u.unit_id));
                    return `<span class="entity-chip" style="${isBoss ? "border-color:var(--crimson);color:#ffa3a3" : ""}" onclick="RTApp.openUnit(${u.unit_id})">
                      ${isBoss ? "👑 " : ""}${esc(uName)} ×${u.count} <small>(${hp}HP${rk ? "·" + esc(rk) : ""})</small>
                    </span>`;
                  })
                  .join("");
                return `
                  <div style="padding:9px 11px;background:var(--bg-deep);border-left:3px solid ${isFriendly ? "var(--cyan)" : "var(--crimson)"};border-radius:0 6px 6px 0;margin-bottom:8px">
                    <div style="display:flex;justify-content:space-between;gap:6px;flex-wrap:wrap;margin-bottom:4px">
                      <strong style="color:${isFriendly ? "#8ad2fc" : "#ffadad"};font-size:13.5px;cursor:pointer" onclick="RTApp.selectMapWave(${wIdx})">${esc(wv.title_zh)}（${wv.total_headcount}人 · 点此地图高亮）</strong>
                      <div style="display:flex;gap:4px">
                        <span class="badge ${isFriendly ? "badge-cyan" : "badge-red"}">${esc(roleLabel)}</span>
                        ${wv.route_gate ? `<span class="badge badge-purple">${esc(wv.route_gate)}</span>` : ""}
                      </div>
                    </div>
                    ${wv.tactical_hint ? `<div style="color:var(--gold-bright);font-size:12.5px;margin-bottom:6px">💡 ${esc(wv.tactical_hint)}</div>` : ""}
                    <div>${unitChips}</div>
                  </div>
                `;
              })
              .join("")}
          </div>`
        : "";

      const extraTipsHtml = [
        st.window_hint_zh ? `<div style="padding:7px 11px;background:var(--crimson-bg);border-left:3px solid var(--crimson);margin-top:8px;font-size:13.5px">⏰ <strong>时间窗边界：</strong>${esc(st.window_hint_zh)}</div>` : "",
        st.skill_tests_summary_zh ? `<div style="padding:7px 11px;background:var(--cyan-bg);border-left:3px solid var(--cyan);margin-top:8px;font-size:13.5px">🎲 <strong>本步技能检定：</strong>${esc(st.skill_tests_summary_zh)}</div>` : "",
        st.tip_zh && st.tip_zh !== st.body_zh ? `<div style="padding:7px 11px;background:rgba(63,179,123,0.12);border-left:3px solid var(--emerald);margin-top:8px;font-size:13.5px">💡 <strong>搜查与战术补充：</strong>${esc(st.tip_zh)}</div>` : "",
        st.advice_zh ? `<div style="padding:7px 11px;background:rgba(230,189,104,0.12);border-left:3px solid var(--gold-bright);margin-top:8px;font-size:13.5px">📌 <strong>路线建议：</strong>${esc(st.advice_zh)}</div>` : "",
        st.consequence_zh ? `<div style="padding:7px 11px;background:var(--purple-bg);border-left:3px solid var(--purple);margin-top:8px;font-size:13.5px">🔮 <strong>后续影响：</strong>${esc(st.consequence_zh)}</div>` : "",
      ].join("");

      const puzzlesHtml = (st.puzzles || []).length
        ? st.puzzles
            .map(
              (pz) => `
                <div class="card card-gold">
                  <strong style="color:var(--gold-bright)">🧩 机关解谜：${esc(pz[0])}</strong>
                  <ol style="margin:6px 0;padding-left:20px;font-size:13.5px">${(pz[1] || []).map((line) => `<li>${esc(line)}</li>`).join("")}</ol>
                  ${pz[2] ? `<div style="color:#72e5ab;font-size:13px"><strong>解开结果：</strong>${esc(pz[2])}</div>` : ""}
                </div>
              `
            )
            .join("")
        : "";

      const stepDlgsHtml = (st.dialogues || []).length
        ? `<details class="card" ${st.dialogues.length <= 2 ? "open" : ""}>
             <summary style="cursor:pointer;font-weight:700;color:#8ad2fc">💬 本步关键对话选项与脚本后果（共 ${st.dialogues.length} 组）</summary>
             <div style="margin-top:10px">
               ${st.dialogues
                 .map((dItem) => {
                   if (Array.isArray(dItem) && typeof dItem[0] === "string" && Array.isArray(dItem[2])) {
                     return `<div style="padding:8px 10px;background:var(--bg-deep);border:1px solid var(--border-subtle);border-radius:6px;margin-bottom:6px;font-size:13px">
                       <strong style="color:var(--gold-bright)">${esc(dItem[0])} · ${esc(dItem[1])}</strong>
                       <div style="margin-top:4px">${dItem[2].map((l) => `<div>› ${esc(l)}</div>`).join("")}</div>
                       ${dItem[3] ? `<div style="color:#72e5ab;margin-top:3px">→ ${esc(dItem[3])}</div>` : ""}
                     </div>`;
                   }
                   if (Array.isArray(dItem) && Array.isArray(dItem[1])) {
                     const [cue, rows] = dItem;
                     return `<div style="padding:8px 10px;background:var(--bg-deep);border:1px solid var(--border-subtle);border-radius:6px;margin-bottom:8px;font-size:13px">
                       ${cue ? `<div style="color:var(--text-sec);margin-bottom:6px;font-style:italic">「${esc(cue.slice(0, 120))}」</div>` : ""}
                       ${rows
                         .slice(0, 8)
                         .map(
                           (r) => `<div style="padding:4px 0;border-top:1px dashed var(--border-subtle)">
                             <div><strong style="color:${r[4] ? "var(--gold-bright)" : "var(--text-main)"}">› ${esc(r[0])}</strong> ${r[2] ? `<span class="badge badge-purple">${esc(r[2])}</span>` : ""}</div>
                             ${(r[3] || []).length ? `<div style="color:#72e5ab;font-size:12.5px;margin-top:2px">→ ${r[3].map(esc).join("；")}</div>` : ""}
                           </div>`
                         )
                         .join("")}
                     </div>`;
                   }
                   return "";
                 })
                 .join("")}
             </div>
           </details>`
        : "";

      const macroLinksHtml = (st.macro_guide_refs || []).length
        ? `<div class="card" style="padding:9px 12px;font-size:12.5px">
            <span style="color:var(--text-sec)">📖 关联章节宏观对话导读：</span>
            ${st.macro_guide_refs.map((m) => `<span class="entity-chip" onclick="RTApp.goMacroPage(${m.page_id})">${esc(m.chapter_zh)} · ${esc(m.title_zh)}</span>`).join("")}
          </div>`
        : "";

      bodyHtml = `
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:12px;padding:8px 13px;background:var(--bg-panel);border:1px solid var(--border-subtle);border-radius:6px;font-size:13px">
          <div>
            <span style="color:var(--gold-bright);cursor:pointer;font-weight:600" onclick="RTApp.backToTopology()">🗺 五章拓扑图</span>
            <span style="color:var(--text-dim);margin:0 6px">/</span>
            <span>${esc(hubObj ? hubObj.title_zh : st.section_title_zh)}</span>
            ${idxInHub >= 0 ? `<span class="badge badge-dim" style="margin-left:6px">节点 ${idxInHub + 1} / ${hubSteps.length}</span>` : ""}
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            ${hasStepVisualMap(st) ? `<button class="map-ctrl-btn ${state.wtSplitMap ? "active" : ""}" onclick="RTApp.toggleSplitMap()" title="宽屏下将战术地图固定在右侧并排对照">${state.wtSplitMap ? "🗔 左文右图对照" : "▤ 上下单栏宽幅"}</button>` : ""}
            ${prevInHub ? `<button class="map-ctrl-btn" onclick="RTApp.goStep('${esc(prevInHub.step_id)}')">← 上一处 (${esc(prevInHub.step_id)})</button>` : ""}
            ${nextInHub ? `<button class="map-ctrl-btn" onclick="RTApp.goStep('${esc(nextInHub.step_id)}')">下一处 (${esc(nextInHub.step_id)}) →</button>` : `<button class="map-ctrl-btn active" onclick="RTApp.backToTopology()">✓ 本枢纽完成 · 返回拓扑图</button>`}
          </div>
        </div>

        ${branchEligibilityBanner}
        ${dynamicShortcutHtml}
        ${interleavedBannerHtml}
        ${lookaheadBannerHtml}
        ${xorBannerHtml}

        <div class="step-split-layout ${useSplit ? "" : "single-stack"}">
          <div class="step-reading-col">
            <div class="card card-gold">
              <div class="card-header">
                <div>
                  <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px">
                    <span class="badge badge-gold">${esc(st.step_id)}</span>
                    <span class="badge badge-dim">${esc(st.dlc_name)}</span>
                    <span class="badge badge-cyan">${esc(st.location_zh || st.map_title_zh)}</span>
                    ${st.sub_arc_title_zh ? `<span class="badge badge-purple">子阶段：${esc(st.sub_arc_title_zh)}</span>` : ""}
                    <span class="badge badge-red">CR ${st.area_cr || (hubObj ? hubObj.cr_min : 1)} · 困难检定必过 ≥ ${st.core_hard_skill_target || 45}</span>
                    ${tierBadge(st.evidence_tier, Boolean(st.spatial_resolution))}
                  </div>
                  <h1 class="card-title" style="font-size:21px">${esc(st.title_zh)}</h1>
                  ${crossVolHtml}
                </div>
                <button class="btn-action" onclick="RTApp.toggleStepDone('${esc(st.step_id)}')">${doneSteps.has(st.step_id) ? "✓ 已完成本步" : "标记已完成"}</button>
              </div>
              ${st.lead_banner_zh ? `<div style="padding:8px 12px;background:rgba(230,189,104,0.14);border-left:3px solid var(--gold-bright);margin-bottom:10px;color:var(--gold-bright)">⚠️ ${esc(st.lead_banner_zh)}</div>` : ""}
              <div class="step-prose-measure">${renderStepBodyRich(st)}</div>
              ${extraTipsHtml}
            </div>

            ${notableLootHtml}
            ${spatialCardHtml}
            ${inlineDecHtml}
            ${locksHtml}
            ${phasesHtml}
            ${puzzlesHtml}
            ${!useSplit ? renderTacticalMapSection(st) + wavesHtml : ""}
            ${stepDlgsHtml}
            ${lootHtml}
            ${macroLinksHtml}
          </div>

          ${useSplit ? `
            <div class="step-map-col">
              ${renderTacticalMapSection(st)}
              ${wavesHtml}
            </div>
          ` : ""}
        </div>
      `;
    }

    // -----------------------------------------------------------------------
    // MODE 4: 91 DECISIONS MATRIX + 52 EXCLUSIVE ITEMS + 12 LOCKS (SIDEBAR FACETS)
    // -----------------------------------------------------------------------
    else if (state.wtMode === "decisions") {
      const allDecs = Walkthrough.decisions || [];
      const allEx = Walkthrough.exclusiveItems || [];
      const allLocks = Walkthrough.longRangeLocks || [];

      sidebar.innerHTML = `
        <div class="sidebar-controls">
          <input type="text" id="decSearchInp" placeholder="搜抉择标题 / 后果 / 孤品名..." value="${esc(state.decQuery)}">
        </div>
        <div class="sidebar-list">
          <div class="sb-section">
            <div class="sb-section-title"><span>⚖️ 抉择与互斥子表</span></div>
            <div class="sb-facet-list">
              <button class="sb-facet-btn ${state.decSub === "matrix" ? "active" : ""}" data-ds="matrix"><span>⚖️ 剧情抉择收益—代价矩阵</span><span class="sb-count">${allDecs.length}</span></button>
              <button class="sb-facet-btn ${state.decSub === "exclusives" ? "active" : ""}" data-ds="exclusives"><span>🎁 互斥孤品装备反向速查</span><span class="sb-count">${allEx.length}</span></button>
              <button class="sb-facet-btn ${state.decSub === "locks" ? "active" : ""}" data-ds="locks"><span>🔒 跨章不可逆封路死锁</span><span class="sb-count">${allLocks.length}</span></button>
            </div>
          </div>

          ${state.decSub === "matrix" ? `
            <div class="sb-section">
              <div class="sb-section-title"><span>📍 按章节筛选抉择</span></div>
              <div class="sb-facet-list">
                ${[["all", "全部章节"], ["0", "序章"], ["1", "第一章"], ["2", "第二章"], ["3", "第三章"], ["4", "第四章"], ["5", "第五章"]]
                  .map(([k, lbl]) => {
                    const cnt = allDecs.filter((d) => k === "all" || String(d.act) === k).length;
                    return `<button class="sb-facet-btn ${state.decAct === k ? "active" : ""}" data-dact="${k}"><span>${lbl}</span><span class="sb-count">${cnt}</span></button>`;
                  })
                  .join("")}
              </div>
              <label style="display:flex;align-items:center;gap:6px;font-size:12.5px;color:var(--text-sec);margin-top:10px;cursor:pointer">
                <input type="checkbox" id="decImpactChk" ${state.decOnlyItemImpact ? "checked" : ""}>仅看直接导致孤品互斥的抉择
              </label>
            </div>
          ` : state.decSub === "exclusives" ? `
            <div class="sb-section">
              <div class="sb-section-title"><span>🎯 按当前周目状态筛选</span></div>
              <div class="sb-facet-list">
                <button class="sb-facet-btn ${state.decExStatus === "all" ? "active" : ""}" data-dex="all"><span>全部互斥孤品</span><span class="sb-count">${allEx.length}</span></button>
                <button class="sb-facet-btn ${state.decExStatus === "locked_in" ? "active" : ""}" data-dex="locked_in"><span>✅ 已锁定可获取</span><span class="sb-count">${allEx.filter((x) => evalExclusiveItemStatus(x) === "locked_in").length}</span></button>
                <button class="sb-facet-btn ${state.decExStatus === "open" ? "active" : ""}" data-dex="open"><span>⚖️ 开放可争取</span><span class="sb-count">${allEx.filter((x) => evalExclusiveItemStatus(x) === "open").length}</span></button>
                <button class="sb-facet-btn ${state.decExStatus === "forfeited" ? "active" : ""}" data-dex="forfeited"><span>❌ 已选互斥路线放弃</span><span class="sb-count">${allEx.filter((x) => evalExclusiveItemStatus(x) === "forfeited").length}</span></button>
              </div>
            </div>
          ` : ""}
        </div>
      `;

      const q = state.decQuery.trim().toLowerCase();
      if (state.decSub === "matrix") {
        const decs = allDecs.filter((d) => {
          if (state.decAct !== "all" && String(d.act) !== state.decAct) return false;
          if (state.decOnlyItemImpact) {
            const hasEx = (d.options || []).some((o) => (o.unlocks_exclusive_items || []).length || (o.forfeits_exclusive_items || []).length);
            if (!hasEx) return false;
          }
          if (q && !JSON.stringify(d).toLowerCase().includes(q)) return false;
          return true;
        });
        bodyHtml = `
          <div class="card card-gold" style="padding:12px 16px">
            <h2 class="card-title" style="font-size:17.5px">91 项剧情抉择「收益—代价」并列矩阵（当前匹配 ${decs.length} 项）</h2>
            <div style="font-size:13px;color:var(--text-sec)">默认并列对比全部分支；点击任一选项的「设为本周目选择」即可联动全站路线降噪与孤品得失核算。</div>
          </div>
          ${decs.map((d) => renderDecisionCardHtml(d, false)).join("")}
        `;
      } else if (state.decSub === "exclusives") {
        const rows = allEx.filter((ex) => {
          if (state.decExStatus !== "all" && evalExclusiveItemStatus(ex) !== state.decExStatus) return false;
          if (q && !(ex.name_zh + " " + ex.alias_code + " " + ex.category_zh).toLowerCase().includes(q)) return false;
          return true;
        });
        bodyHtml = `
          <div class="card card-gold" style="padding:12px 16px">
            <h2 class="card-title" style="font-size:17.5px">52 件受剧情抉择锁定的互斥孤品反向速查表（显示 ${rows.length} 件）</h2>
            <div style="font-size:13px;color:var(--text-sec)">围绕某件核心孤品构筑 BD 时，可提前核对它要求的前置抉择路径，避免在早中期对话中误选互斥分支。</div>
          </div>
          <table class="lv-table">
            <thead><tr><th>本周目状态</th><th>孤品装备（点击查词条详情）</th><th>类别 / 稀有度</th><th>必须满足的剧情抉择路径（满足任一即可）</th></tr></thead>
            <tbody>
              ${rows
                .map((ex) => {
                  const stCode = evalExclusiveItemStatus(ex);
                  const stBadge =
                    stCode === "locked_in"
                      ? `<span class="badge badge-green">✅ 已锁定可拿</span>`
                      : stCode === "forfeited"
                      ? `<span class="badge badge-red">❌ 已选互斥路线</span>`
                      : `<span class="badge badge-cyan">⚖️ 开放可争取</span>`;
                  return `<tr>
                    <td>${stBadge}</td>
                    <td><span class="entity-chip" onclick="RTApp.openItem('${esc(ex.item_guid || ex.alias_code)}')">${esc(ex.name_zh)} <small>(${esc(ex.alias_code)})</small></span></td>
                    <td>${esc(ex.category_zh)} · ${rarityBadge(ex.rarity_zh)}</td>
                    <td>${(ex.required_decision_paths || []).map((p) => `<div style="margin:2px 0"><span class="badge badge-purple">${esc(formatDecisionPathZh(p))}</span></div>`).join("")}</td>
                  </tr>`;
                })
                .join("")}
            </tbody>
          </table>
        `;
      } else {
        const lks = allLocks.filter((lk) => !q || (lk.title_zh + " " + lk.warning_zh).toLowerCase().includes(q));
        bodyHtml = `
          <div class="card card-gold" style="padding:12px 16px">
            <h2 class="card-title" style="font-size:17.5px">全流程 12 大跨章不可逆封路死锁总表（全部前置到最后仍可挽回的精确步骤）</h2>
          </div>
          ${lks
            .map(
              (lk) => `
                <div class="card card-danger">
                  <div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:6px">
                    <strong style="font-size:15.5px;color:#ffadad">第 ${lk.act} 章 · ${esc(lk.title_zh)}</strong>
                    <span class="badge badge-red">最后挽回点：${esc(lk.deadline_zh)}</span>
                  </div>
                  <div style="margin-bottom:8px">${esc(lk.warning_zh)}</div>
                  <div>
                    <span style="font-size:12px;color:var(--text-sec)">直达关键挽回步骤：</span>
                    ${(lk.anchor_steps || []).map((sid) => `<span class="entity-chip" onclick="RTApp.goStep('${esc(sid)}')">📍 ${esc(sid)} ${esc((STEP_BY_ID.get(sid) || {}).title_zh || "")}</span>`).join("")}
                  </div>
                </div>
              `
            )
            .join("")}
        `;
      }
    }

    // -----------------------------------------------------------------------
    // MODE 5: 67 CLEANED MACRO CHAPTER GUIDES & 293 BLUEPRINT QUEST CUTOFFS
    // -----------------------------------------------------------------------
    else if (state.wtMode === "macro") {
      const scopes = ["all", ...Array.from(new Set((Walkthrough.questCutoffs || []).map((q) => q.chapter_scope_zh)))];
      sidebar.innerHTML = `
        <div class="sidebar-controls">
          <div class="sb-facet-list">
            <button class="sb-facet-btn ${state.macroSub === "guides" ? "active" : ""}" data-ms="guides"><span>📖 67 篇章节宏观对话导读</span><span class="sb-count">67</span></button>
            <button class="sb-facet-btn ${state.macroSub === "cutoffs" ? "active" : ""}" data-ms="cutoffs"><span>⏰ 蓝图任务跨章判败表</span><span class="sb-count">${(Walkthrough.questCutoffs || []).length}</span></button>
          </div>
          ${state.macroSub === "cutoffs" ? `<input type="text" id="cutSearchInp" placeholder="搜任务中文名 / 蓝图名..." value="${esc(state.cutoffQuery)}">` : ""}
        </div>
        <div class="sidebar-list">
          ${state.macroSub === "guides"
            ? (Walkthrough.macroChapters || [])
                .map(
                  (ch) => `
                    <div class="sb-loc-header">${esc(ch.title_zh)}</div>
                    ${(ch.pages || [])
                      .map(
                        (pg) => `
                          <div class="step-nav-item ${pg.page_id === state.currentMacroPageId ? "active" : ""}" onclick="RTApp.goMacroPage(${pg.page_id})">
                            <div class="step-nav-body">
                              <div class="step-nav-meta"><span>#${pg.page_id}</span><span>${esc(pg.tag_zh)}</span></div>
                              <div class="step-nav-title">${esc(pg.title_zh)}</div>
                            </div>
                          </div>
                        `
                      )
                      .join("")}
                  `
                )
                .join("")
            : `<div class="sb-section">
                 <div class="sb-section-title"><span>按任务失效章节筛选</span></div>
                 <div class="sb-facet-list">
                   ${scopes
                     .map((s) => {
                       const cnt = (Walkthrough.questCutoffs || []).filter((r) => s === "all" || r.chapter_scope_zh === s).length;
                       return `<button class="sb-facet-btn ${state.cutoffChapterFilter === s ? "active" : ""}" data-cscope="${esc(s)}"><span>${s === "all" ? "全部蓝图任务" : esc(s)}</span><span class="sb-count">${cnt}</span></button>`;
                     })
                     .join("")}
                 </div>
               </div>`}
        </div>
      `;

      if (state.macroSub === "guides") {
        const pg = MACRO_PAGE_BY_ID.get(state.currentMacroPageId) || Walkthrough.macroChapters[0].pages[0];
        const matchingSteps = (Walkthrough.steps || []).filter((s) => (pg.area_codes || []).includes(s.area_code)).slice(0, 24);
        bodyHtml = `
          <div class="card card-gold">
            <div style="display:flex;gap:6px;margin-bottom:6px">
              <span class="badge badge-gold">${esc(pg.chapter_title_zh)}</span>
              <span class="badge badge-cyan">${esc(pg.tag_zh)}</span>
            </div>
            <h1 class="card-title" style="font-size:22px">${esc(pg.title_zh)}</h1>
            ${(pg.quest_warnings_zh || []).length ? `<div style="margin-top:10px">${pg.quest_warnings_zh.map((q) => `<div style="padding:8px 12px;background:var(--crimson-bg);border-left:3px solid var(--crimson);margin-bottom:6px;font-size:13.5px">⏰ ${esc(q)}</div>`).join("")}</div>` : ""}
            ${matchingSteps.length ? `<div style="margin-top:10px"><span style="font-size:12.5px;color:var(--text-sec)">关联本区域精确战术步骤：</span>${matchingSteps.map((s) => `<span class="entity-chip" onclick="RTApp.goStep('${esc(s.step_id)}')">${esc(s.step_id)} ${esc(s.title_zh)}</span>`).join("")}</div>` : ""}
          </div>
          ${(pg.sections || [])
            .map(
              (sec) => `
                <div class="card">
                  <div style="display:flex;justify-content:space-between;gap:8px;margin-bottom:6px">
                    <strong style="color:var(--gold-bright);font-size:15.5px">${esc(sec.title_zh)}</strong>
                    <span class="badge badge-cyan">${esc(sec.kind_zh)} · ${esc(sec.objective_zh)}</span>
                  </div>
                  <div style="color:var(--text-main);margin-bottom:10px;max-width:82ch">${nl2br(sec.narrative_guide_zh)}</div>
                  ${(sec.dialogues || [])
                    .map(
                      (dlg) => `
                        <div style="background:var(--bg-deep);border:1px solid var(--border-subtle);border-radius:6px;padding:10px 12px;margin-top:8px">
                          <div style="font-weight:700;color:#8ad2fc;margin-bottom:6px">💬 对话脚本核查：${esc(dlg.title_zh)}</div>
                          ${dlg.key_choices
                            .map(
                              (ch) => `
                                <div style="padding:5px 0;border-top:1px dashed var(--border-subtle);font-size:13px">
                                  <div><strong>选项：</strong>${esc(ch.option_zh)} ${ch.requirement_zh ? `<span class="badge badge-purple">条件：${esc(ch.requirement_zh)}</span>` : ""}</div>
                                  <div style="color:#72e5ab;margin-top:2px">→ 后果：${ch.consequences_zh.map(esc).join("；")}</div>
                                </div>
                              `
                            )
                            .join("")}
                        </div>
                      `
                    )
                    .join("")}
                </div>
              `
            )
            .join("")}
        `;
      } else {
        const q = state.cutoffQuery.trim().toLowerCase();
        const rows = (Walkthrough.questCutoffs || []).filter((r) => {
          if (state.cutoffChapterFilter !== "all" && r.chapter_scope_zh !== state.cutoffChapterFilter) return false;
          if (q && !(r.title_zh + " " + r.bp_name + " " + r.cutoff_rule_zh).toLowerCase().includes(q)) return false;
          return true;
        });
        bodyHtml = `
          <div class="card card-gold" style="padding:12px 16px">
            <h2 class="card-title" style="font-size:17.5px">293 条 BlueprintQuest 蓝图任务跨章自动判败边界表（显示 ${rows.length} 条）</h2>
          </div>
          <table class="lv-table">
            <thead><tr><th>归属章节</th><th>任务分类</th><th>官方任务名（1.7.2.2639 蓝图直抽）</th><th>目标数</th><th>跨章截止与自动判败边界</th></tr></thead>
            <tbody>
              ${rows
                .map(
                  (r) => `<tr>
                    <td><span class="badge badge-gold">${esc(r.chapter_scope_zh)}</span></td>
                    <td><span class="badge badge-dim">${esc(r.group || "Quest")}</span></td>
                    <td><strong style="color:var(--text-main)">${esc(r.title_zh)}</strong> <small style="color:var(--text-dim)">(${esc(r.bp_name)})</small></td>
                    <td style="font-family:var(--font-mono)">${r.objective_count}${r.fail_trigger_objectives ? ` <span class="badge badge-red">含${r.fail_trigger_objectives}判败触发</span>` : ""}</td>
                    <td style="color:#ffadad">${esc(r.cutoff_rule_zh)}</td>
                  </tr>`
                )
                .join("")}
            </tbody>
          </table>
        `;
      }
    }

    content.innerHTML = modeTabsHtml + bodyHtml;
    content.querySelectorAll("[data-wm]").forEach((btn) => {
      btn.onclick = () => { state.wtMode = btn.getAttribute("data-wm"); renderAll(); };
    });

    const bindAttr = (root, attr, prop) => {
      root.querySelectorAll(`[${attr}]`).forEach((btn) => {
        btn.onclick = () => { state[prop] = btn.getAttribute(attr); renderAll(); };
      });
    };
    bindAttr(sidebar, "data-tlane", "topoLane");
    bindAttr(sidebar, "data-tdlc", "topoDlc");
    bindAttr(sidebar, "data-iact", "intAct");
    bindAttr(sidebar, "data-iurg", "intUrgency");
    bindAttr(sidebar, "data-idlc", "intDlc");
    bindAttr(sidebar, "data-ds", "decSub");
    bindAttr(sidebar, "data-dact", "decAct");
    bindAttr(sidebar, "data-dex", "decExStatus");
    bindAttr(sidebar, "data-ms", "macroSub");
    bindAttr(sidebar, "data-cscope", "cutoffChapterFilter");

    const bind = (id, prop, isInput, isCheck) => {
      const el = document.getElementById(id);
      if (!el) return;
      if (isCheck) el.onchange = (e) => { state[prop] = e.target.checked; renderAll(); };
      else el[isInput ? "oninput" : "onchange"] = (e) => { state[prop] = e.target.value; renderAll(); };
    };
    bind("topoSearchInp", "topoQuery", true, false);
    bind("evacSideSel", "evacSide", false, false);
    bind("evacCapSel", "evacCap", false, false);
    bind("intSearchInp", "intQuery", true, false);
    bind("decSearchInp", "decQuery", true, false);
    bind("decImpactChk", "decOnlyItemImpact", false, true);
    bind("cutSearchInp", "cutoffQuery", true, false);

    if (state.wtMode === "steps") bindTacticalCanvasEvents();
  }

  // =========================================================================
  // WORKSPACE 2: SPACE COMBAT & BOSS AI (With Left Facet & Quick-Jump Sidebar)
  // =========================================================================
  function renderSpaceAndBosses(shell, sidebar, content) {
    shell.classList.remove("single-col");
    sidebar.style.display = "flex";

    const factions = ["all", "海盗与叛军舰队", "艾达灵族舰队", "黑暗灵族舰队", "混沌异端舰队", "太空死灵舰队"];
    const bossRanks = ["all", "章节首领", "首领", "精英"];

    sidebar.innerHTML = `
      <div class="sidebar-controls">
        <div class="sb-facet-list">
          <button class="sb-facet-btn ${state.sbSub === "space" ? "active" : ""}" data-sb="space"><span>🚀 虚空海战与敌舰弱点</span><span class="sb-count">65舰/74战</span></button>
          <button class="sb-facet-btn ${state.sbSub === "boss" ? "active" : ""}" data-sb="boss"><span>👑 首领 AI 仇恨与锁血拆解</span><span class="sb-count">${(Combat.bosses || []).length}</span></button>
        </div>
        ${state.sbSub === "boss" ? `<input type="text" id="bossSearchInp" placeholder="搜首领名 / 登场步骤号..." value="${esc(state.bossFilter)}">` : ""}
      </div>
      <div class="sidebar-list">
        ${state.sbSub === "space" ? `
          <div class="sb-section">
            <div class="sb-section-title"><span>敌舰阵营筛选</span></div>
            <div class="sb-facet-list">
              ${factions.map((f) => {
                const cnt = (Combat.enemyStarships || []).filter((s) => f === "all" || s.faction_zh === f).length;
                return `<button class="sb-facet-btn ${state.shipFaction === f ? "active" : ""}" data-sfac="${esc(f)}"><span>${f === "all" ? "全部敌舰阵营" : esc(f)}</span><span class="sb-count">${cnt}</span></button>`;
              }).join("")}
            </div>
          </div>
          <div class="sb-section">
            <div class="sb-section-title"><span>区块快速定位</span></div>
            <div class="sb-facet-list">
              <button class="sb-facet-btn" onclick="RTApp.scrollToId('sec-enemy-ships')"><span>🎯 65 艘敌舰四面护盾弱点</span></button>
              <button class="sb-facet-btn" onclick="RTApp.scrollToId('sec-space-areas')"><span>🌌 74 场海战区域 CR 梯度表</span></button>
            </div>
          </div>
        ` : `
          <div class="sb-section">
            <div class="sb-section-title"><span>首领阶级筛选</span></div>
            <div class="sb-facet-list">
              ${bossRanks.map((rk) => {
                const cnt = (Combat.bosses || []).filter((b) => rk === "all" || b.rank_zh === rk).length;
                return `<button class="sb-facet-btn ${state.bossRankFilter === rk ? "active" : ""}" data-brk="${esc(rk)}"><span>${rk === "all" ? "全部首领与强敌" : esc(rk)}</span><span class="sb-count">${cnt}</span></button>`;
              }).join("")}
            </div>
          </div>
        `}
      </div>
    `;

    let html = "";
    if (state.sbSub === "space") {
      const ships = (Combat.enemyStarships || []).filter((s) => state.shipFaction === "all" || s.faction_zh === state.shipFaction);
      html = `
        <div class="card card-gold" id="sec-enemy-ships">
          <h2 class="card-title">冒险/核心难度（Daring · CoreDifficulty）虚空海战生存铁律</h2>
          <div style="margin-top:6px;color:var(--text-sec)">
            冒险/核心难度下敌舰伤害为 <strong>100% 满额</strong>（普通难度仅为 60%），且战后船体维修废料 100% 原价。所有海战掉落的海军军需品/海盗战利品货物请 100% 预留给<strong>帝国海军商人</strong>解锁高阶虚空盾与光矛。
          </div>
        </div>
        <div class="grid-2">
          ${ships
            .map(
              (sh) => `
                <div class="card" style="margin:0">
                  <div class="card-header">
                    <div>
                      <span class="badge badge-cyan">${esc(sh.faction_zh)}</span>
                      <span class="badge badge-gold">${esc(sh.rank_zh)}</span>
                      <h3 class="card-title" style="margin-top:4px">${esc(sh.name_zh)}</h3>
                    </div>
                    <span class="badge badge-red">舰体 ${esc(sh.stats["舰体"])} · 航速 ${esc(sh.stats["航速"])} · 闪避 ${esc(sh.stats["闪避"] || 0)}</span>
                  </div>
                  <div style="font-size:12.5px;margin-bottom:6px">
                    <strong>四面装甲/护盾：</strong>
                    ${(sh.facings_armor_shield || []).map((f) => `<span class="badge badge-dim" style="margin:2px">${esc(f.facing_zh)} 甲${f.armor}/盾${f.shield}</span>`).join("")}
                  </div>
                  <div style="color:#72e5ab;font-size:13px;margin-bottom:6px">🎯 <strong>优先破防弱点面：</strong>${esc(sh.weakest_facing_zh)}</div>
                  <div style="font-size:12.5px;color:var(--text-sec);margin-bottom:6px"><strong>武器配置：</strong>${(sh.weapons_zh || []).map(esc).join(" ｜ ") || "撞击/小型艇"}</div>
                  <div style="font-size:13px;background:var(--bg-deep);padding:8px 10px;border-radius:6px">${esc(sh.core_tactical_advice_zh)}</div>
                  ${(sh.rewards_zh || []).length ? `<div style="margin-top:6px;font-size:12px;color:var(--gold-bright)">🏆 击沉奖励：${sh.rewards_zh.map(esc).join(" / ")}</div>` : ""}
                </div>
              `
            )
            .join("")}
        </div>
        <div class="section-heading" id="sec-space-areas"><span>全战役 74 个虚空海战区域 CR 难度梯度表</span></div>
        <div class="grid-3">
          ${(Combat.spaceAreas || [])
            .map(
              (a) => `
                <div class="card" style="padding:12px 14px;margin:0">
                  <div style="display:flex;justify-content:space-between">
                    <strong style="color:var(--gold-bright)">${esc(a.name_zh)}</strong>
                    <span class="badge badge-red">第${a.recommended_act}章 · CR ${a.cr}</span>
                  </div>
                  <div style="font-size:13px;color:var(--text-sec);margin-top:6px">${esc(a.core_readiness_advice_zh)}</div>
                </div>
              `
            )
            .join("")}
        </div>
      `;
    } else {
      const q = state.bossFilter.toLowerCase();
      const bosses = (Combat.bosses || []).filter((b) => {
        if (state.bossRankFilter !== "all" && b.rank_zh !== state.bossRankFilter) return false;
        if (q && !(b.name_zh + " " + b.rank_zh + " " + b.walkthrough_steps.join(" ")).toLowerCase().includes(q)) return false;
        return true;
      });
      html = `
        <div class="card card-gold" style="padding:12px 16px">
          <h2 class="card-title" style="font-size:17.5px">108 名首领 BlueprintBrain 选标仇恨与锁血阶段拆解（当前显示 ${bosses.length} 名）</h2>
        </div>
        <div class="grid-2">
          ${bosses
            .map(
              (b) => `
                <div class="card ${b.rank_zh === "章节首领" ? "card-gold" : ""}" style="margin:0">
                  <div class="card-header">
                    <div>
                      <span class="badge ${b.rank_zh === "章节首领" ? "badge-red" : "badge-gold"}">${esc(b.rank_zh)}</span>
                      <span class="badge badge-dim">核心生命 ${b.core_hp} HP</span>
                      <h3 class="card-title" style="margin-top:4px;cursor:pointer" onclick="RTApp.openUnit(${b.unit_id})">${esc(b.name_zh)} ↗</h3>
                    </div>
                    <div>${(b.walkthrough_steps || []).slice(0, 4).map((sid) => `<span class="entity-chip" onclick="RTApp.goStep('${esc(sid)}')">${esc(sid)}</span>`).join("")}</div>
                  </div>
                  <div style="font-size:13px;margin-bottom:6px"><strong>AI 选标仇恨序：</strong>${b.brain_target_priority_zh.map(esc).join(" → ")}</div>
                  ${b.ai_ability_rotation_zh.length ? `<div style="font-size:12.5px;color:#8ad2fc;margin-bottom:6px"><strong>AI 技能释放优先表：</strong>${b.ai_ability_rotation_zh.map(esc).join(" → ")}</div>` : ""}
                  ${b.hp_phase_triggers_zh.length ? `<div style="font-size:12.5px;color:#ff9b9b;margin-bottom:6px"><strong>锁血/血线触发：</strong>${b.hp_phase_triggers_zh.map(esc).join("；")}</div>` : ""}
                  <ul style="margin:6px 0 0;padding-left:18px;font-size:13px;color:var(--text-sec)">
                    ${b.core_difficulty_counterplay_zh.map((c) => `<li>${esc(c)}</li>`).join("")}
                  </ul>
                </div>
              `
            )
            .join("")}
        </div>
      `;
    }

    content.innerHTML = html;
    sidebar.querySelectorAll("[data-sb]").forEach((btn) => {
      btn.onclick = () => { state.sbSub = btn.getAttribute("data-sb"); renderAll(); };
    });
    sidebar.querySelectorAll("[data-sfac]").forEach((btn) => {
      btn.onclick = () => { state.shipFaction = btn.getAttribute("data-sfac"); renderAll(); };
    });
    sidebar.querySelectorAll("[data-brk]").forEach((btn) => {
      btn.onclick = () => { state.bossRankFilter = btn.getAttribute("data-brk"); renderAll(); };
    });
    const bossInp = document.getElementById("bossSearchInp");
    if (bossInp) bossInp.oninput = (e) => { state.bossFilter = e.target.value; renderAll(); };
  }

  // =========================================================================
  // WORKSPACE 3: CATALOG & LIBRARY
  //   - Player-obtainable items ONLY by default (1,840 items; 1,020 NPC/test hidden from table, kept for hyperlinks)
  //   - Rich Left Faceted Sidebar (Chapters, Grouped Categories, Rarity, Build Tags, Pagination, Card/Table Switch)
  // =========================================================================
  const ITEM_TAG_MATCHERS = {
    psy: (it) => /灵能|障壁|精神力|冥想|巫师/.test(it.text + " " + (it.reqs || []).join(" ")),
    pen: (it) => /穿甲|护甲穿透|护甲-|削减.*护甲|偏转-/.test(it.text + " " + JSON.stringify(it.stats || [])),
    ap: (it) => /行动点数|额外回合|移动点数|\+.*AP|不消耗行动点/.test(it.text),
    crit: (it) => /暴击/.test(it.text),
    heavy: (it) => /重型|爆弹|等离子|热熔/.test(it.subcat + " " + it.name + " " + (it.reqs || []).join(" ")),
    conviction: (it) => /教条主义|自由主义|异端主义/.test((it.reqs || []).join(" ") + " " + it.text),
    exclusive: (it) => EXCLUSIVE_BY_GUID.has(it.guid),
  };

  function renderItemAcquisitionChips(it, maxChips) {
    const chips = [];
    (it.drops || []).slice(0, 2).forEach((sid) => {
      chips.push(`<span class="entity-chip" style="font-size:11.5px;padding:1px 6px" onclick="event.stopPropagation();RTApp.goStep('${esc(sid)}')">📍步骤 ${esc(sid)}</span>`);
    });
    (it.vendors || []).slice(0, 2).forEach((v) => {
      chips.push(`<span class="badge badge-gold" style="font-size:11px">⚖ ${esc(v.vendor)} PF≥${esc(v.pf)}</span>`);
    });
    (it.colonies || []).slice(0, 1).forEach((c) => {
      chips.push(`<span class="badge badge-green" style="font-size:11px">🏛 ${esc(c.colony_zh)}${c.rank}阶</span>`);
    });
    (it.planets || []).slice(0, 1).forEach((p) => {
      chips.push(`<span class="badge badge-purple" style="font-size:11px">🪐 ${esc(p.system_zh)}</span>`);
    });
    if (!chips.length && (it.channels || []).length) {
      chips.push(`<span class="badge badge-dim" style="font-size:11px">${esc(it.channels[0])}</span>`);
    }
    return chips.slice(0, maxChips || 4).join("");
  }

  function renderCatalog(shell, sidebar, content) {
    shell.classList.remove("single-col");
    sidebar.style.display = "flex";

    const basePool = (Catalog.items || []).filter((it) => state.itemIncludeNpc || isPlayerObtainableItem(it));
    const obtainableCount = (Catalog.items || []).filter(isPlayerObtainableItem).length;
    const hiddenNpcCount = (Catalog.items || []).length - obtainableCount;

    const moduleNavHtml = `
      <div class="sb-facet-list">
        <button class="sb-facet-btn ${state.catSub === "items" ? "active" : ""}" data-cs="items"><span>🗡 玩家可获取装备库</span><span class="sb-count">${obtainableCount}</span></button>
        <button class="sb-facet-btn ${state.catSub === "vendors" ? "active" : ""}" data-cs="vendors"><span>⚖ 五大派系商人货单</span><span class="sb-count">${(Catalog.vendors || []).length}</span></button>
        <button class="sb-facet-btn ${state.catSub === "bestiary" ? "active" : ""}" data-cs="bestiary"><span>👹 敌人核心面板图鉴</span><span class="sb-count">${Object.values(Combat.units || {}).filter((u) => u.profile).length}</span></button>
        <button class="sb-facet-btn ${state.catSub === "audit" ? "active" : ""}" data-cs="audit"><span>🔍 蓝图AST勘误与纠错</span><span class="sb-count">${(CoreMeta.astAudit || []).length + (CoreMeta.errata || []).length}</span></button>
      </div>
    `;

    let html = "";

    // -----------------------------------------------------------------------
    // CATALOG SUB 1: PLAYER-OBTAINABLE ITEMS (Faceted Sidebar + Cards/Table + Pagination)
    // -----------------------------------------------------------------------
    if (state.catSub === "items") {
      const q = state.itemQuery.trim().toLowerCase();
      const matched = basePool.filter((it) => {
        if (state.itemCat !== "all" && it.cat !== state.itemCat) return false;
        if (state.itemRarity !== "all" && it.rarity !== state.itemRarity) return false;
        if (state.itemAct !== "all" && it.actLabel !== state.itemAct) return false;
        if (state.itemTag !== "all" && ITEM_TAG_MATCHERS[state.itemTag] && !ITEM_TAG_MATCHERS[state.itemTag](it)) return false;
        if (q) {
          const hay = `${it.code} ${it.name} ${it.en} ${it.subcat} ${it.text} ${(it.reqs || []).join(" ")}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });

      const pageSize = state.itemView === "table" ? 60 : 48;
      const totalPages = Math.max(1, Math.ceil(matched.length / pageSize));
      if (state.itemPage > totalPages) state.itemPage = totalPages;
      const startIdx = (state.itemPage - 1) * pageSize;
      const shown = matched.slice(startIdx, startIdx + pageSize);

      // Compute live facet counts on basePool (respecting current chapter/category gracefully)
      const actFacets = ["all", "第1章", "第2章", "第3章", "第4章", "第5章"];
      const catGroups = [
        ["武器与盾牌", ["武器", "盾牌"]],
        ["防具与饰品", ["护甲", "头部", "手套", "足部", "肩部", "颈部", "饰品", "植入物", "机械附肢"]],
        ["战术与舰装", ["消耗品", "协议", "舰装"]],
        ["贸易与剧情", ["货物", "物品", "钥匙", "文献"]],
      ];
      const catCountMap = {};
      basePool.forEach((it) => { catCountMap[it.cat] = (catCountMap[it.cat] || 0) + 1; });

      sidebar.innerHTML = `
        <div class="sidebar-controls">
          ${moduleNavHtml}
          <input type="text" id="itSearchInp" placeholder="搜装备名 / 词条 / 穿戴要求..." value="${esc(state.itemQuery)}">
        </div>
        <div class="sidebar-list">
          <div class="sb-section">
            <div class="sb-section-title">
              <span>📅 最早入手章节</span>
              ${(state.itemCat !== "all" || state.itemAct !== "all" || state.itemRarity !== "all" || state.itemTag !== "all" || state.itemQuery) ? `<span style="color:var(--gold-bright);cursor:pointer;font-size:11px" id="itResetFiltersBtn">重置筛选</span>` : ""}
            </div>
            <div class="sb-facet-grid">
              ${actFacets
                .map((a) => {
                  const cnt = basePool.filter((it) => a === "all" || it.actLabel === a).length;
                  return `<button class="sb-facet-btn ${state.itemAct === a ? "active" : ""}" data-iactf="${esc(a)}">
                    <span>${a === "all" ? "全部章节" : a}</span><span class="sb-count">${cnt}</span>
                  </button>`;
                })
                .join("")}
            </div>
          </div>

          <div class="sb-section">
            <div class="sb-section-title"><span>✨ 稀有度与构筑标签</span></div>
            <div class="sb-tag-wrap" style="margin-bottom:6px">
              ${[["all", "全部稀有度"], ["独特", "★ 独特神装"], ["制式", "制式"], ["普通", "普通"], ["任务", "任务"]]
                .map(([r, lbl]) => `<button class="sb-tag-pill ${state.itemRarity === r ? "active" : ""}" data-irarf="${esc(r)}">${lbl}</button>`)
                .join("")}
            </div>
            <div class="sb-tag-wrap">
              ${[
                ["all", "不限词条"],
                ["exclusive", "⚖️ 52互斥孤品"],
                ["psy", "🔮 灵能"],
                ["pen", "🗡 穿甲/削甲"],
                ["ap", "⚡ AP/额外回合"],
                ["crit", "💥 暴击"],
                ["heavy", "🔥 重武/热熔/等离子"],
                ["conviction", "📜 信念门槛"],
              ]
                .map(([t, lbl]) => `<button class="sb-tag-pill ${state.itemTag === t ? "active" : ""}" data-itagf="${t}">${lbl}</button>`)
                .join("")}
            </div>
          </div>

          <div class="sb-section">
            <div class="sb-section-title"><span>🛡 装备部位与类别</span></div>
            <div class="sb-facet-list">
              <button class="sb-facet-btn ${state.itemCat === "all" ? "active" : ""}" data-icatf="all">
                <span>全部玩家可获取类别</span><span class="sb-count">${basePool.length}</span>
              </button>
              ${catGroups
                .map(
                  ([gTitle, cats]) => `
                    <div style="font-size:11px;color:var(--text-dim);padding:6px 4px 2px;font-weight:700">${gTitle}</div>
                    <div class="sb-facet-grid">
                      ${cats
                        .filter((c) => catCountMap[c])
                        .map(
                          (c) => `<button class="sb-facet-btn ${state.itemCat === c ? "active" : ""}" data-icatf="${esc(c)}">
                            <span>${esc(c)}</span><span class="sb-count">${catCountMap[c] || 0}</span>
                          </button>`
                        )
                        .join("")}
                    </div>`
                )
                .join("")}
            </div>
          </div>

          <div class="sb-section" style="padding-top:8px;border-top:1px dashed var(--border-subtle)">
            <label style="display:flex;align-items:flex-start;gap:6px;font-size:11.5px;color:var(--text-dim);cursor:pointer">
              <input type="checkbox" id="itNpcChk" style="margin-top:3px" ${state.itemIncludeNpc ? "checked" : ""}>
              <span>临时显示 ${hiddenNpcCount} 件非玩家常规获取条目（NPC禁搜刮/内部测试，默认已隐去，仅保留详情页供超链接）</span>
            </label>
          </div>
        </div>
      `;

      const pagerHtml = `
        <div class="pagination-bar">
          <div style="font-size:13px;color:var(--text-sec)">
            匹配 <strong>${matched.length}</strong> 件${state.itemIncludeNpc ? "（含NPC条目）" : "玩家可获取物品"} · 第 <strong>${state.itemPage}</strong> / ${totalPages} 页
          </div>
          <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">
            <button class="map-ctrl-btn ${state.itemView === "cards" ? "active" : ""}" onclick="RTApp.setItemView('cards')">🗂 结构化卡片</button>
            <button class="map-ctrl-btn ${state.itemView === "table" ? "active" : ""}" onclick="RTApp.setItemView('table')">📊 横向对比表</button>
            <span style="color:var(--border-subtle)">|</span>
            <button class="map-ctrl-btn" ${state.itemPage <= 1 ? "disabled" : ""} onclick="RTApp.setCatalogPage(1)">首页</button>
            <button class="map-ctrl-btn" ${state.itemPage <= 1 ? "disabled" : ""} onclick="RTApp.setCatalogPage(${state.itemPage - 1})">← 上一页</button>
            <button class="map-ctrl-btn" ${state.itemPage >= totalPages ? "disabled" : ""} onclick="RTApp.setCatalogPage(${state.itemPage + 1})">下一页 →</button>
            <button class="map-ctrl-btn" ${state.itemPage >= totalPages ? "disabled" : ""} onclick="RTApp.setCatalogPage(${totalPages})">末页</button>
          </div>
        </div>
      `;

      const itemsBodyHtml =
        state.itemView === "table"
          ? `<table class="lv-table">
              <thead><tr><th>名称</th><th>部位 / 子类</th><th>稀有度</th><th>最早入手</th><th>核心数值</th><th>核心机制摘要</th><th>获取途径（点击直达）</th></tr></thead>
              <tbody>
                ${shown
                  .map((it) => {
                    const ex = EXCLUSIVE_BY_GUID.get(it.guid);
                    const miniStats = (it.stats || []).slice(0, 4).map(([k, v]) => `${esc(k)}:${esc(v)}`).join(" · ");
                    return `<tr style="cursor:pointer" onclick="RTApp.openItem('${esc(it.guid)}')">
                      <td>
                        <strong style="color:var(--gold-bright)">${esc(it.name)}</strong>
                        ${ex ? `<span class="badge badge-purple" style="margin-left:4px">互斥孤品</span>` : ""}
                        ${!isPlayerObtainableItem(it) ? `<span class="badge badge-red" style="margin-left:4px">NPC</span>` : ""}
                      </td>
                      <td><span class="badge badge-cyan">${esc(it.cat)}${it.subcat ? "·" + esc(it.subcat) : ""}</span></td>
                      <td>${rarityBadge(it.rarity)}</td>
                      <td><span class="badge badge-green">${esc(it.actLabel)}</span></td>
                      <td style="font-family:var(--font-mono);font-size:12px;color:var(--gold-bright)">${miniStats || "—"}</td>
                      <td style="font-size:12.5px;color:var(--text-sec);max-width:340px">${highlightNumbersHtml((it.use || it.text || "").slice(0, 95))}${(it.use || it.text || "").length > 95 ? "…" : ""}</td>
                      <td>${renderItemAcquisitionChips(it, 3)}</td>
                    </tr>`;
                  })
                  .join("")}
              </tbody>
            </table>`
          : `<div class="grid-2">
              ${shown
                .map((it) => {
                  const ex = EXCLUSIVE_BY_GUID.get(it.guid);
                  const statChips = (it.stats || [])
                    .slice(0, 5)
                    .map(([k, v]) => `<span class="item-mini-stat">${esc(k)} <strong>${esc(v)}</strong></span>`)
                    .join("");
                  const cleanLines = (it.text || "")
                    .split(/\n+/)
                    .map((l) => l.trim())
                    .filter(Boolean)
                    .slice(0, 3);
                  const acqHtml = renderItemAcquisitionChips(it, 4);
                  return `
                    <div class="item-card-v2" style="cursor:pointer" onclick="RTApp.openItem('${esc(it.guid)}')">
                      <div>
                        <div style="display:flex;justify-content:space-between;gap:6px;margin-bottom:5px;flex-wrap:wrap">
                          <div style="display:flex;gap:5px;flex-wrap:wrap">
                            ${rarityBadge(it.rarity)}
                            <span class="badge badge-cyan">${esc(it.cat)}${it.subcat ? " · " + esc(it.subcat) : ""}</span>
                            <span class="badge ${isPlayerObtainableItem(it) ? "badge-green" : "badge-red"}">${esc(it.actLabel)}</span>
                            ${ex ? `<span class="badge badge-purple">⚖️抉择互斥孤品</span>` : ""}
                          </div>
                          <span class="badge badge-dim">${esc(it.code)}</span>
                        </div>
                        <div style="font-size:16px;font-weight:700;color:var(--gold-bright)">${esc(it.name)}</div>
                        ${statChips ? `<div class="item-mini-stats" style="margin-top:6px">${statChips}</div>` : ""}
                        <div style="font-size:13px;color:var(--text-sec);margin-top:7px;line-height:1.65">
                          ${cleanLines.map((ln) => `<div style="margin-bottom:3px">${highlightNumbersHtml(ln.slice(0, 110))}${ln.length > 110 ? "…" : ""}</div>`).join("")}
                        </div>
                      </div>
                      <div class="item-acq-footer">
                        <span style="color:var(--text-dim);font-size:11.5px">入手：</span>
                        ${acqHtml || `<span style="color:var(--text-dim)">${esc(it.status)}</span>`}
                      </div>
                    </div>
                  `;
                })
                .join("")}
            </div>`;

      html = pagerHtml + itemsBodyHtml + (matched.length > pageSize ? pagerHtml : "");
    }

    // -----------------------------------------------------------------------
    // CATALOG SUB 2: FIVE VENDOR FACTIONS (Tier-Grouped + PF Affordability Filter)
    // -----------------------------------------------------------------------
    else if (state.catSub === "vendors") {
      const facs = ["all", ...Array.from(new Set((Catalog.vendors || []).map((v) => v.vendor_faction)))];
      const qv = state.vendorQuery.trim().toLowerCase();
      const rows = (Catalog.vendors || []).filter((v) => {
        if (state.vendorFaction !== "all" && v.vendor_faction !== state.vendorFaction) return false;
        if (state.vendorMaxPf > 0 && Number(v.profit_factor_threshold) > state.vendorMaxPf) return false;
        if (qv && !(v.item_name_zh + " " + v.shop_name + " " + v.vendor_faction).toLowerCase().includes(qv)) return false;
        return true;
      });

      sidebar.innerHTML = `
        <div class="sidebar-controls">
          ${moduleNavHtml}
          <input type="text" id="vdSearchInp" placeholder="搜商人物品名称..." value="${esc(state.vendorQuery)}">
        </div>
        <div class="sidebar-list">
          <div class="sb-section">
            <div class="sb-section-title"><span>⚖ 选择派系商人</span></div>
            <div class="sb-facet-list">
              ${facs
                .map((f) => {
                  const cnt = (Catalog.vendors || []).filter((v) => f === "all" || v.vendor_faction === f).length;
                  return `<button class="sb-facet-btn ${state.vendorFaction === f ? "active" : ""}" data-vfac="${esc(f)}">
                    <span>${f === "all" ? "全部五大派系" : esc(f)}</span><span class="sb-count">${cnt}</span>
                  </button>`;
                })
                .join("")}
            </div>
          </div>
          <div class="sb-section">
            <div class="sb-section-title"><span>💰 按当前利润因子(PF)筛选</span></div>
            <div style="padding:4px 4px;font-size:12.5px;color:var(--text-sec)">
              <div>当前门槛上限：<strong style="color:var(--gold-bright)">${state.vendorMaxPf > 0 ? `PF ≤ ${state.vendorMaxPf}` : "不限 PF（显示全部）"}</strong></div>
              <input type="range" id="vdPfRange" min="0" max="150" step="5" value="${state.vendorMaxPf}" style="width:100%;margin-top:6px">
              <div style="font-size:11.5px;color:var(--text-dim)">设为 0 显示全部；向右拖动仅看你当前买得起的货品</div>
            </div>
          </div>
          <div class="sb-section">
            <div class="sb-section-title"><span>📦 货物上交最优派系铁律</span></div>
            <div style="font-size:12px;color:var(--text-sec);line-height:1.6;padding:4px 6px;background:var(--bg-card);border-radius:6px">
              • <strong>海军军需品/海盗货物</strong> → 100% 留给<strong>帝国海军</strong>（唯一换高阶舰装渠道）<br>
              • <strong>异形造物</strong> → 卡斯巴利卡冷贸易商 / 探索者<br>
              • <strong>圣物遗骨</strong> → 德鲁苏斯教派<br>
              • <strong>购买绝不扣减 PF</strong>（只验门槛）
            </div>
          </div>
        </div>
      `;

      // Group rows by faction + shop_name for scannable tier headers!
      const grouped = new Map();
      rows.forEach((r) => {
        const gk = `${r.vendor_faction} · ${r.shop_name}`;
        if (!grouped.has(gk)) grouped.set(gk, []);
        grouped.get(gk).push(r);
      });

      html = `
        <div class="card card-gold" style="padding:12px 16px">
          <h3 class="card-title" style="font-size:17.5px">五大派系商人货单（匹配 ${rows.length} 项 · 按派系与商店阶段分组）</h3>
          <div style="color:var(--text-sec);font-size:13px;margin-top:3px">Code.dll #59944 铁律：购买任何商人物品<strong>只检查利润因子是否达标，绝不消耗利润因子</strong>；海盗折扣（-5 PF）为固定门槛直减。</div>
        </div>
        ${Array.from(grouped.entries())
          .map(
            ([gTitle, gRows]) => `
              <div class="card" style="padding:12px 16px">
                <strong style="color:var(--gold-bright);font-size:15px;display:block;margin-bottom:8px">${esc(gTitle)}（${gRows.length} 项）</strong>
                <table class="data-table">
                  <thead><tr><th>物品（点击查词条）</th><th>库存量</th><th>声望门槛</th><th>利润因子(PF)门槛</th></tr></thead>
                  <tbody>
                    ${gRows
                      .map(
                        (r) => `<tr>
                          <td><span class="entity-chip" onclick="RTApp.openItem('${esc(r.item_guid || "i" + r.cid_2970)}')">${esc(r.item_name_zh)}</span></td>
                          <td>×${esc(r.amount)}</td>
                          <td style="font-family:var(--font-mono)">声望 ≥ ${esc(r.reputation_threshold)}</td>
                          <td style="font-family:var(--font-mono);color:var(--gold-bright)">PF ≥ ${esc(r.profit_factor_threshold)}</td>
                        </tr>`
                      )
                      .join("")}
                  </tbody>
                </table>
              </div>`
          )
          .join("")}
      `;
    }

    // -----------------------------------------------------------------------
    // CATALOG SUB 3: ENEMY 1.0x BESTIARY (Sidebar Rank Facets & Sorting)
    // -----------------------------------------------------------------------
    else if (state.catSub === "bestiary") {
      const allProfileUnits = Object.values(Combat.units || {}).filter((u) => u.profile);
      const ranks = ["all", "章节首领", "首领", "精英", "普通"];
      const q = state.unitQuery.trim().toLowerCase();
      const unitsArr = allProfileUnits
        .filter((u) => {
          const rk = u.profile.rank_zh || "普通";
          if (state.unitRankFilter !== "all" && rk !== state.unitRankFilter) return false;
          if (q && !(u.code + " " + u.name + " " + u.en + " " + rk).toLowerCase().includes(q)) return false;
          return true;
        })
        .sort((a, b) => {
          if (state.unitSort === "hp") return (b.profile.hp || 0) - (a.profile.hp || 0);
          if (state.unitSort === "armor") return (b.profile.armor_absorption_pct || 0) - (a.profile.armor_absorption_pct || 0);
          const rOrder = { 章节首领: 0, 首领: 1, 精英: 2 };
          const ra = rOrder[a.profile.rank_zh] ?? 3;
          const rb = rOrder[b.profile.rank_zh] ?? 3;
          return ra - rb || (b.profile.hp || 0) - (a.profile.hp || 0);
        });

      sidebar.innerHTML = `
        <div class="sidebar-controls">
          ${moduleNavHtml}
          <input type="text" id="unitSearchInp" placeholder="搜敌人名 / 英文名..." value="${esc(state.unitQuery)}">
        </div>
        <div class="sidebar-list">
          <div class="sb-section">
            <div class="sb-section-title"><span>👹 按敌人阶级筛选</span></div>
            <div class="sb-facet-list">
              ${ranks
                .map((rk) => {
                  const cnt = allProfileUnits.filter((u) => rk === "all" || (u.profile.rank_zh || "普通") === rk).length;
                  return `<button class="sb-facet-btn ${state.unitRankFilter === rk ? "active" : ""}" data-urk="${esc(rk)}">
                    <span>${rk === "all" ? "全部战斗单位" : esc(rk)}</span><span class="sb-count">${cnt}</span>
                  </button>`;
                })
                .join("")}
            </div>
          </div>
          <div class="sb-section">
            <div class="sb-section-title"><span>📊 排序基准</span></div>
            <div class="sb-facet-list">
              <button class="sb-facet-btn ${state.unitSort === "rank" ? "active" : ""}" data-usort="rank"><span>按首领阶级优先</span></button>
              <button class="sb-facet-btn ${state.unitSort === "hp" ? "active" : ""}" data-usort="hp"><span>按 1.0x 核心生命降序</span></button>
              <button class="sb-facet-btn ${state.unitSort === "armor" ? "active" : ""}" data-usort="armor"><span>按护甲减伤比例降序</span></button>
            </div>
          </div>
        </div>
      `;

      const shown = unitsArr.slice(0, 120);
      html = `
        <div class="card card-gold" style="padding:12px 16px">
          <h3 class="card-title" style="font-size:17.5px">敌人与单位 1.0x 冒险/核心面板图鉴（匹配 ${unitsArr.length} 个，展示前 ${shown.length} 个）</h3>
        </div>
        <div class="grid-3">
          ${shown
            .map((u) => {
              const p = u.profile;
              return `
                <div class="card" style="cursor:pointer;margin:0" onclick="RTApp.openUnit(${u.uid})">
                  <div style="display:flex;justify-content:space-between">
                    <span class="badge badge-gold">${esc(p.rank_zh || "普通")}</span>
                    <span class="badge badge-red">${esc(p.hp)} HP · 甲${esc(p.armor_absorption_pct)}% · 偏${esc(p.deflection)}</span>
                  </div>
                  <div style="font-size:15px;font-weight:700;color:var(--text-main);margin-top:6px">${esc(u.name)}</div>
                  <div style="font-size:12.5px;color:var(--text-dim);margin-top:4px">闪避 ${p.dodge_base}% · 招架 ${p.parry_base}% · 技能 ${(p.skills || []).length} 项</div>
                </div>
              `;
            })
            .join("")}
        </div>
      `;
    }

    // -----------------------------------------------------------------------
    // CATALOG SUB 4: AST AUDIT & ERRATA
    // -----------------------------------------------------------------------
    else {
      const qa = state.auditQuery.trim().toLowerCase();
      const astList = (CoreMeta.astAudit || []).filter((a) => !qa || JSON.stringify(a).toLowerCase().includes(qa));
      const errList = (CoreMeta.errata || []).filter((e) => !qa || JSON.stringify(e).toLowerCase().includes(qa));

      sidebar.innerHTML = `
        <div class="sidebar-controls">
          ${moduleNavHtml}
          <input type="text" id="auditSearchInp" placeholder="检索勘误装备名 / 纠错关键词..." value="${esc(state.auditQuery)}">
        </div>
        <div class="sidebar-list">
          <div class="sb-section">
            <div class="sb-section-title"><span>区块快速跳转</span></div>
            <div class="sb-facet-list">
              <button class="sb-facet-btn" onclick="RTApp.scrollToId('sec-ast-audit')"><span>🔬 官方面板 AST 算式勘误</span><span class="sb-count">${astList.length}</span></button>
              <button class="sb-facet-btn" onclick="RTApp.scrollToId('sec-errata-list')"><span>🛡 实证防复发纠错库</span><span class="sb-count">${errList.length}</span></button>
            </div>
          </div>
        </div>
      `;

      html = `
        <div class="section-heading" id="sec-ast-audit"><span>官方面板说明 vs 底层蓝图 AST 自动对账发现（${astList.length} 项隐藏属性修正）</span></div>
        <div class="grid-2">
          ${astList
            .map(
              (a) => `
                <div class="card card-gold" style="margin:0">
                  <div style="display:flex;justify-content:space-between">
                    <span class="entity-chip" onclick="RTApp.openItem('${esc(a.entity_id)}')">${esc(a.name_zh)} (${esc(a.entity_id)})</span>
                    <span class="badge badge-red">${esc(a.issue_kind)}</span>
                  </div>
                  <div style="font-size:13px;color:var(--text-sec);margin-top:6px">面板原文：${esc(a.tooltip_text)}</div>
                  <div style="font-size:13.5px;color:#72e5ab;margin-top:4px"><strong>蓝图真值：</strong>${esc(a.blueprint_ast_truth)}</div>
                </div>
              `
            )
            .join("")}
        </div>
        <div class="section-heading" id="sec-errata-list"><span>${errList.length} 条全项目高价值实证纠错记录（防复发知识库）</span></div>
        ${errList
          .map(
            (e) => `
              <div class="card" style="padding:12px 16px">
                <div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap">
                  <strong style="color:var(--gold-bright)">[${esc(e.id)}] ${esc(e.title)}</strong>
                  <span class="badge badge-cyan">${esc(e.grade)} · ${esc(e.version)}</span>
                </div>
                <div style="margin-top:5px"><strong>核实结论：</strong>${esc(e.conclusion)}</div>
                <div style="margin-top:3px;font-size:13px;color:#ff8e8e"><strong>避坑提示：</strong>${esc(e.pitfall)}</div>
              </div>
            `
          )
          .join("")}
      `;
    }

    content.innerHTML = html;

    sidebar.querySelectorAll("[data-cs]").forEach((btn) => {
      btn.onclick = () => { state.catSub = btn.getAttribute("data-cs"); renderAll(); };
    });
    const bindResetPageFacet = (attr, prop) => {
      sidebar.querySelectorAll(`[${attr}]`).forEach((btn) => {
        btn.onclick = () => {
          state[prop] = btn.getAttribute(attr);
          state.itemPage = 1;
          renderAll();
        };
      });
    };
    bindResetPageFacet("data-iactf", "itemAct");
    bindResetPageFacet("data-icatf", "itemCat");
    bindResetPageFacet("data-irarf", "itemRarity");
    bindResetPageFacet("data-itagf", "itemTag");
    sidebar.querySelectorAll("[data-vfac]").forEach((btn) => {
      btn.onclick = () => { state.vendorFaction = btn.getAttribute("data-vfac"); renderAll(); };
    });
    sidebar.querySelectorAll("[data-urk]").forEach((btn) => {
      btn.onclick = () => { state.unitRankFilter = btn.getAttribute("data-urk"); renderAll(); };
    });
    sidebar.querySelectorAll("[data-usort]").forEach((btn) => {
      btn.onclick = () => { state.unitSort = btn.getAttribute("data-usort"); renderAll(); };
    });

    const resetBtn = document.getElementById("itResetFiltersBtn");
    if (resetBtn) {
      resetBtn.onclick = () => {
        state.itemCat = "all";
        state.itemAct = "all";
        state.itemRarity = "all";
        state.itemTag = "all";
        state.itemQuery = "";
        state.itemPage = 1;
        renderAll();
      };
    }
    const itInp = document.getElementById("itSearchInp");
    if (itInp) itInp.oninput = (e) => { state.itemQuery = e.target.value; state.itemPage = 1; renderAll(); };
    const npcChk = document.getElementById("itNpcChk");
    if (npcChk) npcChk.onchange = (e) => { state.itemIncludeNpc = e.target.checked; state.itemPage = 1; renderAll(); };
    const vdInp = document.getElementById("vdSearchInp");
    if (vdInp) vdInp.oninput = (e) => { state.vendorQuery = e.target.value; renderAll(); };
    const vdPf = document.getElementById("vdPfRange");
    if (vdPf) vdPf.oninput = (e) => { state.vendorMaxPf = Number(e.target.value) || 0; renderAll(); };
    const unitInp = document.getElementById("unitSearchInp");
    if (unitInp) unitInp.oninput = (e) => { state.unitQuery = e.target.value; renderAll(); };
    const audInp = document.getElementById("auditSearchInp");
    if (audInp) audInp.oninput = (e) => { state.auditQuery = e.target.value; renderAll(); };
  }

  window.RTApp.setItemView = function (v) {
    state.itemView = v;
    state.itemPage = 1;
    renderAll();
  };

  // =========================================================================
  // WORKSPACE 4: COLONIES & KORONUS ATLAS (With Left Sidebar Facets)
  // =========================================================================
  function renderWorld(shell, sidebar, content) {
    shell.classList.remove("single-col");
    sidebar.style.display = "flex";

    const colData = World.colonies || {};
    const colNames = ["all", "加努斯", "达戈努斯", "基亚瓦伽马", "荒寂岩地", "维亚波斯六号星"];

    sidebar.innerHTML = `
      <div class="sidebar-controls">
        <div class="sb-facet-list">
          <button class="sb-facet-btn ${state.worldSub === "colonies" ? "active" : ""}" data-ws="colonies"><span>🏛 六大殖民地项目与事件</span><span class="sb-count">177项</span></button>
          <button class="sb-facet-btn ${state.worldSub === "resources" ? "active" : ""}" data-ws="resources"><span>⛏ 11 种战略资源矿点反查</span><span class="sb-count">11种</span></button>
          <button class="sb-facet-btn ${state.worldSub === "systems" ? "active" : ""}" data-ws="systems"><span>🪐 科罗努斯 64 星系图鉴</span><span class="sb-count">64系</span></button>
          <button class="sb-facet-btn ${state.worldSub === "rumors" ? "active" : ""}" data-ws="rumors"><span>📜 支线传闻与失效时间窗</span><span class="sb-count">95条</span></button>
        </div>
        ${state.worldSub === "systems" ? `<input type="text" id="sysSearchInp" placeholder="搜星系 / 行星 / 资源 / 掉落..." value="${esc(state.sysQuery)}">` : ""}
      </div>
      <div class="sidebar-list">
        ${state.worldSub === "colonies" ? `
          <div class="sb-section">
            <div class="sb-section-title"><span>按殖民地筛选项目</span></div>
            <div class="sb-facet-list">
              ${colNames.map((c) => {
                const cnt = (colData.projects || []).filter((p) => c === "all" || (p.colonies_zh || []).some((x) => x.includes(c))).length;
                return `<button class="sb-facet-btn ${state.colonyFilter === c ? "active" : ""}" data-colf="${esc(c)}"><span>${c === "all" ? "全部殖民地与全局" : esc(c)}</span><span class="sb-count">${cnt}</span></button>`;
              }).join("")}
            </div>
          </div>
        ` : state.worldSub === "systems" ? `
          <div class="sb-section">
            <div class="sb-section-title"><span>按推荐探索章节筛选</span></div>
            <div class="sb-facet-list">
              <button class="sb-facet-btn ${state.sysAct === "all" ? "active" : ""}" data-sact="all"><span>全部科罗努斯星系</span><span class="sb-count">${(World.starSystems || []).length}</span></button>
              <button class="sb-facet-btn ${state.sysAct === "2" ? "active" : ""}" data-sact="2"><span>第 2 章可探索星系</span><span class="sb-count">${(World.starSystems || []).filter((s) => s.recommended_act === 2).length}</span></button>
              <button class="sb-facet-btn ${state.sysAct === "4" ? "active" : ""}" data-sact="4"><span>第 4 章高危星系</span><span class="sb-count">${(World.starSystems || []).filter((s) => s.recommended_act === 4).length}</span></button>
            </div>
          </div>
        ` : ""}
      </div>
    `;

    let html = "";
    if (state.worldSub === "colonies") {
      const projs = (colData.projects || []).filter(
        (p) => state.colonyFilter === "all" || (p.colonies_zh || []).some((c) => c.includes(state.colonyFilter))
      );
      html = `
        <div class="card card-gold">
          <h3 class="card-title">六大殖民地满收集建设结论（当前显示 ${projs.length} 个项目）</h3>
          <div style="color:var(--text-sec);margin-top:4px">${esc((colData.colony_mechanics_rules || {}).max_collection_findings)}</div>
        </div>
        <div class="grid-2">
          ${projs
            .map((p) => {
              const rq = p.requirements || {};
              const rw = p.rewards || {};
              const preList = [...(rq.built_in_colony || []), ...(rq.built_global || [])].map((x) => x.name_zh);
              const exclList = (rq.not_built_exclusions || []).map((x) => x.name_zh);
              return `
                <div class="card" style="margin:0">
                  <div style="display:flex;justify-content:space-between;gap:8px;margin-bottom:6px">
                    <div>
                      <span class="badge badge-gold">${esc((p.colonies_zh || []).join("/") || "全局")} · ${p.rank}阶</span>
                      <span class="badge badge-green">最早第${p.earliest_act}章</span>
                    </div>
                    ${rw.profit_factor_delta ? `<span class="badge badge-cyan">PF ${rw.profit_factor_delta > 0 ? "+" + rw.profit_factor_delta : rw.profit_factor_delta}</span>` : ""}
                  </div>
                  <h3 class="card-title" style="font-size:16px">${esc(p.name_zh)}</h3>
                  ${preList.length ? `<div style="font-size:12.5px;margin-top:5px;color:#8ad2fc"><strong>前置项目：</strong>${preList.map(esc).join("、")}</div>` : ""}
                  ${exclList.length ? `<div style="font-size:12.5px;margin-top:3px;color:#ff8e8e"><strong>⚠️ 互斥锁死：</strong>若已建「${exclList.map(esc).join(" / ")}」则不可建造！</div>` : ""}
                  ${(rq.resource_costs || []).length ? `<div style="font-size:12.5px;margin-top:3px;color:var(--text-sec)"><strong>消耗资源：</strong>${rq.resource_costs.map((r) => `${esc(r.name_zh)}×${r.count}`).join("、")} ${rq.min_profit_factor ? `(需PF≥${rq.min_profit_factor})` : ""}</div>` : ""}
                  <div style="margin-top:8px;padding-top:6px;border-top:1px solid var(--border-subtle);font-size:13px">
                    ${(rw.items || []).map((it) => `<span class="entity-chip" onclick="RTApp.openItem('${esc(it.item_guid)}')">🎁 ${esc(it.name_zh)} ×${it.count}</span>`).join("")}
                    ${(rw.global_features || []).map((gf) => `<div style="color:#72e5ab;margin-top:3px">★ 全局队伍被动：<strong>${esc(gf.name_zh)}</strong> — ${esc(gf.effect_zh)}</div>`).join("")}
                    ${(rw.colony_traits || []).map((ct) => `<div style="color:var(--gold-bright);margin-top:3px">◆ 殖民地特性：<strong>${esc(ct.name_zh)}</strong> — ${esc(ct.effect_zh)}</div>`).join("")}
                    ${(rw.reputation_gains || []).length ? `<div style="color:#cfb2ff;margin-top:3px">声望：${rw.reputation_gains.map((r) => `${esc(r.faction_zh)} +${r.points}`).join("、")}</div>` : ""}
                  </div>
                </div>
              `;
            })
            .join("")}
        </div>
        <div class="section-heading"><span>50 个殖民地事件速查表</span></div>
        <div class="grid-3">
          ${(colData.events || [])
            .map(
              (ev) => `
                <div class="card" style="padding:10px 14px;margin:0">
                  <span class="badge badge-purple">${esc(ev.exclusive_colony_zh)}</span>
                  <div style="font-weight:700;color:var(--gold-bright);margin-top:4px">${esc(ev.name_zh)}</div>
                  <div style="font-size:12.5px;color:var(--text-sec);margin-top:4px">${esc(ev.description_zh.slice(0, 120))}</div>
                </div>
              `
            )
            .join("")}
        </div>
      `;
    } else if (state.worldSub === "resources") {
      html = `
        <div class="grid-2">
          ${(colData.resources || [])
            .map(
              (r) => `
                <div class="card" style="margin:0">
                  <h3 class="card-title">${esc(r.name_zh)}</h3>
                  <div style="font-size:13px;color:var(--text-sec);margin-bottom:8px">${esc(r.description_zh)}</div>
                  <div style="font-size:13px"><strong>行星采矿与探索点来源（${(r.planet_sources || []).length} 处）：</strong></div>
                  <div style="max-height:180px;overflow-y:auto;margin-top:4px">
                    ${(r.planet_sources || []).length
                      ? r.planet_sources.map((ps) => `<div style="font-size:12.5px;padding:3px 0;border-bottom:1px dashed var(--border-subtle)">🪐 <strong>${esc(ps.system_zh)}</strong> · ${esc(ps.planet_zh)} — <span style="color:#72e5ab">+${ps.count}</span> (${esc(ps.source)})</div>`).join("")
                      : '<span style="color:var(--text-dim)">主要由殖民地项目或剧情产出</span>'}
                  </div>
                  ${(r.project_producers || []).length ? `<div style="margin-top:8px;font-size:12.5px;color:var(--gold-bright)"><strong>产出该资源的殖民项目：</strong>${r.project_producers.map((p) => `${esc(p.colony)}·${esc(p.project)}(+${p.count})`).join("、")}</div>` : ""}
                </div>
              `
            )
            .join("")}
        </div>
      `;
    } else if (state.worldSub === "systems") {
      const q = state.sysQuery.trim().toLowerCase();
      const syss = (World.starSystems || []).filter((s) => {
        if (state.sysAct !== "all" && String(s.recommended_act) !== state.sysAct) return false;
        if (!q) return true;
        return JSON.stringify(s).toLowerCase().includes(q);
      });
      html = `
        <div class="grid-2">
          ${syss
            .map(
              (s) => `
                <div class="card" style="margin:0">
                  <div style="display:flex;justify-content:space-between;gap:8px">
                    <h3 class="card-title">${esc(s.name_zh)}</h3>
                    <div>
                      <span class="badge badge-green">推荐第${s.recommended_act}章</span>
                      <span class="badge badge-red">CR ${s.cr}</span>
                    </div>
                  </div>
                  ${s.space_combat_name_zh ? `<div style="margin-top:4px;font-size:12.5px;color:#ff9b9b">🚀 含虚空海战：${esc(s.space_combat_name_zh)}</div>` : ""}
                  <div style="margin-top:8px">
                    ${(s.planets || [])
                      .map(
                        (pl) => `
                          <div style="padding:7px 10px;background:var(--bg-deep);border:1px solid var(--border-subtle);border-radius:6px;margin-bottom:6px;font-size:12.5px">
                            <div style="display:flex;justify-content:space-between">
                              <strong style="color:#8ad2fc">🪐 ${esc(pl.name_zh)}</strong>
                              <span style="color:var(--text-dim)">${esc(pl.planet_type)}</span>
                            </div>
                            ${(pl.extractor_resources || []).length ? `<div style="color:#72e5ab;margin-top:3px">⛏ 采矿机资源：${pl.extractor_resources.map((r) => `${esc(r.name_zh)}×${r.count}`).join("、")}</div>` : ""}
                            ${(pl.points_of_interest || []).map((poi) => `<div style="margin-top:3px;color:var(--text-sec)">📍 ${esc(poi.name_zh)}：${(poi.rewards_summary || []).map(esc).join("；")}${(poi.items || []).map((it) => `<span class="entity-chip" onclick="RTApp.openItem('${esc(it.item_guid)}')">${esc(it.name_zh)}</span>`).join("")}</div>`).join("")}
                          </div>
                        `
                      )
                      .join("")}
                  </div>
                </div>
              `
            )
            .join("")}
        </div>
      `;
    } else {
      const sw = World.sideAndWindows || {};
      const wins = sw.chapter_cutoff_windows || [];
      const sides = Object.values(sw.side_quests_and_rumors || {});
      html = `
        <div class="section-heading"><span>18 个跨章任务失效时间窗（进入下一章前必查清单）</span></div>
        <div class="grid-2">
          ${wins
            .map(
              (w) => `
                <div class="card card-danger" style="margin:0;padding:12px 14px">
                  <strong style="color:#ffadad">${esc(w[0])} → ${esc(w[1])}</strong>
                  <div style="font-size:13px;margin-top:4px">${esc(w[2])}</div>
                  ${w[3] ? `<div style="font-size:12px;color:var(--gold-bright);margin-top:4px">${esc(w[3])}</div>` : ""}
                </div>
              `
            )
            .join("")}
        </div>
        <div class="section-heading"><span>95 条支线任务与星域传闻核查表</span></div>
        <div class="grid-2">
          ${sides
            .map(
              (sq) => `
                <div class="card" style="margin:0;padding:12px 14px">
                  <div style="display:flex;justify-content:space-between">
                    <strong style="color:var(--gold-bright)">${esc(sq.t || sq.n || "支线")}</strong>
                    <span class="badge badge-cyan">${esc(sq.c || sq.ch || "")}</span>
                  </div>
                  <div style="font-size:13px;color:var(--text-sec);margin-top:5px">${esc(sq.d || sq.r || JSON.stringify(sq).slice(0, 180))}</div>
                </div>
              `
            )
            .join("")}
        </div>
      `;
    }

    content.innerHTML = html;
    sidebar.querySelectorAll("[data-ws]").forEach((btn) => {
      btn.onclick = () => { state.worldSub = btn.getAttribute("data-ws"); renderAll(); };
    });
    sidebar.querySelectorAll("[data-colf]").forEach((btn) => {
      btn.onclick = () => { state.colonyFilter = btn.getAttribute("data-colf"); renderAll(); };
    });
    sidebar.querySelectorAll("[data-sact]").forEach((btn) => {
      btn.onclick = () => { state.sysAct = btn.getAttribute("data-sact"); renderAll(); };
    });
    const sysInp = document.getElementById("sysSearchInp");
    if (sysInp) sysInp.oninput = (e) => { state.sysQuery = e.target.value; renderAll(); };
  }

  // =========================================================================
  // WORKSPACE 5: ADVENTURE/CORE BD ACADEMY
  //   - Persistent Character-Grouped Left Sidebar across ALL sub-views
  //   - Tier-segmented (Lv 1-15 / 16-35 / 36-55) & 1-Screen Compact Cheat-Sheet Mode
  //   - 13-Skill x 6-Member Party Coverage Matrix
  // =========================================================================
  function renderBuilds(shell, sidebar, content) {
    shell.classList.remove("single-col");
    sidebar.style.display = "flex";

    const masterList = Builds.masterBuilds || [];
    const archiveList = Builds.historicalArchive || [];
    const pfFeatCount = FEATURE_LIST.filter((f) => f.pf).length;
    const moduleNavHtml = `
      <div class="sb-facet-list">
        <button class="sb-facet-btn ${state.bdSub === "master" ? "active" : ""}" data-bs="master"><span>⚔ 1–55级核心精修 BD</span><span class="sb-count">${masterList.length}套</span></button>
        <button class="sb-facet-btn ${state.bdSub === "features" ? "active" : ""}" data-bs="features"><span>📖 能力·天赋·特性总表</span><span class="sb-count">${state.featIncludeEnemy ? FEATURE_LIST.length : pfFeatCount}条</span></button>
        <button class="sb-facet-btn ${state.bdSub === "parties" ? "active" : ""}" data-bs="parties"><span>🛡 6人协同配队与检定矩阵</span><span class="sb-count">${(Builds.parties || []).length}套</span></button>
        <button class="sb-facet-btn ${state.bdSub === "starship" ? "active" : ""}" data-bs="starship"><span>🚀 旗舰海战与舰桥六岗位</span><span class="sb-count">3阶</span></button>
        <button class="sb-facet-btn ${state.bdSub === "archive" ? "active" : ""}" data-bs="archive"><span>📚 外部作者历史归档</span><span class="sb-count">${archiveList.length}套</span></button>
      </div>
    `;

    let html = "";

    // -----------------------------------------------------------------------
    // BD SUB 1: 33 MASTER 1-55 BUILDS (100% Every Entry Hyperlinked to Feature / Item Modal)
    // -----------------------------------------------------------------------
    if (state.bdSub === "master") {
      const qBd = state.bdQuery.trim().toLowerCase();
      const filteredMaster = masterList.filter((b) => {
        if (!qBd) return true;
        return (b.subject_zh + " " + b.role_summary_zh + " " + b.tier1_archetype_zh + " " + b.tier2_archetype_zh + " " + b.origin_zh).toLowerCase().includes(qBd);
      });
      const cur = BUILD_BY_ID.get(state.selectedBuildId) || filteredMaster[0] || masterList[0];

      sidebar.innerHTML = `
        <div class="sidebar-controls">
          ${moduleNavHtml}
          <input type="text" id="bdSearchInp" placeholder="搜角色 / 职业 / 灵能 / 流派..." value="${esc(state.bdQuery)}">
        </div>
        <div class="sidebar-list">
          ${CHARACTER_TIERS.map((ct) => {
            const tierBuilds = filteredMaster.filter((b) => ct.subjects.includes(b.subject_zh));
            if (!tierBuilds.length) return "";
            const hasActive = tierBuilds.some((b) => b.build_id === cur.build_id);
            return `
              <details class="sb-char-tier" ${hasActive || qBd || ct.tierId !== "late" ? "open" : ""}>
                <summary>${esc(ct.title)} (${tierBuilds.length})</summary>
                <div style="padding:4px 6px">
                  ${ct.subjects
                    .map((subj) => {
                      const sBuilds = tierBuilds.filter((b) => b.subject_zh === subj);
                      if (!sBuilds.length) return "";
                      return `
                        ${ct.subjects.length > 1 && sBuilds.length > 1 ? `<div class="sb-char-subhead">${esc(subj)} (${sBuilds.length}套)</div>` : ""}
                        ${sBuilds
                          .map((b) => {
                            const reachedLv = bdLevelMarks[b.build_id];
                            return `
                              <div class="step-nav-item ${b.build_id === cur.build_id ? "active" : ""}" onclick="RTApp.goBuild('${esc(b.build_id)}')">
                                <div class="step-nav-body">
                                  <div class="step-nav-meta">
                                    <strong style="color:var(--gold-bright)">${esc(b.subject_zh)}</strong>
                                    <span>${esc(b.tier1_archetype_zh)}→${esc(b.tier2_archetype_zh)}</span>
                                    ${reachedLv ? `<span style="color:#72e5ab">Lv${reachedLv}</span>` : ""}
                                  </div>
                                  <div class="step-nav-title">${esc(b.role_summary_zh)}</div>
                                </div>
                              </div>
                            `;
                          })
                          .join("")}
                      `;
                    })
                    .join("")}
                </div>
              </details>
            `;
          }).join("")}
        </div>
      `;

      const sp = cur.simulated_lv55_panel || {};
      const dm = sp.derived_combat_metrics || {};
      const reachedLv = bdLevelMarks[cur.build_id] || 0;
      const bdTermMap = buildContextTermMapForMaster(cur);

      const lvRowsAll = cur.level_progression_1_55 || [];
      const lvRowsFiltered = lvRowsAll.filter((r) => {
        if (state.bdTierTab === "t1") return r.level <= 15;
        if (state.bdTierTab === "t2") return r.level >= 16 && r.level <= 35;
        if (state.bdTierTab === "t3") return r.level >= 36;
        return true;
      });

      const t1Nid = cur.tier1_node_id || ROLE_ZH_TO_NID[cur.tier1_archetype_zh] || "";
      const t2Nid = cur.tier2_node_id || ROLE_ZH_TO_NID[cur.tier2_archetype_zh] || "";
      const t3Nid = cur.tier3_node_id || ROLE_ZH_TO_NID["典范"] || "981";
      const hwNid = cur.homeworld_node_id || "";
      const orNid = cur.origin_node_id || "";
      const cgNodes = cur.chargen_stat_nodes || [];

      html = `
        <div class="card card-gold">
          <div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;align-items:flex-start">
            <div>
              <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:6px;align-items:center">
                <span class="badge badge-gold">${esc(cur.subject_zh)}</span>
                <span class="badge badge-green">${esc(cur.game_version)} · ${esc(cur.difficulty_target)}</span>
                ${t1Nid ? `<span class="badge badge-cyan clickable-feat" onclick="RTApp.openFeature('${esc(t1Nid)}', event)" title="点击查看一阶职业说明">${esc(cur.tier1_archetype_zh)}</span>` : `<span class="badge badge-cyan">${esc(cur.tier1_archetype_zh)}</span>`}
                <span style="color:var(--text-dim);font-size:12px">→</span>
                ${t2Nid ? `<span class="badge badge-cyan clickable-feat" onclick="RTApp.openFeature('${esc(t2Nid)}', event)" title="点击查看二阶职业说明">${esc(cur.tier2_archetype_zh)}</span>` : `<span class="badge badge-cyan">${esc(cur.tier2_archetype_zh)}</span>`}
                <span style="color:var(--text-dim);font-size:12px">→</span>
                <span class="badge badge-cyan clickable-feat" onclick="RTApp.openFeature('${esc(t3Nid)}', event)" title="点击查看三阶典范说明">典范</span>
                ${cur.homeworld_zh ? (hwNid ? `<span class="badge badge-dim clickable-feat" onclick="RTApp.openFeature('${esc(hwNid)}', event)" title="点击查看母星特性与专属天赋">${esc(cur.homeworld_zh)}</span>` : `<span class="badge badge-dim">${esc(cur.homeworld_zh)}</span>`) : ""}
                ${cur.origin_zh ? (orNid ? `<span class="badge badge-purple clickable-feat" onclick="RTApp.openFeature('${esc(orNid)}', event)" title="点击查看出身特性与专属天赋">${esc(cur.origin_zh)}</span>` : `<span class="badge badge-purple">${esc(cur.origin_zh)}</span>`) : ""}
              </div>
              <h1 class="card-title" style="font-size:21px">${esc(cur.role_summary_zh)}</h1>
              <div style="color:var(--text-dim);font-size:12.5px;margin-top:2px">方案代号：${esc(cur.title_zh)} · 推荐信念：${esc(cur.recommended_conviction_zh)}</div>
            </div>
            <div style="display:flex;gap:6px;flex-wrap:wrap">
              <button class="map-ctrl-btn" onclick="RTApp.scrollToId('sec-bd-gear')">查看分章毕业配装 ↓</button>
              <button class="map-ctrl-btn active" onclick="RTApp.scrollToId('sec-bd-levels')">直达 1–55 加点表 ↓</button>
            </div>
          </div>
          ${cgNodes.length ? `<div style="margin-top:8px;font-size:13px;color:#72e5ab"><strong>🧬 初始属性加点 (+5)：</strong>${cgNodes.map((cg) => `<span class="badge badge-green clickable-feat" style="margin:2px" onclick="RTApp.openFeature('${esc(cg.node_id)}', event)" title="点击查看属性说明">${esc(cg.name_zh)} +5</span>`).join("")}</div>` : ""}
          <div style="padding:10px 12px;background:var(--bg-deep);border-radius:6px;margin:10px 0 8px;line-height:1.72"><strong>⚡ 实战首轮输出/辅助循环：</strong>${linkifyBuildProseHtml(cur.core_turn_rotation_zh, bdTermMap)}</div>
          <div style="padding:8px 12px;background:var(--crimson-bg);border-left:3px solid var(--crimson);font-size:13.5px;line-height:1.7"><strong>⚠️ 冒险/核心难度避坑：</strong>${linkifyBuildProseHtml(cur.core_difficulty_warning_zh, bdTermMap)}</div>
        </div>

        <div class="card">
          <h3 class="card-title" style="font-size:15.5px;margin-bottom:8px">55 级满配模拟战斗面板（含毕业装备固定属性加成 · 点击任意属性或技能查看派生规则）</h3>
          <div class="stat-strip">
            ${(sp.characteristic_nodes && sp.characteristic_nodes.length
              ? sp.characteristic_nodes
              : Object.entries(sp.characteristics_zh || {}).map(([k, v]) => ({ stat_zh: k, value: v, node_id: STAT_ZH_TO_NID[k] || "" }))
            )
              .map(
                (st) => `<div class="stat-pill ${st.node_id ? "clickable-feat" : ""}" ${st.node_id ? `onclick="RTApp.openFeature('${esc(st.node_id)}', event)" title="点击查看「${esc(st.stat_zh)}」检定与战斗派生规则"` : ""}>
                  <span class="stat-pill-lbl">${esc(st.stat_zh)}</span>
                  <span class="stat-pill-val">${st.value}</span>
                </div>`
              )
              .join("")}
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px">
            <span class="badge badge-cyan clickable-feat" onclick="RTApp.openFeature('2', event)" title="点击查看弹道技能命中与暴击溢出说明">有效射程命中 ${dm.base_ranged_hit_within_effective_pct}%（暴击溢出 +${dm.ranged_crit_overflow_bonus_pct}%）</span>
            <span class="badge badge-cyan clickable-feat" onclick="RTApp.openFeature('4', event)" title="点击查看感知闪避穿透说明">远程闪避穿透 -${dm.ranged_dodge_reduction_pct}% / 近战 -${dm.melee_dodge_reduction_pct}%</span>
            <span class="badge badge-cyan clickable-feat" onclick="RTApp.openFeature('3', event)" title="点击查看敏捷基础闪避说明">无甲基础闪避 ${dm.unarmored_base_dodge_pct}%</span>
            ${(sp.top_skills_zh || [])
              .map((sk) => {
                const skNid = sk.node_id || STAT_ZH_TO_NID[sk.skill_zh] || "";
                return `<span class="badge badge-green ${skNid ? "clickable-feat" : ""}" ${skNid ? `onclick="RTApp.openFeature('${esc(skNid)}', event)" title="点击查看「${esc(sk.skill_zh)}」检定说明"` : ""}>主修 ${esc(sk.skill_zh)} ${sk.panel_value}（CR45困难检定通过率 ${sk.core_cr45_hard_check_pass_pct}%）</span>`;
              })
              .join("")}
          </div>
        </div>

        <div class="section-heading" id="sec-bd-levels">
          <span>1–55 级逐级精确加点表${reachedLv ? `（当前标记已升至 Lv ${reachedLv}）` : "（点击任意词条打开完整说明页 · 点击等级号可书签标记进度）"}</span>
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            <button class="map-ctrl-btn ${state.bdCompactMode ? "active" : ""}" onclick="RTApp.setBdCompact(true)">⚡ 精简抄作业视图</button>
            <button class="map-ctrl-btn ${!state.bdCompactMode ? "active" : ""}" onclick="RTApp.setBdCompact(false)">📖 展开行内简介视图</button>
          </div>
        </div>

        <div class="filter-bar" style="justify-content:space-between">
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            ${[
              ["all", "全部 1–55 级"],
              ["t1", `一阶：${cur.tier1_archetype_zh} (Lv 1–15)`],
              ["t2", `二阶：${cur.tier2_archetype_zh} (Lv 16–35)`],
              ["t3", "三阶：典范 (Lv 36–55)"],
            ]
              .map(
                ([k, lbl]) => `<button class="map-ctrl-btn ${state.bdTierTab === k ? "active" : ""}" onclick="RTApp.setBdTierTab('${k}')">${esc(lbl)}</button>`
              )
              .join("")}
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;font-size:11.5px">
            <span class="pick-chip pick-active" style="padding:1px 7px;cursor:default">🔴 主动/英雄技</span>
            <span class="pick-chip pick-talent" style="padding:1px 7px;cursor:default">🟡 职业/典范天赋</span>
            <span class="pick-chip pick-common" style="padding:1px 7px;cursor:default">🔵 通用天赋</span>
            <span class="pick-chip pick-stat" style="padding:1px 7px;cursor:default">🟢 属性/技能+5</span>
          </div>
        </div>

        <table class="lv-table">
          <thead><tr><th>等级(点此书签)</th><th>职业阶级</th><th>自动获得（点击查详情）</th><th>本级选点与备选（点击任意词条打开机制说明页）</th></tr></thead>
          <tbody>
            ${lvRowsFiltered
              .map((row) => {
                const isReached = reachedLv > 0 && row.level <= reachedLv;
                const isNext = reachedLv > 0 && row.level === reachedLv + 1;
                const showDesc = !state.bdCompactMode || Boolean(state.bdExpandedLevels[row.level]);
                const rowTierNid = row.level <= 15 ? t1Nid : row.level <= 35 ? t2Nid : t3Nid;
                const autoList = row.auto_grants && row.auto_grants.length
                  ? row.auto_grants
                  : (row.auto_grants_zh || []).map((nm) => {
                      const fHit = FEATURE_BY_NAME.get(nm);
                      return { node_id: fHit ? fHit.id : "", name_zh: nm };
                    });
                return `
                  <tr id="bd-lv-row-${row.level}" class="${isNext ? "lv-row-current" : isReached ? "lv-row-reached" : ""}">
                    <td class="lv-num" onclick="RTApp.markBdReachedLevel('${esc(cur.build_id)}', ${row.level}, event)" title="点击标记角色已升到 Lv ${row.level}">
                      ${isReached ? "✓ " : isNext ? "▶ " : ""}Lv ${row.level}
                    </td>
                    <td style="width:115px">
                      <span class="badge badge-dim ${rowTierNid ? "clickable-feat" : ""}" ${rowTierNid ? `onclick="RTApp.openFeature('${esc(rowTierNid)}', event)" title="点击查看职业机制说明"` : ""}>${esc(row.tier_zh)}</span>
                    </td>
                    <td style="width:170px">
                      ${autoList
                        .map((ag) =>
                          ag.node_id
                            ? `<span class="badge badge-purple clickable-feat" style="margin:1px" onclick="RTApp.openFeature('${esc(ag.node_id)}', event)" title="点击查看「${esc(ag.name_zh)}」完整机制说明页">${esc(ag.name_zh)}</span>`
                            : `<span class="badge badge-purple" style="margin:1px">${esc(ag.name_zh)}</span>`
                        )
                        .join("")}
                    </td>
                    <td onclick="RTApp.toggleBdLevelExpand(${row.level})" style="cursor:pointer">
                      <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:6px">
                        <div style="flex:1">
                          ${(row.picks || [])
                            .map((pk) => {
                              const [pCls, pTypeLbl] = pickTypeStyle(pk.primary.type_zh);
                              const pNid = pk.primary.node_id !== null && pk.primary.node_id !== undefined ? String(pk.primary.node_id) : "";
                              const altsRes = pk.alternatives_resolved && pk.alternatives_resolved.length
                                ? pk.alternatives_resolved
                                : (pk.alternatives || []).map((anm) => {
                                    const af = FEATURE_BY_NAME.get(anm);
                                    return { node_id: af ? af.id : "", name_zh: anm };
                                  });
                              return `
                                <span class="pick-chip ${pCls}" ${pNid ? `onclick="RTApp.openFeature('${esc(pNid)}', event)" title="点击打开「${esc(pk.primary.name_zh)}」完整机制与关联BD说明页"` : ""}>
                                  <span>${esc(pk.primary.name_zh)}</span>
                                  <small style="opacity:0.78;font-weight:400">(${esc(pTypeLbl)})</small>
                                </span>
                                ${altsRes.length
                                  ? `<span style="font-size:11.5px;color:var(--text-dim);margin-right:2px">备选:</span>${altsRes
                                      .map((al) =>
                                        al.node_id
                                          ? `<span class="alt-pick-chip" onclick="RTApp.openFeature('${esc(al.node_id)}', event)" title="点击查看备选词条「${esc(al.name_zh)}」说明页">${esc(al.name_zh)}</span>`
                                          : `<span class="alt-pick-chip">${esc(al.name_zh)}</span>`
                                      )
                                      .join("")}`
                                  : ""}
                              `;
                            })
                            .join("")}
                        </div>
                        ${state.bdCompactMode && (row.picks || []).some((pk) => pk.primary.description_zh)
                          ? `<span style="font-size:11px;color:var(--text-dim);white-space:nowrap;padding-top:3px" title="点击行空白处展开/收起行内效果摘要">${showDesc ? "▴收起" : "▾摘要"}</span>`
                          : ""}
                      </div>
                      ${showDesc
                        ? (row.picks || [])
                            .filter((pk) => pk.primary.description_zh)
                            .map((pk) => {
                              const pNid = pk.primary.node_id !== null && pk.primary.node_id !== undefined ? String(pk.primary.node_id) : "";
                              return `<div style="font-size:12.5px;color:var(--text-sec);margin-top:4px;padding-left:8px;border-left:2px solid var(--border-gold)">
                                <strong style="color:var(--gold-bright);cursor:pointer" ${pNid ? `onclick="RTApp.openFeature('${esc(pNid)}', event)"` : ""}>${esc(pk.primary.name_zh)} ↗：</strong>${nl2br(pk.primary.description_zh.slice(0, 260))}
                              </div>`;
                            })
                            .join("")
                        : ""}
                    </td>
                  </tr>
                `;
              })
              .join("")}
          </tbody>
        </table>

        <div class="section-heading" id="sec-bd-gear"><span>分章节装备平滑过渡与仿生植入物（点击装备查看入手途径）</span></div>
        <div class="grid-2">
          ${Object.entries(cur.gear_progression || {})
            .map(
              ([stage, slots]) => `
                <div class="card" style="margin:0">
                  <strong style="color:var(--gold-bright);font-size:15px">${esc(stage)}</strong>
                  <div style="margin-top:8px">
                    ${slots
                      .map(
                        (sl) => `
                          <div style="padding:4px 0;border-bottom:1px dashed var(--border-subtle);font-size:13px">
                            <span style="color:var(--text-dim);display:inline-block;min-width:95px">${esc(sl.slot_zh)}</span>
                            ${sl.items
                              .map((it) =>
                                it.guid
                                  ? `<span class="entity-chip" onclick="RTApp.openItem('${esc(it.guid)}')">${esc(it.name_zh)} <small>(${esc(it.earliest_act_zh)})</small></span>`
                                  : `<span class="badge badge-dim">${esc(it.name_zh)}</span>`
                              )
                              .join("")}
                          </div>
                        `
                      )
                      .join("")}
                  </div>
                </div>
              `
            )
            .join("")}
        </div>
      `;
    }

    // -----------------------------------------------------------------------
    // BD SUB 1.5: UNIFIED ABILITY / TALENT / FEATURE COMPENDIUM TABLE (3,136 Entries)
    // -----------------------------------------------------------------------
    else if (state.bdSub === "features") {
      const basePool = state.featIncludeEnemy ? FEATURE_LIST : FEATURE_LIST.filter((f) => f.pf);
      const enemyHiddenCount = FEATURE_LIST.length - pfFeatCount;

      const grpCounts = { all: basePool.length };
      const tagCounts = {};
      const scaleCounts = {};
      basePool.forEach((f) => {
        grpCounts[f.grp] = (grpCounts[f.grp] || 0) + 1;
        (f.tags || []).forEach((tg) => {
          tagCounts[tg] = (tagCounts[tg] || 0) + 1;
        });
        (f.scale || []).forEach((sc) => {
          scaleCounts[sc.node_id] = (scaleCounts[sc.node_id] || 0) + 1;
        });
      });

      const qF = state.featQuery.trim().toLowerCase();
      const filteredFeats = basePool
        .filter((f) => {
          if (state.featGroup !== "all" && f.grp !== state.featGroup) return false;
          if (state.featTag !== "all" && !(f.tags || []).includes(state.featTag)) return false;
          if (state.featScaleStat !== "all" && !(f.scale || []).some((sc) => String(sc.node_id) === state.featScaleStat)) return false;
          if (state.featOnlyBdUsed && !f.mCnt && !f.aCnt) return false;
          if (!qF) return true;
          const hay = (
            "#" + f.id + " " + f.n + " " + (f.en || "") + " " + (f.bp || "") + " " + f.t + " " + f.d + " " + (f.tags || []).join(" ")
          ).toLowerCase();
          return hay.includes(qF);
        })
        .sort((a, b) => {
          if (state.featSort === "master_hot") {
            return (b.mCnt - a.mCnt) || (b.aCnt - a.aCnt) || (a.ord - b.ord);
          }
          if (state.featSort === "archive_hot") {
            return (b.aCnt - a.aCnt) || (b.mCnt - a.mCnt) || (a.ord - b.ord);
          }
          return a.ord - b.ord;
        });

      const pageSize = 48;
      const totalPages = Math.max(1, Math.ceil(filteredFeats.length / pageSize));
      if (state.featPage > totalPages) state.featPage = totalPages;
      const pageStart = (state.featPage - 1) * pageSize;
      const pageRows = filteredFeats.slice(pageStart, pageStart + pageSize);

      const archTagGroups = [
        {
          label: "⚔ 16 大基础/进阶/典范职业",
          tags: ["战士", "军官", "特工", "士兵", "刀锋舞者", "监察官", "狂信徒", "首席战士", "先锋", "战术专家", "刺客", "赏金猎人", "战略大师", "行刑者", "格雷托", "典范"],
        },
        {
          label: "🔮 灵能五大学派与使仆协议",
          tags: ["生物系灵能", "占卜系灵能", "炎术系灵能", "圣言系灵能", "控心系灵能", "灵能通用", "使仆体系（DLC2）"],
        },
        {
          label: "🌍 母星 · 出身 · 通用与同伴池",
          tags: ["通用天赋池", "帝国世界", "死亡世界", "铸造世界", "要塞世界", "巢都世界", "虚空之子", "贵族", "海军军官", "星界军指挥官", "政委", "犯罪领主", "国教牧师", "法务官（DLC2）", "操纵者（DLC3）", "导航者", "战斗修女", "技术神甫", "拜死教刺客（DLC1）", "圣迹士（DLC4）", "阿斯塔特", "灵族/暗灵族", "同伴专属"],
        },
      ];

      const scaleStatOptions = [
        ["9", "武器技能"], ["2", "弹道技能"], ["5", "力量"], ["8", "坚韧"], ["3", "敏捷"],
        ["7", "智力"], ["4", "感知"], ["10", "意志"], ["6", "社交"], ["20", "医疗"], ["17", "逻辑"],
      ];

      sidebar.innerHTML = `
        <div class="sidebar-controls">
          ${moduleNavHtml}
          <input type="text" id="featSearchInp" placeholder="搜中英文名 / 效果 / #编号 / 蓝图Key..." value="${esc(state.featQuery)}">
          <label style="display:flex;align-items:center;gap:6px;font-size:12px;color:var(--text-sec);margin-top:4px;cursor:pointer">
            <input type="checkbox" id="featOnlyBdChk" ${state.featOnlyBdUsed ? "checked" : ""}>仅看实战 BD 已选用的热门词条
          </label>
          <label style="display:flex;align-items:center;gap:6px;font-size:12px;color:var(--text-sec);margin-top:2px;cursor:pointer">
            <input type="checkbox" id="featEnemyChk" ${state.featIncludeEnemy ? "checked" : ""}>包含敌方技能与底层状态 (+${enemyHiddenCount})
          </label>
        </div>
        <div class="sidebar-list">
          <div class="sb-section">
            <div class="sb-section-title"><span>📂 按词条类型筛选</span></div>
            <div class="sb-facet-list">
              ${FEATURE_UI_GROUPS.map(
                ([gk, glbl]) => `
                  <button class="sb-facet-btn ${state.featGroup === gk ? "active" : ""}" data-fgrp="${gk}">
                    <span>${glbl}</span>
                    <span class="sb-count">${grpCounts[gk] || 0}</span>
                  </button>
                `
              ).join("")}
            </div>
          </div>

          <div class="sb-section">
            <div class="sb-section-title">
              <span>🏷 按所属职业 / 体系筛选</span>
              ${state.featTag !== "all" ? `<span style="color:var(--gold-bright);cursor:pointer;font-size:11px" data-ftag="all">清除</span>` : ""}
            </div>
            ${archTagGroups
              .map(
                (grp) => `
                  <div style="font-size:11px;color:var(--text-dim);padding:4px 2px 3px;font-weight:700">${esc(grp.label)}</div>
                  <div class="sb-tag-wrap" style="margin-bottom:6px">
                    ${grp.tags
                      .filter((tg) => tagCounts[tg])
                      .map(
                        (tg) => `<button class="sb-tag-pill ${state.featTag === tg ? "active" : ""}" data-ftag="${esc(tg)}">${esc(tg)} <small>(${tagCounts[tg]})</small></button>`
                      )
                      .join("")}
                  </div>
                `
              )
              .join("")}
          </div>

          <div class="sb-section">
            <div class="sb-section-title">
              <span>📈 按受益属性缩放筛选</span>
              ${state.featScaleStat !== "all" ? `<span style="color:var(--gold-bright);cursor:pointer;font-size:11px" data-fscale="all">清除</span>` : ""}
            </div>
            <div class="sb-tag-wrap">
              <button class="sb-tag-pill ${state.featScaleStat === "all" ? "active" : ""}" data-fscale="all">不限缩放</button>
              ${scaleStatOptions
                .filter(([sid]) => scaleCounts[sid])
                .map(
                  ([sid, slbl]) => `<button class="sb-tag-pill ${state.featScaleStat === sid ? "active" : ""}" data-fscale="${sid}">${esc(slbl)} <small>(${scaleCounts[sid]})</small></button>`
                )
                .join("")}
            </div>
          </div>
        </div>
      `;

      const hasActiveFilters =
        state.featQuery || state.featGroup !== "all" || state.featTag !== "all" || state.featScaleStat !== "all" || state.featOnlyBdUsed || state.featIncludeEnemy;

      const pagerHtml =
        totalPages > 1
          ? `<div class="pagination-bar">
              <div style="font-size:12.5px;color:var(--text-sec)">
                显示第 <strong>${pageStart + 1}–${Math.min(filteredFeats.length, pageStart + pageSize)}</strong> 条 / 共匹配 <strong>${filteredFeats.length}</strong> 条词条（第 ${state.featPage} / ${totalPages} 页）
              </div>
              <div style="display:flex;gap:5px;flex-wrap:wrap">
                <button class="map-ctrl-btn" ${state.featPage <= 1 ? "disabled" : ""} onclick="RTApp.setFeaturePage(1)">« 首页</button>
                <button class="map-ctrl-btn" ${state.featPage <= 1 ? "disabled" : ""} onclick="RTApp.setFeaturePage(${state.featPage - 1})">‹ 上一页</button>
                <button class="map-ctrl-btn active">第 ${state.featPage} / ${totalPages} 页</button>
                <button class="map-ctrl-btn" ${state.featPage >= totalPages ? "disabled" : ""} onclick="RTApp.setFeaturePage(${state.featPage + 1})">下一页 ›</button>
                <button class="map-ctrl-btn" ${state.featPage >= totalPages ? "disabled" : ""} onclick="RTApp.setFeaturePage(${totalPages})">末页 »</button>
              </div>
            </div>`
          : "";

      const featTypeChip = (f) => {
        const [pCls] = pickTypeStyle(f.t);
        return `<span class="pick-chip ${pCls}" style="padding:1px 7px;font-size:11.5px;margin:0">${esc(f.t)}</span>`;
      };

      html = `
        <div class="card card-gold" style="padding:13px 16px">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
            <div>
              <h1 class="card-title" style="font-size:19.5px">📖 能力 · 天赋 · 职业 · 母星 · 出身 · 属性与状态资料总表（匹配 ${filteredFeats.length} 条）</h1>
              <div style="font-size:12.5px;color:var(--text-sec);margin-top:3px">
                1.7.2.2639 全蓝图双语对齐 · 点击任意词条可查阅完整动态公式、前置/互斥派生关系链、关联装备及选用该词条的全部实战 BD。
              </div>
            </div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">
              <select id="featSortSel" style="padding:5px 8px;font-size:12.5px">
                <option value="master_hot" ${state.featSort === "master_hot" ? "selected" : ""}>排序：核心 BD 选用热度 ↓</option>
                <option value="archive_hot" ${state.featSort === "archive_hot" ? "selected" : ""}>排序：历史归档选用热度 ↓</option>
                <option value="id_asc" ${state.featSort === "id_asc" ? "selected" : ""}>排序：分类与原始编号 ↑</option>
              </select>
              <button class="map-ctrl-btn ${state.featView === "table" ? "active" : ""}" id="featViewTblBtn">📋 紧凑资料总表</button>
              <button class="map-ctrl-btn ${state.featView === "cards" ? "active" : ""}" id="featViewCardBtn">🃏 详解卡片视图</button>
              ${hasActiveFilters ? `<button class="map-ctrl-btn" onclick="RTApp.resetFeatureFilters()">↺ 重置筛选</button>` : ""}
            </div>
          </div>
          ${state.featGroup !== "all" || state.featTag !== "all" || state.featScaleStat !== "all"
            ? `<div style="margin-top:8px;display:flex;gap:6px;flex-wrap:wrap;font-size:12px">
                ${state.featGroup !== "all" ? `<span class="badge badge-gold">类型：${esc(FEATURE_GROUP_LABEL[state.featGroup] || state.featGroup)}</span>` : ""}
                ${state.featTag !== "all" ? `<span class="badge badge-cyan">体系：${esc(state.featTag)}</span>` : ""}
                ${state.featScaleStat !== "all" ? `<span class="badge badge-green">受益缩放：${esc((FEATURE_BY_ID.get(state.featScaleStat) || {}).n || state.featScaleStat)}</span>` : ""}
              </div>`
            : ""}
        </div>

        ${pagerHtml}

        ${state.featView === "table"
          ? `<table class="lv-table">
              <thead>
                <tr>
                  <th style="width:92px">编号 / 类别</th>
                  <th style="width:205px">词条名称（中 / 英）</th>
                  <th style="width:130px">消耗 / 射程 / 缩放</th>
                  <th style="width:170px">所属体系与解锁来源</th>
                  <th>机制效果摘要（点击行打开完整说明页）</th>
                  <th style="width:110px">实战BD选用</th>
                </tr>
              </thead>
              <tbody>
                ${pageRows
                  .map((f) => {
                    const ab0 = f.ab && f.ab[0] ? f.ab[0] : null;
                    return `
                      <tr style="cursor:pointer" onclick="RTApp.openFeature('${esc(f.id)}', event)">
                        <td>
                          <div style="font-family:var(--font-mono);font-size:11.5px;color:var(--text-dim);margin-bottom:3px">#${esc(f.id)}</div>
                          ${featTypeChip(f)}
                        </td>
                        <td>
                          <strong style="color:var(--gold-bright);font-size:14px">${esc(f.n)}</strong>
                          ${f.en ? `<div style="font-size:11.5px;color:var(--text-dim);margin-top:2px">${esc(f.en)}</div>` : ""}
                          ${!f.pf ? `<span class="badge badge-red" style="margin-top:3px">敌方/底层</span>` : ""}
                        </td>
                        <td style="font-size:12px">
                          ${ab0 ? `<div><span class="badge badge-gold">${ab0.ap} AP</span> <span style="color:var(--text-sec)">${esc(ab0.range_zh)}</span></div>` : ""}
                          ${(f.scale || []).length
                            ? `<div style="margin-top:3px">${f.scale
                                .map(
                                  (sc) => `<span class="badge badge-green clickable-feat" style="margin:1px" onclick="RTApp.openFeature('${esc(sc.node_id)}', event)">📈${esc(sc.name_zh)}</span>`
                                )
                                .join("")}</div>`
                            : !ab0
                            ? `<span style="color:var(--text-dim)">被动 / 常驻</span>`
                            : ""}
                        </td>
                        <td style="font-size:12px">
                          <div>${(f.tags || []).slice(0, 3).map((tg) => `<span class="badge badge-cyan clickable-feat" style="margin:1px" onclick="event.stopPropagation();RTApp.filterFeaturesByTag('${esc(tg)}')">${esc(tg)}</span>`).join("")}</div>
                          ${f.fixLv ? `<div style="color:#72e5ab;margin-top:3px">${esc(f.fixLv.slice(0, 34))}</div>` : f.cond ? `<div style="color:#cfb2ff;margin-top:3px">前置：${esc(f.cond.slice(0, 36))}</div>` : ""}
                        </td>
                        <td style="font-size:13px;color:var(--text-sec);line-height:1.62">
                          ${highlightNumbersHtml(f.d.length > 165 ? f.d.slice(0, 165) + "…" : f.d)}
                        </td>
                        <td style="font-size:12px">
                          ${f.mCnt ? `<div><span class="badge badge-green">核心BD ×${f.mCnt}</span></div>` : ""}
                          ${f.aCnt ? `<div style="margin-top:3px"><span class="badge badge-dim">归档 ×${f.aCnt}</span></div>` : ""}
                          ${!f.mCnt && !f.aCnt ? `<span style="color:var(--text-dim)">—</span>` : ""}
                        </td>
                      </tr>
                    `;
                  })
                  .join("")}
              </tbody>
            </table>`
          : `<div class="grid-2">
              ${pageRows
                .map((f) => {
                  const ab0 = f.ab && f.ab[0] ? f.ab[0] : null;
                  return `
                    <div class="item-card-v2" style="cursor:pointer" onclick="RTApp.openFeature('${esc(f.id)}', event)">
                      <div>
                        <div style="display:flex;justify-content:space-between;gap:6px;flex-wrap:wrap;margin-bottom:5px">
                          <div style="display:flex;gap:5px;align-items:center;flex-wrap:wrap">
                            ${featTypeChip(f)}
                            <span class="badge badge-dim">#${esc(f.id)}</span>
                            ${ab0 ? `<span class="badge badge-gold">${ab0.ap} AP · ${esc(ab0.range_zh)}</span>` : ""}
                          </div>
                          <div>
                            ${f.mCnt ? `<span class="badge badge-green">核心BD ×${f.mCnt}</span>` : ""}
                            ${f.aCnt ? `<span class="badge badge-dim">归档 ×${f.aCnt}</span>` : ""}
                          </div>
                        </div>
                        <strong style="font-size:16px;color:var(--gold-bright)">${esc(f.n)}</strong>
                        ${f.en ? `<span style="font-size:12px;color:var(--text-dim);margin-left:6px">${esc(f.en)}</span>` : ""}
                        <div style="margin-top:6px;font-size:13px;color:var(--text-sec);line-height:1.65">
                          ${highlightNumbersHtml(f.d.length > 210 ? f.d.slice(0, 210) + "…" : f.d)}
                        </div>
                      </div>
                      <div class="item-acq-footer">
                        ${(f.tags || []).slice(0, 4).map((tg) => `<span class="badge badge-cyan clickable-feat" onclick="event.stopPropagation();RTApp.filterFeaturesByTag('${esc(tg)}')">${esc(tg)}</span>`).join("")}
                        ${(f.scale || []).map((sc) => `<span class="badge badge-green clickable-feat" onclick="RTApp.openFeature('${esc(sc.node_id)}', event)">📈${esc(sc.name_zh)}</span>`).join("")}
                        ${(f.mUses || []).slice(0, 2).map((u) => `<span class="entity-chip" onclick="event.stopPropagation();RTApp.goBuild('${esc(u.build_id)}', ${u.first_level || 0})">⚔ ${esc(u.subject_zh)}</span>`).join("")}
                      </div>
                    </div>
                  `;
                })
                .join("")}
            </div>`}

        ${pagerHtml}
      `;
    }

    // -----------------------------------------------------------------------
    // BD SUB 2: 4 CORE 6-PERSON PARTIES + 13-SKILL COVERAGE MATRIX
    // -----------------------------------------------------------------------
    else if (state.bdSub === "parties") {
      sidebar.innerHTML = `
        <div class="sidebar-controls">${moduleNavHtml}</div>
        <div class="sidebar-list">
          <div class="sb-section">
            <div class="sb-section-title"><span>🛡 四套信念 6 人配队快速跳转</span></div>
            <div class="sb-facet-list">
              ${(Builds.parties || [])
                .map(
                  (p, ix) => `<button class="sb-facet-btn" onclick="RTApp.scrollToId('party-card-${ix}')">
                    <span>${esc(p.name_zh)}</span><span class="sb-count">${esc(p.conviction_route)}</span>
                  </button>`
                )
                .join("")}
            </div>
          </div>
          <div class="sb-section">
            <div class="sb-section-title"><span>配队设计硬约束</span></div>
            <div style="font-size:12px;color:var(--text-sec);line-height:1.65;padding:6px 8px;background:var(--bg-card);border-radius:6px">
              • 全队 6 人无缝覆盖全部 <strong>13 项技能检定</strong>（冒险/核心 +20 修正下零死角）<br>
              • 核心独特孤品装备<strong>零抢装冲突</strong><br>
              • 包含明确的亚空间障壁（Veil）预算与首回合清屏行动轴
            </div>
          </div>
        </div>
      `;

      html = (Builds.parties || [])
        .map((p, ix) => {
          const matrixHtml = `
            <div class="skill-matrix-wrap">
              <table class="skill-matrix-table">
                <thead>
                  <tr>
                    <th style="text-align:left;min-width:95px">队员 / 检定分工（点列名看规则）</th>
                    ${ALL_13_SKILLS.map((sk) => {
                      const skNid = STAT_ZH_TO_NID[sk] || "";
                      return `<th class="${skNid ? "clickable-feat" : ""}" ${skNid ? `onclick="RTApp.openFeature('${esc(skNid)}', event)" title="点击查看「${esc(sk)}」检定说明"` : ""}>${esc(sk.replace("知识", ""))}</th>`;
                    }).join("")}
                  </tr>
                </thead>
                <tbody>
                  ${p.members
                    .map((m) => {
                      const assignedSet = new Set(m.assigned_skills || []);
                      return `<tr>
                        <td style="text-align:left;font-weight:700;color:var(--gold-bright);cursor:pointer" onclick="RTApp.goBuild('${esc(m.recommended_build_id)}')">#${m.slot} ${esc(m.character)} ↗</td>
                        ${ALL_13_SKILLS.map((sk) => {
                          const hit = assignedSet.has(sk);
                          const skNid = STAT_ZH_TO_NID[sk] || "";
                          return `<td class="${hit ? "skill-cell-hit clickable-feat" : ""}" ${hit && skNid ? `onclick="RTApp.openFeature('${esc(skNid)}', event)"` : ""}>${hit ? "✓ 主修" : "·"}</td>`;
                        }).join("")}
                      </tr>`;
                    })
                    .join("")}
                </tbody>
              </table>
            </div>
          `;

          return `
            <div class="card card-gold" id="party-card-${ix}">
              <div class="card-header">
                <div>
                  <span class="badge badge-gold">信念路线：${esc(p.conviction_route)}</span>
                  <span class="badge badge-green">13 项技能检定 100% 专精覆盖</span>
                  <h2 class="card-title" style="margin-top:6px">${esc(p.name_zh)}</h2>
                </div>
              </div>
              <div style="font-size:13px;color:#cfb2ff;margin-bottom:10px">🔮 <strong>亚空间障壁策略：</strong>${linkifyBuildProseHtml(p.veil_budget_policy)}</div>
              <div class="grid-3">
                ${p.members
                  .map(
                    (m) => `
                      <div class="card" style="margin:0;padding:11px 13px;background:var(--bg-deep)">
                        <div style="display:flex;justify-content:space-between;align-items:center">
                          <strong style="color:var(--gold-bright)">#${m.slot} ${esc(m.character)}</strong>
                          <span class="entity-chip" onclick="RTApp.goBuild('${esc(m.recommended_build_id)}')">1–55加点 ↗</span>
                        </div>
                        <div style="font-size:13px;margin-top:4px;color:var(--text-sec)">${linkifyBuildProseHtml(m.role)}</div>
                        <div style="margin-top:6px">${m.assigned_skills
                          .map((sk) => {
                            const skNid = STAT_ZH_TO_NID[sk] || "";
                            return `<span class="badge badge-cyan ${skNid ? "clickable-feat" : ""}" style="margin:1px" ${skNid ? `onclick="RTApp.openFeature('${esc(skNid)}', event)" title="点击查看「${esc(sk)}」检定说明"` : ""}>${esc(sk)}</span>`;
                          })
                          .join("")}</div>
                      </div>
                    `
                  )
                  .join("")}
              </div>
              <div class="section-heading" style="margin-top:14px"><span>13 项技能检定职责分工矩阵表</span></div>
              ${matrixHtml}
              <div style="margin-top:10px;font-size:13px;color:#72e5ab">🛡 <strong>孤品装备零冲突分配：</strong>${linkifyBuildProseHtml(p.gear_conflict_resolution)}</div>
              <div class="section-heading" style="margin-top:12px"><span>冒险/核心难度第 1 回合标准行动轴</span></div>
              ${p.round1_action_axis.map((step) => `<div class="phase-row" style="font-size:13.5px">${linkifyBuildProseHtml(step)}</div>`).join("")}
            </div>
          `;
        })
        .join("");
    }

    // -----------------------------------------------------------------------
    // BD SUB 3: STARSHIP BUILDS & BRIDGE POSTS
    // -----------------------------------------------------------------------
    else if (state.bdSub === "starship") {
      const sb = Builds.starshipBuilds || {};
      sidebar.innerHTML = `
        <div class="sidebar-controls">${moduleNavHtml}</div>
        <div class="sidebar-list">
          <div class="sb-section">
            <div class="sb-section-title"><span>🚀 旗舰配装章节导航</span></div>
            <div class="sb-facet-list">
              <button class="sb-facet-btn" onclick="RTApp.scrollToId('sec-ship-hulls')"><span>三大护卫舰舰体对比</span></button>
              <button class="sb-facet-btn" onclick="RTApp.scrollToId('sec-ship-posts')"><span>舰桥六大岗位最优同伴</span></button>
              <button class="sb-facet-btn" onclick="RTApp.scrollToId('sec-ship-stages')"><span>三阶段旗舰标准配装路线</span></button>
            </div>
          </div>
        </div>
      `;

      html = `
        <div class="card card-gold" id="sec-ship-hulls">
          <h2 class="card-title">虚空舰三大护卫舰舰体对比与冒险/核心难度海战配装</h2>
          <div style="color:var(--text-sec);margin-top:4px">${esc(sb.difficulty_baseline)}</div>
        </div>
        <div class="grid-3">
          ${(sb.player_frigate_hulls || [])
            .map(
              (h) => `
                <div class="card" style="margin:0">
                  <strong style="color:var(--gold-bright);font-size:15.5px">${esc(h.name_zh)}</strong>
                  <div style="margin-top:6px;font-size:13px">舰体 ${h.hull_integrity} · 航速 ${h.speed} · 惯性 ${h.inertia} · 炮塔 ${h.turret_rating}</div>
                  <div style="margin-top:4px;font-size:12.5px;color:var(--text-sec)">装甲：艏${h.armor.fore} / 左${h.armor.port} / 右${h.armor.starboard} / 艉${h.armor.aft}</div>
                  <div style="margin-top:4px;font-size:12.5px;color:#8ad2fc">槽位：${(h.weapon_slots || []).join(" + ")}</div>
                </div>
              `
            )
            .join("")}
        </div>
        <div class="section-heading" id="sec-ship-posts"><span>舰桥六大军官岗位最优同伴任命表</span></div>
        <div class="grid-2">
          ${(sb.bridge_officer_posts_guide || [])
            .map(
              (p) => `
                <div class="card" style="margin:0">
                  <div style="display:flex;justify-content:space-between;gap:6px;flex-wrap:wrap">
                    <strong style="color:var(--gold-bright)">${esc(p.post_zh)}</strong>
                    <div>
                      ${(p.governing_skill_zh || "")
                        .split(/\s*\/\s*/)
                        .map((sk) => {
                          const skNid = STAT_ZH_TO_NID[sk.trim()] || "";
                          return `<span class="badge badge-cyan ${skNid ? "clickable-feat" : ""}" style="margin:1px" ${skNid ? `onclick="RTApp.openFeature('${esc(skNid)}', event)" title="点击查看属性/技能说明"` : ""}>${esc(sk.trim())}</span>`;
                        })
                        .join("")}
                    </div>
                  </div>
                  <div style="margin-top:6px;font-size:13px;color:#72e5ab"><strong>最优人选：</strong>${p.best_companions.map(esc).join("、")}</div>
                  <div style="margin-top:4px;font-size:13px;color:var(--text-sec)"><strong>核心专长：</strong>${esc(p.core_key_abilities)}</div>
                </div>
              `
            )
            .join("")}
        </div>
        <div class="section-heading" id="sec-ship-stages"><span>冒险/核心难度三阶段旗舰标准配装路线</span></div>
        ${(sb.core_flagship_stage_builds || [])
          .map(
            (st) => `
              <div class="card">
                <div style="display:flex;justify-content:space-between;flex-wrap:wrap">
                  <strong style="color:var(--gold-bright);font-size:16px">${esc(st.title_zh)}</strong>
                  <span class="badge badge-gold">${esc(st.min_navy_rep_tier)}</span>
                </div>
                <div style="margin:6px 0;color:var(--text-sec)">${esc(st.tactical_focus_zh)}</div>
                ${st.recommended_loadout.map((l) => `<div style="font-size:13.5px;padding:3px 0">• <strong>${esc(l.slot)}：</strong>${esc(l.recommendation)}</div>`).join("")}
              </div>
            `
          )
          .join("")}
      `;
    }

    // -----------------------------------------------------------------------
    // BD SUB 4: EXTERNAL COMMUNITY ARCHIVE BUILDS (Full Per-Level 1..55 Progression + 100% Clickable Links)
    // -----------------------------------------------------------------------
    else {
      const q = state.archiveQuery.trim().toLowerCase();
      const rows = archiveList.filter((p) => {
        if (state.archiveSubjectFilter !== "all" && p.subject_zh !== state.archiveSubjectFilter) return false;
        if (state.archiveTierFilter !== "all" && p.compatibility_tier !== state.archiveTierFilter) return false;
        if (state.archiveAuthorFilter !== "all" && p.author !== state.archiveAuthorFilter) return false;
        if (!q) return true;
        return (p.subject_zh + " " + p.title_zh + " " + p.author + " " + p.tier1_zh + " " + p.tier2_zh).toLowerCase().includes(q);
      });

      const subjCounts = {};
      const authorCounts = {};
      archiveList.forEach((p) => {
        subjCounts[p.subject_zh] = (subjCounts[p.subject_zh] || 0) + 1;
        authorCounts[p.author] = (authorCounts[p.author] || 0) + 1;
      });
      const authors = ["all", ...Array.from(new Set(archiveList.map((p) => p.author)))];
      const curArch = state.selectedArchiveId ? ARCHIVE_BY_ID.get(state.selectedArchiveId) : null;

      sidebar.innerHTML = `
        <div class="sidebar-controls">
          ${moduleNavHtml}
          <input type="text" id="archInp" placeholder="搜方案标题 / 职业关键词..." value="${esc(state.archiveQuery)}">
        </div>
        <div class="sidebar-list">
          ${curArch ? `
            <div class="sb-section">
              <button class="sb-facet-btn active" onclick="RTApp.closeArchiveBuild()" style="width:100%;justify-content:center;font-weight:700">
                <span>← 返回历史归档总览 (${rows.length}套)</span>
              </button>
            </div>
          ` : ""}
          <div class="sb-section">
            <div class="sb-section-title"><span>🔖 版本兼容分级</span></div>
            <div class="sb-facet-list">
              ${[
                ["all", "全部外部归档", archiveList.length],
                ["v1.7_current", "✅ v1.7 最新适配", archiveList.filter((x) => x.compatibility_tier === "v1.7_current").length],
                ["v1.6_compatible", "🔹 v1.6 兼容方案", archiveList.filter((x) => x.compatibility_tier === "v1.6_compatible").length],
                ["legacy_14_15", "🕰 1.4–1.5 历史归档", archiveList.filter((x) => x.compatibility_tier === "legacy_14_15").length],
              ]
                .map(
                  ([k, lbl, cnt]) => `<button class="sb-facet-btn ${state.archiveTierFilter === k ? "active" : ""}" data-atier="${k}">
                    <span>${lbl}</span><span class="sb-count">${cnt}</span>
                  </button>`
                )
                .join("")}
            </div>
          </div>

          <div class="sb-section">
            <div class="sb-section-title"><span>✍️ 按攻略作者筛选</span></div>
            <div class="sb-tag-wrap">
              ${authors
                .map(
                  (au) => `<button class="sb-tag-pill ${state.archiveAuthorFilter === au ? "active" : ""}" data-aauth="${esc(au)}">${au === "all" ? `全部作者 (${archiveList.length})` : `${esc(au)} (${authorCounts[au] || 0})`}</button>`
                )
                .join("")}
            </div>
          </div>

          <div class="sb-section">
            <div class="sb-section-title"><span>👤 按人物分类筛选</span></div>
            <button class="sb-facet-btn ${state.archiveSubjectFilter === "all" ? "active" : ""}" data-asubj="all" style="width:100%;margin-bottom:4px">
              <span>全部 18 名角色</span><span class="sb-count">${archiveList.length}</span>
            </button>
            ${CHARACTER_TIERS.map(
              (ct) => `
                <div style="font-size:11px;color:var(--text-dim);padding:5px 4px 2px;font-weight:700">${esc(ct.title)}</div>
                <div class="sb-facet-grid">
                  ${ct.subjects
                    .filter((s) => subjCounts[s])
                    .map(
                      (s) => `<button class="sb-facet-btn ${state.archiveSubjectFilter === s ? "active" : ""}" data-asubj="${esc(s)}">
                        <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(s.split("·").pop())}</span>
                        <span class="sb-count">${subjCounts[s]}</span>
                      </button>`
                    )
                    .join("")}
                </div>`
            ).join("")}
          </div>

          <div class="sb-section">
            <div class="sb-section-title"><span>📋 匹配归档直跳 (${rows.length})</span></div>
            <div style="max-height:320px;overflow-y:auto">
              ${rows
                .map(
                  (p) => `
                    <div class="step-nav-item ${curArch && curArch.id === p.id ? "active" : ""}" onclick="RTApp.openArchiveBuild('${esc(p.id)}')">
                      <div class="step-nav-body">
                        <div class="step-nav-meta">
                          <strong style="color:var(--gold-bright)">${esc(p.subject_zh)}</strong>
                          <span>${esc(p.author)} · ${p.max_level ? `1–${p.max_level}级` : "综合"}</span>
                        </div>
                        <div class="step-nav-title">${esc(p.title_zh)}</div>
                      </div>
                    </div>
                  `
                )
                .join("")}
            </div>
          </div>
        </div>
      `;

      if (curArch) {
        const bCls = curArch.compatibility_tier === "v1.7_current" ? "badge-green" : curArch.compatibility_tier === "v1.6_compatible" ? "badge-cyan" : "badge-dim";
        const archMarkKey = "arch_" + curArch.id;
        const reachedLv = bdLevelMarks[archMarkKey] || 0;
        const allLvRows = curArch.levels || [];
        const lvRowsFiltered = allLvRows.filter((r) => {
          if (state.bdTierTab === "t1") return r.lv <= 15;
          if (state.bdTierTab === "t2") return r.lv >= 16 && r.lv <= 35;
          if (state.bdTierTab === "t3") return r.lv >= 36;
          return true;
        });
        const getCatNode = (nid) => {
          const k = String(nid);
          const fObj = FEATURE_BY_ID.get(k);
          if (fObj) return { id: k, n: fObj.n, t: fObj.t, d: fObj.d };
          const cObj = NODE_CATALOG[k];
          return cObj ? { id: k, n: cObj.n, t: cObj.t, d: cObj.d } : { id: k, n: k, t: "天赋", d: "" };
        };
        const chargenNodes = (curArch.chargen_nids || []).map((nid) => getCatNode(nid));
        const kitEntries = Object.entries(curArch.gear_kit || {});
        const coreGearList = curArch.core_gear || [];
        const archT1Nid = curArch.tier1_node_id || ROLE_ZH_TO_NID[curArch.tier1_zh] || "";
        const archT2Nid = curArch.tier2_node_id || ROLE_ZH_TO_NID[curArch.tier2_zh] || "";
        const archT3Nid = curArch.tier3_node_id || (curArch.tier3_zh ? ROLE_ZH_TO_NID[curArch.tier3_zh] || "981" : "");
        const archHwNid = curArch.homeworld_node_id || "";
        const archOrNid = curArch.origin_node_id || "";

        html = `
          <div class="card card-gold">
            <div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;align-items:flex-start">
              <div>
                <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:6px;align-items:center">
                  <button class="map-ctrl-btn" onclick="RTApp.closeArchiveBuild()">← 返回全部归档 (${rows.length})</button>
                  <span class="badge badge-gold">${esc(curArch.subject_zh)}</span>
                  <span class="badge ${bCls}">${esc(curArch.compatibility_badge_zh)}</span>
                  ${curArch.tier1_zh ? (archT1Nid ? `<span class="badge badge-cyan clickable-feat" onclick="RTApp.openFeature('${esc(archT1Nid)}', event)">${esc(curArch.tier1_zh)}</span>` : `<span class="badge badge-cyan">${esc(curArch.tier1_zh)}</span>`) : ""}
                  ${curArch.tier2_zh ? `<span style="color:var(--text-dim);font-size:12px">→</span>${archT2Nid ? `<span class="badge badge-cyan clickable-feat" onclick="RTApp.openFeature('${esc(archT2Nid)}', event)">${esc(curArch.tier2_zh)}</span>` : `<span class="badge badge-cyan">${esc(curArch.tier2_zh)}</span>`}` : ""}
                  ${curArch.tier3_zh ? `<span style="color:var(--text-dim);font-size:12px">→</span>${archT3Nid ? `<span class="badge badge-cyan clickable-feat" onclick="RTApp.openFeature('${esc(archT3Nid)}', event)">${esc(curArch.tier3_zh)}</span>` : `<span class="badge badge-cyan">${esc(curArch.tier3_zh)}</span>`}` : ""}
                  ${curArch.homeworld_zh ? (archHwNid ? `<span class="badge badge-dim clickable-feat" onclick="RTApp.openFeature('${esc(archHwNid)}', event)">${esc(curArch.homeworld_zh)}</span>` : `<span class="badge badge-dim">${esc(curArch.homeworld_zh)}</span>`) : ""}
                  ${curArch.origin_zh ? (archOrNid ? `<span class="badge badge-purple clickable-feat" onclick="RTApp.openFeature('${esc(archOrNid)}', event)">${esc(curArch.origin_zh)}</span>` : `<span class="badge badge-purple">${esc(curArch.origin_zh)}</span>`) : ""}
                </div>
                <h1 class="card-title" style="font-size:20.5px">${esc(curArch.title_zh)}</h1>
                <div style="color:var(--text-dim);font-size:12.5px;margin-top:3px">
                  归档编号：<code>${esc(curArch.id)}</code> · 作者/来源：<strong>${esc(curArch.author)}</strong> (${esc(curArch.source_channel)})
                  ${curArch.max_level ? ` · 完整覆盖 <strong>Lv 1–${curArch.max_level}</strong>（原表记录 ${curArch.level_count} 级选点）` : ""}
                </div>
              </div>
              <div style="display:flex;gap:6px;flex-wrap:wrap">
                ${kitEntries.length || coreGearList.length ? `<button class="map-ctrl-btn" onclick="RTApp.scrollToId('sec-arch-gear')">查看方案配装 ↓</button>` : ""}
                ${allLvRows.length ? `<button class="map-ctrl-btn active" onclick="RTApp.scrollToId('sec-arch-levels')">直达逐级加点表 ↓</button>` : ""}
              </div>
            </div>
            ${chargenNodes.length ? `<div style="margin-top:8px;font-size:13px;color:#72e5ab"><strong>🧬 建卡初始属性分配 (+5)：</strong>${chargenNodes.map((cn) => `<span class="badge badge-green clickable-feat" style="margin:2px" onclick="RTApp.openFeature('${esc(cn.id)}', event)">${esc(cn.n)}</span>`).join("")}</div>` : ""}
            <div style="padding:8px 12px;background:var(--bg-deep);border-left:3px solid var(--gold);border-radius:4px;margin-top:10px;font-size:13px;color:var(--text-sec)">
              <strong>版本兼容性核查：</strong>${esc(curArch.compatibility_note_zh)}
            </div>
            ${curArch.note_zh ? `<div style="padding:10px 12px;background:var(--bg-deep);border-radius:6px;margin-top:8px;font-size:13.5px;line-height:1.7;color:#8ad2fc"><strong>📝 原作者构筑说明与实战要点：</strong><br>${linkifyBuildProseHtml(curArch.note_zh)}</div>` : ""}
          </div>

          ${allLvRows.length ? `
            <div class="section-heading" id="sec-arch-levels">
              <span>Lv 1–${curArch.max_level} 逐级精确加点表${reachedLv ? `（当前标记已升至 Lv ${reachedLv}）` : "（点击任意词条打开完整说明页 · 点击等级号可书签标记进度）"}</span>
              <div style="display:flex;gap:6px;flex-wrap:wrap">
                <button class="map-ctrl-btn ${state.bdCompactMode ? "active" : ""}" onclick="RTApp.setBdCompact(true)">⚡ 精简抄作业视图</button>
                <button class="map-ctrl-btn ${!state.bdCompactMode ? "active" : ""}" onclick="RTApp.setBdCompact(false)">📖 展开行内简介视图</button>
              </div>
            </div>

            <div class="filter-bar" style="justify-content:space-between">
              <div style="display:flex;gap:6px;flex-wrap:wrap">
                ${[
                  ["all", `全部 1–${curArch.max_level} 级`],
                  ["t1", `一阶：${curArch.tier1_zh || "基础职业"} (Lv 1–15)`],
                  ...(curArch.max_level >= 16 ? [["t2", `二阶：${curArch.tier2_zh || "进阶职业"} (Lv 16–${Math.min(35, curArch.max_level)})`]] : []),
                  ...(curArch.max_level >= 36 ? [["t3", `三阶：典范 (Lv 36–${curArch.max_level})`]] : []),
                ]
                  .map(
                    ([k, lbl]) => `<button class="map-ctrl-btn ${state.bdTierTab === k ? "active" : ""}" onclick="RTApp.setBdTierTab('${k}')">${esc(lbl)}</button>`
                  )
                  .join("")}
              </div>
              <div style="display:flex;gap:6px;flex-wrap:wrap;font-size:11.5px">
                <span class="pick-chip pick-active" style="padding:1px 7px;cursor:default">🔴 主动/英雄技</span>
                <span class="pick-chip pick-talent" style="padding:1px 7px;cursor:default">🟡 职业/典范天赋</span>
                <span class="pick-chip pick-common" style="padding:1px 7px;cursor:default">🔵 通用天赋</span>
                <span class="pick-chip pick-stat" style="padding:1px 7px;cursor:default">🟢 属性/技能+5</span>
              </div>
            </div>

            <table class="lv-table">
              <thead><tr><th>等级(点此书签)</th><th>职业阶级</th><th>自动获得（点击查详情）</th><th>本级选点与备选（点击任意词条打开机制说明页）</th></tr></thead>
              <tbody>
                ${lvRowsFiltered
                  .map((row) => {
                    const lv = row.lv;
                    const tierLbl = lv <= 15 ? `一阶 · ${curArch.tier1_zh || "基础"}` : lv <= 35 ? `二阶 · ${curArch.tier2_zh || "进阶"}` : "三阶 · 典范";
                    const rowTierNid = lv <= 15 ? archT1Nid : lv <= 35 ? archT2Nid : (archT3Nid || "981");
                    const isReached = reachedLv > 0 && lv <= reachedLv;
                    const isNext = reachedLv > 0 && lv === reachedLv + 1;
                    const showDesc = !state.bdCompactMode || Boolean(state.bdExpandedLevels[lv]);
                    const resolvedPicks = (row.picks || []).map((arr) => {
                      const nodes = arr.map(getCatNode);
                      return { primary: nodes[0], alts: nodes.slice(1) };
                    });
                    return `
                      <tr class="${isNext ? "lv-row-current" : isReached ? "lv-row-reached" : ""}">
                        <td class="lv-num" onclick="RTApp.markBdReachedLevel('${esc(archMarkKey)}', ${lv}, event)" title="点击标记已升至 Lv ${lv}">
                          ${isReached ? "✓ " : isNext ? "▶ " : ""}Lv ${lv}
                        </td>
                        <td style="width:115px">
                          <span class="badge badge-dim ${rowTierNid ? "clickable-feat" : ""}" ${rowTierNid ? `onclick="RTApp.openFeature('${esc(rowTierNid)}', event)"` : ""}>${esc(tierLbl)}</span>
                        </td>
                        <td style="width:170px">
                          ${(row.auto || [])
                            .map((aid) => {
                              const an = getCatNode(aid);
                              return `<span class="badge badge-purple clickable-feat" style="margin:1px" onclick="RTApp.openFeature('${esc(an.id)}', event)" title="点击查看「${esc(an.n)}」说明页">${esc(an.n)}</span>`;
                            })
                            .join("")}
                        </td>
                        <td onclick="RTApp.toggleBdLevelExpand(${lv})" style="cursor:pointer">
                          <div>
                            ${resolvedPicks.length
                              ? resolvedPicks
                                  .map((pk) => {
                                    const [pCls, pTypeLbl] = pickTypeStyle(pk.primary.t);
                                    return `
                                      <span class="pick-chip ${pCls}" onclick="RTApp.openFeature('${esc(pk.primary.id)}', event)" title="点击打开「${esc(pk.primary.n)}」完整机制与关联BD说明页">
                                        <span>${esc(pk.primary.n)}</span>
                                        <small style="opacity:0.78;font-weight:400">(${esc(pTypeLbl)})</small>
                                      </span>
                                      ${pk.alts.length
                                        ? `<span style="font-size:11.5px;color:var(--text-dim);margin-right:2px">备选:</span>${pk.alts
                                            .map((al) => `<span class="alt-pick-chip" onclick="RTApp.openFeature('${esc(al.id)}', event)" title="点击查看备选词条「${esc(al.n)}」说明页">${esc(al.n)}</span>`)
                                            .join("")}`
                                        : ""}
                                    `;
                                  })
                                  .join("")
                              : '<span style="color:var(--text-dim);font-size:12px">（本级为固定自动特性或原表未单列手动项）</span>'}
                          </div>
                          ${showDesc
                            ? resolvedPicks
                                .filter((pk) => pk.primary && pk.primary.d)
                                .map(
                                  (pk) => `<div style="font-size:12.5px;color:var(--text-sec);margin-top:4px;padding-left:8px;border-left:2px solid var(--border-gold)">
                                    <strong style="color:var(--gold-bright);cursor:pointer" onclick="RTApp.openFeature('${esc(pk.primary.id)}', event)">${esc(pk.primary.n)} ↗：</strong>${nl2br(pk.primary.d.slice(0, 260))}
                                  </div>`
                                )
                                .join("")
                            : ""}
                        </td>
                      </tr>
                    `;
                  })
                  .join("")}
              </tbody>
            </table>
          ` : `
            <div class="card">
              <strong style="color:var(--gold-bright)">📌 综合同伴入队与职业总评条目</strong>
              <div style="color:var(--text-sec);margin-top:4px;font-size:13.5px">本条目为外部作者整理的全局同伴入队限制与职业强度总评笔记（非单角色等级表），完整原文已展示在上方构筑说明中。</div>
            </div>
          `}

          ${kitEntries.length ? `
            <div class="section-heading" id="sec-arch-gear"><span>归档方案分阶段推荐配装（已按蓝图真实最早获取章节校验）</span></div>
            <div class="grid-2">
              ${kitEntries
                .map(
                  ([stage, slots]) => `
                    <div class="card" style="margin:0">
                      <strong style="color:var(--gold-bright);font-size:15px">${esc(stage)}</strong>
                      <div style="margin-top:8px">
                        ${slots
                          .map(
                            (sl) => `
                              <div style="padding:4px 0;border-bottom:1px dashed var(--border-subtle);font-size:13px">
                                <span style="color:var(--text-dim);display:inline-block;min-width:95px">${esc(sl.slot_zh)}</span>
                                ${sl.items
                                  .map((it) =>
                                    it.guid
                                      ? `<span class="entity-chip" onclick="RTApp.openItem('${esc(it.guid)}')">${esc(it.name_zh)} <small>(${esc(it.earliest_act_zh)})</small></span>`
                                      : `<span class="badge badge-dim">${esc(it.name_zh)}</span>`
                                  )
                                  .join("")}
                              </div>
                            `
                          )
                          .join("")}
                      </div>
                    </div>
                  `
                )
                .join("")}
            </div>
          ` : coreGearList.length ? `
            <div class="section-heading" id="sec-arch-gear"><span>归档方案核心推荐装备池（共 ${coreGearList.length} 件，点击可查阅完整词条与获取途径）</span></div>
            <div class="card">
              <div style="display:flex;flex-wrap:wrap;gap:6px">
                ${coreGearList
                  .map((it) =>
                    it.guid
                      ? `<span class="entity-chip" onclick="RTApp.openItem('${esc(it.guid)}')">${esc(it.name_zh)} <small>(${esc(it.category_zh)} · ${esc(it.earliest_act_zh)})</small></span>`
                      : `<span class="badge badge-dim">${esc(it.name_zh)}</span>`
                  )
                  .join("")}
              </div>
            </div>
          ` : ""}
        `;
      } else {
        html = `
          <div class="card card-gold" style="padding:12px 16px">
            <h3 class="card-title" style="font-size:17.5px">外部作者 ${archiveList.length} 套历史构筑方案归档（汇聚 ${authors.length - 1} 位中外知名作者 · 当前匹配 ${rows.length} 套 · 点击任意卡片查看完整逐级加点表与配装）</h3>
            <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px;align-items:center">
              <span style="font-size:12px;color:var(--text-dim)">快速切换作者：</span>
              ${authors
                .map(
                  (au) => `<button class="sb-tag-pill ${state.archiveAuthorFilter === au ? "active" : ""}" data-aauth-top="${esc(au)}">${au === "all" ? `全部 (${archiveList.length})` : `${esc(au)} (${authorCounts[au] || 0})`}</button>`
                )
                .join("")}
            </div>
          </div>
          <div class="grid-2">
            ${rows
              .map((p) => {
                const bCls = p.compatibility_tier === "v1.7_current" ? "badge-green" : p.compatibility_tier === "v1.6_compatible" ? "badge-cyan" : "badge-dim";
                return `
                  <div class="card" style="margin:0;cursor:pointer" onclick="RTApp.openArchiveBuild('${esc(p.id)}')">
                    <div style="display:flex;justify-content:space-between;gap:6px;flex-wrap:wrap;margin-bottom:6px">
                      <span class="badge badge-gold">${esc(p.subject_zh)}${p.tier1_zh ? ` · ${esc(p.tier1_zh)}→${esc(p.tier2_zh)}` : ""}</span>
                      <span class="badge ${bCls}">${esc(p.compatibility_badge_zh)}</span>
                    </div>
                    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
                      <strong style="font-size:15px;color:var(--text-main)">${esc(p.title_zh)}</strong>
                      <span class="entity-chip" style="flex-shrink:0">${p.max_level ? `查看 1–${p.max_level} 级加点 ↗` : "查看详情 ↗"}</span>
                    </div>
                    <div style="font-size:12px;color:var(--text-dim);margin-top:3px">来源：${esc(p.source_channel)} (${esc(p.author)}) · ${p.max_level ? `Lv 1–${p.max_level}（记录 ${p.level_count} 级）` : "综合总评"} · ${p.has_gear_kit ? "含配装" : "无配装"}</div>
                    <div style="font-size:13px;color:var(--text-sec);margin-top:6px">${esc(p.compatibility_note_zh)}</div>
                    ${p.note_zh ? `<div style="font-size:12.5px;color:#8ad2fc;margin-top:4px">${esc(p.note_zh.slice(0, 140))}</div>` : ""}
                  </div>
                `;
              })
              .join("")}
          </div>
        `;
      }
    }

    content.innerHTML = html;
    sidebar.querySelectorAll("[data-bs]").forEach((btn) => {
      btn.onclick = () => { state.bdSub = btn.getAttribute("data-bs"); renderAll(); };
    });
    sidebar.querySelectorAll("[data-fgrp]").forEach((btn) => {
      btn.onclick = () => { state.featGroup = btn.getAttribute("data-fgrp"); state.featPage = 1; renderAll(); };
    });
    sidebar.querySelectorAll("[data-ftag]").forEach((btn) => {
      btn.onclick = () => {
        const tg = btn.getAttribute("data-ftag");
        state.featTag = state.featTag === tg ? "all" : tg;
        state.featPage = 1;
        renderAll();
      };
    });
    sidebar.querySelectorAll("[data-fscale]").forEach((btn) => {
      btn.onclick = () => {
        const sc = btn.getAttribute("data-fscale");
        state.featScaleStat = state.featScaleStat === sc ? "all" : sc;
        state.featPage = 1;
        renderAll();
      };
    });
    sidebar.querySelectorAll("[data-atier]").forEach((btn) => {
      btn.onclick = () => { state.archiveTierFilter = btn.getAttribute("data-atier"); renderAll(); };
    });
    sidebar.querySelectorAll("[data-aauth]").forEach((btn) => {
      btn.onclick = () => { state.archiveAuthorFilter = btn.getAttribute("data-aauth"); renderAll(); };
    });
    content.querySelectorAll("[data-aauth-top]").forEach((btn) => {
      btn.onclick = () => { state.archiveAuthorFilter = btn.getAttribute("data-aauth-top"); renderAll(); };
    });
    sidebar.querySelectorAll("[data-asubj]").forEach((btn) => {
      btn.onclick = () => { state.archiveSubjectFilter = btn.getAttribute("data-asubj"); renderAll(); };
    });
    const bdInp = document.getElementById("bdSearchInp");
    if (bdInp) bdInp.oninput = (e) => { state.bdQuery = e.target.value; renderAll(); };
    const featInp = document.getElementById("featSearchInp");
    if (featInp) featInp.oninput = (e) => { state.featQuery = e.target.value; state.featPage = 1; renderAll(); };
    const featBdChk = document.getElementById("featOnlyBdChk");
    if (featBdChk) featBdChk.onchange = (e) => { state.featOnlyBdUsed = e.target.checked; state.featPage = 1; renderAll(); };
    const featEnChk = document.getElementById("featEnemyChk");
    if (featEnChk) featEnChk.onchange = (e) => { state.featIncludeEnemy = e.target.checked; state.featPage = 1; renderAll(); };
    const featSortSel = document.getElementById("featSortSel");
    if (featSortSel) featSortSel.onchange = (e) => { state.featSort = e.target.value; state.featPage = 1; renderAll(); };
    const featTblBtn = document.getElementById("featViewTblBtn");
    if (featTblBtn) featTblBtn.onclick = () => { state.featView = "table"; renderAll(); };
    const featCardBtn = document.getElementById("featViewCardBtn");
    if (featCardBtn) featCardBtn.onclick = () => { state.featView = "cards"; renderAll(); };
    const archInp = document.getElementById("archInp");
    if (archInp) archInp.oninput = (e) => { state.archiveQuery = e.target.value; renderAll(); };
  }

  window.RTApp.setBdCompact = function (flag) {
    state.bdCompactMode = Boolean(flag);
    renderAll();
  };

  window.RTApp.setBdTierTab = function (tabKey) {
    state.bdTierTab = tabKey;
    renderAll();
  };

  // =========================================================================
  // WORKSPACE 6: 5-PRESET DIFFICULTY BINARY TRUTH, LEDGERS & LIVE CALCULATOR
  // =========================================================================
  function renderEngine(shell, sidebar, content) {
    shell.classList.remove("single-col");
    sidebar.style.display = "flex";

    const cd = CoreMeta.coreDifficulty || {};
    const led = CoreMeta.ledgers || {};
    const activePresets = Object.values(cd.reference_presets_comparison || {});
    const spAudit = cd.spawner_and_blueprint_difficulty_audit || {};
    const sc = (cd.skill_check_cr_tables || {}).core_100pct_pass_skill_needed_by_cr_0_50 || {};
    const sampleCRs = [5, 10, 15, 20, 25, 30, 35, 40, 45];

    sidebar.innerHTML = `
      <div class="sidebar-controls">
        <strong style="color:var(--gold-bright);font-size:13px">难度引擎白皮书章节导航</strong>
      </div>
      <div class="sidebar-list">
        <div class="sb-facet-list">
          <button class="sb-facet-btn" onclick="RTApp.scrollToId('eng-sec-presets')"><span>0. 5 档启用 UI 难度二进制对照表</span></button>
          <button class="sb-facet-btn" onclick="RTApp.scrollToId('eng-sec-rules')"><span>1. 冒险 vs 普通 7 大决定性差异</span></button>
          <button class="sb-facet-btn" onclick="RTApp.scrollToId('eng-sec-calc')"><span>2. 护甲/命中/灵能实时交互试算器</span></button>
          <button class="sb-facet-btn" onclick="RTApp.scrollToId('eng-sec-cr')"><span>3. CR 0–50 必过技能面板速查表</span></button>
          <button class="sb-facet-btn" onclick="RTApp.scrollToId('eng-sec-conv')"><span>4. 三系信念五阶分水岭账本</span></button>
          <button class="sb-facet-btn" onclick="RTApp.scrollToId('eng-sec-bytecode')"><span>5. Code.dll 核心字节码结算公式</span></button>
        </div>
      </div>
    `;

    content.innerHTML = `
      <div class="card card-gold">
        <h1 class="card-title" style="font-size:21px">《行商浪人》5 档启用 UI 难度二进制真值与 Code.dll 字节码机制白皮书</h1>
        <div style="color:var(--text-sec);margin-top:4px">
          全部字段直接反编译自本机游戏 <code>1.7.2.2639</code> 的 <code>sharedassets0.assets</code>（<code>DifficultyPreset.Serialize #26878</code>）、<code>zhCN.json</code> 与 <code>Code.dll</code>。
          官方中文 UI 中的<strong>「冒险（Daring）」即为内部资产 <code>CoreDifficulty (enum=4)</code></strong>（1.0x 纯正桌面核心基准）；继承自《开拓者》的 <code>CasualDifficulty (1)</code> 与 <code>DaringDifficulty (3)</code> 在本作中为空描述废弃桩。
        </div>
      </div>

      <div class="section-heading" id="eng-sec-presets"><span>零、5 档启用 UI 难度底层参数全量对照表（含第一章 CR 渐进缩放与 E19 刷怪点实查）</span></div>
      <table class="lv-table">
        <thead>
          <tr>
            <th>游戏内 UI 名称</th>
            <th>内部资产 / Enum</th>
            <th>敌方生命 / 全属性 / 闪避</th>
            <th>我方受击伤害修正</th>
            <th>保底伤害 / 硬控上限</th>
            <th>全局检定赠送</th>
            <th>致伤阈值 / 转创伤</th>
            <th>虚空海战敌伤/船体</th>
          </tr>
        </thead>
        <tbody>
          ${activePresets
            .map((p) => {
              const isCore = p.game_difficulty_enum === 4;
              const sm = p.space_combat_multipliers || {};
              return `<tr style="${isCore ? "background:rgba(230,189,104,0.13)" : ""}">
                <td><strong style="color:${isCore ? "var(--gold-bright)" : "var(--text-main)"}">${esc(p.ui_name_zh)} (${esc(p.ui_name_en)})${isCore ? " ★本站基准" : ""}</strong></td>
                <td style="font-family:var(--font-mono)">${esc(p.asset_name)} (${p.game_difficulty_enum})</td>
                <td style="font-family:var(--font-mono)">HP ${p.enemy_hit_points_pct_mod >= 0 ? "+" : ""}${p.enemy_hit_points_pct_mod}% / 属性 ${p.npc_attributes_base_pct_mod >= 0 ? "+" : ""}${p.npc_attributes_base_pct_mod}% / 闪 ${p.enemy_dodge_pct_mod >= 0 ? "+" : ""}${p.enemy_dodge_pct_mod}%${p.gradual_act1_cr_scaling ? ' <span class="badge badge-purple">第1章渐进</span>' : ""}</td>
                <td style="font-family:var(--font-mono)">${p.incoming_enemy_damage_after_armor_pct_mod >= 0 ? "+" : ""}${p.incoming_enemy_damage_after_armor_pct_mod}%</td>
                <td>保底 ${p.min_party_damage_flat}点(${p.min_party_damage_fraction_pct}%) / 硬控 ${p.hard_cc_on_party_max_rounds === null ? "无上限" : p.hard_cc_on_party_max_rounds + "轮"}</td>
                <td style="font-family:var(--font-mono);color:#72e5ab">+${p.skill_check_global_modifier}</td>
                <td>单轮掉血${p.wound_hp_loss_per_turn_threshold_pct}% / ${p.wound_stacks_for_trauma}层创伤</td>
                <td style="font-family:var(--font-mono)">${Math.round((sm.enemy_damage_mult || 1) * 100)}% / ${Math.round((sm.enemy_hull_mult || 1) * 100)}%</td>
              </tr>`;
            })
            .join("")}
        </tbody>
      </table>
      ${spAudit.ground_combat_wave_headcount_parity ? `
        <div class="card" style="margin-top:10px;padding:10px 14px;font-size:13px;color:var(--text-sec)">
          <strong>🔍 E19 全 1,482 场景刷怪编制实证：</strong>${esc(spAudit.ground_combat_wave_headcount_parity)}（仅科摩罗竞技场背景装饰池 <code>commorragharena_mechanics#217617</code> 1 处挂载旧版 <code>SpawnerDifficultySettings</code>；高难机制差异由蓝图中 <strong>${(spAudit.live_blueprint_difficulty_op_counts || {}).CheckGameDifficulty || 72}</strong> 处 <code>CheckGameDifficulty</code> 与 <strong>${(spAudit.live_blueprint_difficulty_op_counts || {}).CheckGameDifficultyGetter || 304}</strong> 处难度属性公式驱动）。
        </div>
      ` : ""}

      <div class="section-heading" id="eng-sec-rules"><span>一、冒险/核心难度（CoreDifficulty）相对普通难度的 7 项决定性战场规则</span></div>
      <div class="grid-2">
        ${(cd.core_vs_normal_key_rules || [])
          .map(
            (r) => `
              <div class="card" style="margin:0">
                <strong style="color:var(--gold-bright);font-size:15px">${esc(r.rule)}</strong>
                <div style="margin-top:6px;font-size:12.5px">
                  <span class="badge badge-dim">普通：${esc(r.normal_value)}</span>
                  <span class="badge badge-red">冒险/核心：${esc(r.core_value)}</span>
                </div>
                <div style="margin-top:6px;font-size:13.5px;color:var(--text-sec)">${esc(r.tactical_impact)}</div>
              </div>
            `
          )
          .join("")}
      </div>

      <div class="section-heading" id="eng-sec-calc"><span>二、冒险/核心难度交互试算器（Code.dll #28573 伤害截断 / #27348 暴击溢出 / #27476 灵能四象限）</span></div>
      <div class="card">
        <div class="grid-3">
          <div style="background:var(--bg-deep);padding:12px;border-radius:6px">
            <strong style="color:var(--gold-bright)">1. 护甲与偏转真实伤害验算</strong>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-top:8px;font-size:12.5px">
              <label>单发原始伤害 <input type="number" id="calcRawDmg" value="28" style="width:100%"></label>
              <label>武器穿甲(%) <input type="number" id="calcPen" value="25" style="width:100%"></label>
              <label>敌方护甲(%) <input type="number" id="calcArmor" value="70" style="width:100%"></label>
              <label>敌方偏转 <input type="number" id="calcDefl" value="7" style="width:100%"></label>
            </div>
            <div id="calcDmgOut" style="margin-top:10px;font-weight:700;color:#72e5ab"></div>
          </div>

          <div style="background:var(--bg-deep);padding:12px;border-radius:6px">
            <strong style="color:var(--gold-bright)">2. 远程单发命中/暴击与连发散布</strong>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-top:8px;font-size:12.5px">
              <label>弹道技能(BS) <input type="number" id="calcBS" value="85" style="width:100%"></label>
              <label>后坐力(Recoil) <input type="number" id="calcRecoil" value="15" style="width:100%"></label>
            </div>
            <div id="calcHitOut" style="margin-top:10px;font-size:12.5px;color:#8ad2fc"></div>
          </div>

          <div style="background:var(--bg-deep);padding:12px;border-radius:6px">
            <strong style="color:var(--gold-bright)">3. 灵能现象与亚空间威胁概率</strong>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-top:8px;font-size:12.5px">
              <label>当前障壁(0-20) <input type="number" id="calcVeil" value="15" style="width:100%"></label>
              <label>灵能等级(PR) <input type="number" id="calcPR" value="4" style="width:100%"></label>
              <label>身份 <select id="calcPsyType" style="width:100%"><option value="sanc">合法灵能者(-20)</option><option value="unsanc">非法灵能者(伊迪拉)</option></select></label>
              <label>法术级别 <select id="calcPsyMajor" style="width:100%"><option value="major">主要灵能</option><option value="minor">次要灵能</option></select></label>
            </div>
            <div id="calcPsyOut" style="margin-top:10px;font-size:12.5px;color:#cfb2ff"></div>
          </div>
        </div>
      </div>

      <div class="section-heading" id="eng-sec-cr"><span>三、冒险/核心难度各章节地图 CR 对应“100% 必过技能面板速查表”（已计入 Core 全局修正 +20）</span></div>
      <table class="lv-table">
        <thead>
          <tr><th>关卡 CR（代表章节）</th><th>简单(Easy)必过面板</th><th>普通(Normal)必过面板</th><th>困难(Hard)必过面板</th><th>极难(Impossible)必过面板</th></tr>
        </thead>
        <tbody>
          ${sampleCRs
            .map(
              (cr) => `
                <tr>
                  <td><strong>CR ${cr}</strong> <span style="color:var(--text-dim);font-size:12px">${cr <= 10 ? "(第1章)" : cr <= 25 ? "(第2章)" : cr <= 32 ? "(第3章)" : cr <= 42 ? "(第4章)" : "(第5章终局)"}</span></td>
                  <td style="font-family:var(--font-mono);color:#72e5ab">${(sc.Easy || [])[cr]}</td>
                  <td style="font-family:var(--font-mono);color:#8ad2fc">${(sc.Normal || [])[cr]}</td>
                  <td style="font-family:var(--font-mono);color:var(--gold-bright)">${(sc.Hard || [])[cr]}</td>
                  <td style="font-family:var(--font-mono);color:#ff8e8e">${(sc.Impossible || [])[cr]}</td>
                </tr>
              `
            )
            .join("")}
        </tbody>
      </table>

      <div class="section-heading" id="eng-sec-conv"><span>四、三大信念五阶分水岭账本（200点三阶锁死规则）</span></div>
      <div class="grid-3">
        ${((led.conviction_ledger || {}).tiers || [])
          .map(
            (t) => `
              <div class="card" style="margin:0;padding:12px 14px">
                <span class="badge badge-gold">第 ${t.tier} 阶 · ${esc(t.name_zh)}</span>
                <div style="font-size:20px;font-weight:800;color:var(--gold-bright);margin-top:4px">${t.points_required} 点</div>
                <div style="font-size:13px;color:var(--text-sec);margin-top:4px">${esc(t.note)}</div>
              </div>
            `
          )
          .join("")}
      </div>

      <div class="section-heading" id="eng-sec-bytecode"><span>五、Code.dll 核心字节码确定性结算公式摘录</span></div>
      <pre class="formula-block">[1] 五桶属性修正管线 (CompositeModifiersManager.Apply #28253):
    Result = RoundToEven( ( (Base + FlatSum) * (1 + PctAddSum/100) * Π(PctMul/100) + ExtraFlatSum ) * Π(PctMulExtra/100) )

[2] 单发远程命中与 95% 暴击溢出 (RuleCalculateHitChances #27348):
    RawHit = floor((30 + EffectiveBS) * HitMultipliers) + HitBonuses - TargetCover(半掩体15 / 全掩体30)
    FinalHit = min(RawHit, 95%)；溢出部分 max(0, RawHit - 95)% 1:1 直接加进暴击率！

[3] 连发散布双区与首发的零后坐力特权 (RuleCalculateScatterShotHitDirectionProbability #27518):
    第 1 发子弹 (ShotIndex == 0) 完全不吃武器后坐力！
    第 2 发及以后：EffectiveBS = Clamp(BS * 50 // 100 + 40 - Recoil + Mods, 30, 95)
    主轴正中率 MainLine = max(EffectiveBS // 2, 15) (上限 47%)；近偏率 = EffectiveBS - MainLine；脱靶远偏率 = 100 - EffectiveBS

[4] 先减偏转、再乘护甲、向零截断伤害结算 (RuleCalculateDamage #28573):
    EffectiveArmorPct = max(0, TargetArmorPct - WeaponPenetrationPct)
    FinalDamage = max(0, int((RawDamage - TargetDeflection) * (100 - EffectiveArmorPct) / 100.0))  [冒险/核心难度无 20% 保底！]</pre>
    `;

    function updateCalcs() {
      const raw = Number(document.getElementById("calcRawDmg").value) || 0;
      const pen = Number(document.getElementById("calcPen").value) || 0;
      const ar = Number(document.getElementById("calcArmor").value) || 0;
      const defl = Number(document.getElementById("calcDefl").value) || 0;
      const effAr = Math.max(0, Math.min(100, ar - pen));
      const finalDmg = Math.max(0, Math.trunc(((raw - defl) * (100 - effAr)) / 100));
      document.getElementById("calcDmgOut").textContent =
        `有效剩余护甲 ${effAr}% → 冒险/核心难度最终实伤：${finalDmg} 点` + (finalDmg === 0 ? "（⚠️ 已跳 0 伤，需提升穿甲或单发基伤！）" : "");

      const bs = Number(document.getElementById("calcBS").value) || 0;
      const rec = Number(document.getElementById("calcRecoil").value) || 0;
      const rawHit = 30 + bs;
      const hitCap = Math.min(95, rawHit);
      const critBonus = Math.max(0, rawHit - 95);
      const burst1 = Math.max(30, Math.min(95, Math.floor((bs * 50) / 100) + 40));
      const burst2 = Math.max(30, Math.min(95, Math.floor((bs * 50) / 100) + 40 - rec));
      document.getElementById("calcHitOut").innerHTML =
        `单发命中 <strong>${hitCap}%</strong>（暴击溢出 <strong>+${critBonus}%</strong>）<br>` +
        `连发第1发：主轴 ${Math.max(15, Math.floor(burst1 / 2))}% / 总中靶 ${burst1}%<br>` +
        `连发后续：主轴 ${Math.max(15, Math.floor(burst2 / 2))}% / 总中靶 ${burst2}%`;

      const veil = Number(document.getElementById("calcVeil").value) || 0;
      const pr = Number(document.getElementById("calcPR").value) || 0;
      const isSanc = document.getElementById("calcPsyType").value === "sanc";
      const isMajor = document.getElementById("calcPsyMajor").value === "major";
      const addPhen = isSanc ? -20 : 0;
      const B = Math.max(0, 5 + addPhen + pr);
      let psyMsg = "";
      if (veil < 15) {
        const ph = isMajor ? (isSanc ? 2 * B : 4 * B) : (isSanc ? Math.floor(B / 2) : B);
        psyMsg = `障壁 < 15：亚空间威胁(恶魔/自爆) = <strong>0%</strong>；灵能现象 = <strong>${Math.min(100, ph)}%</strong>`;
      } else {
        const basePerils = (isSanc ? 10 : 20) + pr + veil;
        if (isMajor) {
          psyMsg = `⚠️ 障壁 ≥ 15 放主要灵能：100% 触发异象！其中<strong>亚空间威胁(Perils) = ${Math.min(100, Math.max(0, basePerils))}%</strong>（90%次级 / 10%刷恶魔重灾）`;
        } else {
          const ph = isSanc ? Math.floor(B / 2) : B;
          psyMsg = `障壁 ≥ 15 放次要灵能：仅当先触发灵能现象(${ph}%)时才检定威胁(${Math.max(0, basePerils - 20)}%)，非常安全。`;
        }
      }
      document.getElementById("calcPsyOut").innerHTML = psyMsg;
    }

    ["calcRawDmg", "calcPen", "calcArmor", "calcDefl", "calcBS", "calcRecoil", "calcVeil", "calcPR", "calcPsyType", "calcPsyMajor"].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.oninput = el.onchange = updateCalcs;
    });
    updateCalcs();
  }

  // =========================================================================
  // MASTER ROUTER
  // =========================================================================
  function renderAll() {
    const activeEl = document.activeElement;
    const focusInfo =
      activeEl && activeEl.id && (activeEl.tagName === "INPUT" || activeEl.tagName === "TEXTAREA")
        ? { id: activeEl.id, start: activeEl.selectionStart, end: activeEl.selectionEnd }
        : null;

    updateBranchHeaderBadge();
    document.querySelectorAll(".nav-btn").forEach((b) => {
      b.classList.toggle("active", b.getAttribute("data-tab") === state.tab);
    });

    const shell = document.getElementById("workspaceShell");
    const sidebar = document.getElementById("sidebarPane");
    const content = document.getElementById("contentPane");

    if (state.tab === "walkthrough") renderWalkthrough(shell, sidebar, content);
    else if (state.tab === "space_boss") renderSpaceAndBosses(shell, sidebar, content);
    else if (state.tab === "catalog") renderCatalog(shell, sidebar, content);
    else if (state.tab === "world") renderWorld(shell, sidebar, content);
    else if (state.tab === "builds") renderBuilds(shell, sidebar, content);
    else if (state.tab === "engine") renderEngine(shell, sidebar, content);

    if (focusInfo) {
      const nextInp = document.getElementById(focusInfo.id);
      if (nextInp) {
        nextInp.focus();
        try {
          if (typeof focusInfo.start === "number") {
            nextInp.setSelectionRange(focusInfo.start, focusInfo.end);
          }
        } catch (_) {}
      }
    }
  }

  document.querySelectorAll(".nav-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.tab = btn.getAttribute("data-tab");
      renderAll();
    });
  });

  function applyHashRoute() {
    const h = (window.location.hash || "").replace(/^#/, "");
    if (!h) return;
    const params = new URLSearchParams(h);
    const hub = params.get("hub");
    if (hub && HUB_BY_ID.has(hub)) {
      state.tab = "walkthrough";
      state.wtMode = "steps";
      state.wtHub = hub;
      const hs = STEPS_BY_HUB.get(hub) || [];
      if (hs.length) state.currentStepId = hs[0].step_id;
    }
    const sid = params.get("step");
    if (sid && STEP_BY_ID.has(sid)) {
      const st = STEP_BY_ID.get(sid);
      state.tab = "walkthrough";
      state.wtMode = "steps";
      if (st.hub_id) state.wtHub = st.hub_id;
      state.currentStepId = sid;
      if (params.get("zoom")) {
        state.mapStepId = sid;
        state.mapZoom = Number(params.get("zoom")) || 1.0;
      }
    }
    const itemRef = params.get("item");
    if (itemRef) {
      setTimeout(() => window.RTApp.openItem(itemRef), 30);
    }
    const featRef = params.get("feature");
    if (featRef) {
      setTimeout(() => window.RTApp.openFeature(featRef), 30);
    }
    const mode = params.get("mode");
    if (mode) state.wtMode = mode;
    const bsub = params.get("bdsub");
    if (bsub) state.bdSub = bsub;
    const bid = params.get("build");
    if (bid && BUILD_BY_ID.has(bid)) {
      state.tab = "builds";
      state.bdSub = "master";
      state.selectedBuildId = bid;
    }
    const archId = params.get("arch");
    if (archId && ARCHIVE_BY_ID.has(archId)) {
      state.tab = "builds";
      state.bdSub = "archive";
      state.selectedArchiveId = archId;
    }
    const tab = params.get("tab");
    if (tab) state.tab = tab;
  }

  window.addEventListener("hashchange", () => {
    applyHashRoute();
    renderAll();
  });

  applyHashRoute();
  renderAll();
})();
