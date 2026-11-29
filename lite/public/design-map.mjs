const cscec = ["中国建筑组织架构", "https://www.cscec.com/zgjz_new/gyzj/zzjg_new/"];
const citic = ["中信集团公开说明", "https://www.group.citic/html/2019/News_1217/2135.html"];
const citicStructure = ["中信集团 2026 年募集说明书", "https://static.sse.com.cn/disclosure/bond/announcement/company/c/new/2026-02-02/244677_20260202_BQ2Z.pdf"];

const groups = [
  {
    name: "中国建筑集团", category: "中央企业",
    institutes: [
      {
        name: "中国市政工程西北院", fullName: "中国市政工程西北设计研究院有限公司",
        relation: "中建集团控股", description: "中国建筑集团控股，美国 AECOM 技术集团参股。",
        source: ["院所简介", "https://aeco.cscec.com/zgsjgc/gywm7_4/qyjj/"],
      },
      {
        name: "中建西北院", fullName: "中国建筑西北设计研究院有限公司",
        relation: "集团子企业", source: cscec,
      },
      {
        name: "中建西南院", fullName: "中国建筑西南设计研究院有限公司",
        relation: "集团子企业", source: cscec,
      },
      {
        name: "中建西勘院", fullName: "中国建筑西南勘察设计研究院有限公司",
        relation: "集团子企业", source: cscec,
      },
      {
        name: "中国中建设计研究院", fullName: "中国中建设计研究院有限公司",
        relation: "集团子企业", source: cscec,
      },
      {
        name: "中建上海院", fullName: "中国建筑上海设计研究院有限公司",
        relation: "集团子企业", source: cscec,
      },
    ],
  },
  {
    name: "中国中信集团", category: "中央企业",
    through: ["中信环境投资集团有限公司", "中信工程设计建设有限公司（中信环境全资）"],
    institutes: [
      {
        name: "中信设计", fullName: "中信建筑设计研究总院有限公司",
        relation: "中信工程所属", source: citic, additionalSource: citicStructure,
      },
      {
        name: "中南市政院", fullName: "中国市政工程中南设计研究总院有限公司",
        relation: "中信工程所属", source: citic, additionalSource: citicStructure,
      },
    ],
  },
  {
    name: "湖北省属国资",
    institutes: [
      {
        name: "中南建筑设计院", fullName: "中南建筑设计院股份有限公司",
        relation: "省属国企", description: "院所官网披露，2022 年起以中南建筑设计院为主体重组整合中南工程咨询设计集团和中南工程咨询设计股份有限公司。",
        source: ["院所公开的国资归属", "https://www.csadi.com.cn/xwzx/gsxw/202311/t20231115_108989.html"],
        additionalSource: ["院所发展历程", "https://csadi.com.cn/gywm/"],
      },
    ],
  },
  {
    name: "武汉城投集团", category: "武汉市属国资",
    institutes: [
      {
        name: "武汉市政设计院", fullName: "武汉市政工程设计研究院有限责任公司",
        relation: "城投集团全资持有",
        description: "武汉控股 2026 年 5 月公告披露，武汉市城市建设投资开发集团有限公司持有该院 100% 股权。武汉控股收购事项已于当月终止。",
        source: ["武汉控股终止收购公告", "https://static.sse.com.cn/disclosure/bond/announcement/company/c/new/2026-05-25/240806_20260525_LO04.pdf"],
      },
    ],
  },
  {
    name: "武汉城建集团", category: "武汉市属国资", through: ["武汉设计咨询集团"],
    institutes: [
      {
        name: "武规公司", fullName: "武汉市规划设计有限公司",
        relation: "集团管理关系", description: "武汉城建集团将武规公司列为武汉设计咨询集团的管理二级公司。",
        source: ["武汉城建集团机构介绍", "https://whucg.cn/constituent-company/12161.html"],
        projects: "https://www.whucg.cn/project-planning.html",
      },
    ],
  },
  {
    name: "中国铁建", category: "中央企业",
    institutes: [
      {
        name: "铁四院", fullName: "中铁第四勘察设计院集团有限公司",
        relation: "中国铁建全资子公司",
        source: ["湖北省知识产权局公开介绍", "https://zscqj.hubei.gov.cn/bmdt/ztzl/2023zt/zhlh2023/202510/t20251023_5796798.shtml"],
      },
    ],
  },
  {
    name: "中国电建", category: "中央企业",
    institutes: [
      {
        name: "福建省电力勘测设计院", fullName: "中国电建集团福建省电力勘测设计院有限公司",
        relation: "中国电建全资子公司",
        source: ["院所简介", "https://fedi.powerchina.cn/col1550/art/2017/art_1550_46867.html"],
      },
    ],
  },
  {
    name: "广东省属国资", through: ["广东恒健投资控股有限公司"],
    institutes: [
      {
        name: "广东省建筑设计研究院", fullName: "广东省建筑设计研究院集团股份有限公司",
        relation: "广东恒健控股", description: "公司公开转让说明书披露，广东恒健为控股股东，广东省国资委为实际控制人。",
        source: ["公司公开转让说明书", "https://pdf.dfcfw.com/pdf/H2_AN202603311820923932_1.pdf"],
      },
    ],
  },
];

