import { compactTitle } from "./topics.mjs";

const hubeiCopyHosts = new Set([
  "hbggzy.cn", "www.hbggzy.cn", "bidcloud.hbggzy.cn", "hbggzyfwpt.cn", "www.hbggzyfwpt.cn",
]);
const guid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;

// The exchange sometimes repeats the project name as a prefix to the lot name.
export function tenderHeading(title) {
  const clean = compactTitle(title);
  const code = /[（(](?:(?:项目|标段)编号[：:]?)?([A-Z]{3,6}-\d{6}[A-Z]{2}-\d{3}(?:\d{6})?)[）)]/i.exec(clean);
  const withoutCode = code ? clean.replace(code[0], "").trim() : clean;
  const heading = withoutCode
    .replace("项目项目报建公告", "项目报建公告")
    .replace(/^(【[^】]{1,16}】)?(.{9,100}?)\s?\2/u, "$1$2");
  return { heading: heading || clean, code: code?.[1] };
}

export function projectNumber(text) {
  const title = compactTitle(text).normalize("NFKC");
  const hubei = /\b([A-Z]{3,6}-\d{6}[A-Z]{2}-\d{3})(?:\d{6})?\b/i.exec(title);
  if (hubei) return hubei[1].toUpperCase();

  // Other exchange codes are used as published, without inferring a project prefix.
  const coded = /(?:项目编号|标段编号|标段代码|项目代码)\s*:?\s*([A-Z0-9-]{12,32})(?![A-Z0-9-])|\(\s*([AE]\d{12}[A-Z0-9]{5,12}|\d{19})\s*\)/i.exec(title);
  return (coded?.[1] ?? coded?.[2])?.toUpperCase();
}

export function sortTimeline(items, noticeStage) {
  const stages = ["采购意向", "招标意向", "采购计划", "需求公示", "招标预公告", "招标计划", "项目报建", "招采文件提前公示", "招采公告", "变更与答疑", "候选或评标结果", "结果公告"];
  return [...items].sort((a, b) => a.date.localeCompare(b.date) ||
    stages.indexOf(noticeStage(a).label) - stages.indexOf(noticeStage(b).label));
}

// CU ECP keeps the same public URL while displaying every notice in its list view.
export function supplierKey(item) {
  if (item.url === "https://www.cuecp.cn/#/register/Supplierannouncement") {
    return [item.url, item.date, compactTitle(item.title)].join("|");
  }
}

export function mergeTenderCopies(items, noticeStage) {
  const notices = new Map();
  for (const item of items) {
    const url = new URL(item.url);
    const id = url.searchParams.get("guid") ?? url.pathname.split("/").at(-1)?.replace(/\.html?$/i, "");
    // The exchange republishes the same notice GUID under different official URLs.
    const key = item.tender && hubeiCopyHosts.has(url.hostname) && guid.test(id ?? "")
      ? [item.date, id.toLowerCase(), noticeStage(item).label].join("/")
      : supplierKey(item) ?? item.url;
    const previous = notices.get(key);
    if (!previous) {
      notices.set(key, item);
      continue;
    }
    const prefer = compactTitle(item.title).length > compactTitle(previous.title).length ? item : previous;
    const other = prefer === item ? previous : item;
    notices.set(key, {
      ...prefer,
      topics: [...new Set([...prefer.topics, ...other.topics])],
      ...(prefer.design || other.design ? { design: prefer.design ?? other.design } : {}),
      ...(prefer.opportunity || other.opportunity ? { opportunity: { ...other.opportunity, ...prefer.opportunity } } : {}),
      ...(prefer.cscecAward?.length || other.cscecAward?.length
        ? { cscecAward: [...new Set([...(prefer.cscecAward ?? []), ...(other.cscecAward ?? [])])] }
        : {}),
    });
  }
  return [...notices.values()];
}
