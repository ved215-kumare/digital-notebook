import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import mongoose from "mongoose";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import dotenv from "dotenv";
import { GoogleGenAI, Type } from "@google/genai";

// Load environment variables
dotenv.config();

const PORT = 3000;
const app = express();
app.use(express.json());

// JWT secret
const JWT_SECRET = process.env.JWT_SECRET || "fallback-secret-for-dev-use-only-123";

// Determine which database to connect to
let dbType: "mongodb" | "supabase" | "local" = "local";
let supabaseClient: any = null;

// MongoDB Connection
if (process.env.MONGODB_URI) {
  console.log("Connecting to MongoDB Atlas...");
  mongoose
    .connect(process.env.MONGODB_URI)
    .then(() => {
      console.log("✅ Successfully connected to MongoDB Atlas!");
      dbType = "mongodb";
    })
    .catch((err) => {
      console.error("❌ Failed to connect to MongoDB Atlas, falling back to Local JSON DB:", err.message);
    });
} else if (process.env.SUPABASE_URL && process.env.SUPABASE_KEY) {
  console.log("Initializing Supabase Client...");
  try {
    supabaseClient = createSupabaseClient(process.env.SUPABASE_URL, process.env.SUPABASE_KEY);
    console.log("✅ Supabase Client initialized successfully!");
    dbType = "supabase";
  } catch (err: any) {
    console.error("❌ Failed to initialize Supabase client:", err.message);
  }
} else {
  console.log("⚠️ No MONGODB_URI or SUPABASE_URL detected in environment variables.");
  console.log("ℹ️ Defaulting to Local JSON Database fallback (local_db.json).");
  dbType = "local";
}

// ==========================================
// MONGODB SCHEMAS & MODELS
// ==========================================
const MongoUserSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  name: { type: String, required: true },
  createdAt: { type: Date, default: Date.now },
});
const MongoUser = mongoose.models.User || mongoose.model("User", MongoUserSchema);

const MongoDiarySchema = new mongoose.Schema({
  userId: { type: String, required: true },
  title: { type: String, required: true },
  content: { type: String, default: "" },
  category: { type: String, default: "Personal" },
  tags: { type: [String], default: [] },
  mood: { type: String, default: "Reflective" },
  attachments: [{ name: String, size: String, url: String }],
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});
const MongoDiary = mongoose.models.Diary || mongoose.model("Diary", MongoDiarySchema);

const MongoGoalSchema = new mongoose.Schema({
  userId: { type: String, required: true },
  title: { type: String, required: true },
  target: { type: String, default: "" },
  current: { type: String, default: "" },
  progress: { type: Number, default: 0 },
  category: { type: String, default: "" },
  subtasks: [{ title: String, completed: Boolean }],
  createdAt: { type: Date, default: Date.now },
});
const MongoGoal = mongoose.models.Goal || mongoose.model("Goal", MongoGoalSchema);

const MongoTaskSchema = new mongoose.Schema({
  userId: { type: String, required: true },
  title: { type: String, required: true },
  completed: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now },
});
const MongoTask = mongoose.models.Task || mongoose.model("Task", MongoTaskSchema);

const MongoNoteSchema = new mongoose.Schema({
  userId: { type: String, required: true },
  title: { type: String, required: true },
  content: { type: String, default: "" },
  course: { type: String, default: "General" },
  revisionMode: { type: Boolean, default: false },
  summary: { type: String, default: "" },
  examFocus: { type: [String], default: [] },
  concepts: { type: mongoose.Schema.Types.Mixed, default: [] },
  flashcards: { type: mongoose.Schema.Types.Mixed, default: [] },
  quizzes: { type: mongoose.Schema.Types.Mixed, default: [] },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});
const MongoNote = mongoose.models.Note || mongoose.model("Note", MongoNoteSchema);


// ==========================================
// LOCAL FILE DATABASE ENGINE
// ==========================================
const LOCAL_DB_PATH = path.join(process.cwd(), "local_db.json");

interface LocalDBData {
  users: any[];
  diaries: any[];
  goals: any[];
  tasks: any[];
  notes: any[];
}

