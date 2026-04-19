// DOM binding, event listeners, and state management
import { solveForBlank, getBreakdown, getTitrationTable } from './calculator.js';
import { convertWeight, convertDoseRate } from './units.js';
import { getDrugByName, getDoseRange, getTitrationStep } from './drugs.js';

// State: tracks which field was last edited and which to solve for
const state = {
  drugs: [],
  selectedDrug: null,
  solveFor: 'ivRate', // default: solve for IV rate
  lastEdited: ['weight', 'doseRate', 'concentration'], // order of last edits
  showPanelOpen: false,
  activeTab: 'breakdown',
};

// DOM references
let els = {};

export function init(drugs) {
  state.drugs = drugs;

  els = {
    drugSelect: document.getElementById('drug-select'),
    doseRangeHint: document.getElementById('dose-range-hint'),
    weightInput: document.getElementById('weight-input'),
    weightUnit: document.getElementById('weight-unit'),
    doseInput: document.getElementById('dose-input'),
    doseUnit: document.getElementById('dose-unit'),
    doseWarning: document.getElementById('dose-warning'),
    doseRecommend: document.getElementById('dose-recommend'),
    doseRecommendRange: document.getElementById('dose-recommend-range'),
    concAmount: document.getElementById('conc-amount'),
    concVolume: document.getElementById('conc-volume'),
    concCalculated: document.getElementById('conc-calculated'),
    ivrateInput: document.getElementById('ivrate-input'),
    titrateUp: document.getElementById('titrate-up'),
    titrateDown: document.getElementById('titrate-down'),
    showToggle: document.getElementById('show-toggle'),
    showPanel: document.getElementById('show-panel'),
    breakdownContent: document.getElementById('breakdown-content'),
    titrationBody: document.getElementById('titration-body'),
    showTabs: document.querySelectorAll('.show-tab'),
    tabBreakdown: document.getElementById('tab-breakdown'),
    tabTitration: document.getElementById('tab-titration'),
    themeToggle: document.getElementById('theme-toggle'),
  };

  populateDrugDropdown();
  bindEvents();
  initTheme();
}

function populateDrugDropdown() {
  state.drugs.forEach((drug) => {
    const opt = document.createElement('option');
    opt.value = drug.drug_name;
    opt.textContent = drug.drug_name;
    els.drugSelect.appendChild(opt);
  });
}

function bindEvents() {
  els.drugSelect.addEventListener('change', onDrugSelect);

  // Input fields — track last-edited and recalculate
  els.weightInput.addEventListener('input', () => { markEdited('weight'); recalculate(); });
  els.doseInput.addEventListener('input', () => { markEdited('doseRate'); recalculate(); });
  els.concAmount.addEventListener('input', () => { markEdited('concentration'); updateConcDisplay(); recalculate(); });
  els.concVolume.addEventListener('input', () => { markEdited('concentration'); updateConcDisplay(); recalculate(); });
  els.ivrateInput.addEventListener('input', () => { markEdited('ivRate'); recalculate(); });

  // Unit dropdowns — convert displayed value, then recalculate
  els.weightUnit.addEventListener('change', onWeightUnitChange);
  els.doseUnit.addEventListener('change', onDoseUnitChange);

  // Titration buttons
  els.titrateUp.addEventListener('click', () => titrate(1));
  els.titrateDown.addEventListener('click', () => titrate(-1));

  // Show panel
  els.showToggle.addEventListener('click', toggleShowPanel);
  els.showTabs.forEach((tab) => tab.addEventListener('click', () => switchTab(tab.dataset.tab)));

  // Theme toggle
  els.themeToggle.addEventListener('click', toggleTheme);
}

