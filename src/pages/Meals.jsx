import { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { Plus, Flame, Trash2 } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import MealForm from "@/components/meals/MealForm";

const today = format(new Date(), "yyyy-MM-dd");

const mealEmoji = { breakfast: "🌅", lunch: "☀️", dinner: "🌙", snack: "🍎" };

export default function Meals() {
  const [showForm, setShowForm] = useState(false);
  const queryClient = useQueryClient();

  const { data: meals } = useQuery({
    queryKey: ["meals-all"],
    queryFn: () => base44.entities.MealLog.list("-created_date", 50),
    initialData: [],
  });

  const createMeal = useMutation({
    mutationFn: (data) => base44.entities.MealLog.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["meals-all"] });
      queryClient.invalidateQueries({ queryKey: ["meals", today] });
      setShowForm(false);
    },
  });

  const deleteMeal = useMutation({
    mutationFn: (id) => base44.entities.MealLog.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["meals-all"] });
      queryClient.invalidateQueries({ queryKey: ["meals", today] });
    },
  });

  const todayCalories = meals.filter((m) => m.date === today).reduce((s, m) => s + (m.calories || 0), 0);

  // Group by date
  const grouped = meals.reduce((acc, m) => {
    const d = m.date || "Unknown";
    if (!acc[d]) acc[d] = [];
    acc[d].push(m);
    return acc;
  }, {});

  return (
    <div className="px-5 pt-6 space-y-5">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-foreground">Meals</h1>
        <Button size="sm" className="rounded-full bg-primary text-primary-foreground" onClick={() => setShowForm(true)}>
          <Plus className="w-4 h-4 mr-1" /> Log
        </Button>
      </div>

      <div className="bg-gradient-to-r from-orange-400/20 to-orange-400/5 rounded-2xl p-4 flex items-center gap-4">
        <div className="w-12 h-12 rounded-xl bg-orange-400/20 flex items-center justify-center">
          <Flame className="w-6 h-6 text-orange-400" />
        </div>
        <div>
          <p className="text-2xl font-bold text-foreground">{todayCalories} kcal</p>
          <p className="text-xs text-muted-foreground">Consumed today</p>
        </div>
      </div>

      <AnimatePresence>
        {showForm && (
          <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
            <MealForm onSubmit={(data) => createMeal.mutate(data)} onCancel={() => setShowForm(false)} />
          </motion.div>
        )}
      </AnimatePresence>

      <div className="space-y-5">
        {Object.entries(grouped).map(([date, items]) => (
          <div key={date}>
            <p className="text-xs text-muted-foreground font-medium mb-2 uppercase tracking-wider">
              {date === today ? "Today" : format(new Date(date), "MMM d, yyyy")}
            </p>
            <div className="space-y-2">
              {items.map((m) => (
                <div key={m.id} className="bg-card border border-border rounded-2xl p-4 flex items-center gap-3">
                  <div className="text-2xl">{mealEmoji[m.meal_type] || "🍽️"}</div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-foreground truncate">{m.name}</p>
                    <div className="flex gap-3 text-xs text-muted-foreground mt-0.5">
                      <span>{m.calories} kcal</span>
                      {m.protein > 0 && <span>P: {m.protein}g</span>}
                      {m.carbs > 0 && <span>C: {m.carbs}g</span>}
                      {m.fat > 0 && <span>F: {m.fat}g</span>}
                    </div>
                  </div>
                  <Button variant="ghost" size="icon" className="text-muted-foreground" onClick={() => deleteMeal.mutate(m.id)}>
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              ))}
            </div>
          </div>
        ))}
        {meals.length === 0 && (
          <p className="text-center text-muted-foreground text-sm py-10">No meals logged yet</p>
        )}
      </div>
    </div>
  );
}