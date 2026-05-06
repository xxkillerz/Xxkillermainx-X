import express from "express";
import cors from "cors";
import multer from "multer";
import pg from "pg";
import { OpenAI } from "openai";
import { readFileSync } from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const { Pool } = pg;

const app = express();
const PORT = 3001;

app.use(cors());
app.use(express.json());
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

const upload = multer({ dest: "uploads/" });

// --- MealLog ---

app.get("/api/meal_logs", async (req, res) => {
  try {
    const { date } = req.query;
    let query, params;
    if (date) {
      query = "SELECT * FROM meal_logs WHERE date = $1 ORDER BY created_date DESC";
      params = [date];
    } else {
      query = "SELECT * FROM meal_logs ORDER BY created_date DESC LIMIT 50";
      params = [];
    }
    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post("/api/meal_logs", async (req, res) => {
  try {
    const { name, calories, protein = 0, carbs = 0, fat = 0, meal_type = "snack", photo_url = null, date } = req.body;
    const result = await pool.query(
      "INSERT INTO meal_logs (name, calories, protein, carbs, fat, meal_type, photo_url, date) VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *",
      [name, calories, protein, carbs, fat, meal_type, photo_url, date]
    );
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete("/api/meal_logs/:id", async (req, res) => {
  try {
    await pool.query("DELETE FROM meal_logs WHERE id = $1", [req.params.id]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- Workouts ---

app.get("/api/workouts", async (req, res) => {
  try {
    const { date } = req.query;
    let query, params;
    if (date) {
      query = "SELECT * FROM workouts WHERE date = $1 ORDER BY created_date DESC";
      params = [date];
    } else {
      query = "SELECT * FROM workouts ORDER BY created_date DESC LIMIT 50";
      params = [];
    }
    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post("/api/workouts", async (req, res) => {
  try {
    const { type, duration_minutes, calories_burned = 0, notes = null, date } = req.body;
    const result = await pool.query(
      "INSERT INTO workouts (type, duration_minutes, calories_burned, notes, date) VALUES ($1,$2,$3,$4,$5) RETURNING *",
      [type, duration_minutes, calories_burned, notes, date]
    );
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete("/api/workouts/:id", async (req, res) => {
  try {
    await pool.query("DELETE FROM workouts WHERE id = $1", [req.params.id]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- DailyLog ---

app.get("/api/daily_logs", async (req, res) => {
  try {
    const { date } = req.query;
    if (!date) return res.json([]);
    const result = await pool.query("SELECT * FROM daily_logs WHERE date = $1", [date]);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post("/api/daily_logs", async (req, res) => {
  try {
    const { date, steps = 0, step_goal = 10000, water_glasses = 0 } = req.body;
    const result = await pool.query(
      `INSERT INTO daily_logs (date, steps, step_goal, water_glasses)
       VALUES ($1,$2,$3,$4)
       ON CONFLICT (date) DO UPDATE SET steps=$2, step_goal=$3, water_glasses=$4, updated_at=NOW()
       RETURNING *`,
      [date, steps, step_goal, water_glasses]
    );
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put("/api/daily_logs/:id", async (req, res) => {
  try {
    const fields = req.body;
    const sets = Object.keys(fields).map((k, i) => `${k}=$${i + 2}`).join(", ");
    const values = Object.values(fields);
    const result = await pool.query(
      `UPDATE daily_logs SET ${sets}, updated_at=NOW() WHERE id=$1 RETURNING *`,
      [req.params.id, ...values]
    );
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- File Upload ---

app.post("/api/upload", upload.single("file"), (req, res) => {
  if (!req.file) return res.status(400).json({ error: "No file uploaded" });
  const fileUrl = `/uploads/${req.file.filename}`;
  res.json({ file_url: fileUrl });
});

// --- Food Database Search ---

const FOOD_DB = [
  { name: "Chicken Breast (grilled)", calories: 165, protein: 31, carbs: 0, fat: 4 },
  { name: "Chicken Thigh (grilled)", calories: 209, protein: 26, carbs: 0, fat: 11 },
  { name: "Chicken Wings", calories: 290, protein: 27, carbs: 0, fat: 19 },
  { name: "Salmon (baked)", calories: 208, protein: 28, carbs: 0, fat: 10 },
  { name: "Tuna (canned in water)", calories: 109, protein: 24, carbs: 0, fat: 1 },
  { name: "Shrimp (boiled)", calories: 99, protein: 24, carbs: 0, fat: 1 },
  { name: "Beef Burger (quarter pound)", calories: 430, protein: 30, carbs: 35, fat: 18 },
  { name: "Beef Steak (sirloin)", calories: 271, protein: 29, carbs: 0, fat: 17 },
  { name: "Ground Beef (lean)", calories: 215, protein: 26, carbs: 0, fat: 13 },
  { name: "Pork Chop (grilled)", calories: 242, protein: 26, carbs: 0, fat: 15 },
  { name: "Bacon (2 slices)", calories: 86, protein: 6, carbs: 0, fat: 7 },
  { name: "Egg (whole, large)", calories: 72, protein: 6, carbs: 0, fat: 5 },
  { name: "Egg Whites (3)", calories: 52, protein: 11, carbs: 1, fat: 0 },
  { name: "Scrambled Eggs (2 eggs)", calories: 182, protein: 12, carbs: 2, fat: 14 },
  { name: "Omelette (2 eggs, cheese)", calories: 260, protein: 16, carbs: 2, fat: 20 },
  { name: "White Rice (1 cup cooked)", calories: 206, protein: 4, carbs: 45, fat: 0 },
  { name: "Brown Rice (1 cup cooked)", calories: 216, protein: 5, carbs: 45, fat: 2 },
  { name: "Pasta (1 cup cooked)", calories: 220, protein: 8, carbs: 43, fat: 1 },
  { name: "Spaghetti Bolognese", calories: 480, protein: 24, carbs: 58, fat: 14 },
  { name: "Mac and Cheese", calories: 350, protein: 12, carbs: 50, fat: 12 },
  { name: "White Bread (1 slice)", calories: 79, protein: 3, carbs: 15, fat: 1 },
  { name: "Whole Wheat Bread (1 slice)", calories: 81, protein: 4, carbs: 14, fat: 1 },
  { name: "Bagel (plain)", calories: 270, protein: 10, carbs: 53, fat: 2 },
  { name: "Oatmeal (1 cup cooked)", calories: 166, protein: 6, carbs: 32, fat: 4 },
  { name: "Granola (1/2 cup)", calories: 298, protein: 8, carbs: 48, fat: 10 },
  { name: "Cereal (1 cup)", calories: 150, protein: 3, carbs: 32, fat: 1 },
  { name: "Pancakes (2 medium)", calories: 300, protein: 8, carbs: 48, fat: 8 },
  { name: "Waffle (1 medium)", calories: 218, protein: 6, carbs: 33, fat: 8 },
  { name: "French Toast (1 slice)", calories: 149, protein: 5, carbs: 16, fat: 7 },
  { name: "Pizza (1 slice cheese)", calories: 285, protein: 12, carbs: 36, fat: 10 },
  { name: "Pizza (1 slice pepperoni)", calories: 313, protein: 14, carbs: 35, fat: 13 },
  { name: "Cheeseburger", calories: 535, protein: 28, carbs: 40, fat: 28 },
  { name: "Hot Dog (with bun)", calories: 290, protein: 11, carbs: 24, fat: 17 },
  { name: "French Fries (medium)", calories: 365, protein: 4, carbs: 48, fat: 17 },
  { name: "Sandwich (turkey)", calories: 320, protein: 22, carbs: 36, fat: 8 },
  { name: "BLT Sandwich", calories: 390, protein: 17, carbs: 33, fat: 22 },
  { name: "Caesar Salad (with dressing)", calories: 350, protein: 10, carbs: 22, fat: 26 },
  { name: "Garden Salad (no dressing)", calories: 80, protein: 4, carbs: 14, fat: 1 },
  { name: "Chicken Salad", calories: 290, protein: 25, carbs: 10, fat: 17 },
  { name: "Tuna Salad", calories: 260, protein: 22, carbs: 8, fat: 16 },
  { name: "Burrito (chicken)", calories: 570, protein: 32, carbs: 68, fat: 18 },
  { name: "Taco (beef)", calories: 210, protein: 11, carbs: 20, fat: 10 },
  { name: "Nachos (with cheese)", calories: 480, protein: 12, carbs: 54, fat: 25 },
  { name: "Fried Rice", calories: 320, protein: 8, carbs: 52, fat: 8 },
  { name: "Pad Thai", calories: 430, protein: 22, carbs: 58, fat: 13 },
  { name: "Sushi Roll (8 pcs)", calories: 350, protein: 14, carbs: 58, fat: 5 },
  { name: "Ramen", calories: 436, protein: 18, carbs: 62, fat: 13 },
  { name: "Soup (tomato, 1 cup)", calories: 90, protein: 2, carbs: 18, fat: 2 },
  { name: "Soup (chicken noodle, 1 cup)", calories: 75, protein: 6, carbs: 9, fat: 2 },
  { name: "Chili (1 cup)", calories: 256, protein: 18, carbs: 28, fat: 8 },
  { name: "Stir Fry (chicken & veggies)", calories: 320, protein: 28, carbs: 22, fat: 12 },
  { name: "Steak & Potatoes", calories: 540, protein: 36, carbs: 38, fat: 22 },
  { name: "Lasagna (1 serving)", calories: 398, protein: 22, carbs: 36, fat: 18 },
  { name: "Apple (medium)", calories: 95, protein: 0, carbs: 25, fat: 0 },
  { name: "Banana (medium)", calories: 105, protein: 1, carbs: 27, fat: 0 },
  { name: "Orange (medium)", calories: 62, protein: 1, carbs: 15, fat: 0 },
  { name: "Grapes (1 cup)", calories: 104, protein: 1, carbs: 27, fat: 0 },
  { name: "Strawberries (1 cup)", calories: 49, protein: 1, carbs: 12, fat: 0 },
  { name: "Blueberries (1 cup)", calories: 84, protein: 1, carbs: 21, fat: 0 },
  { name: "Watermelon (1 cup)", calories: 46, protein: 1, carbs: 12, fat: 0 },
  { name: "Mango (1 cup)", calories: 99, protein: 1, carbs: 25, fat: 1 },
  { name: "Avocado (half)", calories: 120, protein: 2, carbs: 6, fat: 11 },
  { name: "Broccoli (1 cup)", calories: 55, protein: 4, carbs: 11, fat: 1 },
  { name: "Carrot (medium)", calories: 25, protein: 1, carbs: 6, fat: 0 },
  { name: "Cucumber (1 cup sliced)", calories: 16, protein: 1, carbs: 4, fat: 0 },
  { name: "Spinach (1 cup raw)", calories: 7, protein: 1, carbs: 1, fat: 0 },
  { name: "Sweet Potato (medium, baked)", calories: 103, protein: 2, carbs: 24, fat: 0 },
  { name: "Baked Potato (medium)", calories: 161, protein: 4, carbs: 37, fat: 0 },
  { name: "Corn (1 ear)", calories: 88, protein: 3, carbs: 19, fat: 1 },
  { name: "Milk (1 cup whole)", calories: 149, protein: 8, carbs: 12, fat: 8 },
  { name: "Milk (1 cup skim)", calories: 83, protein: 8, carbs: 12, fat: 0 },
  { name: "Greek Yogurt (plain, 1 cup)", calories: 130, protein: 23, carbs: 9, fat: 0 },
  { name: "Yogurt (flavored, 1 cup)", calories: 220, protein: 10, carbs: 40, fat: 3 },
  { name: "Cheese (cheddar, 1 oz)", calories: 113, protein: 7, carbs: 0, fat: 9 },
  { name: "Cottage Cheese (1 cup)", calories: 206, protein: 28, carbs: 8, fat: 5 },
  { name: "Butter (1 tbsp)", calories: 102, protein: 0, carbs: 0, fat: 12 },
  { name: "Peanut Butter (2 tbsp)", calories: 188, protein: 8, carbs: 6, fat: 16 },
  { name: "Almond Butter (2 tbsp)", calories: 196, protein: 7, carbs: 6, fat: 18 },
  { name: "Almonds (1 oz)", calories: 164, protein: 6, carbs: 6, fat: 14 },
  { name: "Cashews (1 oz)", calories: 157, protein: 5, carbs: 9, fat: 12 },
  { name: "Walnuts (1 oz)", calories: 185, protein: 4, carbs: 4, fat: 18 },
  { name: "Protein Bar", calories: 210, protein: 20, carbs: 25, fat: 7 },
  { name: "Protein Shake (whey, 1 scoop)", calories: 120, protein: 24, carbs: 3, fat: 2 },
  { name: "Coffee (black)", calories: 2, protein: 0, carbs: 0, fat: 0 },
  { name: "Coffee (latte, medium)", calories: 190, protein: 10, carbs: 24, fat: 7 },
  { name: "Orange Juice (1 cup)", calories: 112, protein: 2, carbs: 26, fat: 0 },
  { name: "Soda (12 oz)", calories: 140, protein: 0, carbs: 39, fat: 0 },
  { name: "Energy Drink (1 can)", calories: 110, protein: 1, carbs: 28, fat: 0 },
  { name: "Beer (12 oz)", calories: 153, protein: 2, carbs: 13, fat: 0 },
  { name: "Wine (5 oz)", calories: 123, protein: 0, carbs: 4, fat: 0 },
  { name: "Chocolate Cake (1 slice)", calories: 352, protein: 5, carbs: 51, fat: 15 },
  { name: "Ice Cream (1/2 cup)", calories: 207, protein: 4, carbs: 24, fat: 11 },
  { name: "Donut (glazed)", calories: 269, protein: 3, carbs: 31, fat: 15 },
  { name: "Cookie (chocolate chip)", calories: 148, protein: 2, carbs: 21, fat: 7 },
  { name: "Chips (1 oz)", calories: 152, protein: 2, carbs: 15, fat: 10 },
  { name: "Popcorn (3 cups air-popped)", calories: 93, protein: 3, carbs: 19, fat: 1 },
  { name: "Trail Mix (1 oz)", calories: 131, protein: 4, carbs: 12, fat: 8 },
  { name: "Hummus (2 tbsp)", calories: 50, protein: 2, carbs: 5, fat: 3 },
  { name: "Guacamole (2 tbsp)", calories: 46, protein: 1, carbs: 3, fat: 4 },
  { name: "Tortilla (flour, 8 inch)", calories: 146, protein: 4, carbs: 24, fat: 4 },
  { name: "Black Beans (1/2 cup)", calories: 114, protein: 8, carbs: 20, fat: 0 },
  { name: "Lentils (1/2 cup cooked)", calories: 115, protein: 9, carbs: 20, fat: 0 },
  { name: "Tofu (firm, 3 oz)", calories: 70, protein: 8, carbs: 2, fat: 4 },
  { name: "Edamame (1/2 cup)", calories: 94, protein: 8, carbs: 8, fat: 4 },
];

app.get("/api/search_food", (req, res) => {
  const q = (req.query.q || "").toLowerCase().trim();
  if (!q) return res.json([]);
  const results = FOOD_DB.filter((f) =>
    f.name.toLowerCase().includes(q)
  ).slice(0, 8);
  res.json(results);
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Backend running on port ${PORT}`);
});
