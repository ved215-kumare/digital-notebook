import { useState, useEffect } from "react";
import { Plus, CheckSquare, Trophy, AlertCircle, Timer, Play, Pause, RotateCcw, Volume2, Sparkles, LogIn } from "lucide-react";
import { Goal, Subtask } from "../types";

interface GoalsTabProps {
  goals: Goal[];
  onAddGoal: (goal: Partial<Goal>) => void;
  onUpdateGoal: (id: string, goal: Partial<Goal>) => void;
  onDeleteGoal: (id: string) => void;
}

export default function GoalsTab({ goals, onAddGoal, onUpdateGoal, onDeleteGoal }: GoalsTabProps) {
  // Goals forms
  const [showAddForm, setShowAddForm] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newCategory, setNewCategory] = useState("Health & Fitness");
  const [newTarget, setNewTarget] = useState("");
  const [newCurrent, setNewCurrent] = useState("");
  const [newSubtasksInput, setNewSubtasksInput] = useState("");

  // Pomodoro timer states
  const [timerSeconds, setTimerSeconds] = useState(25 * 60);
  const [timerActive, setTimerActive] = useState(false);
  const [timerMode, setTimerMode] = useState<"work" | "break">("work");

  // Pomodoro Countdown Logic
  useEffect(() => {
    let interval: any = null;
    if (timerActive && timerSeconds > 0) {
      interval = setInterval(() => {
        setTimerSeconds((prev) => prev - 1);
      }, 1000);
    } else if (timerSeconds === 0) {
      setTimerActive(false);
      playSynthBeep();
      if (timerMode === "work") {
        alert("📚 Work sprint finished! Take a 5-minute breather.");
        setTimerMode("break");
        setTimerSeconds(5 * 60);
      } else {
        alert("⚡ Break finished! Time to get back into the zone.");
        setTimerMode("work");
        setTimerSeconds(25 * 60);
      }
    }
    return () => clearInterval(interval);
  }, [timerActive, timerSeconds, timerMode]);

  // Web Audio API custom synthesizer (Beeps when timer runs out)
  const playSynthBeep = () => {
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const oscillator = audioCtx.createOscillator();
      const gainNode = audioCtx.createGain();

      oscillator.connect(gainNode);
      gainNode.connect(audioCtx.destination);

      oscillator.type = "sine";
      oscillator.frequency.setValueAtTime(440, audioCtx.currentTime); // A4 note
      gainNode.gain.setValueAtTime(0.5, audioCtx.currentTime);

      oscillator.start();
      oscillator.stop(audioCtx.currentTime + 0.5); // beep for 0.5s
    } catch (e) {
      console.warn("Audio Context not supported or allowed yet.");
    }
  };

  const formatTimerTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  // Form submit
  const handleCreateGoal = () => {
    if (!newTitle.trim()) {
      alert("Goal title is required");
      return;
    }
    const parsedSubtasks: Subtask[] = newSubtasksInput
      .split("\n")
      .filter((line) => line.trim() !== "")
      .map((title) => ({ title: title.trim(), completed: false }));

    onAddGoal({
      title: newTitle,
      category: newCategory,
      target: newTarget,
      current: newCurrent,
      progress: 0,
      subtasks: parsedSubtasks,
    });

    setNewTitle("");
    setNewTarget("");
    setNewCurrent("");
    setNewSubtasksInput("");
    setShowAddForm(false);
  };

  // Log subtask completion and progress
  const toggleSubtask = (goalId: string, subtaskIdx: number) => {
    const goal = goals.find((g) => g.id === goalId);
    if (!goal) return;

    const updatedSubtasks = [...goal.subtasks];
    updatedSubtasks[subtaskIdx].completed = !updatedSubtasks[subtaskIdx].completed;

    const completedCount = updatedSubtasks.filter((s) => s.completed).length;
    const progress = Math.round((completedCount / updatedSubtasks.length) * 100);

    onUpdateGoal(goalId, {
      subtasks: updatedSubtasks,
      progress,
    });
  };

  // Weekly bar completion values
  const weeklyBars = [
    { day: "Mon", val: "40%" },
    { day: "Tue", val: "60%" },
    { day: "Wed", val: "50%" },
    { day: "Thu", val: "70%" },
    { day: "Fri", val: "95%" },
    { day: "Sat", val: "30%" },
    { day: "Sun", val: "10%" },
  ];

  return (
    <div className="space-y-10 animate-fade-in font-sans">
      {/* Tracker Headers */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#e8e2d9] pb-6">
        <div>
          <span className="text-xs uppercase tracking-widest text-[#707977] font-bold">
            Habits & Ambitions
          </span>
          <h2 className="font-display text-4xl font-bold text-[#1a1c1a] mt-1.5 leading-tight">
            Goals Tracker
          </h2>
        </div>
        <button
          onClick={() => setShowAddForm(true)}
          className="bg-[#12423f] text-white px-5 py-2.5 rounded-lg text-xs font-bold flex items-center gap-1.5 hover:bg-opacity-90 active:scale-95 transition-all cursor-pointer shadow-sm shrink-0"
        >
          <Plus className="w-4.5 h-4.5" />
          New Goal
        </button>
      </div>

      {/* Grid: Score Card vs. Overview */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
        {/* Weekly score tracking panel */}
        <section className="md:col-span-8 bg-white border border-[#e8e2d9] rounded-xl p-6 shadow-sm ambient-shadow flex flex-col justify-between">
          <div>
            <div className="flex justify-between items-center mb-1">
              <span className="text-xs uppercase tracking-wider text-[#707977] font-semibold">
                Consistency Score
              </span>
              <Trophy className="w-4.5 h-4.5 text-[#12423f]" />
            </div>
            <h3 className="font-display text-4xl font-bold text-[#12423f]">84%</h3>
            <p className="text-xs text-[#404847] mt-1">
              You're on an amazing <strong>12-day streak!</strong> Keep going, Julian.
            </p>

            {/* Custom SVG/Bar chart for weekly streaks */}
            <div className="flex items-end justify-between h-28 mt-6 pt-4 border-t border-[#efeeeb]">
              {weeklyBars.map((item, idx) => (
                <div key={idx} className="flex flex-col items-center gap-2 w-1/8 select-none">
                  <div className="w-7 bg-[#efeeeb] hover:bg-[#e8e2d9] rounded-t-md relative h-20 flex items-end overflow-hidden">
                    <div
                      style={{ height: item.val }}
                      className={`w-full rounded-t-sm transition-all duration-700 ${
                        idx === 4 ? "bg-[#12423f]" : "bg-[#c0c8c6]"
                      }`}
                    ></div>
                  </div>
                  <span className="text-[10px] font-semibold text-[#707977]">{item.day}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Info panel: Active vs New */}
        <section className="md:col-span-4 space-y-4">
          <div className="bg-[#12423f] text-white rounded-xl p-6 shadow-sm flex flex-col justify-between h-1/2">
            <Trophy className="w-6 h-6 text-[#bcece6] mb-2" />
            <div>
              <p className="text-3xl font-display font-bold leading-none">
                {goals.length.toString().padStart(2, "0")}
              </p>
              <p className="text-xs text-[#a1cfca] uppercase font-bold tracking-widest mt-1.5">
                Active Pursuits
              </p>
            </div>
          </div>

          <div
            onClick={() => setShowAddForm(true)}
            className="border-2 border-dashed border-[#c0c8c6] hover:border-[#12423f] bg-white rounded-xl p-6 text-center cursor-pointer flex flex-col justify-center items-center h-1/2 transition-colors duration-200"
          >
            <Plus className="w-7 h-7 text-[#707977] mb-2" />
            <p className="text-xs font-bold text-[#1a1c1a]">Launch New Pursuit</p>
            <p className="text-[10px] text-[#707977] mt-0.5">Setup progress tracking checklist</p>
          </div>
        </section>
      </div>

      {/* Goal Add Modal */}
      {showAddForm && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-[#e8e2d9] p-6 max-w-md w-full shadow-lg space-y-4 font-sans animate-scale-up">
            <div className="flex justify-between items-center pb-2 border-b border-[#efeeeb]">
              <h3 className="font-display text-lg font-bold text-[#12423f]">Configure Goal</h3>
              <button
                onClick={() => setShowAddForm(false)}
                className="text-[#707977] hover:text-[#1a1c1a] font-bold text-lg cursor-pointer"
              >
                ×
              </button>
            </div>

            <div className="space-y-3.5">
              <div>
                <label className="text-[10px] uppercase font-semibold text-[#707977]">Title</label>
                <input
                  type="text"
                  placeholder="e.g. Lose 5kg or Learn Piano"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="w-full text-xs bg-[#faf9f6] border border-[#c0c8c6] rounded-lg px-2.5 py-1.5 mt-1 font-semibold"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] uppercase font-semibold text-[#707977]">
                    Current State
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. 78kg"
                    value={newCurrent}
                    onChange={(e) => setNewCurrent(e.target.value)}
                    className="w-full text-xs bg-[#faf9f6] border border-[#c0c8c6] rounded-lg px-2.5 py-1.5 mt-1"
                  />
                </div>
                <div>
                  <label className="text-[10px] uppercase font-semibold text-[#707977]">
                    Target State
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. 73kg"
                    value={newTarget}
                    onChange={(e) => setNewTarget(e.target.value)}
                    className="w-full text-xs bg-[#faf9f6] border border-[#c0c8c6] rounded-lg px-2.5 py-1.5 mt-1"
                  />
                </div>
              </div>

              <div>
                <label className="text-[10px] uppercase font-semibold text-[#707977]">
                  Category
                </label>
                <select
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value)}
                  className="w-full text-xs bg-[#faf9f6] border border-[#c0c8c6] rounded-lg px-2.5 py-1.5 mt-1 font-bold text-[#1a1c1a]"
                >
                  <option value="Health & Fitness">Health & Fitness</option>
                  <option value="Education">Education</option>
                  <option value="Personal Development">Personal Development</option>
                  <option value="Finance">Finance</option>
                </select>
              </div>

              <div>
                <label className="text-[10px] uppercase font-semibold text-[#707977]">
                  Subtasks Checklist (One per line)
                </label>
                <textarea
                  placeholder="Morning Run&#10;Meal Prep&#10;Hydration Limit"
                  value={newSubtasksInput}
                  onChange={(e) => setNewSubtasksInput(e.target.value)}
                  className="w-full text-xs bg-[#faf9f6] border border-[#c0c8c6] rounded-lg px-2.5 py-1.5 mt-1 h-20 resize-none font-semibold"
                />
              </div>
            </div>

            <div className="flex gap-2.5 pt-4">
              <button
                onClick={() => setShowAddForm(false)}
                className="flex-1 py-2 border border-[#c0c8c6] text-[#404847] rounded-lg text-xs font-semibold hover:bg-[#faf9f6]"
              >
                Cancel
              </button>
              <button
                onClick={handleCreateGoal}
                className="flex-1 py-2 bg-[#12423f] text-white rounded-lg text-xs font-bold hover:bg-opacity-90"
              >
                Launch Pursuit
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Active Pursuits Lists */}
      <section className="space-y-6">
        <h3 className="font-display text-2xl font-bold text-[#1a1c1a]">Active Pursuits</h3>

        <div className="space-y-4">
          {goals.map((goal) => (
            <div
              key={goal.id}
              className="bg-white border border-[#e8e2d9] rounded-xl p-5 shadow-sm ambient-shadow flex flex-col md:flex-row justify-between items-start md:items-center gap-6"
            >
              <div className="space-y-1.5 flex-1 max-w-sm">
                <div className="flex items-center gap-2">
                  <CheckSquare className="w-4 h-4 text-[#12423f]" />
                  <h4 className="text-sm font-bold text-[#1a1c1a]">{goal.title}</h4>
                </div>
                <p className="text-[11px] text-[#707977] font-semibold">
                  Target: <span className="text-[#1a1c1a]">{goal.target}</span> • Current:{" "}
                  <span className="text-[#1a1c1a]">{goal.current}</span>
                </p>

                {/* Checklist subtasks chips */}
                <div className="flex flex-wrap gap-1.5 pt-2">
                  {goal.subtasks.map((task, sIdx) => (
                    <button
                      key={sIdx}
                      onClick={() => toggleSubtask(goal.id, sIdx)}
                      className={`px-2.5 py-1 text-[10px] font-semibold rounded-full border transition-all cursor-pointer flex items-center gap-1.5 ${
                        task.completed
                          ? "bg-[#efeeeb] text-[#707977] border-transparent line-through"
                          : "bg-[#e8e2d9] text-[#12423f] border-transparent hover:border-[#12423f]"
                      }`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          task.completed ? "bg-[#707977]" : "bg-[#12423f]"
                        }`}
                      ></span>
                      {task.title}
                    </button>
                  ))}
                </div>
              </div>

              {/* Progress Bar & Actions */}
              <div className="w-full md:w-60 flex flex-col items-stretch gap-3">
                <div className="flex justify-between items-center text-xs font-semibold text-[#404847]">
                  <span>{goal.progress}% Complete</span>
                  {goal.subtasks.length > 0 && (
                    <span>
                      {goal.subtasks.filter((s) => s.completed).length}/{goal.subtasks.length} remaining
                    </span>
                  )}
                </div>
                <div className="w-full bg-[#efeeeb] h-2 rounded-full overflow-hidden">
                  <div
                    style={{ width: `${goal.progress}%` }}
                    className="bg-[#12423f] h-full rounded-full transition-all duration-700"
                  ></div>
                </div>

                <div className="flex justify-between items-center mt-1">
                  <button
                    onClick={() => {
                      if (confirm("Permanently complete this pursuit and archive it?")) {
                        onDeleteGoal(goal.id);
                      }
                    }}
                    className="text-[10px] text-[#ba1a1a] font-bold hover:underline cursor-pointer"
                  >
                    Archive Pursuit
                  </button>
                  <button
                    onClick={() => alert("Keep up the great habits! Click milestones on the left to check off goals.")}
                    className="bg-[#12423f] text-white px-4 py-1.5 rounded text-[10px] font-bold hover:bg-opacity-95"
                  >
                    Log Progress
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Focus Mode Pomodoro Timer */}
      <section className="bg-white border border-[#e8e2d9] rounded-xl p-6 shadow-sm ambient-shadow flex flex-col md:flex-row justify-between items-center gap-6">
        <div className="space-y-3.5 max-w-md">
          <div className="flex items-center gap-2 text-[#12423f]">
            <Timer className="w-5.5 h-5.5" />
            <h3 className="font-display text-xl font-bold">Focus Mode: 25-min Sprint</h3>
          </div>
          <p className="text-xs text-[#404847] leading-relaxed">
            Deep work is the key to achieving your goals. Set a timer, minimize distractions, and tackle your next milestone right now.
          </p>

          <div className="flex items-center gap-4 pt-2">
            {/* Timer visual numbers */}
            <span className="font-mono text-4xl font-bold text-[#1a1c1a]">
              {formatTimerTime(timerSeconds)}
            </span>

            {/* Timer Controls */}
            <div className="flex gap-2">
              <button
                onClick={() => setTimerActive(!timerActive)}
                className="p-2 rounded-full bg-[#12423f] text-white hover:bg-opacity-90 active:scale-95 transition-all cursor-pointer"
              >
                {timerActive ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              </button>
              <button
                onClick={() => {
                  setTimerActive(false);
                  setTimerSeconds(25 * 60);
                  setTimerMode("work");
                }}
                className="p-2 rounded-full border border-[#c0c8c6] text-[#404847] hover:bg-[#faf9f6] active:scale-95 transition-all cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>
          </div>
          <p className="text-[10px] font-semibold text-[#707977]">
            Active mode: <span className="uppercase text-[#12423f]">{timerMode} session</span>
          </p>
        </div>

        {/* Visual asset decorator right */}
        <div className="w-full md:w-56 h-36 rounded-lg overflow-hidden border border-[#e8e2d9]">
          <img
            className="w-full h-full object-cover"
            src="https://images.unsplash.com/photo-1513151233558-d860c5398176?auto=format&fit=crop&q=80&w=400"
            alt="Zen focus desk plant"
            referrerPolicy="no-referrer"
          />
        </div>
      </section>
    </div>
  );
}
