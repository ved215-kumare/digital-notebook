import { useState, useEffect } from "react";
import { api } from "./api";
import { User, DiaryEntry, Goal, Task, TabType } from "./types";
import AuthPage from "./components/AuthPage";
import Sidebar from "./components/Sidebar";
import DashboardTab from "./components/DashboardTab";
import DiariesTab from "./components/DiariesTab";
import GoalsTab from "./components/GoalsTab";
import NotesTab from "./components/NotesTab";
import DayManagerTab from "./components/DayManagerTab";
import { Loader2, X, Sun, Moon, Shield, Phone, Send, Info, Camera, Mic, MapPin, Check, Menu } from "lucide-react";
import { motion } from "motion/react";

export default function App() {
  // Authentication states
  const [token, setToken] = useState<string | null>(localStorage.getItem("token"));
  const [user, setUser] = useState<User | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [dbStatus, setDbStatus] = useState({
    databaseType: "local",
    isConfigured: false,
    instructions: { current: "Checking connection..." }
  });

  // Application database states
  const [diaries, setDiaries] = useState<DiaryEntry[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);

  // Navigation states
  const [currentTab, setCurrentTab] = useState<TabType>("dashboard");
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);

  // Modals & Settings preferences states
  const [activeModal, setActiveModal] = useState<"settings" | "help" | "profile" | null>(null);
  const [theme, setTheme] = useState<"light" | "dark">((localStorage.getItem("theme") as any) || "light");
  const [permissions, setPermissions] = useState({ camera: true, microphone: false, geolocation: true });
  const [feedbackText, setFeedbackText] = useState("");
  const [feedbackSubmitted, setFeedbackSubmitted] = useState(false);

  // Profile edit forms states
  const [editName, setEditName] = useState("");
  const [editMobile, setEditMobile] = useState("");
  const [editAvatar, setEditAvatar] = useState("✍️");

  // Sync edit profile states when user loads
  useEffect(() => {
    if (user) {
      setEditName(user.name || "");
      setEditMobile(user.mobile || "");
      setEditAvatar(user.avatarUrl || "✍️");
    }
  }, [user]);

  // Handle actual theme class switching on HTML document element
  useEffect(() => {
    if (theme === "dark") {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
    localStorage.setItem("theme", theme);
  }, [theme]);
  const [activeDiaryEntryId, setActiveDiaryEntryId] = useState<string | null>(null);

  // Load database connection status
  useEffect(() => {
    api.getDBStatus().then((status) => {
      setDbStatus(status);
    });
  }, []);

  // Fetch logged-in user profile if token is present
  useEffect(() => {
    const checkAuth = async () => {
      if (token) {
        try {
          const data = await api.getMe();
          setUser(data.user);
        } catch (err) {
          console.warn("Auth token invalid or expired, clearing:", err);
          localStorage.removeItem("token");
          setToken(null);
        }
      }
      setAuthChecked(true);
    };
    checkAuth();
  }, [token]);

  // Synchronize data from backend when authenticated
  useEffect(() => {
    if (user) {
      loadUserData();
    }
  }, [user]);

  const loadUserData = async () => {
    try {
      const [entries, activeGoals, dayTasks] = await Promise.all([
        api.getDiaries(),
        api.getGoals(),
        api.getTasks()
      ]);
      setDiaries(entries);
      setGoals(activeGoals);
      setTasks(dayTasks);
    } catch (err) {
      console.error("Failed to fetch user synchronization records:", err);
    }
  };

  const handleAuthSuccess = (jwtToken: string, loggedInUser: User) => {
    localStorage.setItem("token", jwtToken);
    setToken(jwtToken);
    setUser(loggedInUser);
  };

  // Mock guest login bypass
  const handleMockAccess = () => {
    const mockUser: User = {
      id: "julian-user",
      name: "Julian",
      email: "julian@notebook.com"
    };
    localStorage.setItem("token", "mock-token-secret-12345");
    setToken("mock-token-secret-12345");
    setUser(mockUser);
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    setToken(null);
    setUser(null);
    setDiaries([]);
    setGoals([]);
    setTasks([]);
    setCurrentTab("dashboard");
  };

  // ------------------------------------------
  // DIARIES WORKSPACE INTERACTIVE TRIGGERS
  // ------------------------------------------

  const handleSaveDiaryEntry = async (entryData: Partial<DiaryEntry>) => {
    try {
      if (entryData.id) {
        // Update
        const updated = await api.updateDiary(entryData.id, entryData);
        setDiaries(diaries.map((d) => (d.id === updated.id ? updated : d)));
        alert("Diary entry updated securely inside permanent database!");
      } else {
        // Create
        const created = await api.createDiary(entryData);
        setDiaries([created, ...diaries]);
        setActiveDiaryEntryId(created.id);
        alert("New diary entry saved successfully inside permanent database!");
      }
    } catch (err: any) {
      alert(`Database Save Error: ${err.message}`);
    }
  };

  const handleDeleteDiaryEntry = async (id: string) => {
    try {
      const success = await api.deleteDiary(id);
      if (success) {
        setDiaries(diaries.filter((d) => d.id !== id));
        if (activeDiaryEntryId === id) {
          setActiveDiaryEntryId(null);
        }
        alert("Diary entry deleted successfully from permanent database!");
      }
    } catch (err: any) {
      alert(`Database Delete Error: ${err.message}`);
    }
  };

  // Dashboard quick saver
  const handleSaveQuickEntry = async (title: string, content: string, tags: string[]) => {
    try {
      const created = await api.createDiary({
        title,
        content,
        tags,
        category: tags[0] || "Personal",
        mood: "Reflective",
        attachments: []
      });
      setDiaries([created, ...diaries]);
      setActiveDiaryEntryId(created.id);
      setCurrentTab("diaries");
      alert("Quick diary entry saved! Redirecting to Editor.");
    } catch (err: any) {
      alert(`Quick Save Error: ${err.message}`);
    }
  };

  const handleOpenEntry = (id: string) => {
    setActiveDiaryEntryId(id);
    setCurrentTab("diaries");
  };


  // ------------------------------------------
  // GOALS WORKSPACE INTERACTIVE TRIGGERS
  // ------------------------------------------

  const handleAddGoal = async (goalData: Partial<Goal>) => {
    try {
      const created = await api.createGoal(goalData);
      setGoals([...goals, created]);
      alert("New goal added securely inside permanent database!");
    } catch (err: any) {
      alert(`Goal Save Error: ${err.message}`);
    }
  };

  const handleUpdateGoal = async (id: string, goalData: Partial<Goal>) => {
    try {
      const updated = await api.updateGoal(id, goalData);
      setGoals(goals.map((g) => (g.id === id ? updated : g)));
    } catch (err: any) {
      console.error("Failed to update goal:", err.message);
    }
  };

  const handleDeleteGoal = async (id: string) => {
    try {
      const success = await api.deleteGoal(id);
      if (success) {
        setGoals(goals.filter((g) => g.id !== id));
      }
    } catch (err: any) {
      console.error("Failed to delete goal:", err.message);
    }
  };


  // ------------------------------------------
  // TASKS / DAY MANAGER WORKSPACE TRIGGERS
  // ------------------------------------------

  const handleAddTask = async (title: string) => {
    try {
      const created = await api.createTask(title);
      setTasks([...tasks, created]);
    } catch (err: any) {
      alert(`Task Create Error: ${err.message}`);
    }
  };

  const handleToggleTask = async (id: string, completed: boolean) => {
    try {
      const updated = await api.updateTask(id, completed);
      setTasks(tasks.map((t) => (t.id === id ? updated : t)));
    } catch (err: any) {
      console.error("Failed to update task:", err.message);
    }
  };

  const handleDeleteTask = async (id: string) => {
    try {
      const success = await api.deleteTask(id);
      if (success) {
        setTasks(tasks.filter((t) => t.id !== id));
      }
    } catch (err: any) {
      console.error("Failed to delete task:", err.message);
    }
  };


  // ------------------------------------------
  // CONDITIONAL RENDER WORKSPACE TABS
  // ------------------------------------------

  const renderTabContent = () => {
    switch (currentTab) {
      case "dashboard":
        return (
          <DashboardTab
            user={user}
            diaries={diaries}
            goals={goals}
            onSaveQuickEntry={handleSaveQuickEntry}
            onOpenEntry={handleOpenEntry}
            onNavigateToTab={(tab) => {
              setCurrentTab(tab);
            }}
          />
        );
      case "diaries":
        return (
          <DiariesTab
            diaries={diaries}
            activeEntryId={activeDiaryEntryId}
            onSelectEntry={setActiveDiaryEntryId}
            onSaveEntry={handleSaveDiaryEntry}
            onDeleteEntry={handleDeleteDiaryEntry}
          />
        );
      case "goals":
        return (
          <GoalsTab
            goals={goals}
            onAddGoal={handleAddGoal}
            onUpdateGoal={handleUpdateGoal}
            onDeleteGoal={handleDeleteGoal}
          />
        );
      case "notes":
        return <NotesTab user={user} />;
      case "day-manager":
        return (
          <DayManagerTab
            tasks={tasks}
            onAddTask={handleAddTask}
            onToggleTask={handleToggleTask}
            onDeleteTask={handleDeleteTask}
          />
        );
      default:
        return null;
    }
  };

  // Loading indicator for credentials validation
  if (!authChecked) {
    return (
      <div className="min-h-screen bg-[#faf9f6] flex flex-col justify-center items-center">
        <Loader2 className="w-8 h-8 text-[#12423f] animate-spin mb-4" />
        <p className="text-sm font-semibold text-[#12423f] tracking-wide animate-pulse font-sans">
          Opening Digital Notebook...
        </p>
      </div>
    );
  }

  // Not logged in -> Show Credentials Entry Screen
  if (!user) {
    return <AuthPage onAuthSuccess={handleAuthSuccess} onMockAccess={handleMockAccess} dbStatus={dbStatus} />;
  }

  // Logged in -> Show Sidebar and Dashboard layout
  return (
    <div className="min-h-screen bg-[#faf9f6] dark:bg-[#121414] text-[#1a1c1a] dark:text-[#e2e3e1] flex font-sans transition-colors duration-300 relative overflow-x-hidden">
      {/* Mobile Sidebar Backdrop Overlay */}
      {isSidebarOpen && (
        <div 
          className="fixed inset-0 bg-black/40 backdrop-blur-xs z-25 md:hidden transition-opacity duration-300"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      {/* Floating Sidebar Toggle Button */}
      <button
        onClick={() => setIsSidebarOpen(!isSidebarOpen)}
        className={`fixed top-4 z-40 p-2.5 bg-[#f4f3f1] dark:bg-[#202322] border border-[#e8e2d9] dark:border-[#2d3130] text-[#12423f] dark:text-[#a3d9cf] rounded-xl shadow-md hover:shadow-lg hover:bg-[#e8e2d9] dark:hover:bg-[#2a2d2c] active:scale-95 transition-all duration-300 cursor-pointer flex items-center justify-center ${
          isSidebarOpen ? "left-[256px] md:left-[272px]" : "left-4"
        }`}
        title={isSidebarOpen ? "Collapse Sidebar" : "Expand Sidebar"}
      >
        {isSidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
      </button>

      {/* Sidebar Navigation */}
      <Sidebar
        currentTab={currentTab}
        onTabChange={(tab) => {
          setCurrentTab(tab);
          // Auto close on mobile/tablet widths
          if (window.innerWidth < 768) {
            setIsSidebarOpen(false);
          }
        }}
        user={user}
        onLogout={handleLogout}
        onNewEntryClick={() => {
          setActiveDiaryEntryId(null);
          setCurrentTab("diaries");
          if (window.innerWidth < 768) {
            setIsSidebarOpen(false);
          }
        }}
        dbType={dbStatus.databaseType}
        onOpenSettings={() => {
          setActiveModal("settings");
          if (window.innerWidth < 768) {
            setIsSidebarOpen(false);
          }
        }}
        onOpenHelp={() => {
          setActiveModal("help");
          if (window.innerWidth < 768) {
            setIsSidebarOpen(false);
          }
        }}
        onOpenProfile={() => {
          setActiveModal("profile");
          if (window.innerWidth < 768) {
            setIsSidebarOpen(false);
          }
        }}
        isOpen={isSidebarOpen}
      />

      {/* Main workspace container canvas */}
      <main className={`flex-1 p-4 sm:p-6 md:p-12 lg:p-16 min-h-screen transition-all duration-300 ease-in-out ${isSidebarOpen ? "md:ml-64" : "ml-0"}`}>
        <div className="max-w-6xl mx-auto pt-14 md:pt-4">
          {renderTabContent()}
        </div>
      </main>

      {/* MODAL OVERLAYS */}
      {activeModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-white dark:bg-[#202322] border border-[#e8e2d9] dark:border-[#2d3130] rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl flex flex-col max-h-[90vh]"
          >
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-[#efeeeb] dark:border-[#2d3130] flex items-center justify-between bg-[#f4f3f1] dark:bg-[#1a1c1c]">
              <h3 className="font-display font-extrabold text-lg text-[#12423f] dark:text-[#a3d9cf] flex items-center gap-2">
                {activeModal === "settings" && <Shield className="w-5 h-5" />}
                {activeModal === "help" && <Info className="w-5 h-5" />}
                {activeModal === "profile" && <span className="text-xl">{editAvatar}</span>}
                {activeModal === "settings" && "Settings & Preferences"}
                {activeModal === "help" && "Helpline & Guidelines"}
                {activeModal === "profile" && "Edit Your Profile"}
              </h3>
              <button
                onClick={() => {
                  setActiveModal(null);
                  setFeedbackSubmitted(false);
                  setFeedbackText("");
                }}
                className="p-1.5 text-gray-400 hover:text-gray-600 dark:hover:text-white rounded-lg hover:bg-gray-100 dark:hover:bg-[#2d3130] transition-all cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 overflow-y-auto space-y-6 text-sm">
              {/* PROFILE MODAL CONTENT */}
              {activeModal === "profile" && (
                <div className="space-y-4">
                  <div className="flex flex-col items-center justify-center space-y-3 pb-2">
                    <div className="w-16 h-16 rounded-full bg-[#12423f]/10 text-white flex items-center justify-center text-3xl border-2 border-[#12423f] dark:border-[#a3d9cf]">
                      {editAvatar}
                    </div>
                    <p className="text-xs font-bold text-[#707977] dark:text-[#8e918f]">Select Your Study Persona Avatar</p>
                    <div className="flex gap-2">
                      {["👨‍💻", "👩‍🎓", "📚", "✍️", "🌟", "🧠"].map((emoji) => (
                        <button
                          key={emoji}
                          type="button"
                          onClick={() => setEditAvatar(emoji)}
                          className={`w-9 h-9 text-xl rounded-lg border flex items-center justify-center hover:scale-110 active:scale-95 transition-all cursor-pointer ${
                            editAvatar === emoji
                              ? "bg-[#e8e2d9] border-[#12423f] dark:bg-[#2d3130]"
                              : "bg-gray-50 dark:bg-[#1a1c1c] border-gray-200 dark:border-transparent"
                          }`}
                        >
                          {emoji}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-bold text-[#404847] dark:text-[#c4c7c5]">Full Name</label>
                    <input
                      type="text"
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      className="w-full bg-[#faf9f6] dark:bg-[#1a1c1c] border border-[#c0c8c6] dark:border-[#2d3130] rounded-xl px-4 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-[#12423f] dark:text-white"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-bold text-[#404847] dark:text-[#c4c7c5]">Mobile Number / Login ID</label>
                    <input
                      type="text"
                      placeholder="e.g. +1 234 567 890"
                      value={editMobile}
                      onChange={(e) => setEditMobile(e.target.value)}
                      className="w-full bg-[#faf9f6] dark:bg-[#1a1c1c] border border-[#c0c8c6] dark:border-[#2d3130] rounded-xl px-4 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-[#12423f] dark:text-white"
                    />
                  </div>

                  <div className="pt-2">
                    <button
                      onClick={() => {
                        if (user) {
                          setUser({ ...user, name: editName, mobile: editMobile, avatarUrl: editAvatar });
                        }
                        setActiveModal(null);
                        alert("Profile changes applied successfully!");
                      }}
                      className="w-full py-2.5 bg-[#12423f] text-white dark:bg-[#a3d9cf] dark:text-[#12423f] rounded-xl text-xs font-bold hover:bg-opacity-95 transition-all cursor-pointer"
                    >
                      Apply Profile Changes
                    </button>
                  </div>
                </div>
              )}

              {/* SETTINGS MODAL CONTENT */}
              {activeModal === "settings" && (
                <div className="space-y-6">
                  {/* Theme toggler */}
                  <div className="flex items-center justify-between p-3 bg-[#faf9f6] dark:bg-[#1a1c1c] rounded-xl border border-[#e8e2d9] dark:border-[#2d3130]">
                    <div>
                      <h4 className="font-bold text-xs text-[#12423f] dark:text-[#a3d9cf]">Interface Visual Theme</h4>
                      <p className="text-[10px] text-[#707977] dark:text-[#8e918f] mt-0.5">Toggle light or dark reading modes</p>
                    </div>
                    <button
                      onClick={() => setTheme(theme === "light" ? "dark" : "light")}
                      className="p-2 bg-white dark:bg-[#202322] border border-[#c0c8c6] dark:border-[#2d3130] rounded-xl hover:bg-gray-50 transition-all cursor-pointer flex items-center gap-1 text-xs font-bold dark:text-white"
                    >
                      {theme === "light" ? (
                        <>
                          <Moon className="w-4 h-4 text-slate-700 dark:text-white" />
                          <span>Dark Mode</span>
                        </>
                      ) : (
                        <>
                          <Sun className="w-4 h-4 text-amber-500" />
                          <span>Light Mode</span>
                        </>
                      )}
                    </button>
                  </div>

                  {/* Permissions checkboxes */}
                  <div className="space-y-3">
                    <h4 className="text-xs font-bold text-[#404847] dark:text-[#c4c7c5] uppercase tracking-wider">Requested App Permissions</h4>
                    <div className="space-y-2">
                      <label className="flex items-center justify-between p-3 bg-[#faf9f6] dark:bg-[#1a1c1c] border border-[#e8e2d9] dark:border-[#2d3130] rounded-xl cursor-pointer">
                        <div className="flex items-center gap-3">
                          <MapPin className="w-4 h-4 text-[#707977] dark:text-[#8e918f]" />
                          <div>
                            <p className="text-xs font-bold">Geolocation Tracking</p>
                            <p className="text-[10px] text-[#707977] dark:text-[#8e918f]">Tag write locations inside diaries</p>
                          </div>
                        </div>
                        <input
                          type="checkbox"
                          checked={permissions.geolocation}
                          onChange={(e) => setPermissions({ ...permissions, geolocation: e.target.checked })}
                          className="w-4 h-4 accent-[#12423f]"
                        />
                      </label>

                      <label className="flex items-center justify-between p-3 bg-[#faf9f6] dark:bg-[#1a1c1c] border border-[#e8e2d9] dark:border-[#2d3130] rounded-xl cursor-pointer">
                        <div className="flex items-center gap-3">
                          <Mic className="w-4 h-4 text-[#707977] dark:text-[#8e918f]" />
                          <div>
                            <p className="text-xs font-bold">Microphone Voice Recording</p>
                            <p className="text-[10px] text-[#707977] dark:text-[#8e918f]">Dictate lectures directly</p>
                          </div>
                        </div>
                        <input
                          type="checkbox"
                          checked={permissions.microphone}
                          onChange={(e) => setPermissions({ ...permissions, microphone: e.target.checked })}
                          className="w-4 h-4 accent-[#12423f]"
                        />
                      </label>

                      <label className="flex items-center justify-between p-3 bg-[#faf9f6] dark:bg-[#1a1c1c] border border-[#e8e2d9] dark:border-[#2d3130] rounded-xl cursor-pointer">
                        <div className="flex items-center gap-3">
                          <Camera className="w-4 h-4 text-[#707977] dark:text-[#8e918f]" />
                          <div>
                            <p className="text-xs font-bold">Camera Image Capture</p>
                            <p className="text-[10px] text-[#707977] dark:text-[#8e918f]">Take snapshots of sketch boards</p>
                          </div>
                        </div>
                        <input
                          type="checkbox"
                          checked={permissions.camera}
                          onChange={(e) => setPermissions({ ...permissions, camera: e.target.checked })}
                          className="w-4 h-4 accent-[#12423f]"
                        />
                      </label>
                    </div>
                  </div>

                  <div className="pt-2">
                    <button
                      onClick={() => setActiveModal(null)}
                      className="w-full py-2 bg-[#12423f] dark:bg-[#a3d9cf] text-white dark:text-[#12423f] text-xs font-bold rounded-xl cursor-pointer"
                    >
                      Close Preferences
                    </button>
                  </div>
                </div>
              )}

              {/* HELPLINE & GUIDELINES MODAL CONTENT */}
              {activeModal === "help" && (
                <div className="space-y-4">
                  {/* Guidelines tabs / list */}
                  <div className="space-y-3">
                    <h4 className="text-xs font-bold text-[#12423f] dark:text-[#a3d9cf] uppercase tracking-wider">Notebook Quick Guides</h4>
                    <div className="space-y-2 text-xs">
                      <details className="group bg-[#faf9f6] dark:bg-[#1a1c1c] border border-[#e8e2d9] dark:border-[#2d3130] rounded-xl p-3 [&_summary::-webkit-details-marker]:hidden">
                        <summary className="flex items-center justify-between font-bold cursor-pointer text-[#12423f] dark:text-[#a3d9cf]">
                          <span>1. How to manage lecture notes?</span>
                          <span className="transition group-open:rotate-180">&darr;</span>
                        </summary>
                        <p className="mt-2 text-gray-600 dark:text-gray-300 leading-relaxed text-[11px]">
                          Go to the <strong>Notes</strong> tab on the sidebar. From there, you can view your notebooks list, click <strong>Add Lecture Note</strong>, input a course code and transcription/notes, and click save. To delete, simply click the trash icon on the card!
                        </p>
                      </details>

                      <details className="group bg-[#faf9f6] dark:bg-[#1a1c1c] border border-[#e8e2d9] dark:border-[#2d3130] rounded-xl p-3 [&_summary::-webkit-details-marker]:hidden">
                        <summary className="flex items-center justify-between font-bold cursor-pointer text-[#12423f] dark:text-[#a3d9cf]">
                          <span>2. How does the AI Assistant work?</span>
                          <span className="transition group-open:rotate-180">&darr;</span>
                        </summary>
                        <p className="mt-2 text-gray-600 dark:text-gray-300 leading-relaxed text-[11px]">
                          Open any lecture notebook and click the <strong>Generate AI</strong> buttons inside each tab. Gemini will read your notes and generate an academic summary, revision flashcards, or interactive quizzes with instant correction explanations!
                        </p>
                      </details>

                      <details className="group bg-[#faf9f6] dark:bg-[#1a1c1c] border border-[#e8e2d9] dark:border-[#2d3130] rounded-xl p-3 [&_summary::-webkit-details-marker]:hidden">
                        <summary className="flex items-center justify-between font-bold cursor-pointer text-[#12423f] dark:text-[#a3d9cf]">
                          <span>3. What is Revision Mode?</span>
                          <span className="transition group-open:rotate-180">&darr;</span>
                        </summary>
                        <p className="mt-2 text-gray-600 dark:text-gray-300 leading-relaxed text-[11px]">
                          Toggle the <strong>Revision Mode</strong> switch at the top right of your opened notebook to activate active recall boxes. This prompts you with thinking questions that force deep neurological consolidation!
                        </p>
                      </details>
                    </div>
                  </div>

                  {/* Student Support Helpline list */}
                  <div className="bg-[#efeeeb] dark:bg-[#1a1c1c] p-4 rounded-xl space-y-2 border border-[#e8e2d9] dark:border-[#2d3130]">
                    <h4 className="text-xs font-bold text-[#12423f] dark:text-[#a3d9cf] flex items-center gap-1">
                      <Phone className="w-3.5 h-3.5" /> Emergency Helplines
                    </h4>
                    <ul className="space-y-1 text-[11px] text-[#404847] dark:text-[#c4c7c5] font-medium">
                      <li>📞 <strong>Academic Support Center:</strong> +1 (800) 555-0199</li>
                      <li>📞 <strong>Student Mental Wellbeing Helpline:</strong> +1 (800) 273-TALK (8255)</li>
                      <li>📧 <strong>Direct Email Support:</strong> support@notebook.college.edu</li>
                    </ul>
                  </div>

                  {/* Support tickets form */}
                  <div className="space-y-2 pt-1 border-t border-gray-100 dark:border-[#2d3130]">
                    <h4 className="text-xs font-bold text-[#404847] dark:text-[#c4c7c5]">Submit Helpdesk Ticket</h4>
                    {feedbackSubmitted ? (
                      <div className="bg-green-100 text-green-800 p-3 rounded-xl text-xs font-bold flex items-center gap-2">
                        <Check className="w-4 h-4" /> Support ticket submitted successfully! We will email you back within 2 hours.
                      </div>
                    ) : (
                      <div className="flex gap-2">
                        <input
                          type="text"
                          placeholder="Describe your issue or feature request..."
                          value={feedbackText}
                          onChange={(e) => setFeedbackText(e.target.value)}
                          className="flex-1 bg-[#faf9f6] dark:bg-[#1a1c1c] border border-[#c0c8c6] dark:border-[#2d3130] rounded-xl px-3 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-[#12423f] dark:text-white"
                        />
                        <button
                          onClick={() => {
                            if (feedbackText.trim()) setFeedbackSubmitted(true);
                          }}
                          className="px-3 bg-[#12423f] dark:bg-[#a3d9cf] text-white dark:text-[#12423f] rounded-xl flex items-center justify-center cursor-pointer"
                        >
                          <Send className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
}
