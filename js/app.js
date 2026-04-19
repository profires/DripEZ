// Entry point — wires all modules together
import { loadDrugsFromUrl } from './drugs.js';
import { init } from './ui.js';

document.addEventListener('DOMContentLoaded', async () => {
  try {
    const drugs = await loadDrugsFromUrl('data/drugs.csv');
    init(drugs);
  } catch (err) {
    console.error('Failed to load drug data:', err);
  }
});
