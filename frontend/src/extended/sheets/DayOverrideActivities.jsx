import { t } from '../../lib/i18n.js'
import { exCount } from '../../lib/format.js'
import { tappable } from '../../lib/use-sheet-keyboard.js'
import { activitiesOn, SPORT_ICON, SPORT_LABEL } from '../../lib/activities.js'
import { recoveryOn, RECOVERY_ICON, RECOVERY_LABEL } from '../../lib/recovery-sessions.js'
import { datedActivitiesOn, plannedSportsOn } from '../lib/dated-activity-plan.js'
import { scheduledWorkoutOf, completedScheduledWorkout } from '../lib/scheduled-workouts.js'
import { activitySheet, ActivityRow } from '../../components/ActivitySheet.jsx'
import { recoverySheet, RecoveryRow } from '../../components/RecoverySheet.jsx'
import { Button, Row } from '../../components/ui.jsx'
import Icon from '../../components/Icon.jsx'

// The day sheet is owned by the core planner; this component owns the optional activity
// and recovery rows that appear inside it. Actions that cross back into the core sheet
// (starting a one-off workout) are supplied by the host rather than imported here.
export function DayOverrideSchedule({
  state, iso, today, onOpenScheduledWorkout, onStartScheduledWorkout, onScheduleActivity,
}) {
  const scheduled = scheduledWorkoutOf(state, iso)
  const scheduledDone = completedScheduledWorkout(state, scheduled)
  return <>
    {(scheduled || iso >= today) && <div style={{ display: 'grid', gap: 8, marginBottom: 14 }}>
      {scheduled && <Row icon="dumbbell" title={scheduled.name} subtitle={exCount(scheduled.ex.length)}
        accessory="chevron" value={scheduledDone ? t('Done') : undefined} onClick={onOpenScheduledWorkout} />}
      {!scheduled && <Button variant="tinted" icon="plus" onClick={onOpenScheduledWorkout}>{t('Schedule a one-off workout')}</Button>}
      {scheduled && !scheduledDone && iso === today && <Button icon="play" variant="tinted"
        onClick={onStartScheduledWorkout}>{t('Start workout')}</Button>}
      {iso >= today && <>
        <Button variant="tinted" icon="figureRun" onClick={() => onScheduleActivity('sport')}>{t('Schedule sport')}</Button>
        <Button variant="tinted" icon="sparkles" onClick={() => onScheduleActivity('recovery')}>{t('Schedule recovery')}</Button>
      </>}
    </div>}
  </>
}

export function DayOverrideActivityLog({ state, iso, today, close }) {
  const recs = recoveryOn(state, iso)
  const acts = activitiesOn(state, iso)
  const pendingSports = plannedSportsOn(state, iso).filter(sport => !acts.some(a => a.sport === sport))
  const pendingRecovery = datedActivitiesOn(state, iso, 'recovery').filter(kind => !recs.some(r => r.kind === kind))
  return <>
    {/* Activities on this day (lib/activities.js): a run, a match. Logged by hand here too. */}
    {(acts.length > 0 || pendingSports.length > 0 || iso <= today) && <div className="day-note day-recov" style={{ marginBottom: 14 }}>
      {acts.map(a => <ActivityRow key={a.id} a={a} showDate={false} />)}
      {pendingSports.map(sport => <Row key={sport} icon={SPORT_ICON[sport]} title={t(SPORT_LABEL[sport])}
        subtitle={t(iso > today ? 'Planned sport' : 'Record completion')}
        accessory={iso > today ? 'none' : 'chevron'}
        onClick={iso > today ? undefined : () => { close(); activitySheet({ day: iso, sport }) }} />)}
      {iso <= today && <div className="item act-row" {...tappable(() => { close(); activitySheet({ day: iso }) })}>
        <span className="lrow-i act-i" aria-hidden="true"><Icon name="figureRun" /></span>
        <div className="grow"><div className="tt">{t('Log an activity')}</div><div className="ss">{t('A run, a ride, a match')}</div></div>
        <Icon name="plus" className="chev" />
      </div>}
    </div>}
    {/* Recovery sessions on this day (lib/recovery-sessions.js), and a way to log one on a past day or today. */}
    {(recs.length > 0 || pendingRecovery.length > 0 || iso <= today) && <div className="day-note day-recov" style={{ marginBottom: 14 }}>
      {recs.map(r => <RecoveryRow key={r.id} r={r} showDate={false} />)}
      {pendingRecovery.map(kind => <Row key={kind} icon={RECOVERY_ICON[kind]} title={t(RECOVERY_LABEL[kind])}
        subtitle={t(iso > today ? 'Planned recovery' : 'Record completion')}
        accessory={iso > today ? 'none' : 'chevron'}
        onClick={iso > today ? undefined : () => { close(); recoverySheet({ day: iso, kind }) }} />)}
      {iso <= today && <div className="item rec-row" {...tappable(() => { close(); recoverySheet({ day: iso }) })}>
        <span className="lrow-i rec-i" aria-hidden="true"><Icon name="sparkles" /></span>
        <div className="grow"><div className="tt">{t('Log recovery')}</div><div className="ss">{t('Sauna, ice bath, massage, mobility')}</div></div>
        <Icon name="plus" className="chev" />
      </div>}
    </div>}
  </>
}
