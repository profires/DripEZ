import { describe, it, expect } from 'vitest';
import {
  convertWeight,
  convertDoseRate,
  convertConcentration,
  normalizeDoseToMcgPerKgPerMin,
  normalizeConcentrationToMcgPerMl,
} from '../js/units.js';

describe('convertWeight', () => {
  it('converts kg to lbs', () => {
    expect(convertWeight(70, 'kg', 'lbs')).toBeCloseTo(154.324, 1);
  });

  it('converts lbs to kg', () => {
    expect(convertWeight(154.324, 'lbs', 'kg')).toBeCloseTo(70, 1);
  });

  it('returns same value for same unit', () => {
    expect(convertWeight(70, 'kg', 'kg')).toBe(70);
  });

  it('round-trips kg → lbs → kg', () => {
    const original = 85;
    const lbs = convertWeight(original, 'kg', 'lbs');
    const back = convertWeight(lbs, 'lbs', 'kg');
    expect(back).toBeCloseTo(original, 5);
  });
});

describe('convertDoseRate', () => {
  it('converts mcg/kg/min to mcg/min with weight', () => {
    expect(convertDoseRate(0.1, 'mcg/kg/min', 'mcg/min', 70)).toBeCloseTo(7);
  });

  it('converts mcg/min to mcg/kg/min with weight', () => {
    expect(convertDoseRate(7, 'mcg/min', 'mcg/kg/min', 70)).toBeCloseTo(0.1);
  });

  it('converts mcg/kg/min to mg/hr with weight', () => {
    // 0.1 mcg/kg/min * 70 kg * 60 min / 1000 = 0.42 mg/hr
    expect(convertDoseRate(0.1, 'mcg/kg/min', 'mg/hr', 70)).toBeCloseTo(0.42);
  });

  it('converts mg/hr to mcg/kg/min with weight', () => {
    expect(convertDoseRate(0.42, 'mg/hr', 'mcg/kg/min', 70)).toBeCloseTo(0.1);
  });

  it('converts mcg/min to mg/hr', () => {
    // 7 mcg/min * 60 / 1000 = 0.42 mg/hr
    expect(convertDoseRate(7, 'mcg/min', 'mg/hr')).toBeCloseTo(0.42);
  });

  it('converts mg/hr to mcg/min', () => {
    expect(convertDoseRate(0.42, 'mg/hr', 'mcg/min')).toBeCloseTo(7);
  });

  it('returns same value for same unit', () => {
    expect(convertDoseRate(5, 'mcg/min', 'mcg/min')).toBe(5);
  });

  it('round-trips mcg/kg/min → mg/hr → mcg/kg/min', () => {
    const original = 0.15;
    const mgHr = convertDoseRate(original, 'mcg/kg/min', 'mg/hr', 80);
    const back = convertDoseRate(mgHr, 'mg/hr', 'mcg/kg/min', 80);
    expect(back).toBeCloseTo(original, 5);
  });

  it('converts mg/min to mcg/min', () => {
    expect(convertDoseRate(1, 'mg/min', 'mcg/min')).toBeCloseTo(1000);
  });

  it('converts mcg/min to mg/min', () => {
    expect(convertDoseRate(1000, 'mcg/min', 'mg/min')).toBeCloseTo(1);
  });

  it('converts units/min passthrough', () => {
    // units/min maps 1:1 to mcg/min for rate math
    expect(convertDoseRate(0.04, 'units/min', 'units/min')).toBe(0.04);
  });

  it('converts mcg/kg/hr to mcg/min with weight', () => {
    // 1 mcg/kg/hr * 70 kg / 60 min = 1.1667 mcg/min
    expect(convertDoseRate(1, 'mcg/kg/hr', 'mcg/min', 70)).toBeCloseTo(1.1667, 3);
  });

  it('converts mg/kg/hr to mcg/kg/min', () => {
    // 0.1 mg/kg/hr → 100 mcg/kg/hr → 100/60 mcg/kg/min ≈ 1.6667
    expect(convertDoseRate(0.1, 'mg/kg/hr', 'mcg/kg/min', 70)).toBeCloseTo(1.6667, 3);
  });

  it('round-trips units/kg/hr → mcg/min → units/kg/hr', () => {
    const original = 15;
    const mcgMin = convertDoseRate(original, 'units/kg/hr', 'mcg/min', 70);
    const back = convertDoseRate(mcgMin, 'mcg/min', 'units/kg/hr', 70);
    expect(back).toBeCloseTo(original, 5);
  });
});

describe('convertConcentration', () => {
  it('converts mg/mL to mcg/mL', () => {
    expect(convertConcentration(0.016, 'mg/mL', 'mcg/mL')).toBeCloseTo(16);
  });

  it('converts mcg/mL to mg/mL', () => {
    expect(convertConcentration(16, 'mcg/mL', 'mg/mL')).toBeCloseTo(0.016);
  });

  it('returns same value for same unit', () => {
    expect(convertConcentration(10, 'mg/mL', 'mg/mL')).toBe(10);
  });

  it('round-trips mg/mL → mcg/mL → mg/mL', () => {
    const original = 0.5;
    const mcg = convertConcentration(original, 'mg/mL', 'mcg/mL');
    const back = convertConcentration(mcg, 'mcg/mL', 'mg/mL');
    expect(back).toBeCloseTo(original, 5);
  });
});

describe('normalizeDoseToMcgPerKgPerMin', () => {
  it('passes through mcg/kg/min unchanged', () => {
    expect(normalizeDoseToMcgPerKgPerMin(0.1, 'mcg/kg/min', 70)).toBeCloseTo(0.1);
  });

  it('normalizes mcg/min using weight', () => {
    expect(normalizeDoseToMcgPerKgPerMin(7, 'mcg/min', 70)).toBeCloseTo(0.1);
  });

  it('normalizes mg/hr using weight', () => {
    // 0.42 mg/hr → 420 mcg/hr → 7 mcg/min → 0.1 mcg/kg/min (70kg)
    expect(normalizeDoseToMcgPerKgPerMin(0.42, 'mg/hr', 70)).toBeCloseTo(0.1);
  });
});

describe('normalizeConcentrationToMcgPerMl', () => {
  it('passes through mcg/mL unchanged', () => {
    expect(normalizeConcentrationToMcgPerMl(16, 'mcg/mL')).toBeCloseTo(16);
  });

  it('normalizes mg/mL to mcg/mL', () => {
    expect(normalizeConcentrationToMcgPerMl(0.016, 'mg/mL')).toBeCloseTo(16);
  });
});
