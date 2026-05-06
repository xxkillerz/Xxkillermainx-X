import { format } from "date-fns";
import { Dumbbell, UtensilsCrossed } from "lucide-react";

export default function RecentActivity({ workouts, meals }) {
  const combined = [
    ...workouts.map((w) => ({ ...w, _type: "workout" })),
    ...meals.map((m) => ({ ...m, _type: "meal" })),
  ]
    .sort((a, b) => new Date(b.created_date) - new Date(a.created_date))
    .slice(0, 5);

  if (combined.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground text-sm">
        No activity yet today. Start by logging a workout or meal!
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {combined.map((item) => (
        <div key={item.id} className="flex items-center gap-3 bg-secondary/50 rounded-xl p-3">
          <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${
            item._type === "workout" ? "bg-primary/15 text-primary" : "bg-orange-400/15 text-orange-400"
          }`}>
            {item._type === "workout" ? <Dumbbell className="w-4 h-4" /> : <UtensilsCrossed className="w-4 h-4" />}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-foreground truncate">
              {item._type === "workout" ? `${item.type} workout` : item.name}
            </p>
            <p className="text-xs text-muted-foreground">
              {item._type === "workout"
                ? `${item.duration_minutes} min · ${item.calories_burned || 0} kcal burned`
                : `${item.calories} kcal · ${item.meal_type}`}
            </p>
          </div>
          <span className="text-[10px] text-muted-foreground">
            {format(new Date(item.created_date), "HH:mm")}
          </span>
        </div>
      ))}
    </div>
  );
}