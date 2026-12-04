// 实验数据 CSV 导出：学生可导入 Excel/表格软件做进一步分析（课标"收集证据"环节）
import type { TrialResult } from '../../engine/trialEngine';
import type { ExperimentTemplate } from '../../engine/experiments';

export function exportExperimentCsv(template: ExperimentTemplate, results: TrialResult[]) {
  const rows: string[] = [];
  // 文件头：实验元信息
  rows.push(`# 实验名称,${template.title}`);
  rows.push(`# 研究问题,${template.question}`);
  rows.push(`# 自变量,${template.variables.independent}`);
  rows.push(`# 导出时间,${new Date().toLocaleString('zh-CN')}`);
  rows.push('');

  // 汇总表
  rows.push('== 各组最终结果汇总 ==');
  rows.push('组别,作物,地形,施肥量%,是否灌溉,播种年积日,最终阶段,最终健康度,累计有效积温(℃·d),抽穗所需天数,春化天数,预估产量(kg/亩)');
  results.forEach((r, i) => {
    rows.push([
      r.config.label ?? `第${i + 1}组`,
      r.config.crop, r.config.terrain, r.config.fertilizer,
      r.config.irrigated ? '按需灌溉' : '靠天降水',
      r.config.sowDoy, r.finalStage, r.finalHealth, r.totalGdd,
      r.daysToHeading ?? '未抽穗', r.vernalizedDays, r.estimatedYield,
    ].join(','));
  });
  rows.push('');

  // 逐日数据（宽表：每组一列健康/积温/水分/株高）
  rows.push('== 逐日过程数据 ==');
  const maxLen = Math.max(...results.map((r) => r.records.length));
  const header = ['天数', '年积日', '节气'];
  results.forEach((r, i) => {
    const g = r.config.label ?? `组${i + 1}`;
    header.push(`${g}-阶段`, `${g}-累计积温`, `${g}-土壤水分%`, `${g}-健康`, `${g}-株高cm`, `${g}-病害风险`);
  });
  rows.push(header.join(','));
  for (let d = 0; d < maxLen; d++) {
    const row: (string | number)[] = [d + 1, '', ''];
    let metaSet = false;
    results.forEach((r) => {
      const rec = r.records[d];
      if (rec && !metaSet) {
        row[1] = rec.doy; row[2] = rec.solarTerm; metaSet = true;
      }
      if (rec) {
        row.push(rec.stage, rec.cumGdd, rec.soilWaterPct, rec.health, rec.heightCm, rec.diseaseRisk);
      } else {
        row.push('', '', '', '', '', '');
      }
    });
    rows.push(row.join(','));
  }
  rows.push('');

  // 事件日志
  rows.push('== 灾害/发育事件日志 ==');
  rows.push('组别,天数,年积日,类型,事件描述,文献编号');
  results.forEach((r, i) => {
    const g = r.config.label ?? `组${i + 1}`;
    r.events.forEach((e) => {
      rows.push([g, e.day + 1, e.doy, e.type, `"${e.message.replace(/"/g, '""')}"`, e.refIds.map((x) => `[${x}]`).join('')].join(','));
    });
  });

  const csv = '﻿' + rows.join('\n'); // BOM 保证 Excel 正确识别 UTF-8
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `探究实验_${template.id}_${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}
