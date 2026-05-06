import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { format } from "date-fns";
import { X } from "lucide-react";

const WORKOUT_TYPES = ["walking", "running", "cycling", "strength", "yoga", "swimming", "hiit", "other"];
const CALORIE_RATES = { walking: 5, running: 11, cycling: 8, strength: 7, yoga: 3, swimming: 10, hiit: 12, other: 6 };

export default function WorkoutForm({ onSubmit, onCancel }) {
  const [form, setForm] = useState({
    type: "walking",
    duration_minutes: "",
    steps: "",
    notes: "",
    date: format(new Date(), "yyyy-MM-dd"),
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    const duration = Number(form.duration_minutes);
    const caloriesBurned = Math.round(duration * (CALORIE_RATES[form.type] || 6));
    onSubmit({
      ...form,
      duration_minutes: duration,
      steps: form.steps ? Number(form.steps) : 0,
      calories_burned: caloriesBurned,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 bg-card border border-border rounded-2xl p-5">
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-semibold">Log Workout</h3>
        <Button type="button" variant="ghost" size="icon" onClick={onCancel}>
          <X className="w-4 h-4" />
        </Button>
      </div>

      <div className="space-y-2">
        <Label>Workout Type</Label>
        <Select value={form.type} onValueChange={(v) => setForm({ ...form, type: v })}>
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>
            {WORKOUT_TYPES.map((t) => (
              <SelectItem key={t} value={t}>{t.charAt(0).toUpperCase() + t.slice(1)}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2">
          <Label>Duration (min)</Label>
          <Input
            type="number"
            placeholder="30"
            value={form.duration_minutes}
            onChange={(e) => setForm({ ...form, duration_minutes: e.target.value })}
            required
          />
        </div>
        <div className="space-y-2">
          <Label>Steps (optional)</Label>
          <Input
            type="number"
            placeholder="0"
            value={form.steps}
            onChange={(e) => setForm({ ...form, steps: e.target.value })}
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label>Notes</Label>
        <Textarea
          placeholder="How did it feel?"
          value={form.notes}
          onChange={(e) => setForm({ ...form, notes: e.target.value })}
          className="h-20"
        />
      </div>

      <Button type="submit" className="w-full bg-primary text-primary-foreground rounded-xl">
        Save Workout
      </Button>
    </form>
  );
}