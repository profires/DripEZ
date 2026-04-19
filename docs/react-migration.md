# React Migration Guide

This document maps each vanilla JS module to its React equivalent for future migration.

## Module → React Mapping

| Vanilla Module | React Equivalent | Migration Notes |
|---------------|-----------------|-----------------|
| `js/calculator.js` | `hooks/useCalculator.ts` | Pure functions — direct lift. Wrap in a hook that accepts state and returns computed values. |
| `js/units.js` | `utils/units.ts` or `hooks/useUnits.ts` | Pure functions — direct lift as utility module. No hook wrapper needed unless you want memoized conversions. |
| `js/drugs.js` | `hooks/useDrugs.ts` | Wrap `parseCsv` + `loadDrugsFromUrl` in a hook with `useEffect` for async loading. Consider React Query for caching. |
| `js/ui.js` | Split into React components | See component breakdown below. |
| `js/app.js` | `App.tsx` | Root component, wraps providers and layout. |
| `css/custom.css` | Keep or inline with Tailwind | Custom CSS mostly stays; number spinner removal can go in global styles. |

## Component Breakdown (from ui.js)

```
App.tsx
├── DrugSelector        ← drug dropdown + dose range hint
├── WeightInput         ← weight field + unit toggle
├── DoseRateInput       ← dose field + unit dropdown + warning
├── ConcentrationInput  ← two sub-fields (mg + mL) + computed display
├── ResultCard          ← IV rate display + solve badge
├── TitrationButtons    ← +/- step buttons
└── ShowPanel           ← collapsible panel
    ├── BreakdownTab    ← step-by-step calculation
    └── TitrationTab    ← titration table
```

## State Management

The vanilla `state` object in `ui.js` maps to React state:

```tsx
// App.tsx or a context provider
const [selectedDrug, setSelectedDrug] = useState(null);
const [weight, setWeight] = useState({ value: '', unit: 'kg' });
const [doseRate, setDoseRate] = useState({ value: '', unit: 'mcg/kg/min' });
const [concentration, setConcentation] = useState({ amount: '', volume: '' });
const [ivRate, setIvRate] = useState('');
const [solveFor, setSolveFor] = useState('ivRate');
const [lastEdited, setLastEdited] = useState(['weight', 'doseRate', 'concentration']);
```

Use `useMemo` for derived values (calculated field, breakdown steps, titration table).

## Migration Steps

1. `npx create-vite dripez-react --template react-ts`
2. Copy `js/calculator.js` → `src/utils/calculator.ts` (add types)
3. Copy `js/units.js` → `src/utils/units.ts` (add types)
4. Copy `js/drugs.js` → `src/hooks/useDrugs.ts` (wrap async in useEffect)
5. Build components from the breakdown above
6. Move state logic from `ui.js` into `App.tsx` or a context
7. Reuse Tailwind classes from `index.html` in JSX
8. Add TypeScript interfaces for Drug, CalcParams, etc.
