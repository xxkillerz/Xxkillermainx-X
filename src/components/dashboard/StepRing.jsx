import { Footprints } from "lucide-react";

export default function StepRing({ steps, goal }) {
  const progress = Math.min((steps / goal) * 100, 100);
  const radius = 70;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (progress / 100) * circumference;

  return (
    <div className="relative flex items-center justify-center">
      <svg width="180" height="180" className="-rotate-90">
        <circle
          cx="90"
          cy="90"
          r={radius}
          fill="none"
          stroke="hsl(var(--secondary))"
          strokeWidth="10"
        />
        <circle
          cx="90"
          cy="90"
          r={radius}
          fill="none"
          stroke="hsl(var(--primary))"
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          className="transition-all duration-1000 ease-out"
        />
      </svg>
      <div className="absolute flex flex-col items-center">
        <Footprints className="w-6 h-6 text-primary mb-1" />
        <span className="text-3xl font-bold text-foreground">{steps.toLocaleString()}</span>
        <span className="text-xs text-muted-foreground">/ {goal.toLocaleString()} steps</span>
      </div>
    </div>
  );
}