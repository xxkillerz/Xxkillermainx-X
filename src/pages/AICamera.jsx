import { useState, useCallback } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Search, Utensils, Plus } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import MealForm from "@/components/meals/MealForm";

const today = format(new Date(), "yyyy-MM-dd");

export default function AICamera() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [selected, setSelected] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const queryClient = useQueryClient();

  const search = useCallback(async (q) => {
    setQuery(q);
    setSelected(null);
    setShowForm(false);
    if (!q.trim()) { setResults([]); return; }
    const res = await fetch(`/api/search_food?q=${encodeURIComponent(q)}`);
    const data = await res.json();
    setResults(data);
  }, []);

  const pick = (food) => {
    setSelected(food);
    setResults([]);
    setShowForm(true);
  };

  const saveMeal = useMutation({
    mutationFn: (data) =>
      fetch("/api/meal_logs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      }).then((r) => r.json()),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["meals-all"] });
      queryClient.invalidateQueries({ queryKey: ["meals", today] });
      setShowForm(false);
      setSelected(null);
      setQuery("");
    },
  });

  return (
    <div className="px-5 pt-6 space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
          <Utensils className="w-6 h-6 text-primary" /> Food Search
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Search for a food to get instant nutrition estimates
        </p>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input
          className="pl-9 rounded-xl bg-card border-border"
          placeholder="e.g. chicken breast, pizza, banana..."
          value={query}
          onChange={(e) => search(e.target.value)}
          autoFocus
        />
      </div>

      <AnimatePresence>
        {results.length > 0 && !showForm && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="space-y-2"
          >
            {results.map((food, i) => (
              <motion.button
                key={food.name}
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.04 }}
                onClick={() => pick(food)}
                className="w-full bg-card border border-border rounded-2xl p-4 flex items-center gap-3 text-left hover:border-primary/40 hover:bg-primary/5 transition-colors"
              >
                <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0">
                  <Utensils className="w-5 h-5 text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-foreground text-sm truncate">{food.name}</p>
                  <div className="flex gap-3 text-xs text-muted-foreground mt-0.5">
                    <span className="text-orange-400 font-medium">{food.calories} kcal</span>
                    <span>P: {food.protein}g</span>
                    <span>C: {food.carbs}g</span>
                    <span>F: {food.fat}g</span>
                  </div>
                </div>
                <Plus className="w-4 h-4 text-muted-foreground flex-shrink-0" />
              </motion.button>
            ))}
          </motion.div>
        )}

        {query.trim() && results.length === 0 && !showForm && (
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-center text-muted-foreground text-sm py-6"
          >
            No matches — try a different name or log it manually below
          </motion.p>
        )}
      </AnimatePresence>

      {query.trim() && results.length === 0 && !showForm && (
        <Button
          variant="outline"
          className="w-full rounded-xl"
          onClick={() =>
            pick({ name: query, calories: 0, protein: 0, carbs: 0, fat: 0 })
          }
        >
          <Plus className="w-4 h-4 mr-2" /> Log "{query}" manually
        </Button>
      )}

      <AnimatePresence>
        {showForm && selected && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            <MealForm
              initialData={{
                name: selected.name,
                calories: String(selected.calories),
                protein: String(selected.protein),
                carbs: String(selected.carbs),
                fat: String(selected.fat),
                meal_type: "lunch",
                date: today,
              }}
              onSubmit={(data) => saveMeal.mutate(data)}
              onCancel={() => { setShowForm(false); setSelected(null); }}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