function readLocalDB(): LocalDBData {
  if (!fs.existsSync(LOCAL_DB_PATH)) {
    const initialData: LocalDBData = {
      users: [],
      diaries: [
        {
          id: "diary-1",
          userId: "julian-user",
          title: "Morning Reflection",
          content: "Today I woke up feeling surprisingly refreshed and ready to tackle the new project. Spent 15 minutes meditating before starting work.",
          category: "Personal",
          tags: ["Personal"],
          mood: "Reflective",
          attachments: [],
          createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
          updatedAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
        },
        {
          id: "diary-2",
          userId: "julian-user",
          title: "Leg Day @ The Gym",
          content: "Heavy squats and lunges. Felt strong, increased weight by 5kg on the final set. Good energy today.",
          category: "Gym",
          tags: ["Gym"],
          mood: "Productive",
          attachments: [],
          createdAt: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
          updatedAt: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
        }
      ],
      goals: [
        {
          id: "goal-1",
          userId: "julian-user",
          title: "Lose 5kg",
          target: "75kg",
          current: "78.2kg",
          progress: 64,
          category: "Health & Fitness",
          subtasks: [
            { title: "Morning Run", completed: true },
            { title: "Meal Prep", completed: false },
            { title: "Hydration Goal", completed: true },
            { title: "Sleep 8 Hours", completed: false }
          ],
          createdAt: new Date().toISOString()
        },
        {
          id: "goal-2",
          userId: "julian-user",
          title: "Complete Math Course",
          target: "Final Exam",
          current: "Calculus II",
          progress: 50,
          category: "Education",
          subtasks: [
            { title: "Derivatives", completed: true },
            { title: "Integrals", completed: true },
            { title: "Final Exam", completed: false }
          ],
          createdAt: new Date().toISOString()
        },
        {
          id: "goal-3",
          userId: "julian-user",
          title: "Read 20 Books",
          target: "20 Completed",
          current: "Atomic Habits",
          progress: 20,
          category: "Personal Development",
          subtasks: [
            { title: "Book 1", completed: true },
            { title: "Book 2", completed: true },
            { title: "Book 3", completed: true },
            { title: "Book 4", completed: true },
            { title: "Book 5", completed: false }
          ],
          createdAt: new Date().toISOString()
        }
      ],
      tasks: [
        { id: "task-1", userId: "julian-user", title: "Review CS501 Notes", completed: false, createdAt: new Date().toISOString() },
        { id: "task-2", userId: "julian-user", title: "Morning Run - 5km", completed: false, createdAt: new Date().toISOString() },
        { id: "task-3", userId: "julian-user", title: "Prepare Weekly Meal Plan", completed: false, createdAt: new Date().toISOString() }
      ],
      notes: [
        {
          id: "note-1",
          userId: "julian-user",
          title: "Principles of Neural Networks",
          content: "The power of a neural network lies not in the single neuron, but in the connections between millions of them.\n\n1. Biological Inspiration: Artificial neuron models after a biological neuron. Dendrite (input), weight (synaptic strength), axon (output).\n\n2. Loss Functions: We use loss functions to measure how far prediction is from truth.\n- Regression: Mean Squared Error (MSE)\n- Classification: Cross-Entropy Loss\n\n3. Hyperparameters: Set before training, e.g. learning rate.",
          course: "CS501",
          revisionMode: false,
          summary: "Today's lecture focused on the foundational architecture of Multi-Layer Perceptrons. We covered the mathematics behind backpropagation, specifically the application of the chain rule in calculating weight gradients. Key focus was placed on why non-linear activation functions are necessary to solve non-linearly separable problems like XOR.",
          examFocus: ["Gradient Vanishing Problem", "ReLU vs Sigmoid efficiency", "Softmax for Multi-class outputs"],
          concepts: [
            { term: "Backpropagation", reversed: "noitapagoporpkcaB", definition: "Algorithm used to calculate the gradient of the loss function with respect to the weights in a neural network, moving backward from the output layer." },
            { term: "Activation Function", reversed: "noitcnuF noitavitcA", definition: "Determines the output of a neural network node, introducing non-linearities so the model can learn complex boundary shapes." },
            { term: "Gradient Descent", reversed: "tnecseD tneidarG", definition: "Optimization algorithm used to minimize the loss function by iteratively moving in the direction of steepest descent (negative gradient)." }
          ],
          flashcards: [
            { front: "What is backpropagation?", back: "An algorithm to calculate gradients of loss with respect to weights, moving layer-by-layer backwards." },
            { front: "Why are non-linear activation functions needed?", back: "To allow the neural network to approximate non-linear decision boundaries (e.g. XOR problem)." }
          ],
          quizzes: [
            { question: "Which loss function is typically used for multi-class classification?", options: ["Mean Squared Error", "Cross-Entropy Loss", "Absolute Error", "Hinge Loss"], correctAnswer: "Cross-Entropy Loss", explanation: "Cross-Entropy loss measures the performance of a classification model whose output is a probability value between 0 and 1." }
          ],
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        }
      ]
    };
    fs.writeFileSync(LOCAL_DB_PATH, JSON.stringify(initialData, null, 2), "utf8");
    return initialData;
  }
  try {
    const raw = fs.readFileSync(LOCAL_DB_PATH, "utf8");
    const parsed = JSON.parse(raw);
    parsed.notes = parsed.notes || [];
    return parsed;
  } catch (e) {
    console.error("Error reading local DB, resetting file:", e);
    return { users: [], diaries: [], goals: [], tasks: [], notes: [] };
  }
}

function writeLocalDB(data: LocalDBData) {
  fs.writeFileSync(LOCAL_DB_PATH, JSON.stringify(data, null, 2), "utf8");
}


