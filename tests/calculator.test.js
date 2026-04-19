import { describe, it, expect } from 'vitest';
import { solveForBlank, getBreakdown, getTitrationTable } from '../js/calculator.js';

// Core equation: IV Rate (mL/hr) = doseRate (mcg/kg/min) × weight (kg) × 60 / concentration (mcg/mL)
// Example: Norepinephrine 0.1 mcg/kg/min, 70 kg, 4 mg/250 mL (= 16 mcg/mL)
// Rate = 0.1 × 70 × 60 / 16 = 26.25 mL/hr

describe('solveForBlank — solve for IV rate', () => {
  it('calculates IV rate from dose, weight, and concentration', () => {
    const result = solveForBlank({
      weightKg: 70,
      doseRate: 0.1,
      doseUnit: 'mcg/kg/min',
      concentrationMcgPerMl: 16,
      solveFor: 'ivRate',
    });
    expect(result).toBeCloseTo(26.25);
  });

  it('works with different dose units (mcg/min)', () => {
    const result = solveForBlank({
      weightKg: 70,
      doseRate: 7, // 7 mcg/min = 0.1 mcg/kg/min for 70kg
      doseUnit: 'mcg/min',
      concentrationMcgPerMl: 16,
      solveFor: 'ivRate',
    });
    expect(result).toBeCloseTo(26.25);
  });

  it('works with mg/hr dose unit', () => {
    const result = solveForBlank({
      weightKg: 70,
      doseRate: 0.42, // 0.42 mg/hr = 7 mcg/min
      doseUnit: 'mg/hr',
      concentrationMcgPerMl: 16,
      solveFor: 'ivRate',
    });
    expect(result).toBeCloseTo(26.25);
  });
});

describe('solveForBlank — solve for dose rate', () => {
  it('calculates dose rate from IV rate, weight, and concentration', () => {
    const result = solveForBlank({
      weightKg: 70,
      ivRateMlPerHr: 26.25,
      concentrationMcgPerMl: 16,
      doseUnit: 'mcg/kg/min',
      solveFor: 'doseRate',
    });
    expect(result).toBeCloseTo(0.1);
  });

  it('returns dose in mcg/min when requested', () => {
    const result = solveForBlank({
      weightKg: 70,
      ivRateMlPerHr: 26.25,
      concentrationMcgPerMl: 16,
      doseUnit: 'mcg/min',
      solveFor: 'doseRate',
    });
    expect(result).toBeCloseTo(7);
  });
});

describe('solveForBlank — solve for concentration', () => {
  it('calculates concentration from dose, weight, and IV rate', () => {
    const result = solveForBlank({
      weightKg: 70,
      doseRate: 0.1,
      doseUnit: 'mcg/kg/min',
      ivRateMlPerHr: 26.25,
      solveFor: 'concentration',
    });
    expect(result).toBeCloseTo(16);
  });
});

describe('solveForBlank — solve for weight', () => {
  it('calculates weight from dose, IV rate, and concentration', () => {
    const result = solveForBlank({
      doseRate: 0.1,
      doseUnit: 'mcg/kg/min',
      ivRateMlPerHr: 26.25,
      concentrationMcgPerMl: 16,
      solveFor: 'weight',
    });
    expect(result).toBeCloseTo(70);
  });
});

describe('solveForBlank — edge cases', () => {
  it('returns Infinity for zero concentration when solving IV rate', () => {
    const result = solveForBlank({
      weightKg: 70,
      doseRate: 0.1,
      doseUnit: 'mcg/kg/min',
      concentrationMcgPerMl: 0,
      solveFor: 'ivRate',
    });
    expect(result).toBe(Infinity);
  });

  it('returns 0 for zero dose when solving IV rate', () => {
    const result = solveForBlank({
      weightKg: 70,
      doseRate: 0,
      doseUnit: 'mcg/kg/min',
      concentrationMcgPerMl: 16,
      solveFor: 'ivRate',
    });
    expect(result).toBe(0);
  });

  it('handles very small dose values', () => {
    const result = solveForBlank({
      weightKg: 70,
      doseRate: 0.001,
      doseUnit: 'mcg/kg/min',
      concentrationMcgPerMl: 16,
      solveFor: 'ivRate',
    });
    expect(result).toBeCloseTo(0.2625);
  });

  it('handles very large weight', () => {
    const result = solveForBlank({
      weightKg: 200,
      doseRate: 0.1,
      doseUnit: 'mcg/kg/min',
      concentrationMcgPerMl: 16,
      solveFor: 'ivRate',
    });
    expect(result).toBeCloseTo(75);
  });
});

describe('getBreakdown', () => {
  it('returns step-by-step calculation for IV rate', () => {
    const steps = getBreakdown({
      weightKg: 70,
      doseRate: 0.1,
      doseUnit: 'mcg/kg/min',
      concentrationMcgPerMl: 16,
      solveFor: 'ivRate',
    });
    expect(steps).toBeInstanceOf(Array);
    expect(steps.length).toBeGreaterThan(0);
    // Each step should be a string describing a calculation
    steps.forEach((step) => expect(typeof step).toBe('string'));
    // Should contain the final answer
    expect(steps[steps.length - 1]).toContain('26.25');
  });

  it('includes unit conversion steps when dose is mcg/kg/min', () => {
    const steps = getBreakdown({
      weightKg: 70,
      doseRate: 0.1,
      doseUnit: 'mcg/kg/min',
      concentrationMcgPerMl: 16,
      solveFor: 'ivRate',
    });
    // Should show weight multiplication step
    expect(steps.some((s) => s.includes('70'))).toBe(true);
    expect(steps.some((s) => s.includes('60'))).toBe(true);
  });
});

describe('getTitrationTable', () => {
  it('generates rows from dose_min to dose_max by step', () => {
    const table = getTitrationTable({
      weightKg: 70,
      doseUnit: 'mcg/kg/min',
      concentrationMcgPerMl: 16,
      doseMin: 0.1,
      doseMax: 0.5,
      titrationStep: 0.1,
    });
    expect(table).toBeInstanceOf(Array);
    expect(table.length).toBe(5); // 0.1, 0.2, 0.3, 0.4, 0.5
    expect(table[0].dose).toBeCloseTo(0.1);
    expect(table[0].ivRate).toBeCloseTo(26.25);
    expect(table[4].dose).toBeCloseTo(0.5);
    expect(table[4].ivRate).toBeCloseTo(131.25);
  });

  it('each row has dose and ivRate', () => {
    const table = getTitrationTable({
      weightKg: 70,
      doseUnit: 'mcg/kg/min',
      concentrationMcgPerMl: 16,
      doseMin: 0.02,
      doseMax: 0.1,
      titrationStep: 0.02,
    });
    table.forEach((row) => {
      expect(row).toHaveProperty('dose');
      expect(row).toHaveProperty('ivRate');
      expect(typeof row.dose).toBe('number');
      expect(typeof row.ivRate).toBe('number');
    });
  });

  it('handles single-step range', () => {
    const table = getTitrationTable({
      weightKg: 70,
      doseUnit: 'mcg/kg/min',
      concentrationMcgPerMl: 16,
      doseMin: 0.1,
      doseMax: 0.1,
      titrationStep: 0.1,
    });
    expect(table.length).toBe(1);
    expect(table[0].dose).toBeCloseTo(0.1);
  });
});
