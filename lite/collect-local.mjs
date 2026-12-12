// Optional domestic reader. Only dispatch public notice fields, never page bodies or browser state.
import { gzipSync } from "node:zlib";
import { execFile, spawnSync } from "node:child_process";
import { promisify } from "node:util";
import { readFileSync, mkdirSync, writeFileSync } from "node:fs";
import { chromium } from "playwright";
import { beijingDate } from "@aihot/contracts/time";
import { fromHtml } from "../packages/backend/src/sources/web-list.ts";
import { parseProcurementProjects } from "./procurement-intentions.ts";
import { firms, localIds, matches, relevant, validatedBatch } from "./supplement.mjs";

const run = promisify(execFile);
const sources = JSON.parse(readFileSync(new URL("../industry/sources.json", import.meta.url))).sources;
const today = beijingDate(new Date());
const earliest = beijingDate(new Date(Date.now() - 120 * 86400000));
const out = ".data/domestic";
mkdirSync(out, { recursive: true });
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

async function read(url, body) {
  const args = ["-fsS", "--max-time", "16", "--max-filesize", "3000000", "--proto", "=http,https"];
  if (body) args.push("-H", "Content-Type: application/json", "--data-raw", JSON.stringify(body));
  // Only fixed listings and links checked against the procurement host below. Never follow redirects.
  return (await run("curl.exe", [...args, url], { windowsHide: true, maxBuffer: 3200000, timeout: 19000 })).stdout;
}

let browser;
async function pageAt(url) {
  browser ??= chromium.launch({ channel: "msedge", chromiumSandbox: true });
  const page = await (await browser).newPage({ acceptDownloads: false });
  try {
    await page.goto(url, { waitUntil: "domcontentloaded", timeout: 30000 });
    if (new URL(page.url()).origin !== new URL(url).origin) throw Error("Unexpected redirect");
    return page;
  } catch (e) {
    await page.close();
    throw e;
  }
}

async function listing(source, url) {
  const parse = html => fromHtml(html, url, source).filter(row => row.publishedAt && new URL(row.url).host === new URL(url).host);
  const rows = await read(url).then(parse).catch(() => []);
  if (rows.length || source.id === "camet-industry") return rows;
  const page = await pageAt(url);
  try {
    await page.locator(source.config.itemSelector).first().waitFor({ state: "attached", timeout: 6500 }).catch(() => {});
    return parse(await page.content());
  } finally { await page.close(); }
}

async function intentions(source) {
  const notices = new Map();
  for (let n = 1; n <= 3; n++) {
    const url = source.config.url.replace("index_1.html", "index_" + n + ".html");
    const list = await listing(source, url).catch(() => []);
    for (const item of list) {
      if (/^https:\/\/www\.ccgp-hubei\.gov\.cn\/notice\/20\d{4}\/cgyxgg_\w+\.html$/.test(item.url)) notices.set(item.url, item);
    }
    if (!list.length && n > 1) break;
  }
  let cached = {};
  try { cached = JSON.parse(readFileSync(out + "/intent-cache.json")); } catch {}
  const next = {};
  const items = [];
  let details = 0;
  const pending = notices.values();
  async function worker() {
    for (const item of pending) {
      const { url } = item;
      let projects = cached[url]?.day === today ? cached[url].projects : null;
      if (!projects) {
        let parsed = parseProcurementProjects(await read(url).catch(() => ""));
        if (!parsed.length) {
          await sleep(1200);
          parsed = parseProcurementProjects(await read(url).catch(() => ""));
        }
        await sleep(420);
        if (!parsed.length) continue;
        projects = parsed.map(({ title, requirement, amount, expectedMonth }) => ({
          title, amount, expectedMonth, topics: matches(title + " " + requirement),
        })).filter(p => p.topics.length);
      }
      next[url] = { day: today, projects };
      details++;
      if (!projects.length) continue;
      const names = [...new Set(projects.map(p => p.title))];
      const title = names.slice(0, 3).join("、").slice(0, 440) + (names.length > 3 ? "等" + names.length + "个项目" : "") + "（采购意向）";
      items.push({ title, date: beijingDate(item.publishedAt), url, topics: [...new Set(projects.flatMap(p => p.topics))],
        buyer: item.title.split(/\s*20\d{2}\s*年/)[0].trim(),
        ...(projects.length === 1 && { budget: projects[0].amount, expectedMonth: projects[0].expectedMonth }) });
    }
  }
  await Promise.all([worker(), worker()]);
  writeFileSync(out + "/intent-cache.json", JSON.stringify(next));
  return { found: notices.size, details, items };
}

