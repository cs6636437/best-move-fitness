// Circumference equations, with inputs converted from centimetres to inches.
// Reference: https://api.army.mil/e2/c/downloads/566092.pdf
export function estimateBodyFat(sex: string, height: number, neck: number, waist: number, hip = 0): number | null {
  if (!["male", "female"].includes(sex) || [height, neck, waist, ...(sex === "female" ? [hip] : [])].some(n => !Number.isFinite(n) || n <= 0)) return null;
  const circumference = sex === "male" ? waist - neck : waist + hip - neck;
  if (circumference <= 0) return null;
  const result = sex === "male"
    ? 86.010 * Math.log10(circumference / 2.54) - 70.041 * Math.log10(height / 2.54) + 36.76
    : 163.205 * Math.log10(circumference / 2.54) - 97.684 * Math.log10(height / 2.54) - 78.387;
  return Number.isFinite(result) && result > 0 && result < 100 ? Math.round(result * 10) / 10 : null;
}
