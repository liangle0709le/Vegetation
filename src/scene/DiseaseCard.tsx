import {CROP_METADATA} from './sandbox';
import type {FieldCrop as CropType} from '../school/fieldPlan.js';

export function DiseaseCard({ cropType, onClose }: { cropType: string; onClose: () => void }) {
  const name=CROP_METADATA[cropType as CropType]?.label.split(' ')[0];
  return <section aria-label="病害观察" className="species-observation">
    <header><strong>{name} · 叶片观察</strong>
      <button type="button" onClick={onClose} autoFocus>关闭</button>
    </header>
    <div>
      <p>这些斑点是沙盘示意。只看颜色，还不能确定原因。</p>
      <p>比较正常叶和有斑点的叶片，再看看叶背。能找到虫体或同心轮纹吗？</p>
      <a href="./index.html#health-early" target="_blank" rel="noreferrer">番茄叶斑对照 ↗</a>　
      <a href="./index.html#health-aphid" target="_blank" rel="noreferrer">黄瓜叶背对照 ↗</a>
    </div>
  </section>;
}