function onDrugSelect() {
  const name = els.drugSelect.value;
  if (!name) {
    state.selectedDrug = null;
    els.doseRangeHint.classList.add('hidden');
    els.doseRecommend.classList.add('hidden');
    return;
  }

  const drug = getDrugByName(state.drugs, name);
  state.selectedDrug = drug;

  // Auto-fill concentration
  els.concAmount.value = drug.concentration_mg;
  els.concVolume.value = drug.volume_mL;
  updateConcDisplay();

  // Show dose range hint (under drug selector)
  const range = getDoseRange(state.drugs, name);
  els.doseRangeHint.textContent = `Typical: ${range.min}–${range.max} ${range.unit}`;
  els.doseRangeHint.classList.remove('hidden');

  // Show recommended dose range (under dose input)
  els.doseRecommendRange.textContent = `${range.min} – ${range.max} ${range.unit}`;
  els.doseRecommend.classList.remove('hidden');

  // Set dose unit to match drug's unit if available
  const unitOptions = Array.from(els.doseUnit.options).map((o) => o.value);
  if (unitOptions.includes(drug.dose_unit)) {
    els.doseUnit.value = drug.dose_unit;
    els.doseUnit.dataset.prevUnit = drug.dose_unit;
  }

  // Mark concentration as edited so solve-for logic knows it's filled
  markEdited('concentration');
  recalculate();
}

function onWeightUnitChange(e) {
  const input = els.weightInput;
  const val = parseFloat(input.value);
  if (!isNaN(val) && val > 0) {
    const prevUnit = e.target.dataset.prevUnit || 'kg';
    const newUnit = e.target.value;
    input.value = roundDisplay(convertWeight(val, prevUnit, newUnit));
  }
  e.target.dataset.prevUnit = e.target.value;
  recalculate();
}

function onDoseUnitChange(e) {
  const input = els.doseInput;
  const val = parseFloat(input.value);
  if (!isNaN(val) && val > 0) {
    const prevUnit = e.target.dataset.prevUnit || 'mcg/kg/min';
    const newUnit = e.target.value;
    const weightKg = getWeightKg();
    if (weightKg > 0) {
      input.value = roundDisplay(convertDoseRate(val, prevUnit, newUnit, weightKg));
    }
  }
  e.target.dataset.prevUnit = e.target.value;
  recalculate();
}

function markEdited(field) {
  // Move this field to end of lastEdited (most recent)
  state.lastEdited = state.lastEdited.filter((f) => f !== field);
  state.lastEdited.push(field);

  // The solve target is the field NOT in lastEdited (or the oldest one)
  const allFields = ['weight', 'doseRate', 'concentration', 'ivRate'];
  const notEdited = allFields.filter((f) => !state.lastEdited.includes(f));

  if (notEdited.length > 0) {
    state.solveFor = notEdited[0];
  } else {
    // All have been edited — solve for the oldest-edited
    state.solveFor = state.lastEdited[0];
  }

  updateSolveBadges();
}

function updateSolveBadges() {
  document.querySelectorAll('.solve-badge').forEach((badge) => badge.classList.add('hidden'));

  const fieldMap = {
    weight: '[data-field="weight"] .solve-badge',
    doseRate: '[data-field="doseRate"] .solve-badge',
    concentration: '[data-field="concentration"] .solve-badge',
    ivRate: '#result-card .solve-badge',
  };

  const selector = fieldMap[state.solveFor];
  if (selector) {
    const badge = document.querySelector(selector);
    if (badge) badge.classList.remove('hidden');
  }
}

function getWeightKg() {
  const val = parseFloat(els.weightInput.value);
  if (isNaN(val) || val <= 0) return 0;
  const unit = els.weightUnit.value;
  return unit === 'lbs' ? convertWeight(val, 'lbs', 'kg') : val;
}

function getConcentrationMcgPerMl() {
  const mg = parseFloat(els.concAmount.value);
  const ml = parseFloat(els.concVolume.value);
  if (isNaN(mg) || isNaN(ml) || ml <= 0) return 0;
  return (mg / ml) * 1000; // mg/mL → mcg/mL
}

function updateConcDisplay() {
  const mg = parseFloat(els.concAmount.value);
  const ml = parseFloat(els.concVolume.value);
  if (!isNaN(mg) && !isNaN(ml) && ml > 0) {
    const mgPerMl = mg / ml;
    els.concCalculated.textContent = `= ${roundDisplay(mgPerMl)} mg/mL (${roundDisplay(mgPerMl * 1000)} mcg/mL)`;
  } else {
    els.concCalculated.textContent = '';
  }
}

