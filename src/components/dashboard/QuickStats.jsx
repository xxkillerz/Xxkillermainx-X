import { Flame, Dumbbell, Droplets } from "lucide-react";

export default function QuickStats({ caloriesIn, caloriesBurned, water }) {
  const stats = [
    { icon: Flame, label: "Eaten", value: `${caloriesIn}`, unit: "kcal", color: "text-orange-400" },
    { icon: Dumbbell, label: "Burned", value: `${caloriesBurned}`, unit: "kcal", color: "text-primary" },
    { icon: Droplets, label: "Water", value: `${water}`, unit: "glasses", color: "text-blue-400" },
  ];

  return (
    <div className="grid grid-cols-3 gap-3">
      {stats.map((stat) => (
        <div key={stat.label} className="bg-card rounded-2xl p-3 border border-border text-center">
          <stat.icon className={`w-5 h-5 mx-auto mb-1 ${stat.color}`} />
          <p className="text-lg font-bold text-foreground">{stat.value}</p>
          <p className="text-[10px] text-muted-foreground uppercase tracking-wider">{stat.label}</p>
        </div>
      ))}
    </div>
  );
}