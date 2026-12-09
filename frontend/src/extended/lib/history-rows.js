import { dayNoteOf } from '../../lib/day-notes.js'
import { workoutDay } from '../../lib/history.js'
import { recoverySessionsOf } from '../../lib/recovery-sessions.js'
import { activitiesOf } from '../../lib/activities.js'

// The History view's shared timeline: strength workouts and day notes from Core,
// plus sport and recovery sessions from Extended.
export function historyRows(state) {
  const workouts = (state.workouts || []).map(workout => ({ d: workoutDay(workout) || '', w: workout }))
  const trained = new Set(workouts.map(row => row.d))
  const notes = Object.keys(state.dayNotes || {}).filter(day => !trained.has(day))
    .map(day => ({ d: day, note: dayNoteOf(state, day) })).filter(row => row.note)
  const rows = [
    ...workouts,
    ...notes,
    ...recoverySessionsOf(state).map(session => ({ d: session.d, rec: session })),
    ...activitiesOf(state).map(activity => ({ d: activity.d, act: activity })),
  ]
  // Stable: workouts retain their stored order within a day.
  return rows.map((row, index) => [row, index])
    .sort((a, b) => (a[0].d < b[0].d ? 1 : a[0].d > b[0].d ? -1 : b[1] - a[1]))
    .map(([row]) => row)
}
