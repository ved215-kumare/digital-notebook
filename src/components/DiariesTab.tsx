import React, { useState, useRef, useEffect } from "react";
import { Save, Plus, FileText, Trash2, EyeOff, UploadCloud, Smile, Calendar, Folder } from "lucide-react";
import { DiaryEntry, Attachment } from "../types";

interface DiariesTabProps {
  diaries: DiaryEntry[];
  activeEntryId: string | null;
  onSelectEntry: (id: string | null) => void;
  onSaveEntry: (entry: Partial<DiaryEntry>) => void;
  onDeleteEntry: (id: string) => void;
}

export default function DiariesTab({
  diaries,
  activeEntryId,
  onSelectEntry,
  onSaveEntry,
  onDeleteEntry,
}: DiariesTabProps) {
  // Active editor states
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [category, setCategory] = useState("Personal");
  const [mood, setMood] = useState("Reflective");
  const [tags, setTags] = useState<string[]>(["#Personal"]);
  const [attachments, setAttachments] = useState<any[]>([
    { name: "Research_Notes.pdf", size: "2.4 MB", url: "#", type: "pdf" },
    { name: "cozy_study_inspiration.jpg", size: "310 KB", url: "https://images.unsplash.com/photo-1516979187457-637abb4f9353?w=500", type: "image", borderStyle: "polaroid", x: 260, y: 50, width: 220, height: 180 },
  ]);

  // Drag and Resize Pointer States
  const [draggingIdx, setDraggingIdx] = useState<number | null>(null);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [resizingIdx, setResizingIdx] = useState<number | null>(null);
  const [resizeStart, setResizeStart] = useState({ width: 0, height: 0, mouseX: 0, mouseY: 0 });

  // Typography selection states
  const [selectedFont, setSelectedFont] = useState("font-display"); // font-display (Playfair), font-sans (Inter), font-mono, font-space
  const [fontSize, setFontSize] = useState("18px");
  const [isBold, setIsBold] = useState(false);
  const [isItalic, setIsItalic] = useState(false);
  const [isUnderline, setIsUnderline] = useState(false);
  const [isFocusMode, setIsFocusMode] = useState(false);
  const [diaryTextColor, setDiaryTextColor] = useState(() => {
    return localStorage.getItem("diary_text_color") || "#1a1c1a";
  });

  const diaryColorPresets = [
    { name: "Charcoal", value: "#1a1c1a" },
    { name: "Emerald", value: "#12423f" },
    { name: "Midnight Navy", value: "#1a365d" },
    { name: "Crimson", value: "#ba1a1a" },
    { name: "Royal Purple", value: "#5b21b6" },
    { name: "Amber Ochre", value: "#b45309" },
    { name: "Forest Green", value: "#135200" },
  ];

  // File Upload states
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [dragActive, setDragActive] = useState(false);

  // Load active entry into editor
  useEffect(() => {
    if (activeEntryId) {
      const entry = diaries.find((d) => d.id === activeEntryId);
      if (entry) {
        setTitle(entry.title);
        setContent(entry.content);
        setCategory(entry.category);
        setMood(entry.mood);
        setTags(entry.tags);
        setAttachments(entry.attachments || []);
      }
    } else {
      // Clear for new entry
      setTitle("");
      setContent("");
      setCategory("Personal");
      setMood("Reflective");
      setTags(["#Personal"]);
      setAttachments([{ name: "Research_Notes.pdf", size: "2.4 MB", url: "#" }]);
    }
  }, [activeEntryId, diaries]);

  const handleSave = () => {
    if (!title.trim()) {
      alert("Please provide an entry title.");
      return;
    }
    const entryData: Partial<DiaryEntry> = {
      id: activeEntryId || undefined,
      title,
      content,
      category,
      mood,
      tags,
      attachments,
    };
    onSaveEntry(entryData);
  };

  const handleDelete = () => {
    if (activeEntryId) {
      if (confirm("Are you sure you want to delete this diary entry?")) {
        onDeleteEntry(activeEntryId);
      }
    }
  };

  // Drag and Drop File Handlers
  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      addFiles(e.dataTransfer.files);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      addFiles(e.target.files);
    }
  };

  const addFiles = (files: FileList) => {
    const newAttachments: any[] = [];
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const sizeKB = Math.round(file.size / 1024);
      const sizeStr = sizeKB > 1024 ? `${(sizeKB / 1024).toFixed(1)} MB` : `${sizeKB} KB`;
      const isImg = file.type.startsWith("image/") || /\.(jpg|jpeg|png|gif|webp)$/i.test(file.name);
      
      let fileUrl = "#";
      try {
        fileUrl = isImg ? URL.createObjectURL(file) : "#";
      } catch (e) {
        console.error("Failed to create object URL:", e);
      }

      newAttachments.push({
        name: file.name,
        size: sizeStr,
        url: fileUrl,
        type: isImg ? "image" : "pdf",
        borderStyle: "polaroid",
        ...(isImg ? {
          x: 50 + (attachments.filter(a => a.type === "image").length + i) * 35,
          y: 70 + (attachments.filter(a => a.type === "image").length + i) * 35,
          width: 200,
          height: 180,
        } : {})
      });
    }
    setAttachments([...attachments, ...newAttachments]);
  };

  const removeAttachment = (index: number) => {
    setAttachments(attachments.filter((_, idx) => idx !== index));
  };

  // Pointer Down for Dragging
  const handleImagePointerDown = (e: React.PointerEvent, idx: number) => {
    const target = e.target as HTMLElement;
    if (target.closest(".remove-btn") || target.closest(".resize-handle")) {
      return;
    }
    
    e.preventDefault();
    const att = attachments[idx];
    const posX = att.x !== undefined ? att.x : 50;
    const posY = att.y !== undefined ? att.y : 100;
    
    setDraggingIdx(idx);
    setDragOffset({
      x: e.clientX - posX,
      y: e.clientY - posY
    });
    
    target.closest(".draggable-photo")?.setPointerCapture(e.pointerId);
  };

  // Pointer Down for Resizing
  const handleResizePointerDown = (e: React.PointerEvent, idx: number) => {
    e.preventDefault();
    e.stopPropagation();
    
    const att = attachments[idx];
    const width = att.width || 200;
    const height = att.height || 180;
    
    setResizingIdx(idx);
    setResizeStart({
      width,
      height,
      mouseX: e.clientX,
      mouseY: e.clientY
    });
    
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
  };

  // Pointer Move for Dragging and Resizing
  const handlePointerMove = (e: React.PointerEvent) => {
    if (draggingIdx !== null) {
      const updated = [...attachments];
      const newX = e.clientX - dragOffset.x;
      const newY = e.clientY - dragOffset.y;
      updated[draggingIdx] = {
        ...updated[draggingIdx],
        x: Math.max(0, newX),
        y: Math.max(0, newY),
      };
      setAttachments(updated);
    } else if (resizingIdx !== null) {
      const updated = [...attachments];
      const deltaX = e.clientX - resizeStart.mouseX;
      const deltaY = e.clientY - resizeStart.mouseY;
      updated[resizingIdx] = {
        ...updated[resizingIdx],
        width: Math.max(100, resizeStart.width + deltaX),
        height: Math.max(100, resizeStart.height + deltaY),
      };
      setAttachments(updated);
    }
  };

  // Pointer Up
  const handlePointerUp = (e: React.PointerEvent) => {
    if (draggingIdx !== null) {
      const target = e.target as HTMLElement;
      target.closest(".draggable-photo")?.releasePointerCapture(e.pointerId);
      setDraggingIdx(null);
    }
    if (resizingIdx !== null) {
      try {
        (e.target as HTMLElement).releasePointerCapture(e.pointerId);
      } catch (err) {}
      setResizingIdx(null);
    }
  };

  // Double Click cycles borders
  const handleDoubleClick = (idx: number) => {
    const styles = ["polaroid", "dashed", "tape", "gold", "solid", "floating"];
    const current = attachments[idx].borderStyle || "polaroid";
    const currentIdx = styles.indexOf(current);
    const nextIdx = (currentIdx + 1) % styles.length;
    const nextStyle = styles[nextIdx];
    
    const updated = [...attachments];
    updated[idx] = { ...updated[idx], borderStyle: nextStyle };
    setAttachments(updated);
  };

  const handleAddTag = () => {
    const tag = prompt("Enter tag name:");
    if (tag) {
      const cleanTag = tag.startsWith("#") ? tag : `#${tag}`;
      if (!tags.includes(cleanTag)) {
        setTags([...tags, cleanTag]);
      }
    }
  };

  return (
    <div className={`space-y-8 animate-fade-in font-sans ${isFocusMode ? "fixed inset-0 bg-[#faf9f6] z-50 p-4 sm:p-6 md:p-8 overflow-y-auto" : ""}`}>
      {/* Editor Top Navigation / Header */}
      <div className="flex justify-between items-center border-b border-[#e8e2d9] pb-4">
        <div className="flex items-center gap-3">
          <FileText className="w-5 h-5 text-[#12423f]" />
          <h2 className="font-display text-2xl font-bold text-[#1a1c1a]">
            {isFocusMode ? "Zen Editor (Focus Active)" : activeEntryId ? "Edit Diary Entry" : "Create New Entry"}
          </h2>
        </div>
        <div className="flex gap-3">
          {activeEntryId && (
            <button
              onClick={handleDelete}
              className="px-4 py-2 text-[#ba1a1a] hover:bg-[#ffdad6]/40 text-xs font-semibold rounded-lg flex items-center gap-1.5 cursor-pointer transition-all border border-transparent hover:border-[#ffdad6]"
            >
              <Trash2 className="w-4 h-4" />
              Delete Entry
            </button>
          )}
          <button
            onClick={() => onSelectEntry(null)}
            className="px-4 py-2 border border-[#c0c8c6] text-[#404847] hover:bg-[#f4f3f1] text-xs font-semibold rounded-lg flex items-center gap-1.5 cursor-pointer transition-all"
          >
            <Plus className="w-4 h-4" />
            New Blank
          </button>
          <button
            onClick={handleSave}
            className="bg-[#12423f] text-white px-5 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 hover:bg-opacity-90 active:scale-95 transition-all cursor-pointer shadow-sm"
          >
            <Save className="w-4 h-4" />
            Save Entry
          </button>
        </div>
      </div>

      {/* Font & Style Toolbar */}
      <div className="bg-white border border-[#e8e2d9] rounded-xl p-3 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2 md:gap-4 flex-wrap">
          {/* Font Selector */}
          <select
            value={selectedFont}
            onChange={(e) => setSelectedFont(e.target.value)}
            className="text-xs bg-[#faf9f6] border border-[#c0c8c6] rounded px-2.5 py-1.5 font-semibold text-[#1a1c1a] focus:outline-none focus:ring-1 focus:ring-[#12423f]"
          >
            <option value="font-display">Playfair Display (Editorial)</option>
            <option value="font-sans">Inter (Modern Sans)</option>
            <option value="font-space">Space Grotesk (Tech Heading)</option>
            <option value="font-mono">JetBrains Mono (Technical)</option>
          </select>

          {/* Size Selector */}
          <select
            value={fontSize}
            onChange={(e) => setFontSize(e.target.value)}
            className="text-xs bg-[#faf9f6] border border-[#c0c8c6] rounded px-2 py-1.5 text-center font-semibold text-[#1a1c1a]"
          >
            <option value="14px">14px</option>
            <option value="16px">16px</option>
            <option value="18px">18px</option>
            <option value="20px">20px</option>
            <option value="24px">24px</option>
          </select>

          <div className="h-4 w-[1px] bg-[#e8e2d9] hidden sm:block"></div>

          {/* Toggle buttons */}
          <div className="flex items-center gap-1">
            <button
              onClick={() => setIsBold(!isBold)}
              className={`p-1.5 rounded text-xs font-bold w-7 h-7 flex items-center justify-center cursor-pointer ${
                isBold ? "bg-[#12423f] text-white" : "text-[#404847] hover:bg-[#efeeeb]"
              }`}
            >
              B
            </button>
            <button
              onClick={() => setIsItalic(!isItalic)}
              className={`p-1.5 rounded text-xs italic w-7 h-7 flex items-center justify-center cursor-pointer ${
                isItalic ? "bg-[#12423f] text-white" : "text-[#404847] hover:bg-[#efeeeb]"
              }`}
            >
              I
            </button>
            <button
              onClick={() => setIsUnderline(!isUnderline)}
              className={`p-1.5 rounded text-xs underline w-7 h-7 flex items-center justify-center cursor-pointer ${
                isUnderline ? "bg-[#12423f] text-white" : "text-[#404847] hover:bg-[#efeeeb]"
              }`}
            >
              U
            </button>
          </div>

          <div className="h-4 w-[1px] bg-[#e8e2d9] hidden md:block"></div>

          {/* Diary Text Color Selector */}
          <div className="flex items-center gap-1.5 bg-[#faf9f6] border border-[#c0c8c6] rounded px-2.5 py-1">
            <span className="text-[9px] font-bold text-[#707977] uppercase tracking-wider">Color:</span>
            <div className="flex gap-1">
              {diaryColorPresets.map((c) => (
                <button
                  key={c.value}
                  onClick={() => {
                    setDiaryTextColor(c.value);
                    localStorage.setItem("diary_text_color", c.value);
                  }}
                  style={{ backgroundColor: c.value }}
                  className={`w-3.5 h-3.5 rounded-full border cursor-pointer transition-all ${
                    diaryTextColor === c.value ? "ring-2 ring-offset-1 ring-[#12423f] scale-115" : "border-gray-300 opacity-80 hover:opacity-100"
                  }`}
                  title={c.name}
                />
              ))}
            </div>
          </div>
        </div>

        <button
          onClick={() => setIsFocusMode(!isFocusMode)}
          id="focus-toggle"
          className={`px-4 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-all ${
            isFocusMode ? "bg-[#12423f] text-white animate-pulse" : "border border-[#c0c8c6] text-[#404847] hover:bg-[#faf9f6]"
          }`}
        >
          <EyeOff className="w-3.5 h-3.5" />
          {isFocusMode ? "Exit Focus Mode" : "Focus Mode"}
        </button>
      </div>

      {/* Editor Body & Meta Info Grid */}
      <div className={`grid grid-cols-1 ${isFocusMode ? "" : "lg:grid-cols-12"} gap-6`}>
        {/* Editor Lined Paper Sheet */}
        <section className={`${isFocusMode ? "w-full max-w-3xl mx-auto" : "lg:col-span-8"} bg-white border border-[#e8e2d9] rounded-xl p-4 sm:p-6 md:p-8 shadow-sm ambient-shadow min-h-[450px] flex flex-col justify-between`}>
          <div className="space-y-6">
            <input
              type="text"
              placeholder="Entry Title..."
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full bg-transparent border-none focus:outline-none focus:ring-0 text-3xl font-bold font-display placeholder-[#c0c8c6] text-[#1a1c1a] pb-2 border-b border-[#efeeeb]"
            />

            {/* Lined Paper Container with Absolute Positioned Floating Photos */}
            <div 
              className="relative w-full min-h-[550px] border border-[#f0ebe1] rounded-lg p-2 bg-[#fdfcf7]/25 overflow-hidden"
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              style={{ userSelect: "none" }}
            >
              <textarea
                placeholder="Start writing your thoughts here..."
                value={content}
                onChange={(e) => setContent(e.target.value)}
                style={{ fontSize, color: diaryTextColor }}
                className={`w-full bg-transparent border-none focus:outline-none focus:ring-0 placeholder-[#c0c8c6] h-[520px] resize-none focus:border-transparent outline-none focus:ring-transparent ${selectedFont} ${
                  isBold ? "font-bold" : ""
                } ${isItalic ? "italic" : ""} ${isUnderline ? "underline" : ""} notebook-lines`}
              />

              {/* Floating Image Attachments (Durable Drag/Resize & Double Click Border Cycle) */}
              {attachments.map((file, idx) => {
                const isPdf = file.type === "pdf" || file.name.endsWith(".pdf");
                if (isPdf) return null;

                const borderStyle = file.borderStyle || "polaroid";
                const x = file.x !== undefined ? file.x : (50 + idx * 30);
                const y = file.y !== undefined ? file.y : (80 + idx * 40);
                const width = file.width || 180;
                const height = file.height || 180;

                // Border classes for floating photo frames
                let borderClasses = "";
                if (borderStyle === "polaroid") {
                  borderClasses = "bg-white dark:bg-[#202322] p-2 pb-8 shadow-md border border-[#e8e2d9] dark:border-[#2d3130] rounded-xs";
                } else if (borderStyle === "dashed") {
                  borderClasses = "border-2 border-dashed border-[#12423f] dark:border-[#a3d9cf] p-2 bg-[#fcfbf9] dark:bg-[#1c1e1d] rounded-lg shadow-sm";
                } else if (borderStyle === "tape") {
                  borderClasses = "border border-[#e8e2d9] dark:border-[#2d3130] p-2 bg-[#faf9f6] dark:bg-[#1a1c1c] relative before:content-[''] before:absolute before:-top-3.5 before:left-1/2 before:-translate-x-1/2 before:w-12 before:h-4 before:bg-yellow-200/60 before:border before:border-yellow-300/40 before:backdrop-blur-xs before:-rotate-2 shadow-xs z-10";
                } else if (borderStyle === "gold") {
                  borderClasses = "border-4 border-amber-600/80 dark:border-amber-500/60 p-2 bg-white dark:bg-[#202322] shadow-lg outline outline-1 outline-amber-400";
                } else if (borderStyle === "solid") {
                  borderClasses = "border-2 border-[#1a1c1a] dark:border-white p-2 bg-white dark:bg-[#202322] rounded shadow-lg";
                } else { // floating
                  borderClasses = "p-2 bg-white dark:bg-[#202322] rounded-xl shadow-lg";
                }

                return (
                  <div
                    key={idx}
                    onPointerDown={(e) => handleImagePointerDown(e, idx)}
                    onDoubleClick={() => handleDoubleClick(idx)}
                    style={{
                      position: "absolute",
                      left: `${x}px`,
                      top: `${y}px`,
                      width: `${width}px`,
                      height: `${height}px`,
                      touchAction: "none",
                      zIndex: draggingIdx === idx ? 40 : 20,
                      cursor: draggingIdx === idx ? "grabbing" : "grab"
                    }}
                    title="Drag to place. Double-click to cycle border frames. Drag handle at bottom-right to resize."
                    className={`draggable-photo group select-none ${borderClasses} flex flex-col transition-shadow duration-150`}
                  >
                    <div className="relative w-full h-full overflow-hidden flex flex-col">
                      <img
                        src={file.url === "#" || !file.url.startsWith("http") && !file.url.startsWith("blob")
                          ? "https://images.unsplash.com/photo-1516979187457-637abb4f9353?w=500"
                          : file.url
                        }
                        alt={file.name}
                        className={`w-full ${borderStyle === "polaroid" ? "h-[calc(100%-1rem)]" : "h-full"} object-cover rounded-xs pointer-events-none`}
                        referrerPolicy="no-referrer"
                      />
                      
                      {/* Delete Button (visible on hover) */}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          removeAttachment(idx);
                        }}
                        className="remove-btn absolute top-1.5 right-1.5 bg-black/70 text-white rounded-full w-5 h-5 flex items-center justify-center text-[10px] font-bold opacity-0 group-hover:opacity-100 hover:bg-red-600 cursor-pointer transition-opacity z-30 shadow-xs"
                        title="Remove Photo"
                      >
                        ×
                      </button>

                      {/* Floating overlay hints */}
                      <div className="absolute inset-x-0 bottom-0 bg-black/50 text-white text-[8px] text-center py-0.5 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none leading-none select-none">
                        Double-click: Cycle Border
                      </div>
                    </div>

                    {/* Drag resize handle (visible on hover) */}
                    <div
                      onPointerDown={(e) => handleResizePointerDown(e, idx)}
                      onPointerUp={handlePointerUp}
                      className="resize-handle absolute bottom-1 right-1 w-5 h-5 cursor-se-resize flex items-end justify-end opacity-0 group-hover:opacity-100 transition-opacity z-30"
                      style={{ touchAction: "none" }}
                    >
                      <svg width="10" height="10" viewBox="0 0 10 10" className="text-gray-500 hover:text-black dark:text-gray-400 dark:hover:text-white fill-current m-0.5">
                        <line x1="8" y1="0" x2="0" y2="8" stroke="currentColor" strokeWidth="1.5" />
                        <line x1="10" y1="2" x2="2" y2="10" stroke="currentColor" strokeWidth="1.5" />
                      </svg>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Documents and PDFs Footer Bar (keeps non-image items clean at the bottom) */}
            {attachments.some(a => a.type === "pdf" || (!a.type && a.name.endsWith(".pdf"))) && (
              <div className="pt-4 border-t border-[#efeeeb] space-y-2">
                <h4 className="text-[10px] font-bold uppercase tracking-wider text-[#707977] flex items-center gap-1">
                  <span>📎 Attached Documents</span>
                </h4>
                <div className="flex flex-wrap gap-2">
                  {attachments.map((file, idx) => {
                    const isPdf = file.type === "pdf" || file.name.endsWith(".pdf");
                    if (!isPdf) return null;
                    return (
                      <div
                        key={idx}
                        className="inline-flex items-center gap-2 px-3 py-1.5 bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-900/30 text-red-800 dark:text-red-400 rounded-lg text-xs font-semibold shadow-xs hover:shadow-sm transition-shadow"
                      >
                        <span className="bg-red-600 text-white px-1.5 py-0.5 rounded text-[8px] font-extrabold uppercase leading-none">PDF</span>
                        <span className="truncate max-w-[150px] font-bold" title={file.name}>{file.name}</span>
                        <span className="text-[9px] text-red-500 font-normal">({file.size})</span>
                        <button
                          onClick={() => removeAttachment(idx)}
                          className="text-red-400 hover:text-red-700 ml-1 font-bold cursor-pointer text-sm"
                          title="Remove Document"
                        >
                          ×
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          <div className="text-[10px] text-[#707977] pt-4 border-t border-[#efeeeb] font-semibold">
            Last edited {activeEntryId ? "recently" : "just now"}
          </div>
        </section>

        {/* Side Panels (Hidden in Focus Mode) */}
        {!isFocusMode && (
          <section className="lg:col-span-4 space-y-6">
            {/* Attachments Card */}
            <div className="bg-white border border-[#e8e2d9] rounded-xl p-5 shadow-sm ambient-shadow">
              <h3 className="text-xs uppercase tracking-wider text-[#12423f] font-bold mb-4">
                Attachments
              </h3>

              {/* Drag and Drop Zone */}
              <div
                onDragEnter={handleDrag}
                onDragOver={handleDrag}
                onDragLeave={handleDrag}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`border-2 border-dashed rounded-lg p-4 text-center cursor-pointer transition-all duration-200 ${
                  dragActive
                    ? "border-[#12423f] bg-[#e8e2d9]/30 scale-98"
                    : "border-[#c0c8c6] hover:border-[#12423f] hover:bg-[#faf9f6]"
                }`}
              >
                <input
                  type="file"
                  multiple
                  ref={fileInputRef}
                  onChange={handleFileSelect}
                  className="hidden"
                />
                <UploadCloud className="w-8 h-8 text-[#707977] mx-auto mb-2" />
                <p className="text-xs font-semibold text-[#1a1c1a] mb-0.5">
                  Drop files or Browse
                </p>
                <p className="text-[10px] text-[#707977]">PDF, images, text files up to 10MB</p>
              </div>

              <div className="mt-2.5 text-[10px] font-semibold text-[#707977] text-center bg-[#faf9f6] border border-[#e8e2d9] p-2 rounded-lg">
                ✨ Embedded directly inside the notebook sheet!
              </div>
            </div>

            {/* Details Panel */}
            <div className="bg-white border border-[#e8e2d9] rounded-xl p-5 shadow-sm ambient-shadow space-y-5">
              <h3 className="text-xs uppercase tracking-wider text-[#12423f] font-bold">
                Details
              </h3>

              {/* Date Created */}
              <div className="flex items-center gap-3">
                <Calendar className="w-4 h-4 text-[#707977]" />
                <div>
                  <p className="text-[10px] text-[#707977] font-semibold leading-none">Created</p>
                  <p className="text-xs font-bold text-[#1a1c1a] mt-0.5">
                    {activeEntryId
                      ? new Date(diaries.find((d) => d.id === activeEntryId)?.createdAt || "").toLocaleDateString("en-US", {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                        })
                      : new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                  </p>
                </div>
              </div>

              {/* Category */}
              <div className="space-y-1.5">
                <label className="text-[10px] text-[#707977] font-bold uppercase flex items-center gap-1.5">
                  <Folder className="w-3.5 h-3.5 text-[#707977]" />
                  Category
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full text-xs bg-[#faf9f6] border border-[#c0c8c6] rounded-lg px-2.5 py-1.5 font-bold text-[#1a1c1a]"
                >
                  <option value="Personal">Personal</option>
                  <option value="Gym">Gym</option>
                  <option value="Journal">Journal</option>
                  <option value="Work">Work</option>
                  <option value="Ideas">Ideas</option>
                </select>
              </div>

              {/* Tags Section */}
              <div className="space-y-1.5">
                <div className="flex justify-between items-center">
                  <label className="text-[10px] text-[#707977] font-bold uppercase">Tags</label>
                  <button
                    onClick={handleAddTag}
                    className="text-[10px] text-[#12423f] font-bold hover:underline cursor-pointer"
                  >
                    + Add Tag
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {tags.map((t, idx) => (
                    <span
                      key={idx}
                      className="px-2 py-0.5 bg-[#e8e2d9] text-[#12423f] rounded text-[10px] font-semibold flex items-center gap-1"
                    >
                      {t}
                      <button
                        onClick={() => setTags(tags.filter((_, i) => i !== idx))}
                        className="hover:text-[#ba1a1a] ml-1 shrink-0 cursor-pointer font-bold"
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              </div>

              {/* Mood Selector */}
              <div className="space-y-1.5">
                <label className="text-[10px] text-[#707977] font-bold uppercase flex items-center gap-1.5">
                  <Smile className="w-3.5 h-3.5 text-[#707977]" />
                  Mood
                </label>
                <select
                  value={mood}
                  onChange={(e) => setMood(e.target.value)}
                  className="w-full text-xs bg-[#faf9f6] border border-[#c0c8c6] rounded-lg px-2.5 py-1.5 font-bold text-[#1a1c1a]"
                >
                  <option value="Reflective">😌 Reflective</option>
                  <option value="Happy">😊 Happy</option>
                  <option value="Calm">🧘 Calm</option>
                  <option value="Focused">🎯 Focused</option>
                  <option value="Productive">⚡ Productive</option>
                  <option value="Energetic">🔥 Energetic</option>
                </select>
              </div>
            </div>
          </section>
        )}
      </div>

      {/* History Grid (Saved entries listing, enabling full CRUD) */}
      {!isFocusMode && (
        <div className="mt-10 pt-8 border-t border-[#e8e2d9]">
          <h3 className="font-display text-xl font-bold text-[#1a1c1a] mb-4">
            Saved Diaries List ({diaries.length})
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            {diaries.map((entry) => (
              <div
                key={entry.id}
                onClick={() => onSelectEntry(entry.id)}
                className={`p-4 rounded-xl border cursor-pointer transition-all duration-200 ${
                  activeEntryId === entry.id
                    ? "bg-[#e8e2d9]/40 border-[#12423f] ring-1 ring-[#12423f]"
                    : "bg-white border-[#e8e2d9] hover:border-[#12423f] hover:bg-[#faf9f6]"
                }`}
              >
                <h4 className="text-sm font-bold text-[#1a1c1a] truncate">{entry.title}</h4>
                <p className="text-xs text-[#707977] line-clamp-2 mt-1.5 leading-relaxed">
                  {entry.content || "No content provided yet."}
                </p>
                <div className="flex justify-between items-center mt-3 pt-2.5 border-t border-[#efeeeb]">
                  <span className="text-[10px] uppercase font-bold text-[#12423f] tracking-wide">
                    {entry.category}
                  </span>
                  <span className="text-[9px] text-[#707977]">
                    {new Date(entry.createdAt).toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                    })}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
