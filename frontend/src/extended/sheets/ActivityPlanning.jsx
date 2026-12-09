import { useRef, useState } from 'react'
import { useStore } from '../../store/useStore.js'
import { useUI } from '../../store/useUI.js'
import { withDayApart } from '../../lib/day-sessions.js'
import { fmtDate, exerciseNameText, exCount, todayISO, uid, DAYN } from '../../lib/format.js'
import { pickedExerciseConfig, exLine, NOTE_MAX } from '../../lib/history.js'
import { t, exerciseNameFor } from '../../lib/i18n.js'
import { speedUnitOf } from '../../lib/speed.js'
import { exView, viewTarget } from '../../lib/ex-unit.js'
import { exOr } from '../../lib/exercises.js'
import { useSheetKeyboard, tappable } from '../../lib/use-sheet-keyboard.js'
import { DAY_NOTE_TAGS, DAY_NOTE_LABEL, DAY_NOTE_ICON, dayNoteOf, withDayNote } from '../../lib/day-notes.js'
import { SPORTS, SPORT_ICON, SPORT_LABEL } from '../../lib/activities.js'
import { RECOVERY_KINDS, RECOVERY_ICON, RECOVERY_LABEL } from '../../lib/recovery-sessions.js'
import { sportsOnWeekday, withPlannedSport } from '../lib/sport-plan.js'
import { datedActivitiesOn, withDatedActivity } from '../lib/dated-activity-plan.js'
import { scheduledWorkoutOf, completedScheduledWorkout, withScheduledWorkout } from '../lib/scheduled-workouts.js'
import { Button, Row, Segmented, TextField } from '../../components/ui.jsx'
import Icon from '../../components/Icon.jsx'

const S = () => useStore.getState().S
const update = (...args) => useStore.getState().update(...args)
const toast = message => useUI.getState().toast(message)

const DATED_ACTIVITY_OPTIONS = {
  sport: { title: 'Schedule sport', kinds: SPORTS, labels: SPORT_LABEL, icons: SPORT_ICON },
  recovery: { title: 'Schedule recovery', kinds: RECOVERY_KINDS, labels: RECOVERY_LABEL, icons: RECOVERY_ICON },
}

