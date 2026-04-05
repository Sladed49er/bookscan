export const LOB_LABELS: Record<string, string> = {
  PERSONAL_AUTO: "Personal Auto",
  HOMEOWNERS: "Homeowners",
  RENTERS: "Renters",
  UMBRELLA: "Umbrella",
  LIFE: "Life",
  HEALTH: "Health",
  DISABILITY: "Disability",
  COMMERCIAL_AUTO: "Commercial Auto",
  COMMERCIAL_PROPERTY: "Commercial Property",
  GENERAL_LIABILITY: "General Liability",
  WORKERS_COMP: "Workers Comp",
  PROFESSIONAL_LIABILITY: "Professional Liability",
  BOP: "Business Owners Policy",
  CYBER: "Cyber",
  EPLI: "EPLI",
  FLOOD: "Flood",
  BOAT: "Boat",
  MOTORCYCLE: "Motorcycle",
  RV: "RV",
  OTHER: "Other",
};

export const PRIORITY_COLORS: Record<string, string> = {
  HIGH: "text-red-600 bg-red-50 border-red-200",
  MEDIUM: "text-amber-600 bg-amber-50 border-amber-200",
  LOW: "text-green-600 bg-green-50 border-green-200",
};

export const STATUS_COLORS: Record<string, string> = {
  NEW: "text-blue-600 bg-blue-50 border-blue-200",
  CONTACTED: "text-purple-600 bg-purple-50 border-purple-200",
  CONVERTED: "text-green-600 bg-green-50 border-green-200",
  DISMISSED: "text-gray-600 bg-gray-50 border-gray-200",
};

export const ANALYSIS_STATUS_COLORS: Record<string, string> = {
  PENDING: "text-gray-600 bg-gray-50",
  PROCESSING: "text-blue-600 bg-blue-50",
  COMPLETED: "text-green-600 bg-green-50",
  FAILED: "text-red-600 bg-red-50",
};

export const CHART_COLORS = [
  "hsl(210, 80%, 55%)",
  "hsl(160, 60%, 45%)",
  "hsl(30, 80%, 55%)",
  "hsl(280, 60%, 55%)",
  "hsl(350, 70%, 55%)",
  "hsl(190, 70%, 50%)",
  "hsl(50, 80%, 50%)",
  "hsl(130, 50%, 45%)",
  "hsl(0, 60%, 50%)",
  "hsl(240, 50%, 55%)",
];

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatNumber(num: number): string {
  return new Intl.NumberFormat("en-US").format(num);
}

export function formatPercent(num: number): string {
  return `${num.toFixed(1)}%`;
}
