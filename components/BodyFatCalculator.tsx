"use client";
import { useState } from "react";
import { estimateBodyFat } from "@/lib/body-fat";

export default function BodyFatCalculator({ height, onUse }: { height: string; onUse: (fat: string) => void }) {
  const [sex, setSex] = useState("");
  const [neck, setNeck] = useState("");
  const [waist, setWaist] = useState("");
  const [hip, setHip] = useState("");
  const [used, setUsed] = useState(false);
  const result = estimateBodyFat(sex, Number(height), Number(neck), Number(waist), Number(hip));
  const complete = sex && height && neck && waist && (sex !== "female" || hip);
  return <details className="fat-calculator" onChange={() => setUsed(false)}>
    <summary>Calculate body fat <span>Optional</span></summary>
    <div className="fat-calculator-content">
      <p>Enter your own percentage above, or estimate it from tape measurements.</p>
      <label className="field-label">Formula<select value={sex} onChange={e => setSex(e.target.value)}><option value="">Choose a formula</option><option value="male">Male</option><option value="female">Female</option></select></label>
      <small>Using height: {height || "—"} cm from the field above.</small>
      <div className="fat-input-grid">{[{ label: "Neck", value: neck, set: setNeck }, { label: sex === "female" ? "Waist" : "Abdomen", value: waist, set: setWaist }, ...(sex === "female" ? [{ label: "Hips", value: hip, set: setHip }] : [])].map(field => <label className="field-label" key={field.label}>{field.label} (cm)<input type="number" min="1" step="0.1" inputMode="decimal" value={field.value} onChange={e => field.set(e.target.value)} placeholder="cm"/></label>)}</div>
      <details className="fat-help"><summary>How to measure</summary><p>Keep the tape snug without compressing skin. Measure your neck below the voice box. Measure after a relaxed exhale: abdomen at the navel for the male formula; waist at the narrowest point and hips at the widest point for the female formula.</p></details>
      <div className="fat-result" aria-live="polite"><span>Estimated body fat</span><strong>{result === null ? "—" : result + "%"}</strong></div>
      {complete && result === null && <p role="alert">Check the measurements. These values cannot produce a valid estimate.</p>}
      <button type="button" className="primary-submit" disabled={result === null} onClick={() => { if (result !== null) { onUse(result.toFixed(1)); setUsed(true); } }}>{used ? "Applied to Body fat" : "Use this estimate"}</button>
      <small>Adult tape estimate, not a diagnosis. Results depend on measurement accuracy. Review the value, then tap Save data.</small>
      <a href="https://api.army.mil/e2/c/downloads/566092.pdf" target="_blank" rel="noreferrer">Formula reference</a>
    </div>
  </details>;
}
