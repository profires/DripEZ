# DripEZ — IV Drip Rate Calculator

## Context

Bedside nurses and pharmacists need fast, accurate IV drip rate calculations during patient care. Current workflow involves manual math or clunky hospital tools. DripEZ provides a responsive, mobile-first web calculator that solves for any unknown variable in the drip rate equation, with bidirectional unit conversion and pre-loaded drug data.

## Architecture

### Tech Stack
- **Vanilla HTML/CSS/JS** — ES modules, no build step for production
- **Tailwind CSS** via CDN — responsive utility-first styling
- **Vitest** — dev dependency for TDD (test pure logic modules)
- **No backend** — fully client-side, works offline

### Module Pattern (React-Migration-Ready)
Each JS module maps 1:1 to a future React hook or component. A `docs/react-migration.md` file documents this mapping.

```
DripEZ/
├── index.html                  # Layout + Tailwind CDN link
├── css/
│   └── custom.css              # Custom styles beyond Tailwind
├── js/
│   ├── app.js                  # Entry point — wires modules together
│   ├── calculator.js           # Pure math: solve-for-blank logic
│   ├── units.js                # Unit conversion functions
│   ├── drugs.js                # CSV parser + drug data loader
│   └── ui.js                   # DOM binding, event listeners, state management
├── data/
│   └── drugs.csv               # Seed drug data (~15-20 common ICU drips)
├── tests/
│   ├── calculator.test.js      # TDD tests for solve-for-blank math
│   ├── units.test.js           # TDD tests for unit conversions
│   └── drugs.test.js           # TDD tests for CSV parsing
├── docs/
│   ├── react-migration.md      # Module → React mapping guide
│   └── llm-csv-prompt.md       # Prompt template for LLM to generate/expand CSV
├── package.json                # Vitest dev dependency only
└── .gitignore
```

## Core Feature: Solve-for-Blank Calculator

### The Equation
```
IV Rate (mL/hr) = Dose Rate × Weight × 60 / Concentration
```
Where units are normalized to: dose in mcg/kg/min, weight in kg, concentration in mcg/mL.

### Four Fields
| Field | Input Type | Unit Options |
|-------|-----------|-------------|
| **Patient Weight** | Number | kg, lbs |
| **Dose Rate** | Number | mcg/kg/min, mcg/min, mg/hr, units/hr |
| **Concentration** | Number (or "X mg in Y mL") | mg/mL, mcg/mL, units/mL |
| **IV Rate** | Number | mL/hr |

### Solve Logic
- User fills any 3 fields; the 4th is calculated automatically
- The **empty field** (or least-recently-edited field) is the solve target
- A visual indicator (highlight/badge) marks which field is being computed
- Real-time recalculation on every keystroke/change
- If all 4 fields are filled and user edits one, the previously-calculated field becomes the new target

### Unit Conversion (Bidirectional)
- Each numeric field has a unit dropdown
- Changing the unit dropdown converts the displayed value in-place
- The underlying calculation always works in normalized base units (mcg, kg, min, mL)
- `units.js` handles all conversions with explicit conversion factor maps

## Drug Data

### CSV Schema
```csv
drug_name,concentration_mg,volume_mL,dose_min,dose_max,dose_unit,titration_step
Norepinephrine,4,250,0.01,0.5,mcg/kg/min,0.02
Dopamine,400,250,2,20,mcg/kg/min,2
Propofol,1000,100,5,80,mcg/kg/min,5
```

**Fields:**
- `drug_name` — display name
- `concentration_mg` — drug amount in mg
- `volume_mL` — diluent volume in mL (concentration = concentration_mg / volume_mL)
- `dose_min` / `dose_max` — typical dose range
- `dose_unit` — the unit dose_min/dose_max are expressed in
- `titration_step` — increment/decrement step size for titration buttons

### Seed Data
Ship with ~15-20 common ICU drips pre-loaded:
- **Vasopressors:** Norepinephrine, Epinephrine, Vasopressin, Phenylephrine, Dopamine
- **Sedatives:** Propofol, Midazolam, Dexmedetomidine, Ketamine
- **Analgesics:** Fentanyl, Morphine, Hydromorphone
- **Antiarrhythmics:** Amiodarone, Lidocaine, Diltiazem
- **Other:** Nitroglycerin, Nitroprusside, Insulin, Heparin

### Drug Selection Behavior
1. User selects drug from dropdown
2. Concentration auto-populates from CSV
3. Dose range hint appears (e.g., "Typical: 0.01–0.5 mcg/kg/min")
4. Titration +/- buttons use the `titration_step` value
5. Warning if entered dose exceeds dose_min/dose_max range

