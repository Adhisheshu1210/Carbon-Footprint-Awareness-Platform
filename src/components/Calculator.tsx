import React, { useState } from "react";
import { OnboardingAnswers } from "../types";
import { 
  Home, 
  Car, 
  Flame, 
  ChevronLeft, 
  ChevronRight, 
  Heart, 
  ShoppingBag,
  Sparkles,
  Zap
} from "lucide-react";

interface CalculatorProps {
  initialAnswers?: OnboardingAnswers | null;
  onCalculationComplete: (profile: any) => void;
  onCancel?: () => void;
}

export default function Calculator({ initialAnswers, onCalculationComplete, onCancel }: CalculatorProps) {
  const [step, setStep] = useState<number>(1);
  const totalSteps = 4;

  const [answers, setAnswers] = useState<OnboardingAnswers>({
    electricityKwh: initialAnswers?.electricityKwh ?? 350,
    heatingFuel: initialAnswers?.heatingFuel ?? "gas",
    weeklyCarMileage: initialAnswers?.weeklyCarMileage ?? 120,
    carType: initialAnswers?.carType ?? "gasoline",
    shortFlights: initialAnswers?.shortFlights ?? 4,
    longFlights: initialAnswers?.longFlights ?? 1,
    dietType: initialAnswers?.dietType ?? "omnivore",
    monthlyShoppingSpend: initialAnswers?.monthlyShoppingSpend ?? 250,
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Field change handler
  const updateField = (field: keyof OnboardingAnswers, value: any) => {
    setAnswers((prev) => ({ ...prev, [field]: value }));
  };

  const handleNext = () => {
    if (step < totalSteps) {
      setStep(step + 1);
    } else {
      submitCalculate();
    }
  };

  const handleBack = () => {
    if (step > 1) {
      setStep(step - 1);
    }
  };

  const submitCalculate = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/calculate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(answers),
      });
      const data = await response.json();
      if (data.success) {
        onCalculationComplete(data.profile);
      } else {
        setError(data.error || "An error occurred during calculations.");
      }
    } catch (err) {
      setError("Unable to connect to server. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-2xl mx-auto bg-white rounded-2xl border border-slate-100 shadow-xl overflow-hidden">
      {/* Dynamic Header Step Indicator */}
      <div className="bg-slate-50 border-b border-slate-100 px-6 py-5 flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold text-slate-800 tracking-tight flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-emerald-600 animate-pulse" />
            EcoTrace Carbon Advisor
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Let's examine your habits and forecast your annual MTCO2e emissions.
          </p>
        </div>
        <div className="text-right">
          <span className="text-sm font-medium text-emerald-600">
            Step {step} of {totalSteps}
          </span>
          <div className="flex gap-1 mt-2 justify-end">
            {Array.from({ length: totalSteps }).map((_, i) => (
              <div
                key={i}
                className={`h-1.5 rounded-full transition-all duration-300 ${
                  i < step ? "w-6 bg-emerald-600" : "w-1.5 bg-slate-200"
                }`}
              />
            ))}
          </div>
        </div>
      </div>

      <div className="p-8">
        {error && (
          <div className="mb-6 p-4 bg-red-50 text-red-700 text-sm rounded-lg border border-red-100">
            {error}
          </div>
        )}

        {/* STEP 1: HOUSING */}
        {step === 1 && (
          <div className="space-y-6">
            <div className="flex items-center gap-3 pb-2 border-b border-slate-100">
              <div className="p-2.5 bg-emerald-50 text-emerald-700 rounded-lg">
                <Home className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-slate-800">Housing & Home Energy</h3>
                <p className="text-xs text-slate-500">Electricity grids and winter/ambient climate control fuels.</p>
              </div>
            </div>

            {/* Monthly Electricity Input */}
            <div>
              <div className="flex justify-between items-center mb-2">
                <label className="text-sm font-medium text-slate-700 flex items-center gap-1.5">
                  <Zap className="w-4 h-4 text-amber-500" />
                  Monthly Electricity Usage
                </label>
                <span className="text-sm font-semibold text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded">
                  {answers.electricityKwh} kWh/mo
                </span>
              </div>
              <input
                type="range"
                min="0"
                max="1200"
                step="20"
                value={answers.electricityKwh}
                onChange={(e) => updateField("electricityKwh", parseInt(e.target.value))}
                className="w-full h-2 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-emerald-600 focus:outline-none"
              />
              <div className="flex justify-between text-[11px] text-slate-400 mt-1">
                <span>0 kWh (Clean / Off-grid)</span>
                <span>350 kWh (US Avg Apt)</span>
                <span>800 kWh (US Avg House)</span>
                <span>1200+ kWh (Large Estate)</span>
              </div>
            </div>

            {/* Heating Fuel Type */}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2 flex items-center gap-1.5">
                <Flame className="w-4 h-4 text-orange-500" />
                Primary Heating Fuel
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {[
                  { id: "gas", label: "Natural Gas", desc: "Common clean combustion, average emissions." },
                  { id: "oil", label: "Heating Oil", desc: "Heavy fossil fuel, high local carbon footprint." },
                  { id: "propane", label: "Propane/LPG", desc: "Moderate bottled clean gas fuel." },
                  { id: "electric", label: "Electric Heat / Heat Pump", desc: "Powered by the electrical grid." },
                  { id: "none", label: "Solar, Geothermal or Wood", desc: "Zero or highly renewably sourced." },
                ].map((fuel) => (
                  <button
                    key={fuel.id}
                    type="button"
                    onClick={() => updateField("heatingFuel", fuel.id)}
                    className={`text-left p-3.5 rounded-xl border transition-all duration-200 ${
                      answers.heatingFuel === fuel.id
                        ? "border-emerald-500 bg-emerald-50/50 ring-2 ring-emerald-500/10"
                        : "border-slate-200 bg-white hover:border-slate-300"
                    }`}
                  >
                    <span className="block text-sm font-semibold text-slate-800">{fuel.label}</span>
                    <span className="block text-xs text-slate-400 mt-0.5 leading-normal">{fuel.desc}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* STEP 2: TRANSPORT */}
        {step === 2 && (
          <div className="space-y-6">
            <div className="flex items-center gap-3 pb-2 border-b border-slate-100">
              <div className="p-2.5 bg-emerald-50 text-emerald-700 rounded-lg">
                <Car className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-slate-800">Transport & Commuting</h3>
                <p className="text-xs text-slate-500">Weekly roadway commutes and long-range airborne flights.</p>
              </div>
            </div>

            {/* Weekly Car Mileage slider */}
            <div>
              <div className="flex justify-between items-center mb-2">
                <label className="text-sm font-medium text-slate-700">Weekly Car Mileage</label>
                <span className="text-sm font-semibold text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded">
                  {answers.weeklyCarMileage} miles/week
                </span>
              </div>
              <input
                type="range"
                min="0"
                max="600"
                step="10"
                value={answers.weeklyCarMileage}
                onChange={(e) => updateField("weeklyCarMileage", parseInt(e.target.value))}
                className="w-full h-2 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-emerald-600 focus:outline-none"
              />
              <div className="flex justify-between text-[11px] text-slate-400 mt-1">
                <span>0 miles (No car/Walking)</span>
                <span>120 miles (National Average)</span>
                <span>350 miles (Long-distance commute)</span>
                <span>600+ miles</span>
              </div>
            </div>

            {/* Engine Type (only toggle if has mileage) */}
            {answers.weeklyCarMileage > 0 && (
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Vehicle Fuel Category</label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {[
                    { id: "gasoline", label: "Gasoline", rate: "High" },
                    { id: "diesel", label: "Diesel", rate: "Heavy" },
                    { id: "hybrid", label: "Hybrid", rate: "Low" },
                    { id: "electric", label: "Electric/EV", rate: "Minimal" },
                  ].map((engine) => (
                    <button
                      key={engine.id}
                      type="button"
                      onClick={() => updateField("carType", engine.id)}
                      className={`py-2 px-3 rounded-lg border text-center transition-all duration-150 ${
                        answers.carType === engine.id
                          ? "border-emerald-500 bg-emerald-50 text-emerald-800 font-medium"
                          : "border-slate-200 text-slate-600 hover:border-slate-300 text-sm"
                      }`}
                    >
                      <span className="block text-sm font-semibold">{engine.label}</span>
                      <span className="text-[10px] opacity-70 block">{engine.rate} Offset</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Air Travel section */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Short-haul Flights <span className="text-xs text-slate-400">(Under 3 hours)</span>
                </label>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => updateField("shortFlights", Math.max(0, answers.shortFlights - 1))}
                    className="p-2 border border-slate-200 rounded-lg hover:bg-slate-50 text-slate-600 font-bold"
                  >
                    -
                  </button>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={answers.shortFlights}
                    onChange={(e) => updateField("shortFlights", Math.max(0, parseInt(e.target.value) || 0))}
                    className="w-16 text-center border border-slate-200 rounded-lg py-1.5 text-slate-800 font-semibold focus:border-emerald-500 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => updateField("shortFlights", answers.shortFlights + 1)}
                    className="p-2 border border-slate-200 rounded-lg hover:bg-slate-50 text-slate-600 font-bold"
                  >
                    +
                  </button>
                  <span className="text-xs text-slate-400">/ year</span>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Long-haul Flights <span className="text-xs text-slate-400">(Over 3 hours)</span>
                </label>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => updateField("longFlights", Math.max(0, answers.longFlights - 1))}
                    className="p-2 border border-slate-200 rounded-lg hover:bg-slate-50 text-slate-600 font-bold"
                  >
                    -
                  </button>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={answers.longFlights}
                    onChange={(e) => updateField("longFlights", Math.max(0, parseInt(e.target.value) || 0))}
                    className="w-16 text-center border border-slate-200 rounded-lg py-1.5 text-slate-800 font-semibold focus:border-emerald-500 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => updateField("longFlights", answers.longFlights + 1)}
                    className="p-2 border border-slate-200 rounded-lg hover:bg-slate-50 text-slate-600 font-bold"
                  >
                    +
                  </button>
                  <span className="text-xs text-slate-400">/ year</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* STEP 3: FOOD */}
        {step === 3 && (
          <div className="space-y-6">
            <div className="flex items-center gap-3 pb-2 border-b border-slate-100">
              <div className="p-2.5 bg-emerald-50 text-emerald-700 rounded-lg">
                <Heart className="w-5 h-5 text-emerald-600" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-slate-800">Dietary Preferences</h3>
                <p className="text-xs text-slate-500">The carbon cost of land, feed, fertilizers, and logistics.</p>
              </div>
            </div>

            {/* Diet choices selection list */}
            <div className="space-y-3">
              {[
                {
                  id: "vegan",
                  emoji: "🌱",
                  label: "Vegan / Plant-Based Only",
                  desc: "Zero meat or dairy. Lowest overall greenhouse gas intensity (~0.9 tons CO2e/yr).",
                },
                {
                  id: "vegetarian",
                  emoji: "🧀",
                  label: "Vegetarian",
                  desc: "Includes milk, cheese, and eggs, but strictly no meats (~1.4 tons CO2e/yr).",
                },
                {
                  id: "omnivore",
                  emoji: "🍗",
                  label: "Omnivore / Balanced Diet",
                  desc: "Standard diet featuring typical chicken, seafood, and moderate meats (~2.2 tons CO2e/yr).",
                },
                {
                  id: "meat_heavy",
                  emoji: "🥩",
                  label: "Meat-Heavy Devotee",
                  desc: "Heavy emphasis on beef, lamb, pork, or game multiples (~3.4 tons CO2e/yr).",
                },
              ].map((diet) => (
                <button
                  key={diet.id}
                  type="button"
                  onClick={() => updateField("dietType", diet.id)}
                  className={`w-full text-left p-4 rounded-xl border flex items-center gap-4 transition-all duration-200 ${
                    answers.dietType === diet.id
                      ? "border-emerald-500 bg-emerald-50/50 ring-2 ring-emerald-500/10"
                      : "border-slate-200 bg-white hover:border-slate-300"
                  }`}
                >
                  <span className="text-4xl">{diet.emoji}</span>
                  <div>
                    <span className="block text-sm font-semibold text-slate-800">{diet.label}</span>
                    <span className="block text-xs text-slate-500 mt-0.5 leading-normal">{diet.desc}</span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* STEP 4: CONSUMPTION */}
        {step === 4 && (
          <div className="space-y-6">
            <div className="flex items-center gap-3 pb-2 border-b border-slate-100">
              <div className="p-2.5 bg-emerald-50 text-emerald-700 rounded-lg">
                <ShoppingBag className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-slate-800">Shopping & Consumer Behavior</h3>
                <p className="text-xs text-slate-500">Upstream carbon embedded in manufacturing, supply chains, and delivery.</p>
              </div>
            </div>

            {/* Monthly Budget Input */}
            <div>
              <div className="flex justify-between items-center mb-2">
                <label className="text-sm font-medium text-slate-700">Monthly General Retail Shopping</label>
                <span className="text-sm font-semibold text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded">
                  ${answers.monthlyShoppingSpend} / month
                </span>
              </div>
              <input
                type="range"
                min="0"
                max="1000"
                step="25"
                value={answers.monthlyShoppingSpend}
                onChange={(e) => updateField("monthlyShoppingSpend", parseInt(e.target.value))}
                className="w-full h-2 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-emerald-600 focus:outline-none"
              />
              <div className="flex justify-between text-[11px] text-slate-400 mt-1">
                <span>$0 (Zero-waste focus)</span>
                <span>$250 (Average individual)</span>
                <span>$600 (Frequent shopping)</span>
                <span>$1000+ (High luxury consumption)</span>
              </div>
            </div>

            <div className="bg-emerald-50/30 rounded-xl p-4 border border-emerald-100/50 mt-4">
              <div className="flex gap-3">
                <Sparkles className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                <p className="text-xs text-emerald-800 leading-relaxed">
                  <strong>Did you know?</strong> Traditional consumer electronics and retail apparel contribute up to 
                  <strong> 12% of individual global carbon footprints</strong> through manufacturing and ocean transport 
                  containers. EcoTrace factors this lifecycle cost to give you an extraordinarily accurate scorecard.
                </p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Button actions bar */}
      <div className="bg-slate-50 border-t border-slate-100 px-8 py-5 flex items-center justify-between">
        <div>
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="text-sm font-medium text-slate-500 hover:text-slate-800"
            >
              Cancel
            </button>
          )}
        </div>
        <div className="flex gap-3">
          {step > 1 && (
            <button
              type="button"
              onClick={handleBack}
              disabled={loading}
              className="flex items-center gap-1.5 px-4 py-2 border border-slate-200 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-100 transition-colors disabled:opacity-50"
            >
              <ChevronLeft className="w-4 h-4" />
              Back
            </button>
          )}

          <button
            type="button"
            onClick={handleNext}
            disabled={loading}
            className="flex items-center gap-1.5 px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-semibold shadow-sm shadow-emerald-600/10 hover:shadow-emerald-600/20 transition-all duration-150 disabled:opacity-70"
          >
            {loading ? "Calculating..." : step === totalSteps ? "Finish & Compute" : "Next Category"}
            {step < totalSteps && <ChevronRight className="w-4 h-4" />}
          </button>
        </div>
      </div>
    </div>
  );
}
