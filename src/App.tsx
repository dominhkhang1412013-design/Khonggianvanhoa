/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Landmark, ArrowLeft, Star, Heart, Calendar } from "lucide-react";
import HomeView from "./components/HomeView";
import UserLogin from "./components/UserLogin";
import AdminLogin from "./components/AdminLogin";
import UserDashboard from "./components/UserDashboard";
import AdminDashboard from "./components/AdminDashboard";
import { User } from "./types";

type ViewState = "home" | "user-login" | "user-dashboard" | "admin-login" | "admin-dashboard";

export default function App() {
  const [view, setView] = useState<ViewState>("home");
  const [currentUser, setCurrentUser] = useState<User | null>(null);

  // Today dates formatting for the panel
  const getTodayDateString = () => {
    const today = new Date();
    const days = ["Chủ nhật", "Thứ hai", "Thứ ba", "Thứ tư", "Thứ năm", "Thứ sáu", "Thứ bảy"];
    const day = days[today.getDay()];
    const date = today.getDate().toString().padStart(2, '0');
    const month = (today.getMonth() + 1).toString().padStart(2, '0');
    const year = today.getFullYear();
    return `${day}, ngày ${date} tháng ${month} năm ${year}`;
  };

  return (
    <div className="min-h-screen bg-[#FFFBF0] text-[#4A4A4A] flex flex-col font-sans select-none antialiased">
      {/* Primary Cultural Header with Professional Polish Border */}
      <header className="bg-red-700 text-white shadow-lg relative py-4 px-6 md:px-8 overflow-hidden border-b-4 border-yellow-400 h-20 flex items-center">
        <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#fff_1.2px,transparent_1.2px)] [background-size:24px_24px] pointer-events-none"></div>
        
        <div className="max-w-7xl mx-auto w-full flex items-center justify-between gap-4 relative z-10">
          <div className="flex items-center gap-3">
            <div>
              <h1 className="text-lg md:text-xl font-bold tracking-tight text-white drop-shadow-sm font-sans uppercase">
                KHÔNG GIAN VĂN HÓA HỒ CHÍ MINH
              </h1>
            </div>
          </div>
        </div>
      </header>

      {/* Navigation Sub-bar with state Back capability */}
      {view !== "home" && view !== "user-dashboard" && view !== "admin-dashboard" && (
        <div className="bg-white/90 border-b border-red-100 py-3 px-4 shadow-xs backdrop-blur-md">
          <div className="max-w-7xl mx-auto">
            <button
              onClick={() => {
                setView("home");
              }}
              id="btn-global-nav-back"
              className="inline-flex items-center gap-2 text-red-700 font-bold text-sm hover:text-red-800 transition cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" /> Quay lại chọn tư cách
            </button>
          </div>
        </div>
      )}

      {/* Main Core View Area */}
      <main className="flex-grow">
        <AnimatePresence mode="wait">
          <motion.div
            key={view}
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            transition={{ duration: 0.3, ease: "easeInOut" }}
          >
            {/* VIEW 1: ROLE SELECTION */}
            {view === "home" && (
              <HomeView
                onSelectRole={(role) => {
                  if (role === "user") setView("user-login");
                  else setView("admin-login");
                }}
              />
            )}

            {/* VIEW 2: USER LOGIN MODULE */}
            {view === "user-login" && (
              <UserLogin
                onBack={() => setView("home")}
                onLoginSuccess={(userData) => {
                  setCurrentUser(userData);
                  setView("user-dashboard");
                }}
              />
            )}

            {/* VIEW 3: USER CENTRAL PORTAL */}
            {view === "user-dashboard" && currentUser && (
              <UserDashboard
                user={currentUser}
                onLogout={() => {
                  setCurrentUser(null);
                  setView("home");
                }}
              />
            )}

            {/* VIEW 4: ADMIN PASSWORD GATE */}
            {view === "admin-login" && (
              <AdminLogin
                onBack={() => setView("home")}
                onLoginSuccess={() => setView("admin-dashboard")}
              />
            )}

            {/* VIEW 5: ADMIN MASTER DASHBOARD */}
            {view === "admin-dashboard" && (
              <AdminDashboard
                onLogout={() => setView("home")}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Cultural Heritage Aesthetic Footer with Professional Polish Status Bar */}
      <footer className="bg-white border-t border-neutral-200 text-neutral-450 py-5 px-6 md:px-8 mt-12">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4 text-xs">
          <div className="flex flex-wrap items-center gap-3 italic text-neutral-550 font-medium">
            <span>Lan tỏa tri thức tư tưởng Hồ Chí Minh</span>
            <span>•</span>
            <span className="text-[10px] bg-red-50 text-red-700 px-2.5 py-0.5 rounded-full font-bold">Phiên bản 2.1.0</span>
          </div>

          <div className="flex items-center gap-2 text-neutral-500 font-sans">
            <span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></span>
            <span>Hệ thống đang trực tuyến và an toàn</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
