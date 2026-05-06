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

// --- AI Food Analysis ---

app.post("/api/analyze_food", upload.none(), async (req, res) => {
  try {
    const { image_url } = req.body;
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      return res.status(400).json({ error: "OPENAI_API_KEY not set" });
    }

    const openai = new OpenAI({ apiKey });

    const devDomain = process.env.REPLIT_DEV_DOMAIN;
    let fullImageUrl = image_url;
    if (image_url.startsWith("/uploads/") && devDomain) {
      fullImageUrl = `https://${devDomain}${image_url}`;
    }

    const completion = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        {
          role: "user",
          content: [
            {
              type: "text",
              text: `Analyze this food image and estimate the nutritional content. Be as accurate as possible.
Identify the food items visible and estimate total calories, protein, carbs, and fat.
Give a concise food name/description.
Respond with ONLY valid JSON in this exact format:
{
  "food_name": "string (short name)",
  "description": "string (brief description)",
  "calories": number,
  "protein": number,
  "carbs": number,
  "fat": number,
  "confidence": "low" | "medium" | "high"
}`,
            },
            { type: "image_url", image_url: { url: fullImageUrl } },
          ],
        },
      ],
      max_tokens: 300,
    });

    const raw = completion.choices[0].message.content;
    const jsonMatch = raw.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error("Could not parse AI response");
    const parsed = JSON.parse(jsonMatch[0]);
    res.json(parsed);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Backend running on port ${PORT}`);
});
