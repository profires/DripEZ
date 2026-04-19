// Unit conversion functions for IV drip rate calculations
// All conversions use explicit factor maps for clarity and auditability

const KG_TO_LBS = 2.20462;

export function convertWeight(value, fromUnit, toUnit) {
  if (fromUnit === toUnit) return value;
  if (fromUnit === 'kg' && toUnit === 'lbs') return value * KG_TO_LBS;
  if (fromUnit === 'lbs' && toUnit === 'kg') return value / KG_TO_LBS;
  throw new Error(`Unknown weight conversion: ${fromUnit} → ${toUnit}`);
}

// Dose rate conversions
// Base intermediate: mcg/min (weight-independent where possible)
export function convertDoseRate(value, fromUnit, toUnit, weightKg) {
  if (fromUnit === toUnit) return value;

  // Convert to mcg/min first
  const mcgPerMin = toMcgPerMin(value, fromUnit, weightKg);
  // Convert from mcg/min to target
  return fromMcgPerMin(mcgPerMin, toUnit, weightKg);
}

function toMcgPerMin(value, unit, weightKg) {
  switch (unit) {
    case 'mcg/min': return value;
    case 'mcg/kg/min': return value * weightKg;
    case 'mg/hr': return (value * 1000) / 60;
    case 'mg/min': return value * 1000;
    case 'mcg/hr': return value / 60;
    case 'mcg/kg/hr': return (value * weightKg) / 60;
    case 'mg/kg/hr': return (value * weightKg * 1000) / 60;
    case 'units/min': return value; // treat units as mcg for math (1:1 passthrough)
    case 'units/kg/hr': return (value * weightKg) / 60;
    default: throw new Error(`Unknown dose unit: ${unit}`);
  }
}

function fromMcgPerMin(mcgPerMin, unit, weightKg) {
  switch (unit) {
    case 'mcg/min': return mcgPerMin;
    case 'mcg/kg/min': return mcgPerMin / weightKg;
    case 'mg/hr': return (mcgPerMin * 60) / 1000;
    case 'mg/min': return mcgPerMin / 1000;
    case 'mcg/hr': return mcgPerMin * 60;
    case 'mcg/kg/hr': return (mcgPerMin * 60) / weightKg;
    case 'mg/kg/hr': return (mcgPerMin * 60) / (weightKg * 1000);
    case 'units/min': return mcgPerMin;
    case 'units/kg/hr': return (mcgPerMin * 60) / weightKg;
    default: throw new Error(`Unknown dose unit: ${unit}`);
  }
}

// Concentration conversions
export function convertConcentration(value, fromUnit, toUnit) {
  if (fromUnit === toUnit) return value;
  if (fromUnit === 'mg/mL' && toUnit === 'mcg/mL') return value * 1000;
  if (fromUnit === 'mcg/mL' && toUnit === 'mg/mL') return value / 1000;
  throw new Error(`Unknown concentration conversion: ${fromUnit} → ${toUnit}`);
}

// Normalize dose to mcg/kg/min for the core equation
export function normalizeDoseToMcgPerKgPerMin(value, unit, weightKg) {
  return convertDoseRate(value, unit, 'mcg/kg/min', weightKg);
}

// Normalize concentration to mcg/mL for the core equation
export function normalizeConcentrationToMcgPerMl(value, unit) {
  return convertConcentration(value, unit, 'mcg/mL');
}
