export const sixNetworks = [
  { id: "water", label: "水网", terms: /(?<!污)水网|城乡供水一体化|供水管网|供排水管网|饮水管网|灌区续建配套|引江补汉|输水工程|水库除险加固|灌区现代化|智慧水利|数字孪生(?:水利|流域|灌区)|引调水|水厂.{0,20}(?:配套管网|改造|扩建)/i },
  { id: "power", label: "新型电网", terms: /新型电力系统|电网|智能配电|源网荷储|光储充一体化|虚拟电厂|算电协同|配网自动化|智慧变电站/i },
  { id: "computing", label: "算力网", terms: /算力|智算|超算|数据中心|算网协同|算网存用协同|算电协同/i },
  { id: "communications", label: "新一代通信网", terms: /通信网|通[讯信]基站|(?<![a-z0-9])[56]G(?![a-z0-9])|[千万]兆光网|工业光网|工业互联网(?:平台|标识解析|一体化进园区)|车路云一体化/i },
  { id: "underground", label: "城市地下管网", terms: /城市地下管网|地下管网|综合管廊|供排水管网|污水管网|污水处理.{0,12}管网|燃气管网|排水管网|管网更新/i },
  { id: "logistics", label: "物流网", terms: /多式联运|铁水联运|铁路专用线|物流枢纽|智慧物流|物流网|物流园|物流(?:产业)?基地/i },
];

// Some general industry terms identify the parent topic without a single clear subtopic.
const sixNetworkTerms = new RegExp([
  ...sixNetworks.map(({ terms }) => terms.source),
  "六(?:张网|网协同)|智慧城轨|智慧交通|数字交通|交通基础设施数字化",
].join("|"), "i");

export const topics = [
  { id: "digital-construction", label: "数字建造", primary: true, terms: /数[字智]建造|智能建造|智能施工|智慧工地|建造数字化|工程数字化|数字化施工|建筑机器人|施工机器人|建筑产业互联网|住房城乡建设领域创新应用场景|\bBIM\b|装配式建筑数字/i },
  { id: "digital-housing", label: "数字住建", primary: true, terms: /数[字智]住建|智慧住建|数字住房|智慧房管|智慧物业|城市生命线|城市信息模型|\bCIM\b|工程建设项目审批系统|房屋安全(?:管理平台|监测)|智慧城建|智慧城市|(?:城市(?:全域)?|全域)数[字智]化转型|一网统管|城市智能中枢|城市大脑|数智城管|智慧城管|城市数字底座|城市运行管理(?:服务)?平台|城市运管服平台|数字公共基础设施/i },
  { id: "urban-renewal", label: "城市更新", primary: true, terms: /城市(?:有机)?更新(?!局|厅|委员会)|五改四好|老旧小区(?:改造|加装电梯)|旧改加梯|老旧厂区改造|原拆原建|片区更新|城市体检/ },
  { id: "six-networks", label: "六张网", primary: true, terms: sixNetworkTerms },
  { id: "smart-campus", label: "智慧校园", terms: /智慧校园|数[字智]校园|高校数字化|校园信息化|教育数字化|教学信息化|智慧教室|智慧教学|教育专网|智慧教育/ },
  { id: "smart-park", label: "智慧园区", terms: /智慧园区|数[字智]园区|园区数字化|化工园区.*(?:智能化|信息化)|园区.*智慧管理/ },
  { id: "low-altitude", label: "低空经济", terms: /低空经济|低空(?:基础设施|飞行|空域|物流|运行|产业|服务|智联网|运营|智巡)|无人机(?:机场|巡检|配送|物流|起降)|一网统飞|起降场/ },
];

export function compactTitle(title) {
  // Provincial search highlights can add spaces inside Chinese terms.
  return title.replace(/(?<=\p{Script=Han})\s+(?=\p{Script=Han})/gu, "");
}
