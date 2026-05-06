import { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { Plus, Minus } from "lucide-react";
import { Button } from "@/components/ui/button";
import StepRing from "@/components/dashboard/StepRing";
import QuickStats from "@/components/dashboard/QuickStats";
import RecentActivity from "@/components/dashboard/RecentActivity";

const today = format(new Date(), "yyyy-MM-dd");

export default function Dashboard() {
  const queryClient = useQueryClient();

  const { data: dailyLogs } = useQuery({
    queryKey: ["dailyLog", today],
    queryFn: () => base44.entities.DailyLog.filter({ date: today }),
    initialData: [],
  });

  const { data: todayWorkouts } = useQuery({
    queryKey: ["workouts", today],
    queryFn: () => base44.entities.Workout.filter({ date: today }),
    initialData: [],
  });

  const { data: todayMeals } = useQuery({
    queryKey: ["meals", today],
    queryFn: () => base44.entities.MealLog.filter({ date: today }),
    initialData: [],
  });

  const dailyLog = dailyLogs[0];
  const steps = dailyLog?.steps || 0;
  const stepGoal = dailyLog?.step_goal || 10000;
  const water = dailyLog?.water_glasses || 0;

  const totalCaloriesIn = todayMeals.reduce((sum, m) => sum + (m.calories || 0), 0);
  const totalCaloriesBurned = todayWorkouts.reduce((sum, w) => sum + (w.calories_burned || 0), 0);

  const upsertLog = useMutation({
    mutationFn: async (data) => {
      if (dailyLog) {
        return base44.entities.DailyLog.update(dailyLog.id, data);
      } else {
        return base44.entities.DailyLog.create({ date: today, step_goal: 10000, ...data });
      }
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["dailyLog", today] }),
  });

  const addSteps = (amount) => {
    upsertLog.mutate({ steps: Math.max(0, steps + amount) });
  };

  const addWater = () => {
    upsertLog.mutate({ water_glasses: water + 1 });
  };

  return (
    <div className="px-5 pt-6 space-y-6">
      {/* Header */}
      <div>
        <p className="text-muted-foreground text-sm">Today</p>
        <h1 className="text-2xl font-bold text-foreground">{format(new Date(), "EEEE, MMM d")}</h1>
      </div>

      {/* Step Ring */}
      <div className="flex flex-col items-center gap-4">
        <StepRing steps={steps} goal={stepGoal} />
        <div className="flex items-center gap-3">
          <Button
            size="sm"
            variant="secondary"
            className="rounded-full w-9 h-9 p-0"
            onClick={() => addSteps(-500)}
          >
            <Minus className="w-4 h-4" />
          </Button>
          <span className="text-xs text-muted-foreground font-medium">±500 steps</span>
          <Button
            size="sm"
            className="rounded-full w-9 h-9 p-0 bg-primary text-primary-foreground"
            onClick={() => addSteps(500)}
          >
            <Plus className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {/* Quick Stats */}
      <QuickStats caloriesIn={totalCaloriesIn} caloriesBurned={totalCaloriesBurned} water={water} />

      {/* Water Button */}
      <Button
        variant="outline"
        className="w-full rounded-xl border-blue-400/30 text-blue-400 hover:bg-blue-400/10"
        onClick={addWater}
      >
        <Plus className="w-4 h-4 mr-2" /> Add Glass of Water
      </Button>

      {/* Recent Activity */}
      <div>
        <h2 className="text-lg font-semibold mb-3 text-foreground">Recent Activity</h2>
        <RecentActivity workouts={todayWorkouts} meals={todayMeals} />
      </div>
    </div>
  );
}