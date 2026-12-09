import { useMemo } from 'react'
import { activityTotals } from '../../lib/activities.js'
import { recoverySessionsOf } from '../../lib/recovery-sessions.js'
import { workoutDay } from '../../lib/history.js'
import { isInSessionMonth } from '../lib/session-stats-period.js'
import SportStatistics from './SportStatistics.jsx'
import RecoveryStatistics from './RecoveryStatistics.jsx'

export function useStatsExtension(saved, today) {
  const recoverySessions = useMemo(() => recoverySessionsOf({ recoverySessions: saved.recoverySessions }),
    [saved.recoverySessions])
  const monthWorkouts = saved.workouts.filter(workout => isInSessionMonth(workoutDay(workout), today)).length
  const monthSports = activityTotals(saved, today.slice(0, 7) + '-01', today).n
  const monthRecovery = recoverySessions.filter(session => isInSessionMonth(session.d, today)).length
  return { recoverySessions, monthWorkouts, monthSports, monthRecovery }
}

export function StatsExtensionPanels({ activities, recoverySessions, weekStart, monthDetail }) {
  return <>
    <SportStatistics key={'sport-' + (monthDetail['sport-statistics'] || 0)} activities={activities} weekStart={weekStart}
      initialPeriod={monthDetail['sport-statistics'] ? 'month' : 'all'} />
    <RecoveryStatistics key={'recovery-' + (monthDetail['recovery-statistics'] || 0)} sessions={recoverySessions} weekStart={weekStart}
      initialPeriod={monthDetail['recovery-statistics'] ? 'month' : 'all'} />
  </>
}
