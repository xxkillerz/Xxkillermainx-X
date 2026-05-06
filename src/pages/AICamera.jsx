import { useState, useRef } from "react";
import { base44 } from "@/api/base44Client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { Camera, Upload, Loader2, Check, Sparkles } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import MealForm from "@/components/meals/MealForm";

const today = format(new Date(), "yyyy-MM-dd");

export default function AICamera() {
  const [imageUrl, setImageUrl] = useState(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [result, setResult] = useState(null);
  const [showMealForm, setShowMealForm] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef(null);
  const cameraInputRef = useRef(null);
  const queryClient = useQueryClient();

  const handleFile = async (file) => {
    if (!file) return;
    setUploading(true);
    setResult(null);
    setShowMealForm(false);
    const { file_url } = await base44.integrations.Core.UploadFile({ file });
    setImageUrl(file_url);
    setUploading(false);
  };

  const analyzeImage = async () => {
    if (!imageUrl) return;
    setAnalyzing(true);
    const res = await base44.integrations.Core.InvokeLLM({
      prompt: `Analyze this food image and estimate the nutritional content. Be as accurate as possible.
Identify the food items visible and estimate total calories, protein, carbs, and fat.
Give a concise food name/description.`,
      file_urls: [imageUrl],
      response_json_schema: {
        type: "object",
        properties: {
          food_name: { type: "string", description: "Short name of the food" },
          description: { type: "string", description: "Brief description of what you see" },
          calories: { type: "number", description: "Estimated total calories" },
          protein: { type: "number", description: "Estimated protein in grams" },
          carbs: { type: "number", description: "Estimated carbs in grams" },
          fat: { type: "number", description: "Estimated fat in grams" },
          confidence: { type: "string", enum: ["low", "medium", "high"], description: "How confident you are" },
        },
      },
    });
    setResult(res);
    setAnalyzing(false);
  };

  const saveMeal = useMutation({
    mutationFn: (data) => base44.entities.MealLog.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["meals-all"] });
      queryClient.invalidateQueries({ queryKey: ["meals", today] });
      setShowMealForm(false);
      setResult(null);
      setImageUrl(null);
    },
  });

  return (
    <div className="px-5 pt-6 space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
          <Sparkles className="w-6 h-6 text-primary" /> AI Food Scanner
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Take a photo or upload an image of your food to estimate calories
        </p>
      </div>

      {/* Camera / Upload area */}
      {!imageUrl && !uploading && (
        <div className="space-y-3">
          <div
            className="border-2 border-dashed border-border rounded-2xl flex flex-col items-center justify-center py-16 cursor-pointer hover:border-primary/50 transition-colors"
            onClick={() => cameraInputRef.current?.click()}
          >
            <div className="w-16 h-16 rounded-full bg-primary/15 flex items-center justify-center mb-4">
              <Camera className="w-8 h-8 text-primary" />
            </div>
            <p className="text-sm font-medium text-foreground">Take a Photo</p>
            <p className="text-xs text-muted-foreground mt-1">Tap to open camera</p>
          </div>

          <Button
            variant="outline"
            className="w-full rounded-xl"
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload className="w-4 h-4 mr-2" /> Upload from Gallery
          </Button>

          <input
            ref={cameraInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={(e) => handleFile(e.target.files[0])}
          />
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => handleFile(e.target.files[0])}
          />
        </div>
      )}

      {uploading && (
        <div className="flex flex-col items-center py-16">
          <Loader2 className="w-8 h-8 text-primary animate-spin" />
          <p className="text-sm text-muted-foreground mt-3">Uploading image...</p>
        </div>
      )}

      {/* Preview + Analyze */}
      {imageUrl && !showMealForm && (
        <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="space-y-4">
          <div className="relative rounded-2xl overflow-hidden border border-border">
            <img src={imageUrl} alt="Food" className="w-full aspect-square object-cover" />
            <Button
              variant="secondary"
              size="sm"
              className="absolute top-3 right-3 rounded-full"
              onClick={() => { setImageUrl(null); setResult(null); }}
            >
              Retake
            </Button>
          </div>

          {!result && (
            <Button
              className="w-full bg-primary text-primary-foreground rounded-xl py-6 text-base"
              onClick={analyzeImage}
              disabled={analyzing}
            >
              {analyzing ? (
                <><Loader2 className="w-5 h-5 mr-2 animate-spin" /> Analyzing...</>
              ) : (
                <><Sparkles className="w-5 h-5 mr-2" /> Analyze Food</>
              )}
            </Button>
          )}

          <AnimatePresence>
            {result && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-card border border-border rounded-2xl p-5 space-y-4"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="text-lg font-bold text-foreground">{result.food_name}</h3>
                    <p className="text-sm text-muted-foreground mt-0.5">{result.description}</p>
                  </div>
                  <span className={`text-xs px-2 py-1 rounded-full font-medium ${
                    result.confidence === "high" ? "bg-primary/15 text-primary" :
                    result.confidence === "medium" ? "bg-yellow-400/15 text-yellow-400" :
                    "bg-red-400/15 text-red-400"
                  }`}>
                    {result.confidence} confidence
                  </span>
                </div>

                <div className="grid grid-cols-4 gap-2 text-center">
                  {[
                    { label: "Calories", value: result.calories, unit: "kcal", color: "text-orange-400" },
                    { label: "Protein", value: result.protein, unit: "g", color: "text-blue-400" },
                    { label: "Carbs", value: result.carbs, unit: "g", color: "text-primary" },
                    { label: "Fat", value: result.fat, unit: "g", color: "text-purple-400" },
                  ].map((s) => (
                    <div key={s.label} className="bg-secondary/50 rounded-xl p-3">
                      <p className={`text-xl font-bold ${s.color}`}>{s.value}</p>
                      <p className="text-[10px] text-muted-foreground uppercase">{s.label}</p>
                    </div>
                  ))}
                </div>

                <div className="flex gap-3">
                  <Button
                    variant="outline"
                    className="flex-1 rounded-xl"
                    onClick={() => { setImageUrl(null); setResult(null); }}
                  >
                    Scan Again
                  </Button>
                  <Button
                    className="flex-1 rounded-xl bg-primary text-primary-foreground"
                    onClick={() => setShowMealForm(true)}
                  >
                    <Check className="w-4 h-4 mr-1" /> Log Meal
                  </Button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      )}

      {/* Meal form pre-filled with AI data */}
      {showMealForm && result && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
          <MealForm
            initialData={{
              name: result.food_name,
              calories: String(result.calories),
              protein: String(result.protein),
              carbs: String(result.carbs),
              fat: String(result.fat),
              meal_type: "lunch",
              date: today,
            }}
            onSubmit={(data) => saveMeal.mutate({ ...data, photo_url: imageUrl })}
            onCancel={() => setShowMealForm(false)}
          />
        </motion.div>
      )}
    </div>
  );
}