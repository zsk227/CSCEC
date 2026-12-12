import { compactTitle, topics } from "./topics.mjs";

export const localIds = new Set([
  "hubei-housing-news", "hubei-housing-cities", "hubei-housing-media", "hubei-housing-work",
  "hubei-miit-news", "hubei-miit-notices", "hubei-miit-headlines", "hubei-miit-policy-notices",
  "hb-procurement-intentions", "yichang-urban-news", "jingzhou-housing-news", "ezhou-housing-news",
  "yichang-housing-news", "mohurd-home-local", "huanggang-housing-dynamics",
  "shiyan-housing-notices", "shiyan-housing-construction", "shiyan-housing-districts", "shiyan-housing-city",
  "xianning-housing-news", "xiaogan-housing-city", "xiaogan-housing-news", "xiaogan-housing-districts",
  "enshi-housing-news", "enshi-housing-counties", "enshi-housing-notices",
  "shennongjia-housing-news", "shennongjia-housing-notices", "camet-industry",
  "jingmen-housing-system", "jingmen-housing-work", "xiantao-housing-notices", "xiantao-data-planning",
]);

export const firms = new Map([
  ["unicom", { name: "中国联通 · 湖北供应商公告", site: "https://www.cuecp.cn/#/register/Supplierannouncement", path: /^\/#\/register\/Supplierannouncement$/ }],
  ["mobile", { name: "中国移动 · 湖北采购与招标", site: "https://b2b.10086.cn/", path: /^\/#\/noticeDetail\?publishId=\d+&publishUuid=\w+&publishType=\w+&publishOneType=\w+$/ }],
  ["telecom", { name: "中国电信 · 湖北招采与计划", site: "https://caigou.chinatelecom.com.cn/", path: /^\/DeclareDetails\?id=\d+&type=(1|3|5|23)&docTypeCode=\w+&securityViewCode=\w+$/ }],
  ["sgcc", { name: "国家电网 · 国网湖北省电力", site: "https://ecp.sgcc.com.cn/ecp2.0/portal/", path: /^\/ecp2\.0\/portal\/#\/doc\/[\w-]+\/\d+_20180502001$/ }],
]);

// These two sites use the fragment to identify a notice. Other feeds still use normalized URLs.
export function fragmentKey(url) {
  const u = new URL(url);
  for (const firm of firms.values()) {
    if (u.hash && u.origin === new URL(firm.site).origin && firm.path.test(u.pathname + u.hash)) return u.href;
  }
}

export function matches(title) {
  const text = compactTitle(title);
  return topics.filter(t => t.terms.test(text)).map(t => t.id);
}

export function relevant(id, title) {
  if (id === "sgcc") return /招标|采购|中标|成交|竞谈|招募|询价|比选/.test(title) && !/供应商评价|资质能力核实|不良行为/.test(title);
  return matches(title).length > 0 || /采购计划|招标计划|数字孪生|智能呼叫|核心系统|大模型|专属云|政务云|政企客户|智慧|数字化|信息化|信息系统|系统集成|集成服务|集成项目|集成建设|网络安全|监控系统|动环监控|云安全|云平台|物联网|智能化|人工智能|通信工程|机房建设|光缆|宽带认证|管线迁改|数智|数据平台/.test(title);
}

// No external payload can set a source name, award attribution, arbitrary host, or arbitrary topic.
export function validatedBatch(value, sources, earliest, today) {
  if (!Array.isArray(value) || value.length > localIds.size + firms.size) throw Error("Invalid list of supplements");
  const seen = new Set();
  return value.map(({ id, found, items, details }) => {
    const source = sources.find(s => s.id === id && localIds.has(id));
    const firm = firms.get(id);
    if ((!firm && !source) || seen.has(id) || !Number.isInteger(found) || found < 0 || found > 2000
      || !Array.isArray(items) || items.length > found) throw Error("Invalid supplement source");
    seen.add(id);
    const site = firm?.site ?? source.config.url;
    const name = firm?.name ?? source.name;
    const intents = id === "hb-procurement-intentions";
    const rows = [];
    for (const item of items) {
      const u = new URL(item.url);
      if (u.username || u.password || !/^https?:$/.test(u.protocol) || u.host !== new URL(site).host || u.href.length > 900
        || (firm && (u.protocol !== "https:" || !firm.path.test(u.pathname + u.search + u.hash)))
        || (intents && !/^\/notice\/20\d{4}\/cgyxgg_\w+\.html$/.test(u.pathname))) throw Error("Invalid supplement link");
      const { date, title } = item;
      if (typeof title !== "string" || !title.trim() || title.length > 500 || !/^\d{4}-\d{2}-\d{2}$/.test(date)
        || date < earliest || date > today || !Number.isFinite(Date.parse(date))) continue;
      const tags = matches(title);
      if (intents) {
        for (const tag of topics) if (item.topics?.includes(tag.id) && !tags.includes(tag.id)) tags.push(tag.id);
      }
      if (firm ? !relevant(id, title) : !tags.length) continue;
      const row = { title: compactTitle(title), date, url: u.href, topics: tags, tender: !!firm || intents, source: name };
      if (id === "unicom" && ["采购计划", "采购准备", "采购实施", "采购结果"].includes(item.channel)) {
        row.channel = item.channel;
        row.searchTitle = title.trim();
      }
      if (intents) {
        const { buyer, budget, expectedMonth } = item;
        row.opportunity = {
          buyer: typeof buyer === "string" ? buyer.slice(0, 80) : undefined,
          budget: /^预算金额 [\d.]+万元$/.test(budget) ? budget : undefined,
          expectedMonth: /^20\d\d-(0[1-9]|1[0-2])$/.test(expectedMonth) ? expectedMonth : undefined,
        };
      }
      rows.push(row);
    }
    return { id, name, url: site, found, rows, ...(intents && Number.isInteger(details) && { details }) };
  });
}
