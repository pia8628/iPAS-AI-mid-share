// 考前戰情室：教練下一步、章節地圖、目前戰績、模擬考、卡住的概念
// 呼叫方式（戰情室.md）：await dv.view("_dashboard")
// 資料全部來自本 vault：00-備考總覽 的能力代碼表、概念筆記 YAML、錯題筆記、測驗題庫／程式題庫的考卷 YAML

const OVERVIEW = "00-備考總覽.md";
const WEIGHTS = "01-考點權重表.md";
const PASS_SCORE = 8;                                    // 自測分數 ≥8 算過關（同備考總覽圖例）
const REVIEW_GAP = [7, 14, 21];                          // 依複習次數，隔幾天該再複習
const STUCK_SHOW = 5;
const WEIGHT_RANK = { S: 0, A: 1, B: 2, C: 3 };
const WEEK = "日一二三四五六";                           // Obsidian 的 moment 語系是英文，星期自己對照

const m = window.moment;
const files = app.vault.getMarkdownFiles();

// ---------- 小工具 ----------

const el = (tag, cls, html) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html !== undefined) e.innerHTML = html;
  return e;
};
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const plain = s => s.replace(/\[\[([^\]|]+)\|([^\]]+)\]\]/g, "$2").replace(/\[\[([^\]]+)\]\]/g, "$1").replace(/\*\*|==|`|<[^>]+>/g, "").trim();
const daysSince = d => m().startOf("day").diff(m(d).startOf("day"), "days");
const md = d => `${m(d).format("M/D")}`;
const open = path => app.workspace.openLinkText(path, "", false);
const inDir = dir => files.filter(f => f.parent?.path === dir).sort((a, b) => a.name.localeCompare(b.name));
const yaml = f => app.metadataCache.getFileCache(f)?.frontmatter ?? {};
const text = async f => (await app.vault.cachedRead(f)).replace(/\r/g, "");

function panel(title, sub) {
  const p = el("section", "hs-panel");
  p.append(el("header", "hs-ph", `<span class="hs-pt hs-out">${esc(title)}</span><span class="hs-ps">${sub}</span>`));
  const body = el("div", "hs-pb");
  p.append(body);
  return [p, body];
}

function fold(label, items) {
  const box = el("details", "hs-fold");
  box.append(el("summary", "", label));
  const list = el("div", "hs-flist");
  items.forEach(it => list.append(it));
  box.append(list);
  return box;
}

function fileRow(name, right, path) {
  const r = el("div", "hs-frow", `<span>${esc(name)}</span><small>${esc(right)}</small>`);
  if (path) r.addEventListener("click", () => open(path));
  return r;
}

// ---------- 資料：能力代碼（備考總覽的定案表） ----------

const overviewFile = app.vault.getAbstractFileByPath(OVERVIEW);
const overview = overviewFile ? await text(overviewFile) : "";
const examDate = (overview.match(/考試日期：\**(\d{4})\/(\d{2})\/(\d{2})/) ?? []).slice(1).join("-");   // 備考總覽還沒填考試日期時是空字串
const daysLeft = examDate ? m(examDate).diff(m().startOf("day"), "days") : null;

const codes = [];
for (const line of overview.split("\n")) {
  if (!line.startsWith("|")) continue;
  const cells = line.split("|").slice(1, -1).map(s => s.trim());
  const i = cells.findIndex(c => /^L2\d{4}$/.test(c));
  if (i < 0 || codes.some(c => c.code === cells[i])) continue;
  codes.push({
    code: cells[i], name: cells[i + 1], pct: cells[i + 2],
    weight: (cells[i + 3].match(/[SABC]/) ?? ["C"])[0],
    cut: line.includes("砍"),
    subject: cells[i].startsWith("L21") ? "科一" : "科二",
  });
}
const guides = inDir("指引摘要");

// ---------- 資料：錯題（🔁 重複失分＝卡住） ----------

const misses = [];
for (const f of inDir("錯題筆記")) {
  const d = f.basename.match(/(\d{4})\.(\d{2})\.(\d{2})/);
  if (!d) continue;
  for (const block of (await text(f)).split(/\n(?=## )/)) {
    if (!block.includes("🛡️")) continue;
    const head = block.match(/^## [QC]\d+｜考點：(.+)$/m);
    const link = block.match(/考點連結\*\*：\[\[([^\]|#]+)/)?.[1]?.trim();
    misses.push({
      date: `${d[1]}-${d[2]}-${d[3]}`, path: f.path, link,
      code: (head?.[1] ?? block).match(/L2\d{4}/)?.[0] ?? link?.match(/L2\d{4}/)?.[0] ?? "",
      topic: plain((head?.[1] ?? "").replace(/（L2\d{4}）.*$/, "").replace(/🚩.*$/, "")),
      shield: plain(block.match(/🛡️ 一句話防再犯\**：(.+)$/m)?.[1] ?? ""),
      repeat: Number(block.match(/重複失分第\s*\**\s*(\d+)\s*次/)?.[1] ?? 0),
    });
  }
}
// 同一個考點只留最近一次重複失分
const stuckMap = new Map();
for (const x of misses.filter(x => x.repeat >= 2).sort((a, b) => a.date.localeCompare(b.date))) stuckMap.set(x.link ?? x.topic, x);
const stuck = [...stuckMap.values()].sort((a, b) => b.date.localeCompare(a.date) || b.repeat - a.repeat);
const stuckLinks = new Set(stuck.map(s => s.link).filter(Boolean));
const conceptPath = base => files.find(f => f.basename === base)?.path;

// ---------- 資料：概念筆記 ----------

const notes = [];
for (const f of files.filter(f => f.path.startsWith("概念筆記/") && /^科[一二]-L2\d{4}-/.test(f.basename))) {
  const y = yaml(f);
  if (y.權重 === "補充") continue;
  const score = y.自測分數 == null ? "" : String(y.自測分數).trim();
  const last = m(y.最後複習日期, "YYYY-MM-DD", true).isValid() ? m(y.最後複習日期).format("YYYY-MM-DD") : "";
  const n = {
    path: f.path, base: f.basename, code: f.basename.match(/L2\d{4}/)[0], title: f.basename.replace(/^科[一二]-L2\d{4}-/, ""),
    weight: y.權重 || "C", status: y.狀態 ?? "", score, last, reviews: Number(y.複習次數) || 0,
  };
  // YAML 與錯題牴觸時取較差（同備考總覽規則）
  n.state = n.status === "未讀" ? "unread" : n.status === "讀過" ? "read"
    : stuckLinks.has(n.base) ? "fail"
    : score === "" ? (n.status === "精熟" ? "pass" : "check")
    : Number(score) >= PASS_SCORE ? "pass" : "fail";
  if (last && n.state !== "unread") n.overdue = daysSince(last) - REVIEW_GAP[Math.min(n.reviews, REVIEW_GAP.length - 1)];
  notes.push(n);
}
const byWeight = (a, b) => (WEIGHT_RANK[a.weight] ?? 9) - (WEIGHT_RANK[b.weight] ?? 9) || a.code.localeCompare(b.code);
const unread = notes.filter(n => n.state === "unread").sort(byWeight);
const due = notes.filter(n => n.overdue >= 0).sort((a, b) => (WEIGHT_RANK[a.weight] ?? 9) - (WEIGHT_RANK[b.weight] ?? 9) || b.overdue - a.overdue);
const lowScore = notes.filter(n => n.state === "fail" && !stuckLinks.has(n.base)).sort(byWeight);
const passed = notes.filter(n => n.state === "pass");

// ---------- 資料：考卷 ----------

const exams = [], pending = [];
for (const [dir, kind] of [["測驗題庫", "選擇"], ["測驗題庫/已歸檔", "選擇"], ["程式題庫", "程式"], ["程式題庫/已歸檔", "程式"]]) {
  for (const f of inDir(dir).filter(f => /^\d{6}_/.test(f.basename))) {
    const y = yaml(f);
    const state = String(Object.entries(y).find(([k]) => k.startsWith("狀態"))?.[1] ?? "");
    const parts = f.basename.replace(/_已歸檔$/, "").split("_");
    const e = {
      path: f.path, kind, date: m(parts[0], "YYMMDD").format("YYYY-MM-DD"),
      subject: kind === "程式" ? "程式題" : parts[2], range: parts.slice(kind === "程式" ? 2 : 3).join(" "),
      score: Number(String(y.分數 ?? "").match(/^\d+/)?.[0] ?? NaN), state,
    };
    if (!isNaN(e.score)) exams.push(e);
    else if (/未作答|已作答/.test(state)) pending.push(e);
  }
}
exams.sort((a, b) => a.date.localeCompare(b.date));

// ---------- 畫面 ----------

const hub = el("div", "hs-hub hs-war");

// 標題列
{
  const head = el("div", "hs-head");
  head.append(el("div", "hs-brand", `<div class="hs-bt hs-out">考前戰情室</div><div class="hs-bs">iPAS AI 應用規劃師・中級　每科各自 70 分及格</div>`));
  const side = el("div", "hs-war-side");
  const btns = el("div", "hs-war-btns");
  const actions = [
    // Dataview 的強制刷新不會重跑 dv.view，直接重建這個分頁
    ["重新整理", () => app.workspace.activeLeaf?.rebuildView()],
    ["備考總覽", () => open(OVERVIEW)],
  ];
  for (const [label, fn] of actions) {
    const b = el("span", "hs-war-btn", label);
    b.addEventListener("click", fn);
    btns.append(b);
  }
  side.append(btns);
  side.append(el("div", "hs-clock", daysLeft === null
    ? `<small>尚未設定考試日期</small><b class="hs-out">請填備考總覽</b>`
    : daysLeft >= 0
    ? `<small>距離考試・${md(examDate)}（${WEEK[m(examDate).day()]}）</small><b class="hs-out">${daysLeft}<em> 天</em></b>`
    : `<small>${md(examDate)} 已考完</small><b class="hs-out">辛苦了</b>`));
  head.append(side);
  hub.append(head);
}

const cols = el("div", "hs-cols");
const left = el("div", "hs-col"), right = el("div", "hs-col");
cols.append(left, right);
hub.append(cols);

// 教練下一步
{
  const [p, b] = panel("教練下一步", "從這幾件挑一件做");
  const card = el("div", "hs-parch hs-coach");
  const item = (dot, label, main, sub, path, extra) => {
    const r = el("div", `hs-step${path ? " go" : ""}`, `<i class="hs-sdot ${dot}"></i><div><small>${label}</small><b>${esc(main)}</b>${sub ? `<span>${esc(sub)}</span>` : ""}</div>`);
    if (path) r.querySelector("b").addEventListener("click", () => open(path));
    if (extra) r.querySelector("div").append(extra);
    card.append(r);
  };

  const fixCount = stuck.length + lowScore.length;
  if (stuck[0]) item("alert", `解卡點（${fixCount}）`, stuck[0].topic, `${stuck[0].code}・重複失分 ${stuck[0].repeat} 次・${md(stuck[0].date)}`,
    conceptPath(stuck[0].link) ?? stuck[0].path);
  else if (lowScore[0]) item("alert", `解卡點（${fixCount}）`, lowScore[0].title, `${lowScore[0].code}・自測 ${lowScore[0].score} 分`, lowScore[0].path);
  else item("alert", "解卡點（0）", "目前沒有卡住的概念");

  if (due.length) item("warn", `到期複習（${due.length}）`, due[0].title, `${due[0].code}・${due[0].weight} 級・上次 ${md(due[0].last)}，過期 ${due[0].overdue} 天`, due[0].path,
    due.length > 1 ? fold(`其餘 ${due.length - 1} 篇 ▾`, due.slice(1).map(n => fileRow(`${n.weight}｜${n.title}`, `過期 ${n.overdue} 天`, n.path))) : null);
  else item("warn", "到期複習（0）", "今天沒有到期的");

  if (unread.length) item("brass", `主線下一篇（還有 ${unread.length} 篇沒讀）`, unread[0].title, `${unread[0].code}・${unread[0].weight} 級`, unread[0].path);
  else item("brass", "主線下一篇", "筆記全部讀過了，改刷模擬考");

  if (pending.length) item("ok", `待寫考卷（${pending.length}）`, `${pending[0].subject} ${pending[0].range}`, `${md(pending[0].date)} 出卷・${pending[0].state}`, pending[0].path,
    pending.length > 1 ? fold(`其餘 ${pending.length - 1} 份 ▾`, pending.slice(1).map(e => fileRow(`${e.subject} ${e.range}`, e.state, e.path))) : null);

  b.append(card);
  left.append(p);
}

// 章節地圖
{
  const [p, b] = panel("章節地圖", "點格子打開那一節的指引摘要");
  const tally = { pass: 0, mix: 0, fail: 0, unread: 0, none: 0 };
  for (const subject of ["科一", "科二"]) {
    b.append(el("div", "hs-sec", subject === "科一" ? "科目一　人工智慧技術應用與規劃" : "科目二　大數據處理分析與應用"));
    const grid = el("div", "hs-map");
    for (const c of codes.filter(c => c.subject === subject)) {
      const list = notes.filter(n => n.code === c.code);
      const n = s => list.filter(x => x.state === s).length;
      const state = !list.length ? "none" : n("fail") ? "fail" : n("pass") === list.length ? "pass" : n("unread") === list.length ? "unread" : "mix";
      tally[state]++;
      const hot = stuck.some(s => s.code === c.code);
      const info = !list.length ? (c.weight === "C" ? "C 級不建筆記" : "還沒有筆記") : `過關 ${n("pass")}/${list.length}`;
      const tile = el("div", `hs-tile t-${state}${hot ? " hot" : ""}${c.cut ? " cut" : ""}`, `
        <div class="hs-tc"><b class="hs-out">${c.code}</b><em>${c.cut ? "砍・" : ""}${c.weight}</em></div>
        <div class="hs-tn">${esc(c.name)}</div><small>${info}・${esc(c.pct)}</small>`);
      tile.title = `${c.code} ${c.name}　真題佔比 ${c.pct}${c.cut ? "　（已決定砍：只掃指引摘要）" : ""}\n` +
        list.map(x => `${{ pass: "✅", fail: "✏️", unread: "⬜", read: "📖", check: "⚠️" }[x.state]} ${x.title}${x.score ? `（${x.score}）` : ""}`).join("\n");
      const guide = guides.find(g => g.basename.includes(c.code));
      if (guide) tile.addEventListener("click", () => open(guide.path));
      grid.append(tile);
    }
    b.append(grid);
  }
  b.append(el("div", "hs-war-legend",
    `<span><i class="t-pass"></i>全過關 ${tally.pass}</span><span><i class="t-mix"></i>還有沒讀或待校正 ${tally.mix}</span>` +
    `<span><i class="t-fail"></i>有自測未過 ${tally.fail}</span><span><i class="t-unread"></i>都還沒讀 ${tally.unread}</span>` +
    `<span><i class="hot"></i>紅框＝有重複失分</span><span>砍＝備考總覽該列標了「砍」，只掃指引摘要</span>`));
  const link = el("div", "hs-link", "打開考點權重表 ▶");
  link.addEventListener("click", () => open(WEIGHTS));
  b.append(link);
  left.append(p);
}

// 目前戰績
{
  const [p, b] = panel("目前戰績", "來自概念筆記 YAML 與錯題筆記");
  const pctPass = notes.length ? Math.round(passed.length / notes.length * 100) : 0;
  b.append(el("div", "hs-war-kpis", `
    <div><b class="hs-out">${pctPass}%</b><small>筆記過關 ${passed.length}/${notes.length}</small></div>
    <div><b class="hs-out">${unread.length}</b><small>篇還沒讀</small></div>
    <div><b class="hs-out">${misses.length}</b><small>題錯題已歸檔</small></div>
    <div class="${stuck.length ? "bad" : ""}"><b class="hs-out">${stuck.length}</b><small>個考點重複失分</small></div>`));
  right.append(p);
}

// 模擬考
{
  const [p, b] = panel("模擬考", "直線＝及格線 70 分");
  for (const [label, subject] of [["科一", "科目一"], ["科二", "科目二"], ["程式題", "程式題"]]) {
    const list = exams.filter(e => e.subject === subject || e.subject === label);
    const last = list.filter(e => e.range.includes("全科")).pop() ?? list[list.length - 1];
    // 程式題同一天出好幾卷，取那天的平均
    const sameDay = last?.kind === "程式" ? list.filter(e => e.date === last.date) : last ? [last] : [];
    const score = sameDay.length ? Math.round(sameDay.reduce((a, e) => a + e.score, 0) / sameDay.length) : null;
    const row = el("div", "hs-mock", `
      <span class="hs-out">${label}</span>
      <div class="hs-mbar ${score != null && score < 70 ? "low" : ""}"><i style="width:${score ?? 0}%"></i><u></u></div>
      <b class="hs-out">${score ?? "—"}</b>
      <small>${!last ? "還沒有成績" : `${md(last.date)}${sameDay.length > 1 ? ` ${sameDay.length} 卷平均` : ` ${esc(last.range)}`}　歷次 ${list.map(e => e.score).join("・")}`}</small>`);
    if (last) row.addEventListener("click", () => open(last.path));
    b.append(row);
  }
  if (pending.length) b.append(fold(`${pending.length} 份考卷等你作答或批改 ▾`, pending.map(e => fileRow(`${e.subject} ${e.range}`, `${md(e.date)}・${e.state}`, e.path))));
  right.append(p);
}

// 卡住的概念
{
  const [p, b] = panel("卡住的概念", "重複失分的考點，考前先唸這幾句");
  p.classList.add("hs-war-alert");
  if (!stuck.length && !lowScore.length) b.append(el("div", "hs-calm", "沒有重複失分的考點，保持下去"));
  for (const s of stuck.slice(0, STUCK_SHOW)) {
    const r = el("div", "hs-stuck", `
      <div class="hs-sh"><em>${esc(s.code)}</em><small>重複失分第 ${s.repeat} 次・${md(s.date)}</small></div>
      <b>${esc(s.topic)}</b>
      <div class="hs-shield">${esc(s.shield)}</div>`);
    r.addEventListener("click", () => open(conceptPath(s.link) ?? s.path));
    b.append(r);
  }
  if (stuck.length > STUCK_SHOW) b.append(fold(`其餘 ${stuck.length - STUCK_SHOW} 個 ▾`, stuck.slice(STUCK_SHOW).map(s => fileRow(s.topic, `第 ${s.repeat} 次`, s.path))));
  if (lowScore.length) {
    b.append(el("div", "hs-sec", "自測未過"));
    lowScore.forEach(n => b.append(fileRow(`${n.weight}｜${n.title}`, `${n.score} 分`, n.path)));
  }
  right.append(p);
}

dv.container.append(hub);
