"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import Image from "next/image";
import ProgramArtwork from "@/components/ProgramArtwork";
import ProfileIdentity from "@/components/ProfileIdentity";
import BodyFatCalculator from "@/components/BodyFatCalculator";
import { Activity, ArrowLeft, ArrowRight, BarChart3, Beef, Check, ChevronRight, CircleUserRound, Clock3, Droplets, Dumbbell, Flame, HeartPulse, LogIn, LogOut, Play, Plus, Search, UserRound, Wheat, X } from "lucide-react";
import { getSupabaseBrowserClient, hasSupabaseConfig } from "@/lib/supabase/client";
import type { AppData, BodyRecord, Exercise, NutritionPlan, Program, WorkoutLog } from "@/lib/types";

type Tab = "Workout" | "Program" | "Analyse" | "Profile";
const groups = ["All", "Chest", "Shoulders", "Back", "Legs", "Arms", "Core"];
const exerciseLibrary = [
  { name: "Pec Deck Fly", group: "Chest" }, { name: "Incline Dumbbell Press", group: "Chest" }, { name: "Smith Machine Bench Press", group: "Chest" },
  { name: "Dumbbell Shoulder Press", group: "Shoulders" }, { name: "Lateral Raise", group: "Shoulders" }, { name: "Lat Pulldown", group: "Back" },
  { name: "Cable Row", group: "Back" }, { name: "Leg Curl", group: "Legs" }, { name: "Squat", group: "Legs" }, { name: "Biceps Curl", group: "Arms" },
  { name: "Barbell Bench Press", group: "Chest" }, { name: "Dumbbell Bench Press", group: "Chest" }, { name: "Incline Barbell Press", group: "Chest" },
  { name: "Decline Dumbbell Press", group: "Chest" }, { name: "Cable Chest Fly", group: "Chest" }, { name: "Push-Up", group: "Chest" },
  { name: "Machine Chest Press", group: "Chest" }, { name: "Chest Dip", group: "Chest" }, { name: "Dumbbell Pullover", group: "Chest" },
  { name: "Barbell Overhead Press", group: "Shoulders" }, { name: "Arnold Press", group: "Shoulders" }, { name: "Cable Lateral Raise", group: "Shoulders" },
  { name: "Rear Delt Fly", group: "Shoulders" }, { name: "Face Pull", group: "Shoulders" }, { name: "Front Raise", group: "Shoulders" },
  { name: "Pull-Up", group: "Back" }, { name: "Assisted Pull-Up", group: "Back" }, { name: "Chin-Up", group: "Back" },
  { name: "Barbell Row", group: "Back" }, { name: "One-Arm Dumbbell Row", group: "Back" }, { name: "Seated Machine Row", group: "Back" },
  { name: "Straight-Arm Pulldown", group: "Back" }, { name: "Deadlift", group: "Back" }, { name: "Back Extension", group: "Back" },
  { name: "Front Squat", group: "Legs" }, { name: "Goblet Squat", group: "Legs" }, { name: "Leg Press", group: "Legs" },
  { name: "Romanian Deadlift", group: "Legs" }, { name: "Bulgarian Split Squat", group: "Legs" }, { name: "Walking Lunge", group: "Legs" },
  { name: "Leg Extension", group: "Legs" }, { name: "Hip Thrust", group: "Legs" }, { name: "Glute Bridge", group: "Legs" },
  { name: "Standing Calf Raise", group: "Legs" }, { name: "Seated Calf Raise", group: "Legs" }, { name: "Step-Up", group: "Legs" },
  { name: "Hammer Curl", group: "Arms" }, { name: "Incline Dumbbell Curl", group: "Arms" }, { name: "Preacher Curl", group: "Arms" },
  { name: "Cable Curl", group: "Arms" }, { name: "Triceps Pushdown", group: "Arms" }, { name: "Overhead Triceps Extension", group: "Arms" },
  { name: "Skull Crusher", group: "Arms" }, { name: "Close-Grip Bench Press", group: "Arms" }, { name: "Bench Dip", group: "Arms" },
  { name: "Plank", group: "Core" }, { name: "Side Plank", group: "Core" }, { name: "Cable Crunch", group: "Core" },
  { name: "Hanging Knee Raise", group: "Core" }, { name: "Hanging Leg Raise", group: "Core" }, { name: "Dead Bug", group: "Core" },
  { name: "Russian Twist", group: "Core" }, { name: "Ab Wheel Rollout", group: "Core" }, { name: "Pallof Press", group: "Core" },
];
const id = () => globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random()}`;
const weekdayNames = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const thaiWeekdayNames = ["อาทิตย์", "จันทร์", "อังคาร", "พุธ", "พฤหัส", "ศุกร์", "เสาร์"];
const translatedGroups: Record<string, string> = { "อก": "Chest", "ไหล่": "Shoulders", "หลัง": "Back", "ขา": "Legs", "แขน": "Arms", "หน้าท้อง": "Core", "Abs": "Core" };
const translatedStyles: Record<string, string> = { "สมดุล": "Balanced", "คีโต": "Keto", "ไขมันต่ำ": "Low fat", "คาร์โบไฮเดรตต่ำ · เน้นโปรตีน": "Low carb · high protein" };
const toEnglishDay = (value: string) => thaiWeekdayNames.reduce((day, thai, index) => day.replace(thai, weekdayNames[index]), value);
const normalizeProgram = (program: Program): Program => ({ ...program, goal: program.goal === "สร้างกล้ามเนื้อ" ? "Build muscle" : program.goal, trainingDays: program.trainingDays?.map(toEnglishDay), exercises: program.exercises.map((exercise) => ({ ...exercise, name: toEnglishDay(exercise.name), group: translatedGroups[exercise.group] ?? exercise.group })) });
const normalizeData = (data: AppData): AppData => ({ ...data, programs: data.programs.map(normalizeProgram), nutritionPlans: data.nutritionPlans.map((plan) => ({ ...plan, style: translatedStyles[plan.style] ?? plan.style })) });
const weekdayShortNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const localDateKey = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
const parseLocalDate = (value: string) => { const [year, month, day] = value.split("-").map(Number); return new Date(year, month - 1, day, 12); };
const startOfCalendarWeek = (date: Date) => { const start = new Date(date); start.setDate(start.getDate() - ((start.getDay() + 6) % 7)); return start; };
const makeExercise = (name: string, group: string, n = 3): Exercise => ({ id: id(), name, group, sets: Array.from({ length: n }, (_, i) => ({ id: id(), weight: i === 0 ? 10 : i === 1 ? 12 : 18, reps: i < 2 ? 8 : 12, done: false })) });
const starterProgram: Program = { id: "starter-upper", name: "Upper", source: "สำเร็จรูป" as Program["source"], goal: "Build muscle", createdAt: new Date().toISOString(), exercises: [makeExercise("Pec Deck Fly", "Chest"), makeExercise("Smith Machine Incline Bench Press", "Chest"), makeExercise("Lat Pulldown", "Back"), makeExercise("Cable Row", "Back"), makeExercise("Shoulder Press", "Shoulders")] };
const seed: AppData = { programs: [starterProgram], bodyRecords: [{ id: "seed-body", date: new Date().toISOString().slice(0, 10), weight: 60, height: 170, muscle: 50, fat: 20 }], nutritionPlans: [] };
type MealTemplate = { name: string; suggestion: string; share: number };
const mealTemplates: Record<string, MealTemplate[]> = {
  "Balanced": [
    { name: "Breakfast", suggestion: "Oats or brown rice + eggs/yogurt + fruit", share: 0.35 },
    { name: "Lunch", suggestion: "Brown rice + chicken/fish/tofu + half a plate of vegetables", share: 0.4 },
    { name: "Dinner", suggestion: "Fish/tofu/eggs + vegetables and rice around training", share: 0.25 },
  ],
  "Keto": [
    { name: "Breakfast", suggestion: "Eggs + tofu/fish + leafy greens and nuts", share: 0.35 },
    { name: "Lunch", suggestion: "Chicken/fish + salad or non-starchy vegetables + unsaturated fats", share: 0.4 },
    { name: "Dinner", suggestion: "Fish/eggs/tofu + non-starchy vegetables; limit rice and sweet drinks", share: 0.25 },
  ],
  "IF": [
    { name: "First meal in eating window", suggestion: "Protein + whole grains/potatoes + vegetables or fruit", share: 0.45 },
    { name: "Second meal in eating window", suggestion: "Protein + vegetables + enough carbs for training", share: 0.55 },
  ],
  "Low fat": [
    { name: "Breakfast", suggestion: "Oats + low-fat milk/eggs + fruit", share: 0.35 },
    { name: "Lunch", suggestion: "Brown rice + fish/lean meat + vegetables; limit fried food", share: 0.4 },
    { name: "Dinner", suggestion: "Fish/chicken breast/tofu + vegetables and carbs around training", share: 0.25 },
  ],
  "Low carb · high protein": [
    { name: "Breakfast", suggestion: "Eggs/Greek yogurt/tofu + moderate portions of vegetables and fruit", share: 0.35 },
    { name: "Lunch", suggestion: "Chicken/fish/tofu + half a plate of vegetables + moderate rice", share: 0.4 },
    { name: "Dinner", suggestion: "Fish/chicken/tofu + vegetables; add carbs on training days", share: 0.25 },
  ],
};

type PlanExercise = { name: string; group: string; sets: number; reps: number };
type PlanSession = { label: string; focus: string; exercises: PlanExercise[] };
type CuratedPlan = { id: string; category: string; name: string; schedule: string; level: string; sourceName: string; sourceUrl: string; sessions: PlanSession[] };
const ex = (name: string, group: string, sets: number, reps: number): PlanExercise => ({ name, group, sets, reps });
const curatedPlans: CuratedPlan[] = [
  { id: "sbd-beginner", category: "Powerlifting", name: "SBD Beginner Base", schedule: "3 days/week · full body", level: "Beginner", sourceName: "BarBend — Beginner Program", sourceUrl: "https://barbend.com/beginners-guide-to-the-gym/", sessions: [
    { label: "Monday", focus: "Squat + bench", exercises: [ex("Back Squat","Legs",3,5),ex("Bench Press","Chest",3,5),ex("Lat Pulldown","Back",2,8),ex("Lunge","Legs",2,12)] },
    { label: "Wednesday", focus: "Press + row", exercises: [ex("Barbell Row","Back",3,6),ex("Dip","Chest",3,8),ex("Overhead Press","Shoulders",3,8),ex("Back Extension","Back",2,12)] },
    { label: "Friday", focus: "Deadlift + squat", exercises: [ex("Deadlift","Legs",2,5),ex("Front Squat","Legs",3,6),ex("Dumbbell Pullover","Back",2,8),ex("Triceps Extension","Arms",2,12),ex("Cable Crunch","Abs",2,12)] },
  ] },
  { id: "sbd-frequency", category: "Powerlifting", name: "SBD Frequency Plan", schedule: "4 days/week · main lifts", level: "Intermediate", sourceName: "Calgary Barbell — 16 Week Program (training principles)", sourceUrl: "https://www.calgarybarbell.com/16-week-program", sessions: [
    { label: "Monday", focus: "Squat + bench", exercises: [ex("Back Squat","Legs",3,5),ex("Bench Press","Chest",4,5),ex("Barbell Row","Back",3,8)] },
    { label: "Tuesday", focus: "Bench + deadlift", exercises: [ex("Bench Press","Chest",4,5),ex("Deadlift","Legs",3,5),ex("Lat Pulldown","Back",3,8)] },
    { label: "Thursday", focus: "Squat + bench volume", exercises: [ex("Back Squat","Legs",3,6),ex("Bench Press","Chest",3,6),ex("Overhead Press","Shoulders",3,8)] },
    { label: "Saturday", focus: "Deadlift + bench technique", exercises: [ex("Deadlift","Legs",3,4),ex("Paused Bench Press","Chest",3,5),ex("Romanian Deadlift","Legs",2,8)] },
  ] },
  { id: "sbs-strength", category: "Powerlifting", name: "Linear Strength Builder", schedule: "3 days/week · progressive strength", level: "Beginner–intermediate", sourceName: "Stronger By Science — Program Bundle", sourceUrl: "https://www.strongerbyscience.com/program-bundle/", sessions: [
    { label: "Monday", focus: "Squat + bench", exercises: [ex("Back Squat","Legs",3,5),ex("Bench Press","Chest",3,5),ex("Barbell Row","Back",3,8)] },
    { label: "Wednesday", focus: "Deadlift + press", exercises: [ex("Deadlift","Legs",3,5),ex("Overhead Press","Shoulders",3,6),ex("Lat Pulldown","Back",3,8)] },
    { label: "Friday", focus: "Squat + bench volume", exercises: [ex("Front Squat","Legs",3,6),ex("Incline Bench Press","Chest",3,8),ex("Romanian Deadlift","Legs",3,8)] },
  ] },
  { id: "body-upper-lower", category: "Bodybuilding", name: "Upper / Lower Bodybuilding", schedule: "4 days/week · upper/lower", level: "Beginner–intermediate", sourceName: "Muscle & Strength — Upper/Lower 4 Day", sourceUrl: "https://www.muscleandstrength.com/workouts/upper-lower-4-day-gym-bodybuilding-workout", sessions: [
    { label: "Monday", focus: "Upper A · Chest Back Shoulders Arms", exercises: [ex("Bench Press","Chest",3,8),ex("Barbell Row","Back",3,8),ex("Seated Overhead Dumbbell Press","Shoulders",3,10),ex("Pec Deck","Chest",2,11),ex("Lat Pulldown","Back",2,11),ex("Lateral Raise","Shoulders",2,12),ex("Cable Triceps Extension","Arms",3,10),ex("Cable Curl","Arms",3,10)] },
    { label: "Tuesday", focus: "Lower A · legs and abs", exercises: [ex("Squat","Legs",3,9),ex("Stiff-Leg Deadlift","Legs",3,10),ex("Standing Calf Raise","Legs",3,12),ex("Leg Extension","Legs",2,11),ex("Leg Curl","Legs",2,11),ex("Cable Crunch","Abs",3,11)] },
    { label: "Thursday", focus: "Upper B · Chest Back Shoulders Arms", exercises: [ex("Incline Dumbbell Bench Press","Chest",3,10),ex("Rack Deadlift","Back",3,6),ex("Military Press","Shoulders",3,10),ex("Machine Chest Press","Chest",2,10),ex("Machine Row","Back",2,10),ex("Dumbbell Curl","Arms",3,10),ex("Machine Triceps Dip","Arms",3,10)] },
    { label: "Friday", focus: "Lower B · legs and core", exercises: [ex("Leg Press","Legs",3,15),ex("Dumbbell Stiff-Leg Deadlift","Legs",3,10),ex("Leg Press Calf Raise","Legs",3,12),ex("Hack Squat","Legs",2,10),ex("Seated Leg Curl","Legs",2,11),ex("Plank","Abs",3,30)] },
  ] },
  { id: "body-drop5", category: "Bodybuilding", name: "Drop 5 Mass Split", schedule: "4 days/week · progressive loading", level: "Intermediate", sourceName: "Muscle & Strength — Drop 5 Four Day Split", sourceUrl: "https://www.muscleandstrength.com/workouts/drop-5-system-4-day-workout", sessions: [
    { label: "Monday", focus: "Lower A", exercises: [ex("Deadlift","Legs",4,6),ex("Leg Press","Legs",4,17),ex("Leg Curl","Legs",4,13),ex("Seated Calf Raise","Legs",4,16),ex("Plank","Abs",4,30)] },
    { label: "Tuesday", focus: "Upper A", exercises: [ex("Bench Press","Chest",4,8),ex("Upright Row","Shoulders",4,10),ex("Pull-Up","Back",4,10),ex("Close-Grip Bench Press","Arms",4,10),ex("EZ Bar Curl","Arms",4,11)] },
    { label: "Thursday", focus: "Lower B", exercises: [ex("Squat","Legs",4,8),ex("Leg Extension","Legs",4,13),ex("Stiff-Leg Deadlift","Legs",4,8),ex("Leg Press Calf Raise","Legs",4,17),ex("Cable Crunch","Abs",4,17)] },
    { label: "Friday", focus: "Upper B", exercises: [ex("Military Press","Shoulders",3,8),ex("Barbell Row","Back",4,10),ex("Incline Dumbbell Bench Press","Chest",4,11),ex("Cable Triceps Extension","Arms",4,12),ex("Dumbbell Curl","Arms",4,11)] },
  ] },
  { id: "body-classic", category: "Bodybuilding", name: "Classic 4-Day Body-Part Split", schedule: "4 days/week · muscle split", level: "Intermediate–advanced", sourceName: "Muscle & Strength — 4 Day Bodybuilding Split", sourceUrl: "https://www.muscleandstrength.com/workouts/22-4-day-split-bodybuilding-split-routine.html", sessions: [
    { label: "Monday", focus: "Quads + biceps", exercises: [ex("Squat","Legs",4,9),ex("Hack Squat","Legs",4,9),ex("Dumbbell Step-Up","Legs",3,10),ex("Chin-Up","Back",4,10),ex("Incline Dumbbell Curl","Arms",3,8),ex("Hammer Curl","Arms",3,8)] },
    { label: "Tuesday", focus: "Chest + calves", exercises: [ex("Incline Dumbbell Bench Press","Chest",4,9),ex("Chest Dip","Chest",4,10),ex("Cable Crossover","Chest",4,12),ex("Flat Dumbbell Fly","Chest",4,10),ex("Seated Calf Raise","Legs",4,8),ex("Standing Calf Raise","Legs",3,15)] },
    { label: "Thursday", focus: "Hamstrings + back", exercises: [ex("Stiff-Leg Deadlift","Legs",4,9),ex("Leg Curl","Legs",4,12),ex("Underhand Barbell Row","Back",4,9),ex("Lat Pulldown","Back",4,10),ex("One-Arm Dumbbell Row","Back",4,10)] },
    { label: "Friday", focus: "Shoulders + triceps", exercises: [ex("Barbell Shoulder Press","Shoulders",4,9),ex("Dumbbell Upright Row","Shoulders",4,9),ex("Reverse Raise","Shoulders",4,9),ex("Shrug","Shoulders",4,9),ex("Bench Dip","Arms",4,10),ex("Triceps Extension","Arms",3,8)] },
  ] },
  { id: "hyper-fullbody", category: "Hypertrophy", name: "Full Body Hypertrophy Starter", schedule: "3 days/week · rest between sessions", level: "Beginner", sourceName: "Muscle & Strength — High-Frequency Starter", sourceUrl: "https://www.muscleandstrength.com/articles/high-frequency-training", sessions: [
    { label: "Monday", focus: "Squat, press & pull", exercises: [ex("Barbell Back Squat","Legs",3,8),ex("Leg Curl","Legs",3,10),ex("Incline Bench Press","Chest",3,10),ex("Wide-Grip Pull-Up","Back",3,10),ex("Dumbbell Upright Row","Shoulders",3,10),ex("Standing Barbell Curl","Arms",3,10)] },
    { label: "Wednesday", focus: "Single-leg, hinge & upper body", exercises: [ex("Bulgarian Split Squat","Legs",3,9),ex("Dumbbell Romanian Deadlift","Legs",3,10),ex("Flat Dumbbell Press","Chest",3,10),ex("Bent-Over Barbell Row","Back",3,10),ex("Seated Dumbbell Press","Shoulders",3,10),ex("Incline Dumbbell Curl","Arms",3,10)] },
    { label: "Friday", focus: "Leg press, hinge, press & pull", exercises: [ex("Leg Press","Legs",3,9),ex("Barbell Romanian Deadlift","Legs",3,10),ex("Incline Dumbbell Press","Chest",3,10),ex("T-Bar Row","Back",3,10),ex("Dumbbell Side Lateral Raise","Shoulders",3,10),ex("Lying Triceps Extension","Arms",3,10)] },
  ] },
  { id: "hyper-upper-lower", category: "Hypertrophy", name: "Upper / Lower Hypertrophy", schedule: "4 days/week · upper/lower", level: "Beginner–intermediate", sourceName: "Muscle & Strength — Upper/Lower 4 Day", sourceUrl: "https://www.muscleandstrength.com/workouts/upper-lower-4-day-gym-bodybuilding-workout", sessions: [
    { label: "Monday", focus: "Upper A", exercises: [ex("Bench Press","Chest",3,10),ex("Barbell Row","Back",3,10),ex("Shoulder Press","Shoulders",3,10),ex("Pec Deck","Chest",2,12),ex("Lat Pulldown","Back",2,12),ex("Cable Curl","Arms",3,12)] },
    { label: "Tuesday", focus: "Lower A", exercises: [ex("Squat","Legs",3,10),ex("Romanian Deadlift","Legs",3,10),ex("Leg Extension","Legs",2,12),ex("Leg Curl","Legs",2,12),ex("Calf Raise","Legs",3,15)] },
    { label: "Thursday", focus: "Upper B", exercises: [ex("Incline Dumbbell Press","Chest",3,10),ex("Machine Row","Back",3,10),ex("Lateral Raise","Shoulders",3,12),ex("Chest Press","Chest",2,12),ex("Triceps Extension","Arms",3,12)] },
    { label: "Friday", focus: "Lower B", exercises: [ex("Leg Press","Legs",3,12),ex("Stiff-Leg Deadlift","Legs",3,10),ex("Hack Squat","Legs",2,10),ex("Seated Leg Curl","Legs",2,12),ex("Cable Crunch","Abs",3,12)] },
  ] },
  { id: "sbs-novice-hypertrophy", category: "Hypertrophy", name: "Novice Hypertrophy Builder", schedule: "3 days/week · progressive reps/weight", level: "Beginner / returning", sourceName: "Stronger By Science — Program Bundle", sourceUrl: "https://www.strongerbyscience.com/program-bundle/", sessions: [
    { label: "Monday", focus: "Squat + bench + accessories", exercises: [ex("Back Squat","Legs",3,8),ex("Bench Press","Chest",3,8),ex("Lat Pulldown","Back",3,10),ex("Lateral Raise","Shoulders",2,12)] },
    { label: "Wednesday", focus: "Deadlift + overhead press", exercises: [ex("Deadlift","Legs",3,6),ex("Overhead Press","Shoulders",3,8),ex("Barbell Row","Back",3,10),ex("Leg Curl","Legs",2,12)] },
    { label: "Friday", focus: "Squat variation + upper body", exercises: [ex("Front Squat","Legs",3,8),ex("Incline Dumbbell Press","Chest",3,10),ex("Cable Row","Back",3,10),ex("Biceps Curl","Arms",2,12)] },
  ] },
];
export default function FitnessApp({ userId }: { userId: string }) {
  const accountStorage = useMemo(() => ({
    getItem: (key: string) => localStorage.getItem(userId + ":" + key),
    setItem: (key: string, value: string) => localStorage.setItem(userId + ":" + key, value),
    removeItem: (key: string) => localStorage.removeItem(userId + ":" + key),
  }), [userId]);
  const [tab, setTab] = useState<Tab>("Workout");
  const [data, setData] = useState<AppData>(seed);
  const [ready, setReady] = useState(false);
  const saving = useRef(false);
  const [mode, setMode] = useState<"local" | "supabase">("local");
  const [userEmail, setUserEmail] = useState("");
  const [message, setMessage] = useState("");
  const [previewPlan, setPreviewPlan] = useState<CuratedPlan | null>(null);
  const [modal, setModal] = useState<"builder" | "body" | "nutrition" | "auth" | null>(null);
  const [activeProgramId, setActiveProgramId] = useState(starterProgram.id);
  const [filter, setFilter] = useState("All");
  const [programCategory, setProgramCategory] = useState("Powerlifting");
  const [selectedCalendarDate, setSelectedCalendarDate] = useState(() => localDateKey(new Date()));
  const [search, setSearch] = useState("");
  const [customName, setCustomName] = useState("My workout program");
  const [chosen, setChosen] = useState<string[]>(["Pec Deck Fly", "Incline Dumbbell Press"]);
  const [customSets, setCustomSets] = useState("3");
  const [customReps, setCustomReps] = useState("8");
  const [customSetWeights, setCustomSetWeights] = useState<Record<string, string[]>>({});
  const [customDays, setCustomDays] = useState<string[]>(["Monday", "Wednesday", "Friday"]);
  const [bodyDraft, setBodyDraft] = useState({ weight: "60", height: "170", muscle: "50", fat: "20" });
  const [planStyle, setPlanStyle] = useState("Balanced");
  const [calorieProfile, setCalorieProfile] = useState({ age: "", sex: "", activity: "1.2" });
  const [calorieProfileLoaded, setCalorieProfileLoaded] = useState(false);
  const [workoutStartedAt, setWorkoutStartedAt] = useState<number | null>(null);
  const [workoutSessionId, setWorkoutSessionId] = useState<string | null>(null);
  const [workoutElapsedSeconds, setWorkoutElapsedSeconds] = useState(0);
  const [workoutScreenVisible, setWorkoutScreenVisible] = useState(false);
  const [showCancelWorkoutConfirm, setShowCancelWorkoutConfirm] = useState(false);
  const [workoutLogs, setWorkoutLogs] = useState<WorkoutLog[]>([]);

  const activeProgram = data.programs.find((p) => p.id === activeProgramId) ?? data.programs[0] ?? starterProgram;
  const latestBody = data.bodyRecords[0] ?? seed.bodyRecords[0];
  const latestNutritionPlan = data.nutritionPlans[0];
  const isLegacySampleCalories = latestNutritionPlan?.calories === 2540 && latestNutritionPlan.carbs === 300 && latestNutritionPlan.fat === 150;
  const calories = isLegacySampleCalories ? undefined : latestNutritionPlan?.calories;
  const calorieEstimate = useMemo(() => {
    const age = Number(calorieProfile.age);
    const activity = Number(calorieProfile.activity);
    if (!calorieProfile.age || age < 19 || age > 78 || !Number.isFinite(age) || !["male", "female", "average"].includes(calorieProfile.sex) || !Number.isFinite(activity) || latestBody.weight <= 0 || latestBody.height <= 0) return null;
    const sexAdjustment = calorieProfile.sex === "male" ? 5 : calorieProfile.sex === "female" ? -161 : -78;
    const restingCalories = 10 * latestBody.weight + 6.25 * latestBody.height - 5 * age + sexAdjustment;
    return Math.max(0, Math.round(restingCalories * activity));
  }, [calorieProfile, latestBody.height, latestBody.weight]);
  const displayedCalories = calorieEstimate;
  const calorieMacros = useMemo(() => {
    if (!calorieEstimate) return null;
    let protein = Math.round(latestBody.weight * 1.6);
    let fat = Math.round(latestBody.weight * 0.8);
    let carbs = 0;
    if (planStyle === "Keto") {
      protein = Math.round(latestBody.weight * 1.5);
      carbs = Math.min(50, Math.floor(calorieEstimate * 0.05 / 4));
      fat = Math.max(0, Math.round((calorieEstimate - protein * 4 - carbs * 4) / 9));
    } else if (planStyle === "Low carb · high protein") {
      protein = Math.round(latestBody.weight * 2);
      carbs = Math.min(130, Math.floor(calorieEstimate * 0.25 / 4));
      fat = Math.max(0, Math.round((calorieEstimate - protein * 4 - carbs * 4) / 9));
    } else if (planStyle === "Low fat") {
      fat = Math.floor(calorieEstimate * 0.2 / 9);
      carbs = Math.max(0, Math.round((calorieEstimate - protein * 4 - fat * 9) / 4));
    } else {
      carbs = Math.max(0, Math.round((calorieEstimate - protein * 4 - fat * 9) / 4));
    }
    return { protein, carbs, fat };
  }, [calorieEstimate, latestBody.weight, planStyle]);
  const currentMealTemplates = mealTemplates[planStyle] ?? mealTemplates["Balanced"];
  const mealAllocationText = currentMealTemplates.map((meal) => `${meal.name} ${Math.round(meal.share * 100)}%`).join(" · ");
  const mealAllocationDescription = planStyle === "IF" ? "Split daily calories between two meals in your chosen eating window" : planStyle === "Keto" ? "Limit carbs and get remaining energy from suitable fat sources" : planStyle === "Low fat" ? "Set fat at about 20% of calories and choose lean protein" : planStyle === "Low carb · high protein" ? "Keep carbs below about 25% of calories or 130 g/day, with more protein" : "Make lunch the largest meal and dinner the lightest, with protein and vegetables";
  const mealPlanNote = planStyle === "IF" ? "IF focuses on an eating window; it does not prescribe one calorie target or fasting schedule for everyone" : planStyle === "Keto" ? "Keto is very low in carbs. This example targets at most 50 g/day; consult a clinician if you take medication or have a medical condition" : planStyle === "Low fat" ? "Fat remains essential. Choose moderate amounts of unsaturated fats instead of eliminating fat" : planStyle === "Low carb · high protein" ? "Choose protein from fish, chicken, eggs, tofu, or beans, and include vegetables at every meal" : "If you train in the evening, move some calories before or after training; dinner does not have to be small";
  const plannedMeals = calorieMacros && displayedCalories ? currentMealTemplates.map((meal) => {
    const mealCalories = Math.round(displayedCalories * meal.share);
    const protein = Math.round(calorieMacros.protein / currentMealTemplates.length);
    const fat = Math.round(calorieMacros.fat * meal.share);
    const carbs = Math.max(0, Math.round((mealCalories - protein * 4 - fat * 9) / 4));
    return { ...meal, calories: mealCalories, share: Math.round(meal.share * 100), carbs, protein, fat };
  }) : [];
  const selectedDate = parseLocalDate(selectedCalendarDate);
  const calendarWeekStart = startOfCalendarWeek(selectedDate);
  const calendarDates = Array.from({ length: 7 }, (_, index) => { const date = new Date(calendarWeekStart); date.setDate(date.getDate() + index); return date; });
  const todayDateKey = localDateKey(new Date());
  const selectedWeekday = weekdayNames[selectedDate.getDay()];
  const calendarMonthLabel = new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric" }).format(selectedDate);
  const workoutSessionLabels = activeProgram.trainingDays?.filter((label) => activeProgram.exercises.some((exercise) => exercise.name.startsWith(`${label} :: `))) ?? [];
  const activeWorkoutSession = workoutSessionLabels.find((label) => label.startsWith(selectedWeekday)) ?? "";
  const isScheduledWorkout = activeProgram.trainingDays?.length ? activeProgram.trainingDays.some((label) => label.startsWith(selectedWeekday)) : true;
  const activeWorkoutExercises = !isScheduledWorkout ? [] : activeWorkoutSession ? activeProgram.exercises.filter((exercise) => exercise.name.startsWith(`${activeWorkoutSession} :: `)) : activeProgram.exercises.filter((exercise) => !exercise.name.includes(" :: "));
  const visibleExerciseName = (name: string) => name.includes(" :: ") ? name.slice(name.indexOf(" :: ") + 4) : name;
  const allSets = activeWorkoutExercises.flatMap((exercise) => exercise.sets.map((set) => ({ exercise, set })));
  const doneCount = allSets.filter(({ set }) => set.done).length;
  const sessionTime = `${String(Math.floor(workoutElapsedSeconds / 60)).padStart(2, "0")}:${String(workoutElapsedSeconds % 60).padStart(2, "0")}`;
  const weekStart = startOfCalendarWeek(new Date());
  const weekEnd = new Date(weekStart); weekEnd.setDate(weekEnd.getDate() + 7);
  const weekLogs = workoutLogs.filter((log) => { const at = new Date(log.completedAt); return at >= weekStart && at < weekEnd; });
  const muscleGroups = ["Chest", "Back", "Shoulders", "Arms", "Legs", "Core"];
  const muscleSummary = muscleGroups.map((group) => ({ group, sets: weekLogs.filter((log) => log.muscleGroup === group).length, volume: weekLogs.filter((log) => log.muscleGroup === group).reduce((sum, log) => sum + log.weight * log.reps, 0) }));
  const dailyTraining = Array.from({ length: 7 }, (_, index) => { const date = new Date(weekStart); date.setDate(date.getDate() + index); const key = localDateKey(date); const logs = weekLogs.filter((log) => localDateKey(new Date(log.completedAt)) === key); return { date, label: weekdayShortNames[date.getDay()], volume: logs.reduce((sum, log) => sum + log.weight * log.reps, 0), sets: logs.length }; });
  const maxDailyVolume = Math.max(1, ...dailyTraining.map((day) => day.volume));
  const workoutCount = new Set(weekLogs.map((log) => log.sessionId)).size;
  const weeklyVolume = weekLogs.reduce((sum, log) => sum + log.weight * log.reps, 0);
  const bmi = latestBody.height > 0 ? latestBody.weight / ((latestBody.height / 100) ** 2) : 0;
  const fatMass = latestBody.weight * latestBody.fat / 100;
  const leanMass = latestBody.weight - fatMass;
  const basalCalories = calorieEstimate && Number(calorieProfile.activity) ? Math.round(calorieEstimate / Number(calorieProfile.activity)) : null;

  async function loadFromSupabase(userId: string) {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;
    const [programRows, bodyRows, nutritionRows, profileRows, workoutLogRows] = await Promise.all([
      supabase.from("programs").select("id,name,source,goal,duration_weeks,training_days,minutes_per_session,target_weight_kg,created_at,program_exercises!program_exercises_program_id_fkey(id,name,muscle_group,position,exercise_sets!exercise_sets_exercise_id_fkey(id,position,weight_kg,reps,done))").order("created_at", { ascending: false }),
      supabase.from("body_records").select("id,recorded_on,weight_kg,height_cm,muscle_mass_kg,body_fat_pct").order("recorded_on", { ascending: false }).order("created_at", { ascending: false }),
      supabase.from("nutrition_plans").select("id,style,calories,protein_g,carbs_g,fat_g,created_at").order("created_at", { ascending: false }),
      supabase.from("user_profiles").select("display_name,age,sex,activity_factor").eq("user_id", userId).maybeSingle(),
      supabase.from("workout_set_logs").select("id,session_id,set_id,program_name,exercise_name,muscle_group,weight_kg,reps,completed_at").eq("user_id", userId).order("completed_at", { ascending: false }),
    ]);
    const error = programRows.error ?? bodyRows.error ?? nutritionRows.error ?? profileRows.error ?? workoutLogRows.error;
    if (error) { setMessage(`Could not load data from Supabase: ${error.message}`); setReady(true); return; }
    const programs: Program[] = (programRows.data ?? []).map((p) => normalizeProgram({ id: p.id, name: p.name, source: p.source as Program["source"], goal: p.goal ?? "Build muscle", durationWeeks: p.duration_weeks ?? undefined, trainingDays: p.training_days ?? [], minutesPerSession: p.minutes_per_session ?? undefined, targetWeightKg: p.target_weight_kg ? Number(p.target_weight_kg) : undefined, createdAt: p.created_at, exercises: [...(p.program_exercises ?? [])].sort((a,b) => a.position-b.position).map((e) => ({ id: e.id, name: e.name, group: e.muscle_group, sets: [...(e.exercise_sets ?? [])].sort((a,b) => a.position-b.position).map((s) => ({ id: s.id, weight: Number(s.weight_kg), reps: s.reps, done: s.done })) })) }));
    const bodyRecords: BodyRecord[] = (bodyRows.data ?? []).map((b) => ({ id: b.id, date: b.recorded_on, weight: Number(b.weight_kg), height: Number(b.height_cm), muscle: Number(b.muscle_mass_kg), fat: Number(b.body_fat_pct) }));
    const nutritionPlans: NutritionPlan[] = (nutritionRows.data ?? []).map((p) => ({ id: p.id, style: translatedStyles[p.style] ?? p.style, calories: p.calories, protein: Number(p.protein_g), carbs: Number(p.carbs_g), fat: Number(p.fat_g), createdAt: p.created_at }));
    const remoteWorkoutLogs: WorkoutLog[] = (workoutLogRows.data ?? []).map((log) => ({ id: log.id, sessionId: log.session_id, setId: log.set_id ?? undefined, programName: log.program_name, exerciseName: toEnglishDay(log.exercise_name), muscleGroup: translatedGroups[log.muscle_group] ?? log.muscle_group, weight: Number(log.weight_kg), reps: log.reps, completedAt: log.completed_at }));
    const profile = profileRows.data as { display_name: string | null; age: number | null; sex: string | null; activity_factor: number | null } | null;
    if (profile) setCalorieProfile({ age: profile.age ? String(profile.age) : "", sex: profile.sex ?? "", activity: profile.activity_factor ? String(profile.activity_factor) : "1.2" });
    setCalorieProfileLoaded(true);
    setWorkoutLogs((current) => [...current.filter((log) => !remoteWorkoutLogs.some((remoteLog) => remoteLog.id === log.id)), ...remoteWorkoutLogs]);
    setData({ programs: programs.length ? programs : seed.programs, bodyRecords: bodyRecords.length ? bodyRecords : seed.bodyRecords, nutritionPlans });
    setActiveProgramId(current => programs.some(p => p.id === current) ? current : programs.find(p => p.id === accountStorage.getItem("best-fitness-active-program"))?.id ?? programs[0]?.id ?? starterProgram.id);
    setReady(true);
    void userId;
  }

  useEffect(() => {
    let cancelled = false;
    async function initialize() {
    await Promise.resolve();
    if (cancelled) return;
    try {
    const savedCalorieProfile = accountStorage.getItem("best-fitness-calorie-profile");
    if (savedCalorieProfile) {
      try { setCalorieProfile(JSON.parse(savedCalorieProfile) as typeof calorieProfile); } catch { accountStorage.removeItem("best-fitness-calorie-profile"); }
    }
    setCalorieProfileLoaded(true);
    const saved = accountStorage.getItem("best-fitness-data");
    if (saved) {
      try {
        const stored = JSON.parse(saved) as AppData;
        setData(normalizeData(stored));
        const rememberedProgram = accountStorage.getItem("best-fitness-active-program");
        setActiveProgramId(stored.programs.find((program) => program.id === rememberedProgram)?.id ?? stored.programs.find((program) => program.id === "starter-upper" || program.name === "Upper")?.id ?? stored.programs[0]?.id ?? starterProgram.id);
      } catch { accountStorage.removeItem("best-fitness-data"); }
    }
    try { setWorkoutLogs((JSON.parse(accountStorage.getItem("best-fitness-workout-logs") ?? "[]") as WorkoutLog[]).map((log) => ({ ...log, muscleGroup: translatedGroups[log.muscleGroup] ?? log.muscleGroup, exerciseName: toEnglishDay(log.exerciseName) }))); } catch { accountStorage.removeItem("best-fitness-workout-logs"); }
    const supabase = getSupabaseBrowserClient();
    if (supabase) {
      setMode("supabase");
      const { data: auth, error } = await supabase.auth.getUser();
      if (cancelled) return;
      if (error) throw error;
      if (auth.user) { setUserEmail(auth.user.email ?? ""); await loadFromSupabase(auth.user.id); }
    }
    } catch { if (!cancelled) setMessage("Could not load your data. Please reload to try again."); }
    finally { if (!cancelled) setReady(true); }
    }
    void initialize();
    return () => { cancelled = true; };
    // Each signed-in account mounts a new FitnessApp via AppEntry's userId key.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accountStorage]);

  useEffect(() => {
    if (calorieProfileLoaded) accountStorage.setItem("best-fitness-calorie-profile", JSON.stringify(calorieProfile));
  }, [calorieProfile, calorieProfileLoaded, accountStorage]);

  useEffect(() => {
    if (ready && (mode === "local" || !userEmail)) accountStorage.setItem("best-fitness-data", JSON.stringify(data));
  }, [data, mode, ready, userEmail, accountStorage]);

  useEffect(() => { if (ready) accountStorage.setItem("best-fitness-workout-logs", JSON.stringify(workoutLogs)); }, [workoutLogs, ready, accountStorage]);

  useEffect(() => {
    if (ready && data.programs.some((program) => program.id === activeProgramId)) accountStorage.setItem("best-fitness-active-program", activeProgramId);
  }, [activeProgramId, data.programs, ready, accountStorage]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [tab]);
  useEffect(() => {
    if (workoutStartedAt === null) return;
    const updateElapsed = () => setWorkoutElapsedSeconds(Math.floor((Date.now() - workoutStartedAt) / 1000));
    updateElapsed();
    const interval = window.setInterval(updateElapsed, 1000);
    return () => window.clearInterval(interval);
  }, [workoutStartedAt]);
  function openNutrition() {
    setPlanStyle(data.nutritionPlans[0]?.style ?? "Balanced");
    setModal("nutrition");
  }

  async function saveProgram(program: Program): Promise<boolean> {
    if (saving.current) return false;
    saving.current = true;
    const supabase = getSupabaseBrowserClient();
    let insertedProgram = false;
    try {
      if (!supabase || !userEmail) throw new Error("Sign in again before saving.");
      const { error } = await supabase.from("programs").insert({ id: program.id, user_id: userId, name: program.name, source: program.source, goal: program.goal, duration_weeks: program.durationWeeks, training_days: program.trainingDays ?? [], minutes_per_session: program.minutesPerSession, target_weight_kg: program.targetWeightKg });
      if (error) throw error;
      insertedProgram = true;
      const rows = program.exercises.map((exercise, position) => ({ id: exercise.id, program_id: program.id, user_id: userId, name: exercise.name, muscle_group: exercise.group, position }));
      if (rows.length) {
        const result = await supabase.from("program_exercises").insert(rows);
        if (result.error) throw result.error;
      }
      const sets = program.exercises.flatMap(exercise => exercise.sets.map((set, position) => ({ id: set.id, exercise_id: exercise.id, user_id: userId, position, weight_kg: set.weight, reps: set.reps, done: set.done })));
      if (sets.length) {
        const result = await supabase.from("exercise_sets").insert(sets);
        if (result.error) throw result.error;
      }
      setData(current => ({ ...current, programs: [program, ...current.programs.filter(p => p.id !== program.id)] }));
      setActiveProgramId(program.id);
      setMessage("Program saved");
      return true;
    } catch {
      if (insertedProgram && supabase) {
        const { error } = await supabase.from("programs").delete().eq("id", program.id).eq("user_id", userId);
        if (error) { setMessage("Program was only partly saved. Reload before trying again."); return false; }
      }
      setMessage("Could not save program. Please try again.");
      return false;
    } finally { saving.current = false; }
  }

  async function saveBody() {
    if (saving.current) return;
    const record: BodyRecord = { id: id(), date: localDateKey(new Date()), weight: Number(bodyDraft.weight), height: Number(bodyDraft.height), muscle: Number(bodyDraft.muscle), fat: Number(bodyDraft.fat) };
    if (Object.values(bodyDraft).some(v => !Number.isFinite(Number(v)) || Number(v) <= 0) || record.fat > 100) { setMessage("Enter valid numbers (body fat must be at most 100%)"); return; }
    saving.current = true;
    try {
      const supabase = getSupabaseBrowserClient();
      if (!supabase || !userEmail) throw new Error("Sign in again before saving.");
      const { error } = await supabase.from("body_records").insert({ id: record.id, user_id: userId, recorded_on: record.date, weight_kg: record.weight, height_cm: record.height, muscle_mass_kg: record.muscle, body_fat_pct: record.fat });
      if (error) throw error;
      setData(current => ({ ...current, bodyRecords: [record, ...current.bodyRecords] }));
      setModal(null); setMessage("Body measurements saved");
    } catch { setMessage("Could not save body measurements. Please try again."); }
    finally { saving.current = false; }
  }

  function editBodyRecord() {
    setBodyDraft({ weight: String(latestBody.weight), height: String(latestBody.height), muscle: String(latestBody.muscle), fat: String(latestBody.fat) });
    setModal("body");
  }

  async function saveNutrition() {
    if (saving.current) return;
    if (!calorieEstimate || !calorieMacros) { setMessage("Enter your age and select a sex for the calorie estimate"); return; }
    const plan: NutritionPlan = { id: id(), calories: calorieEstimate, protein: calorieMacros.protein, carbs: calorieMacros.carbs, fat: calorieMacros.fat, style: planStyle, createdAt: new Date().toISOString() };
    saving.current = true;
    try {
      const supabase = getSupabaseBrowserClient();
      if (!supabase || !userEmail) throw new Error("Sign in again before saving.");
      const { error: profileError } = await supabase.from("user_profiles").upsert({ user_id: userId, age: Number(calorieProfile.age), sex: calorieProfile.sex, activity_factor: Number(calorieProfile.activity), updated_at: new Date().toISOString() });
      if (profileError) throw profileError;
      const { error } = await supabase.from("nutrition_plans").insert({ id: plan.id, user_id: userId, style: plan.style, calories: plan.calories, protein_g: plan.protein, carbs_g: plan.carbs, fat_g: plan.fat });
      if (error) throw error;
      setData(current => ({ ...current, nutritionPlans: [plan, ...current.nutritionPlans] }));
      setModal(null); setMessage("Nutrition plan created");
    } catch { setMessage("Could not save nutrition plan. Please try again."); }
    finally { saving.current = false; }
  }

  async function toggleSet(exerciseId: string, setId: string) {
    const next = { ...data, programs: data.programs.map((p) => ({ ...p, exercises: p.exercises.map((e) => ({ ...e, sets: e.sets.map((s) => s.id === setId ? { ...s, done: !s.done } : s) })) })) };
    setData(next);
    const changedSet = next.programs.flatMap((program) => program.exercises).flatMap((exercise) => exercise.sets).find((set) => set.id === setId);
    const changedExercise = next.programs.flatMap((program) => program.exercises).find((exercise) => exercise.id === exerciseId);
    if (changedSet && changedExercise && workoutStartedAt !== null) {
      const sessionId = workoutSessionId ?? String(workoutStartedAt);
      const currentLog = workoutLogs.find((log) => log.sessionId === sessionId && log.setId === setId);
      if (changedSet.done) {
        const log: WorkoutLog = { id: currentLog?.id ?? id(), sessionId, setId, programName: activeProgram.name, exerciseName: visibleExerciseName(changedExercise.name), muscleGroup: changedExercise.group, weight: changedSet.weight, reps: changedSet.reps, completedAt: new Date().toISOString() };
        setWorkoutLogs((logs) => [...logs.filter((item) => item.id !== log.id), log]);
        const supabase = getSupabaseBrowserClient();
        if (supabase && userEmail && workoutSessionId) {
          const { data: auth } = await supabase.auth.getUser();
          if (auth.user) {
            const { error } = await supabase.from("workout_set_logs").upsert({ id: log.id, user_id: auth.user.id, session_id: workoutSessionId, set_id: setId, program_name: log.programName, exercise_name: log.exerciseName, muscle_group: log.muscleGroup, weight_kg: log.weight, reps: log.reps, completed_at: log.completedAt }, { onConflict: "session_id,set_id" });
            if (error) setMessage(`Could not save set history: ${error.message}`);
          }
        }
      } else {
        setWorkoutLogs((logs) => logs.filter((log) => !(log.sessionId === sessionId && log.setId === setId)));
        const supabase = getSupabaseBrowserClient();
        if (supabase && userEmail && workoutSessionId) {
          const { error } = await supabase.from("workout_set_logs").delete().eq("session_id", workoutSessionId).eq("set_id", setId);
          if (error) setMessage(`Could not delete set history: ${error.message}`);
        }
      }
    }
    const supabase = getSupabaseBrowserClient();
    if (supabase && userEmail && activeProgram.id !== "starter-upper") {
      const set = next.programs.flatMap((p) => p.exercises).flatMap((e) => e.sets).find((s) => s.id === setId);
      if (set) { const { error } = await supabase.from("exercise_sets").update({ done: set.done }).eq("id", setId); if (error) setMessage(`Could not sync set status: ${error.message}`); }
    }
  }

  async function startWorkout() {
    if (!activeWorkoutExercises.length) { setMessage("This program has no exercises yet"); return; }
    if (workoutStartedAt === null) {
      const exerciseIds = new Set(activeWorkoutExercises.map((exercise) => exercise.id));
      const setIds = activeWorkoutExercises.flatMap((exercise) => exercise.sets.map((set) => set.id));
      setData((current) => ({ ...current, programs: current.programs.map((program) => ({ ...program, exercises: program.exercises.map((exercise) => exerciseIds.has(exercise.id) ? { ...exercise, sets: exercise.sets.map((set) => ({ ...set, done: false })) } : exercise) })) }));
      const sessionId = id();
      // This timestamp is captured only by the Start workout click handler.
      // eslint-disable-next-line react-hooks/purity
      const startedAt = Date.now();
      setWorkoutSessionId(sessionId);
      setWorkoutStartedAt(startedAt);
      const supabase = getSupabaseBrowserClient();
      if (supabase && userEmail) {
        const { data: auth } = await supabase.auth.getUser();
        if (auth.user) {
          const { error } = await supabase.from("workout_sessions").insert({ id: sessionId, user_id: auth.user.id, program_id: activeProgram.id === "starter-upper" ? null : activeProgram.id, started_at: new Date(startedAt).toISOString() });
          if (error) setMessage(`Workout started, but the session could not be saved: ${error.message}`);
          if (activeProgram.id !== "starter-upper" && setIds.length) {
            const reset = await supabase.from("exercise_sets").update({ done: false }).in("id", setIds);
            if (reset.error) setMessage(`Workout started, but previous set status could not be cleared: ${reset.error.message}`);
          }
        }
      }
      setWorkoutElapsedSeconds(0);
    }
    setShowCancelWorkoutConfirm(false);
    setWorkoutScreenVisible(true);
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  function returnToWorkoutHome() {
    setWorkoutScreenVisible(false);
    setShowCancelWorkoutConfirm(false);
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  async function cancelWorkout() {
    const sessionId = workoutSessionId;
    if (sessionId) setWorkoutLogs((logs) => logs.filter((log) => log.sessionId !== sessionId));
    const supabase = getSupabaseBrowserClient();
    if (supabase && userEmail && sessionId) {
      const { error } = await supabase.from("workout_sessions").delete().eq("id", sessionId);
      if (error) setMessage(`Workout canceled, but the session could not be deleted: ${error.message}`);
    }
    setShowCancelWorkoutConfirm(false);
    setWorkoutScreenVisible(false);
    setWorkoutStartedAt(null);
    setWorkoutSessionId(null);
    setWorkoutElapsedSeconds(0);
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  async function finishWorkout() {
    const sessionId = workoutSessionId;
    const startedAt = workoutStartedAt;
    const supabase = getSupabaseBrowserClient();
    if (supabase && userEmail && sessionId) {
      const { error } = await supabase.from("workout_sessions").update({ completed_at: new Date().toISOString(), duration_seconds: startedAt === null ? workoutElapsedSeconds : Math.max(0, Math.floor((Date.now() - startedAt) / 1000)) }).eq("id", sessionId);
      if (error) { setMessage("Could not finish saving this workout. Please try again."); return; }
    }
    setShowCancelWorkoutConfirm(false);
    setWorkoutScreenVisible(false);
    setWorkoutStartedAt(null);
    setWorkoutSessionId(null);
    setWorkoutElapsedSeconds(0);
    window.scrollTo({ top: 0, behavior: "instant" });
    setMessage("Workout completed");
  }

  async function authenticate(email: string, password: string, signup: boolean) {
    const supabase = getSupabaseBrowserClient(); if (!supabase) { setMessage("Supabase is not configured"); return; }
    const result = signup ? await supabase.auth.signUp({ email, password }) : await supabase.auth.signInWithPassword({ email, password });
    if (result.error) { setMessage(result.error.message); return; }
    setUserEmail(result.data.session?.user.email ?? ""); setModal(null);
    setMessage(signup && !result.data.session ? "Account created. Check your email to confirm it before signing in" : signup ? "Account created and signed in" : "Signed in");
  }

  async function signOut() { const supabase = getSupabaseBrowserClient(); await supabase?.auth.signOut(); setUserEmail(""); setMessage("Signed out"); }

  async function addCuratedProgram(plan: CuratedPlan) {
    const existing = data.programs.find((program) => program.name === plan.name);
    if (existing) {
      setActiveProgramId(existing.id);
      setTab("Workout");
      setMessage("This program is already in your list");
      return;
    }
    const trainingDays = plan.sessions.map((session) => session.label);
    const program: Program = {
      id: id(), name: plan.name, source: "สำเร็จรูป", goal: plan.category,
      trainingDays, createdAt: new Date().toISOString(), minutesPerSession: 60,
      exercises: plan.sessions.flatMap((session) => session.exercises.map((item) => ({
        ...makeExercise(`${session.label} :: ${item.name}`, item.group, item.sets),
        sets: Array.from({ length: item.sets }, () => ({ id: id(), weight: 0, reps: item.reps, done: false })),
      }))),
    };
    if (!await saveProgram(program)) return;
    setPreviewPlan(null);
    setSelectedCalendarDate(localDateKey(new Date()));
    setTab("Workout");
  }

  function updateCustomSetWeight(exerciseName: string, setIndex: number, value: string) {
    setCustomSetWeights((current) => {
      const weights = [...(current[exerciseName] ?? [])];
      weights[setIndex] = value;
      return { ...current, [exerciseName]: weights };
    });
  }

  function toggleCustomDay(day: string) {
    setCustomDays((current) => current.includes(day) ? current.filter((item) => item !== day) : [...current, day]);
  }

  async function createCustomProgram() {
    if (!chosen.length || !customName.trim()) { setMessage("Name the program and choose at least one exercise"); return; }
    if (!customDays.length) { setMessage("Choose at least one training day"); return; }
    const count = Math.min(8, Math.max(1, Number(customSets) || 3));
    const reps = Math.max(1, Number(customReps) || 8);
    const hasMissingWeight = chosen.some((name) => Array.from({ length: count }, (_, index) => customSetWeights[name]?.[index]).some((weight) => weight === undefined || weight.trim() === "" || !Number.isFinite(Number(weight)) || Number(weight) < 0));
    if (hasMissingWeight) { setMessage("Enter a weight for every set (use 0 for bodyweight)"); return; }
    const exercises = chosen.map((name) => ({ ...makeExercise(name, exerciseLibrary.find((item) => item.name === name)?.group ?? "Chest", count), sets: Array.from({ length: count }, (_, index) => ({ id: id(), weight: Number(customSetWeights[name][index]), reps, done: false })) }));
    const program: Program = { id: id(), name: customName.trim(), source: "สร้างเอง", goal: "Build muscle", trainingDays: customDays, createdAt: new Date().toISOString(), exercises };
    if (await saveProgram(program)) { setModal(null); setTab("Workout"); }
  }

  const filteredExercises = useMemo(() => exerciseLibrary.filter((e) => (filter === "All" || e.group === filter) && e.name.toLowerCase().includes(search.toLowerCase())), [filter, search]);
  const visiblePlans = curatedPlans.filter((plan) => plan.category === programCategory && `${plan.name} ${plan.schedule} ${plan.level}`.toLowerCase().includes(search.toLowerCase()));
  return (
    <main className="app-shell">
      {workoutScreenVisible ? <section className="training-session" aria-label="Workout screen">
        <header className="training-session-header"><button className="session-back" onClick={returnToWorkoutHome} aria-label="Return home without stopping the timer"><ArrowLeft size={19}/></button><div><span>Training</span><b>{activeProgram.name}</b></div><button className="session-cancel" onClick={()=>setShowCancelWorkoutConfirm(true)}><X size={16}/> Cancel</button></header>
        <div className="session-timer-card"><span><Clock3 size={16}/> Workout time</span><strong aria-live="off">{sessionTime}</strong><small>{activeWorkoutSession ? `Today · ${activeWorkoutSession}` : "Timer started with your workout"}</small></div>
        <div className="session-progress"><div><b>Progress</b><span>{doneCount}/{allSets.length} sets</span></div><div className="session-progress-track"><span style={{ width: `${allSets.length ? doneCount / allSets.length * 100 : 0}%` }}/></div></div>
        <div className="session-exercise-list">{activeWorkoutExercises.map((exercise, exerciseIndex) => <article className="session-exercise-card" key={exercise.id}>
          <div className="session-exercise-heading"><span className="session-exercise-index">{String(exerciseIndex + 1).padStart(2, "0")}</span><div><b>{visibleExerciseName(exercise.name)}</b><small>{exercise.group} · {exercise.sets.length} sets</small></div></div>
          <div className="session-set-list" aria-label={`Sets for ${visibleExerciseName(exercise.name)}`}>{exercise.sets.map((set, setIndex) => <button type="button" role="checkbox" aria-checked={set.done} className={`session-set ${set.done ? "done" : ""}`} key={set.id} onClick={() => void toggleSet(exercise.id, set.id)}><span className="session-set-check">{set.done && <Check size={14}/>}</span><span>Set {setIndex + 1}</span><b>{set.weight} kg</b><span>× {set.reps} reps</span></button>)}</div>
        </article>)}</div>
        {allSets.length > 0 && doneCount === allSets.length && <button className="session-finish" onClick={finishWorkout}><Check size={18}/> Finish workout</button>}
        {showCancelWorkoutConfirm && <div className="cancel-session-backdrop"><section className="cancel-session-dialog" role="alertdialog" aria-modal="true" aria-labelledby="cancel-session-title" aria-describedby="cancel-session-description"><span className="cancel-session-icon"><X size={17}/></span><h2 id="cancel-session-title">Cancel this workout?</h2><p id="cancel-session-description">This session timer will reset. To return home without stopping, use the back button.</p><div><button className="cancel-session-keep" onClick={()=>setShowCancelWorkoutConfirm(false)}>Resume</button><button className="cancel-session-confirm" onClick={cancelWorkout}>Confirm cancellation</button></div></section></div>}
      </section> : tab === "Workout" && <section className="figma-screen workout-screen">
        <header className="figma-greeting"><Image src="/assets/best-logo.png" alt="BEST" width={62} height={62} className="figma-logo"/><div><h1>Welcome back!</h1><p>Ready to train?</p></div><button className="figma-avatar" onClick={() => setTab("Profile")} aria-label="Profile"><CircleUserRound size={22}/></button></header>
        <section className="calendar-widget" aria-label="Workout calendar">
          <div className="calendar-toolbar"><div><h2>{calendarMonthLabel}</h2><p>{workoutStartedAt !== null ? "Workout in progress · calendar temporarily locked" : "Choose a training day"}</p></div><div className="calendar-controls"><button className="calendar-today" onClick={()=>setSelectedCalendarDate(todayDateKey)} disabled={workoutStartedAt !== null}>Today</button><button className="calendar-arrow" aria-label="Previous week" onClick={()=>{const next=new Date(selectedDate);next.setDate(next.getDate()-7);setSelectedCalendarDate(localDateKey(next));}} disabled={workoutStartedAt !== null}><ArrowLeft size={16}/></button><button className="calendar-arrow" aria-label="Next week" onClick={()=>{const next=new Date(selectedDate);next.setDate(next.getDate()+7);setSelectedCalendarDate(localDateKey(next));}} disabled={workoutStartedAt !== null}><ArrowRight size={16}/></button></div></div>
          <div className="figma-week" role="group" aria-label="Select a day of the week">{calendarDates.map((date)=>{const dateKey=localDateKey(date);const dayIndex=date.getDay();const hasWorkout=activeProgram.trainingDays?.length ? activeProgram.trainingDays.some((label)=>label.startsWith(weekdayNames[dayIndex])) : activeProgram.exercises.length>0;const label=new Intl.DateTimeFormat("en-US",{weekday:"long",day:"numeric",month:"long",year:"numeric"}).format(date);return <button type="button" key={dateKey} className={`figma-day ${dateKey===selectedCalendarDate?"selected":""} ${dateKey===todayDateKey?"today":""}`} aria-label={`${label}${hasWorkout?" · Workout planned":" · Rest day"}`} aria-pressed={dateKey===selectedCalendarDate} aria-current={dateKey===todayDateKey?"date":undefined} disabled={workoutStartedAt!==null} onClick={()=>setSelectedCalendarDate(dateKey)}><span>{weekdayShortNames[dayIndex]}</span><b>{date.getDate()}</b>{hasWorkout&&<i aria-hidden="true"/>}</button>})}</div>
        </section>
        <section className="figma-workout-panel"><div className="figma-panel-title"><h2>Your workout</h2><button className="figma-calorie" onClick={openNutrition}><span>🔥</span>{(calorieEstimate ?? calories) ? `${(calorieEstimate ?? calories)?.toLocaleString()} kcal` : "Calculate kcal"}</button></div>
          <article className="figma-hero"><div className="figma-hero-copy"><span className="figma-subtle">{isScheduledWorkout ? `${activeProgram.trainingDays?.length ?? 1} DAY PLAN · ${activeWorkoutExercises.length} MOVES` : "REST DAY"}</span><h3>{activeProgram.name === "Upper Body" ? "Upper" : activeProgram.name}</h3><button className="figma-go" aria-label={workoutStartedAt !== null ? "Resume your workout" : "Start workout"} onClick={() => void startWorkout()} disabled={!isScheduledWorkout || activeWorkoutExercises.length===0}>{workoutStartedAt !== null ? "Resume" : isScheduledWorkout ? "Start training" : "Rest day"} {isScheduledWorkout&&<Play size={12} fill="currentColor"/>}</button>{workoutStartedAt !== null && <small className="figma-active-timer">Training · {sessionTime}</small>}</div><ProgramArtwork name={activeProgram.name} className="program-hero-art"/></article>
          <article className="figma-exercises"><div className="figma-exercise-title"><h3>{selectedWeekday} {selectedDate.getDate()} · Exercises</h3><button onClick={()=>setTab("Program")}>Edit <ArrowRight size={13}/></button></div>
            {activeWorkoutExercises.length ? activeWorkoutExercises.map(exercise=><div className="figma-exercise" key={exercise.id}><div className="figma-exercise-main"><span>{visibleExerciseName(exercise.name)}</span><small>{exercise.sets.length} sets</small></div><button className="figma-play" aria-label={`Search YouTube Shorts for ${visibleExerciseName(exercise.name)}`} onClick={()=>window.open(`https://www.youtube.com/results?search_query=${encodeURIComponent(`${visibleExerciseName(exercise.name)} YouTube Shorts`)}`, "_blank", "noopener,noreferrer")}><Play size={12} fill="currentColor"/></button></div>) : <div className="calendar-rest-note"><b>{isScheduledWorkout ? "No exercises planned for this day" : "Rest day"}</b><span>{isScheduledWorkout ? "Edit the program to add exercises" : "Choose a marked training day"}</span></div>}
          </article>
        </section>
      </section>}

      {tab === "Program" && <section className="figma-screen figma-program-screen"><div className="program-topbar"><label className="figma-search"><Image src="/assets/program-search.png" alt="" width={19} height={19}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search programs"/></label></div><div className="figma-library-eyebrow"><span>EXPLORE</span><span>{visiblePlans.length} PLANS</span></div><div className="program-title-row"><h1>Programs</h1><div className="figma-program-actions"><button aria-label="Create your own program" onClick={()=>setModal("builder")}><Plus size={18} strokeWidth={2}/>Create</button></div></div><div className="figma-categories">{["Powerlifting","Bodybuilding","Hypertrophy"].map(cat=><button key={cat} className={programCategory===cat?"selected":""} onClick={()=>setProgramCategory(cat)}>{cat}</button>)}</div>
        <div className="figma-program-list">{visiblePlans.map((plan)=><article key={plan.id} className="figma-program-card"><span className="figma-program-thumb"><ProgramArtwork name={plan.name} className="program-thumb-art"/></span><span className="figma-routine-copy"><b>{plan.name}</b><small>{plan.sessions.length} days/week · {plan.level}</small></span><button className="figma-use-program" onClick={()=>setPreviewPlan(plan)} aria-label={`Add ${plan.name}`}><Plus size={17}/></button></article>)}</div>

      </section>}

      {tab === "Analyse" && <section className="figma-screen analyse-dashboard">
        <header className="analyse-heading"><div><h1>Progress</h1></div><span className="analyse-heading-icon"><BarChart3 size={21}/></span></header>
        <section className="analyse-week-card"><div className="analyse-section-heading"><div><span className="analyse-kicker">This week</span><h2>{new Intl.DateTimeFormat("en-US", { day: "numeric", month: "short" }).format(weekStart)} – {new Intl.DateTimeFormat("en-US", { day: "numeric", month: "short" }).format(new Date(weekEnd.getTime() - 86400000))}</h2></div><span className="analyse-week-chip">Mon – Sun</span></div>
          <div className="analyse-week-stats"><div><strong>{workoutCount}</strong><span>Training days</span></div><div><strong>{weekLogs.length}</strong><span>Sets completed</span></div><div><strong>{Math.round(weeklyVolume).toLocaleString()}</strong><span>Total volume kg·reps</span></div></div>
          <div className="analyse-chart-title"><b>Daily training volume</b><span>Weight × reps</span></div>
          <div className="analyse-volume-chart" role="img" aria-label={`Seven-day training volume chart, total ${Math.round(weeklyVolume)} kilogram-reps`}>
            {dailyTraining.map((day) => <div className="analyse-chart-day" key={localDateKey(day.date)} title={`${day.label}: ${Math.round(day.volume).toLocaleString()} kg·reps · ${day.sets} sets`}><div className="analyse-bar-space"><span className={day.volume ? "has-volume" : ""} style={{ height: `${Math.max(day.volume ? 9 : 3, day.volume / maxDailyVolume * 100)}%` }}/></div><b>{day.label}</b></div>)}
          </div>
        </section>
        <section className="analyse-card"><div className="analyse-section-heading"><div><span className="analyse-kicker">MUSCLE GROUPS</span><h2>Muscle groups</h2></div><span className="analyse-mini-count">{muscleSummary.filter((item) => item.sets > 0).length}/{muscleGroups.length}</span></div>
          <div className="analyse-muscle-list">{muscleSummary.map((item) => <div className="analyse-muscle-row" key={item.group}><span className={`analyse-muscle-dot ${item.sets ? "trained" : ""}`}/><b>{item.group}</b><div className="analyse-muscle-track"><span style={{ width: `${weekLogs.length ? Math.min(100, item.sets / Math.max(...muscleSummary.map((muscle) => muscle.sets), 1) * 100) : 0}%` }}/></div><small>{item.sets ? `${item.sets} sets` : "Not trained"}</small></div>)}</div>
          {!weekLogs.length && <p className="analyse-empty-note">Complete sets during a workout to see this week’s muscle groups and chart here.</p>}
        </section>
        <section className="analyse-card"><div className="analyse-section-heading"><div><span className="analyse-kicker">PROFILE CALCULATIONS</span><h2>Body overview</h2></div><button className="analyse-edit-link" onClick={editBodyRecord}>Edit data <ArrowRight size={14}/></button></div>
          <div className="analyse-profile-grid"><article><span>BMI</span><b>{bmi.toFixed(1)}</b><small>Weight ÷ Height²</small></article><article><span>Estimated fat mass</span><b>{fatMass.toFixed(1)} <i>kg</i></b><small>Weight × Fat {latestBody.fat}%</small></article><article><span>Estimated lean mass</span><b>{leanMass.toFixed(1)} <i>kg</i></b><small>Weight − fat mass</small></article><article><span>BMR</span><b>{basalCalories ? basalCalories.toLocaleString() : "—"} <i>kcal</i></b><small>{basalCalories ? "Mifflin–St Jeor" : "Add age and sex in the nutrition plan"}</small></article><article className="analyse-profile-wide"><span>Estimated daily energy · TDEE</span><b>{calorieEstimate ? calorieEstimate.toLocaleString() : "—"} <i>kcal</i></b><small>{calorieEstimate ? `BMR × activity factor ${calorieProfile.activity}` : "Set age, sex, and activity to calculate"}</small></article></div>
          <div className="analyse-edit-actions"><button onClick={editBodyRecord}><Plus size={15}/> Edit body measurements</button><button onClick={openNutrition}><Flame size={15}/> Adjust calories</button></div>
          <p className="analyse-disclaimer">Uses your latest height, weight, and body fat from Profile. BMI and energy are estimates, not a diagnosis.</p>
        </section>
      </section>}

      {tab === "Profile" && <section className="figma-screen profile-dashboard">
        <header className="profile-page-heading"><div><h1>Profile</h1></div><span className="profile-avatar-small"><CircleUserRound size={25}/></span></header>
        <section className="profile-identity-card"><div className="profile-identity-top"><span className={`profile-status ${userEmail ? "connected" : "local"}`}><i/>{userEmail ? "Account synced" : "Saved on this device"}</span></div><ProfileIdentity userId={userId}/><p>{userEmail || "No account connected"}</p><div className="profile-account-action">{userEmail ? <button onClick={()=>void signOut()}><LogOut size={15}/> Sign out</button> : <button onClick={()=>setModal("auth")}><LogIn size={15}/> Connect account</button>}</div></section>
        <section className="profile-section-card"><div className="profile-section-heading"><div><h2>Latest body measurements</h2></div><button onClick={()=>setTab("Analyse")}>View analysis <ArrowRight size={14}/></button></div><div className="profile-body-grid"><article><span>Height</span><b>{latestBody.height}<small>cm</small></b></article><article><span>Weight</span><b>{latestBody.weight}<small>kg</small></b></article><article><span>Muscle mass</span><b>{latestBody.muscle}<small>kg</small></b></article><article><span>Body fat</span><b>{latestBody.fat}<small>%</small></b></article></div></section>
        <section className="profile-section-card profile-program-card"><div className="profile-section-heading"><div><h2>Selected program</h2></div><Dumbbell size={18}/></div><div className="profile-current-program"><span className="profile-program-icon"><Activity size={19}/></span><div><b>{activeProgram.name}</b><small>{activeProgram.goal || "Workout program"}</small></div></div><div className="profile-program-meta"><span><Dumbbell size={13}/>{activeProgram.exercises.length} exercises</span><span><Clock3 size={13}/>{activeProgram.minutesPerSession ?? 60} min/session</span></div><button className="profile-program-link" onClick={()=>setTab("Program")}>View all programs <ArrowRight size={15}/></button></section>
        <button className="profile-analysis-link" onClick={()=>setTab("Analyse")}><span><HeartPulse size={17}/></span><div><b>Training stats and body calculations</b><small>View weekly training data</small></div><ChevronRight size={17}/></button>
      </section>}
      {!workoutScreenVisible && <nav className="bottom-nav" aria-label="Main navigation">{([ ["Program", <Dumbbell key="program"/>], ["Workout", <Activity key="workout"/>], ["Analyse", <BarChart3 key="analyse"/>], ["Profile", <UserRound key="profile"/>] ] as [Tab, ReactNode][]).map(([name, icon]) => <button key={name} className={`nav-item ${tab === name ? "active" : ""}`} onClick={() => setTab(name)}>{icon}<span>{name === "Workout" ? "Workout" : name === "Program" ? "Program" : name === "Analyse" ? "Analyse" : "Profile"}</span></button>)}</nav>}

      {message && <div className="toast" role="status"><span>{message}</span><button onClick={() => setMessage("")} aria-label="Close"><X size={16}/></button></div>}
      {!ready && <div className="loading-cover"><span className="loader"/>Preparing your data</div>}
      {previewPlan && <Modal title={previewPlan.name} onClose={() => setPreviewPlan(null)}>
        <div className="program-preview"><p className="preview-summary">{previewPlan.category} · {previewPlan.level}</p><p className="preview-schedule">{previewPlan.schedule}</p>
          {previewPlan.sessions.map(session => <section className="preview-session" key={session.label}><h3>{session.label}</h3><p>{session.focus}</p><div className="preview-exercises">{session.exercises.map((exercise, index) => <div key={index}><span><b>{exercise.name}</b><small>{exercise.group}</small></span><strong>{exercise.sets} × {exercise.reps}</strong></div>)}</div></section>)}
          <a className="preview-source" href={previewPlan.sourceUrl} target="_blank" rel="noreferrer">Source: {previewPlan.sourceName}</a>
          <button className="primary-submit" onClick={() => void addCuratedProgram(previewPlan)}>Add to My Programs <Plus size={17}/></button>
        </div>
      </Modal>}
      {modal && <Modal title={modal === "builder" ? "Create my program" : modal === "body" ? "Record body measurements" : modal === "nutrition" ? "Nutrition plan" : "BEST account"} onClose={() => setModal(null)}>
        {modal === "builder" && <div className="modal-form">
          <label className="field-label" htmlFor="program-name">Program name</label>
          <input id="program-name" value={customName} onChange={(e) => setCustomName(e.target.value)} placeholder="e.g. Upper Body"/>
          <div className="builder-section-title"><span>01</span><b>Choose exercises</b><small>{chosen.length} exercises</small></div>
          <div className="search-box"><Search size={17}/><input aria-label="Search exercises" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search exercises"/></div>
          <div className="filter-pills">{groups.map((group) => <button key={group} className={filter === group ? "selected" : ""} onClick={() => setFilter(group)}>{group}</button>)}</div>
          <div className="exercise-picker">{filteredExercises.map((exercise) => <button className={`picker-row ${chosen.includes(exercise.name) ? "picked" : ""}`} key={exercise.name} onClick={() => setChosen((items) => items.includes(exercise.name) ? items.filter((item) => item !== exercise.name) : [...items, exercise.name])}><span className="picker-icon"><Dumbbell size={17}/></span><span><b>{exercise.name}</b><small>{exercise.group}</small></span><span className="check-circle">{chosen.includes(exercise.name) && <Check size={14}/>}</span></button>)}</div>
          <div className="builder-section-title"><span>02</span><b>Set your sets and reps</b></div>
          <div className="set-config"><label>Number of sets<input aria-label="Number of sets" type="number" min="1" max="8" value={customSets} onChange={(e) => setCustomSets(e.target.value)}/></label><label>Reps per set<input aria-label="Reps per set" type="number" min="1" value={customReps} onChange={(e) => setCustomReps(e.target.value)}/></label></div>
          <section className="set-weight-editor" aria-label="Set weight for each set">
            <div className="editor-heading"><b><span className="builder-step-number">03</span>Weight for each set</b><span>kg · enter 0 for bodyweight</span></div>
            {chosen.length === 0 ? <p className="editor-empty">Choose exercises before setting weights</p> : chosen.map((name) => <div className="exercise-weight-card" key={name}><b>{name}</b><div className="weight-set-grid">{Array.from({ length: Math.min(8, Math.max(1, Number(customSets) || 3)) }, (_, index) => <label key={index}>Set {index + 1}<input aria-label={`${name} Set ${index + 1} Weight kilograms`} type="number" min="0" step="0.5" placeholder="0" value={customSetWeights[name]?.[index] ?? ""} onChange={(e) => updateCustomSetWeight(name, index, e.target.value)}/></label>)}</div></div>)}
          </section>
          <section className="training-day-editor"><div className="editor-heading"><b><span className="builder-step-number">04</span>Choose training days</b><span>Choose multiple days</span></div><div className="training-day-list">{["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"].map((day) => <button type="button" key={day} className={`training-day-chip ${customDays.includes(day) ? "selected" : ""}`} aria-pressed={customDays.includes(day)} onClick={() => toggleCustomDay(day)}>{day}</button>)}</div></section>
          <button className="primary-submit" onClick={createCustomProgram}>Save {chosen.length} exercises <ArrowRight size={17}/></button>
        </div>}
        {modal === "body" && <div className="modal-form"><p className="modal-intro">Record today’s measurements to track your progress</p>{([["weight", "Weight", "kg"], ["height", "Height", "cm"], ["muscle", "Muscle mass", "kg"], ["fat", "Body fat", "%"]] as const).map(([key, label, unit]) => <label className="field-label" key={key}>{label}<div className="input-with-unit"><input type="number" min="0" step="0.1" value={bodyDraft[key]} onChange={(e) => setBodyDraft((d) => ({ ...d, [key]: e.target.value }))}/><span>{unit}</span></div></label>)}<BodyFatCalculator height={bodyDraft.height} onUse={fat => setBodyDraft(d => ({ ...d, fat }))}/><button className="primary-submit" onClick={() => void saveBody()}>Save data <Check size={17}/></button></div>}
        {modal === "nutrition" && <div className="modal-form">
          <div className="nutrition-total"><Flame size={18}/><span>Estimated daily calorie needs</span><b>{displayedCalories?.toLocaleString() ?? "—"} kcal</b></div>
          <p className="modal-intro">Based on your latest weight of {latestBody.weight} kg and height {latestBody.height} cm on record</p>
          <label className="field-label" htmlFor="calorie-age">Age (19–78 years)<input id="calorie-age" type="number" min="19" max="78" value={calorieProfile.age} onChange={(e) => setCalorieProfile((current) => ({ ...current, age: e.target.value }))} placeholder="Enter age"/></label>
          <div className="field-label" role="group" aria-label="Sex used in the equation"><span>Sex used in the equation</span><div className="choice-row">{[["male", "Male"], ["female", "Female"], ["average", "Use average"]].map(([value, label]) => <button type="button" key={value} className={`choice-chip ${calorieProfile.sex === value ? "selected" : ""}`} aria-pressed={calorieProfile.sex === value} onClick={() => setCalorieProfile((current) => ({ ...current, sex: current.sex === value ? "" : value }))}>{label}</button>)}</div></div>
          <label className="field-label" htmlFor="calorie-activity">Overall activity level<select id="calorie-activity" value={calorieProfile.activity} onChange={(e) => setCalorieProfile((current) => ({ ...current, activity: e.target.value }))}><option value="1.2">Mostly sedentary</option><option value="1.375">Light activity · 1–3 days/week</option><option value="1.55">Moderate activity · 3–5 days/week</option><option value="1.725">Intense activity · 6–7 days/week</option></select></label>
          {calorieEstimate ? <p className="calorie-method-note">Estimated for adults using the Mifflin–St Jeor equation and activity level</p> : <p className="calorie-method-note">Enter age and select a sex used in the equation to see an estimate</p>}
          <label className="field-label" htmlFor="food-style">Meal plan style</label><select id="food-style" value={planStyle} onChange={(e) => setPlanStyle(e.target.value)}>{["Balanced", "Keto", "IF", "Low fat", "Low carb · high protein"].map((style) => <option key={style}>{style}</option>)}</select>
          {plannedMeals.length ? <>
            <div className="meal-allocation-note"><b>Allocation for {planStyle}</b><span>{mealAllocationText}</span><small>{mealAllocationDescription}</small></div>
            <div className="meal-list">{plannedMeals.map((meal) => <div className="meal-row" key={meal.name}><div className="meal-top"><b>{meal.name}<small>{meal.share}%</small></b><span>{meal.calories} kcal</span></div><p className="meal-suggestion">{meal.suggestion}</p><div className="macro-bars"><span><Wheat aria-hidden="true"/>Carbs <b>{meal.carbs} g</b></span><span><Beef aria-hidden="true"/>Protein <b>{meal.protein} g</b></span><span><Droplets aria-hidden="true"/>Fat <b>{meal.fat} g</b></span></div></div>)}</div>
            <p className="training-meal-note">{mealPlanNote}</p>
            <details className="meal-evidence"><summary>Analysis and references</summary><div className="meal-evidence-body">
              <p><b>{planStyle} plan:</b> Distribute daily protein fairly evenly across meals so each meal includes a protein source.</p>
              {planStyle === "IF" && <p>IF sets an eating window; it does not prescribe specific foods or a fixed calorie amount. This example uses two meals in a user-chosen eating window. A study of adults with metabolic syndrome found modest benefits after three months using an 8–10 hour window, while noting that longer-term outcomes need more study.</p>}
              {planStyle === "Keto" && <p>This Keto example limits carbs to 50 g/day. It does not guarantee ketosis. People taking diabetes medication or living with a medical condition should consult a clinician first.</p>}
              {planStyle === "Low fat" && <p>This plan sets fat at about 20% of calories, the lower end of the adult AMDR range (20–35%). It is a way to allocate macros, not a recommendation to eliminate essential fats.</p>}
              {planStyle === "Low carb · high protein" && <p>This example keeps carbs at or below 25% of calories and 130 g/day, with protein at 2 g/kg. The ISSN identifies 1.4–2.0 g/kg/day as sufficient for most active people.</p>}
              {planStyle === "Balanced" && <p>The 35% breakfast, 40% lunch, and 25% dinner split is a moderate example informed by research on eating earlier in the day. It is not proven ideal for everyone.</p>}
              <p>A review of nine trials found a small trend favoring more calories earlier in the day, but results varied and became inconclusive when one trial was removed. A 2024 meta-analysis included only four calorie-timing trials and rated the evidence as low certainty.</p>
              <p>The Balanced meal examples follow a plate approach: about half vegetables and fruit, one quarter whole grains, and one quarter protein. Adjust carbs and meal timing to your training schedule and preferences.</p>
              <ul>
                <li><a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC10078448/" target="_blank" rel="noreferrer">Systematic review: calories earlier in the day (9 RCTs)</a></li>
                <li><a href="https://jamanetwork.com/journals/jamanetworkopen/fullarticle/2825747" target="_blank" rel="noreferrer">JAMA Network Open: meta-analysis of meal timing trials</a></li>
                <li><a href="https://onlinelibrary.wiley.com/doi/10.1002/oby.20460" target="_blank" rel="noreferrer">trial comparing larger breakfasts and dinners</a></li>
                <li><a href="https://nutritionsource.hsph.harvard.edu/healthy-eating-plate/" target="_blank" rel="noreferrer">Harvard Healthy Eating Plate: plate-based meal guide</a></li>
                <li><a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC5477153/" target="_blank" rel="noreferrer">ISSN: protein and exercise</a></li>
                <li><a href="https://www.canada.ca/en/health-canada/services/food-nutrition/healthy-eating/dietary-reference-intakes/tables/reference-values-macronutrients.html" target="_blank" rel="noreferrer">Health Canada: adult macronutrient ranges</a></li>
                <li><a href="https://www.nih.gov/news-events/nih-research-matters/time-restricted-eating-metabolic-syndrome" target="_blank" rel="noreferrer">NIH: time-restricted eating</a></li>
              </ul>
            </div></details>
          </> : <p className="calorie-method-note">Enter your details to see an example calorie and macro split by meal</p>}
          <button className="primary-submit" onClick={() => void saveNutrition()} disabled={!calorieEstimate}>Save this plan <Check size={17}/></button>
          <small className="disclaimer">These are estimates, not medical advice. Individual needs vary.</small>
        </div>}
        {modal === "auth" && <AuthForm onSubmit={authenticate}/>}
      </Modal>}
    </main>
  );
}


