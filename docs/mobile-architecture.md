# Mobile architecture

## Shape

```mermaid
flowchart LR
  UI[components] --> H[hooks]
  H --> S[services]
  S --> ST[(device storage)]
  S -. injected functions .-> API[NestJS API /api/v1]
```

## Where does X go

| You are adding | Put it in |
| --- | --- |
| A reusable visual element | `src/components` |
| State shared by one screen's components | a hook in `src/hooks` |
| Logic with no React | `src/services` |
| Anything that calls the API | `src/api` |
| Colours and spacing | `src/theme` |
| A self-contained area with its own screens | `src/features/<name>` |

## Conventions

- **Navigation:** none yet. `App.tsx` renders one screen; `src/navigation` is a
  placeholder. Choose a router before adding a second screen.
- **State:** component state and hooks. No global store.
- **Data fetching:** components receive functions such as `apiRegisterFn`; they
  do not call `fetch` themselves.
- **Storage:** only through services. React Native has no `localStorage`, so the
  push service currently keeps nothing between launches on a device.
- **Theming:** `src/theme/colors.ts` is empty; styles hold literal colours.
