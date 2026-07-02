import React, { useState, useEffect } from "react";
import { Pin, Quote, PlusCircle, Check, Trash2, Calendar, Coffee, EyeOff } from "lucide-react";
import { Task } from "../types";

interface DayManagerTabProps {
  tasks: Task[];
  onAddTask: (title: string) => void;
  onToggleTask: (id: string, completed: boolean) => void;
  onDeleteTask: (id: string) => void;
}

export default function DayManagerTab({ tasks, onAddTask, onToggleTask, onDeleteTask }: DayManagerTabProps) {
  const [taskInput, setTaskInput] = useState("");
  const [timeLeftStr, setTimeLeftStr] = useState("14h 20m 15s");

  // Real-time Countdown timer calculation until next midnight (Fresh Start)
  useEffect(() => {
    const calcTimeLeft = () => {
      const now = new Date();
      const nextMidnight = new Date();
      nextMidnight.setHours(24, 0, 0, 0); // Next midnight

      const diffMs = nextMidnight.getTime() - now.getTime();
      const hours = Math.floor(diffMs / (1000 * 60 * 60));
      const minutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((diffMs % (1000 * 60)) / 1000);

      setTimeLeftStr(`${hours}h ${minutes}m ${seconds}s`);
    };

    calcTimeLeft();
    const timer = setInterval(calcTimeLeft, 1000);
    return () => clearInterval(timer);
  }, []);

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskInput.trim()) return;
    onAddTask(taskInput.trim());
    setTaskInput("");
  };

  return (
    <div className="space-y-10 animate-fade-in font-sans">
      {/* Header section with countdown reset timer */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#e8e2d9] pb-6">
        <div>
          <span className="text-xs uppercase tracking-widest text-[#707977] font-bold">
            Daily Execution
          </span>
          <h2 className="font-display text-4xl font-bold text-[#1a1c1a] mt-1.5 leading-tight">
            Day Manager
          </h2>
          <div className="flex items-center gap-2 text-[#707977] text-xs font-semibold mt-1">
            <Coffee className="w-4 h-4 text-[#12423f]" />
            <span>
              Fresh Start: Resets in <span className="text-[#12423f] font-bold">{timeLeftStr}</span>
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            onClick={() => alert("Current day resets every midnight to clear your checklist and start with a blank slate.")}
            className="p-2.5 bg-white border border-[#e8e2d9] rounded-full text-[#707977] hover:text-[#12423f] cursor-pointer shadow-sm transition-all"
          >
            <Calendar className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Grid: Left Focus Zone vs Right Tasks */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Focus zone panel (Important Today & Motivation) */}
        <section className="lg:col-span-5 flex flex-col gap-6">
          {/* Important Today Anchor Task Card */}
          <div className="bg-[#12423f] text-white p-6 rounded-xl shadow-sm ambient-shadow relative overflow-hidden group border border-[#e8e2d9]/10">
            <div className="absolute -right-10 -bottom-10 w-40 h-40 bg-white/10 rounded-full blur-3xl transition-transform duration-750 group-hover:scale-125"></div>
            <div className="relative z-10 space-y-4">
              <div className="flex items-center gap-2 text-[#a1cfca]">
                <Pin className="w-4.5 h-4.5 rotate-45" />
                <span className="text-[10px] uppercase font-bold tracking-widest">
                  Important Today
                </span>
              </div>
              <h3 className="font-display text-2xl font-bold">Finalize Thesis Abstract</h3>
              <p className="text-xs text-[#a1cfca] leading-relaxed">
                Ensure the core methodology is clearly stated and align with Dr. Aris's feedback from Tuesday. Deadline for submission is tomorrow at 9 AM.
              </p>
            </div>
          </div>

          {/* Daily Motivation Quote */}
          <div className="bg-[#e8e2d9] p-6 rounded-xl border border-[#cbc6bd] text-center flex flex-col items-center justify-center space-y-3">
            <Quote className="w-5 h-5 text-[#12423f]/50" />
            <p className="font-display text-base font-bold text-[#12423f] italic leading-relaxed px-4">
              "The way to get started is to quit talking and begin doing."
            </p>
            <span className="text-[10px] font-bold text-[#707977] uppercase tracking-wider">
              — Walt Disney
            </span>
          </div>

          {/* Visual Desk Sunrise Space */}
          <div className="h-56 w-full rounded-xl overflow-hidden relative shadow-sm border border-[#e8e2d9] group">
            <div className="absolute inset-0 bg-gradient-to-t from-[#12423f]/40 to-transparent z-10"></div>
            <img
              className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
              src="https://images.unsplash.com/photo-1517842645767-c639042777db?auto=format&fit=crop&q=80&w=400"
              alt="Desk Gold Hour Sunlight"
              referrerPolicy="no-referrer"
            />
            <div className="absolute bottom-4 left-4 z-20 text-white space-y-0.5">
              <p className="text-[9px] uppercase font-bold text-[#bcece6] tracking-wider leading-none">Workspace Vibe</p>
              <p className="font-display text-sm font-bold">Breathe &amp; Create</p>
            </div>
          </div>
        </section>

        {/* Today's Tasks section checklist synced with backend! */}
        <section className="lg:col-span-7 bg-white p-6 border border-[#e8e2d9] rounded-xl shadow-sm ambient-shadow flex flex-col justify-between min-h-[450px]">
          <div>
            <div className="flex justify-between items-center mb-6">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 bg-[#e8e2d9] text-[#12423f] rounded-lg flex items-center justify-center">
                  <Check className="w-5 h-5 font-bold" />
                </div>
                <h3 className="font-display text-xl font-bold text-[#1a1c1a]">Today's Tasks</h3>
              </div>
              <button
                onClick={() => {
                  const completed = tasks.filter(t => t.completed);
                  completed.forEach(t => onDeleteTask(t.id));
                  alert("Cleared all completed items from permanent database!");
                }}
                className="text-xs font-bold text-[#12423f] hover:underline cursor-pointer"
              >
                Clear Completed
              </button>
            </div>

            {/* List of Tasks */}
            <div className="space-y-3">
              {tasks.length === 0 ? (
                <div className="py-12 text-center text-[#707977] text-xs">
                  No tasks set for today yet.
                  <br />
                  Add a quick check item below to get started!
                </div>
              ) : (
                tasks.map((task) => (
                  <div
                    key={task.id}
                    className="group flex items-center justify-between p-3.5 bg-[#faf9f6] rounded-lg border border-transparent hover:border-[#12423f]/20 hover:bg-white transition-all cursor-pointer"
                  >
                    <div className="flex items-center gap-3 flex-1 min-w-0">
                      <button
                        onClick={() => onToggleTask(task.id, !task.completed)}
                        className={`w-5.5 h-5.5 rounded-full border-2 flex items-center justify-center transition-all active:scale-90 cursor-pointer ${
                          task.completed
                            ? "bg-[#12423f] border-[#12423f] text-white"
                            : "border-[#c0c8c6] hover:border-[#12423f]"
                        }`}
                      >
                        {task.completed && <Check className="w-3.5 h-3.5 font-bold text-white" />}
                      </button>
                      <span
                        onClick={() => onToggleTask(task.id, !task.completed)}
                        className={`text-xs font-medium text-[#1a1c1a] truncate select-none ${
                          task.completed ? "line-through text-[#707977] opacity-65" : ""
                        }`}
                      >
                        {task.title}
                      </span>
                    </div>

                    <button
                      onClick={() => onDeleteTask(task.id)}
                      className="opacity-0 group-hover:opacity-100 text-[#707977] hover:text-[#ba1a1a] transition-all p-1 hover:bg-[#ffdad6]/10 rounded cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Quick Task add text box */}
          <form onSubmit={handleAddTask} className="mt-8 pt-4 border-t border-[#efeeeb] flex items-center gap-3">
            <PlusCircle className="w-5.5 h-5.5 text-[#707977]" />
            <input
              type="text"
              placeholder="Add a quick task..."
              value={taskInput}
              onChange={(e) => setTaskInput(e.target.value)}
              className="w-full bg-transparent border-none focus:ring-0 focus:outline-none text-xs text-[#1a1c1a] placeholder-[#c0c8c6] py-1.5"
            />
          </form>
        </section>
      </div>

      {/* Focus Mode button footer */}
      <div className="mt-12 flex justify-center">
        <button
          onClick={() => {
            // Trigger the focus button element programmatically to enter Focus Mode in Editor
            const toggleBtn = document.getElementById("focus-toggle");
            if (toggleBtn) {
              alert("Entering Deep Focus Zone! Opening Editor in full screen focus mode.");
              toggleBtn.click();
            } else {
              alert("Deep Focus Mode activated. Close all tabs to stay in the zone!");
            }
          }}
          className="flex items-center gap-2.5 bg-white px-8 py-3 rounded-full border border-[#e8e2d9] shadow-sm text-xs font-bold text-[#404847] hover:text-[#12423f] hover:border-[#12423f] hover:shadow-md transition-all group cursor-pointer"
        >
          <EyeOff className="w-4 h-4 text-[#707977] group-hover:text-[#12423f] transition-colors" />
          Enter Deep Focus Mode
        </button>
      </div>
    </div>
  );
}
