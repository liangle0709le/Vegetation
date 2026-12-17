import type { CropType } from '../types/simulation';

// China Meteorological Administration, reference 2. Illustrative values
// within 10–12, 30–32 and 35–38 °C. Not measurements for Nanjing 9108.
export const riceTemperatures={baseTemp:10,optTemp:31,maxTemp:37} as const;

/** One winter-habit teaching profile. The two quantities describe different processes.
 * Vernalization: Qiao et al. 2024, table 1 (0–5 °C, 40–50 d); use the midpoint.
 * Thermal time: Salazar-Gutierrez et al. 2013, table 5, planting-to-heading
 * lower bound, used as a classroom assumption, not a measured local cultivar value.
 */
export const WHEAT = {
  habit: '冬性',
  baseTemp: 3.1,
  vernalization: { tempMin: 0, tempMax: 5, daysRequired: 45 },
} as const;


const qindu = 'https://www.snqindu.gov.cn/zfxxgk/bmjbxxgkml_1/zfbm_22993/qnyncjhslj/zcwj_23054/202403/t20240329_1749793.html';
const recommended = (name: string) => ({
  name, url: qindu, basis: '秦都区 2024 年农业主导品种，附件 1',
});

// Labels identify the single representative in each lesson. They do not
// imply that every agronomic coefficient is calibrated for that cultivar.
type CropKey = CropType | 'pear' | 'apple' | 'peach' | 'citrus';
type Example = { name: string; url: string; basis: string };
export const CULTIVARS = {
  wheat: { name: '中麦175', url: 'https://nyncj.beijing.gov.cn/nyj/zwgk/tzgg/543421623/', basis: '北京市冬小麦品种试验方案，高产稳产组第一对照' },
  rice: { name: '南粳9108', url: 'https://doi.org/10.3724/SP.J.1006.2021.02083', basis: '常规粳稻研究材料' },
  rapeseed: recommended('秦优10号'),
  maize: recommended('郑单958'),
  soybean: recommended('中黄13'),
  cotton: { name: '中棉所97', url: 'https://www.wangjiang.gov.cn/xwzx/wjyw/2029710891.html', basis: '望江县棉花测产报道中的当地主栽品种' },
  eggplant: { name: '杭茄1号', url: 'https://openalex.org/W2384005250', basis: '浙南高山大棚茄子引种试验对照' },
  tomato: recommended('普罗旺斯'),
  cucumber: recommended('绿园7号'),
  strawberry: { name: '红颜', url: 'https://doi.org/10.1002/fsn3.346', basis: '草莓品种品质比较研究中的 Benihoppe' },
  peach: recommended('黄金蜜1号'),
  apple: { name: '富士', url: 'https://doi.org/10.1270/jsbbs.16018', basis: '富士苹果品种研究' },
  pear: { name: '翠冠', url: 'https://doi.org/10.17660/ActaHortic.2010.877.122', basis: '翠冠梨采后品质研究' },
  citrus: { name: '椪柑', url: 'https://doi.org/10.3390/plants10020202', basis: '柑橘研究中的 Ponkan' },
} satisfies Record<CropKey, Example>;

export function cultivarFor(key: string): Example | undefined {
  return Object.prototype.hasOwnProperty.call(CULTIVARS, key) ? CULTIVARS[key as CropKey] : undefined;
}
