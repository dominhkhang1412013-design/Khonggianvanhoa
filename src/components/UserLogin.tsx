/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { motion } from "motion/react";
import { ArrowLeft, LogIn, Lock, User, Eye, EyeOff, AlertCircle } from "lucide-react";
import { User as UserType } from "../types";

interface UserLoginProps {
  onBack: () => void;
  onLoginSuccess: (user: UserType) => void;
}

export default function UserLogin({ onBack, onLoginSuccess }: UserLoginProps) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password.trim()) {
      setError("Vui lòng nhập đầy đủ tên đăng nhập và mật khẩu.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/auth/user-login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.error || "Đăng nhập thất bại. Vui lòng kiểm tra lại thông tin.");
      } else {
        onLoginSuccess(data);
      }
    } catch (err) {
      console.error(err);
      setError("Không thể kết nối đến máy chủ. Vui lòng thử lại sau.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-[70vh] px-4 py-8">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-md bg-white border border-red-100 rounded-3xl shadow-xl p-8 relative"
      >
        {/* Back navigation button */}
        <button
          onClick={onBack}
          id="btn-login-back"
          className="absolute top-6 left-6 text-neutral-500 hover:text-red-700 hover:bg-neutral-100 p-2 rounded-full transition cursor-pointer"
          title="Quay lại Trang chủ"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>

        <div className="text-center mt-4 mb-8">
          <div className="inline-flex items-center justify-center w-14 h-14 bg-red-100 text-red-600 rounded-full mb-3">
            <LogIn className="w-7 h-7" />
          </div>
          <h2 className="text-2xl font-bold text-neutral-800 font-sans">Đăng nhập Người dùng</h2>
          <p className="text-sm text-neutral-500 mt-1">Đăng nhập để xem tài liệu học tập và tham gia thi tài</p>
        </div>

        {error && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-6 p-4 bg-red-50 text-red-700 rounded-2xl flex items-start gap-2.5 text-sm border border-red-100"
          >
            <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
            <div className="font-medium">{error}</div>
          </motion.div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-sm font-bold text-neutral-700 mb-1.5 ml-1 select-none">
              Tên đăng nhập hoặc Họ tên
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-4 text-neutral-400">
                <User className="w-5 h-5" />
              </span>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                id="input-user-username"
                className="w-full pl-11 pr-4 py-3 bg-neutral-50 border border-neutral-200 rounded-2xl text-neutral-800 placeholder-neutral-400 text-sm focus:outline-none focus:ring-2 focus:ring-red-400 focus:border-red-400 focus:bg-white transition"
                placeholder="Nhập tên đăng nhập hoặc họ và tên..."
                disabled={loading}
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-bold text-neutral-700 mb-1.5 ml-1 select-none">
              Mật khẩu
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-4 text-neutral-400">
                <Lock className="w-5 h-5" />
              </span>
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                id="input-user-password"
                className="w-full pl-11 pr-11 py-3 bg-neutral-50 border border-neutral-200 rounded-2xl text-neutral-800 placeholder-neutral-400 text-sm focus:outline-none focus:ring-2 focus:ring-red-400 focus:border-red-400 focus:bg-white transition"
                placeholder="••••••••"
                disabled={loading}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute inset-y-0 right-0 flex items-center pr-4 text-neutral-400 hover:text-neutral-600 cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            id="btn-login-submit"
            disabled={loading}
            className="w-full bg-red-700 text-white font-bold py-3.5 px-4 rounded-2xl shadow-sm hover:shadow-md hover:bg-neutral-800 transition focus:outline-none focus:ring-4 focus:ring-red-100 disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer mt-2"
          >
            {loading ? "Đang xử lý..." : "Đăng nhập"}
          </button>
        </form>

        <div className="text-center mt-6 text-xs text-neutral-400 font-sans border-t border-neutral-100 pt-4">
          Tài khoản người dùng do Quản trị viên kích hoạt trực tiếp trong hệ thống quản lý.
        </div>
      </motion.div>
    </div>
  );
}
