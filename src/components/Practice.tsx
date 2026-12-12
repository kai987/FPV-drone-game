import { Sparkles, Trophy } from 'lucide-react';
import { CHAIN_SECONDS } from '../game/practice';
import type { Telemetry } from '../game/types';
import { useI18n } from '../i18n/context';
import './Practice.css';

interface Props { telemetry: Telemetry; total: number }

export function PracticeChain({ telemetry: { practice, weapons }, total }: Props) {
  const { t } = useI18n();
  const complete = weapons.hitTargetIds.length === total;
  if (!practice.chain || (complete && !practice.award)) return null;
  const Icon = complete ? Trophy : Sparkles;
  return <div className="practice-chain" data-testid="practice-chain" key={weapons.hitTargetIds.length}>
    <Icon size={15} aria-hidden="true" />
    <strong>{complete ? t('全部完成') : t('连击')} ×{practice.chain}</strong>
    <b>{practice.award ? `+${practice.award}` : `${Math.ceil(practice.remaining)} s`}</b>
    {!complete && <i style={{ transform: `scaleX(${practice.remaining / CHAIN_SECONDS})` }} />}
  </div>;
}

export function PracticeSummary({ telemetry: { practice, weapons }, total }: Props) {
  const { t } = useI18n();
  if (practice.uses === 0) return null;
  return <dl className="practice-summary">
    <div><dt>{t('命中')}</dt><dd>{weapons.hitTargetIds.length}/{total}</dd></div>
    <div><dt>{t(weapons.kind === 'bomb' ? '投放次数' : '发射次数')}</dt><dd>{practice.uses}</dd></div>
    <div><dt>{t('最高连击')}</dt><dd>{practice.best ? `×${practice.best}` : '—'}</dd></div>
    <div><dt>{t('得分')}</dt><dd>{practice.sweep && <Trophy aria-label={t('一轮全中')} size={13} />} {weapons.score}</dd></div>
  </dl>;
}
