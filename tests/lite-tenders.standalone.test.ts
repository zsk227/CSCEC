import assert from "node:assert/strict";
import test from "node:test";
// @ts-expect-error The static site uses unbundled browser modules.
import { compactTitle, edition, sixNetworks } from "../lite/topics.mjs";
// @ts-expect-error The static site uses unbundled browser modules.
import { mergeTenderCopies, projectNumber, sortTimeline, tenderHeading } from "../lite/tenders.mjs";

test("matches six-network tender titles including inter-network projects", () => {
  const networks = (title: string) => sixNetworks.filter(({ terms }: { terms: RegExp }) => terms.test(compactTitle(title))).map(({ id }: { id: string }) => id);
  assert.deepEqual(networks("屈家岭管理区4座水库除险加固工程"), ["water"]);
  assert.deepEqual(networks("城市公共输配电网工程建设项目"), ["power"]);
  assert.deepEqual(networks("算电协同平台项目"), ["power", "computing"]);
  assert.deepEqual(networks("武穴市 5G 通讯基站补盲补缺建设项目"), ["communications"]);
  assert.deepEqual(networks("污水 管网 提标改造"), ["underground"]);
  assert.deepEqual(networks("宜都港区洋溪铁水 多式 联运 场站项目"), ["logistics"]);
  assert.deepEqual(networks("全省六张网建设推进会"), []);
});

test("relates a published project number to its tenders and keeps distinct projects apart", () => {
  const code = "HBJM-202611SL-007";
  assert.equal(projectNumber("水库除险加固工程项目报建公告(项目编号" + code + ")"), code);
  assert.equal(projectNumber("水库除险加固工程(" + code + "002003)招标文件提前公示"), code);
  assert.notEqual(projectNumber("相近标题(HBJM-202611SL-008001001)"), code);
  assert.equal(projectNumber("另一个项目(A4200002714002344002002)"), "A4200002714002344002002");
  assert.equal(projectNumber("某工程项目招标计划"), undefined);

  const phase = (item: { title: string }) => ({ label: item.title });
  const announcements = [
    { title: "结果公告", date: "2026-11-26" },
    { title: "招采文件提前公示", date: "2026-11-25" },
    { title: "项目报建", date: "2026-11-25" },
  ];
  assert.deepEqual(sortTimeline(announcements, phase).map(({ title }: { title: string }) => title), ["项目报建", "招采文件提前公示", "结果公告"]);
});

test("merges copied official notice GUIDs and preserves phase boundaries and metadata", () => {
  const plan = {
    tender: true, title: "某项目招标计划", date: "2026-11-28", topics: ["six-networks"],
    url: "https://www.hbggzy.cn/jyxx/003001/003001002/20261128/4aa1952c-11e7-4bac-8a04-b4885cc07384.html",
    opportunity: { estimate: "17828.16万元" },
  };
  const source = {
    tender: true, title: "【十堰市中心】某项目招标计划", date: plan.date, topics: ["digital-construction"],
    url: "https://bidcloud.hbggzy.cn/hubei/zbygg/20261128/4aa1952c-11e7-4bac-8a04-b4885cc07384.html",
  };
  const correction = { ...source, title: "某项目更正公告" };
  const offsite = { ...source, url: source.url.replace("bidcloud.hbggzy.cn", "example.com") };
  const phase = (item: { title: string }) => ({ label: item.title.includes("招标计划") ? "招标计划" : "变更与答疑" });
  const merged = mergeTenderCopies([plan, source, correction, offsite], phase);
  assert.equal(merged.length, 3);
  assert.deepEqual(merged[0], { ...source, topics: ["digital-construction", "six-networks"], opportunity: plan.opportunity });
});

test("tender headings repair keyword gaps and keep lot identifiers intact", () => {
  assert.equal(tenderHeading("大冶市老旧小区改造工程EPC项目项目报建公告").heading, "大冶市老旧小区改造工程EPC项目报建公告");
  assert.equal(compactTitle("东湖高新区市政 供水管网 完善工程（一期）"), "东湖高新区市政供水管网完善工程（一期）");
  assert.equal(compactTitle("武穴市 5G 通讯基站 A B"), "武穴市5G通讯基站 A B");
  assert.deepEqual(tenderHeading("【郧阳区中心】郧阳区梅铺水库除险加固工程郧阳区梅铺水库除险加固工程监理(标段编号HBYY-202610SL-006001002)"), {
    heading: "【郧阳区中心】郧阳区梅铺水库除险加固工程监理", code: "HBYY-202610SL-006001002",
  });
});

test("a single new story keeps older topical coverage and respects the seven-day window", () => {
  const today = { title: "湖北电网新项目", topics: ["six-networks"], date: "2026-12-12", source: "省报" };
  const earlier = { title: "城市更新实施方案", topics: ["urban-renewal"], date: "2026-12-06", source: "住建厅" };
  const selection = edition([today, { ...today, title: "湖北电网 新项目！" }, earlier,
    { ...today, title: "新招标", tender: true }, { ...earlier, title: "过期", date: "2026-12-05" },
    { ...today, title: "未来", date: "2026-12-13" }], today.date);
  assert.deepEqual(selection, [today, earlier]);
});
