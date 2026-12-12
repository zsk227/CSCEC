// Builds a public list from the approved web and JSON sources, without a database or model calls.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { supplierKey } from "./tenders.mjs";
import { fragmentKey, validatedBatch } from "./supplement.mjs";
import { join } from "node:path";
import { beijingDate, beijingTime } from "@aihot/contracts/time";
import { assertSupportedConfig } from "../packages/backend/src/sources/config-keys.ts";
import { fetchJsonList } from "../packages/backend/src/sources/json-list.ts";
import { fetchDetail, fetchWebList } from "../packages/backend/src/sources/web-list.ts";
import { guardedFetch, requireOk } from "../packages/backend/src/lib/http-fetch.ts";
import { normalizeUrl } from "../packages/backend/src/lib/url.ts";
import type { Candidate, SourceRow } from "../packages/backend/src/sources/types.ts";
import { articleUrl } from "./links.ts";
import { parseProcurementProjects } from "./procurement-intentions.ts";
import { isAwardNotice, readCscecAwards } from "./cscec-awards.ts";
import { compactTitle, topics } from "./topics.mjs";

type Opportunity = { buyer?: string; location?: string; amount?: string; budget?: string; maximumPrice?: string; estimate?: string; investmentTotal?: string; awardedPrice?: string; deadline?: string; expectedMonth?: string };
type Design = { institute: string; kind: "project" | "news"; stage?: string };
type Entry = { title: string; url: string; source: string; date: string; topics: string[]; tender: boolean; curated?: true; opportunity?: Opportunity; cscecAward?: string[]; design?: Design };
type SourceCheck = { id: string; name: string; url: string; found: number; matched: number; latest?: string; lastSuccess?: string };
type DomesticCheck = SourceCheck & { details?: number };
type Feed = { supplement?: { checked: string; checks: DomesticCheck[] }; checked?: string; checks?: SourceCheck[]; updated: string; updatedLabel: string; items: Entry[] };
type WechatLink = Pick<Entry, "title" | "url" | "date" | "topics"> & { sourceId: string };

const archiveDays = 120;
const now = new Date();
const earliest = beijingDate(new Date(now.getTime() - archiveDays * 86_400_000));
const currentDate = beijingDate(now);
const out = process.argv[2] ?? "lite/dist";
const old = process.argv[3];
const input: { sources: SourceRow[] } = JSON.parse(readFileSync(new URL("../industry/sources.json", import.meta.url), "utf8"));
const sources = input.sources.filter((source) => source.enabled !== false && ["web_list", "json_list"].includes(source.kind));
const previous: Feed | undefined = old && existsSync(old) ? JSON.parse(readFileSync(old, "utf8")) : undefined;
const checks: SourceCheck[] = [];
const lastSuccess = new Map(previous?.checks?.map((check) => [check.id, check.lastSuccess]));
const notice = /招标|采购|成交|中标|竞争性(?:磋商|谈判)|询价|询比/;

function isExchangeNotice(url: string): boolean {
  return /^https?:\/\/(?:www\.)?hbggzyfwpt\.cn\/jyxx\//i.test(url);
}

function isTender(title: string, source: SourceRow, url: string): boolean {
  return source.id.startsWith("hb-tenders-") ||
    (source.id === "hubei-exchange-notices" && isExchangeNotice(url)) ||
    (["hb-procurement-intentions", "hubei-exchange-notices"].includes(source.id) && notice.test(title));
}

function topicIds(title: string): string[] {
  const text = compactTitle(title);
  return topics.filter((topic) => topic.terms.test(text)).map((topic) => topic.id);
}

function opportunity(excerpt: string, finalResult: boolean): Opportunity | undefined {
  const buyer = /(?:招标人为|(?:采购人|采购单位|招标人)\s*[:：])\s*([\p{Script=Han}（）()·]{4,60})(?=[，。；、;,.]|\s|$)/u.exec(excerpt)?.[1];
  const location = /建设地点\s*[:：]\s*([^。；，;<>]{2,35}?)(?=[。；，;]|\s+(?:建设规模|其他|招标范围)|$)/.exec(excerpt)?.[1].trim();
  const price = (field: string) => new RegExp(
    String.raw`(?:${field})\s*(?:[:：]|为)\s*(?:人民币\s*)?(\d[\d,]*(?:\.\d+)?\s*(?:亿元|万元|元))`,
  ).exec(excerpt)?.[1]?.replace(/\s+/g, "");
  const budget = price("采购预算(?:金额)?|预算金额|项目预算");
  const maximumPrice = price("招标控制价|最高限价|采购控制价");
  const estimate = price("合同估算价");
  const investmentTotal = price("投资总额");
  const awardedPrice = finalResult ? price("中标(?:\\(成交\\)|（成交）)?金额|成交金额|中标价") : undefined;
  const deadline = /(?:投标文件递交截止时间|投标截止时间|响应文件提交截止时间)\s*(?:为|[:：])\s*(20\d{2}[-年/]\s*\d{1,2}[-月/]\s*\d{1,2}日?(?:\s+\d{1,2}[:：]\d{2})?)/.exec(excerpt)?.[1];
  const fields = { buyer, location, budget, maximumPrice, estimate, investmentTotal, awardedPrice, deadline };
  const present = Object.fromEntries(Object.entries(fields).filter(([, value]) => value !== undefined));
  return Object.keys(present).length ? present : undefined;
}

