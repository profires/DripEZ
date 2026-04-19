// Pure math for IV drip rate calculations
// Core equation: IV Rate (mL/hr) = doseRate (mcg/kg/min) × weight (kg) × 60 / concentration (mcg/mL)

import { normalizeDoseToMcgPerKgPerMin, convertDoseRate } from './units.js';

/**
 * Solve for a missing variable in the drip rate equation.
 *
 * @param {Object} params
 * @param {number} [params.weightKg]
 * @param {number} [params.doseRate] - in doseUnit
 * @param {string} params.doseUnit - 'mcg/kg/min' | 'mcg/min' | 'mg/hr'
 * @param {number} [params.concentrationMcgPerMl]
 * @param {number} [params.ivRateMlPerHr]
 * @param {'ivRate'|'doseRate'|'concentration'|'weight'} params.solveFor
 * @returns {number}
 */
export function solveForBlank(params) {
  const { doseUnit, solveFor } = params;

  switch (solveFor) {
    case 'ivRate': {
      const { weightKg, doseRate, concentrationMcgPerMl } = params;
      const doseMcgKgMin = normalizeDoseToMcgPerKgPerMin(doseRate, doseUnit, weightKg);
      return (doseMcgKgMin * weightKg * 60) / concentrationMcgPerMl;
    }

    case 'doseRate': {
      const { weightKg, ivRateMlPerHr, concentrationMcgPerMl } = params;
      // Solve: dose (mcg/kg/min) = ivRate * concentration / (weight * 60)
      const doseMcgKgMin = (ivRateMlPerHr * concentrationMcgPerMl) / (weightKg * 60);
      return convertDoseRate(doseMcgKgMin, 'mcg/kg/min', doseUnit, weightKg);
    }

    case 'concentration': {
      const { weightKg, doseRate, ivRateMlPerHr } = params;
      const doseMcgKgMin = normalizeDoseToMcgPerKgPerMin(doseRate, doseUnit, weightKg);
      // Solve: conc (mcg/mL) = dose * weight * 60 / ivRate
      return (doseMcgKgMin * weightKg * 60) / ivRateMlPerHr;
    }

    case 'weight': {
      const { doseRate, ivRateMlPerHr, concentrationMcgPerMl } = params;
      // For mcg/kg/min: ivRate = dose * weight * 60 / conc
      // weight = ivRate * conc / (dose * 60)
      // This only works directly for mcg/kg/min
      if (doseUnit === 'mcg/kg/min') {
        return (ivRateMlPerHr * concentrationMcgPerMl) / (doseRate * 60);
      }
      // For non-weight-based units, weight doesn't factor into the equation the same way
      // mcg/min: ivRate = dose * 60 / conc → weight-independent
      throw new Error('Cannot solve for weight with non-weight-based dose unit');
    }

    default:
      throw new Error(`Unknown solveFor: ${solveFor}`);
  }
}

/**
 * Generate step-by-step calculation breakdown.
 * Returns array of human-readable step strings.
 */
export function getBreakdown(params) {
  const { weightKg, doseRate, doseUnit, concentrationMcgPerMl, solveFor } = params;
  const steps = [];

  if (solveFor === 'ivRate') {
    // Step 1: normalize dose to mcg/min
    if (doseUnit === 'mcg/kg/min') {
      const mcgPerMin = doseRate * weightKg;
      steps.push(`Dose: ${doseRate} mcg/kg/min × ${weightKg} kg = ${round(mcgPerMin)} mcg/min`);

      // Step 2: per hour
      const mcgPerHr = mcgPerMin * 60;
      steps.push(`Per hour: ${round(mcgPerMin)} mcg/min × 60 min = ${round(mcgPerHr)} mcg/hr`);

      // Step 3: concentration
      const concMgPerMl = concentrationMcgPerMl / 1000;
      steps.push(`Concentration: ${round(concentrationMcgPerMl)} mcg/mL = ${round(concMgPerMl)} mg/mL`);

      // Step 4: final rate
      const ivRate = mcgPerHr / concentrationMcgPerMl;
      steps.push(`Rate: ${round(mcgPerHr)} mcg/hr ÷ ${round(concentrationMcgPerMl)} mcg/mL = ${round(ivRate)} mL/hr`);
    } else if (doseUnit === 'mcg/min') {
      const mcgPerHr = doseRate * 60;
      steps.push(`Dose: ${doseRate} mcg/min × 60 min = ${round(mcgPerHr)} mcg/hr`);
      const ivRate = mcgPerHr / concentrationMcgPerMl;
      steps.push(`Rate: ${round(mcgPerHr)} mcg/hr ÷ ${round(concentrationMcgPerMl)} mcg/mL = ${round(ivRate)} mL/hr`);
    } else if (doseUnit === 'mg/hr') {
      const mcgPerHr = doseRate * 1000;
      steps.push(`Dose: ${doseRate} mg/hr = ${round(mcgPerHr)} mcg/hr`);
      const ivRate = mcgPerHr / concentrationMcgPerMl;
      steps.push(`Rate: ${round(mcgPerHr)} mcg/hr ÷ ${round(concentrationMcgPerMl)} mcg/mL = ${round(ivRate)} mL/hr`);
    }
  }

  return steps;
}

/**
 * Generate titration table from doseMin to doseMax by titrationStep.
 * Each row: { dose, ivRate }
 */
export function getTitrationTable(params) {
  const { weightKg, doseUnit, concentrationMcgPerMl, doseMin, doseMax, titrationStep } = params;
  const rows = [];

  // Use epsilon-safe comparison for floating point
  for (let dose = doseMin; dose <= doseMax + titrationStep * 0.001; dose += titrationStep) {
    const clampedDose = Math.min(dose, doseMax);
    const ivRate = solveForBlank({
      weightKg,
      doseRate: clampedDose,
      doseUnit,
      concentrationMcgPerMl,
      solveFor: 'ivRate',
    });
    rows.push({ dose: round(clampedDose), ivRate: round(ivRate) });
    if (clampedDose >= doseMax) break;
  }

  return rows;
}

function round(value, decimals = 4) {
  return Math.round(value * 10 ** decimals) / 10 ** decimals;
}