async function enterprise(id) {
  const site = firms.get(id).site;
  const rows = new Map();
  const add = (title, date, url) => {
    if (title && date && date >= earliest && date <= today) rows.set(url, { title, date, url });
  };
  if (id === "unicom") {
    const page = await pageAt(site);
    try {
      await page.getByPlaceholder("请输入公告标题").waitFor({ timeout: 20000 });
      const records = await page.evaluate(async () => {
        const data = [];
        for (const noticeType of ["采购计划", "采购准备", "采购实施", "采购结果"]) {
          const body = { page: 1, size: 30, noticeType, noticeTitle: "", noticeGroup: "PUR", startTime: "", endTime: "", attribute4: "42" };
          const res = await fetch("/app/api/index/noticeDetail", { method: "POST", headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body), signal: AbortSignal.timeout(12000) });
          const listing = (await res.json()).data.purBeansInfoPage;
          for (const r of listing.list) data.push({ title: r.noticeTitle, date: r.startTime ?? r.createDate, channel: noticeType });
        }
        return data;
      });
      for (const r of records) {
        if (!r.title || !r.date || !Number.isFinite(Date.parse(r.date))) continue;
        const date = beijingDate(new Date(r.date));
        if (date >= earliest && date <= today) rows.set(date + r.title, { ...r, date, url: site });
      }
    } finally { await page.close(); }
  } else if (id === "mobile") {
    const body = { name: "", publishType: "PROCUREMENT", purchaseType: "", companyType: "HB", size: 20, current: 1, sfactApplColumn5: "PC" };
    for (const current of [1, 2]) {
      const data = await read(site + "api-b2b/api-sync-es/white_list_api/b2b/publish/queryList", { ...body, current }).then(JSON.parse).catch(() => null);
      for (const r of data?.data?.content ?? []) {
        if (r.companyTypeName !== "湖北" || !/^\d+$/.test(r.id) || !r.uuid || !r.publishOneType) continue;
        const query = new URLSearchParams({ publishId: r.id, publishUuid: r.uuid, publishType: r.publishType, publishOneType: r.publishOneType });
        add(r.name, r.publishDate?.slice(0, 10), site + "#/noticeDetail?" + query);
      }
    }
  } else if (id === "telecom") {
    for (const [type, code] of [["cgjh10",23], ["e2no",1], ["e3erht",3], ["e8vif",5]]) {
      const body = { pageNum: 1, pageSize: 20, type, title: "", provinceCode: "06", noticeSummary: "" };
      const data = await read(site + "portal/base/announcementJoin/queryListNew", body).then(JSON.parse).catch(() => null);
      for (const r of data?.data?.pageInfo?.list ?? []) {
        if (r.provinceName !== "湖北" || r.isCancel || !r.securityViewCode || !r.docTypeCode || !r.docId) continue;
        const query = new URLSearchParams({ id: r.docId, type: code, docTypeCode: r.docTypeCode, securityViewCode: r.securityViewCode });
        add(r.docTitle, r.createDate?.slice(0, 10), site + "DeclareDetails?" + query);
      }
    }
  } else if (id === "sgcc") {
    const page = await pageAt(site + "#/list/list-com/2018032600000014_5_20180502001");
    try {
      await page.locator('input[name="orgName"]').waitFor({ timeout: 20000 });
      const notes = await page.evaluate(async () => {
        const body = { index: 1, size: 40, firstPageMenuId: "20180502001", orgId: "2019061900100359", key: "", year: "", orgName: "国网湖北省电力有限公司" };
        const r = await fetch("/ecp2.0/ecpwcmcore//index/noteList", {
          method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout(18000),
        });
        return (await r.json()).resultValue.noteList;
      });
      for (const r of notes) {
        if (String(r.orgId) !== "2019061900100359" || !Number.isSafeInteger(r.id) || !r.doctype) continue;
        add(r.title, r.noticePublishTime?.slice(0, 10), site + "#/doc/" + r.doctype + "/" + r.id + "_20180502001");
      }
    } finally { await page.close(); }
  }
  return { found: rows.size, items: [...rows.values()].filter(r => relevant(id, r.title)) };
}

async function collect(id) {
  if (firms.has(id)) return enterprise(id);
  const source = sources.find(s => s.id === id && s.enabled !== false);
  if (id === "hb-procurement-intentions") return intentions(source);
  const list = await listing(source, source.config.url);
  const items = list.map(r => ({ date: beijingDate(r.publishedAt), title: r.title, url: r.url }))
    .filter(r => r.date >= earliest && r.date <= today && matches(r.title).length);
  return { found: list.length, items };
}

const batch = [];
const queue = Map.groupBy([...firms.keys(), ...localIds], id => new URL(firms.get(id)?.site ?? sources.find(s => s.id === id).config.url).hostname).values();
async function worker() {
  for (const ids of queue) for (const id of ids) {
    let result = { found: 0, items: [] };
    for (let attempt = 0; attempt < 2 && !result.found; attempt++) {
      try { result = await collect(id); } catch (error) { console.warn(id, error.message.slice(0, 100)); }
    }
    console.log(id, result.found, result.items.length, result.details ?? "");
    batch.push({ id, ...result });
  }
}
try { await Promise.all(Array.from({ length: 4 }, worker)); }
finally { if (browser) await browser.then(b => b.close()).catch(() => {}); }
validatedBatch(batch, sources, earliest, today);
writeFileSync(out + "/batch.json", JSON.stringify(batch));

if (process.argv.includes("--publish")) {
  if (!batch.some(s => s.found)) throw Error("No readable domestic sources");
  const supplement = gzipSync(JSON.stringify({ checked: new Date().toISOString(), batch })).toString("base64");
  if (supplement.length > 63000) throw Error("Batch too large to dispatch");
  const ref = process.argv.includes("--trial") ? "codex/unicom-hubei-dec12" : "main";
  const args = ["workflow", "run", "public-feed.yml", "--repo", "zsk227/CSCEC", "--ref", ref, "--json"];
  const dispatch = () => spawnSync("gh.exe", args, { input: JSON.stringify({ supplement }), encoding: "utf8", windowsHide: true, timeout: 60000 });
  let result = dispatch();
  if (result.status !== 0 && /unexpected EOF|handshake|could not resolve/i.test(result.stderr ?? "")) {
    await sleep(5000);
    result = dispatch();
  }
  if (result.status !== 0) throw Error(result.stderr?.slice(0, 200) || "Cloud dispatch failed");
  console.log(result.stdout.trim());
}
