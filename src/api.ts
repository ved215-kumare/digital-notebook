import { User, DiaryEntry, Goal, Task } from "./types";

const API_BASE = ""; // Relative paths will hit our Express server automatically!

// Helper to get auth header
function getHeaders(): HeadersInit {
  const token = localStorage.getItem("token");
  const headers: HeadersInit = {
    "Content-Type": "application/json",
  };
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }
  return headers;
}

export const api = {
  // DB status check
  async getDBStatus(): Promise<{ databaseType: string; isConfigured: boolean; instructions: any }> {
    try {
      const res = await fetch(`${API_BASE}/api/db-status`);
      if (!res.ok) throw new Error();
      return await res.json();
    } catch {
      return {
        databaseType: "local",
        isConfigured: false,
        instructions: { current: "Using local offline client state" }
      };
    }
  },

  // Auth
  async signup(email: string, password: string, name: string): Promise<{ token: string; user: User }> {
    const res = await fetch(`${API_BASE}/api/auth/signup`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password, name }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Signup failed");
    return data;
  },

  async login(email: string, password: string): Promise<{ token: string; user: User }> {
    const res = await fetch(`${API_BASE}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Login failed");
    return data;
  },

  async getMe(): Promise<{ user: User }> {
    const res = await fetch(`${API_BASE}/api/auth/me`, {
      headers: getHeaders(),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Failed to load user profile");
    return data;
  },

  // Diaries CRUD
  async getDiaries(): Promise<DiaryEntry[]> {
    const res = await fetch(`${API_BASE}/api/diaries`, {
      headers: getHeaders(),
    });
    if (!res.ok) throw new Error("Failed to fetch diary entries");
    return await res.json();
  },

  async createDiary(diary: Partial<DiaryEntry>): Promise<DiaryEntry> {
    const res = await fetch(`${API_BASE}/api/diaries`, {
      method: "POST",
      headers: getHeaders(),
      body: JSON.stringify(diary),
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || "Failed to create diary entry");
    }
    return await res.json();
  },

  async updateDiary(id: string, diary: Partial<DiaryEntry>): Promise<DiaryEntry> {
    const res = await fetch(`${API_BASE}/api/diaries/${id}`, {
      method: "PUT",
      headers: getHeaders(),
      body: JSON.stringify(diary),
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || "Failed to update diary entry");
    }
    return await res.json();
  },

  async deleteDiary(id: string): Promise<boolean> {
    const res = await fetch(`${API_BASE}/api/diaries/${id}`, {
      method: "DELETE",
      headers: getHeaders(),
    });
    return res.ok;
  },

  // Goals CRUD
  async getGoals(): Promise<Goal[]> {
    const res = await fetch(`${API_BASE}/api/goals`, {
      headers: getHeaders(),
    });
    if (!res.ok) throw new Error("Failed to fetch goals");
    return await res.json();
  },

  async createGoal(goal: Partial<Goal>): Promise<Goal> {
    const res = await fetch(`${API_BASE}/api/goals`, {
      method: "POST",
      headers: getHeaders(),
      body: JSON.stringify(goal),
    });
    if (!res.ok) throw new Error("Failed to create goal");
    return await res.json();
  },

  async updateGoal(id: string, goal: Partial<Goal>): Promise<Goal> {
    const res = await fetch(`${API_BASE}/api/goals/${id}`, {
      method: "PUT",
      headers: getHeaders(),
      body: JSON.stringify(goal),
    });
    if (!res.ok) throw new Error("Failed to update goal");
    return await res.json();
  },

  async deleteGoal(id: string): Promise<boolean> {
    const res = await fetch(`${API_BASE}/api/goals/${id}`, {
      method: "DELETE",
      headers: getHeaders(),
    });
    return res.ok;
  },

  // Tasks CRUD
  async getTasks(): Promise<Task[]> {
    const res = await fetch(`${API_BASE}/api/tasks`, {
      headers: getHeaders(),
    });
    if (!res.ok) throw new Error("Failed to fetch tasks");
    return await res.json();
  },

  async createTask(title: string): Promise<Task> {
    const res = await fetch(`${API_BASE}/api/tasks`, {
      method: "POST",
      headers: getHeaders(),
      body: JSON.stringify({ title }),
    });
    if (!res.ok) throw new Error("Failed to create task");
    return await res.json();
  },

  async updateTask(id: string, completed: boolean, title?: string): Promise<Task> {
    const res = await fetch(`${API_BASE}/api/tasks/${id}`, {
      method: "PUT",
      headers: getHeaders(),
      body: JSON.stringify({ title, completed }),
    });
    if (!res.ok) throw new Error("Failed to update task");
    return await res.json();
  },

  async deleteTask(id: string): Promise<boolean> {
    const res = await fetch(`${API_BASE}/api/tasks/${id}`, {
      method: "DELETE",
      headers: getHeaders(),
    });
    return res.ok;
  },

  // Notes CRUD
  async getNotes(): Promise<any[]> {
    const res = await fetch(`${API_BASE}/api/notes`, {
      headers: getHeaders(),
    });
    if (!res.ok) throw new Error("Failed to fetch notes");
    return await res.json();
  },

  async createNote(note: { title: string; content?: string; course?: string }): Promise<any> {
    const res = await fetch(`${API_BASE}/api/notes`, {
      method: "POST",
      headers: getHeaders(),
      body: JSON.stringify(note),
    });
    if (!res.ok) throw new Error("Failed to create note");
    return await res.json();
  },

  async updateNote(id: string, note: any): Promise<any> {
    const res = await fetch(`${API_BASE}/api/notes/${id}`, {
      method: "PUT",
      headers: getHeaders(),
      body: JSON.stringify(note),
    });
    if (!res.ok) throw new Error("Failed to update note");
    return await res.json();
  },

  async deleteNote(id: string): Promise<boolean> {
    const res = await fetch(`${API_BASE}/api/notes/${id}`, {
      method: "DELETE",
      headers: getHeaders(),
    });
    return res.ok;
  },

  async generateNoteMaterial(id: string, generateType: "summary" | "flashcards" | "quiz"): Promise<any> {
    const res = await fetch(`${API_BASE}/api/notes/${id}/generate`, {
      method: "POST",
      headers: getHeaders(),
      body: JSON.stringify({ generateType }),
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || "Failed to generate AI material");
    }
    return await res.json();
  }
};
