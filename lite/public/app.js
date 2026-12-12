import { compactTitle, edition, headlineKey, sixNetworks, topics } from "/topics.mjs";
import { supplierKey, mergeTenderCopies, projectNumber, sortTimeline, tenderHeading } from "/tenders.mjs";

const params = new URLSearchParams(location.search);
const tenderView = params.get("view") === "tenders";
const designView = params.get("view") === "design";
const designTypes = [
  { id: "", label: "全部" },
  { id: "project", label: "项目进展" },
  { id: "news", label: "院所资讯" },
  { id: "map", label: "设计院地图" },
];
const designKind = designTypes.find(({ id }) => id === params.get("kind"))?.id ?? "";
const designMapView = designView && designKind === "map";
const institute = (params.get("institute") ?? "").trim().slice(0, 80);
const topic = topics.find(({ id }) => id === params.get("topic"));
const query = (params.get("q") ?? "").trim().slice(0, 100);
const network = tenderView && topic?.id === "six-networks" ? sixNetworks.find(({ id }) => id === params.get("network")) : undefined;
const featuredView = !tenderView && !designView && params.get("view") !== "all" && !topic && !query;
const relatedView = params.get("related") === "1" && tenderView && Boolean(query);
const relatedNumber = relatedView ? projectNumber(query) ?? query.toUpperCase() : undefined;
const view = designView ? (designMapView ? "设计院地图" : "设计院动向") : tenderView ? "项目标讯" : featuredView ? "行业精选" : "全部动态";
const stageOptions = [
  { id: "", label: "全部阶段" },
  { id: "planning", label: "意向与计划" },
  { id: "bidding", label: "招采公告" },
  { id: "results", label: "候选与结果" },
  { id: "changes", label: "变更与答疑" },
  { id: "cscec-awards", label: "中建三局中标" },
];
const stage = stageOptions.find(({ id }) => id === params.get("stage"))?.id ?? "";
const digitalOnly = params.get("scope") === "digital";
const digitalTitle = /数字化|数字孪生|数字建造|数字住建|数字校园|数字园区|数智|智能|智慧|信息化|信息系统|管理平台|一张图|一网统管|一网通办|城市生命线|电子政务|算力|智算|数据中心|光通信|通信网|(?<![a-z0-9])[56]G(?![a-z0-9])|千兆光网|无人机|低空智联网|感知|监测系统|物联网|\b(?:BIM|CIM|GIS|ICT)\b/i;
const heading = document.querySelector("#feed-heading");
const list = document.querySelector("#feed");
const status = document.querySelector("#status");
const updated = document.querySelector("#updated");
const more = document.querySelector("#more");
const search = document.querySelector("#search");
const filters = document.querySelector("#filters");
const stageFilters = document.querySelector("#opportunity-filters");
const networkFilters = document.querySelector("#network-filters");
const designFilters = document.querySelector("#design-filters");
const instituteSelect = document.querySelector("#design-institute");
const preview = document.querySelector("#opportunity-preview");
const previewStatus = document.querySelector("#opportunity-status");

heading.textContent = relatedView ? "项目时间线" : [view, designView ? undefined : topic?.label, network?.label].filter(Boolean).join(" · ");
if (!featuredView) document.title = `${heading.textContent} · 行业资讯`;
function markNavigation() {
  const selected = location.hash === "#topics" ? "topics" : designView ? "design" : tenderView ? "tenders" : featuredView ? "featured" : "all";
  for (const link of document.querySelectorAll("[data-nav]")) {
    if (link.dataset.nav === selected) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  }
}
markNavigation();
window.addEventListener("hashchange", markNavigation);
document.querySelector("#query").value = query;
document.querySelector("#feed-tools").hidden = featuredView || relatedView;
preview.hidden = !featuredView;
document.querySelector("#content").classList.toggle("has-preview", featuredView);
stageFilters.hidden = !tenderView || relatedView;
document.querySelector(".hero").hidden = !featuredView;
document.querySelector(".references").hidden = !featuredView;
document.querySelector("#editor-note").hidden = !featuredView;
if (featuredView) import("/skyline.js").catch(() => { /* The banner also works without the drawing. */ });
const firmSelect = document.querySelector("#firm");
if (tenderView && !relatedView) {
  firmSelect.hidden = false;
  firmSelect.disabled = false;
  firmSelect.value = params.get("firm") ?? "";
  if (!firmSelect.value) firmSelect.value = "";
  firmSelect.addEventListener("change", () => search.requestSubmit());
}
if (designView) {
  filters.hidden = true;
  designFilters.hidden = false;
  document.querySelector("#design-source-link").hidden = false;
  search.hidden = designMapView;
  if (!designMapView) {
    instituteSelect.hidden = false;
    instituteSelect.disabled = false;
    instituteSelect.addEventListener("change", () => search.requestSubmit());
  }
}