function designUpdate(institute: string, title: string): Design {
  const text = compactTitle(title);
  for (const [stage, pattern] of [
    ["候选公示", /中标候选|预中标|评标结果/],
    ["中标动态", /中标|中选|成交结果/],
    ["签约动态", /(?:项目|工程|合同).{0,35}签约|签约.{0,35}(?:项目|工程)/],
    ["方案与批复", /方案.{0,18}(?:公示|获批|通过|审查)|初步设计.{0,18}(?:批复|获批)|(?:施工图|BIM).{0,12}(?:审查|通过)/i],
    ["建设进展", /开工|开建|封顶|竣工|交付|建成|投用|通车|开通运营/],
    ["项目动态", /设计案例|项目纪实|项目进展|设计项目|工程总承包|由.{0,20}(?:承担|负责|参与)设计/],
  ] as const) {
    if (pattern.test(text)) return { institute, kind: "project", stage };
  }
  return { institute, kind: "news" };
}

function normalize(item: Candidate, source: SourceRow, matched = topicIds(item.title)): Entry | null {
  const design = source.id.startsWith("design-") ? designUpdate(source.name, item.title) : undefined;
  if (design && /党委理论|党委会专题学习|党委传达学习|会议暨.*职代会|职工体检|工会会员|运动月|专题读书班|热烈庆祝中华人民共和国/.test(item.title)) return null;
  // A match in the title avoids publishing tenders that mention a keyword only in standard clauses.
  const tender = isTender(compactTitle(item.title), source, item.url);
  const carrier = source.id === "hb-tenders-carriers" &&
    /中国联通|湖北联通|中国联合网络通信|中国电信|中国移动|国网湖北|国网.{2,6}供电公司/.test(compactTitle(item.title));
  if (source.id === "hb-tenders-carriers" && !carrier) return null;
  if ((!matched.length && !design && !carrier) || !item.publishedAt) return null;
  const url = articleUrl(item.url);
  if (!url) return null;
  const date = beijingDate(item.publishedAt);
  if (date < earliest || date > currentDate) return null;
  const detail = tender && item.excerpt ? opportunity(item.excerpt, isAwardNotice(item.title, url)) : undefined;
  return { title: item.title, url, source: source.name, date, topics: matched, tender, ...(detail && { opportunity: detail }), ...(design && { design }) };
}

// The portal lists monthly notices under a buyer's name. Project names are in the public notice table.
async function readProcurementIntentions(items: Candidate[], source: SourceRow) {
  const recent = items.filter((item) => item.publishedAt && beijingDate(item.publishedAt) >= earliest
    && /^https?:\/\/www\.ccgp-hubei\.gov\.cn\/notice\/20\d{4}\/cgyxgg_[a-z0-9]+\.html$/i.test(item.url)).slice(0, 15);
  const entries: Entry[] = [];
  for (let at = 0; at < recent.length; at += 3) {
    const batch = await Promise.all(recent.slice(at, at + 3).map(async (item) => {
      const page = await guardedFetch(item.url, { timeoutMs: 6000, maxBytes: 1024 * 1024 })
        .then(requireOk).catch(() => null);
      const projects = page ? parseProcurementProjects(page.text())
        .map((project) => ({ ...project, topics: topicIds(project.title + " " + project.requirement) }))
        .filter((project) => project.topics.length) : [];
      if (!projects.length) return normalize(item, source);
      const names = [...new Set(projects.map((project) => project.title))];
      const title = names.slice(0, 3).join("、") + (names.length > 3 ? "等" + names.length + "个项目" : "") + "（采购意向）";
      const matched = [...new Set(projects.flatMap((project) => project.topics))];
      const entry = normalize({ ...item, title }, source, matched);
      if (!entry) return null;
      const buyer = item.title.split(/\s*20\d{2}\s*年/)[0]?.trim();
      const { amount, expectedMonth } = projects.length === 1 ? projects[0]! : {};
      return { ...entry, opportunity: { buyer, budget: amount, expectedMonth } };
    }));
    entries.push(...batch.filter((entry): entry is Entry => entry !== null));
  }
  return { found: items.length, items: entries };
}

