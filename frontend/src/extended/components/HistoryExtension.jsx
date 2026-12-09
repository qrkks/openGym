import { t } from '../../lib/i18n.js'
import { Button, SelectRow } from '../../components/ui.jsx'
import Icon from '../../components/Icon.jsx'
import { SPORTS, SPORT_LABEL } from '../../lib/activities.js'
import { activitySheet, ActivityRow } from '../../components/ActivitySheet.jsx'
import { recoverySheet, RecoveryRow } from '../../components/RecoverySheet.jsx'
import { historyRows } from '../lib/history-rows.js'

export { historyRows }

export function HistoryRecoveryAction({ visible }) {
  return visible && <button className="iconbtn" onClick={() => recoverySheet()}
    aria-label={t('Log recovery')} title={t('Log recovery')} style={{ marginInlineEnd: 8 }}>
    <Icon name="sparkles" />
  </button>
}

export function HistoryLogActions({ onLogWorkout }) {
  return <div className="history-log-actions">
    <Button icon="plus" data-tour="history-add" onClick={onLogWorkout}>{t('Log a past workout')}</Button>
    <Button icon="plus" onClick={() => activitySheet()}>{t('Log an activity')}</Button>
  </div>
}

export function HistorySportFilter({ value, onChange }) {
  return <SelectRow title={t('Sport')} value={value} onChange={onChange}
    options={[{ value: '', label: t('All sports') }, ...SPORTS.map(sport => ({ value: sport, label: t(SPORT_LABEL[sport]) }))]} />
}

export function HistoryExtendedRow({ row }) {
  if (row.rec) return <RecoveryRow key={'rec-' + row.rec.id} r={row.rec} />
  if (row.act) return <ActivityRow key={'act-' + row.act.id} a={row.act} />
  return null
}

export function HistoryEmptyRecoveryAction({ visible }) {
  return visible && <Button variant="ghost" icon="sparkles" onClick={() => recoverySheet()}>
    {t('Log recovery')}
  </Button>
}
