// CSV parser and drug data accessor functions

const NUMERIC_FIELDS = ['concentration_mg', 'volume_mL', 'dose_min', 'dose_max', 'titration_step', 'titration_interval_min'];

export function parseCsv(csvString) {
  const lines = csvString.trim().split('\n').filter((line) => line.trim());
  if (lines.length <= 1) return [];

  const headers = lines[0].split(',').map((h) => h.trim());

  return lines.slice(1).map((line) => {
    const values = line.split(',').map((v) => v.trim());
    const drug = {};
    headers.forEach((header, i) => {
      const raw = values[i] || '';
      drug[header] = NUMERIC_FIELDS.includes(header) ? Number(raw) : raw;
    });
    return drug;
  });
}

export function getDrugByName(drugs, name) {
  return drugs.find((d) => d.drug_name.toLowerCase() === name.toLowerCase());
}

export function getDoseRange(drugs, name) {
  const drug = getDrugByName(drugs, name);
  if (!drug) return null;
  return { min: drug.dose_min, max: drug.dose_max, unit: drug.dose_unit };
}

export function getTitrationStep(drugs, name) {
  const drug = getDrugByName(drugs, name);
  return drug ? drug.titration_step : null;
}

export async function loadDrugsFromUrl(url) {
  const response = await fetch(url);
  const text = await response.text();
  return parseCsv(text);
}
