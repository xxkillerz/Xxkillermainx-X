import { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { Plus, Dumbbell, Clock, Flame, Trash2 } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import WorkoutForm from "@/components/workouts/WorkoutForm";

const today = format(new Date(), "yyyy-MM-dd");

const typeEmoji = {
  walking: "🚶", running: "🏃", cycling: "🚴", strength: "💪",
  yoga: "🧘", swimming: "🏊", hiit: "⚡", other: "🏅"
};

export default function Workouts() {
  const [showForm, setShowForm] = useState(false);
  const queryClient = useQueryClient();

  const { data: workouts } = useQuery({
    queryKey: ["workouts-all"],
    queryFn: () => base44.entities.Workout.list("-created_date", 50),
    initialData: [],
  });

  const createWorkout = useMutation({
    mutationFn: (data) => base44.entities.Workout.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["workouts-all"] });
      queryClient.invalidateQueries({ queryKey: ["workouts", today] });
      setShowForm(false);
    },
  });

  const deleteWorkout = useMutation({
    mutationFn: (id) => base44.entities.Workout.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["workouts-all"] });
      queryClient.invalidateQueries({ queryKey: ["workouts", today] });
    },
  });

  const totalBurned = workouts.filter((w) => w.date === today).reduce((s, w) => s + (w.calories_burned || 0), 0);

  return (
    <div className="px-5 pt-6 space-y-5">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-foreground">Workouts</h1>
        <Button size="sm" className="rounded-full bg-primary text-primary-foreground" onClick={() => setShowForm(true)}>
          <Plus className="w-4 h-4 mr-1" /> Log
        </Button>
      </div>

      {/* Today's summary */}
      <div className="bg-gradient-to-r from-primary/20 to-primary/5 rounded-2xl p-4 flex items-center gap-4">
        <div className="w-12 h-12 rounded-xl bg-primary/20 flex items-center justify-center">
          <Flame className="w-6 h-6 text-primary" />
        </div>
        <div>
          <p className="text-2xl font-bold text-foreground">{totalBurned} kcal</p>
          <p className="text-xs text-muted-foreground">Burned today</p>
        </div>
      </div>

      <AnimatePresence>
        {showForm && (
          <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
            <WorkoutForm onSubmit={(data) => createWorkout.mutate(data)} onCancel={() => setShowForm(false)} />
          </motion.div>
        )}
      </AnimatePresence>

      <div className="space-y-3">
        {workouts.map((w) => (
          <div key={w.id} className="bg-card border border-border rounded-2xl p-4 flex items-center gap-3">
            <div className="text-2xl">{typeEmoji[w.type] || "🏅"}</div>
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-foreground capitalize">{w.type}</p>
              <div className="flex gap-3 text-xs text-muted-foreground mt-0.5">
                <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> {w.duration_minutes}m</span>
                <span className="flex items-center gap-1"><Flame className="w-3 h-3" /> {w.calories_burned || 0} kcal</span>
              </div>
              <p className="text-[10px] text-muted-foreground mt-1">{format(new Date(w.date), "MMM d, yyyy")}</p>
            </div>
            <Button variant="ghost" size="icon" className="text-muted-foreground" onClick={() => deleteWorkout.mutate(w.id)}>
              <Trash2 className="w-4 h-4" />
            </Button>
          </div>
        ))}
        {workouts.length === 0 && (
          <p className="text-center text-muted-foreground text-sm py-10">No workouts logged yet</p>
        )}
      </div>
    </div>
  );
}