function feedLink({ topicId = topic?.id, networkId = network?.id, nextStage = stage, digital = digitalOnly, q = query, related = relatedView } = {}) {
  const href = new URL("/", location.href);
  href.searchParams.set("view", tenderView || related ? "tenders" : "all");
  if (topicId) href.searchParams.set("topic", topicId);
  if (tenderView && topicId === "six-networks" && networkId && !related) href.searchParams.set("network", networkId);
  if (nextStage) href.searchParams.set("stage", nextStage);
  if ((tenderView || related) && digital) href.searchParams.set("scope", "digital");
  if (q) href.searchParams.set("q", q);
  if (!related && firmSelect.value) href.searchParams.set("firm", firmSelect.value);
  if (related) href.searchParams.set("related", "1");
  return `${href.pathname}${href.search}#articles`;
}

function filterLink(parent, label, href, selected) {
  const link = document.createElement("a");
  link.href = href;
  link.textContent = label;
  if (selected) link.setAttribute("aria-current", "page");
  parent.append(link);
  return link;
}

if (!featuredView && !relatedView && !designView) {
  for (const t of [{ id: "", label: "全部专题" }, ...topics]) {
    filterLink(filters, t.label, feedLink({ topicId: t.id }), t.id === (topic?.id ?? ""));
  }
}
if (tenderView && !relatedView) {
  for (const option of stageOptions) {
    filterLink(stageFilters, option.label, feedLink({ nextStage: option.id }), option.id === stage);
  }
  filterLink(stageFilters, digitalOnly ? "查看全部相关标讯" : "只看数字化项目",
    feedLink({ digital: !digitalOnly }), false).className = "scope";
}

if (tenderView && topic?.id === "six-networks" && !relatedView) {
  networkFilters.hidden = false;
  for (const option of [{ id: "", label: "全部六张网" }, ...sixNetworks]) {
    filterLink(networkFilters, option.label, feedLink({ networkId: option.id }), option.id === (network?.id ?? ""));
  }
}

if (designView) {
  for (const option of designTypes) {
    const href = new URL("/", location.href);
    href.searchParams.set("view", "design");
    if (option.id) href.searchParams.set("kind", option.id);
    if (institute) href.searchParams.set("institute", institute);
    if (query) href.searchParams.set("q", query);
    filterLink(designFilters, option.label, href.pathname + href.search + "#articles", option.id === designKind);
  }
}

for (const [name, value] of [["view", designView ? "design" : tenderView ? "tenders" : "all"], ["kind", designView && designKind], ["topic", topic?.id], ["network", network?.id], ["stage", stage], ["scope", tenderView && digitalOnly ? "digital" : ""]]) {
  if (!value) continue;
  const input = document.createElement("input");
  input.type = "hidden";
  input.name = name;
  input.value = value;
  search.append(input);
}

function matchesFirm(item) {
  const firm = firmSelect.value;
  if (!firm) return true;
  // The exchange search label covers several firms. Only use the notice title there.
  const text = compactTitle(item.title) + " " + item.source.split(" · ")[0];
  const buyers = { mobile: /中国移动|湖北移动/, unicom: /中国联通|中国联合网络通信|湖北联通/,
    telecom: /中国电信|湖北电信/, sgcc: /国家电网|国网湖北|国网.{2,6}供电公司/ };
  return firm === "all" ? Object.values(buyers).some(re => re.test(text)) : buyers[firm].test(text);
}

