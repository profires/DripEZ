# LLM Prompt: Generate IV Drug CSV Data

Use this prompt with an LLM that has web search capability (e.g., Claude with search, ChatGPT with browsing) to generate or expand the drug CSV for DripEZ.

---

## Prompt

You are a clinical pharmacology research assistant. Your task is to produce a CSV file of IV continuous infusion drugs for use in an ICU drip rate calculator.

### Instructions

1. **Search** reputable pharmacology and drug reference sources for the following information:
   - Lexicomp / UpToDate IV drug monographs
   - FDA-approved prescribing information (package inserts)
   - Published ICU infusion guidelines (SCCM, AHA, ASA)
   - Institutional formulary references (common ICU concentrations)

2. **Output** a CSV with exactly these columns (header row required):
   ```
   drug_name,concentration_mg,volume_mL,dose_min,dose_max,dose_unit,titration_step
   ```

3. **Column definitions:**
   - `drug_name` — Generic drug name, capitalized (e.g., "Norepinephrine")
   - `concentration_mg` — Total drug amount in mg in the prepared bag/syringe
   - `volume_mL` — Total diluent volume in mL
   - `dose_min` — Lower end of typical adult dose range
   - `dose_max` — Upper end of typical adult dose range
   - `dose_unit` — Unit for dose_min/dose_max. Use one of: `mcg/kg/min`, `mcg/min`, `mg/hr`, `mg/min`, `units/min`, `units/kg/hr`, `mcg/kg/hr`, `mg/kg/hr`, `mcg/hr`
   - `titration_step` — Common titration increment in the same unit as dose_unit

4. **Drug categories to include:**
   - Vasopressors (Norepinephrine, Epinephrine, Vasopressin, Phenylephrine, Dopamine)
   - Inotropes (Dobutamine, Milrinone)
   - Sedatives (Propofol, Midazolam, Dexmedetomidine, Ketamine)
   - Analgesics (Fentanyl, Morphine, Hydromorphone, Remifentanil)
   - Antiarrhythmics (Amiodarone, Lidocaine, Diltiazem, Esmolol)
   - Vasodilators (Nitroglycerin, Nitroprusside, Nicardipine, Clevidipine)
   - Anticoagulants (Heparin, Bivalirudin, Argatroban)
   - Insulin (Regular insulin drip)
   - Neuromuscular blockers (Cisatracurium, Rocuronium infusion)
   - Other (Desmopressin, Octreotide, Pantoprazole drip)

5. **Important guidelines:**
   - Use the **most common standard concentration** used in adult ICU practice
   - Dose ranges should reflect **typical adult ranges** — not pediatric or neonatal
   - For weight-based dosing, use `mcg/kg/min` or similar weight-based units
   - For fixed-dose drugs, use `mcg/min`, `mg/hr`, `mg/min`, or `units/min`
   - Titration step should be a **clinically common** increment
   - If a drug has multiple common concentrations, use the most standard one
   - Include only **continuous infusion** drugs — not intermittent or bolus-only drugs

6. **Caveats to note:**
   - Add a comment at the top of the CSV: `# VERIFY AGAINST YOUR INSTITUTION'S FORMULARY — concentrations and dose ranges vary by facility`
   - Dose ranges are general guidelines — actual ranges depend on clinical context
   - Some drugs (e.g., Vasopressin) use non-standard units — ensure `dose_unit` matches

### Output Format

Output ONLY the CSV content (with the comment line), no explanation or markdown formatting.

---

## Usage

1. Copy the prompt above into an LLM with search/browsing capability
2. Review the generated CSV for accuracy against your institution's protocols
3. Save as `data/drugs.csv` (replacing or appending to the existing file)
4. Test by loading DripEZ in a browser and verifying drug selections work