function recalculate() {
  const weightKg = getWeightKg();
  const doseRate = parseFloat(els.doseInput.value);
  const doseUnit = els.doseUnit.value;
  const concMcgPerMl = getConcentrationMcgPerMl();
  const ivRate = parseFloat(els.ivrateInput.value);

  // Need at least 3 of 4 values to solve
  const haveWeight = weightKg > 0;
  const haveDose = !isNaN(doseRate) && doseRate > 0;
  const haveConc = concMcgPerMl > 0;
  const haveIvRate = !isNaN(ivRate) && ivRate > 0;

  const filledCount = [haveWeight, haveDose, haveConc, haveIvRate].filter(Boolean).length;
  if (filledCount < 3) return;

  try {
    let result;
    switch (state.solveFor) {
      case 'ivRate':
        if (haveWeight && haveDose && haveConc) {
          result = solveForBlank({ weightKg, doseRate, doseUnit, concentrationMcgPerMl: concMcgPerMl, solveFor: 'ivRate' });
          els.ivrateInput.value = roundDisplay(result);
        }
        break;
      case 'doseRate':
        if (haveWeight && haveIvRate && haveConc) {
          result = solveForBlank({ weightKg, ivRateMlPerHr: ivRate, concentrationMcgPerMl: concMcgPerMl, doseUnit, solveFor: 'doseRate' });
          els.doseInput.value = roundDisplay(result);
        }
        break;
      case 'concentration':
        if (haveWeight && haveDose && haveIvRate) {
          result = solveForBlank({ weightKg, doseRate, doseUnit, ivRateMlPerHr: ivRate, solveFor: 'concentration' });
          // result is mcg/mL, update concentration fields
          const concMgPerMl = result / 1000;
          // Keep volume, update amount
          const vol = parseFloat(els.concVolume.value) || 250;
          els.concAmount.value = roundDisplay(concMgPerMl * vol);
          els.concVolume.value = vol;
          updateConcDisplay();
        }
        break;
      case 'weight':
        if (haveDose && haveIvRate && haveConc) {
          result = solveForBlank({ doseRate, doseUnit, ivRateMlPerHr: ivRate, concentrationMcgPerMl: concMcgPerMl, solveFor: 'weight' });
          const unit = els.weightUnit.value;
          els.weightInput.value = roundDisplay(unit === 'lbs' ? convertWeight(result, 'kg', 'lbs') : result);
        }
        break;
    }
  } catch (err) {
    console.error('DripEZ calc error:', err.message);
  }

  checkDoseRange();
  updateShowPanel();
}

function checkDoseRange() {
  if (!state.selectedDrug) {
    els.doseWarning.classList.add('hidden');
    return;
  }

  const dose = parseFloat(els.doseInput.value);
  const doseUnit = els.doseUnit.value;

  if (isNaN(dose) || doseUnit !== state.selectedDrug.dose_unit) {
    els.doseWarning.classList.add('hidden');
    return;
  }

  const { dose_min, dose_max } = state.selectedDrug;

  if (dose > dose_max) {
    els.doseWarning.textContent = `⚠ Exceeds max (${dose_max} ${doseUnit})`;
    els.doseWarning.className = 'text-xs mt-1 rounded px-2 py-1 dose-warn-red';
  } else if (dose > dose_max * 0.8) {
    els.doseWarning.textContent = `⚠ Near max (${dose_max} ${doseUnit})`;
    els.doseWarning.className = 'text-xs mt-1 rounded px-2 py-1 dose-warn-amber';
  } else if (dose < dose_min) {
    els.doseWarning.textContent = `⚠ Below min (${dose_min} ${doseUnit})`;
    els.doseWarning.className = 'text-xs mt-1 rounded px-2 py-1 dose-warn-amber';
  } else {
    els.doseWarning.classList.add('hidden');
  }
}

