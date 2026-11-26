type ArtworkFamily = "strength" | "bodybuilding" | "hypertrophy" | "custom";

type ArtworkPreset = {
  family: ArtworkFamily;
  accent: string;
  mark: string;
  variant: number;
};

const presets: Record<string, ArtworkPreset> = {
  "SBD Beginner Base": { family: "strength", accent: "#c2f04d", mark: "SBD", variant: 0 },
  "SBD Frequency Plan": { family: "strength", accent: "#8fe3cd", mark: "4×", variant: 1 },
  "Linear Strength Builder": { family: "strength", accent: "#f2c47e", mark: "+", variant: 2 },
  "Upper / Lower Bodybuilding": { family: "bodybuilding", accent: "#a8dbfb", mark: "U/L", variant: 0 },
  "Drop 5 Mass Split": { family: "bodybuilding", accent: "#f3a6a0", mark: "D5", variant: 1 },
  "Classic 4-Day Body-Part Split": { family: "bodybuilding", accent: "#d3b5fa", mark: "4D", variant: 2 },
  "Full Body Hypertrophy Starter": { family: "hypertrophy", accent: "#c2f04d", mark: "FB", variant: 0 },
  "Upper / Lower Hypertrophy": { family: "hypertrophy", accent: "#8fe3cd", mark: "U/L", variant: 1 },
  "Novice Hypertrophy Builder": { family: "hypertrophy", accent: "#f2c47e", mark: "UP", variant: 2 },
};

export default function ProgramArtwork({ name, className = "" }: { name: string; className?: string }) {
  const { family, accent, mark, variant } = presets[name] ?? { family: "custom", accent: "#c2f04d", mark: "GO", variant: 0 };
  const line = "#dce7d5";

  return (
    <svg className={className} viewBox="0 0 120 120" role="img" aria-label={`${name} artwork`} xmlns="http://www.w3.org/2000/svg">
      <rect x="2" y="2" width="116" height="116" rx="23" fill="#202820" stroke="#3a473b" strokeWidth="2" />
      <circle cx="63" cy="61" r="42" fill="#293629" />
      <path d="M18 94h84" stroke="#526450" strokeWidth="2" strokeLinecap="round" />
      {family === "strength" && <g strokeLinecap="round" strokeLinejoin="round">
        <path d="M28 31v54m64-54v54M27 31h66" stroke="#536a51" strokeWidth="3" />
        <path d={`M23 ${variant === 1 ? 49 : variant === 2 ? 57 : 53}h74`} stroke={line} strokeWidth="5" />
        <rect x="27" y={variant === 1 ? 40 : variant === 2 ? 48 : 44} width="7" height="19" rx="2" fill={accent} />
        <rect x="35" y={variant === 1 ? 43 : variant === 2 ? 51 : 47} width="4" height="13" rx="1" fill={accent} opacity=".75" />
        <rect x="81" y={variant === 1 ? 43 : variant === 2 ? 51 : 47} width="4" height="13" rx="1" fill={accent} opacity=".75" />
        <rect x="86" y={variant === 1 ? 40 : variant === 2 ? 48 : 44} width="7" height="19" rx="2" fill={accent} />
        {variant === 2 && <path d="M47 75h9v-8h9v-8h9" fill="none" stroke={accent} strokeWidth="4" />}
        {variant === 1 && <path d="M43 75h8m9 0h8m9 0h5" stroke={accent} strokeWidth="4" />}
        {variant === 0 && <path d="M48 74l10 7 14-17" fill="none" stroke={accent} strokeWidth="4" />}
      </g>}
      {family === "bodybuilding" && <g strokeLinecap="round" strokeLinejoin="round">
        <circle cx="60" cy="35" r="9" fill={line} />
        <path d="M44 49q16-8 32 0l8 16-9 5-5-10-2 19H52l-2-19-5 10-9-5z" fill="#71856c" stroke={line} strokeWidth="2" />
        <path d="M53 78l-4 13m18-13 4 13" stroke={line} strokeWidth="5" />
        {variant === 0 && <><path d="M45 50l-8 15 9 5 5-10m24-10 9 15-9 5-5-10" fill="none" stroke={accent} strokeWidth="5" /><path d="M51 78h18" stroke={accent} strokeWidth="5" /></>}
        {variant === 1 && <><path d="M42 69h36m-30 7h24m-20 7h16" stroke={accent} strokeWidth="4" /><circle cx="82" cy="36" r="6" fill={accent} /></>}
        {variant === 2 && <><path d="M60 49v30m-16-15h32" stroke={accent} strokeWidth="3" /><circle cx="44" cy="55" r="4" fill={accent} /><circle cx="76" cy="55" r="4" fill={accent} /><circle cx="52" cy="80" r="4" fill={accent} /><circle cx="68" cy="80" r="4" fill={accent} /></>}
      </g>}
      {family === "hypertrophy" && <g strokeLinecap="round" strokeLinejoin="round">
        <path d="M25 69h70" stroke={line} strokeWidth="5" />
        <rect x="30" y="57" width="8" height="24" rx="2" fill={accent} />
        <rect x="39" y="61" width="5" height="16" rx="1" fill={accent} opacity=".7" />
        <rect x="76" y="61" width="5" height="16" rx="1" fill={accent} opacity=".7" />
        <rect x="82" y="57" width="8" height="24" rx="2" fill={accent} />
        {variant === 0 && <path d="M49 43l8-9 8 9 8-9" fill="none" stroke={accent} strokeWidth="4" />}
        {variant === 1 && <path d="M52 35v16m16-16v16m-16-8h16" stroke={accent} strokeWidth="4" />}
        {variant === 2 && <path d="M48 48l9-8 7 5 10-12m-9 0h9v9" fill="none" stroke={accent} strokeWidth="4" />}
      </g>}
      {family === "custom" && <g stroke={accent} strokeLinecap="round" strokeLinejoin="round"><path d="M31 61h58" strokeWidth="5" /><rect x="27" y="49" width="8" height="24" rx="2" fill={accent} /><rect x="85" y="49" width="8" height="24" rx="2" fill={accent} /><path d="M60 34v12m-6-6h12" strokeWidth="4" /></g>}
      <rect x="40" y="93" width="40" height="16" rx="8" fill="#131a14" />
      <text x="60" y="104" textAnchor="middle" fill={accent} fontFamily="Arial, sans-serif" fontSize="9" fontWeight="800" letterSpacing="1">{mark}</text>
    </svg>
  );
}
