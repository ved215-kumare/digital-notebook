import { LayoutDashboard, BookOpen, Target, FileText, Calendar, Settings, HelpCircle, Plus, LogOut, User } from "lucide-react";
import { TabType } from "../types";

interface SidebarProps {
  currentTab: TabType;
  onTabChange: (tab: TabType) => void;
  user: { name: string; email: string } | null;
  onLogout: () => void;
  onNewEntryClick: () => void;
  dbType: string;
  onOpenSettings: () => void;
  onOpenHelp: () => void;
  onOpenProfile: () => void;
  isOpen: boolean;
}

export default function Sidebar({
  currentTab,
  onTabChange,
  user,
  onLogout,
  onNewEntryClick,
  dbType,
  onOpenSettings,
  onOpenHelp,
  onOpenProfile,
  isOpen,
}: SidebarProps) {
  const navItems = [
    { id: "dashboard" as TabType, label: "Dashboard", icon: LayoutDashboard },
    { id: "diaries" as TabType, label: "My Diaries", icon: BookOpen },
    { id: "goals" as TabType, label: "Goals", icon: Target },
    { id: "notes" as TabType, label: "Notes", icon: FileText },
    { id: "day-manager" as TabType, label: "Day Manager", icon: Calendar },
  ];

  const firstName = user?.name ? user.name.split(" ")[0] : "Julian";

  return (
    <aside className={`w-60 md:w-64 bg-[#f4f3f1] dark:bg-[#1a1c1c] border-r border-[#e8e2d9] dark:border-[#2d3130] h-screen flex flex-col justify-between py-8 px-4 fixed top-0 select-none z-30 transition-all duration-300 ease-in-out ${isOpen ? "left-0" : "-left-60 md:-left-64"}`}>
      <div>
        {/* Brand name */}
        <div className="mb-10 px-2">
          <h1 className="font-display text-2xl font-bold text-[#12423f] dark:text-[#a3d9cf] leading-none">
            {firstName}'s Notebook
          </h1>
          <span className="text-[10px] uppercase tracking-wider text-[#404847] dark:text-[#c4c7c5] bg-[#e8e2d9] dark:bg-[#2d3130] px-2 py-0.5 rounded-full mt-1.5 inline-block font-semibold">
            {dbType === "local" ? "Local Workspace" : `${dbType} Cloud`}
          </span>
        </div>

        {/* Navigation links */}
        <nav className="space-y-1.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onTabChange(item.id)}
                className={`w-full flex items-center gap-3.5 px-4 py-2.5 rounded-lg text-sm font-medium transition-all cursor-pointer ${
                  isActive
                    ? "bg-[#e8e2d9] dark:bg-[#2d3130] text-[#12423f] dark:text-[#a3d9cf] border-l-4 border-[#12423f] dark:border-[#a3d9cf] font-bold"
                    : "text-[#404847] dark:text-[#c4c7c5] hover:bg-[#efeeeb] dark:hover:bg-[#262928] hover:text-[#12423f] dark:hover:text-[#a3d9cf]"
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? "text-[#12423f] dark:text-[#a3d9cf]" : "text-[#707977] dark:text-[#8e918f]"}`} />
                {item.label}
              </button>
            );
          })}
        </nav>
      </div>

      <div>
        {/* New Entry Action */}
        <button
          onClick={onNewEntryClick}
          className="w-full bg-[#12423f] text-white py-2.5 px-4 rounded-lg text-xs font-semibold flex items-center justify-center gap-2 mb-6 hover:bg-opacity-90 active:scale-95 transition-all cursor-pointer shadow-sm"
        >
          <Plus className="w-4 h-4" />
          Create New Entry
        </button>

        {/* Bottom items */}
        <div className="space-y-1 pt-4 border-t border-[#e8e2d9] dark:border-[#2d3130]">
          <button
            onClick={onOpenSettings}
            className="w-full flex items-center gap-3.5 px-4 py-1.5 rounded-lg text-xs font-medium text-[#404847] dark:text-[#c4c7c5] hover:bg-[#efeeeb] dark:hover:bg-[#262928] hover:text-[#12423f] dark:hover:text-[#a3d9cf] text-left cursor-pointer"
          >
            <Settings className="w-3.5 h-3.5 text-[#707977] dark:text-[#8e918f]" />
            Settings
          </button>
          <button
            onClick={onOpenHelp}
            className="w-full flex items-center gap-3.5 px-4 py-1.5 rounded-lg text-xs font-medium text-[#404847] dark:text-[#c4c7c5] hover:bg-[#efeeeb] dark:hover:bg-[#262928] hover:text-[#12423f] dark:hover:text-[#a3d9cf] text-left cursor-pointer"
          >
            <HelpCircle className="w-3.5 h-3.5 text-[#707977] dark:text-[#8e918f]" />
            Help & Guidelines
          </button>

          {/* Logged in User Profile Card */}
          <div
            onClick={onOpenProfile}
            title="View Profile"
            className="mt-4 p-2 bg-[#efeeeb] dark:bg-[#262928] rounded-lg flex items-center justify-between gap-2 border border-[#e8e2d9] dark:border-[#2d3130] cursor-pointer hover:bg-[#e8e2d9] dark:hover:bg-[#2d3130] transition-colors"
          >
            <div className="flex items-center gap-2 truncate">
              <div className="w-7 h-7 rounded-full bg-[#12423f] text-white flex items-center justify-center text-xs font-bold shrink-0">
                {(user?.name || "J")[0].toUpperCase()}
              </div>
              <div className="truncate">
                <p className="text-[11px] font-semibold text-[#12423f] dark:text-[#a3d9cf] truncate leading-tight">
                  {user?.name || "Julian"}
                </p>
                <p className="text-[9px] text-[#707977] dark:text-[#8e918f] truncate">
                  {user?.email || "Guest Account"}
                </p>
              </div>
            </div>
            <button
              onClick={(e) => {
                e.stopPropagation();
                onLogout();
              }}
              title="Sign Out"
              className="p-1.5 rounded text-[#707977] hover:text-[#ba1a1a] hover:bg-[#faf9f6] dark:hover:bg-[#1a1c1c] transition-colors cursor-pointer shrink-0"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
}