function noticeStage(item) {
  const title = compactTitle(item.title);
  if (item.cscecAward?.length) return { id: "results", label: "结果公告" };
  if (/答疑|澄清|补遗|更正|变更/.test(title)) return { id: "changes", label: "变更与答疑" };
  if (/采购意向/.test(title)) return { id: "planning", label: "采购意向" };
  if (/招标意向/.test(title)) return { id: "planning", label: "招标意向" };
  if (/采购计划/.test(title)) return { id: "planning", label: "采购计划" };
  if (/需求公示|征求意见/.test(title)) return { id: "planning", label: "需求公示" };
  if (/报建/.test(title)) return { id: "planning", label: "项目报建" };
  if (/招标预公告/.test(title)) return { id: "planning", label: "招标预公告" };
  if (/招标计划/.test(title) || /bidcloud\.hbggzy\.cn\/hubei\/zbygg\//.test(item.url)) return { id: "planning", label: "招标计划" };
  if (/候选人|评标结果/.test(title)) return { id: "results", label: "候选或评标结果" };
  if (/中选结果|中标|成交|废标|流标|终止/.test(title)) return { id: "results", label: "结果公告" };
  if (/hbggzyfwpt\.cn\/jyxx\/jsgcXmxxDetail2\?/.test(item.url)) return { id: "planning", label: "招标计划" };
  if (/hbggzyfwpt\.cn\/jyxx\/jsgcXmxxDetail3\?|bidcloud\.hbggzy\.cn\/hubei\/zbwjtqgs\//.test(item.url)) return { id: "planning", label: "招采文件提前公示" };
  const category = /\/jyxx\/00300[12]\/(00300[12]\d{3})\//.exec(item.url)?.[1];
  if (category === "003001002") return { id: "planning", label: "招标计划" };
  if (category === "003002001") return { id: "planning", label: "需求公示" };
  if (category === "003001004") return { id: "changes", label: "变更与答疑" };
  if (category === "003001005") return { id: "results", label: "候选或评标结果" };
  if (category === "003001006" || category === "003002004") return { id: "results", label: "结果公告" };
  if (/招标公告|招标采购|公开谈判采购|直接采购|招标文件|采购公告|资审|竞争性|询价|询比|比选公告|谈判公告/.test(title) || category === "003001003" || category === "003002002") {
    return { id: "bidding", label: "招采公告" };
  }
  if (item.channel === "采购结果") return { id: "results", label: "结果公告" };
  if (item.source.startsWith("中国电信 ·") || item.source.startsWith("国家电网 ·")) return { id: "bidding", label: "招采公告" };
  return { id: "", label: "公告" };
}

function metadataText(parent, value, className = "") {
  const text = document.createElement("span");
  text.textContent = value;
  if (className) text.className = className;
  parent.append(text);
}

function toRow(item, { compact = false, relatedCounts } = {}) {
  const row = document.createElement("li");
  row.className = "entry";
  const title = document.createElement("a");
  title.href = item.url;
  title.target = "_blank";
  title.rel = "noopener noreferrer";
  const tender = item.tender ? tenderHeading(item.title) : null;
  title.textContent = tender?.heading ?? item.title.replace(new RegExp("\\s+" + item.date + "$"), "");
  if (tender) {
    title.title = supplierKey(item) ? "打开联通供应商公告列表，按标题查询" : compactTitle(item.title);
    row.dataset.stage = noticeStage(item).id;
  }
  const metadata = document.createElement("div");
  metadata.className = "metadata";
  const date = document.createElement("time");
  date.dateTime = item.date;
  date.textContent = item.date;
  metadata.append(date);
  const shortSource = item.tender ? item.source.split(" · ")[0] : item.source;
  metadataText(metadata, shortSource, "origin");
  if (designView && item.design) {
    if (item.design.institute !== item.source) metadataText(metadata, item.design.institute);
    metadataText(metadata, item.design.stage ?? (item.design.kind === "project" ? "项目进展" : "院所资讯"), "tag");
  } else if (item.tender) {
    metadataText(metadata, noticeStage(item).label, "tag");
    if (supplierKey(item)) {
      metadataText(metadata, "原站选「" + item.channel + "」按标题查询");
      const copy = document.createElement("button");
      copy.type = "button";
      copy.textContent = "复制标题";
      copy.addEventListener("click", async () => {
        try {
          await navigator.clipboard.writeText(item.searchTitle ?? item.title);
          copy.textContent = "已复制";
        } catch {
          const range = document.createRange();
          range.selectNodeContents(title);
          window.getSelection().removeAllRanges();
          window.getSelection().addRange(range);
          copy.textContent = "请手动复制";
        }
      });
      metadata.append(copy);
    }
    if (!compact) {
      const portals = {
        "b2b.10086.cn": "https://b2b.10086.cn/#/biddingProcurementBulletin",
        "caigou.chinatelecom.com.cn": "https://caigou.chinatelecom.com.cn/search",
        "ecp.sgcc.com.cn": "https://ecp.sgcc.com.cn/ecp2.0/portal/#/list/list-com/2018032600000014_5_20180502001",
      };
      const portal = portals[new URL(item.url).hostname];
      if (portal) {
        const link = document.createElement("a");
        link.className = "related";
        link.href = portal;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.textContent = "平台查询 ↗";
        metadata.append(link);
      }
      const details = item.opportunity ?? {};
      const number = projectNumber(item.title);
      if (tender?.code) metadataText(metadata, tender.code, "project-code");
      if (item.cscecAward?.length) metadataText(metadata, `中标单位 ${item.cscecAward.join("、")}`);
      if (details.buyer) metadataText(metadata, `采购方 ${details.buyer}`);
      if (details.location) metadataText(metadata, `地点 ${details.location}`);
      const prices = [["预算", details.budget?.replace(/^预算金额\s*/, "")], ["最高限价", details.maximumPrice], ["合同估算价", details.estimate], ["投资总额", details.investmentTotal], ["中标金额", details.awardedPrice]];
      for (const [label, value] of prices) if (value) metadataText(metadata, `${label} ${value}`);
      if (details.amount && !prices.some(([, value]) => value)) {
        metadataText(metadata, details.expectedMonth ? `预算 ${details.amount}` : details.amount);
      }
      if (details.expectedMonth) metadataText(metadata, `预计采购 ${details.expectedMonth}`);
      if (details.deadline) metadataText(metadata, `投标或响应截止 ${details.deadline}`);
      if (!relatedView && number && relatedCounts?.get(number) > 1) {
        const related = document.createElement("a");
        related.className = "related";
        related.href = feedLink({ topicId: "", nextStage: "", digital: false, q: number, related: true });
        related.textContent = "项目时间线 ↗";
        metadata.append(related);
      }
    }
  } else {
    for (const subject of topics.filter(({ id }) => item.topics.includes(id))) metadataText(metadata, subject.label, "tag");
  }
  row.append(title, metadata);
  return row;
}

const day = 86_400_000;
const beijing = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Shanghai", year: "numeric", month: "2-digit", day: "2-digit" });
const now = Date.now();
const today = beijing.format(now);
const thirtyDaysAgo = beijing.format(now - 29 * day);

function renderPreview(items) {
  const recent = items.filter((item) => item.tender && item.date >= thirtyDaysAgo);
  const open = recent.filter((item) => ["planning", "bidding"].includes(noticeStage(item).id));
  const shown = open.sort((a, b) => b.date.localeCompare(a.date)
    || Number(digitalTitle.test(compactTitle(b.title))) - Number(digitalTitle.test(compactTitle(a.title)))
    || Number(noticeStage(b).id === "bidding") - Number(noticeStage(a).id === "bidding")).slice(0, 5);
  if (!shown.length) shown.push(...recent.slice(0, 5));
  const previewList = document.querySelector("#opportunity-feed");
  previewList.append(...shown.map((item) => toRow(item, { compact: true })));
  previewList.hidden = !shown.length;
  previewStatus.textContent = shown.length ? "近 30 天 · 最新项目标讯" : "近 30 天暂无项目标讯。";
  if (open.length) previewStatus.textContent = "近 30 天 · 意向、计划与招采公告";
  previewStatus.classList.toggle("sr-only", shown.length > 0);
}

async function loadFeed() {
  const response = await fetch("/feed.json");
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const feed = await response.json();
  const items = mergeTenderCopies(feed.items.filter((item) => /^https?:\/\//.test(item.url) && URL.canParse(item.url)), noticeStage);
  updated.dateTime = feed.checked ?? feed.updated;
  updated.textContent = `最近更新 ${feed.updatedLabel}`;
  updated.hidden = featuredView;
  const checked = new Date(feed.checked ?? feed.updated);
  const hours = Math.floor((now - checked.getTime()) / 3600000);
  const checkedTime = checked.toLocaleString("zh-CN", { timeZone: "Asia/Shanghai", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
  const freshness = (feed.checked ? "最近采集 " : "最近更新 ") + checkedTime + (hours >= 6 ? " · 已过 " + hours + " 小时" : "");
  const badge = document.querySelector(".hero-check");
  badge.title = "查看各信源最近一轮采集情况";
  badge.textContent = freshness;
  badge.hidden = !featuredView;
  badge.classList.toggle("delayed", hours >= 6);
  if (!featuredView && feed.checked) updated.textContent = freshness;

  if (designView) {
    const names = [...new Set(items.flatMap((item) => item.design ? [item.design.institute] : []))];
    for (const name of names.sort((a, b) => a.localeCompare(b, "zh-CN"))) instituteSelect.add(new Option(name, name));
    instituteSelect.value = names.includes(institute) ? institute : "";
  }

  if (featuredView) {
    const selected = edition(items, today);
    heading.textContent = selected.length && selected.every((item) => item.date === today) ? "今日精选" : "近 7 天精选";
    list.append(...selected.map((item) => toRow(item)));
    list.hidden = !selected.length;
    status.hidden = selected.length > 0;
    status.textContent = selected.length ? "" : "近 7 天暂无符合精选规则的内容。";
    renderPreview(items);
    const featuredTitles = new Set(selected.map((item) => headlineKey(item.title)));
    const latest = items.filter((item) => !item.tender && (!item.design || item.topics.length) && !featuredTitles.has(headlineKey(item.title))).slice(0, 5);
    document.querySelector("#latest-feed").append(...latest.map((item) => toRow(item)));
    document.querySelector("#latest").hidden = !latest.length;
  } else {
    const matches = relatedView
      ? sortTimeline(items.filter((item) => item.tender && projectNumber(item.title) === relatedNumber), noticeStage)
      : items.filter((item) => (designView
        ? item.design && (!designKind || item.design.kind === designKind) && (!instituteSelect.value || item.design.institute === instituteSelect.value)
        : item.tender === tenderView && (tenderView || !item.design || item.topics.length)) &&
      (!tenderView || matchesFirm(item)) &&
      (!tenderView || !digitalOnly || digitalTitle.test(compactTitle(item.title))) &&
      (!topic || designView || item.topics.includes(topic.id) || (topic.id === "six-networks" && topic.terms.test(compactTitle(item.title)))) &&
      (!network || network.terms.test(compactTitle(item.title))) &&
      (!stage || !tenderView || (stage === "cscec-awards" ? item.cscecAward?.length : noticeStage(item).id === stage)) &&
      (!query || `${compactTitle(item.title)} ${item.source} ${item.opportunity?.buyer ?? ""} ${item.opportunity?.location ?? ""} ${item.cscecAward?.join(" ") ?? ""} ${item.design?.institute ?? ""}`
        .toLowerCase().replace(/\s+/g, "").includes(compactTitle(query).toLowerCase().replace(/\s+/g, ""))));

    const relatedCounts = new Map();
    if (tenderView && !relatedView) {
      for (const item of items) {
        const number = item.tender && projectNumber(item.title);
        if (number) relatedCounts.set(number, (relatedCounts.get(number) ?? 0) + 1);
      }
    }
    let count = 0;
    const renderNext = () => {
      const next = matches.slice(count, count + 30);
      list.append(...next.map((item) => toRow(item, { relatedCounts })));
      count += next.length;
      list.hidden = count === 0;
      more.hidden = count >= matches.length;
      status.textContent = count ? `共 ${matches.length} 条，当前显示 ${count} 条` : designView ? "当前筛选暂无院所动态。" : "当前筛选暂无内容，可切换专题或修改搜索词。";
      if (firmSelect.value === "unicom") status.textContent += " · 来源为联通合作方门户及湖北公共资源交易平台";
    };
    if (!matches.length && !relatedView) {
      const reset = new URL("/", location.href);
      reset.searchParams.set("view", designView ? "design" : tenderView ? "tenders" : "all");
      filterLink(document.querySelector("#feed-tools"), "清空筛选", reset.search + "#articles", false).className = "section-link";
    }
    more.addEventListener("click", renderNext);
    renderNext();
  }
}

try {
  if (designMapView) {
    status.textContent = "正在读取设计院地图…";
    const { renderDesignMap } = await import("/design-map.mjs");
    const map = document.querySelector("#design-map");
    renderDesignMap(map);
    map.hidden = false;
    status.hidden = true;
  } else await loadFeed();
} catch {
  status.textContent = designMapView ? "设计院地图暂时无法读取，请稍后刷新。" : "资讯列表暂时无法读取，请稍后刷新。";
  previewStatus.textContent = "项目标讯暂时无法读取，请稍后刷新。";
}