async function read(source: SourceRow) {
  assertSupportedConfig(source.kind, source.config);
  if (typeof source.config.url !== "string" || !/^https?:\/\//.test(source.config.url) || /^https?:\/\/r\.jina\.ai\//.test(source.config.url)) {
    throw new Error("Only public, direct listings are allowed");
  }
  const items = await (source.kind === "json_list" ? fetchJsonList(source) : fetchWebList(source));
  if (source.id === "hb-procurement-intentions") return readProcurementIntentions(items, source);
  let dateReads = 0;
  for (const item of items) {
    if (item.publishedAt || !source.config.detail || dateReads >= 4 || (!source.id.startsWith("design-") && !topicIds(item.title).length)) continue;
    dateReads++;
    const detail = await fetchDetail(item.url, source, { date: true, title: false, summary: false, body: false }).catch(() => null);
    if (detail?.publishedAt) item.publishedAt = detail.publishedAt;
  }
  return { found: items.length, items: items.map((item) => normalize(item, source)).filter((item): item is Entry => item !== null) };
}

// Keep canonical identity keys separate from the original links readers open.
const entries = new Map<string, Entry>();
for (const item of previous?.items ?? []) {
  if (item.curated || item.date < earliest || item.date > currentDate) continue;
  const url = articleUrl(item.url, { legacy: true });
  if (!url) continue;
  const topics = [...new Set([...item.topics, ...topicIds(item.title)])];
  entries.set(supplierKey(item) ?? fragmentKey(url) ?? normalizeUrl(url)!, { ...item, url, topics, tender: item.tender || isExchangeNotice(url) });
}
let successful = 0;
let tenderSources = 0;
let newsSources = 0;
// Serialize each portal's requests while unrelated hosts progress independently.
const queues = Map.groupBy(sources, (source) => new URL(String(source.config.url)).hostname);
const pendingHosts = queues.values();
const results = new Map<string, Awaited<ReturnType<typeof read>>>();
async function readHosts() {
  for (const queue of pendingHosts) {
    for (const source of queue) {
      try {
        const result = await read(source);
        if (!result.found) throw new Error("The source returned an empty listing");
        results.set(source.id, result);
        console.log(source.id + ": " + result.found + " listings, " + result.items.length + " matched");
      } catch (error) {
        console.warn(source.id + ": unavailable", error instanceof Error ? error.message : String(error));
      }
    }
  }
}
await Promise.all(Array.from({ length: 5 }, readHosts));

// Apply results in configuration order so network timing never changes the winning copy.
for (const source of sources) {
  const result = results.get(source.id);
  checks.push({
    id: source.id, name: source.name, url: String(source.config.url),
    found: result?.found ?? 0, matched: result?.items.length ?? 0,
    latest: result?.items.map((entry) => entry.date).sort().at(-1),
    lastSuccess: result ? now.toISOString() : lastSuccess.get(source.id),
  });
  if (!result) continue;
  successful++;
  if (source.kind === "json_list") tenderSources++;
  else newsSources++;
  for (const item of result.items) {
    const key = normalizeUrl(item.url)!;
    const existing = entries.get(key);
    const details = item.opportunity ?? existing?.opportunity;
    const cscecAward = existing?.date === item.date && compactTitle(existing.title) === compactTitle(item.title)
      ? existing.cscecAward : undefined;
    entries.set(key, { ...item, tender: item.tender || existing?.tender === true, ...(details && { opportunity: details }), ...(cscecAward && { cscecAward }) });
  }
}

const wechatLinks: WechatLink[] = JSON.parse(readFileSync(new URL("./wechat-links.json", import.meta.url), "utf8"));
for (const { sourceId, title, url, date, topics: selectedTopics } of wechatLinks) {
  const source = input.sources.find((source) => source.id === sourceId && source.kind === "mp_account");
  if (!source || !title.trim() || !/^https:\/\/mp\.weixin\.qq\.com\/s\/[\w-]+$/.test(url) ||
      !/^\d{4}-\d{2}-\d{2}$/.test(date) || !selectedTopics.every((id) => topics.some((topic) => topic.id === id))) {
    throw new Error(`Invalid curated WeChat link for ${sourceId}`);
  }
  const key = normalizeUrl(url)!;
  if (date < earliest || date > currentDate || entries.has(key)) continue;
  entries.set(key, { title, url, date, source: `${source.name} · 微信公众号`, topics: [...new Set([...selectedTopics, ...topicIds(title)])], tender: false, curated: true });
}

// Confirmed public notices from search interfaces that have no stable unattended collection path.
const verifiedTenders: Pick<Entry, "title" | "url" | "source" | "date" | "opportunity">[] =
  JSON.parse(readFileSync(new URL("./verified-tenders.json", import.meta.url), "utf8"));
