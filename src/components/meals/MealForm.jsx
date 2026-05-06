import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { format } from "date-fns";
import { X } from "lucide-react";

const MEAL_TYPES = ["breakfast", "lunch", "dinner", "snack"];

export default function MealForm({ onSubmit, onCancel, initialData }) {
  const [form, setForm] = useState(initialData || {
    name: "",
    calories: "",
    protein: "",
    carbs: "",
    fat: "",
    meal_type: "lunch",
    date: format(new Date(), "yyyy-MM-dd"),
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit({
      ...form,
      calories: Number(form.calories),
      protein: form.protein ? Number(form.protein) : 0,
      carbs: form.carbs ? Number(form.carbs) : 0,
      fat: form.fat ? Number(form.fat) : 0,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 bg-card border border-border rounded-2xl p-5">
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-semibold">{initialData ? "Edit Meal" : "Log Meal"}</h3>
        <Button type="button" variant="ghost" size="icon" onClick={onCancel}><X className="w-4 h-4" /></Button>
      </div>

      <div className="space-y-2">
        <Label>Food Name</Label>
        <Input placeholder="e.g. Grilled chicken salad" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2">
          <Label>Meal Type</Label>
          <Select value={form.meal_type} onValueChange={(v) => setForm({ ...form, meal_type: v })}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              {MEAL_TYPES.map((t) => (
                <SelectItem key={t} value={t}>{t.charAt(0).toUpperCase() + t.slice(1)}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label>Calories</Label>
          <Input type="number" placeholder="350" value={form.calories} onChange={(e) => setForm({ ...form, calories: e.target.value })} required />
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <div className="space-y-2">
          <Label className="text-xs">Protein (g)</Label>
          <Input type="number" placeholder="0" value={form.protein} onChange={(e) => setForm({ ...form, protein: e.target.value })} />
        </div>
        <div className="space-y-2">
          <Label className="text-xs">Carbs (g)</Label>
          <Input type="number" placeholder="0" value={form.carbs} onChange={(e) => setForm({ ...form, carbs: e.target.value })} />
        </div>
        <div className="space-y-2">
          <Label className="text-xs">Fat (g)</Label>
          <Input type="number" placeholder="0" value={form.fat} onChange={(e) => setForm({ ...form, fat: e.target.value })} />
        </div>
      </div>

      <Button type="submit" className="w-full bg-primary text-primary-foreground rounded-xl">
        Save Meal
      </Button>
    </form>
  );
}