const partnerships = [
  {
    name: "中建五局 × 中建西南院", type: "战略合作",
    description: "双方于 2026 年 11 月签订战略合作框架协议。",
    source: ["中建西南院官网", "https://xnjz.cscec.com/xwzx/xwkx/202611/3968757.html"],
  },
  {
    name: "中建三局 × 武汉市政设计院", type: "联合体中标",
    description: "两家单位与其他联合体成员共同中标鄂州市滨江科技新区地下综合管廊一期 EPC 项目。",
    source: ["湖北公共资源交易结果公告", "https://www.hbggzy.cn/jyxx/003001/003001006/20261027/422f10db-2a8e-4340-87bd-c2cd2e20d646.html"],
  },
];

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

function link(label, url) {
  const anchor = element("a", "design-map-link", label);
  anchor.href = url;
  if (url.startsWith("https://")) {
    anchor.target = "_blank";
    anchor.rel = "noopener noreferrer";
    const arrow = element("span", "", " ↗");
    arrow.setAttribute("aria-hidden", "true");
    anchor.append(arrow);
  }
  return anchor;
}

function instituteNode(institute) {
  const item = element("li", "design-map-institute");
  const details = element("details");
  const summary = element("summary");
  summary.append(element("strong", "", institute.name), element("span", "design-map-relation", institute.relation));
  const body = element("div", "design-map-detail");
  body.append(element("p", "", institute.fullName));
  if (institute.description) body.append(element("p", "", institute.description));
  const links = element("div", "design-map-links");
  const query = new URLSearchParams({ view: "design", institute: institute.name });
  links.append(link(...institute.source));
  if (institute.additionalSource) links.append(link(...institute.additionalSource));
  links.append(institute.projects ? link("公开项目案例", institute.projects) : link("查看动向", `/?${query}#articles`));
  body.append(links);
  details.append(summary, body);
  item.append(details);
  return item;
}

function groupNode(group) {
  const branch = element("li", "design-map-group");
  const heading = element("h3", "design-map-group-heading");
  heading.append(element("span", "", group.name));
  if (group.category) heading.append(element("span", "design-map-category", group.category));
  branch.append(heading);
  const institutes = element("ul", "design-map-institutes");
  institutes.append(...group.institutes.map(instituteNode));
  let tree = institutes;
  for (const parent of (group.through ?? []).toReversed()) {
    const path = element("div", "design-map-path");
    path.append(element("p", "design-map-intermediate", parent), tree);
    tree = path;
  }
  branch.append(tree);
  return branch;
}

export function renderDesignMap(container) {
  const instituteCount = groups.reduce((count, group) => count + group.institutes.length, 0);
  const intro = element("div", "design-map-intro");
  intro.append(
    element("p", "", "沿连线查看院所所在的国资体系。展开院所可查全称、具体关系和公开依据。"),
    element("p", "design-map-reviewed", "关系核对于 2026-11-29"),
  );
  const tree = element("div", "design-map-tree");
  const root = element("div", "design-map-root");
  root.append(element("strong", "", "设计院"), element("span", "", `${instituteCount} 家 · ${groups.length} 个体系`));
  const branches = element("ul", "design-map-groups");
  branches.append(...groups.map(groupNode));
  tree.append(root, branches);

  const cooperation = element("section", "design-map-cooperation");
  cooperation.setAttribute("aria-labelledby", "design-map-cooperation-heading");
  const heading = element("h3", "", "公开合作案例");
  heading.id = "design-map-cooperation-heading";
  const examples = element("ul", "design-map-examples");
  for (const example of partnerships) {
    const item = element("li");
    item.append(
      element("span", "design-map-category", example.type),
      element("h4", "", example.name),
      element("p", "", example.description),
      link(...example.source),
    );
    examples.append(item);
  }
  cooperation.append(heading, examples);
  container.replaceChildren(intro, tree, cooperation);
}