export function DatedActivityPlan({ iso, type, close }) {
  const { title, kinds, labels, icons } = DATED_ACTIVITY_OPTIONS[type]
  const [initial] = useState(() => datedActivitiesOn(S(), iso, type))
  const [selected, setSelected] = useState(initial)
  const toggle = kind => setSelected(list => list.includes(kind) ? list.filter(x => x !== kind) : [...list, kind])
  const save = () => {
    if (iso < todayISO()) { close(); return }
    const changes = kinds.filter(kind => selected.includes(kind) !== initial.includes(kind))
    if (changes.length) update(s => {
      s.datedActivityPlan = changes.reduce((plan, kind) =>
        withDatedActivity(plan, iso, type, kind, selected.includes(kind)), s.datedActivityPlan)
    })
    close()
    if (changes.length) toast(t('Saved'))
  }
  return <>
    <h3>{t(title)}</h3>
    <div className="small muted" style={{ marginBottom: 12 }}>{fmtDate(iso, true, true)}</div>
    <div className="chips rec-kinds" role="group" aria-label={t(title)} style={{ marginBottom: 16, flexWrap: 'wrap' }}>
      {kinds.map(kind => {
        const on = selected.includes(kind)
        return <button key={kind} type="button" aria-pressed={on} onClick={() => toggle(kind)}
          className={'chip nocap ichip' + (on ? ' on' : '')}><Icon name={icons[kind]} />{t(labels[kind])}</button>
      })}
    </div>
    <Button variant="primary" icon="check" onClick={save}>{t('Save')}</Button>
  </>
}
export function ScheduledWorkout({ iso, close, openExerciseConfig, openExercisePicker, openConfirm }) {
  const st = useStore(s => s.S)
  const planned = scheduledWorkoutOf(st, iso)
  const [id] = useState(() => planned?.id || uid())
  const [initialStamp] = useState(() => planned?._ts)
  const [name, setName] = useState(() => planned?.name || t('One-off workout'))
  const [exercises, setExercises] = useState(() => planned?.ex || [])
  const canEdit = iso >= todayISO() && !completedScheduledWorkout(st, planned) && st.active?.scheduledWorkoutId !== id
  const editExercise = (ex, index = exercises.length) => {
    const existing = exercises[index]
    openExerciseConfig(ex, existing, cfg => {
      setExercises(list => {
        const next = [...list]
        next[index] = { ...cfg, id: ex.id }
        return next
      })
    }, existing ? () => setExercises(list => list.filter((_, i) => i !== index)) : null,
    null, null, null, existing ? t('Save') : t('Add exercise'), { freestyle: 'add' })
  }
  const save = value => {
    const latest = S()
    const current = scheduledWorkoutOf(latest, iso)
    if (iso < todayISO() || latest.active?.scheduledWorkoutId === id || completedScheduledWorkout(latest, current)) return
    if ((current && current.id !== id) || current?._ts !== initialStamp) {
      close()
      toast(t('The scheduled workout is no longer available.'))
      return
    }
    update(s => { s.scheduledWorkouts = withScheduledWorkout(s.scheduledWorkouts, iso, value) })
    close()
    toast(t(value ? 'Saved' : 'Removed'))
  }
  const addExercise = () => openExercisePicker((ex, quick) => {
    if (!quick) { editExercise(ex); return }
    const config = pickedExerciseConfig(ex.id, undefined, S())
    setExercises(list => [...list, { ...config, id: ex.id }])
    toast(t('“{0}” added to {1}', exerciseNameText(ex), name || t('One-off workout')))
  })
  return <>
    <h3>{t(planned ? 'One-off workout' : 'Schedule a one-off workout')}</h3>
    <div className="muted small" style={{ marginBottom: 12 }}>{fmtDate(iso, true, true)}</div>
    {canEdit ? <TextField aria-label={t('Name')} value={name} maxLength={80} onChange={e => setName(e.target.value)} />
      : <div className="tt">{name}</div>}
    <div className="list" style={{ marginBlock: 12 }}>
      {exercises.map((cfg, i) => {
        const ex = exOr(cfg.id)
        const view = exView(st, cfg.id)
        return <Row key={i} icon="dumbbell" title={exerciseNameFor(ex)}
          subtitle={exLine(viewTarget(st, cfg.id, cfg), view.unit, speedUnitOf(view))}
          accessory={canEdit ? 'chevron' : undefined} onClick={canEdit ? () => editExercise(ex, i) : undefined} />
      })}
    </div>
    {canEdit && <div className="list">
      <Button icon="plus" onClick={addExercise}>{t('Add exercise')}</Button>
      <Button variant="primary" disabled={!exercises.length}
        onClick={() => save({ id, name: name.trim() || t('One-off workout'), ex: exercises })}>{t('Save')}</Button>
      {planned && <Button variant="ghost" icon="trash" onClick={() => openConfirm({
        title: t('Remove scheduled workout?'), confirmText: t('Remove'), danger: true, onConfirm: () => save(null),
      })}>{t('Remove')}</Button>}
    </div>}
  </>
}
// Why a day went without training (#261): one quick pick, a line of text, or both. Saving an
// empty note takes it away (a stamped clear, lib/day-notes.js withDayNote), and so does Remove.
export function DayNote({ iso, close }) {
  const noteRef = useRef(null)
  const onNoteFocus = useSheetKeyboard(noteRef)
  const st = useStore(s => s.S)
  const had = dayNoteOf(st, iso)
  const [tag, setTag] = useState(had?.tag || null)
  const [text, setText] = useState(had?.text || '')
  const write = v => {
    update(s => { s.dayNotes = withDayNote(s.dayNotes, iso, v) })
    close()
  }
  const save = () => {
    const clean = text.trim().slice(0, NOTE_MAX)
    if (!tag && !clean && !had) { close(); return }
    write({ tag, text: clean })
    toast(tag || clean ? t('Noted. See you next session!') : t('Note removed'))
  }
  const remove = () => { write(null); toast(t('Note removed')) }
  return <>
    <h3>{fmtDate(iso, true)}</h3>
    <div className="muted small" style={{ marginBottom: 12 }}>{t('Life happens. Leave yourself a note, and the missed-day nudge lets this one go.')}</div>
    <div className="chips" style={{ margin: '0 0 12px' }}>
      {DAY_NOTE_TAGS.map(k => <button key={k} className={'chip nocap ichip' + (tag === k ? ' on' : '')} aria-pressed={tag === k}
        onClick={() => setTag(tag === k ? null : k)}><Icon name={DAY_NOTE_ICON[k]} />{t(DAY_NOTE_LABEL[k])}</button>)}
    </div>
    <textarea ref={noteRef} className="input" rows={3} maxLength={NOTE_MAX} value={text}
      placeholder={t('Anything else? (optional)')}
      onFocus={onNoteFocus} onChange={e => setText(e.target.value)} />
    <div style={{ height: 18 }} />
    <Button variant="primary" onClick={save}>{t('Save')}</Button>
    {had && <><div style={{ height: 10 }} /><Button variant="ghost" icon="trash" onClick={remove}>{t('Remove note')}</Button></>}
  </>
}
// Plan → Schedule → a weekday. One sheet for the whole day: tap routines to put them on it or
// take them off (two or more make a combined day, docs/dev/COMBINE_ROUTINES.md), in the order
// tapped, which is the order the session runs them; "Rest day" clears it. The sheet stays open
// for a second pick, so "Done" closes it. The weekday never stores [] (the key goes instead).
export function DayAssign({ day, close }) {
  const st = useStore(s => s.S)
  const cur = [].concat(st.week[day] || [])
  const sports = sportsOnWeekday(st, day)
  const toggleSport = sport => update(s => {
    s.sportPlan = withPlannedSport(s.sportPlan, day, sport, !sportsOnWeekday(s, day).includes(sport))
  })
  const toggle = id => update(s => {
    const ids = [].concat(s.week[day] || [])
    const next = ids.includes(id) ? ids.filter(x => x !== id) : [...ids, id]
    if (next.length) s.week[day] = next; else delete s.week[day]
  })
  const rest = () => { update(s => { delete s.week[day] }); close() }
  return <>
    <h3 style={{ marginBottom: 2 }}>{t(DAYN[day])}</h3>
    <h4 className="sec">{t('Strength training')}</h4>
    <div className="list menu-list">
      <div className="item menu-item" aria-pressed={!cur.length} {...tappable(rest)}><span className="lrow-i" style={{ background: 'var(--surface-3)' }}><Icon name="moon" /></span><div className="grow"><div className="tt">{t('No strength training')}</div></div><span className={'menu-on' + (!cur.length ? ' is-on' : '')}><Icon name="check" /></span></div>
      {st.routines.map(r => {
        const on = cur.includes(r.id)
        return <div key={r.id} className="item menu-item" aria-pressed={on} {...tappable(() => toggle(r.id))}>
          <span className="lrow-i"><Icon name={glyphOf(r.emoji)} /></span>
          <div className="grow"><div className="tt">{r.name}</div><div className="ss">{exCount(r.ex.length)}</div></div>
          <span className={'menu-on' + (on ? ' is-on' : '')}><Icon name="check" /></span>
        </div>
      })}
    </div>
    {/* Two or more on one day (#908): one combined session, or each its own session with its own
        Start on Home (a run in the morning, the ankle work at night). */}
    {cur.length > 1 && <div style={{ marginTop: 14 }}>
      <div className="small muted" style={{ marginBottom: 6 }}>{t('Train them')}</div>
      <Segmented value={st.weekApart?.[day] === true ? 'apart' : 'together'}
        onChange={v => update(s => { s.weekApart = withDayApart(s.weekApart, day, v === 'apart') })}
        options={[{ value: 'together', label: t('Together') }, { value: 'apart', label: t('Separately') }]} />
      <div className="small dim" style={{ marginTop: 6 }}>
        {st.weekApart?.[day] === true ? t('Each one is its own workout, with its own Start on Home.') : t('One workout, one after the other.')}
      </div>
    </div>}
    <h4 className="sec" id="day-assign-sports">{t('Sport')}</h4>
    <div className="chips rec-kinds" role="group" aria-labelledby="day-assign-sports" style={{ flexWrap: 'wrap' }}>
      {SPORTS.map(sport => {
        const on = sports.includes(sport)
        return <button key={sport} type="button" className={'chip nocap ichip' + (on ? ' on' : '')}
          aria-pressed={on} onClick={() => toggleSport(sport)}><Icon name={SPORT_ICON[sport]} />{t(SPORT_LABEL[sport])}</button>
      })}
    </div>
    <div style={{ height: 12 }} />
    <Button variant="primary" onClick={close}>{t('Done')}</Button>
  </>
}


// Sheet openers stay with the feature that owns these sheets. Core callers import the
// stable entry points, while ScheduledWorkout receives its core exercise-picker services
// explicitly (no reverse import from Extended into the monolithic core sheet module).
export const openDayAssignSheet = day =>
  useUI.getState().openSheet(close => <DayAssign day={day} close={close} />)

export const openDatedActivitySheet = (iso, type) =>
  useUI.getState().openSheet(close => <DatedActivityPlan iso={iso} type={type} close={close} />)

export const openScheduledWorkoutSheet = (iso, services) =>
  useUI.getState().openSheet(close => <ScheduledWorkout iso={iso} close={close} {...services} />)
