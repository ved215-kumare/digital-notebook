import { useState, useEffect } from "react";
import { Edit3, Star, ArrowRight, History, Calendar as CalendarIcon, Quote } from "lucide-react";
import { DiaryEntry, Goal } from "../types";

interface DashboardTabProps {
  user: { name: string } | null;
  diaries: DiaryEntry[];
  goals: Goal[];
  onSaveQuickEntry: (title: string, content: string, tags: string[]) => void;
  onOpenEntry: (id: string) => void;
  onNavigateToTab: (tab: "diaries" | "goals" | "notes") => void;
}

export default function DashboardTab({
  user,
  diaries,
  goals,
  onSaveQuickEntry,
  onOpenEntry,
  onNavigateToTab,
}: DashboardTabProps) {
  const [quickTitle, setQuickTitle] = useState("");
  const [quickContent, setQuickContent] = useState("");
  const [quickTag, setQuickTag] = useState("Personal");
  const [currentDateString, setCurrentDateString] = useState("");
  const [quickTextColor, setQuickTextColor] = useState(() => {
    return localStorage.getItem("dashboard_quick_text_color") || "#1a1c1a";
  });

  const colorPresets = [
    { name: "Default (Charcoal)", value: "#1a1c1a" },
    { name: "Emerald", value: "#12423f" },
    { name: "Navy Blue", value: "#1a365d" },
    { name: "Crimson Red", value: "#ba1a1a" },
    { name: "Purple", value: "#5b21b6" },
    { name: "Forest Green", value: "#135200" },
  ];

  useEffect(() => {
    const options: Intl.DateTimeFormatOptions = { weekday: "long", month: "long", day: "numeric" };
    setCurrentDateString(new Date().toLocaleDateString("en-US", options));
  }, []);

  const handleQuickSave = () => {
    if (!quickTitle.trim()) {
      alert("Please provide an entry title.");
      return;
    }
    onSaveQuickEntry(quickTitle, quickContent, [quickTag]);
    setQuickTitle("");
    setQuickContent("");
  };

  // Find Fitness Goal or default
  const fitnessGoal = goals.find((g) => g.title.toLowerCase().includes("fit") || g.title.toLowerCase().includes("lose")) || goals[0];

  // Helper to get time elapsed
  const formatTimeAgo = (dateStr: string) => {
    const elapsed = Date.now() - new Date(dateStr).getTime();
    const mins = Math.floor(elapsed / (60 * 1000));
    if (mins < 60) return `${mins}m ago`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours}h ago`;
    return "Yesterday";
  };

  return (
    <div className="space-y-10 animate-fade-in font-sans">
      {/* Dashboard Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#e8e2d9] pb-6">
        <div>
          <span className="text-xs uppercase tracking-widest text-[#707977] font-bold">
            Dashboard Overview
          </span>
          <h2 className="font-display text-4xl font-bold text-[#1a1c1a] mt-1.5 leading-tight">
            Welcome back, {user?.name || "Julian"}.
          </h2>
        </div>
        <div className="flex items-center gap-2 bg-[#f4f3f1] border border-[#e8e2d9] px-4.5 py-2.5 rounded-xl shadow-sm">
          <CalendarIcon className="w-4 h-4 text-[#12423f]" />
          <span className="text-sm font-semibold text-[#1a1c1a]" id="current-date">
            {currentDateString || "Saturday, June 27"}
          </span>
        </div>
      </div>

      {/* Bento Grid Layout */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
        {/* Quick New Entry Card */}
        <section className="md:col-span-8 bg-white border-t-4 border-[#12423f] rounded-xl p-6 shadow-sm border border-[#e8e2d9] ambient-shadow flex flex-col justify-between">
          <div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
              <h3 className="font-display text-2xl font-bold text-[#1a1c1a] flex items-center gap-2">
                Quick New Entry
              </h3>
              <div className="flex items-center gap-2 bg-[#f4f3f1] p-1.5 rounded-lg border border-[#e8e2d9]">
                <span className="text-[9px] font-bold text-[#707977] uppercase tracking-wider px-1">Text Color:</span>
                <div className="flex gap-1">
                  {colorPresets.map((color) => (
                    <button
                      key={color.value}
                      onClick={() => {
                        setQuickTextColor(color.value);
                        localStorage.setItem("dashboard_quick_text_color", color.value);
                      }}
                      style={{ backgroundColor: color.value }}
                      className={`w-4.5 h-4.5 rounded-full border cursor-pointer transition-all ${
                        quickTextColor === color.value ? "ring-2 ring-offset-1 ring-[#12423f] scale-110" : "border-gray-300 opacity-80 hover:opacity-100"
                      }`}
                      title={color.name}
                    />
                  ))}
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <div className="border-b border-[#c0c8c6] pb-1.5 focus-within:border-[#12423f] transition-all">
                <input
                  type="text"
                  placeholder="Entry Title..."
                  value={quickTitle}
                  onChange={(e) => setQuickTitle(e.target.value)}
                  style={{ color: quickTextColor }}
                  className="w-full bg-transparent border-none focus:outline-none focus:ring-0 text-lg font-semibold placeholder-[#c0c8c6]"
                />
              </div>

              <div className="pt-2">
                <textarea
                  placeholder="Start writing your thoughts here..."
                  value={quickContent}
                  onChange={(e) => setQuickContent(e.target.value)}
                  style={{ color: quickTextColor }}
                  className="w-full bg-transparent border-none focus:outline-none focus:ring-0 text-sm placeholder-[#c0c8c6] h-32 resize-none leading-relaxed"
                />
              </div>
            </div>
          </div>

          <div className="mt-6 flex justify-between items-center pt-4 border-t border-[#efeeeb]">
            <div className="flex gap-2">
              <button
                onClick={() => setQuickTag(quickTag === "Personal" ? "Gym" : "Personal")}
                className="px-3 py-1 bg-[#efeeeb] hover:bg-[#e8e2d9] text-[#12423f] rounded text-xs font-semibold cursor-pointer transition-colors"
              >
                #{quickTag}
              </button>
              <button
                onClick={() => {
                  const tag = prompt("Enter custom tag:");
                  if (tag) setQuickTag(tag);
                }}
                className="px-2 py-1 bg-[#f4f3f1] text-[#707977] hover:text-[#12423f] rounded text-xs font-medium cursor-pointer transition-colors border border-[#e8e2d9] border-dashed"
              >
                + Tag
              </button>
            </div>
            <button
              onClick={handleQuickSave}
              className="bg-[#12423f] text-white px-6 py-2 rounded-lg text-xs font-bold hover:bg-opacity-90 transition-all cursor-pointer shadow-sm"
            >
              Save Entry
            </button>
          </div>
        </section>

        {/* Goal Progress Widget */}
        <section className="md:col-span-4 bg-white border border-[#e8e2d9] rounded-xl p-6 shadow-sm ambient-shadow flex flex-col justify-between">
          <div>
            <div className="flex justify-between items-start mb-2">
              <h3 className="font-display text-xl font-bold text-[#1a1c1a]">Goal Progress</h3>
              <Star className="w-5 h-5 text-[#12423f]" />
            </div>
            <p className="text-xs text-[#707977] mb-6">Keep it up! You're almost there.</p>

            <div className="flex flex-col items-center justify-center py-4">
              <div className="relative w-32 h-32">
                <svg className="w-full h-full transform -rotate-90">
                  <circle
                    className="text-[#efeeeb]"
                    cx="64"
                    cy="64"
                    fill="transparent"
                    r="52"
                    stroke="currentColor"
                    strokeWidth="8"
                  ></circle>
                  <circle
                    className="text-[#12423f] transition-all duration-1000 ease-out"
                    cx="64"
                    cy="64"
                    fill="transparent"
                    r="52"
                    stroke="currentColor"
                    strokeWidth="8"
                    strokeDasharray={2 * Math.PI * 52}
                    strokeDashoffset={2 * Math.PI * 52 * (1 - (fitnessGoal?.progress || 75) / 100)}
                  ></circle>
                </svg>
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="font-display text-3xl font-bold text-[#1a1c1a]">
                    {fitnessGoal?.progress || 75}%
                  </span>
                </div>
              </div>
              <h4 className="font-sans text-sm font-bold text-[#1a1c1a] mt-4">
                {fitnessGoal?.title || "Fitness Journey"}
              </h4>
            </div>
          </div>

          <button
            onClick={() => onNavigateToTab("goals")}
            className="w-full py-2 border border-[#c0c8c6] text-[#404847] hover:bg-[#faf9f6] text-xs font-semibold rounded-lg transition-colors cursor-pointer mt-4"
          >
            View Details
          </button>
        </section>

        {/* Recent Diaries List */}
        <section className="md:col-span-6 bg-white border border-[#e8e2d9] rounded-xl p-6 shadow-sm ambient-shadow flex flex-col justify-between">
          <div>
            <div className="flex justify-between items-center mb-5">
              <h3 className="font-display text-xl font-bold text-[#1a1c1a]">Recent Diaries</h3>
              <button
                onClick={() => onNavigateToTab("diaries")}
                className="text-xs font-bold text-[#12423f] hover:underline cursor-pointer"
              >
                View All
              </button>
            </div>

            <div className="space-y-4">
              {diaries.length === 0 ? (
                <div className="py-8 text-center text-[#707977] text-xs leading-relaxed">
                  No diary entries saved yet.
                  <br />
                  Start by writing your first reflection above!
                </div>
              ) : (
                diaries.slice(0, 3).map((entry) => (
                  <div
                    key={entry.id}
                    onClick={() => onOpenEntry(entry.id)}
                    className="group p-3 rounded-lg hover:bg-[#faf9f6] border border-transparent hover:border-[#e8e2d9] cursor-pointer transition-all duration-200"
                  >
                    <div className="flex justify-between items-start mb-1">
                      <h4 className="text-sm font-bold text-[#1a1c1a] group-hover:text-[#12423f] transition-colors truncate max-w-[70%]">
                        {entry.title}
                      </h4>
                      <span className="text-[10px] text-[#707977] font-medium shrink-0">
                        {formatTimeAgo(entry.createdAt)}
                      </span>
                    </div>
                    <p className="text-xs text-[#404847] line-clamp-1 mb-2">
                      {entry.content || "Empty entry content..."}
                    </p>
                    <div className="flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#12423f]"></span>
                      <span className="text-[10px] font-semibold text-[#707977]">
                        {entry.category}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </section>

        {/* Revision Reminder Card */}
        <section className="md:col-span-6 bg-[#3f3b34] text-white rounded-xl p-6 shadow-sm relative overflow-hidden flex flex-col justify-between border border-[#e9e1d7]/10">
          <div className="absolute top-0 right-0 w-32 h-32 opacity-5 pointer-events-none">
            <Quote className="w-32 h-32 text-white" />
          </div>

          <div className="relative z-10 space-y-4">
            <div className="flex items-center gap-2 mb-1">
              <History className="w-5 h-5 text-[#bcece6]" />
              <h3 className="font-display text-lg font-bold">Revision Reminder</h3>
            </div>

            <p className="text-xs text-[#e9e1d7] leading-relaxed">
              It's been 3 days since you took notes on <strong>"Modern Economics - Lecture 4"</strong>. Studies show reviewing now increases long-term retention by 60%.
            </p>

            <div
              onClick={() => onNavigateToTab("notes")}
              className="bg-white/10 hover:bg-white/15 p-3 rounded-lg border border-white/20 transition-all cursor-pointer flex justify-between items-center"
            >
              <span className="text-xs font-semibold text-white">Class Notes: Economics</span>
              <ArrowRight className="w-4 h-4 text-[#bcece6]" />
            </div>
          </div>

          <div className="flex gap-4 mt-6">
            <button
              onClick={() => onNavigateToTab("notes")}
              className="bg-[#12423f] text-white px-5 py-2 rounded-lg text-xs font-bold hover:bg-opacity-90 transition-all cursor-pointer"
            >
              Start Review
            </button>
            <button
              onClick={() => alert("Reminder dismissed. We'll remind you again in 2 days!")}
              className="text-[#e9e1d7] hover:text-white px-3 py-2 text-xs font-semibold transition-all cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        </section>
      </div>

      {/* Visual Atmosphere: Image Decoration & Quotes */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 h-auto md:h-60">
        <div className="md:col-span-2 h-48 md:h-full rounded-xl overflow-hidden shadow-sm relative group border border-[#e8e2d9]">
          <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent z-10 pointer-events-none"></div>
          <img
            className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
            src="https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&q=80&w=1200"
            alt="Physical Notebook on Wooden Desk"
            referrerPolicy="no-referrer"
          />
          <div className="absolute bottom-4 left-4 z-20 text-white">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#bcece6] leading-none mb-1">
              Tactile Stationery Philosophy
            </p>
            <p className="font-display text-lg font-bold">The Quiet Confidence of Paper</p>
          </div>
        </div>

        <div className="h-44 md:h-full rounded-xl overflow-hidden shadow-sm bg-[#12423f] flex flex-col justify-center items-center text-center p-6 border border-[#e8e2d9]">
          <Quote className="w-8 h-8 text-[#a1cfca] mb-2 opacity-80" />
          <blockquote className="font-display text-base md:text-lg italic text-white font-medium leading-relaxed max-w-xs">
            "The notebook is a mirror for the mind."
          </blockquote>
        </div>
      </div>
    </div>
  );
}
