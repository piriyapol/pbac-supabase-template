import { getTimeZones } from "@vvo/tzdb";

export type SelectOption = {
  id: string;
  label: string;
  description?: string;
};

export const JOB_TITLE_OPTIONS: SelectOption[] = [
  { id: "Platform Administrator", label: "Platform Administrator", description: "Full system operator" },
  { id: "Access Manager", label: "Access Manager", description: "Manages roles, policies, and assignments" },
  { id: "Audit Reviewer", label: "Audit Reviewer", description: "Reviews audit evidence and access history" },
  { id: "Application Member", label: "Application Member", description: "Standard signed-in user" },
  { id: "Department Lead", label: "Department Lead", description: "Owns a team or business unit" },
  { id: "Support Operator", label: "Support Operator", description: "Helps users with account and workflow issues" },
  { id: "Compliance Analyst", label: "Compliance Analyst", description: "Checks controls and records" },
  { id: "Product Manager", label: "Product Manager", description: "Owns product workflows and requirements" },
  { id: "Software Engineer", label: "Software Engineer", description: "Builds and maintains application features" },
];

export const LOCALE_OPTIONS: SelectOption[] = [
  { id: "en", label: "English", description: "en" },
  { id: "en-US", label: "English (United States)", description: "en-US" },
  { id: "en-GB", label: "English (United Kingdom)", description: "en-GB" },
  { id: "th-TH", label: "Thai (Thailand)", description: "th-TH" },
  { id: "ja-JP", label: "Japanese (Japan)", description: "ja-JP" },
  { id: "ko-KR", label: "Korean (Korea)", description: "ko-KR" },
  { id: "zh-CN", label: "Chinese (Simplified)", description: "zh-CN" },
  { id: "fr-FR", label: "French (France)", description: "fr-FR" },
  { id: "de-DE", label: "German (Germany)", description: "de-DE" },
  { id: "es-ES", label: "Spanish (Spain)", description: "es-ES" },
];

export const TIMEZONE_OPTIONS: SelectOption[] = getTimeZones({ includeUtc: true }).map((timezone) => ({
  id: timezone.name,
  label: timezone.mainCities.length > 0 ? timezone.mainCities.join(", ") : timezone.name,
  description: `${timezone.name} · ${timezone.currentTimeFormat}`,
}));
