export interface OnboardingAnswers {
  electricityKwh: number;
  heatingFuel: 'gas' | 'oil' | 'propane' | 'electric' | 'none';
  weeklyCarMileage: number;
  carType: 'gasoline' | 'diesel' | 'hybrid' | 'electric' | 'none';
  shortFlights: number;
  longFlights: number;
  dietType: 'vegan' | 'vegetarian' | 'omnivore' | 'meat_heavy';
  monthlyShoppingSpend: number;
}

export interface CarbonBreakdown {
  housing: number;     // in MTCO2e per year
  transport: number;   // in MTCO2e per year
  food: number;        // in MTCO2e per year
  consumption: number; // in MTCO2e per year
  total: number;       // in MTCO2e per year
}

export interface LoggedAction {
  id: string;
  actionId: string;
  actionName: string;
  category: 'housing' | 'transport' | 'food' | 'consumption';
  co2SavedKg: number;  // Saved kilograms of CO2
  timestamp: string;   // ISO string format
}

export interface HabitDefinition {
  id: string;
  name: string;
  category: 'housing' | 'transport' | 'food' | 'consumption';
  co2SavedKg: number;
  icon: string;
  description: string;
}

export interface BadgeDefinition {
  id: string;
  name: string;
  description: string;
  icon: string;
  color: string;
}

export interface UserProfile {
  onboarded: boolean;
  answers: OnboardingAnswers;
  breakdown: CarbonBreakdown;
  streak: number;
  lastLoggedDate: string | null; // YYYY-MM-DD
  loggedActions: LoggedAction[];
  badges: string[];
}
