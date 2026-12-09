import Icon from '../../components/Icon.jsx'
import { t } from '../../lib/i18n.js'
import { activitiesOf, SPORT_ICON, SPORT_LABEL } from '../../lib/activities.js'
import { sportsOnWeekday } from '../lib/sport-plan.js'

// Plan owns the strength schedule. Extended contributes the parallel sport schedule and
// translates it into the small row model the Plan view needs.
export function loggedSportsInRange(state, from, to) {
  return new Set(activitiesOf(state).filter(activity => activity.d >= from && activity.d <= to)
    .map(activity => activity.d + ':' + activity.sport))
}

export function planDaySportInfo(state, weekday, iso, loggedSports) {
  const sports = sportsOnWeekday(state, weekday)
  return {
    hasSports: sports.length > 0,
    title: t(sports.length ? 'Sport' : 'Rest day'),
    icon: sports.length ? SPORT_ICON[sports[0]] : 'moon',
    items: sports.map(sport => ({
      sport,
      name: t(SPORT_LABEL[sport]),
      done: loggedSports.has(iso + ':' + sport),
      icon: SPORT_ICON[sport],
    })),
  }
}

export const hasPlannedSports = (state, weekday) => sportsOnWeekday(state, weekday).length > 0

export function PlanSportItems({ items }) {
  return items.map(({ sport, name, done, icon }) =>
    <span key={sport} className="plan-sport" data-sport={sport} data-done={done}>
      <Icon name={done ? 'check' : icon} /><span>{name}</span>
    </span>)
}