function Modal({ title, children, onClose }: { title: string; children: ReactNode; onClose: () => void }) { return <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}><section className="modal-sheet" role="dialog" aria-modal="true" aria-label={title}><div className="modal-grabber"/><header className="modal-header"><button className="modal-back" onClick={onClose} aria-label="Back"><ArrowLeft size={19}/></button><h2>{title}</h2><button className="modal-close" onClick={onClose} aria-label="Close"><X size={19}/></button></header><div className="modal-body">{children}</div></section></div>; }

function AuthForm({ onSubmit }: { onSubmit: (email: string, password: string, signup: boolean) => Promise<void> }) { const [email, setEmail] = useState(""); const [password, setPassword] = useState(""); const [signup, setSignup] = useState(false); return <form className="modal-form" onSubmit={(e) => { e.preventDefault(); void onSubmit(email, password, signup); }}><div className="step-note"><LogIn size={17}/> Use Supabase Auth to sync data across devices</div><label className="field-label">Email<input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com"/></label><label className="field-label">Password<input type="password" required minLength={6} autoComplete={signup ? "new-password" : "current-password"} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="At least 6 characters"/></label><button className="primary-submit" type="submit">{signup ? "Create account" : "Sign in"} <ArrowRight size={17}/></button><button type="button" className="switch-auth" onClick={() => setSignup((v) => !v)}>{signup ? "Already have an account? Sign in" : "New here? Create an account"}</button>{!hasSupabaseConfig() && <small className="disclaimer">Set the URL and publishable key in .env.local first</small>}</form>; }