function titrate(direction) {
  if (!state.selectedDrug) return;

  const step = getTitrationStep(state.drugs, state.selectedDrug.drug_name);
  if (!step) return;

  let dose = parseFloat(els.doseInput.value) || 0;
  dose += step * direction;
  dose = Math.max(0, dose);
  els.doseInput.value = roundDisplay(dose);

  markEdited('doseRate');
  recalculate();
}

function toggleShowPanel() {
  state.showPanelOpen = !state.showPanelOpen;
  els.showPanel.classList.toggle('hidden', !state.showPanelOpen);
  els.showToggle.textContent = state.showPanelOpen ? 'Hide work ▲' : 'Show work ▼';
  if (state.showPanelOpen) updateShowPanel();
}

function switchTab(tabName) {
  state.activeTab = tabName;
  els.showTabs.forEach((tab) => {
    const isActive = tab.dataset.tab === tabName;
    tab.classList.toggle('text-accent', isActive);
    tab.classList.toggle('border-accent', isActive);
    tab.classList.toggle('text-gray-400', !isActive);
    tab.classList.toggle('border-transparent', !isActive);
  });
  els.tabBreakdown.classList.toggle('hidden', tabName !== 'breakdown');
  els.tabTitration.classList.toggle('hidden', tabName !== 'titration');
}

function updateShowPanel() {
  if (!state.showPanelOpen) return;

  const weightKg = getWeightKg();
  const doseRate = parseFloat(els.doseInput.value);
  const doseUnit = els.doseUnit.value;
  const concMcgPerMl = getConcentrationMcgPerMl();

  // Breakdown
  if (weightKg > 0 && !isNaN(doseRate) && concMcgPerMl > 0) {
    const steps = getBreakdown({ weightKg, doseRate, doseUnit, concentrationMcgPerMl: concMcgPerMl, solveFor: 'ivRate' });
    els.breakdownContent.textContent = steps.join('\n');
  } else {
    els.breakdownContent.textContent = 'Enter weight, dose, and concentration to see calculation steps.';
  }

  // Titration table
  if (state.selectedDrug && weightKg > 0 && concMcgPerMl > 0) {
    const drug = state.selectedDrug;
    const table = getTitrationTable({
      weightKg,
      doseUnit: drug.dose_unit,
      concentrationMcgPerMl: concMcgPerMl,
      doseMin: drug.dose_min,
      doseMax: drug.dose_max,
      titrationStep: drug.titration_step,
    });

    const currentDose = parseFloat(els.doseInput.value) || 0;
    const interval = drug.titration_interval_min;
    els.titrationBody.innerHTML = table.map((row, i) => {
      const isActive = Math.abs(row.dose - currentDose) < drug.titration_step * 0.01;
      const timeLabel = i === 0 ? '0 min' : `${i * interval} min`;
      return `<tr class="${isActive ? 'titration-active' : ''}">
        <td class="py-1 text-gray-300">${row.dose} ${drug.dose_unit}</td>
        <td class="py-1 text-center text-gray-500">${timeLabel}</td>
        <td class="py-1 text-right text-white">${row.ivRate} mL/hr</td>
      </tr>`;
    }).join('');
  } else {
    els.titrationBody.innerHTML = '<tr><td colspan="3" class="py-2 text-gray-500 text-center">Select a drug to see titration table</td></tr>';
  }
}

function initTheme() {
  const saved = localStorage.getItem('dripez-theme');
  if (saved === 'day') {
    document.body.classList.add('day-mode');
    els.themeToggle.textContent = '☀️';
  }
}

function toggleTheme() {
  const isDay = document.body.classList.toggle('day-mode');
  els.themeToggle.textContent = isDay ? '☀️' : '🌙';
  localStorage.setItem('dripez-theme', isDay ? 'day' : 'night');
}

function roundDisplay(value) {
  if (value === 0) return 0;
  // Show up to 4 significant decimals, but strip trailing zeros
  return parseFloat(value.toFixed(4));
}
