export const sixNetworks = [
  { id: "water", label: "水网", terms: /(?<!污)水网|城乡供水一体化|供水管网|供排水管网|饮水管网|灌区续建配套|引江补汉|输水工程|水库除险加固|灌区现代化|智慧水利|数字孪生(?:水利|流域|灌区)|引调水|水厂.{0,20}(?:配套管网|改造|扩建)/i },
  { id: "power", label: "新型电网", terms: /新型电力系统|电网|智能配电|源网荷储|光储充一体化|虚拟电厂|算电协同|配网自动化|智慧变电站/i },
  { id: "computing", label: "算力网", terms: /算力|智算|超算|数据中心|算网协同|算网存用协同|算电协同/i },
  { id: "communications", label: "新一代通信网", terms: /通信网|通[讯信]基站|(?<![a-z0-9])[56]G(?![a-z0-9])|[千万]兆光网|工业光网|工业互联网(?:平台|标识解析|一体化进园区)|车路云一体化/i },
  { id: "underground", label: "城市地下管网", terms: /城市地下管网|地下管网|综合管廊|供排水管网|污水管网|污水处理.{0,12}管网|燃气管网|排水管网|排水防涝|管网更新/i },
  { id: "logistics", label: "物流网", terms: /多式联运|铁水联运|铁路专用线|物流枢纽|智慧物流|物流网|物流园|物流(?:产业)?基地/i },
];

// Some general industry terms identify the parent topic without a single clear subtopic.
const sixNetworkTerms = new RegExp([
  ...sixNetworks.map(({ terms }) => terms.source),
  "六(?:张网|网协同)|智慧城轨|智慧交通|数字交通|交通基础设施数字化",
].join("|"), "i");

export const topics = [
  { id: "digital-construction", label: "数字建造", primary: true, terms: /数[字智]建造|智能建造|智能施工|智慧工地|建造数字化|工程数字化|数字化施工|建筑机器人|施工机器人|建筑产业互联网|住房城乡建设领域创新应用场景|\bBIM\b|装配式建筑数字/i },
  { id: "digital-housing", label: "数字住建", primary: true, terms: /数[字智]住建|住建信息化|数字孪生城市|城市数字孪生|智慧住建|数字住房|智慧房管|智慧物业|城市生命线|城市信息模型|\bCIM\b|工程建设项目审批系统|房屋安全(?:管理平台|监测)|智慧城建|智慧城市|(?:城市(?:全域)?|全域)数[字智]化转型|一网统管|城市智能中枢|城市大脑|数智城管|智慧城管|城市数字底座|城市运行管理(?:服务)?平台|城市运管服平台|数字公共基础设施/i },
  { id: "urban-renewal", label: "城市更新", primary: true, terms: /城市(?:有机)?更新(?!局|厅|委员会)|五改四好|老旧小区(?:改造|加装电梯)|旧改加梯|老旧厂区改造|原拆原建|片区更新|城市体检|完整社区|老旧街区改造/ },
  { id: "six-networks", label: "六张网", primary: true, terms: sixNetworkTerms },
  { id: "smart-campus", label: "智慧校园", terms: /智慧校园|数[字智]校园|高校数字化|校园信息化|校园综合管理平台|教育信息化|教育数字化|教学信息化|智慧教室|智慧教学|教育专网|智慧教育/ },
  { id: "smart-park", label: "智慧园区", terms: /智慧园区|智慧(?:产业|工业|化工)园|园区(?:信息化|智能化|管理平台)|数[字智]园区|园区数字化|化工园区.*(?:智能化|信息化)|园区.*智慧管理/ },
  { id: "low-altitude", label: "低空经济", terms: /低空经济|低空(?:基础设施|飞行|空域|物流|运行|产业|服务|智联网|运营|智巡)|无人机(?:机场|巡检|配送|物流|起降)|一网统飞|起降场/ },
];

export function compactTitle(title) {
  // Provincial search highlights can add spaces inside Chinese terms.
  return title.replace(/[\u200b\ufeff]/g, "").trim()
    .replace(/\s+/gu, " ")
    .replace(/(?<=[\p{Script=Han}（【《]) (?=[\p{Script=Han}，、。）》】])/gu, "")
    .replace(/(?<=[)）】》”]) (?=\p{Script=Han})/gu, "")
    .replace(/(?<=\p{Script=Han}) (?=[(（【《“\-])/gu, "")
    .replace(/ (?=[)）】》])/gu, "")
    .replace(/(?<=\p{Script=Han}) ((?:[56]G(?:-A)?|BIM|CIM|EPC)) (?=\p{Script=Han})/giu, "$1");
}

const primary = new Set(topics.filter((topic) => topic.primary).map((topic) => topic.id));
const local = /湖北|武汉|光谷|宜昌|襄阳|荆州|黄石|十堰|黄冈|鄂州|荆门|孝感|咸宁|随州|恩施|天门|潜江|仙桃|神农架/;
const action = /印发|发布|行动计划|实施方案|指引|征求意见|试点|专项债|预算|开工|验收|投运|上线|开通|批复|启动建设|典型案例|标准|改造|成果|投融资|建成|实施细则|通知|公示|出台/;
const official = /人民政府|发展改革委|住建[厅局部]|住房和城市更新局|住更局|自然资源|数据局|国家能源局|工业和信息化部|东湖高新区|中国政府网/;

export function headlineKey(title) {
  return compactTitle(title).replace(/[\p{P}\p{Z}]+/gu, "").toLowerCase();
}

export function edition(items, today) {
  const ranked = [];
  for (const item of items) {
    if (item.tender || !item.topics.length || /签约仪式|工作会议召开|党建|庆祝活动|党委|读书班|招聘|培训班|采购公告|招标公告/.test(item.title)) continue;
    const age = (Date.parse(today) - Date.parse(item.date)) / 86400000;
    if (!(age >= 0 && age < 7)) continue;
    const title = compactTitle(item.title);
    const score = (6 - age) * 2 + (local.test(title + item.source) ? 6 : 0)
      + (action.test(title) ? 5 : 0) + (official.test(item.source) ? 2 : 0)
      + (item.topics.some((id) => primary.has(id)) ? 4 : 0);
    ranked.push({ item, score });
  }
  ranked.sort((a, b) => b.score - a.score || b.item.date.localeCompare(a.item.date));
  const selected = [];
  const seen = new Set();
  const covered = new Set();
  const counts = new Map();
  for (const diversify of [true, false]) {
    for (const { item } of ranked) {
      const headline = headlineKey(item.title);
      const count = counts.get(item.source) ?? 0;
      if (seen.has(headline) || count >= 2) continue;
      if (diversify && item.topics.every((id) => covered.has(id))) continue;
      selected.push(item);
      seen.add(headline);
      counts.set(item.source, count + 1);
      for (const id of item.topics) covered.add(id);
      if (selected.length === 6) return selected;
    }
  }
  return selected;
}
