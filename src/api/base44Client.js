const API_BASE = "/api";

const apiFetch = async (path, options = {}) => {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { "Content-Type": "application/json", ...options.headers },
    ...options,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(err.error || res.statusText);
  }
  return res.json();
};

const makeEntity = (endpoint) => ({
  list: (_sort, _limit) => apiFetch(`/${endpoint}`),
  filter: (params) => {
    const qs = new URLSearchParams(params).toString();
    return apiFetch(`/${endpoint}?${qs}`);
  },
  create: (data) => apiFetch(`/${endpoint}`, { method: "POST", body: JSON.stringify(data) }),
  update: (id, data) => apiFetch(`/${endpoint}/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  delete: (id) => apiFetch(`/${endpoint}/${id}`, { method: "DELETE" }),
});

export const base44 = {
  entities: {
    MealLog: makeEntity("meal_logs"),
    Workout: makeEntity("workouts"),
    DailyLog: makeEntity("daily_logs"),
  },
  integrations: {
    Core: {
      UploadFile: async ({ file }) => {
        const formData = new FormData();
        formData.append("file", file);
        const res = await fetch(`${API_BASE}/upload`, { method: "POST", body: formData });
        if (!res.ok) throw new Error("Upload failed");
        return res.json();
      },
      InvokeLLM: async ({ prompt: _prompt, file_urls, response_json_schema: _schema }) => {
        const res = await fetch(`${API_BASE}/analyze_food`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ image_url: file_urls?.[0] }),
        });
        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          throw new Error(err.error || "Analysis failed");
        }
        return res.json();
      },
    },
  },
};
