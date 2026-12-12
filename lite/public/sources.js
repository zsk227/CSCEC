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
  name.textContent = check.name;
  const detail = document.createElement("span");
  detail.className = result(check);
  if (check.found) {
    detail.textContent = "读取 " + check.found + " 条 · 匹配 " + check.matched + " 条" + (check.latest ? " · 最新 " + check.latest : "");
  } else {
    detail.textContent = "未读到列表" + (check.lastSuccess ? " · 上次成功 " + time.format(new Date(check.lastSuccess)) : "");
  }
  item.append(name, detail);
  return item;
}

async function showChecks() {
  const response = await fetch("/feed.json");
  if (!response.ok) throw new Error("Feed unavailable");
  const { checks, checked } = await response.json();
  if (!checks?.length) {
    health.textContent = "本轮暂无采集记录，可从下方目录前往原站。";
    return;
  }
  const count = checks.filter((check) => check.found).length;
  const relevant = checks.filter((check) => check.matched).length;
  panel.querySelector("summary").textContent = "自动采集状态 · " + count + " / " + checks.length + " 个栏目读取成功";
  health.textContent = time.format(new Date(checked)) + " 核查，" + relevant + " 个栏目有专题匹配。匹配数包含已收录和重复条目。";
  document.querySelector(".check-tools").hidden = false;
  function render() {
    const keyword = search.value.trim().toLowerCase();
    const visible = checks.filter((check) => (mode.value === "all" || result(check) === mode.value)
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
