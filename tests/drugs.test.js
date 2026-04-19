import { describe, it, expect } from 'vitest';
import { parseCsv, getDrugByName, getDoseRange, getTitrationStep } from '../js/drugs.js';

const SAMPLE_CSV = `drug_name,concentration_mg,volume_mL,dose_min,dose_max,dose_unit,titration_step,titration_interval_min
Norepinephrine,4,250,0.01,0.5,mcg/kg/min,0.02,5
Dopamine,400,250,2,20,mcg/kg/min,2,10
Propofol,1000,100,5,80,mcg/kg/min,5,10`;

describe('parseCsv', () => {
  it('parses CSV string into array of drug objects', () => {
    const drugs = parseCsv(SAMPLE_CSV);
    expect(drugs).toBeInstanceOf(Array);
    expect(drugs.length).toBe(3);
  });

  it('parses drug fields correctly', () => {
    const drugs = parseCsv(SAMPLE_CSV);
    const norepi = drugs[0];
    expect(norepi.drug_name).toBe('Norepinephrine');
    expect(norepi.concentration_mg).toBe(4);
    expect(norepi.volume_mL).toBe(250);
    expect(norepi.dose_min).toBe(0.01);
    expect(norepi.dose_max).toBe(0.5);
    expect(norepi.dose_unit).toBe('mcg/kg/min');
    expect(norepi.titration_step).toBe(0.02);
  });

  it('converts numeric fields to numbers', () => {
    const drugs = parseCsv(SAMPLE_CSV);
    expect(typeof drugs[0].concentration_mg).toBe('number');
    expect(typeof drugs[0].volume_mL).toBe('number');
    expect(typeof drugs[0].dose_min).toBe('number');
    expect(typeof drugs[0].dose_max).toBe('number');
    expect(typeof drugs[0].titration_step).toBe('number');
  });

  it('handles trailing newlines', () => {
    const csv = SAMPLE_CSV + '\n\n';
    const drugs = parseCsv(csv);
    expect(drugs.length).toBe(3);
  });

  it('trims whitespace from fields', () => {
    const csv = `drug_name,concentration_mg,volume_mL,dose_min,dose_max,dose_unit,titration_step
 Norepinephrine , 4 , 250 , 0.01 , 0.5 , mcg/kg/min , 0.02`;
    const drugs = parseCsv(csv);
    expect(drugs[0].drug_name).toBe('Norepinephrine');
    expect(drugs[0].concentration_mg).toBe(4);
  });

  it('returns empty array for empty input', () => {
    expect(parseCsv('')).toEqual([]);
    expect(parseCsv('drug_name,concentration_mg,volume_mL,dose_min,dose_max,dose_unit,titration_step')).toEqual([]);
  });
});

describe('getDrugByName', () => {
  it('finds a drug by name (case-insensitive)', () => {
    const drugs = parseCsv(SAMPLE_CSV);
    const drug = getDrugByName(drugs, 'norepinephrine');
    expect(drug).toBeDefined();
    expect(drug.drug_name).toBe('Norepinephrine');
  });

  it('returns undefined for unknown drug', () => {
    const drugs = parseCsv(SAMPLE_CSV);
    expect(getDrugByName(drugs, 'Aspirin')).toBeUndefined();
  });
});

describe('getDoseRange', () => {
  it('returns min and max for a drug', () => {
    const drugs = parseCsv(SAMPLE_CSV);
    const range = getDoseRange(drugs, 'Dopamine');
    expect(range.min).toBe(2);
    expect(range.max).toBe(20);
    expect(range.unit).toBe('mcg/kg/min');
  });
});

describe('getTitrationStep', () => {
  it('returns titration step for a drug', () => {
    const drugs = parseCsv(SAMPLE_CSV);
    expect(getTitrationStep(drugs, 'Norepinephrine')).toBe(0.02);
    expect(getTitrationStep(drugs, 'Propofol')).toBe(5);
  });
});

describe('titration_interval_min', () => {
  it('parses titration interval as a number', () => {
    const drugs = parseCsv(SAMPLE_CSV);
    expect(drugs[0].titration_interval_min).toBe(5);
    expect(drugs[1].titration_interval_min).toBe(10);
  });

  it('is accessible via getDrugByName', () => {
    const drugs = parseCsv(SAMPLE_CSV);
    const drug = getDrugByName(drugs, 'Norepinephrine');
    expect(drug.titration_interval_min).toBe(5);
  });
});