for (const item of verifiedTenders) {
  const url = articleUrl(item.url);
  const matched = topicIds(item.title);
  if (!url || !/^\d{4}-\d{2}-\d{2}$/.test(item.date) || !item.source.trim() || !matched.length) {
    throw new Error("Invalid verified tender " + item.title);
  }
  const key = normalizeUrl(url)!;
  if (item.date >= earliest && item.date <= currentDate && !entries.has(key)) {
    entries.set(key, { ...item, url, topics: matched, tender: true, curated: true });
  }
}

const designLinks: (Pick<Entry, "title" | "url" | "source" | "date"> & { design: Design })[] =
  JSON.parse(readFileSync(new URL("./design-links.json", import.meta.url), "utf8"));
for (const item of designLinks) {
  const url = articleUrl(item.url);
  if (!url || !/^\d{4}-\d{2}-\d{2}$/.test(item.date) || !item.design.institute.trim()) {
    throw new Error("Invalid verified design update " + item.title);
  }
  if (item.date < earliest || item.date > currentDate) continue;
  const key = normalizeUrl(url)!;
  const existing = entries.get(key);
  const entry = existing ?? { ...item, url, topics: topicIds(item.title), tender: false, curated: true };
  entries.set(key, { ...entry, design: item.design });
}

// Keep local checks distinct from the current cloud run. Do not refresh their time on cloud-only runs.
let supplement = previous?.supplement;
if (process.env.DOMESTIC_BATCH) {
  const raw = gunzipSync(Buffer.from(process.env.DOMESTIC_BATCH, "base64"), { maxOutputLength: 512_000 });
  const payload = JSON.parse(raw.toString("utf8"));
  const at = Date.parse(payload.checked);
  if (!Number.isFinite(at) || at > Date.now() + 300_000 || at < Date.now() - 86400000) throw Error("Stale local batch");
  if (!supplement || at > Date.parse(supplement.checked)) {
    const checks: DomesticCheck[] = [];
    const checked = new Date(at).toISOString();
    const batches = validatedBatch(payload.batch, sources, earliest, currentDate);
    for (const { id, name, url, found, rows, details } of batches) {
      const last = supplement?.checks.find(c => c.id === id)?.lastSuccess;
      checks.push({ id, name, url, found, details, matched: rows.length,
        latest: rows.map((row: Entry) => row.date).sort().at(-1), lastSuccess: found ? checked : last });
      for (const row of rows) {
        const key = supplierKey(row) ?? fragmentKey(row.url) ?? normalizeUrl(row.url)!;
        const existing = entries.get(key);
        if (existing?.curated || existing?.cscecAward) continue;
        entries.set(key, row);
      }
    }
    supplement = { checked, checks };
    console.log("Domestic lists read", checks.filter(c => c.found).length, "of", checks.length);
  }
}
for (const entry of entries.values()) {
  if (entry.tender) entry.title = compactTitle(entry.title);
}
const items = [...entries.values()].sort((a, b) => b.date.localeCompare(a.date) || a.url.localeCompare(b.url));
// Check official detail pages for published results, including results already in the retained feed.
const pendingAwards = items.filter((item) => item.tender && !item.cscecAward && isAwardNotice(item.title, item.url)).slice(0, 40);
for (let offset = 0; offset < pendingAwards.length; offset += 3) {
  await Promise.all(pendingAwards.slice(offset, offset + 3).map(async (item) => {
    try {
      const page = requireOk(await guardedFetch(item.url, { timeoutMs: 7000, maxBytes: 1024 * 1024 }));
      // The group names must come from a winner field, never from a general page mention.
      const result = readCscecAwards(page.text());
      if (result) item.cscecAward = result;
    } catch {
      // Keep the notice and retry the enrichment at the next collection.
    }
  }));
}
console.log(`Checked ${pendingAwards.length} result notices. Feed contains ${items.filter((item) => item.cscecAward?.length).length} confirmed CSCEC 3rd Bureau awards.`);
console.log(`Sources ${successful}/${sources.length} (${newsSources} web, ${tenderSources} Hubei searches). Feed ${items.length} items (${items.filter((item) => item.tender).length} tenders).`);
if (!tenderSources || !newsSources || !items.some((item) => item.tender) || !items.some((item) => !item.tender && !item.curated)) {
  throw new Error("Collection must verify both Hubei tender searches and industry articles before publishing");
}
mkdirSync(out, { recursive: true });
const unchanged = previous && JSON.stringify(previous.items) === JSON.stringify(items);
const updated = unchanged ? previous.updated : now.toISOString();
writeFileSync(join(out, "feed.json"), JSON.stringify({ checked: now.toISOString(), checks, supplement, updated, updatedLabel: `${beijingDate(updated)} ${beijingTime(updated)}`, items } satisfies Feed));
