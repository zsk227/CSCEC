import assert from "node:assert/strict";
import { test } from "node:test";
// @ts-expect-error The standalone collector shares this unbundled JavaScript module.
import { fragmentKey, relevant, validatedBatch } from "../lite/supplement.mjs";

// @ts-expect-error Unbundled front-end tender helpers.
import { mergeTenderCopies, supplierKey } from "../lite/tenders.mjs";

const site = "https://ecp.sgcc.com.cn/ecp2.0/portal/#/doc/doci-win/";
const first = site + "2612083219838406_20180502001";
const second = site + "2612083229304108_20180502001";
const mobile = "https://b2b.10086.cn/#/noticeDetail?publishId=2131319348603711490&publishUuid=abc&publishType=PROCUREMENT&publishOneType=PROCUREMENT";
const row = { title: "国网湖北电力设备采购中标结果公告", date: "2026-12-04", url: first };
const validate = (items: unknown[], id = "sgcc") =>
  validatedBatch([{ id, items, found: items.length }], [], "2026-08-15", "2026-12-12")[0].rows;

test("SPA notice IDs stay distinct without changing the identity of other articles", () => {
  assert.equal(fragmentKey(first), first);
  assert.notEqual(fragmentKey(first), fragmentKey(second));
  assert.equal(fragmentKey(mobile), mobile);
  assert.equal(fragmentKey("https://other.example/#/noticeDetail"), undefined);
  assert.equal(fragmentKey(site + "incorrect"), undefined);
});

test("accept only public notices from the configured host and reconstruct their attribution", () => {
  const [entry] = validate([{ ...row, source: "自称来源", cscecAward: ["中建三局"], topics: ["smart-campus"] }]);
  assert.equal(entry.source, "国家电网 · 国网湖北省电力");
  assert.equal(entry.cscecAward, undefined);
  assert.deepEqual(entry.topics, []);
  for (const url of [first.replace("sgcc.com.cn", "sgcc.com.cn.example"), first.replace("https:", "http:"), mobile]) {
    assert.throws(() => validate([{ ...row, url }]));
  }
  assert.throws(() => validate([row], "unapproved"));
  assert.equal(validate([{ ...row, date: "2026-12-13" }]).length, 0);
});

test("retain relevant carrier projects while omitting unrelated supplies", () => {
  assert.ok(relevant("mobile", "湖北移动政企行业专属云建设项目"));
  assert.ok(relevant("telecom", "中国电信湖北公司采购计划"));
  assert.ok(!relevant("mobile", "湖北移动食堂食材采购公告"));
  assert.ok(!relevant("sgcc", "国网湖北电力供应商评价规则公示"));
});

test("procurement intents keep topics found in the body and the stated budget", () => {
  const id = "hb-procurement-intentions";
  const base = "https://www.ccgp-hubei.gov.cn/notice/";
  const intent = { title: "教学楼修缮（采购意向）", date: row.date, url: base + "202612/cgyxgg_a9.html",
    topics: ["smart-campus", "arbitrary"], budget: "预算金额 193万元", expectedMonth: "2027-03" };
  const [batch] = validatedBatch([{ id, found: 1, details: 1, items: [intent] }],
    [{ id, name: "采购意向", config: { url: base } }], "2026-08-15", "2026-12-12");
  assert.deepEqual(batch.rows[0].topics, ["smart-campus"]);
  assert.equal(batch.rows[0].opportunity.budget, intent.budget);
  assert.equal(batch.details, 1);
});

test("Unicom notices share one landing page but retain distinct titles and channels", () => {
  const intent = { ...row, channel: "采购实施", url: "https://www.cuecp.cn/#/register/Supplierannouncement" };
  const entries = validate([{ ...intent, title: "武汉联通数字孪生 中选结果" },
    { ...intent, title: "中国联通湖北分公司算力平台采购" }], "unicom");
  assert.equal(entries.length, 2);
  assert.equal(entries[0].channel, "采购实施");
  assert.equal(entries[0].searchTitle, "武汉联通数字孪生 中选结果");
  assert.notEqual(supplierKey(entries[0]), supplierKey(entries[1]));
  assert.equal(mergeTenderCopies(entries, () => ({})).length, 2);
});
