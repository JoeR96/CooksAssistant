import type { Course } from "@/lib/db/types";

export const COURSES: { value: Course; label: string; plural: string; hint: string }[] = [
  { value: "meal", label: "Meal", plural: "Meals", hint: "Complete by itself" },
  { value: "main", label: "Main", plural: "Mains", hint: "Needs a side, like a roast chicken" },
  { value: "side", label: "Side", plural: "Sides", hint: "Goes with a main, like garlic bread or rice" },
];

export const courseInfo = (value: Course) => COURSES.find((course) => course.value === value) ?? COURSES[0];

export const isCourse = (value: string): value is Course => COURSES.some((course) => course.value === value);

/** " · Main" to follow a meal type. Empty for a complete meal, which needs no label. */
export const courseSuffix = (value: Course) => (value === "meal" ? "" : ` · ${courseInfo(value).label}`);