### LLM CSV Prompt (`docs/llm-csv-prompt.md`)
A markdown file containing a structured prompt that instructs an LLM to:
1. Search reputable pharmacology references (Lexicomp, UpToDate, FDA labels, institutional protocols)
2. Output CSV in the exact schema above
3. Include sourcing caveats ("verify against your institution's formulary")
4. Cover specified drug categories
5. Note weight-based vs fixed-dose distinctions

Used to expand the seed CSV or generate institution-specific drug lists.

## UI Design

### Layout
- **Card-based, single-column** — mobile-first
- Dark theme for clinical readability (low-light bedside use)
- Large touch targets for gloved hands

### Components (top to bottom)
1. **Header** — "DripEZ" branding
2. **Drug Selector** — searchable dropdown
3. **Weight Input** — number + kg/lbs toggle
4. **Dose Rate Input** — number + unit dropdown
5. **Concentration Input** — two sub-fields: "drug amount (mg)" + "volume (mL)", auto-calculates mg/mL. When a drug is selected, these pre-fill from CSV. Unit dropdown converts the computed concentration value.
6. **Result Card** — highlighted, shows calculated field with large font
7. **Titration Buttons** — "− step" / "+ step" below result
8. **Dose Range Indicator** — visual bar or text showing where current dose falls in range
9. **"Show" Toggle Button** — expands a panel below the result with two tabs:
   - **Calculation Breakdown** — step-by-step formula with substituted values, unit conversions shown, final result. E.g.:
     ```
     Dose: 0.1 mcg/kg/min × 70 kg = 7 mcg/min
     Per hour: 7 mcg/min × 60 min = 420 mcg/hr
     To mg: 420 mcg ÷ 1000 = 0.42 mg/hr
     Concentration: 4 mg / 250 mL = 0.016 mg/mL
     Rate: 0.42 mg/hr ÷ 0.016 mg/mL = 26.25 mL/hr
     ```
   - **Titration Table** — rows for each titration step from dose_min to dose_max, columns: dose rate, calculated IV rate (mL/hr). Current dose row highlighted.

### Responsive Behavior
- Mobile (<640px): full-width stacked cards
- Tablet (640-1024px): slightly wider cards with more padding
- Desktop (>1024px): centered max-width container

### Interactions
- Real-time calculation on input change (no submit button)
- Unit dropdown change converts displayed value immediately
- Titration buttons adjust dose rate by `titration_step` and recalculate
- Dose range warning: amber highlight if near max, red if exceeding

## Testing Strategy (TDD)

### Test-First Modules
Write tests before implementation for these pure-logic modules:

**`calculator.test.js`:**
- Solve for IV rate given weight + dose + concentration
- Solve for dose rate given weight + IV rate + concentration
- Solve for concentration given weight + dose + IV rate
- Solve for weight given dose + IV rate + concentration (less common but supported)
- Edge cases: zero values, very small doses, very large weights
- Generate calculation breakdown steps (array of step strings with values)
- Generate titration table (array of {dose, ivRate} from dose_min to dose_max by titration_step)

**`units.test.js`:**
- mcg/kg/min ↔ mcg/min (with weight)
- mcg ↔ mg (×1000 factor)
- kg ↔ lbs
- mg/mL ↔ mcg/mL
- Bidirectional: convert then convert back = original value

**`drugs.test.js`:**
- Parse valid CSV string → array of drug objects
- Handle quoted fields, commas in values
- Validate required fields present
- Return dose range for a given drug
- Return titration step for a given drug

### UI Testing
- Manual testing for DOM interactions (no JSDOM complexity for vanilla JS)
- Focus TDD on the pure logic modules where it provides the most value

## React Migration Guide (`docs/react-migration.md`)

Documents the mapping:

| Vanilla Module | React Equivalent | Notes |
|---------------|-----------------|-------|
| `calculator.js` | `useCalculator` hook | Pure functions, direct lift |
| `units.js` | `useUnits` hook or utility module | Pure functions, direct lift |
| `drugs.js` | `useDrugs` hook | Add React Query for async CSV loading |
| `ui.js` | React components (`Calculator`, `DrugSelector`, `DoseInput`, etc.) | Rewrite: DOM manipulation → JSX + state |
| `app.js` | `App.tsx` root component | Wire components together |
| `css/custom.css` | Tailwind classes in JSX | May keep some custom CSS |

## Verification

1. Open `index.html` in browser — calculator renders, drug dropdown populated
2. Select a drug — concentration auto-fills
3. Enter weight + dose rate → IV rate calculates
4. Clear IV rate, enter a value → dose rate recalculates (bidirectional)
5. Change dose unit dropdown → value converts, result updates
6. Click titration +/- → dose adjusts by step, rate recalculates
7. Enter dose outside range → warning appears
8. Run `npx vitest` — all tests pass
9. Test on mobile viewport — layout stacks correctly
