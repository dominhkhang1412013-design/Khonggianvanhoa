/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  FilePlus2, HelpCircle, Shield, Users2, LogOut, Upload, FileText, 
  Trash2, Plus, Check, Play, BookOpen, AlertCircle, Video, ListMusic,
  CheckCircle, ArrowRight, UserPlus2, Eye, EyeOff, BarChart3, AlertTriangle, FileSpreadsheet
} from "lucide-react";
import { User, UploadedFile, Contest, Question, ContestReport } from "../types";

interface AdminDashboardProps {
  onLogout: () => void;
}

export default function AdminDashboard({ onLogout }: AdminDashboardProps) {
  const [activeTab, setActiveTab] = useState<"upload" | "create-contest" | "manage-contest" | "manage-users">("upload");
  const [files, setFiles] = useState<UploadedFile[]>([]);
  const [contests, setContests] = useState<Contest[]>([]);
  const [reports, setReports] = useState<ContestReport[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);

  // Deletion Confirm Dialog States
  const [deleteConfirm, setDeleteConfirm] = useState<{
    type: "file" | "contest" | "user";
    id: string;
    name: string;
  } | null>(null);

  // Upload States
  const [uploadCategory, setUploadCategory] = useState<"video" | "book" | "story" | "">("");
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploadProgress, setUploadProgress] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Create Contest States
  const [contestStep, setContestStep] = useState<1 | 2>(1);
  const [contestTitle, setContestTitle] = useState("Cuộc thi trả lời câu hỏi");
  const [contestDesc, setContestDesc] = useState("");
  const [draftQuestions, setDraftQuestions] = useState<Question[]>([]);

  // Draft Question Form
  const [qText, setQText] = useState("");
  const [qOptA, setQOptA] = useState("");
  const [qOptB, setQOptB] = useState("");
  const [qOptC, setQOptC] = useState("");
  const [qOptD, setQOptD] = useState("");
  const [qCorrect, setQCorrect] = useState<'A' | 'B' | 'C' | 'D'>("A");
  const [contestError, setContestError] = useState<string | null>(null);

  // Create User States
  const [newFullName, setNewFullName] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [userError, setUserError] = useState<string | null>(null);
  const [showUsersPassword, setShowUsersPassword] = useState<Record<string, boolean>>({});

  // Fetch admin database states
  const fetchDbState = async () => {
    try {
      // Get general public data
      const pubRes = await fetch("/api/public-data");
      if (pubRes.ok) {
        const pubData = await pubRes.json();
        setFiles(pubData.files || []);
        setContests(pubData.contests || []);
        setReports(pubData.reports || []);
      }

      // Get authenticated user directory
      const userRes = await fetch("/api/admin/users");
      if (userRes.ok) {
        const userData = await userRes.json();
        setUsers(userData || []);
      }
    } catch (error) {
      console.error("Failed to load backend administration data:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDbState();
  }, []);

  // Format bytes helper
  const formatSize = (bytes: number) => {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const dm = 2;
    const sizes = ["Bytes", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + " " + sizes[i];
  };

  /* -------------------------------------------------------------
     UPLOAD MANAGERS
     ------------------------------------------------------------- */
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const selected = e.target.files[0];
      // File constraint checks maximum: 100MB
      const maxSize = 100 * 1024 * 1024; // 100MB
      if (selected.size > maxSize) {
        setUploadError("Bạn không thể chọn tệp này! Dung lượng vượt quá kích thước cho phép tối đa là 100 MB.");
        setUploadFile(null);
        if (fileInputRef.current) fileInputRef.current.value = "";
      } else {
        setUploadFile(selected);
        setUploadError(null);
      }
    }
  };

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadCategory) {
      setUploadError("Vui lòng lựa chọn hạng mục cần thêm tài liệu.");
      return;
    }
    if (!uploadFile) {
      setUploadError("Vui lòng kéo thả hoặc nhấn chọn tệp tin cần tải lên.");
      return;
    }

    setUploadProgress(true);
    setUploadError(null);

    const formData = new FormData();
    formData.append("file", uploadFile);
    formData.append("category", uploadCategory);

    try {
      const response = await fetch("/api/admin/upload", {
        method: "POST",
        body: formData,
      });

      const data = await response.json();
      if (!response.ok) {
        setUploadError(data.error || "Gặp lỗi trong quá trình tải tài liệu lên.");
      } else {
        // Success
        setUploadFile(null);
        if (fileInputRef.current) fileInputRef.current.value = "";
        fetchDbState();
      }
    } catch (err) {
      console.error(err);
      setUploadError("Không thể hoàn tất kết nối tới máy chủ.");
    } finally {
      setUploadProgress(false);
    }
  };

  const triggerDeleteFile = async (id: string, name: string) => {
    setDeleteConfirm({ type: "file", id, name });
  };

  const confirmDeleteFile = async (id: string) => {
    try {
      const response = await fetch(`/api/admin/files/${id}`, {
        method: "DELETE",
      });
      if (response.ok) {
        fetchDbState();
      }
    } catch (error) {
      console.error("Failed to delete file:", error);
    } finally {
      setDeleteConfirm(null);
    }
  };

  /* -------------------------------------------------------------
     CONTEST BUILDERS
     ------------------------------------------------------------- */
  const handleAddQuestion = () => {
    if (!qText.trim() || !qOptA.trim() || !qOptB.trim() || !qOptC.trim() || !qOptD.trim()) {
      setContestError("Vui lòng điền nội dung câu hỏi và cả 4 phương án trả lời.");
      return;
    }

    const newQ: Question = {
      id: `q-draft-${Date.now()}-${Math.round(Math.random() * 1000)}`,
      questionText: qText.trim(),
      optionA: qOptA.trim(),
      optionB: qOptB.trim(),
      optionC: qOptC.trim(),
      optionD: qOptD.trim(),
      correctOption: qCorrect,
    };

    setDraftQuestions([...draftQuestions, newQ]);
    
    // Clear question input fields for next question
    setQText("");
    setQOptA("");
    setQOptB("");
    setQOptC("");
    setQOptD("");
    setQCorrect("A");
    setContestError(null);
  };

  const handlePublishContest = async () => {
    if (draftQuestions.length === 0) {
      setContestError("Vui lòng khởi tạo ít nhất 1 câu hỏi cho cuộc thi.");
      return;
    }

    try {
      const response = await fetch("/api/admin/contests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: contestTitle.trim() || "Cuộc thi trả lời câu hỏi",
          description: contestDesc.trim(),
          questions: draftQuestions,
        }),
      });

      if (response.ok) {
        // Clear all states
        setContestStep(1);
        setContestTitle("Cuộc thi trả lời câu hỏi");
        setContestDesc("");
        setDraftQuestions([]);
        fetchDbState();
        setActiveTab("manage-contest"); // Redirect to manage
      } else {
        const data = await response.json();
        setContestError(data.error || "Không thể khởi tạo cuộc thi.");
      }
    } catch (err) {
      console.error(err);
      setContestError("Lỗi kết nối máy chủ khi công bố cuộc thi.");
    }
  };

  const triggerEndContest = async (id: string, title: string) => {
    // End contest has no delete warning dialog, but simple verification dialog is amazing here!
    if (confirm(`Bạn có chắc chắn muốn KẾT THÚC cuộc thi “${title}”? \n\nHành động này sẽ KHÓA cuộc thi lại, tổng hợp kết quả của những người đã tham gia, và đặt lại xu vàng của họ về 0.`)) {
      try {
        const response = await fetch(`/api/admin/contests/${id}/end`, {
          method: "POST",
        });
        if (response.ok) {
          fetchDbState();
        }
      } catch (err) {
        console.error("Failed to end contest:", err);
      }
    }
  };

  const triggerDeleteContest = (id: string, name: string) => {
    setDeleteConfirm({ type: "contest", id, name });
  };

  const confirmDeleteContest = async (id: string) => {
    try {
      const response = await fetch(`/api/admin/contests/${id}`, {
        method: "DELETE",
      });
      if (response.ok) {
        fetchDbState();
      }
    } catch (error) {
      console.error("Failed to delete contest:", error);
    } finally {
      setDeleteConfirm(null);
    }
  };

  /* -------------------------------------------------------------
     USER ACCOUNT MANAGERS
     ------------------------------------------------------------- */
  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFullName.trim() || !newPassword.trim()) {
      setUserError("Vui lòng nhập họ tên đầy đủ và mật khẩu kích hoạt.");
      return;
    }

    try {
      const response = await fetch("/api/admin/users/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: newFullName.trim(),
          password: newPassword.trim(),
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        setUserError(data.error || "Gặp sự cố khi khởi tạo tài khoản.");
      } else {
        setNewFullName("");
        setNewPassword("");
        setUserError(null);
        fetchDbState();
      }
    } catch (err) {
      console.error(err);
      setUserError("Không thể gửi yêu cầu tạo tài khoản.");
    }
  };

  const triggerDeleteUser = (id: string, name: string) => {
    setDeleteConfirm({ type: "user", id, name });
  };

  const confirmDeleteUser = async (id: string) => {
    try {
      const response = await fetch(`/api/admin/users/${id}`, {
        method: "DELETE",
      });
      if (response.ok) {
        fetchDbState();
      }
    } catch (error) {
      console.error("Failed to delete user account:", error);
    } finally {
      setDeleteConfirm(null);
    }
  };

  // Toggle reveal passwords
  const toggleRevealPassword = (id: string) => {
    setShowUsersPassword((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-6">
      {/* Admin Panel Header Banner - Red-705/Yellow-405 Professional Polish styling */}
      <div className="bg-gradient-to-r from-red-700 to-orange-500 text-white rounded-3xl p-8 relative overflow-hidden shadow-xl mb-8">
        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div>
            <span className="bg-white/10 text-yellow-300 font-extrabold text-[10px] uppercase tracking-wider px-2.5 py-1 rounded-full border border-white/20 select-none">
              HỆ THỐNG QUẢN TRỊ VIÊN
            </span>
            <h2 className="text-3xl font-bold mt-2 mb-1">Bảo Tàng Văn Hóa Hồ Chí Minh</h2>
            <p className="text-white/85 max-w-lg text-xs leading-relaxed">
              Bảng kiểm soát nội dung và tổ chức cơ sở dữ liệu học tập lịch sử. Cập nhật tư liệu mới hoặc mở đề thi trắc nghiệm.
            </p>
          </div>

          <button
            onClick={onLogout}
            id="btn-admin-logout"
            className="bg-yellow-400 text-red-850 px-5 py-3.5 rounded-2xl font-black text-xs hover:bg-yellow-300 transition-colors shadow-sm cursor-pointer whitespace-nowrap text-center font-sans"
          >
            THOÁT QUẢN TRỊ
          </button>
        </div>
        {/* Decorative background element */}
        <div className="absolute -right-10 -bottom-10 opacity-10 pointer-events-none">
          <svg width="240" height="240" viewBox="0 0 100 100">
            <rect x="20" y="20" width="60" height="60" rx="10" stroke="currentColor" strokeWidth="2" fill="none" transform="rotate(45 50 50)" />
          </svg>
        </div>
      </div>

      {/* Navigation Sub-Menu Rail */}
      <div className="flex flex-wrap gap-2.5 mb-8 border-b border-neutral-200 pb-4">
        {(
          [
            { id: "upload", label: "Thêm tài liệu", icon: Upload },
            { id: "create-contest", label: "Tạo cuộc thi", icon: FilePlus2 },
            { id: "manage-contest", label: "Quản lý cuộc thi", icon: HelpCircle },
            { id: "manage-users", label: "Quản lý tài khoản", icon: Users2 },
          ] as const
        ).map((tab) => {
          const isActive = activeTab === tab.id;
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              id={`tab-admin-${tab.id}`}
              className={`flex items-center gap-2 px-5 py-3 rounded-2xl text-sm font-bold transition duration-200 cursor-pointer border ${
                isActive
                  ? "bg-red-50 text-red-750 border-red-200 border-l-4 border-l-red-750 shadow-xs font-black"
                  : "bg-white text-neutral-600 border border-neutral-250 hover:border-red-300"
              }`}
            >
              <Icon className="w-4 h-4 flex-shrink-0" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* DASHBOARD SWITCHBOARDS */}
      <div className="min-h-[45vh]">
        {loading ? (
          <div className="text-center py-20 text-neutral-500 font-sans">Đang truy vấn cơ sở dữ liệu...</div>
        ) : (
          <AnimatePresence mode="wait">
            {/* TAB 1: THÊM TÀI LIỆU */}
            {activeTab === "upload" && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="grid grid-cols-1 lg:grid-cols-3 gap-8"
              >
                {/* Left Card: Category Option Select & File Pick */}
                <div className="lg:col-span-1 bg-white border border-neutral-200 rounded-3xl p-6 shadow-sm">
                  <h3 className="text-lg font-bold text-neutral-800 mb-4 border-b border-neutral-100 pb-3">Tải lên Tư liệu</h3>
                  
                  {uploadError && (
                    <div className="mb-4 p-3.5 bg-red-50 text-red-700 rounded-xl flex items-start gap-2 text-xs border border-red-100">
                      <AlertCircle className="w-4.5 h-4.5 flex-shrink-0 mt-0.5" />
                      <div className="font-semibold">{uploadError}</div>
                    </div>
                  )}

                  <form onSubmit={handleUploadSubmit} className="space-y-4">
                    {/* Choose category segment */}
                    <div>
                      <label className="block text-xs font-black uppercase tracking-wider text-neutral-550 mb-2">
                        CHỌN HẠNG MỤC PHÂN PHỐI
                      </label>
                      <div className="grid grid-cols-3 gap-2">
                        {(
                          [
                            { id: "video", label: "Video" },
                            { id: "book", label: "Sách" },
                            { id: "story", label: "Truyện" },
                          ] as const
                        ).map((cat) => {
                          const isSel = uploadCategory === cat.id;
                          return (
                            <button
                              type="button"
                              key={cat.id}
                              onClick={() => {
                                setUploadCategory(cat.id);
                                setUploadError(null);
                              }}
                              className={`py-2 px-3 text-xs font-black rounded-lg transition border cursor-pointer text-center ${
                                isSel
                                  ? "bg-amber-400 text-neutral-900 border-amber-400"
                                  : "bg-neutral-50 text-neutral-600 border-neutral-200 hover:border-neutral-300"
                              }`}
                            >
                              {cat.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Show choose prompt if category vacant */}
                    <div className="bg-neutral-50 px-4 py-3 rounded-xl border border-neutral-100">
                      <p className="text-xs text-neutral-500 font-sans leading-relaxed">
                        {!uploadCategory 
                          ? "💡 Vui lòng chọn hạng mục cần thêm tài liệu." 
                          : `✓ Đang cấu hình lưu vào bảng: [${uploadCategory.toUpperCase()}]`}
                      </p>
                    </div>

                    {/* File chooser */}
                    <div>
                      <label className="block text-xs font-black uppercase tracking-wider text-neutral-550 mb-2">
                        TỆP TIN TÀI LIỆU (Tối đa 100MB)
                      </label>
                      <div className="border-2 border-dashed border-neutral-200 rounded-2xl p-4 text-center hover:border-amber-400 transition cursor-pointer relative bg-neutral-50">
                        <input
                          type="file"
                          ref={fileInputRef}
                          onChange={handleFileChange}
                          id="file-upload-input"
                          className="absolute inset-0 opacity-0 cursor-pointer"
                          disabled={!uploadCategory || uploadProgress}
                          accept="video/*,image/*,.pdf,.doc,.docx,.epub,.txt"
                        />
                        <Upload className="w-8 h-8 text-neutral-400 mx-auto mb-2" />
                        <span className="block text-xs font-bold text-neutral-700">
                          {uploadFile ? uploadFile.name : "Kéo thả hoặc nhấp để chọn tệp"}
                        </span>
                        {uploadFile && (
                          <span className="block text-[10px] text-amber-600 font-mono mt-1 font-bold">
                            ({formatSize(uploadFile.size)})
                          </span>
                        )}
                        <span className="block text-[10px] text-neutral-400 mt-2 leading-relaxed">
                          Chấp nhận: Video, Tài liệu (PDF, Word, ePUB, TXT), Hình ảnh.
                        </span>
                      </div>
                    </div>

                    <button
                      type="submit"
                      id="btn-upload-submit"
                      disabled={!uploadCategory || !uploadFile || uploadProgress}
                      className="w-full bg-neutral-900 text-white font-bold py-3 px-4 rounded-xl hover:bg-neutral-800 transition disabled:opacity-40 text-xs flex justify-center items-center gap-2 cursor-pointer"
                    >
                      {uploadProgress ? (_ => "Đang truyền tải dữ liệu...")() : "Lưu tài liệu"}
                    </button>
                  </form>
                </div>

                {/* Right Lists: Uploaded lists of files */}
                <div className="lg:col-span-2 bg-white border border-neutral-200 rounded-3xl p-6 shadow-sm">
                  <h3 className="text-lg font-bold text-neutral-800 mb-4 border-b border-neutral-100 pb-3">Tài liệu lưu trữ ({files.length})</h3>
                  
                  {files.length === 0 ? (
                    <div className="text-center py-16 text-neutral-400 font-bold text-sm">
                      Chưa có tài liệu nào được lưu kho bền vững.
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full table-auto text-left text-sm">
                        <thead>
                          <tr className="border-b border-neutral-100 text-[11px] font-black tracking-wider text-neutral-400 uppercase bg-neutral-50">
                            <th className="py-2.5 px-4 rounded-l-xl">Dạng tài liệu</th>
                            <th className="py-2.5 px-3">Tên tệp tin</th>
                            <th className="py-2.5 px-3 text-right">Dung lượng</th>
                            <th className="py-2.5 px-3 text-right">Ngày đăng</th>
                            <th className="py-2.5 px-4 text-center rounded-r-xl w-12">Xóa</th>
                          </tr>
                        </thead>
                        <tbody>
                          {files.map((file) => (
                            <tr key={file.id} className="border-b border-neutral-50 hover:bg-neutral-50/50 transition">
                              <td className="py-3 px-4 font-sans font-bold">
                                <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                                  file.category === "video" 
                                    ? "bg-red-50 text-red-700 border border-red-100" 
                                    : file.category === "book" 
                                    ? "bg-blue-50 text-blue-700 border border-blue-100" 
                                    : "bg-purple-50 text-purple-700 border border-purple-100"
                                }`}>
                                  {file.category === "video" && <Video className="w-3 h-3" />}
                                  {file.category === "book" && <BookOpen className="w-3 h-3" />}
                                  {file.category === "story" && <FileText className="w-3 h-3" />}
                                  {file.category.toUpperCase()}
                                </span>
                              </td>
                              <td className="py-3 px-3">
                                <a 
                                  href={file.filePath} 
                                  target="_blank" 
                                  referrerPolicy="no-referrer"
                                  className="font-bold text-neutral-800 hover:text-amber-600 transition hover:underline line-clamp-1 text-xs"
                                >
                                  {file.fileName}
                                </a>
                              </td>
                              <td className="py-3 px-3 text-right font-mono text-[11px] text-neutral-500 font-bold whitespace-nowrap">
                                {formatSize(file.fileSize)}
                              </td>
                              <td className="py-3 px-3 text-right text-xs text-neutral-400 whitespace-nowrap">
                                {new Date(file.uploadTime).toLocaleDateString("vi-VN")}
                              </td>
                              <td className="py-3 px-4 text-center">
                                <button
                                  onClick={() => triggerDeleteFile(file.id, file.fileName)}
                                  id={`btn-delete-file-${file.id}`}
                                  className="text-neutral-400 hover:text-red-650 p-1 rounded-full hover:bg-red-50 transition cursor-pointer"
                                  title="Xóa vĩnh viễn khỏi máy chủ"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </motion.div>
            )}

            {/* TAB 2: TẠO CUỘC THI */}
            {activeTab === "create-contest" && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="bg-white border border-neutral-200 rounded-3xl p-6 md:p-8 shadow-sm max-w-4xl mx-auto"
              >
                {/* Wizard visual track */}
                <div className="flex items-center justify-center gap-3 mb-8">
                  <span className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-black transition-all ${
                    contestStep === 1 ? "bg-amber-400 text-neutral-900 border border-amber-400 font-black" : "bg-emerald-500 text-white"
                  }`}>
                    {contestStep === 2 ? "✓" : "1"}
                  </span>
                  <div className="w-12 h-0.5 bg-neutral-200"></div>
                  <span className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-black transition-all ${
                    contestStep === 2 ? "bg-amber-400 text-neutral-900 border border-amber-400" : "bg-neutral-100 text-neutral-400"
                  }`}>
                    2
                  </span>
                </div>

                {contestError && (
                  <div className="mb-6 p-4 bg-red-50 text-red-700 rounded-2xl text-xs flex items-center gap-2 border border-red-100">
                    <AlertCircle className="w-5 h-5 flex-shrink-0" />
                    <div className="font-semibold">{contestError}</div>
                  </div>
                )}

                {/* STEP 1: CONTEST HEADER DEFINITION */}
                {contestStep === 1 ? (
                  <div className="space-y-6">
                    <div>
                      <h3 className="text-xl font-bold text-neutral-800">Bước 1: Thiết lập chủ đề cuộc thi</h3>
                      <p className="text-xs text-neutral-400 mt-1">Đặt tên và ghi mô tả chung để hoàn chỉnh thông tin ban đầu.</p>
                    </div>

                    <div>
                      <label className="block text-xs font-black uppercase tracking-wider text-neutral-550 mb-2">
                        Tiêu đề cuộc thi
                      </label>
                      <input
                        type="text"
                        value={contestTitle}
                        onChange={(e) => setContestTitle(e.target.value)}
                        id="input-contest-title"
                        className="w-full px-4 py-3 bg-neutral-50 border border-neutral-200 rounded-xl text-neutral-800 placeholder-neutral-400 text-sm focus:outline-none focus:ring-2 focus:ring-amber-300 focus:bg-white transition"
                        placeholder="Ví dụ: Tìm hiểu về Thân thế và Sự nghiệp của Bác Hồ..."
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-black uppercase tracking-wider text-neutral-550 mb-2">
                        Mô tả cuộc thi (Nội dung hướng dẫn)
                      </label>
                      <textarea
                        value={contestDesc}
                        onChange={(e) => setContestDesc(e.target.value)}
                        id="input-contest-description"
                        rows={4}
                        className="w-full px-4 py-3 bg-neutral-50 border border-neutral-200 rounded-xl text-neutral-800 placeholder-neutral-400 text-sm focus:outline-none focus:ring-2 focus:ring-amber-300 focus:bg-white transition resize-none"
                        placeholder="Nhập thông điệp, hướng dẫn, phần thưởng hỗ trợ bài thi..."
                      />
                    </div>

                    <div className="pt-4 flex justify-end">
                      <button
                        onClick={() => {
                          if (!contestTitle.trim()) {
                            setContestError("Tiêu đề cuộc thi không thể để trống.");
                            return;
                          }
                          setContestError(null);
                          setContestStep(2);
                        }}
                        id="btn-contest-step1-next"
                        className="bg-neutral-900 hover:bg-neutral-800 text-white font-bold py-3 px-6 rounded-xl text-sm flex items-center gap-2 cursor-pointer transition"
                      >
                        Tiếp tục thiết lập câu hỏi <ArrowRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ) : (
                  // STEP 2: CONTEST QUESTIONS DEFINITION
                  <div className="space-y-6">
                    <div className="flex items-center justify-between border-b border-neutral-100 pb-4">
                      <div>
                        <h3 className="text-xl font-bold text-neutral-800">Bước 2: Hệ thống câu hỏi đố vui</h3>
                        <p className="text-xs text-neutral-400 mt-1">Nhập nội dung câu hỏi, bổ sung 4 đáp án và kích hoạt đáp án chính xác.</p>
                      </div>
                      <span className="bg-amber-100 text-amber-800 font-extrabold text-[11px] font-mono px-3 py-1 rounded-full">
                        Đang có: {draftQuestions.length} câu hỏi
                      </span>
                    </div>

                    {/* Question inputs container */}
                    <div className="bg-neutral-50/50 p-6 rounded-2xl border border-neutral-200/60 space-y-4">
                      <div>
                        <label className="block text-xs font-black uppercase tracking-wider text-neutral-550 mb-1.5">
                          Nội dung câu hỏi
                        </label>
                        <input
                          type="text"
                          value={qText}
                          onChange={(e) => setQText(e.target.value)}
                          id="input-draft-qtext"
                          className="w-full px-4 py-3 bg-white border border-neutral-200 rounded-xl text-neutral-800 placeholder-neutral-400 text-sm focus:outline-none focus:ring-2 focus:ring-amber-300 transition"
                          placeholder="Nhập câu hỏi đố vui..."
                        />
                      </div>

                      {/* Four choices options */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {(["A", "B", "C", "D"] as const).map((opt) => {
                          const val = opt === "A" ? qOptA : opt === "B" ? qOptB : opt === "C" ? qOptC : qOptD;
                          const setVal = opt === "A" ? setQOptA : opt === "B" ? setQOptB : opt === "C" ? setQOptC : setQOptD;
                          return (
                            <div key={opt}>
                              <label className="block text-xs font-semibold text-neutral-600 mb-1 ml-1">
                                Phương án {opt}
                              </label>
                              <div className="relative">
                                <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-xs font-black text-red-600 select-none">
                                  {opt}
                                </span>
                                <input
                                  type="text"
                                  value={val}
                                  onChange={(e) => setVal(e.target.value)}
                                  id={`input-draft-opt-${opt}`}
                                  className="w-full pl-9 pr-4 py-2 bg-white border border-neutral-200 rounded-xl text-neutral-800 text-sm focus:outline-none focus:ring-2 focus:ring-amber-300 transition"
                                  placeholder={`Nhập phương án ${opt}...`}
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {/* Select correct selector */}
                      <div className="pt-2">
                        <label className="block text-xs font-black uppercase tracking-wider text-neutral-550 mb-2">
                          Chọn đáp án đúng của câu này
                        </label>
                        <div className="flex gap-3">
                          {(["A", "B", "C", "D"] as const).map((opt) => (
                            <button
                              type="button"
                              key={opt}
                              onClick={() => setQCorrect(opt)}
                              className={`w-12 h-10 font-bold rounded-lg transition border cursor-pointer ${
                                qCorrect === opt
                                  ? "bg-emerald-500 text-white border-emerald-500 shadow-sm"
                                  : "bg-white text-neutral-600 border-neutral-200 hover:border-neutral-300"
                              }`}
                            >
                              {opt}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Add draft buttons */}
                      <button
                        type="button"
                        onClick={handleAddQuestion}
                        id="btn-add-draft-question"
                        className="w-full py-3 px-4 border border-dashed border-amber-400 text-amber-800 hover:bg-amber-50 rounded-xl transition flex items-center justify-center gap-2 text-xs font-bold cursor-pointer"
                      >
                        <Plus className="w-4 h-4" /> Thêm Câu Hỏi Này
                      </button>
                    </div>

                    {/* Lists of currently appended draft questions */}
                    {draftQuestions.length > 0 && (
                      <div className="bg-neutral-50 px-5 py-4 rounded-2xl border border-neutral-200 space-y-2">
                        <h4 className="text-xs font-black uppercase tracking-wider text-neutral-400">Danh sách câu hỏi vừa soạn thảo</h4>
                        <div className="max-h-56 overflow-y-auto space-y-1.5 pr-2">
                          {draftQuestions.map((q, idx) => (
                            <div key={q.id} className="bg-white border border-neutral-200/60 p-3 rounded-xl flex items-center justify-between shadow-sm">
                              <div className="flex-grow pr-4">
                                <span className="font-extrabold text-neutral-400 text-xs mr-2">CÂU #{idx + 1}</span>
                                <span className="font-bold text-neutral-800 text-xs leading-relaxed inline-block">
                                  {q.questionText}
                                </span>
                                <div className="text-[10px] text-neutral-400 mt-1 font-mono">
                                  A: {q.optionA} | B: {q.optionB} | C: {q.optionC} | D: {q.optionD} <span className="text-emerald-600 font-extrabold">(Đúng: {q.correctOption})</span>
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={() => setDraftQuestions(draftQuestions.filter((item) => item.id !== q.id))}
                                className="text-neutral-400 hover:text-red-500 text-xs p-1"
                                title="Gỡ bỏ khỏi danh mục"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Finalizers */}
                    <div className="pt-4 border-t border-neutral-100 flex justify-between items-center">
                      <button
                        onClick={() => setContestStep(1)}
                        className="text-neutral-500 hover:text-neutral-700 font-bold text-xs uppercase transition cursor-pointer"
                      >
                        Quay lại chỉnh sửa bước 1
                      </button>

                      <button
                        onClick={handlePublishContest}
                        id="btn-contest-publish-final"
                        className="bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold py-3.5 px-8 rounded-xl shadow-md shadow-emerald-100 flex items-center gap-2 cursor-pointer transition text-sm"
                      >
                        <CheckCircle className="w-4.5 h-4.5" /> Hoàn tất &amp; Công bố cuộc thi
                      </button>
                    </div>
                  </div>
                )}
              </motion.div>
            )}

            {/* TAB 3: QUẢN LÝ CUỘC THI (Ending, summary reports & deletions) */}
            {activeTab === "manage-contest" && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-8"
              >
                {/* Visual Active Contests */}
                <div className="bg-white border border-neutral-200 rounded-3xl p-6 shadow-sm">
                  <h3 className="text-lg font-bold text-neutral-800 mb-4 border-b border-neutral-100 pb-3">Các cuộc thi được lưu trữ</h3>
                  
                  {contests.length === 0 ? (
                    <div className="text-center py-16 text-neutral-400  font-bold text-sm">
                      Chưa có cuộc thi trắc nghiệm nào được tạo lập trong hệ thống.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {contests.map((contest) => (
                        <div
                          key={contest.id}
                          className="bg-neutral-50 border border-neutral-200 rounded-2xl p-5 flex flex-col justify-between"
                        >
                          <div>
                            <div className="flex items-center gap-2 mb-2">
                              {contest.status === "active" ? (
                                <span className="bg-emerald-50 text-emerald-700 font-black text-[10px] uppercase.tracking-wider px-2.5 py-0.5 rounded-full border border-emerald-100 select-none">
                                  Đang mở nhận bài
                                </span>
                              ) : (
                                <span className="bg-neutral-200 text-neutral-600 font-black text-[10px] uppercase.tracking-wider px-2.5 py-0.5 rounded-full select-none">
                                  Đã đóng / Khép lại
                                </span>
                              )}
                              <span className="text-[10px] text-neutral-400 font-mono font-bold">
                                ID: {contest.id}
                              </span>
                            </div>

                            <h4 className="text-base font-bold text-neutral-800 mb-1 truncate">
                              {contest.title}
                            </h4>
                            <p className="text-neutral-500 text-xs italic leading-relaxed line-clamp-2">
                              {contest.description || "Hãy hoàn thành tốt bài khảo cứu này để tích lũy xu vàng hữu ích..."}
                            </p>

                            <div className="text-[10px] text-neutral-400 font-mono font-bold mt-2">
                              Số lượng câu hỏi trắc nghiệm: {contest.questions.length} câu
                            </div>
                          </div>

                          {/* Control buttons */}
                          <div className="mt-5 pt-3.5 border-t border-neutral-200/60 flex items-center justify-between">
                            <button
                              onClick={() => triggerDeleteContest(contest.id, contest.title)}
                              id={`btn-delete-contest-${contest.id}`}
                              className="text-neutral-500 hover:text-red-650 flex items-center gap-1 text-xs font-bold bg-white hover:bg-red-50 border border-neutral-200 hover:border-red-100 rounded-xl py-1.5 px-3 transition cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" /> Xóa hẳn
                            </button>

                            {contest.status === "active" && (
                              <button
                                onClick={() => triggerEndContest(contest.id, contest.title)}
                                id={`btn-end-contest-${contest.id}`}
                                className="bg-amber-400 hover:bg-amber-500 text-neutral-900 font-black py-1.5 px-4 rounded-xl text-xs flex items-center gap-1.5 shadow-sm transition cursor-pointer"
                              >
                                <Play className="w-3 h-3 fill-current rotate-90" /> Kết thúc cuộc thi
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Historical Reports view */}
                <div className="bg-white border border-neutral-200 rounded-3xl p-6 shadow-sm">
                  <div className="flex items-center gap-2 mb-4 border-b border-neutral-100 pb-3">
                    <BarChart3 className="text-neutral-700 w-5 h-5 flex-shrink-0" />
                    <h3 className="text-lg font-bold text-neutral-800">Báo cáo tổng kết cuộc thi ({reports.length})</h3>
                  </div>

                  {reports.length === 0 ? (
                    <div className="text-center py-12 text-neutral-400 font-bold text-xs italic">
                      Chưa có báo cáo tổng kết nào được xuất bản. Tạo và bấm "Kết thúc cuộc thi" để xem báo cáo tương ứng tại đây.
                    </div>
                  ) : (
                    <div className="space-y-6">
                      {reports.map((report) => (
                        <div key={report.id} className="border border-neutral-200 rounded-2.5xl p-5 bg-neutral-50/50 space-y-4">
                          <div className="flex items-center justify-between border-b border-neutral-100 pb-3 flex-wrap gap-2">
                            <div>
                              <span className="text-[10px] uppercase font-black tracking-widest text-[#d32f2f] bg-red-100 px-2 py-0.5 rounded-md font-sans">Báo cáo chính quy</span>
                              <h4 className="text-base font-black text-neutral-800 mt-1">{report.contestTitle}</h4>
                              <p className="text-[10px] text-neutral-400">Thời điểm tổng kết lịch sử: {new Date(report.endedAt).toLocaleString("vi-VN")}</p>
                            </div>
                            <div className="bg-emerald-50 text-emerald-800 border border-emerald-150 px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5">
                              <CheckCircle className="w-4 h-4 text-emerald-600" /> Hoàn thành tổng kiểm
                            </div>
                          </div>

                          {report.participants.length === 0 ? (
                            <div className="text-center py-4 text-neutral-400 text-xs italic">
                              Cuộc thi này không ghi nhận lượt tham gia nộp bài từ người dùng nào.
                            </div>
                          ) : (
                            <div className="overflow-x-auto">
                              <table className="w-full table-auto text-left text-xs bg-white border border-neutral-150 rounded-xl">
                                <thead>
                                  <tr className="border-b border-neutral-150 text-[10px] font-black uppercase text-neutral-400 bg-neutral-50">
                                    <th className="py-2.5 px-4 rounded-l-xl">Người thi</th>
                                    <th className="py-2.5 px-3 text-center">Số câu Đúng</th>
                                    <th className="py-2.5 px-3 text-center">Số câu Sai/Quá giờ</th>
                                    <th className="py-2.5 px-4 text-right rounded-r-xl">Tổng xu tích lũy lùi lòng</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {report.participants.map((p) => (
                                    <tr key={p.userId} className="border-b border-neutral-50 hover:bg-neutral-50/50 transition">
                                      <td className="py-3 px-4 font-bold text-neutral-800">
                                        {p.fullName}
                                      </td>
                                      <td className="py-3 px-3 text-center font-bold text-emerald-650 font-mono">
                                        {p.correctCount}
                                      </td>
                                      <td className="py-3 px-3 text-center font-bold text-red-500 font-mono">
                                        {p.incorrectCount}
                                      </td>
                                      <td className="py-3 px-4 text-right font-mono font-black text-neutral-700">
                                        {p.finalCoins} xu vàng
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </motion.div>
            )}

            {/* TAB 4: QUẢN LÝ TÀI KHOẢN (Create / Delete custom user accounts) */}
            {activeTab === "manage-users" && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="grid grid-cols-1 lg:grid-cols-3 gap-8"
              >
                {/* Left Card: Account factory */}
                <div className="lg:col-span-1 bg-white border border-neutral-200 rounded-3xl p-6 shadow-sm h-fit">
                  <div className="flex items-center gap-2 mb-4 border-b border-neutral-100 pb-3">
                    <UserPlus2 className="text-neutral-700 w-5 h-5 flex-shrink-0" />
                    <h3 className="text-lg font-bold text-neutral-800">Tạo tài khoản người dùng</h3>
                  </div>

                  {userError && (
                    <div className="mb-4 p-3 bg-red-50 text-red-700 rounded-xl flex items-center gap-1.5 text-xs border border-red-100">
                      <AlertCircle className="w-5 h-5 flex-shrink-0" />
                      <div className="font-semibold">{userError}</div>
                    </div>
                  )}

                  <form onSubmit={handleCreateUser} className="space-y-4">
                    <div>
                      <label className="block text-xs font-black uppercase tracking-wider text-neutral-550 mb-1.5 ml-0.5">
                        Họ và Tên Người Dùng
                      </label>
                      <input
                        type="text"
                        value={newFullName}
                        onChange={(e) => {
                          setNewFullName(e.target.value);
                          setUserError(null);
                        }}
                        id="input-create-fullname"
                        className="w-full px-4 py-2.5 bg-neutral-50 border border-neutral-200 rounded-xl text-neutral-800 placeholder-neutral-400 text-sm focus:outline-none focus:ring-2 focus:ring-amber-300 focus:bg-white transition"
                        placeholder="Ví dụ: Nguyễn Văn A"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-black uppercase tracking-wider text-neutral-550 mb-1.5 ml-0.5">
                        Mật Khẩu Khởi Tạo
                      </label>
                      <input
                        type="password"
                        value={newPassword}
                        onChange={(e) => {
                          setNewPassword(e.target.value);
                          setUserError(null);
                        }}
                        id="input-create-password"
                        className="w-full px-4 py-2.5 bg-neutral-50 border border-neutral-200 rounded-xl text-neutral-800 placeholder-neutral-400 text-sm focus:outline-none focus:ring-2 focus:ring-amber-300 focus:bg-white transition"
                        placeholder="Nhập mật khẩu kích hoạt..."
                      />
                    </div>

                    <div className="bg-neutral-50 p-3 rounded-xl border border-neutral-150">
                      <p className="text-[10px]/relaxed text-neutral-400 font-bold">
                        ℹ️ Tên đăng nhập sẽ được mã hóa và sinh tự động duy nhất từ Họ và Tên viết liền không dấu để giúp người dùng tiện đăng nhập.
                      </p>
                    </div>

                    <button
                      type="submit"
                      id="btn-create-user-submit"
                      className="w-full bg-neutral-900 border border-neutral-900 text-white font-bold py-3 rounded-xl hover:bg-neutral-800 transition flex items-center justify-center gap-1.5 text-xs font-sans cursor-pointer"
                    >
                      <Plus className="w-4.5 h-4.5" /> Tạo Tài Khoản
                    </button>
                  </form>
                </div>

                {/* Right Card: spreadsheet control */}
                <div className="lg:col-span-2 bg-white border border-neutral-200 rounded-3xl p-6 shadow-sm">
                  <div className="flex items-center gap-2 mb-4 border-b border-neutral-100 pb-3">
                    <FileSpreadsheet className="text-neutral-700 w-5 h-5 flex-shrink-0" />
                    <h3 className="text-lg font-bold text-neutral-800">Danh sách tài khoản kích hoạt ({users.length})</h3>
                  </div>

                  {users.length === 0 ? (
                    <div className="text-center py-16 text-neutral-400 font-bold text-sm italic">
                      Chưa có tài khoản người dùng nào được kiến tạo trong hệ thống.
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full table-auto text-left text-xs sm:text-xs">
                        <thead>
                          <tr className="border-b border-neutral-150 text-[10px] font-black uppercase tracking-wider text-neutral-400 bg-neutral-50">
                            <th className="py-2.5 px-4 rounded-l-xl">Họ và tên người dùng</th>
                            <th className="py-2.5 px-3">Tên đăng nhập hệ thống</th>
                            <th className="py-2.5 px-3">Mật khẩu</th>
                            <th className="py-2.5 px-3 text-right">Xu vàng tích chứa</th>
                            <th className="py-2.5 px-4 text-center rounded-r-xl w-12">Xóa</th>
                          </tr>
                        </thead>
                        <tbody>
                          {users.map((u) => {
                            const isRevealed = showUsersPassword[u.id] || false;
                            return (
                              <tr key={u.id} className="border-b border-neutral-5 transition hover:bg-neutral-50/60">
                                <td className="py-3.5 px-4 font-bold text-neutral-800 whitespace-nowrap">
                                  {u.fullName}
                                </td>
                                <td className="py-3.5 px-3 font-mono font-bold text-neutral-600">
                                  @{u.username}
                                </td>
                                <td className="py-3.5 px-3">
                                  <div className="flex items-center gap-2">
                                    <span className="font-mono text-sm leading-none font-bold text-neutral-700">
                                      {isRevealed ? u.password : "••••••••"}
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => toggleRevealPassword(u.id)}
                                      className="text-neutral-450 hover:text-neutral-700 text-xs"
                                    >
                                      {isRevealed ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                                    </button>
                                  </div>
                                </td>
                                <td className="py-3.5 px-3 text-right font-mono font-black text-amber-600">
                                  {u.goldCoins} xu
                                </td>
                                <td className="py-3.5 px-4 text-center">
                                  <button
                                    onClick={() => triggerDeleteUser(u.id, u.fullName)}
                                    id={`btn-delete-user-${u.id}`}
                                    className="text-neutral-400 hover:text-red-650 p-1 rounded-full hover:bg-red-50 transition cursor-pointer"
                                    title="Thu hồi quyền truy cập"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        )}
      </div>

      {/* RENDER MODAL: CUSTOM DELETION CONFIRMATION DIALOG (Mandatory confirmation before delete operations) */}
      <AnimatePresence>
        {deleteConfirm && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-3xl p-6 max-w-sm w-full shadow-2xl relative border border-neutral-100"
            >
              <div className="text-center">
                <div className="inline-flex items-center justify-center w-12 h-12 bg-red-100 text-red-600 rounded-full mb-4">
                  <AlertTriangle className="w-6 h-6" />
                </div>
                
                <h3 className="text-lg font-bold text-neutral-800 font-sans">Xác nhận xóa bỏ</h3>
                <p className="text-xs text-neutral-500 mt-2 leading-relaxed">
                  Bạn có thực sự muốn xóa bỏ hành trình tài liệu hoặc tài khoản: <br />
                  <strong className="text-neutral-800 font-black inline-block mt-1">
                    “{deleteConfirm.name}”
                  </strong>?
                </p>
                <p className="text-[10px] text-red-600 font-bold bg-red-50 py-1.5 px-3 rounded-lg border border-red-50 mt-3">
                  ⚠️ Cảnh báo: Hành động này là vĩnh viễn và không thể khôi phục!
                </p>

                {/* Confirm actions buttons and cancelors */}
                <div className="grid grid-cols-2 gap-3 mt-6">
                  <button
                    onClick={() => setDeleteConfirm(null)}
                    id="btn-confirm-delete-cancel"
                    className="w-full bg-neutral-100 hover:bg-neutral-200 text-neutral-700 font-bold py-2.5 rounded-xl transition cursor-pointer text-xs"
                  >
                    Hủy bỏ
                  </button>
                  <button
                    onClick={() => {
                      if (deleteConfirm.type === "file") confirmDeleteFile(deleteConfirm.id);
                      else if (deleteConfirm.type === "contest") confirmDeleteContest(deleteConfirm.id);
                      else if (deleteConfirm.type === "user") confirmDeleteUser(deleteConfirm.id);
                    }}
                    id="btn-confirm-delete-execute"
                    className="w-full bg-red-600 hover:bg-red-700 text-white font-bold py-2.5 rounded-xl transition cursor-pointer text-xs shadow-md shadow-red-150"
                  >
                    Đồng ý xóa
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
