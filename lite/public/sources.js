const panel = document.querySelector("#checks");
const health = document.querySelector("#health");
const list = document.querySelector("#check-list");
const search = document.querySelector("#check-query");
const mode = document.querySelector("#check-mode");
const time = new Intl.DateTimeFormat("zh-CN", { timeZone: "Asia/Shanghai", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });

function result(check) {
  if (!check.found) return "failed";
  return check.matched ? "hit" : "empty";
}

function row(check) {
  const item = document.createElement("li");
  const name = document.createElement("span");
  name.textContent = check.name + (check.local ? " · 补采" : "");
  const detail = document.createElement("span");
  detail.className = result(check);
  if (check.found) {
    detail.textContent = "读取 " + check.found + " 条" + (check.details != null ? " · 解析正文 " + check.details + " 份" : "") + " · 匹配 " + check.matched + " 条" + (check.latest ? " · 最新 " + check.latest : "");
  } else {
    detail.textContent = "未读到列表" + (check.lastSuccess ? " · 上次成功 " + time.format(new Date(check.lastSuccess)) : "");
  }
  item.append(name, detail);
  return item;
}

async function showChecks() {
  const response = await fetch("/feed.json");
  if (!response.ok) throw new Error("Feed unavailable");
  const { checks: cloud, checked, supplement } = await response.json();
  if (!cloud?.length) {
    health.textContent = "本轮暂无采集记录，可从下方目录前往原站。";
    return;
  }
  const merged = new Map(cloud.map(c => [c.id, c]));
  const stale = supplement && Date.now() - Date.parse(supplement.checked) > 86400000;
  for (const c of supplement?.checks ?? []) {
    const online = merged.get(c.id);
    if (online?.found && (stale || !c.found || online.matched >= c.matched)) continue;
    merged.set(c.id, { ...c, local: true, ...(stale && { found: 0, matched: 0 }) });
  }
  const checks = [...merged.values()];
  const count = checks.filter(c => c.found).length;
  panel.querySelector("summary").textContent = "自动采集状态 · " + count + " / " + checks.length + " 个栏目读取成功";
  health.textContent = "云端 " + time.format(new Date(checked)) + " 读取 " + cloud.filter(c => c.found).length + " / " + cloud.length
    + (supplement ? " · 本地补采 " + time.format(new Date(supplement.checked)) + (stale ? "（已超过 24 小时，不计入成功）" : "") : "")
    + "。同一栏目只计一次，匹配数含历史及重复条目。";
  document.querySelector(".check-tools").hidden = false;
  function render() {
    const keyword = search.value.trim().toLowerCase();
    const visible = checks.filter((check) => (mode.value === "all" || (mode.value === "local" && check.local) || result(check) === mode.value)
      && check.name.toLowerCase().includes(keyword));
    list.replaceChildren(...visible.map(row));
    if (!visible.length) list.textContent = "没有符合条件的栏目。";
  }
  mode.addEventListener("change", render);
  search.addEventListener("input", render);
  render();
}
if (location.hash === "#checks") panel.open = true;
showChecks().catch(() => { health.textContent = "暂时无法读取采集记录，可从下方目录前往原站。"; });
