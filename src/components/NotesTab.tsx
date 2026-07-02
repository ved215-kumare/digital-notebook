import React, { useState, useEffect } from "react";
import {
  BookOpen,
  Sparkles,
  Trash2,
  Plus,
  ChevronLeft,
  Loader2,
  GraduationCap,
  Clock,
  Flame,
  CheckCircle2,
  RotateCcw,
  Bookmark,
  Save,
  Brain,
  HelpCircle,
  Check,
  AlertCircle
} from "lucide-react";
import { api } from "../api";
import { motion, AnimatePresence } from "motion/react";

interface NotesTabProps {
  user?: { name: string; email: string } | null;
}

export default function NotesTab({ user }: NotesTabProps) {
  const [notes, setNotes] = useState<any[]>([]);
  const [selectedNote, setSelectedNote] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [aiGenerating, setAiGenerating] = useState<string | null>(null); // "summary" | "flashcards" | "quiz" | null
  const [aiError, setAiError] = useState<string | null>(null);

  // Note creation form state
  const [isCreating, setIsCreating] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newCourse, setNewCourse] = useState("");
  const [newContent, setNewContent] = useState("");

  // Opened note study tab
  const [activeStudyTab, setActiveStudyTab] = useState<"summary" | "flashcards" | "quiz">("summary");
  const [revisionMode, setRevisionMode] = useState(false);
  const [flippedCardIdx, setFlippedCardIdx] = useState<number | null>(null);
  const [quizAnswers, setQuizAnswers] = useState<{ [key: number]: string }>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  // Interactive Revision Game States
  const [revisionScore, setRevisionScore] = useState(() => {
    return parseInt(localStorage.getItem("revision_points") || "100");
  });
  const [activeQuestionIdx, setActiveQuestionIdx] = useState(0);
  const [teacherDialogue, setTeacherDialogue] = useState("Salutations! I am your interactive AI study mentor. Let's practice and reinforce what you have learned from this lecture module. Are you ready for your question?");
  const [teacherExpression, setTeacherExpression] = useState<"neutral" | "happy" | "thinking" | "sad">("neutral");
  const [speakQuestions, setSpeakQuestions] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [spokenText, setSpokenText] = useState("");
  const [selectedGameAnswer, setSelectedGameAnswer] = useState<string | null>(null);
  const [gameFeedback, setGameFeedback] = useState<{ isCorrect: boolean; text: string } | null>(null);
  const [gameStreak, setGameStreak] = useState(0);

  // Speak teacher text helper
  const speakText = (text: string) => {
    if (!speakQuestions) return;
    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 0.95;
      window.speechSynthesis.speak(utterance);
    } catch (err) {
      console.warn("Speech synthesis error or unsupported:", err);
    }
  };

  // Voice speech-to-text recognition answer helper
  const startVoiceRecognition = () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert("Speech recognition is not supported in this browser. Try Google Chrome or Safari!");
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.lang = "en-US";

      setIsListening(true);
      setSpokenText("Listening... speak your answer clearly!");

      recognition.onresult = (event: any) => {
        const speechToText = event.results[0][0].transcript;
        setSpokenText(`You spoke: "${speechToText}"`);
        setIsListening(false);

        const quizList = selectedNote?.quizzes || [];
        const currentQ = quizList[activeQuestionIdx];
        if (!currentQ) return;

        let bestMatch: string | null = null;
        currentQ.options.forEach((opt: string) => {
          const cleanOpt = opt.toLowerCase().trim();
          const cleanSpeech = speechToText.toLowerCase().trim();
          if (cleanOpt.includes(cleanSpeech) || cleanSpeech.includes(cleanOpt)) {
            bestMatch = opt;
          }
        });

        if (!bestMatch) {
          const lowerSpeech = speechToText.toLowerCase();
          if (lowerSpeech.includes("first") || lowerSpeech.includes("one") || lowerSpeech.includes("option a") || lowerSpeech === "a") {
            bestMatch = currentQ.options[0];
          } else if (lowerSpeech.includes("second") || lowerSpeech.includes("two") || lowerSpeech.includes("option b") || lowerSpeech === "b") {
            bestMatch = currentQ.options[1];
          } else if (lowerSpeech.includes("third") || lowerSpeech.includes("three") || lowerSpeech.includes("option c") || lowerSpeech === "c") {
            bestMatch = currentQ.options[2];
          } else if (lowerSpeech.includes("fourth") || lowerSpeech.includes("four") || lowerSpeech.includes("option d") || lowerSpeech === "d") {
            bestMatch = currentQ.options[3];
          }
        }

        if (bestMatch) {
          setSelectedGameAnswer(bestMatch);
        } else {
          setSpokenText(`I heard "${speechToText}" but couldn't match it. Try clicking or speaking the exact option.`);
        }
      };

      recognition.onerror = (err: any) => {
        console.error("Speech recognition error:", err);
        setIsListening(false);
        setSpokenText("I couldn't hear that clearly. Please try again.");
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognition.start();
    } catch (e) {
      console.error("Speech recognition start failed:", e);
      setIsListening(false);
    }
  };

  // Speak dialogue on teacher update
  useEffect(() => {
    if (revisionMode && teacherDialogue) {
      speakText(teacherDialogue);
    }
  }, [teacherDialogue, revisionMode]);

  // Handle resetting the game revision session
  const handleResetGame = () => {
    setActiveQuestionIdx(0);
    setSelectedGameAnswer(null);
    setGameFeedback(null);
    setTeacherExpression("neutral");
    setTeacherDialogue("Let's restart our revision session! Ready for your first question?");
  };

  // Fetch all notes
  const fetchNotes = async () => {
    try {
      setLoading(true);
      const data = await api.getNotes();
      setNotes(data);
    } catch (err) {
      console.error("Failed to load notes:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotes();
  }, []);

  const handleCreateNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;

    try {
      setActionLoading(true);
      const created = await api.createNote({
        title: newTitle,
        course: newCourse || "General",
        content: newContent || "",
      });
      setNotes([created, ...notes]);
      setSelectedNote(created);
      setIsCreating(false);
      setNewTitle("");
      setNewCourse("");
      setNewContent("");
    } catch (err) {
      console.error("Failed to create note:", err);
      alert("Error creating note");
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeleteNote = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (!confirm("Are you sure you want to delete this study note?")) return;

    try {
      setActionLoading(true);
      const ok = await api.deleteNote(id);
      if (ok) {
        setNotes(notes.filter((n) => n.id !== id));
        if (selectedNote?.id === id) {
          setSelectedNote(null);
        }
      }
    } catch (err) {
      console.error("Failed to delete note:", err);
    } finally {
      setActionLoading(false);
    }
  };

  const handleSaveNoteContent = async () => {
    if (!selectedNote) return;
    try {
      setIsSaving(true);
      const updated = await api.updateNote(selectedNote.id, {
        title: selectedNote.title,
        course: selectedNote.course,
        content: selectedNote.content,
        revisionMode: selectedNote.revisionMode,
        summary: selectedNote.summary,
        examFocus: selectedNote.examFocus,
        concepts: selectedNote.concepts,
        flashcards: selectedNote.flashcards,
        quizzes: selectedNote.quizzes,
      });
      setSelectedNote(updated);
      setNotes(notes.map((n) => (n.id === updated.id ? updated : n)));
    } catch (err) {
      console.error("Failed to save note changes:", err);
    } finally {
      setIsSaving(false);
    }
  };

  const handleGenerateAI = async (type: "summary" | "flashcards" | "quiz") => {
    if (!selectedNote) return;
    try {
      setAiGenerating(type);
      setAiError(null);
      const updatedNote = await api.generateNoteMaterial(selectedNote.id, type);
      setSelectedNote(updatedNote);
      setNotes(notes.map((n) => (n.id === updatedNote.id ? updatedNote : n)));
      // Reset quiz or flips
      if (type === "quiz") {
        setQuizAnswers({});
        setQuizSubmitted(false);
      } else if (type === "flashcards") {
        setFlippedCardIdx(null);
      }
    } catch (err: any) {
      console.error("Failed to generate study materials:", err);
      setAiError(err.message || "Failed to call AI study helper. Check your GEMINI_API_KEY.");
    } finally {
      setAiGenerating(null);
    }
  };

  const userFirstName = user?.name ? user.name.split(" ")[0] : "Julian";

  return (
    <div className="space-y-6 animate-fade-in font-sans pb-16 text-[#1a1c1a] dark:text-[#e2e3e1]">
      <AnimatePresence mode="wait">
        {!selectedNote ? (
          // PRIMARY NOTEBOOKS HOME PAGE
          <motion.div
            key="list"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            className="space-y-6"
          >
            {/* Header Area */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#e8e2d9] dark:border-[#2d3130] pb-6">
              <div>
                <h1 className="font-display text-4xl font-extrabold text-[#12423f] dark:text-[#a3d9cf] tracking-tight">
                  {userFirstName}'s Study Notebooks
                </h1>
                <p className="text-sm text-[#707977] dark:text-[#8e918f] mt-1">
                  Structure your lecture notes, generate rapid summaries, practice flashcards, and ace multiple-choice study quizzes.
                </p>
              </div>

              <button
                onClick={() => setIsCreating(true)}
                className="inline-flex items-center gap-2 bg-[#12423f] hover:bg-opacity-90 dark:bg-[#a3d9cf] dark:hover:bg-opacity-90 text-white dark:text-[#12423f] px-4 py-2.5 rounded-xl text-sm font-bold transition-all shadow-sm active:scale-95 cursor-pointer shrink-0"
              >
                <Plus className="w-4 h-4" />
                Add Lecture Note
              </button>
            </div>

            {/* Create Note Modal/Form Panel */}
            {isCreating && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="bg-white dark:bg-[#202322] border border-[#e8e2d9] dark:border-[#2d3130] rounded-2xl p-6 shadow-sm overflow-hidden space-y-4"
              >
                <h3 className="font-display text-lg font-bold text-[#12423f] dark:text-[#a3d9cf] flex items-center gap-2">
                  <Bookmark className="w-5 h-5" />
                  New Lecture Notebook Entry
                </h3>
                <form onSubmit={handleCreateNote} className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-[#404847] dark:text-[#c4c7c5]">Notebook Title</label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. Intro to Artificial Intelligence"
                        value={newTitle}
                        onChange={(e) => setNewTitle(e.target.value)}
                        className="w-full bg-[#faf9f6] dark:bg-[#1a1c1c] border border-[#c0c8c6] dark:border-[#2d3130] rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#12423f] dark:focus:ring-[#a3d9cf] dark:text-white"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-[#404847] dark:text-[#c4c7c5]">Course Code</label>
                      <input
                        type="text"
                        placeholder="e.g. CS501"
                        value={newCourse}
                        onChange={(e) => setNewCourse(e.target.value)}
                        className="w-full bg-[#faf9f6] dark:bg-[#1a1c1c] border border-[#c0c8c6] dark:border-[#2d3130] rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#12423f] dark:focus:ring-[#a3d9cf] dark:text-white"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-bold text-[#404847] dark:text-[#c4c7c5]">Core Lecture Content / Transcription</label>
                    <textarea
                      rows={6}
                      placeholder="Paste your lecture notes, transcriptions, or study files content here to let Gemini generate study materials..."
                      value={newContent}
                      onChange={(e) => setNewContent(e.target.value)}
                      className="w-full bg-[#faf9f6] dark:bg-[#1a1c1c] border border-[#c0c8c6] dark:border-[#2d3130] rounded-xl p-4 text-sm focus:outline-none focus:ring-2 focus:ring-[#12423f] dark:focus:ring-[#a3d9cf] dark:text-white font-sans leading-relaxed"
                    />
                  </div>

                  <div className="flex items-center justify-end gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => setIsCreating(false)}
                      className="px-4 py-2 text-xs font-bold border border-[#c0c8c6] dark:border-[#2d3130] text-[#404847] dark:text-[#c4c7c5] hover:bg-[#faf9f6] dark:hover:bg-[#1a1c1c] rounded-xl cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={actionLoading}
                      className="px-5 py-2 text-xs font-bold bg-[#12423f] text-white dark:bg-[#a3d9cf] dark:text-[#12423f] rounded-xl hover:bg-opacity-90 cursor-pointer flex items-center gap-1.5"
                    >
                      {actionLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                      Save Notebook
                    </button>
                  </div>
                </form>
              </motion.div>
            )}

            {/* Notes Grid */}
            {loading ? (
              <div className="flex flex-col items-center justify-center py-20 gap-3">
                <Loader2 className="w-8 h-8 animate-spin text-[#12423f] dark:text-[#a3d9cf]" />
                <p className="text-xs text-[#707977] font-semibold">Loading your educational archive...</p>
              </div>
            ) : notes.length === 0 ? (
              <div className="border border-dashed border-[#e8e2d9] dark:border-[#2d3130] rounded-2xl p-12 text-center space-y-4">
                <div className="w-12 h-12 bg-[#efeeeb] dark:bg-[#202322] text-[#12423f] dark:text-[#a3d9cf] rounded-full flex items-center justify-center mx-auto">
                  <GraduationCap className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="font-display text-base font-bold">Your study space is currently empty</h3>
                  <p className="text-xs text-[#707977] dark:text-[#8e918f] max-w-sm mx-auto mt-1">
                    Create your first lecture notebook and copy notes into it to access automatic summaries and learning revision features!
                  </p>
                </div>
                <button
                  onClick={() => setIsCreating(true)}
                  className="inline-flex items-center gap-1.5 bg-[#12423f] dark:bg-[#a3d9cf] text-white dark:text-[#12423f] text-xs font-bold px-4 py-2 rounded-xl"
                >
                  Create Notes Now
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {notes.map((note) => (
                  <motion.div
                    key={note.id}
                    layoutId={`note-card-${note.id}`}
                    onClick={() => {
                      setSelectedNote(note);
                      // Clear states
                      setQuizAnswers({});
                      setQuizSubmitted(false);
                      setFlippedCardIdx(null);
                    }}
                    className="bg-white dark:bg-[#202322] border border-[#e8e2d9] dark:border-[#2d3130] rounded-2xl p-5 hover:shadow-md transition-all cursor-pointer flex flex-col justify-between h-52 group relative overflow-hidden"
                  >
                    <div className="space-y-2">
                      <div className="flex justify-between items-start gap-2">
                        <span className="px-2 py-0.5 bg-[#efeeeb] dark:bg-[#1a1c1c] text-[#12423f] dark:text-[#a3d9cf] rounded text-[9px] font-extrabold uppercase tracking-wider">
                          {note.course || "General"}
                        </span>
                        <button
                          onClick={(e) => handleDeleteNote(e, note.id)}
                          className="p-1.5 text-gray-400 hover:text-red-600 rounded-lg hover:bg-red-50 dark:hover:bg-red-950/20 transition-colors cursor-pointer"
                          title="Delete Note"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <h3 className="font-display text-lg font-bold text-[#1a1c1a] dark:text-white group-hover:text-[#12423f] dark:group-hover:text-[#a3d9cf] transition-colors leading-snug line-clamp-2">
                        {note.title}
                      </h3>

                      <p className="text-xs text-[#707977] dark:text-[#8e918f] line-clamp-3 leading-relaxed">
                        {note.content || "Empty draft. Click to write lectures and generate study elements."}
                      </p>
                    </div>

                    <div className="flex items-center justify-between text-[10px] text-[#707977] dark:text-[#8e918f] pt-4 border-t border-[#f4f3f1] dark:border-[#2d3130] font-medium">
                      <span className="flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {new Date(note.createdAt || Date.now()).toLocaleDateString(undefined, {
                          month: "short",
                          day: "numeric",
                          year: "numeric"
                        })}
                      </span>
                      <span className="text-[#12423f] dark:text-[#a3d9cf] font-bold flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        Study Now &gt;
                      </span>
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </motion.div>
        ) : (
          // ENHANCED DETAILED NOTE VIEW WITH AI STUDY ASSISTANT
          <motion.div
            key="details"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            className="space-y-6"
          >
            {/* Header / Nav Back bar */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#e8e2d9] dark:border-[#2d3130] pb-6">
              <div className="space-y-1">
                <button
                  onClick={() => setSelectedNote(null)}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-[#707977] hover:text-[#1a1c1a] dark:hover:text-white transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                  Back to Notebooks
                </button>
                <div className="flex items-center gap-3 mt-1.5">
                  <span className="px-2.5 py-0.5 bg-[#efeeeb] dark:bg-[#202322] text-[#12423f] dark:text-[#a3d9cf] rounded text-[10px] font-bold uppercase tracking-wider">
                    {selectedNote.course || "General"}
                  </span>
                  <span className="text-[10px] text-[#707977] dark:text-[#8e918f] font-semibold">
                    Modified: {new Date(selectedNote.updatedAt || Date.now()).toLocaleDateString()}
                  </span>
                </div>
                <h2 className="font-display text-2xl md:text-3xl font-extrabold text-[#1a1c1a] dark:text-white mt-1">
                  {selectedNote.title}
                </h2>
              </div>

              {/* Revision Mode and Action Save buttons */}
              <div className="flex items-center gap-4 shrink-0">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-[#404847] dark:text-[#c4c7c5]">Revision Mode</span>
                  <button
                    onClick={() => setRevisionMode(!revisionMode)}
                    className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 focus:outline-none ${
                      revisionMode ? "bg-[#12423f] dark:bg-[#a3d9cf]" : "bg-[#c0c8c6] dark:bg-[#2d3130]"
                    }`}
                  >
                    <span
                      className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white dark:bg-[#1a1c1c] shadow ring-0 transition duration-200 ${
                        revisionMode ? "translate-x-5" : "translate-x-0"
                      }`}
                    />
                  </button>
                </div>

                <button
                  onClick={handleSaveNoteContent}
                  disabled={isSaving}
                  className="inline-flex items-center gap-1.5 border border-[#c0c8c6] dark:border-[#2d3130] text-[#404847] dark:text-[#c4c7c5] hover:bg-[#faf9f6] dark:hover:bg-[#1a1c1c] px-4 py-2 rounded-xl text-xs font-bold cursor-pointer transition-colors"
                >
                  {isSaving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                  Save Notebook
                </button>
              </div>
            </div>

            {/* Stacked Layout: Large Note Editor on Top, AI Study Tools shifted Downwards */}
            {revisionMode ? (
              <motion.div
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                className="bg-white dark:bg-[#202322] border border-[#e8e2d9] dark:border-[#2d3130] rounded-3xl p-6 md:p-8 shadow-md space-y-8"
              >
                {/* GAME HEADER HUD */}
                <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-[#faf9f6] dark:bg-[#1a1c1c] border border-[#e8e2d9] dark:border-[#2d3130] p-4 rounded-2xl">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-amber-100 dark:bg-amber-950/40 text-amber-600 flex items-center justify-center text-lg font-bold animate-bounce shadow-xs">
                      ⭐
                    </div>
                    <div>
                      <p className="text-[10px] uppercase font-extrabold tracking-wider text-[#707977] dark:text-[#8e918f]">Total Reward Score</p>
                      <h4 className="text-lg font-black text-amber-600 dark:text-amber-400 font-sans leading-none flex items-center gap-1.5">
                        <span>{revisionScore} Points</span>
                        <span className="text-xs font-semibold text-[#707977]">({revisionScore >= 120 ? "🎓 Study Master" : "📚 Rookie Scholar"})</span>
                      </h4>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    {gameStreak > 0 && (
                      <div className="flex items-center gap-1 bg-orange-50 dark:bg-orange-950/20 text-orange-600 dark:text-orange-400 px-3 py-1 rounded-full text-xs font-bold border border-orange-200 dark:border-orange-900/30 animate-pulse">
                        <Flame className="w-4 h-4" />
                        <span>{gameStreak} Streak!</span>
                      </div>
                    )}

                    {/* Speech preferences */}
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => {
                          const val = !speakQuestions;
                          setSpeakQuestions(val);
                          if (val) {
                            // Speak initial dialog immediately
                            try {
                              window.speechSynthesis.cancel();
                              const utterance = new SpeechSynthesisUtterance(teacherDialogue);
                              window.speechSynthesis.speak(utterance);
                            } catch (e) {}
                          }
                        }}
                        className={`p-2 rounded-xl text-xs font-bold border cursor-pointer transition-all flex items-center gap-1.5 ${
                          speakQuestions
                            ? "bg-[#12423f] dark:bg-[#a3d9cf] text-white dark:text-[#12423f] border-[#12423f]"
                            : "border-[#c0c8c6] dark:border-[#2d3130] text-[#707977] hover:bg-[#faf9f6]"
                        }`}
                        title="Speak questions aloud (Text to Speech)"
                      >
                        <span>🔊 Teacher Audio</span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* GAME PANEL SPLIT */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                  {/* LEFT COLUMN: ANIMATED AI TEACHER */}
                  <div className="lg:col-span-4 flex flex-col items-center text-center p-6 bg-[#faf9f6] dark:bg-[#1a1c1c] rounded-2xl border border-[#e8e2d9] dark:border-[#2d3130] space-y-4 shadow-xs">
                    {/* Character Avatar */}
                    <div className="relative">
                      <div className="w-24 h-24 rounded-full bg-[#12423f] dark:bg-[#a3d9cf]/10 text-white dark:text-[#a3d9cf] flex items-center justify-center text-5xl shadow-md border-4 border-white dark:border-[#202322] animate-pulse">
                        {teacherExpression === "happy" && "🥳"}
                        {teacherExpression === "neutral" && "🧑‍🏫"}
                        {teacherExpression === "thinking" && "🧐"}
                        {teacherExpression === "sad" && "🥺"}
                      </div>
                      <span className="absolute bottom-1 right-1 bg-green-500 w-4 h-4 rounded-full border-2 border-white dark:border-[#1a1c1c]" title="Online" />
                    </div>

                    <div>
                      <h4 className="text-sm font-extrabold text-[#12423f] dark:text-[#a3d9cf]">Prof. Gemini</h4>
                      <p className="text-[10px] text-[#707977] uppercase tracking-widest font-semibold mt-0.5">Academic Study Mentor</p>
                    </div>

                    {/* Teacher speech bubble */}
                    <div className="relative w-full bg-[#e8f5f3] dark:bg-[#1e2e2a] border border-[#a3d9cf]/50 p-4 rounded-2xl text-left shadow-xs">
                      <div className="absolute -top-2 left-1/2 -translate-x-1/2 w-0 h-0 border-l-[8px] border-l-transparent border-r-[8px] border-r-transparent border-b-[8px] border-b-[#e8f5f3] dark:border-b-[#1e2e2a]" />
                      <p className="text-xs text-[#12423f] dark:text-[#a3d9cf] font-medium leading-relaxed font-sans">
                        "{teacherDialogue}"
                      </p>
                    </div>

                    {/* Audio Status line */}
                    {speakQuestions && (
                      <p className="text-[9px] text-[#707977] italic font-semibold animate-pulse flex items-center gap-1">
                        <span>● Audio text-to-speech active</span>
                      </p>
                    )}
                  </div>

                  {/* RIGHT COLUMN: ACTIVE GAME CARD */}
                  <div className="lg:col-span-8 space-y-6">
                    {(!selectedNote.quizzes || selectedNote.quizzes.length === 0) ? (
                      <div className="text-center py-12 space-y-4 border-2 border-dashed border-[#e8e2d9] dark:border-[#2d3130] rounded-2xl p-6">
                        <div className="w-12 h-12 bg-emerald-50 dark:bg-emerald-950/20 text-[#12423f] dark:text-[#a3d9cf] rounded-full flex items-center justify-center mx-auto">
                          <Brain className="w-6 h-6" />
                        </div>
                        <div>
                          <h4 className="text-sm font-bold">Start AI Lecture Revision Session</h4>
                          <p className="text-xs text-[#707977] dark:text-[#8e918f] max-w-sm mx-auto mt-1">
                            No study questions found for this notebook. Click below to let Prof. Gemini analyze your notebook content (or perform external scholarly research if empty) and generate interactive MCQ questions!
                          </p>
                        </div>
                        <button
                          onClick={() => handleGenerateAI("quiz")}
                          disabled={aiGenerating !== null}
                          className="inline-flex items-center gap-2 bg-[#12423f] dark:bg-[#a3d9cf] text-white dark:text-[#12423f] text-xs font-extrabold px-5 py-3 rounded-xl hover:bg-opacity-90 transition-all cursor-pointer shadow-sm disabled:opacity-50"
                        >
                          {aiGenerating === "quiz" ? (
                            <>
                              <Loader2 className="w-4 h-4 animate-spin" />
                              Analyzing Topic and Formulating Questions...
                            </>
                          ) : (
                            <>
                              <Sparkles className="w-4 h-4" />
                              Generate Interactive Revision Session
                            </>
                          )}
                        </button>
                      </div>
                    ) : (
                      <div className="space-y-6">
                        {/* Question state header */}
                        <div className="flex justify-between items-center pb-2 border-b border-[#efeeeb] dark:border-[#2d3130]">
                          <span className="text-[10px] uppercase font-black tracking-wider text-[#12423f] dark:text-[#a3d9cf]">
                            Question {activeQuestionIdx < selectedNote.quizzes.length ? activeQuestionIdx + 1 : selectedNote.quizzes.length} of {selectedNote.quizzes.length}
                          </span>
                          
                          <button
                            onClick={() => {
                              if (confirm("Resetting will clear your current game answers and restart. Proceed?")) {
                                handleResetGame();
                              }
                            }}
                            className="text-[10px] font-bold text-[#707977] hover:text-[#ba1a1a] flex items-center gap-1 transition-colors"
                          >
                            <RotateCcw className="w-3.5 h-3.5" /> Reset Session
                          </button>
                        </div>

                        {/* Active Question Render */}
                        {activeQuestionIdx < selectedNote.quizzes.length ? (
                          <div className="space-y-6">
                            {/* Question box */}
                            <div className="bg-[#faf9f6] dark:bg-[#1a1c1c] border border-[#e8e2d9] dark:border-[#2d3130] p-5 rounded-2xl">
                              <h4 className="text-sm font-extrabold text-[#1a1c1a] dark:text-white leading-relaxed">
                                {selectedNote.quizzes[activeQuestionIdx].question}
                              </h4>
                            </div>

                            {/* Options cards */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                              {selectedNote.quizzes[activeQuestionIdx].options.map((opt: string, optIdx: number) => {
                                const isSelected = selectedGameAnswer === opt;
                                const isSubmitted = gameFeedback !== null;
                                const isCorrectOpt = opt === selectedNote.quizzes[activeQuestionIdx].correctAnswer;
                                
                                let cardClasses = "border-[#e8e2d9] dark:border-[#2d3130] bg-white dark:bg-[#1a1c1c] hover:bg-[#faf9f6] dark:hover:bg-[#202322]";
                                if (isSubmitted) {
                                  if (isCorrectOpt) {
                                    cardClasses = "bg-green-100 border-green-500 text-green-800 dark:bg-green-950/20 dark:text-green-400 dark:border-green-800 font-bold";
                                  } else if (isSelected) {
                                    cardClasses = "bg-red-100 border-red-500 text-red-800 dark:bg-red-950/20 dark:text-red-400 dark:border-red-800 font-bold";
                                  } else {
                                    cardClasses = "opacity-50 border-[#e8e2d9] dark:border-[#2d3130]";
                                  }
                                } else if (isSelected) {
                                  cardClasses = "bg-[#e8e2d9]/50 dark:bg-[#2d3130] border-[#12423f] dark:border-[#a3d9cf] font-bold";
                                }

                                return (
                                  <button
                                    key={optIdx}
                                    type="button"
                                    disabled={isSubmitted}
                                    onClick={() => {
                                      setSelectedGameAnswer(opt);
                                      setTeacherDialogue(`You selected "${opt}". Let's check if that's correct when you submit!`);
                                      setTeacherExpression("thinking");
                                    }}
                                    className={`w-full text-left p-4 rounded-xl text-xs border transition-all cursor-pointer flex items-center justify-between shadow-xs ${cardClasses}`}
                                  >
                                    <div className="flex items-center gap-2">
                                      <span className="w-5 h-5 rounded-full bg-[#f4f3f1] dark:bg-[#262928] flex items-center justify-center text-[10px] font-bold text-[#707977]">
                                        {String.fromCharCode(65 + optIdx)}
                                      </span>
                                      <span>{opt}</span>
                                    </div>
                                    {isSelected && !isSubmitted && <Check className="w-4 h-4 text-[#12423f] dark:text-[#a3d9cf]" />}
                                  </button>
                                );
                              })}
                            </div>

                            {/* Voice answer panel */}
                            {gameFeedback === null && (
                              <div className="bg-[#faf9f6] dark:bg-[#1a1c1c] border border-[#e8e2d9] dark:border-[#2d3130] p-4 rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-4">
                                <div className="space-y-0.5">
                                  <p className="text-[10px] font-bold uppercase text-[#707977] dark:text-[#8e918f] flex items-center gap-1">
                                    <span>🎙️ Answer verbally</span>
                                  </p>
                                  <p className="text-[10px] text-[#707977] dark:text-[#8e918f]">
                                    {spokenText || "Speak your answer or selection index (e.g. \"Option A\" or answer text)."}
                                  </p>
                                </div>
                                <button
                                  type="button"
                                  onClick={startVoiceRecognition}
                                  className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 shrink-0 ${
                                    isListening
                                      ? "bg-red-600 text-white animate-pulse border-red-600"
                                      : "bg-white dark:bg-[#202322] border border-[#c0c8c6] dark:border-[#2d3130] text-[#12423f] dark:text-[#a3d9cf] hover:bg-[#faf9f6]"
                                  }`}
                                >
                                  <span>{isListening ? "⏹️ Listening..." : "🎙️ Speak Answer"}</span>
                                </button>
                              </div>
                            )}

                            {/* Feedback Block */}
                            {gameFeedback && (
                              <motion.div
                                initial={{ opacity: 0, height: 0 }}
                                animate={{ opacity: 1, height: "auto" }}
                                className={`p-4 rounded-2xl text-xs leading-relaxed border space-y-1.5 ${
                                  gameFeedback.isCorrect
                                    ? "bg-green-50 dark:bg-green-950/10 text-green-800 dark:text-green-400 border-green-200 dark:border-green-950/30"
                                    : "bg-red-50 dark:bg-red-950/10 text-red-800 dark:text-red-400 border-red-200 dark:border-red-950/30"
                                }`}
                              >
                                <h5 className="font-bold flex items-center gap-1.5">
                                  {gameFeedback.isCorrect ? "⭐ Correct! +20 Points" : "💡 Explanation (-10 Points)"}
                                </h5>
                                <p>{gameFeedback.text}</p>
                              </motion.div>
                            )}

                            {/* HUD control bar */}
                            <div className="pt-4 border-t border-[#efeeeb] dark:border-[#2d3130] flex justify-end gap-2">
                              {gameFeedback === null ? (
                                <button
                                  type="button"
                                  disabled={!selectedGameAnswer}
                                  onClick={() => {
                                    const currentQ = selectedNote.quizzes[activeQuestionIdx];
                                    const isCorrect = selectedGameAnswer === currentQ.correctAnswer;
                                    const pointChange = isCorrect ? 20 : -10;
                                    const newScore = Math.max(0, revisionScore + pointChange);
                                    setRevisionScore(newScore);
                                    localStorage.setItem("revision_points", newScore.toString());

                                    if (isCorrect) {
                                      const nextStreak = gameStreak + 1;
                                      setGameStreak(nextStreak);
                                      const praise = [
                                        `Phenomenal! That is correct. You've earned +20 points!`,
                                        `Brilliant logic! Splendid answer! You've earned +20 points!`,
                                        `Correct! You understand this perfectly! +20 points!`
                                      ];
                                      const dialogueText = praise[Math.floor(Math.random() * praise.length)];
                                      setTeacherDialogue(`${dialogueText} Explanation: ${currentQ.explanation}`);
                                      setTeacherExpression("happy");
                                      setGameFeedback({ isCorrect: true, text: `Excellent job! "${selectedGameAnswer}" is correct. ${currentQ.explanation}` });
                                    } else {
                                      setGameStreak(0);
                                      setTeacherDialogue(`Oh, not quite correct! The right answer is "${currentQ.correctAnswer}". Let's learn from this corrective feedback:`);
                                      setTeacherExpression("sad");
                                      setGameFeedback({ isCorrect: false, text: `You selected "${selectedGameAnswer}". The correct choice was "${currentQ.correctAnswer}". ${currentQ.explanation}` });
                                    }
                                  }}
                                  className="px-6 py-2.5 rounded-xl text-xs font-bold bg-[#12423f] dark:bg-[#a3d9cf] text-white dark:text-[#12423f] hover:bg-opacity-90 disabled:opacity-50 cursor-pointer shadow-sm transition-all"
                                >
                                  Submit Answer Choice
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (activeQuestionIdx + 1 < selectedNote.quizzes.length) {
                                      setActiveQuestionIdx(activeQuestionIdx + 1);
                                      setSelectedGameAnswer(null);
                                      setGameFeedback(null);
                                      setTeacherExpression("neutral");
                                      setTeacherDialogue(`Let's proceed to Question ${activeQuestionIdx + 2}. Are you ready?`);
                                    } else {
                                      setTeacherDialogue(`Phenomenal study session complete! You have answered all questions. You scored ${revisionScore} total points! Ready to restart or research more?`);
                                      setTeacherExpression("happy");
                                      setActiveQuestionIdx(selectedNote.quizzes.length); // Done state
                                    }
                                  }}
                                  className="px-6 py-2.5 rounded-xl text-xs font-bold bg-[#12423f] dark:bg-[#a3d9cf] text-white dark:text-[#12423f] hover:bg-opacity-90 cursor-pointer shadow-sm"
                                >
                                  Proceed to Next Question
                                </button>
                              )}
                            </div>
                          </div>
                        ) : (
                          // DONE STATE RENDER
                          <div className="text-center py-12 space-y-6 bg-emerald-50/20 dark:bg-emerald-950/10 rounded-2xl p-6 border border-emerald-100 dark:border-emerald-950/30">
                            <div className="text-5xl animate-bounce">🏆</div>
                            <div>
                              <h3 className="text-lg font-bold text-[#12423f] dark:text-[#a3d9cf]">Notebook Revision Accomplished!</h3>
                              <p className="text-xs text-[#707977] dark:text-[#8e918f] max-w-sm mx-auto mt-2">
                                You have successfully answered all revision questions! Your reward score stands at <strong className="text-amber-600 font-extrabold">{revisionScore} points</strong>.
                              </p>
                            </div>
                            <div className="flex gap-2 justify-center">
                              <button
                                onClick={handleResetGame}
                                className="px-5 py-2.5 border border-[#c0c8c6] dark:border-[#2d3130] rounded-xl text-xs font-bold text-[#404847] dark:text-[#c4c7c5] hover:bg-white cursor-pointer"
                              >
                                Restart Revision Quiz
                              </button>
                              <button
                                onClick={() => handleGenerateAI("quiz")}
                                className="px-5 py-2.5 bg-[#12423f] dark:bg-[#a3d9cf] text-white dark:text-[#12423f] rounded-xl text-xs font-bold hover:bg-opacity-90 cursor-pointer shadow-sm"
                              >
                                Generate Fresh Study Set
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </motion.div>
            ) : (
              <div className="space-y-8">
              {/* Lecture notes draft editor */}
              <div className="w-full space-y-4">
                <div className="bg-white dark:bg-[#202322] border border-[#e8e2d9] dark:border-[#2d3130] rounded-2xl p-6 shadow-sm space-y-4">
                  <div className="flex justify-between items-center pb-2 border-b border-[#efeeeb] dark:border-[#2d3130]">
                    <h3 className="font-display text-lg font-bold text-[#12423f] dark:text-[#a3d9cf] flex items-center gap-2">
                      <GraduationCap className="w-5 h-5" />
                      Core Lecture notes
                    </h3>
                    <span className="text-[10px] text-[#707977] dark:text-[#8e918f] font-medium">Auto-saves on save button click</span>
                  </div>

                  <div className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-1">
                        <label className="text-[10px] uppercase font-bold text-[#707977] dark:text-[#8e918f]">Title</label>
                        <input
                          type="text"
                          value={selectedNote.title}
                          onChange={(e) => setSelectedNote({ ...selectedNote, title: e.target.value })}
                          className="w-full bg-[#faf9f6] dark:bg-[#1a1c1c] border border-[#e8e2d9] dark:border-[#2d3130] rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-[#12423f] dark:focus:ring-[#a3d9cf] dark:text-white font-bold"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[10px] uppercase font-bold text-[#707977] dark:text-[#8e918f]">Course</label>
                        <input
                          type="text"
                          value={selectedNote.course}
                          onChange={(e) => setSelectedNote({ ...selectedNote, course: e.target.value })}
                          className="w-full bg-[#faf9f6] dark:bg-[#1a1c1c] border border-[#e8e2d9] dark:border-[#2d3130] rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-[#12423f] dark:focus:ring-[#a3d9cf] dark:text-white"
                        />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10px] uppercase font-bold text-[#707977] dark:text-[#8e918f]">Content Draft (Large Reader Size)</label>
                      <textarea
                        rows={16}
                        value={selectedNote.content}
                        onChange={(e) => setSelectedNote({ ...selectedNote, content: e.target.value })}
                        className="w-full bg-[#faf9f6] dark:bg-[#1a1c1c] border border-[#e8e2d9] dark:border-[#2d3130] rounded-xl p-4 text-base focus:outline-none focus:ring-1 focus:ring-[#12423f] dark:focus:ring-[#a3d9cf] dark:text-white font-sans leading-relaxed"
                        placeholder="Write your class notes here..."
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* AI Study Assistant Panel - Shifted Downwards */}
              <div className="w-full space-y-4">
                <div className="bg-white dark:bg-[#202322] border border-[#e8e2d9] dark:border-[#2d3130] rounded-2xl p-6 shadow-sm space-y-6">
                  {/* AI Tabs */}
                  <div className="flex border-b border-[#efeeeb] dark:border-[#2d3130] pb-2">
                    <button
                      onClick={() => {
                        setActiveStudyTab("summary");
                        setAiError(null);
                      }}
                      className={`flex-1 text-center pb-2.5 text-xs font-bold transition-all relative ${
                        activeStudyTab === "summary"
                          ? "text-[#12423f] dark:text-[#a3d9cf] border-b-2 border-[#12423f] dark:border-[#a3d9cf]"
                          : "text-[#707977] dark:text-[#8e918f] hover:text-[#1a1c1a]"
                      }`}
                    >
                      Summary & Exam Focus
                    </button>
                    <button
                      onClick={() => {
                        setActiveStudyTab("flashcards");
                        setAiError(null);
                        setFlippedCardIdx(null);
                      }}
                      className={`flex-1 text-center pb-2.5 text-xs font-bold transition-all relative ${
                        activeStudyTab === "flashcards"
                          ? "text-[#12423f] dark:text-[#a3d9cf] border-b-2 border-[#12423f] dark:border-[#a3d9cf]"
                          : "text-[#707977] dark:text-[#8e918f] hover:text-[#1a1c1a]"
                      }`}
                    >
                      Active Flashcards
                    </button>
                    <button
                      onClick={() => {
                        setActiveStudyTab("quiz");
                        setAiError(null);
                      }}
                      className={`flex-1 text-center pb-2.5 text-xs font-bold transition-all relative ${
                        activeStudyTab === "quiz"
                          ? "text-[#12423f] dark:text-[#a3d9cf] border-b-2 border-[#12423f] dark:border-[#a3d9cf]"
                          : "text-[#707977] dark:text-[#8e918f] hover:text-[#1a1c1a]"
                      }`}
                    >
                      Revision Quiz
                    </button>
                  </div>

                  {/* AI Error Alert */}
                  {aiError && (
                    <div className="p-4 bg-red-50 dark:bg-red-950/20 text-red-700 dark:text-red-400 rounded-xl text-xs flex items-start gap-2 border border-red-200 dark:border-red-950/40">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      <div>
                        <p className="font-bold">AI Helper Error</p>
                        <p className="mt-0.5 leading-relaxed">{aiError}</p>
                      </div>
                    </div>
                  )}

                  {/* TAB 1: SUMMARY & EXAM FOCUS */}
                  {activeStudyTab === "summary" && (
                    <div className="space-y-6">
                      {!selectedNote.summary ? (
                        <div className="text-center py-12 space-y-4">
                          <div className="w-10 h-10 bg-[#e8f5f3] dark:bg-[#1a2e2a] text-[#12423f] dark:text-[#a3d9cf] rounded-full flex items-center justify-center mx-auto">
                            <Sparkles className="w-5 h-5" />
                          </div>
                          <div>
                            <h4 className="text-sm font-bold">Generate AI Study Summary</h4>
                            <p className="text-xs text-[#707977] dark:text-[#8e918f] max-w-xs mx-auto mt-1">
                              Let Gemini review your lecture notes to construct a robust summary and extract high-probability exam focus topics.
                            </p>
                          </div>
                          <button
                            onClick={() => handleGenerateAI("summary")}
                            disabled={aiGenerating !== null}
                            className="inline-flex items-center gap-2 bg-[#12423f] dark:bg-[#a3d9cf] text-white dark:text-[#12423f] text-xs font-bold px-4 py-2.5 rounded-xl transition-all cursor-pointer hover:bg-opacity-90 disabled:opacity-50"
                          >
                            {aiGenerating === "summary" ? (
                              <>
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                Analyzing Notes...
                              </>
                            ) : (
                              <>
                                <Sparkles className="w-3.5 h-3.5" />
                                Generate AI Summary
                              </>
                            )}
                          </button>
                        </div>
                      ) : (
                        <div className="space-y-6 animate-fade-in">
                          {/* Summary text */}
                          <div className="space-y-2">
                            <h4 className="text-xs font-bold text-[#12423f] dark:text-[#a3d9cf] uppercase tracking-wider flex items-center gap-1.5">
                              <BookOpen className="w-4 h-4" />
                              AI-Generated Overview
                            </h4>
                            <p className="text-xs text-[#404847] dark:text-[#c4c7c5] leading-relaxed bg-[#faf9f6] dark:bg-[#1a1c1c] p-4 rounded-xl border border-[#e8e2d9] dark:border-[#2d3130]">
                              {selectedNote.summary}
                            </p>
                          </div>

                          {/* Active Recall Prompts in Revision Mode */}
                          {revisionMode && (
                            <motion.div
                              initial={{ opacity: 0, scale: 0.95 }}
                              animate={{ opacity: 1, scale: 1 }}
                              className="p-4 bg-[#e8e2d9]/40 dark:bg-[#2d3130]/40 border border-[#12423f]/10 dark:border-[#a3d9cf]/10 rounded-xl text-xs text-[#12423f] dark:text-[#a3d9cf] font-medium flex gap-2.5"
                            >
                              <Brain className="w-5 h-5 shrink-0" />
                              <div>
                                <span className="font-extrabold uppercase tracking-wide block mb-0.5">Active Recall Prompt</span>
                                Close your eyes: Can you explain the core arguments of this lecture summary to a 5-year-old?
                              </div>
                            </motion.div>
                          )}

                          {/* Exam Focus Bullets */}
                          <div className="bg-[#12423f] dark:bg-[#112422] text-white rounded-xl p-5 space-y-3">
                            <div className="flex items-center gap-2">
                              <Flame className="w-4 h-4 text-[#a3d9cf]" />
                              <h4 className="font-display text-sm font-bold">Exam Probability Focus</h4>
                            </div>
                            <ul className="space-y-2 text-xs text-[#a3d9cf]">
                              {(selectedNote.examFocus || []).map((topic: string, i: number) => (
                                <li key={i} className="flex items-center gap-2 font-semibold">
                                  <CheckCircle2 className="w-3.5 h-3.5 text-white shrink-0" />
                                  {topic}
                                </li>
                              ))}
                            </ul>
                            <div className="pt-2 flex justify-between items-center text-[10px] text-white/70 border-t border-white/10">
                              <span>Focus Areas extracted from notes</span>
                              <button
                                onClick={() => handleGenerateAI("summary")}
                                className="hover:underline flex items-center gap-1 text-[#a3d9cf] font-bold"
                              >
                                <RotateCcw className="w-3 h-3" /> Re-generate
                              </button>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* TAB 2: ACTIVE FLASHCARDS */}
                  {activeStudyTab === "flashcards" && (
                    <div className="space-y-6">
                      {(!selectedNote.flashcards || selectedNote.flashcards.length === 0) ? (
                        <div className="text-center py-12 space-y-4">
                          <div className="w-10 h-10 bg-[#e8f5f3] dark:bg-[#1a2e2a] text-[#12423f] dark:text-[#a3d9cf] rounded-full flex items-center justify-center mx-auto">
                            <Brain className="w-5 h-5" />
                          </div>
                          <div>
                            <h4 className="text-sm font-bold">Build AI Revision Flashcards</h4>
                            <p className="text-xs text-[#707977] dark:text-[#8e918f] max-w-xs mx-auto mt-1">
                              Automatically generate standard term/definition or question/answer study cards for memory exercises.
                            </p>
                          </div>
                          <button
                            onClick={() => handleGenerateAI("flashcards")}
                            disabled={aiGenerating !== null}
                            className="inline-flex items-center gap-2 bg-[#12423f] dark:bg-[#a3d9cf] text-white dark:text-[#12423f] text-xs font-bold px-4 py-2.5 rounded-xl transition-all cursor-pointer hover:bg-opacity-90 disabled:opacity-50"
                          >
                            {aiGenerating === "flashcards" ? (
                              <>
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                Synthesizing Cards...
                              </>
                            ) : (
                              <>
                                <Sparkles className="w-3.5 h-3.5" />
                                Generate Flashcards
                              </>
                            )}
                          </button>
                        </div>
                      ) : (
                        <div className="space-y-6">
                          <div className="flex justify-between items-center text-xs">
                            <span className="font-bold text-[#707977] dark:text-[#8e918f]">
                              Total: {selectedNote.flashcards.length} Interactive study cards
                            </span>
                            <button
                              onClick={() => handleGenerateAI("flashcards")}
                              className="text-[#12423f] dark:text-[#a3d9cf] hover:underline font-bold text-xs flex items-center gap-1"
                            >
                              <RotateCcw className="w-3 h-3" /> Re-generate
                            </button>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {(selectedNote.flashcards || []).map((card: any, idx: number) => {
                              const isFlipped = flippedCardIdx === idx;
                              return (
                                <div
                                  key={idx}
                                  onClick={() => setFlippedCardIdx(isFlipped ? null : idx)}
                                  className="h-36 cursor-pointer select-none [perspective:1000px]"
                                >
                                  <div
                                    className={`relative w-full h-full transition-transform duration-500 [transform-style:preserve-3d] ${
                                      isFlipped ? "[transform:rotateY(180deg)]" : ""
                                    }`}
                                  >
                                    {/* Front Card (The Question) */}
                                    <div className="absolute inset-0 w-full h-full bg-[#12423f] text-white rounded-2xl shadow-sm border border-transparent hover:border-[#a3d9cf] flex flex-col justify-between p-4 [backface-visibility:hidden]">
                                      <span className="text-[9px] uppercase font-bold text-[#a3d9cf]">
                                        Card #{idx + 1}
                                      </span>
                                      <h5 className="font-display text-xs font-bold text-center leading-relaxed">
                                        {card.front}
                                      </h5>
                                      <span className="text-[8px] text-[#a3d9cf] font-medium text-center bg-white/10 px-2 py-0.5 rounded-full block mx-auto">
                                        Click to flip
                                      </span>
                                    </div>

                                    {/* Back Card (The Answer) */}
                                    <div className="absolute inset-0 w-full h-full bg-[#faf9f6] dark:bg-[#1a1c1c] border border-[#e8e2d9] dark:border-[#2d3130] rounded-2xl flex flex-col justify-between p-4 [backface-visibility:hidden] [transform:rotateY(180deg)] shadow-sm">
                                      <span className="text-[9px] uppercase font-bold text-[#12423f] dark:text-[#a3d9cf]">
                                        Answer
                                      </span>
                                      <p className="text-xs text-[#404847] dark:text-[#c4c7c5] text-center font-medium leading-relaxed overflow-y-auto">
                                        {card.back}
                                      </p>
                                      <span className="text-[8px] text-[#707977] font-semibold text-center block">
                                        Click to hide
                                      </span>
                                    </div>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* TAB 3: REVISION QUIZ */}
                  {activeStudyTab === "quiz" && (
                    <div className="space-y-6">
                      {(!selectedNote.quizzes || selectedNote.quizzes.length === 0) ? (
                        <div className="text-center py-12 space-y-4">
                          <div className="w-10 h-10 bg-[#e8f5f3] dark:bg-[#1a2e2a] text-[#12423f] dark:text-[#a3d9cf] rounded-full flex items-center justify-center mx-auto">
                            <HelpCircle className="w-5 h-5" />
                          </div>
                          <div>
                            <h4 className="text-sm font-bold">Generate Interactive MCQ Quiz</h4>
                            <p className="text-xs text-[#707977] dark:text-[#8e918f] max-w-xs mx-auto mt-1">
                              Test your knowledge retention with multiple choice questions formulated from this lecture notebook's core materials.
                            </p>
                          </div>
                          <button
                            onClick={() => handleGenerateAI("quiz")}
                            disabled={aiGenerating !== null}
                            className="inline-flex items-center gap-2 bg-[#12423f] dark:bg-[#a3d9cf] text-white dark:text-[#12423f] text-xs font-bold px-4 py-2.5 rounded-xl transition-all cursor-pointer hover:bg-opacity-90 disabled:opacity-50"
                          >
                            {aiGenerating === "quiz" ? (
                              <>
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                Formulating Questions...
                              </>
                            ) : (
                              <>
                                <Sparkles className="w-3.5 h-3.5" />
                                Generate MCQ Quiz
                              </>
                            )}
                          </button>
                        </div>
                      ) : (
                        <div className="space-y-6 animate-fade-in">
                          <div className="flex justify-between items-center">
                            <h4 className="text-xs font-bold text-[#12423f] dark:text-[#a3d9cf] uppercase tracking-wider">
                              Interactive Study Quiz
                            </h4>
                            <button
                              onClick={() => handleGenerateAI("quiz")}
                              className="text-xs text-[#12423f] dark:text-[#a3d9cf] hover:underline flex items-center gap-1 font-bold"
                            >
                              <RotateCcw className="w-3.5 h-3.5" /> Re-generate
                            </button>
                          </div>

                          <div className="space-y-6">
                            {(selectedNote.quizzes || []).map((q: any, qIdx: number) => {
                              const chosen = quizAnswers[qIdx];
                              const isCorrect = chosen === q.correctAnswer;

                              return (
                                <div
                                  key={qIdx}
                                  className="border border-[#e8e2d9] dark:border-[#2d3130] rounded-xl p-5 space-y-3 bg-[#faf9f6] dark:bg-[#1a1c1c]"
                                >
                                  <p className="text-xs font-bold text-[#1a1c1a] dark:text-white leading-relaxed">
                                    Q{qIdx + 1}: {q.question}
                                  </p>

                                  <div className="space-y-2">
                                    {(q.options || []).map((opt: string, oIdx: number) => {
                                      const isSelected = chosen === opt;
                                      let optStyle = "border-[#c0c8c6] dark:border-[#2d3130] hover:bg-white dark:hover:bg-[#202322]";

                                      if (quizSubmitted) {
                                        if (opt === q.correctAnswer) {
                                          optStyle = "bg-green-100 border-green-500 text-green-800 dark:bg-green-950/20 dark:text-green-400 dark:border-green-800 font-bold";
                                        } else if (isSelected) {
                                          optStyle = "bg-red-100 border-red-500 text-red-800 dark:bg-red-950/20 dark:text-red-400 dark:border-red-800 font-bold";
                                        } else {
                                          optStyle = "opacity-50 border-[#e8e2d9] dark:border-[#2d3130]";
                                        }
                                      } else if (isSelected) {
                                        optStyle = "bg-[#e8e2d9]/60 dark:bg-[#2d3130] border-[#12423f] dark:border-[#a3d9cf] font-bold";
                                      }

                                      return (
                                        <button
                                          key={oIdx}
                                          type="button"
                                          disabled={quizSubmitted}
                                          onClick={() => setQuizAnswers({ ...quizAnswers, [qIdx]: opt })}
                                          className={`w-full text-left px-4 py-2.5 rounded-xl text-xs border transition-all flex items-center justify-between ${optStyle}`}
                                        >
                                          <span>{opt}</span>
                                          {isSelected && !quizSubmitted && <Check className="w-3.5 h-3.5 text-[#12423f] dark:text-[#a3d9cf]" />}
                                        </button>
                                      );
                                    })}
                                  </div>

                                  {quizSubmitted && (
                                    <motion.div
                                      initial={{ opacity: 0, height: 0 }}
                                      animate={{ opacity: 1, height: "auto" }}
                                      className={`p-3 rounded-lg text-xs leading-relaxed space-y-1 ${
                                        isCorrect
                                          ? "bg-green-50 dark:bg-green-950/10 text-green-700 dark:text-green-400 border border-green-100 dark:border-green-950/30"
                                          : "bg-red-50 dark:bg-red-950/10 text-red-700 dark:text-red-400 border border-red-100 dark:border-red-950/30"
                                      }`}
                                    >
                                      <p className="font-bold flex items-center gap-1">
                                        {isCorrect ? "✓ Correct Answer" : `✗ Incorrect (Correct: ${q.correctAnswer})`}
                                      </p>
                                      <p className="opacity-90">{q.explanation || "No explanation provided."}</p>
                                    </motion.div>
                                  )}
                                </div>
                              );
                            })}
                          </div>

                          {/* Submit / Score board */}
                          <div className="pt-4 border-t border-[#efeeeb] dark:border-[#2d3130] flex flex-col sm:flex-row items-center justify-between gap-4">
                            {quizSubmitted ? (
                              <div className="text-xs font-bold text-[#12423f] dark:text-[#a3d9cf] bg-[#e8f5f3] dark:bg-[#1a2e2a] px-4 py-2 rounded-xl">
                                Your Score:{" "}
                                {
                                  (selectedNote.quizzes || []).filter(
                                    (q: any, idx: number) => quizAnswers[idx] === q.correctAnswer
                                  ).length
                                }
                                /{(selectedNote.quizzes || []).length} Correct!
                              </div>
                            ) : (
                              <p className="text-[10px] text-[#707977] dark:text-[#8e918f] font-semibold">
                                Select an option for each question before submitting.
                              </p>
                            )}

                            <div className="flex gap-2">
                              {quizSubmitted && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setQuizAnswers({});
                                    setQuizSubmitted(false);
                                  }}
                                  className="px-4 py-2 text-xs font-bold border border-[#c0c8c6] dark:border-[#2d3130] rounded-xl text-[#404847] dark:text-[#c4c7c5] hover:bg-[#faf9f6] dark:hover:bg-[#1a1c1c] cursor-pointer"
                                >
                                  Reset Answers
                                </button>
                              )}
                              <button
                                type="button"
                                disabled={
                                  quizSubmitted ||
                                  Object.keys(quizAnswers).length < (selectedNote.quizzes || []).length
                                }
                                onClick={() => setQuizSubmitted(true)}
                                className="px-5 py-2 text-xs font-bold bg-[#12423f] dark:bg-[#a3d9cf] text-white dark:text-[#12423f] rounded-xl hover:bg-opacity-90 disabled:opacity-50 cursor-pointer"
                              >
                                Submit Quiz Answers
                              </button>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
