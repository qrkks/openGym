# Upstream touchpoints

This file records where Extended currently meets upstream-owned openGym code. It is a maintenance map for future upstream syncs, not a list of files all changed by the current refactor.

The rule is to keep these points small and explicit: upstream-facing files should host or adapt an Extended feature, not contain its internal business logic.

## UI integration points

| Upstream path | Current coupling | Intended boundary |
| --- | --- | --- |
| `frontend/src/sheets.jsx` | Hosts the core day-override sheet, calendar, and workout-start flow. It still reads some dated-plan data for the calendar and scheduled-workout lifecycle. | Keep the day sheet as the host; delegate Extended rows and feature-owned sheet openers to `frontend/src/extended/sheets/`. Extract the remaining calendar/start integrations separately. |
| `frontend/src/views/Home.jsx` | Uses a small Extended view model and mounts dedicated calendar, today-row, quick-action, and sport-summary adapters. It retains only core workout/navigation callbacks and the one boolean needed for the strength-day label. | Keep this as the Home host; sport/recovery derivation and rendering stay under `frontend/src/extended/components/HomeExtension.jsx`. |
| `frontend/src/views/Plan.jsx` | Calls a narrow Extended adapter for the sport schedule's logged-day lookup, weekday summary, icon, and row rendering. | Keep strength routines and the schedule host in Plan; keep sport-specific derivation and display in `frontend/src/extended/components/PlanExtension.jsx`. |
| `frontend/src/views/Stats.jsx` | Uses an Extended hook for sport/recovery month totals and passes a compact view model to the statistics panels. | Keep the main strength statistics in Stats; keep sport/recovery aggregation and panels in `frontend/src/extended/components/StatsExtension.jsx`. |
| `frontend/src/views/History.jsx` | Consumes the shared timeline and Extended adapters for sport/recovery actions, filters, and rows. | Keep pagination and generic history filtering in History; keep cross-feature row aggregation and sport/recovery UI in `frontend/src/extended/lib/history-rows.js` and `frontend/src/extended/components/HistoryExtension.jsx`. |

## State and sync integration — deliberately deferred

These files are important because Extended data still lives in the shared profile state. UI extraction must not silently change their contracts.

| Upstream path | Current coupling | Migration requirement |
| --- | --- | --- |
| `frontend/src/store/useStore.js` | Defaults, restored-state handling, and local-data detection include activity, recovery, and dated-plan fields. | Preserve old profile loading, offline guest data, and local/server restore behavior. |
| `frontend/src/lib/sync-merge.js` | `STAMPED_MAPS` and local-extra detection include Extended maps such as `activities`, `sportPlan`, `datedActivityPlan`, `scheduledWorkouts`, and `recoverySessions`. | Preserve per-entry timestamps, deletion stamps, and conflict resolution across devices. |
| `frontend/src/lib/sync-changes.js` | Extended fields contribute to the unsynced-change fingerprint. | Preserve dirty-state detection and sign-out protection when state is reorganized. |

## Refactoring rules

1. Put Extended-owned components, sheet content, and business logic under `frontend/src/extended/`.
2. Keep upstream files as thin hosts/adapters; avoid copying or rewriting upstream logic just to create a boundary.
3. Extended modules must not import the monolithic `frontend/src/sheets.jsx`. Pass required core actions as explicit callbacks or a small service object.
4. UI extraction does not change the persisted state schema or sync protocol.
5. Any future state namespace migration must include backward-compatible reads/migration and tests for offline data, backups, restore, and multi-device conflicts.
6. Keep each extraction small enough that the diff can be reviewed against upstream independently.
