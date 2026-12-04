# Project memory

## Product intent & audience

- App tracks/analyzes a fleet of vehicles (cars and motorcycles); includes a Statistics page (`Stats.jsx`) with a vehicle list and recalculated stats on selection changes.
- Vehicle attributes used for filtering: type (car / motorcycle), transmission (automatic vs other), per-user vehicle availability.

## Brand personality & voice

- Russian-language UI; friendly, concise tone in user-facing copy and confirmations.

## Visual design & UX direction

- Quick-selection filter buttons rendered above the vehicle list on the Stats page: «Все», «Снять выбор», «Автомобили», «Мотоциклы», «Автомат».
- Older «Все» / «Нет» buttons in the page header still exist alongside the new buttons (noted as potential duplication).

## Decisions, constraints & rationale

- «Автомобили» selects all cars (including automatic); «Автомат» selects only cars with automatic transmission.
- Selection respects the user's available vehicles; stats recalc immediately on change.
- Framework: Vite + React.

## Open questions & assumptions

- Should the old «Все» / «Нет» header buttons be removed to avoid duplication with the new quick-select row? (raised, unanswered)