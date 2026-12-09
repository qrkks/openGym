import { useMemo } from 'react'
import { t, tn } from '../../lib/i18n.js'
import { exCount } from '../../lib/format.js'
import { Button, Row } from '../../components/ui.jsx'
import CardHead from '../../components/CardHead.jsx'
import Icon from '../../components/Icon.jsx'
import HomeCalendar from './HomeCalendar.jsx'
import { activitiesOf, activityName, SPORT_ICON, SPORT_LABEL } from '../../lib/activities.js'
import { activitySheet } from '../../components/ActivitySheet.jsx'
import { datedActivitiesOn } from '../lib/dated-activity-plan.js'
import { recoverySheet } from '../../components/RecoverySheet.jsx'
import { recoveryOn, RECOVERY_ICON, RECOVERY_LABEL } from '../../lib/recovery-sessions.js'
import { sportProgress } from '../lib/sport-statistics.js'
import { scheduledWorkoutOf, completedScheduledWorkout } from '../lib/scheduled-workouts.js'

// The Home view consumes this small view model instead of knowing how sport, recovery,
// and one-off workouts are derived from their separate stores.
export function useHomeExtension(state, today, weekday, weekStart) {
  const scheduled = scheduledWorkoutOf(state, today)
  const scheduledDone = completedScheduledWorkout(state, scheduled)
  const activities = useMemo(() => activitiesOf({ activities: state.activities }), [state.activities])
  const activitiesToday = activities.filter(a => a.d === today)
  const pendingSports = datedSportsForHome(state, today, weekday, activitiesToday)
  const recoveryToday = useMemo(() => recoveryOn({ recoverySessions: state.recoverySessions }, today),
    [state.recoverySessions, today])
  const pendingRecovery = datedActivitiesOn(state, today, 'recovery').filter(kind =>
    !recoveryToday.some(r => r.kind === kind))
  const hasSportToday = pendingSports.length > 0 || activitiesToday.length > 0
  const hasRecoveryToday = pendingRecovery.length > 0 || recoveryToday.length > 0
  const sport = useMemo(() => sportProgress(activities, today, weekStart),
    [activities, today, weekStart])

  return {
    scheduled,
    scheduledDone,
    hasScheduledWorkout: !!scheduled,
    activities,
    activitiesToday,
    pendingSports,
    recoveryToday,
    pendingRecovery,
    hasNonStrengthActivity: hasSportToday || hasRecoveryToday,
    sport,
  }
}

// Keep the weekday-plan query in Extended too; Home only receives the rows to display.
function datedSportsForHome(state, today, weekday, activitiesToday) {
  return plannedSportsOnHome(state, weekday).filter(sport =>
    !activitiesToday.some(activity => activity.sport === sport))
}

import { plannedSportsOn as plannedSportsOnHome } from '../lib/dated-activity-plan.js'

export function HomeCalendarExtension({ state, today, activities, onDay }) {
  return <HomeCalendar state={state} today={today} activities={activities} onDay={onDay} />
}

export function HomeTodayExtension({
  state, today, view, onOpenWorkoutDetail, onResumeWorkout, onStartScheduledWorkout,
}) {
  const { scheduled, scheduledDone, pendingSports, activitiesToday, recoveryToday, pendingRecovery } = view
  return <>
    {scheduled && state.active?.scheduledWorkoutId !== scheduled.id && <div className="home-scheduled-workout">
      <Row icon={scheduledDone ? 'checkCircle' : 'dumbbell'} title={scheduled.name}
        subtitle={exCount(scheduled.ex.length)} value={t(scheduledDone ? 'Done' : 'Start')}
        accessory="chevron" onClick={() => {
          if (scheduledDone) onOpenWorkoutDetail(scheduledDone)
          else if (state.active) onResumeWorkout()
          else onStartScheduledWorkout(today)
        }} />
    </div>}
    {(pendingSports.length > 0 || activitiesToday.length > 0) && <div className="home-sport-rows">
      {pendingSports.map(sport => <Row key={sport} icon={SPORT_ICON[sport]} title={t(SPORT_LABEL[sport])}
        subtitle={t('Record completion')} accessory="chevron" onClick={() => activitySheet({ day: today, sport })} />)}
      {activitiesToday.map(activity => <Row key={activity.id} icon={SPORT_ICON[activity.sport]} title={activityName(activity, t)}
        subtitle={t('{0} min', activity.min)} value={t('Done')} accessory="chevron"
        onClick={() => activitySheet({ id: activity.id })} />)}
    </div>}
    {(pendingRecovery.length > 0 || recoveryToday.length > 0) && <div className="home-recovery-rows">
      {pendingRecovery.map(kind => <Row key={kind} icon={RECOVERY_ICON[kind]} title={t(RECOVERY_LABEL[kind])}
        subtitle={t('Record completion')} accessory="chevron"
        onClick={() => recoverySheet({ day: today, kind })} />)}
      {recoveryToday.map(session => <Row key={session.id} icon={RECOVERY_ICON[session.kind]} title={t(RECOVERY_LABEL[session.kind])}
        subtitle={t('{0} min', session.min)} value={t('Done')} accessory="chevron"
        onClick={() => recoverySheet({ id: session.id })} />)}
    </div>}
  </>
}

export function HomeQuickActions({ active, onChooseWorkout }) {
  return <div className="home-quick-actions">
    {!active && <Button size="sm" variant="ghost" className="dim" icon="swap" onClick={onChooseWorkout}>
      {t('Choose a different workout')}
    </Button>}
    <Button size="sm" variant="ghost" icon="plus" onClick={() => activitySheet()}>
      {t('Log an activity')}
    </Button>
    <Button size="sm" variant="ghost" icon="sparkles" onClick={() => recoverySheet()}>
      {t('Log recovery')}
    </Button>
  </div>
}

export function HomeSportSummary({ sport, motivation, onOpenStats }) {
  return <div className="card tap-host">
    <CardHead icon="figureRun" title={t('Sport')}
      sub={<>{tn('{0} sport session this week', '{0} sport sessions this week', sport.weekly)}{' · '}{tn('{0} sport session total', '{0} sport sessions total', sport.total)}</>}
      open={{ onClick: onOpenStats }}
      action={<Icon name="chevronRight" className="chev" />} />
    {motivation && <div className="small muted card-head-indent">
      {tn('Sport streak: {0} week', 'Sport streak: {0} weeks', sport.current)}
    </div>}
  </div>
}
