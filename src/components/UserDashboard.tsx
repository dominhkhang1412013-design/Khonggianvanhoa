/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  Video, Book, FileText, Trophy, HelpCircle, Download, ExternalLink, 
  User as UserIcon, LogOut, Award, RefreshCw, Star, Info
} from "lucide-react";
import { User, UploadedFile, Contest } from "../types";
import ContestQuiz from "./ContestQuiz";

interface UserDashboardProps {
  user: User;
  onLogout: () => void;
}

export default function UserDashboard({ user: initialUser, onLogout }: UserDashboardProps) {
  const [user, setUser] = useState<User>(initialUser);
  const [activeTab, setActiveTab] = useState<"video" | "book" | "story" | "contest" | "leaderboard">("video");
  const [files, setFiles] = useState<UploadedFile[]>([]);
  const [contests, setContests] = useState<Contest[]>([]);
  const [leaderboard, setLeaderboard] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeQuiz, setActiveQuiz] = useState<Contest | null>(null);

  // Load public information
  const fetchPublicData = async () => {
    try {
      const response = await fetch("/api/public-data");
      if (response.ok) {
        const data = await response.json();
        setFiles(data.files || []);
        setContests(data.contests || []);
        setLeaderboard(data.users || []);

        // Refresh currently logged-in user details to sync coins or completed contests
        const currentRefreshed = data.users.find((u: User) => u.id === user.id);
        if (currentRefreshed) {
          setUser(currentRefreshed);
        }
      }
    } catch (error) {
      console.error("Failed to load user portal data:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPublicData();
  }, [user.id]);

  // Handle quiz completed callback
  const handleQuizFinish = (correct: number, incorrect: number, coins: number) => {
    setActiveQuiz(null);
    fetchPublicData(); // Reload ranks and score updates
  };

  // Filter materials based on current active tab
  const getFilteredFiles = () => {
    if (activeTab === "video") return files.filter((f) => f.category === "video");
    if (activeTab === "book") return files.filter((f) => f.category === "book");
    if (activeTab === "story") return files.filter((f) => f.category === "story");
    return [];
  };

  // Helper to format file size in mb/kb
  const formatSize = (bytes: number) => {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const dm = 2;
    const sizes = ["Bytes", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + " " + sizes[i];
  };

  if (activeQuiz) {
    return (
      <ContestQuiz
        contest={activeQuiz}
        userId={user.id}
        onCancel={() => setActiveQuiz(null)}
        onFinish={handleQuizFinish}
      />
    );
  }

  const categoryFiles = getFilteredFiles();
  const openContests = contests.filter((c) => c.status === "active");

  return (
    <div className="max-w-7xl mx-auto px-4 py-6">
      {/* Polished Welcome Banner following Professional Polish layout */}
      <div className="bg-gradient-to-r from-red-700 to-orange-500 rounded-3xl p-8 text-white relative overflow-hidden shadow-xl mb-8">
        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div>
            <span className="bg-white/10 text-yellow-300 font-black text-[10px] uppercase tracking-wider px-2.5 py-1 rounded-full border border-white/20 select-none">
              CỔNG NGƯỜI DÙNG CHÍNH THỨC
            </span>
            <h2 className="text-3xl font-bold mt-2 mb-1">Chào mừng, {user.fullName}!</h2>
            <p className="text-white/80 max-w-lg text-sm">
              Nơi lưu giữ và lan tỏa những giá trị tư tưởng, đạo đức, phong cách Hồ Chí Minh qua kho tàng tri thức số.
            </p>
          </div>

          <div className="flex items-center gap-4 self-stretch md:self-auto flex-wrap sm:flex-nowrap">
            <div className="bg-white/10 px-4 py-3 rounded-2xl flex items-center gap-4 backdrop-blur-xs border border-white/20 flex-grow justify-center sm:justify-start">
              <div>
                <span className="block text-[10px] text-yellow-200 uppercase tracking-widest font-bold">TÀI KHOẢN</span>
                <span className="text-xs font-semibold text-white">@{user.username}</span>
              </div>
              <div className="w-px h-8 bg-white/20"></div>
              <div>
                <span className="block text-[10px] text-yellow-250 uppercase tracking-widest font-bold">TÍCH LŨY</span>
                <div className="flex items-center gap-1">
                  <span className="text-yellow-400 font-bold text-lg font-mono">{user.goldCoins}</span>
                  <span className="text-xs text-yellow-200">Xu</span>
                </div>
              </div>
            </div>

            <button
              onClick={onLogout}
              id="btn-user-logout"
              className="bg-yellow-400 text-red-800 px-5 py-3.5 rounded-2xl font-black text-xs hover:bg-yellow-300 transition-colors shadow-sm cursor-pointer whitespace-nowrap self-stretch md:self-auto text-center font-sans"
            >
              ĐĂNG XUẤT
            </button>
          </div>
        </div>
        {/* Decorative ambient elements */}
        <div className="absolute -right-10 -bottom-10 opacity-10 pointer-events-none">
          <svg width="240" height="240" viewBox="0 0 100 100">
            <circle cx="50" cy="50" r="45" stroke="currentColor" strokeWidth="2" fill="none" />
          </svg>
        </div>
      </div>

      {/* Main Tabs Navigation Rail */}
      <div className="flex flex-wrap gap-2.5 mb-8 border-b border-neutral-200 pb-4">
        {(
          [
            { id: "video", label: "Video tư liệu", icon: Video, color: "text-red-600 bg-red-50 hover:bg-red-100" },
            { id: "book", label: "Kho Sách", icon: Book, color: "text-red-600 bg-red-50 hover:bg-red-100" },
            { id: "story", label: "Truyện", icon: FileText, color: "text-red-600 bg-red-50 hover:bg-red-100" },
            { id: "contest", label: "Cuộc thi trắc nghiệm", icon: HelpCircle, color: "text-red-600 bg-red-50 hover:bg-red-100" },
            { id: "leaderboard", label: "Bảng xếp hạng", icon: Trophy, color: "text-amber-600 bg-amber-50 hover:bg-amber-100" },
          ] as const
        ).map((tab) => {
          const isActive = activeTab === tab.id;
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              id={`tab-user-${tab.id}`}
              className={`flex items-center gap-2 px-5 py-3 rounded-2xl text-sm font-bold transition duration-200 cursor-pointer border ${
                isActive
                  ? "bg-red-50 text-red-750 border-red-200 border-l-4 border-l-red-750 shadow-xs font-black"
                  : "bg-white text-neutral-600 border-neutral-250 hover:border-red-300"
              }`}
            >
              <Icon className="w-4 h-4 flex-shrink-0" />
              {tab.label}
            </button>
          );
        })}

        <button
          onClick={fetchPublicData}
          id="btn-user-refresh"
          className="ml-auto bg-white border border-neutral-200 hover:border-red-300 text-neutral-600 p-2.5 rounded-2xl transition cursor-pointer"
          title="Tải lại dữ liệu"
        >
          <RefreshCw className="w-5 h-5" />
        </button>
      </div>

      {/* Primary Dashboard Area */}
      {loading ? (
        <div className="text-center py-20 text-neutral-500 font-sans">Đang tải tài liệu...</div>
      ) : (
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
            className="min-h-[40vh]"
          >
            {/* FILE CATEGORIES (Video, Sách, Truyện) */}
            {["video", "book", "story"].includes(activeTab) && (
              <div>
                {categoryFiles.length === 0 ? (
                  <div className="text-center py-24 bg-white border border-dashed border-neutral-200 rounded-3xl">
                    <p className="text-neutral-400 font-bold text-sm">Không có nội dung hiển thị.</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                    {categoryFiles.map((file) => (
                      <motion.div
                        key={file.id}
                        whileHover={{ y: -4 }}
                        transition={{ duration: 0.2 }}
                        className="bg-white border border-gray-150 rounded-3xl p-6 shadow-xs hover:shadow-md transition flex flex-col items-center text-center h-[300px] w-full relative group overflow-hidden"
                      >
                        {/* Upper glow accent banner */}
                        <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-red-700 to-yellow-500"></div>

                        {/* Interactive thumbnail icon visually representing resources */}
                        <div className="w-16 h-16 rounded-full flex items-center justify-center mb-4 mt-2 font-sans bg-red-50 text-red-750">
                          {activeTab === "video" && <Video className="w-8 h-8" />}
                          {activeTab === "book" && <Book className="w-8 h-8" />}
                          {activeTab === "story" && <FileText className="w-8 h-8" />}
                        </div>

                        {/* Content text */}
                        <div className="flex-grow w-full">
                          <h3 className="font-bold text-neutral-800 text-sm line-clamp-2 px-1 mb-1" title={file.fileName}>
                            {file.fileName}
                          </h3>
                          <span className="inline-block text-[11px] font-bold text-neutral-400 bg-neutral-100 rounded-full px-2.5 py-0.5 mt-1 font-mono">
                            {formatSize(file.fileSize)}
                          </span>
                        </div>

                        {/* Upload stamp */}
                        <div className="text-[10px] text-neutral-400 mt-2 font-sans">
                          Tải lên: {new Date(file.uploadTime).toLocaleDateString("vi-VN")}
                        </div>

                        {/* Direct Download path button link */}
                        <a
                          href={file.filePath}
                          download={file.fileName}
                          id={`download-file-${file.id}`}
                          className="w-full mt-4 bg-red-50 text-red-750 border border-red-100/50 font-extrabold py-2.5 px-4 rounded-2xl text-xs hover:bg-red-700 hover:text-white hover:border-red-700 transition flex items-center justify-center gap-2 cursor-pointer shadow-xs"
                        >
                          <Download className="w-3.5 h-3.5" /> Xem / Tải về
                        </a>
                      </motion.div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* CONTEST CATEGORY */}
            {activeTab === "contest" && (
              <div>
                {openContests.length === 0 ? (
                  <div className="text-center py-24 bg-white border border-dashed border-neutral-200 rounded-3xl">
                    <p className="text-neutral-400 font-bold text-sm">Không có nội dung hiển thị.</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {openContests.map((contest) => {
                      const hasCompleted = user.completedContests.includes(contest.id);
                      return (
                        <div
                          key={contest.id}
                          className="bg-white border border-red-100 rounded-3xl shadow-sm hover:shadow-md p-6 relative overflow-hidden flex flex-col justify-between"
                        >
                          <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-red-600 to-amber-500"></div>

                          <div className="mb-6">
                            <div className="flex items-center gap-2 mb-2">
                              <span className="bg-emerald-50 text-emerald-700 font-black text-[10px] tracking-wider uppercase px-2.5 py-1 rounded-full border border-emerald-150">
                                Đang diễn ra
                              </span>
                              <span className="text-neutral-400 font-mono text-[11px] font-bold">
                                {contest.questions.length} câu hỏi
                              </span>
                            </div>

                            <h3 className="text-xl font-bold text-neutral-800 mb-2 truncate">
                              {contest.title}
                            </h3>
                            <p className="text-neutral-500 text-sm/relaxed line-clamp-3">
                              {contest.description || "Hãy kiểm tra kiến thức bổ ích của bạn thông qua cuộc thi đố vui tìm hiểu văn hóa lịch sử, trắc nghiệm nhanh 20 giây mỗi câu hỏi."}
                            </p>
                          </div>

                          {/* Participate action triggers Quiz element */}
                          <div className="mt-4 pt-4 border-t border-neutral-100 flex items-center justify-between">
                            {hasCompleted ? (
                              <div className="text-emerald-600 font-bold text-sm flex items-center gap-1.5">
                                <Award className="w-4 h-4 fill-emerald-100" /> Đã hoàn thành cuộc thi này
                              </div>
                            ) : (
                              <div className="text-amber-600 font-bold text-xs flex items-center gap-1 bg-amber-50 px-2.5 py-1 rounded-full font-mono">
                                <Info className="w-3.5 h-3.5" /> 20s/câu • ±1 xu vàng
                              </div>
                            )}

                            <button
                              disabled={hasCompleted}
                              onClick={() => setActiveQuiz(contest)}
                              id={`btn-participate-contest-${contest.id}`}
                              className={`font-black py-2.5 px-6 rounded-xl text-sm transition cursor-pointer ${
                                hasCompleted
                                  ? "bg-neutral-100 text-neutral-400 cursor-not-allowed border border-neutral-200"
                                  : "bg-red-600 text-white hover:bg-red-700 shadow-md shadow-red-100"
                              }`}
                            >
                              Tham gia
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* LEADERBOARD STANDINGS */}
            {activeTab === "leaderboard" && (
              <div className="bg-white border border-amber-100 rounded-3xl p-6 md:p-8 shadow-sm max-w-3xl mx-auto">
                <div className="text-center mb-8">
                  <span className="bg-amber-100 text-amber-800 font-black text-xs px-3 py-1 rounded-full uppercase tracking-widest font-mono">
                    Danh Sách Học Tập Tích Cực
                  </span>
                  <h2 className="text-2xl font-black text-neutral-800 mt-2 font-sans">
                    Bảng Xếp Hạng Xu Vàng
                  </h2>
                  <p className="text-sm text-neutral-500 mt-1">Cổ vũ tinh thần tích lũy phần thưởng trong học tập câu hỏi</p>
                </div>

                {leaderboard.length === 0 ? (
                  <div className="text-center py-12 text-neutral-400 font-bold text-sm">
                    Chưa có tài khoản người dùng đăng ký.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {leaderboard
                      .sort((a, b) => b.goldCoins - a.goldCoins)
                      .map((userItem, idx) => {
                        const isTop1 = idx === 0;
                        const isTop2 = idx === 1;
                        const isTop3 = idx === 2;
                        const isCurrentUser = userItem.id === user.id;

                        return (
                          <div
                            key={userItem.id}
                            className={`flex items-center justify-between p-4 rounded-2xl border transition ${
                              isCurrentUser
                                ? "bg-red-50 border-red-200 shadow-sm shadow-red-50"
                                : "bg-neutral-50 border-neutral-200/60"
                            }`}
                          >
                            <div className="flex items-center gap-4">
                              {/* Ranking number/badge */}
                              <div className="w-10 h-10 flex-shrink-0 flex items-center justify-center rounded-full font-bold">
                                {isTop1 ? (
                                  <span className="w-9 h-9 bg-amber-400 text-neutral-900 rounded-full flex items-center justify-center font-black relative shadow-sm">
                                    1
                                  </span>
                                ) : isTop2 ? (
                                  <span className="w-9 h-9 bg-slate-300 text-slate-800 rounded-full flex items-center justify-center font-black">
                                    2
                                  </span>
                                ) : isTop3 ? (
                                  <span className="w-9 h-9 bg-orange-300 text-orange-950 rounded-full flex items-center justify-center font-black">
                                    3
                                  </span>
                                ) : (
                                  <span className="text-neutral-500 font-black font-sans">{idx + 1}</span>
                                )}
                              </div>

                              <div>
                                <span className="font-bold text-neutral-800 block text-sm sm:text-base">
                                  {userItem.fullName}
                                  {isCurrentUser && (
                                    <span className="ml-2 bg-red-100 text-red-800 font-extrabold text-[10px] uppercase px-2 py-0.5 rounded-md font-sans">
                                      Bạn
                                    </span>
                                  )}
                                </span>
                                <span className="text-xs text-neutral-400 uppercase font-bold tracking-wider font-sans">
                                  @{userItem.username}
                                </span>
                              </div>
                            </div>

                            {/* Reward Coins available */}
                            <div className="flex items-center gap-1.5 bg-white border border-neutral-250 py-1 px-3.5 rounded-full shadow-sm">
                              <Star className={`w-4 h-4 ${userItem.goldCoins >= 0 ? 'text-amber-500 fill-amber-500' : 'text-neutral-400'}`} />
                              <span className="font-mono text-sm sm:text-base font-black text-neutral-800">
                                {userItem.goldCoins} <span className="text-xs font-bold font-sans">xu</span>
                              </span>
                            </div>
                          </div>
                        );
                      })}
                  </div>
                )}
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      )}
    </div>
  );
}