// ==========================================
// UNIFIED DATABASE ADAPTER INTERFACE
// ==========================================
const db = {
  // Auth Users
  async createUser(userData: any) {
    if (dbType === "mongodb") {
      const user = new MongoUser(userData);
      const saved = await user.save();
      return { id: saved._id.toString(), email: saved.email, name: saved.name };
    } else if (dbType === "supabase") {
      const { data, error } = await supabaseClient
        .from("users")
        .insert([{ email: userData.email, password: userData.password, name: userData.name }])
        .select()
        .single();
      if (error) throw new Error(error.message);
      return { id: data.id, email: data.email, name: data.name };
    } else {
      const local = readLocalDB();
      const id = "user_" + Math.random().toString(36).substr(2, 9);
      const newUser = { id, ...userData, createdAt: new Date().toISOString() };
      local.users.push(newUser);
      writeLocalDB(local);
      return { id, email: newUser.email, name: newUser.name };
    }
  },

  async findUserByEmail(email: string) {
    if (dbType === "mongodb") {
      const found = await (MongoUser as any).findOne({ email });
      if (!found) return null;
      return { id: found._id.toString(), email: found.email, password: found.password, name: found.name };
    } else if (dbType === "supabase") {
      const { data, error } = await supabaseClient
        .from("users")
        .select("*")
        .eq("email", email)
        .maybeSingle();
      if (error && error.code !== "PGRST116") throw new Error(error.message);
      if (!data) return null;
      return { id: data.id, email: data.email, password: data.password, name: data.name };
    } else {
      const local = readLocalDB();
      const found = local.users.find((u) => u.email.toLowerCase() === email.toLowerCase());
      if (!found) return null;
      return found;
    }
  },

  async findUserById(id: string) {
    if (dbType === "mongodb") {
      if (!mongoose.Types.ObjectId.isValid(id)) return null;
      const found = await (MongoUser as any).findById(id);
      if (!found) return null;
      return { id: found._id.toString(), email: found.email, name: found.name };
    } else if (dbType === "supabase") {
      const { data, error } = await supabaseClient
        .from("users")
        .select("*")
        .eq("id", id)
        .maybeSingle();
      if (error) return null;
      if (!data) return null;
      return { id: data.id, email: data.email, name: data.name };
    } else {
      const local = readLocalDB();
      const found = local.users.find((u) => u.id === id);
      if (!found) {
        // Fallback for Julian mock user
        if (id === "julian-user") {
          return { id: "julian-user", email: "julian@notebook.com", name: "Julian" };
        }
        return null;
      }
      return { id: found.id, email: found.email, name: found.name };
    }
  },

  // Diary entries CRUD
  async getDiaries(userId: string) {
    if (dbType === "mongodb") {
      const items = await (MongoDiary as any).find({ userId }).sort({ createdAt: -1 });
      return items.map((x: any) => ({
        id: x._id.toString(),
        userId: x.userId,
        title: x.title,
        content: x.content,
        category: x.category,
        tags: x.tags,
        mood: x.mood,
        attachments: x.attachments,
        createdAt: x.createdAt,
        updatedAt: x.updatedAt,
      }));
    } else if (dbType === "supabase") {
      const { data, error } = await supabaseClient
        .from("diaries")
        .select("*")
        .eq("userId", userId)
        .order("createdAt", { ascending: false });
      if (error) {
        console.warn("Supabase select diaries warning, falling back:", error.message);
        return [];
      }
      return data || [];
    } else {
      const local = readLocalDB();
      return local.diaries.filter((d) => d.userId === userId).sort((a,b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    }
  },

  async createDiary(userId: string, diaryData: any) {
    if (dbType === "mongodb") {
      const diary = new (MongoDiary as any)({ userId, ...diaryData });
      const saved = await diary.save();
      return { id: saved._id.toString(), ...diaryData, userId, createdAt: saved.createdAt };
    } else if (dbType === "supabase") {
      const { data, error } = await supabaseClient
        .from("diaries")
        .insert([{ userId, ...diaryData }])
        .select()
        .single();
      if (error) throw new Error(error.message);
      return data;
    } else {
      const local = readLocalDB();
      const id = "diary_" + Math.random().toString(36).substr(2, 9);
      const newEntry = {
        id,
        userId,
        ...diaryData,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      local.diaries.push(newEntry);
      writeLocalDB(local);
      return newEntry;
    }
  },

  async updateDiary(userId: string, id: string, diaryData: any) {
    if (dbType === "mongodb") {
      if (!mongoose.Types.ObjectId.isValid(id)) return null;
      const updated = await (MongoDiary as any).findOneAndUpdate(
        { _id: id, userId },
        { $set: { ...diaryData, updatedAt: new Date() } },
        { new: true }
      );
      if (!updated) return null;
      return { id: (updated as any)._id.toString(), ...diaryData, userId, updatedAt: (updated as any).updatedAt };
    } else if (dbType === "supabase") {
      const { data, error } = await supabaseClient
        .from("diaries")
        .update({ ...diaryData, updatedAt: new Date().toISOString() })
        .eq("id", id)
        .eq("userId", userId)
        .select()
        .single();
      if (error) throw new Error(error.message);
      return data;
    } else {
      const local = readLocalDB();
      const idx = local.diaries.findIndex((d) => d.id === id && d.userId === userId);
      if (idx === -1) return null;
      local.diaries[idx] = {
        ...local.diaries[idx],
        ...diaryData,
        updatedAt: new Date().toISOString(),
      };
      writeLocalDB(local);
      return local.diaries[idx];
    }
  },

  async deleteDiary(userId: string, id: string) {
    if (dbType === "mongodb") {
      if (!mongoose.Types.ObjectId.isValid(id)) return false;
      const res = await (MongoDiary as any).deleteOne({ _id: id, userId });
      return res.deletedCount > 0;
    } else if (dbType === "supabase") {
      const { error } = await supabaseClient
        .from("diaries")
        .delete()
        .eq("id", id)
        .eq("userId", userId);
      if (error) return false;
      return true;
    } else {
      const local = readLocalDB();
      const originalLen = local.diaries.length;
      local.diaries = local.diaries.filter((d) => !(d.id === id && d.userId === userId));
      writeLocalDB(local);
      return local.diaries.length < originalLen;
    }
  },

  // Goals CRUD
  async getGoals(userId: string) {
    if (dbType === "mongodb") {
      const items = await (MongoGoal as any).find({ userId });
      return items.map((x: any) => ({
        id: x._id.toString(),
        userId: x.userId,
        title: x.title,
        target: x.target,
        current: x.current,
        progress: x.progress,
        category: x.category,
        subtasks: x.subtasks,
        createdAt: x.createdAt,
      }));
    } else if (dbType === "supabase") {
      const { data, error } = await supabaseClient
        .from("goals")
        .select("*")
        .eq("userId", userId);
      if (error) return [];
      return data || [];
    } else {
      const local = readLocalDB();
      return local.goals.filter((g) => g.userId === userId);
    }
  },

  async createGoal(userId: string, goalData: any) {
    if (dbType === "mongodb") {
      const item = new (MongoGoal as any)({ userId, ...goalData });
      const saved = await item.save();
      return { id: saved._id.toString(), ...goalData, userId };
    } else if (dbType === "supabase") {
      const { data, error } = await supabaseClient
        .from("goals")
        .insert([{ userId, ...goalData }])
        .select()
        .single();
      if (error) throw new Error(error.message);
      return data;
    } else {
      const local = readLocalDB();
      const id = "goal_" + Math.random().toString(36).substr(2, 9);
      const newGoal = {
        id,
        userId,
        ...goalData,
        createdAt: new Date().toISOString(),
      };
      local.goals.push(newGoal);
      writeLocalDB(local);
      return newGoal;
    }
  },

  async updateGoal(userId: string, id: string, goalData: any) {
    if (dbType === "mongodb") {
      if (!mongoose.Types.ObjectId.isValid(id)) return null;
      const updated = await (MongoGoal as any).findOneAndUpdate(
        { _id: id, userId },
        { $set: goalData },
        { new: true }
      );
      if (!updated) return null;
      return { id: (updated as any)._id.toString(), ...goalData, userId };
    } else if (dbType === "supabase") {
      const { data, error } = await supabaseClient
        .from("goals")
        .update(goalData)
        .eq("id", id)
        .eq("userId", userId)
        .select()
        .single();
      if (error) throw new Error(error.message);
      return data;
    } else {
      const local = readLocalDB();
      const idx = local.goals.findIndex((g) => g.id === id && g.userId === userId);
      if (idx === -1) return null;
      local.goals[idx] = {
        ...local.goals[idx],
        ...goalData,
      };
      writeLocalDB(local);
      return local.goals[idx];
    }
  },

  async deleteGoal(userId: string, id: string) {
    if (dbType === "mongodb") {
      if (!mongoose.Types.ObjectId.isValid(id)) return false;
      const res = await (MongoGoal as any).deleteOne({ _id: id, userId });
      return res.deletedCount > 0;
    } else if (dbType === "supabase") {
      const { error } = await supabaseClient
        .from("goals")
        .delete()
        .eq("id", id)
        .eq("userId", userId);
      if (error) return false;
      return true;
    } else {
      const local = readLocalDB();
      const originalLen = local.goals.length;
      local.goals = local.goals.filter((g) => !(g.id === id && g.userId === userId));
      writeLocalDB(local);
      return local.goals.length < originalLen;
    }
  },

  // Tasks CRUD
  async getTasks(userId: string) {
    if (dbType === "mongodb") {
      const items = await (MongoTask as any).find({ userId });
      return items.map((x: any) => ({
        id: x._id.toString(),
        userId: x.userId,
        title: x.title,
        completed: x.completed,
        createdAt: x.createdAt,
      }));
    } else if (dbType === "supabase") {
      const { data, error } = await supabaseClient
        .from("tasks")
        .select("*")
        .eq("userId", userId);
      if (error) return [];
      return data || [];
    } else {
      const local = readLocalDB();
      return local.tasks.filter((t) => t.userId === userId);
    }
  },

  async createTask(userId: string, taskData: any) {
    if (dbType === "mongodb") {
      const item = new (MongoTask as any)({ userId, ...taskData });
      const saved = await item.save();
      return { id: saved._id.toString(), ...taskData, userId };
    } else if (dbType === "supabase") {
      const { data, error } = await supabaseClient
        .from("tasks")
        .insert([{ userId, ...taskData }])
        .select()
        .single();
      if (error) throw new Error(error.message);
      return data;
    } else {
      const local = readLocalDB();
      const id = "task_" + Math.random().toString(36).substr(2, 9);
      const newTask = {
        id,
        userId,
        ...taskData,
        createdAt: new Date().toISOString(),
      };
      local.tasks.push(newTask);
      writeLocalDB(local);
      return newTask;
    }
  },

  async updateTask(userId: string, id: string, taskData: any) {
    if (dbType === "mongodb") {
      if (!mongoose.Types.ObjectId.isValid(id)) return null;
      const updated = await (MongoTask as any).findOneAndUpdate(
        { _id: id, userId },
        { $set: taskData },
        { new: true }
      );
      if (!updated) return null;
      return { id: (updated as any)._id.toString(), ...taskData, userId };
    } else if (dbType === "supabase") {
      const { data, error } = await supabaseClient
        .from("tasks")
        .update(taskData)
        .eq("id", id)
        .eq("userId", userId)
        .select()
        .single();
      if (error) throw new Error(error.message);
      return data;
    } else {
      const local = readLocalDB();
      const idx = local.tasks.findIndex((t) => t.id === id && t.userId === userId);
      if (idx === -1) return null;
      local.tasks[idx] = {
        ...local.tasks[idx],
        ...taskData,
      };
      writeLocalDB(local);
      return local.tasks[idx];
    }
  },

  async deleteTask(userId: string, id: string) {
    if (dbType === "mongodb") {
      if (!mongoose.Types.ObjectId.isValid(id)) return false;
      const res = await (MongoTask as any).deleteOne({ _id: id, userId });
      return res.deletedCount > 0;
    } else if (dbType === "supabase") {
      const { error } = await supabaseClient
        .from("tasks")
        .delete()
        .eq("id", id)
        .eq("userId", userId);
      if (error) return false;
      return true;
    } else {
      const local = readLocalDB();
      const originalLen = local.tasks.length;
      local.tasks = local.tasks.filter((t) => !(t.id === id && t.userId === userId));
      writeLocalDB(local);
      return local.tasks.length < originalLen;
    }
  },

  // Notes CRUD
  async getNotes(userId: string) {
    if (dbType === "mongodb") {
      const items = await (MongoNote as any).find({ userId });
      return items.map((x: any) => ({
        id: x._id.toString(),
        userId: x.userId,
        title: x.title,
        content: x.content,
        course: x.course,
        revisionMode: x.revisionMode,
        summary: x.summary,
        examFocus: x.examFocus,
        concepts: x.concepts,
        flashcards: x.flashcards,
        quizzes: x.quizzes,
        createdAt: x.createdAt.toISOString(),
        updatedAt: x.updatedAt.toISOString(),
      }));
    } else if (dbType === "supabase") {
      try {
        const { data, error } = await supabaseClient
          .from("notes")
          .select("*")
          .eq("userId", userId);
        if (error) throw error;
        return data || [];
      } catch (err) {
        const local = readLocalDB();
        return local.notes.filter((n) => n.userId === userId);
      }
    } else {
      const local = readLocalDB();
      return local.notes.filter((n) => n.userId === userId);
    }
  },

  async createNote(userId: string, noteData: any) {
    if (dbType === "mongodb") {
      const item = new (MongoNote as any)({ userId, ...noteData });
      const saved = await item.save();
      return { id: saved._id.toString(), ...noteData, userId };
    } else if (dbType === "supabase") {
      try {
        const { data, error } = await supabaseClient
          .from("notes")
          .insert([{ userId, ...noteData }])
          .select()
          .single();
        if (error) throw error;
        return data;
      } catch (err) {
        const local = readLocalDB();
        const id = "note_" + Math.random().toString(36).substr(2, 9);
        const newNote = { id, userId, ...noteData, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
        local.notes.push(newNote);
        writeLocalDB(local);
        return newNote;
      }
    } else {
      const local = readLocalDB();
      const id = "note_" + Math.random().toString(36).substr(2, 9);
      const newNote = { id, userId, ...noteData, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
      local.notes.push(newNote);
      writeLocalDB(local);
      return newNote;
    }
  },

  async updateNote(userId: string, id: string, noteData: any) {
    if (dbType === "mongodb") {
      if (!mongoose.Types.ObjectId.isValid(id)) return null;
      const updated = await (MongoNote as any).findOneAndUpdate(
        { _id: id, userId },
        { $set: noteData },
        { new: true }
      );
      if (!updated) return null;
      return {
        id: updated._id.toString(),
        userId: updated.userId,
        title: updated.title,
        content: updated.content,
        course: updated.course,
        revisionMode: updated.revisionMode,
        summary: updated.summary,
        examFocus: updated.examFocus,
        concepts: updated.concepts,
        flashcards: updated.flashcards,
        quizzes: updated.quizzes,
        createdAt: updated.createdAt.toISOString(),
        updatedAt: updated.updatedAt.toISOString(),
      };
    } else if (dbType === "supabase") {
      try {
        const { data, error } = await supabaseClient
          .from("notes")
          .update(noteData)
          .eq("id", id)
          .eq("userId", userId)
          .select()
          .single();
        if (error) throw error;
        return data;
      } catch (err) {
        const local = readLocalDB();
        const idx = local.notes.findIndex((n) => n.id === id && n.userId === userId);
        if (idx === -1) return null;
        local.notes[idx] = { ...local.notes[idx], ...noteData, updatedAt: new Date().toISOString() };
        writeLocalDB(local);
        return local.notes[idx];
      }
    } else {
      const local = readLocalDB();
      const idx = local.notes.findIndex((n) => n.id === id && n.userId === userId);
      if (idx === -1) return null;
      local.notes[idx] = { ...local.notes[idx], ...noteData, updatedAt: new Date().toISOString() };
      writeLocalDB(local);
      return local.notes[idx];
    }
  },

  async deleteNote(userId: string, id: string) {
    if (dbType === "mongodb") {
      if (!mongoose.Types.ObjectId.isValid(id)) return false;
      const res = await (MongoNote as any).deleteOne({ _id: id, userId });
      return res.deletedCount > 0;
    } else if (dbType === "supabase") {
      try {
        const { error } = await supabaseClient
          .from("notes")
          .delete()
          .eq("id", id)
          .eq("userId", userId);
        if (error) throw error;
        return true;
      } catch (err) {
        const local = readLocalDB();
        const originalLen = local.notes.length;
        local.notes = local.notes.filter((n) => !(n.id === id && n.userId === userId));
        writeLocalDB(local);
        return local.notes.length < originalLen;
      }
    } else {
      const local = readLocalDB();
      const originalLen = local.notes.length;
      local.notes = local.notes.filter((n) => !(n.id === id && n.userId === userId));
      writeLocalDB(local);
      return local.notes.length < originalLen;
    }
  },
};


// ==========================================
// SECURITY & AUTHENTICATION MIDDLEWARE
// ==========================================
function requireAuth(req: express.Request, res: express.Response, next: express.NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ error: "Access denied. No token provided." });
  }

  const token = authHeader.split(" ")[1];
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as { userId: string; email: string };
    (req as any).user = decoded;
    next();
  } catch (err) {
    res.status(401).json({ error: "Invalid or expired authorization token." });
  }
}


// ==========================================
// API ENDPOINTS
// ==========================================

// DB Status
app.get("/api/db-status", (req, res) => {
  res.json({
    databaseType: dbType,
    isConfigured: dbType !== "local",
    instructions: {
      mongodb: "Set MONGODB_URI=mongodb+srv://... in your Secrets panel inside AI Studio to switch to permanent MongoDB Atlas cloud database.",
      supabase: "Set SUPABASE_URL=https://... and SUPABASE_KEY=... in Secrets panel to switch to permanent Supabase PostgreSQL cloud database.",
      current: dbType === "local" ? "Using Local JSON DB Fallback (local_db.json)" : `Successfully connected to ${dbType === "mongodb" ? "MongoDB Atlas" : "Supabase"}`
    }
  });
});

// User signup
app.post("/api/auth/signup", async (req, res) => {
  const { email, password, name } = req.body;
  if (!email || !password || !name) {
    return res.status(400).json({ error: "Please provide email, password, and name" });
  }

  try {
    const existing = await db.findUserByEmail(email);
    if (existing) {
      return res.status(400).json({ error: "A user with this email address already exists" });
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    const newUser = await db.createUser({
      email,
      password: passwordHash,
      name,
    });

    const token = jwt.sign({ userId: newUser.id, email: newUser.email }, JWT_SECRET, { expiresIn: "30d" });
    res.status(201).json({ token, user: newUser });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// User login
app.post("/api/auth/login", async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: "Please provide email and password" });
  }

  try {
    const user = await db.findUserByEmail(email);
    if (!user) {
      return res.status(400).json({ error: "Invalid email address or password" });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ error: "Invalid email address or password" });
    }

    const token = jwt.sign({ userId: user.id, email: user.email }, JWT_SECRET, { expiresIn: "30d" });
    res.json({
      token,
      user: { id: user.id, email: user.email, name: user.name },
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Current user details
app.get("/api/auth/me", requireAuth, async (req, res) => {
  const decoded = (req as any).user;
  try {
    const user = await db.findUserById(decoded.userId);
    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }
    res.json({ user });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});


// ------------------------------------------
// DIARY ENTRIES CRUD ROUTING
// ------------------------------------------

// Read all entries
app.get("/api/diaries", requireAuth, async (req, res) => {
  const userId = (req as any).user.userId;
  try {
    const diaries = await db.getDiaries(userId);
    res.json(diaries);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Create entry
app.post("/api/diaries", requireAuth, async (req, res) => {
  const userId = (req as any).user.userId;
  const { title, content, category, tags, mood, attachments } = req.body;

  if (!title) {
    return res.status(400).json({ error: "Title is required for a diary entry" });
  }

  try {
    const diary = await db.createDiary(userId, {
      title,
      content: content || "",
      category: category || "Personal",
      tags: tags || [],
      mood: mood || "Reflective",
      attachments: attachments || [],
    });
    res.status(201).json(diary);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Update entry
app.put("/api/diaries/:id", requireAuth, async (req, res) => {
  const userId = (req as any).user.userId;
  const diaryId = req.params.id;
  const { title, content, category, tags, mood, attachments } = req.body;

  try {
    const updated = await db.updateDiary(userId, diaryId, {
      title,
      content,
      category,
      tags,
      mood,
      attachments,
    });

    if (!updated) {
      return res.status(404).json({ error: "Diary entry not found or unauthorized to update" });
    }
    res.json(updated);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Delete entry
app.delete("/api/diaries/:id", requireAuth, async (req, res) => {
  const userId = (req as any).user.userId;
  const diaryId = req.params.id;

  try {
    const success = await db.deleteDiary(userId, diaryId);
    if (!success) {
      return res.status(404).json({ error: "Diary entry not found or unauthorized to delete" });
    }
    res.json({ message: "Diary entry deleted successfully", success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});


// ------------------------------------------
// NOTES CRUD & AI GENERATION ROUTING
// ------------------------------------------

let aiClient: any = null;
function getGeminiClient() {
  if (!aiClient) {
    const key = process.env.GEMINI_API_KEY;
    if (!key) {
      throw new Error("GEMINI_API_KEY environment variable is missing in Secrets");
    }
    aiClient = new GoogleGenAI({
      apiKey: key,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
  }
  return aiClient;
}

// Robust retry wrapper to handle temporary 503 UNAVAILABLE errors and support multi-model fallbacks
async function generateContentWithRetry(ai: any, options: any, retries = 3, delayMs = 1500) {
  const modelsToTry = ["gemini-2.5-flash", "gemini-1.5-flash", "gemini-2.5-pro", "gemini-1.5-pro"];
  
  let startModel = options.model || "gemini-2.5-flash";
  if (startModel === "gemini-3.5-flash") {
    startModel = "gemini-2.5-flash";
  }
  
  const models = [startModel, ...modelsToTry.filter(m => m !== startModel)];
  let lastError: any = null;

  for (const modelName of models) {
    let currentDelay = delayMs;
    for (let i = 0; i < retries; i++) {
      try {
        console.log(`Attempting generateContent using model: ${modelName} (Attempt ${i + 1} of ${retries})`);
        const result = await ai.models.generateContent({
          ...options,
          model: modelName,
        });
        return result;
      } catch (err: any) {
        lastError = err;
        const errMsg = err.message || "";
        const status = err.status || 0;
        
        console.warn(`Gemini API error with model ${modelName}:`, errMsg, `Status: ${status}`);

        // If it's a structural API key error, fail fast and don't try other models
        if (errMsg.includes("API_KEY_INVALID") || errMsg.includes("invalid key") || (status === 400 && errMsg.includes("key"))) {
          throw err;
        }

        // If it's a transient error or a 503/429, wait and retry.
        const isTransient = status === 503 || status === 429 || 
                            errMsg.includes("503") || errMsg.includes("429") ||
                            errMsg.toLowerCase().includes("unavailable") ||
                            errMsg.toLowerCase().includes("rate limit") ||
                            errMsg.toLowerCase().includes("high demand") ||
                            errMsg.toLowerCase().includes("capacity");

        if (isTransient && i < retries - 1) {
          console.warn(`Transient error on model ${modelName}. Retrying in ${currentDelay}ms...`);
          await new Promise(resolve => setTimeout(resolve, currentDelay));
          currentDelay *= 2;
          continue;
        }
        
        // Break the retry loop and try the next model fallback
        break;
      }
    }
  }

  throw lastError || new Error("Failed to generate content with any Gemini model.");
}

// Read all notes
app.get("/api/notes", requireAuth, async (req, res) => {
  const userId = (req as any).user.userId;
  try {
    const notes = await db.getNotes(userId);
    res.json(notes);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Create note
app.post("/api/notes", requireAuth, async (req, res) => {
  const userId = (req as any).user.userId;
  const { title, content, course } = req.body;

  if (!title) {
    return res.status(400).json({ error: "Title is required for a note" });
  }

  try {
    const note = await db.createNote(userId, {
      title,
      content: content || "",
      course: course || "General",
      revisionMode: false,
      summary: "",
      examFocus: [],
      concepts: [],
      flashcards: [],
      quizzes: [],
    });
    res.status(201).json(note);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Update note
app.put("/api/notes/:id", requireAuth, async (req, res) => {
  const userId = (req as any).user.userId;
  const id = req.params.id;
  const { title, content, course, revisionMode, summary, examFocus, concepts, flashcards, quizzes } = req.body;

  try {
    const updated = await db.updateNote(userId, id, {
      title,
      content,
      course,
      revisionMode,
      summary,
      examFocus,
      concepts,
      flashcards,
      quizzes,
    });

    if (!updated) {
      return res.status(404).json({ error: "Note not found or unauthorized to update" });
    }
    res.json(updated);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Delete note
app.delete("/api/notes/:id", requireAuth, async (req, res) => {
  const userId = (req as any).user.userId;
  const id = req.params.id;

  try {
    const success = await db.deleteNote(userId, id);
    if (!success) {
      return res.status(404).json({ error: "Note not found or unauthorized to delete" });
    }
    res.json({ message: "Note deleted successfully", success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// AI material generation
app.post("/api/notes/:id/generate", requireAuth, async (req, res) => {
  const userId = (req as any).user.userId;
  const id = req.params.id;
  const { generateType } = req.body; // "summary" | "flashcards" | "quiz"

  try {
    const notes = await db.getNotes(userId);
    const note = notes.find((n: any) => n.id === id);
    if (!note) {
      return res.status(404).json({ error: "Note not found" });
    }

    // Lazy load Gemini
    let ai;
    try {
      ai = getGeminiClient();
    } catch (gErr: any) {
      return res.status(400).json({ error: "AI capability is not fully configured yet. Please check your GEMINI_API_KEY." });
    }

    let prompt = "";
    const contentText = (note.content || "").trim();
    const hasContent = contentText.length > 15;

    if (generateType === "summary") {
      if (!hasContent) {
        prompt = `You are an expert academic research assistant. The user has not provided custom notes, but wants you to perform external academic research on the topic: "${note.title}" (Course/Subject: "${note.course || "General Study"}").
        
        Generate a comprehensive, detailed academic study summary and core exam-focus facts based on external scholarly research and knowledge for this topic.
        Output a JSON object with exactly these two keys:
        {
          "summary": "A deep, high-quality, comprehensive research-backed study summary of ${note.title}.",
          "examFocus": ["Core Key Fact 1", "Core Key Fact 2", "Core Key Fact 3", "Core Key Fact 4", "Core Key Fact 5"]
        }
        
        Output ONLY valid JSON. No markdown code blocks.`;
      } else {
        prompt = `You are an expert study assistant. Analyze the note titled "${note.title}" with content:
"${contentText}"

Generate a summary and exam-focus list.
Output a JSON object with exactly these two keys:
{
  "summary": "A high-quality study summary of the note content.",
  "examFocus": ["Core topic 1", "Core topic 2", "Core topic 3"]
}

Output ONLY valid JSON. No markdown code blocks.`;
      }
    } else if (generateType === "flashcards") {
      if (!hasContent) {
        prompt = `You are an expert academic research assistant. The user has not provided custom notes, but wants you to perform external academic research on the topic: "${note.title}" (Course: "${note.course || "General"}").
        
        Generate 5-6 high-quality study flashcards based on external scholarly knowledge for this topic.
        Output a JSON array of objects, where each object has exactly "front" and "back" keys:
        [
          { "front": "Question/Term", "back": "Answer/Definition" }
        ]
        
        Output ONLY valid JSON. No markdown code blocks.`;
      } else {
        prompt = `You are an expert study assistant. Analyze the note titled "${note.title}" with content:
"${contentText}"

Generate 4-6 study flashcards.
Output a JSON array of objects, where each object has exactly "front" and "back" keys:
[
  { "front": "Question/Term", "back": "Answer/Definition" }
]

Output ONLY valid JSON. No markdown code blocks.`;
      }
    } else if (generateType === "quiz") {
      if (!hasContent) {
        prompt = `You are an expert academic research assistant. The user has not provided custom notes, but wants you to perform external academic research on the topic: "${note.title}" (Course: "${note.course || "General"}").
        
        Generate 4 interactive multiple choice questions based on external scholarly knowledge for this topic.
        Output a JSON array of objects, where each object has exactly "question", "options" (array of 4 strings), "correctAnswer" (exact string from options), and "explanation":
        [
          {
            "question": "Question text?",
            "options": ["A", "B", "C", "D"],
            "correctAnswer": "A",
            "explanation": "Why A is correct"
          }
        ]
        
        Output ONLY valid JSON. No markdown code blocks.`;
      } else {
        prompt = `You are an expert study assistant. Analyze the note titled "${note.title}" with content:
"${contentText}"

Generate 3-4 interactive multiple choice questions.
Output a JSON array of objects, where each object has exactly "question", "options" (array of 4 strings), "correctAnswer" (exact string from options), and "explanation":
[
  {
    "question": "Question text?",
    "options": ["A", "B", "C", "D"],
    "correctAnswer": "A",
    "explanation": "Why A is correct"
  }
]

Output ONLY valid JSON. No markdown code blocks.`;
      }
    } else {
      return res.status(400).json({ error: "Invalid generateType" });
    }

    const response = await generateContentWithRetry(ai, {
      model: "gemini-3.5-flash",
      contents: prompt,
    });

    let cleanText = response.text || "";
    if (cleanText.includes("```")) {
      cleanText = cleanText.replace(/```json/gi, "").replace(/```/gi, "").trim();
    }

    let parsedData;
    try {
      parsedData = JSON.parse(cleanText);
    } catch (parseErr) {
      console.error("Failed to parse GenAI response:", cleanText);
      return res.status(500).json({ error: "Failed to parse AI output. Please try again." });
    }

    // Save generated content to note!
    const noteUpdate: any = {};
    if (generateType === "summary") {
      noteUpdate.summary = parsedData.summary || "";
      noteUpdate.examFocus = parsedData.examFocus || [];
      noteUpdate.concepts = (parsedData.examFocus || []).map((term: string, idx: number) => ({
        term,
        reversed: term.split("").reverse().join(""),
        definition: `Study focus item related to ${term} generated from your notes.`
      }));
    } else if (generateType === "flashcards") {
      noteUpdate.flashcards = parsedData;
    } else if (generateType === "quiz") {
      noteUpdate.quizzes = parsedData;
    }

    const updatedNote = await db.updateNote(userId, id, noteUpdate);
    res.json(updatedNote);
  } catch (err: any) {
    console.error("Error generating AI content:", err);
    res.status(500).json({ error: err.message });
  }
});


// ------------------------------------------
// GOALS CRUD ROUTING
// ------------------------------------------

app.get("/api/goals", requireAuth, async (req, res) => {
  const userId = (req as any).user.userId;
  try {
    const items = await db.getGoals(userId);
    res.json(items);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post("/api/goals", requireAuth, async (req, res) => {
  const userId = (req as any).user.userId;
  const { title, target, current, progress, category, subtasks } = req.body;

  if (!title) return res.status(400).json({ error: "Goal title is required" });

  try {
    const item = await db.createGoal(userId, {
      title,
      target: target || "",
      current: current || "",
      progress: progress || 0,
      category: category || "",
      subtasks: subtasks || [],
    });
    res.status(201).json(item);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.put("/api/goals/:id", requireAuth, async (req, res) => {
  const userId = (req as any).user.userId;
  const goalId = req.params.id;
  const { title, target, current, progress, category, subtasks } = req.body;

  try {
    const updated = await db.updateGoal(userId, goalId, {
      title,
      target,
      current,
      progress,
      category,
      subtasks,
    });
    if (!updated) return res.status(404).json({ error: "Goal not found" });
    res.json(updated);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.delete("/api/goals/:id", requireAuth, async (req, res) => {
  const userId = (req as any).user.userId;
  const goalId = req.params.id;

  try {
    const success = await db.deleteGoal(userId, goalId);
    if (!success) return res.status(404).json({ error: "Goal not found" });
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});


// ------------------------------------------
// TASKS CRUD ROUTING
// ------------------------------------------

app.get("/api/tasks", requireAuth, async (req, res) => {
  const userId = (req as any).user.userId;
  try {
    const items = await db.getTasks(userId);
    res.json(items);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post("/api/tasks", requireAuth, async (req, res) => {
  const userId = (req as any).user.userId;
  const { title, completed } = req.body;

  if (!title) return res.status(400).json({ error: "Task title is required" });

  try {
    const item = await db.createTask(userId, {
      title,
      completed: completed || false,
    });
    res.status(201).json(item);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.put("/api/tasks/:id", requireAuth, async (req, res) => {
  const userId = (req as any).user.userId;
  const taskId = req.params.id;
  const { title, completed } = req.body;

  try {
    const updated = await db.updateTask(userId, taskId, {
      title,
      completed,
    });
    if (!updated) return res.status(404).json({ error: "Task not found" });
    res.json(updated);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.delete("/api/tasks/:id", requireAuth, async (req, res) => {
  const userId = (req as any).user.userId;
  const taskId = req.params.id;

  try {
    const success = await db.deleteTask(userId, taskId);
    if (!success) return res.status(404).json({ error: "Task not found" });
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});


// ==========================================
// VITE DEV SERVER OR STATIC ASSET PRODUCTION HANDLER
// ==========================================
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    // Integrate Vite development server middleware
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    // Serve production build files
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`🚀 Digital Notebook Server running on http://localhost:${PORT}`);
    console.log(`   Environment: ${process.env.NODE_ENV || "development"}`);
    console.log(`   Database Type: ${dbType.toUpperCase()}`);
  });
}

startServer();
