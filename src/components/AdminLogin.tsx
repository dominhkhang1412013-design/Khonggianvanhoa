/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { motion } from "motion/react";
import { ArrowLeft, ShieldAlert, Lock, Eye, EyeOff, AlertCircle } from "lucide-react";

interface AdminLoginProps {
  onBack: () => void;
  onLoginSuccess: () => void;
}

export default function AdminLogin({ onBack, onLoginSuccess }: AdminLoginProps) {
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password.trim()) {
      setError("Vui lòng nhập mật khẩu quản lý.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/auth/admin-login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.error || "Mật khẩu quản trị viên không chính xác.");
      } else {
        onLoginSuccess();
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
        className="w-full max-w-md bg-white border border-amber-100 rounded-3xl shadow-xl p-8 relative"
      >
        {/* Back navigation button */}
        <button
          onClick={onBack}
          id="btn-admin-login-back"
          className="absolute top-6 left-6 text-neutral-500 hover:text-amber-700 hover:bg-neutral-100 p-2 rounded-full transition cursor-pointer"
          title="Quay lại Trang chủ"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>

        <div className="text-center mt-4 mb-8">
          <div className="inline-flex items-center justify-center w-14 h-14 bg-yellow-400 text-red-700 rounded-full mb-3 shadow-xs">
            <ShieldAlert className="w-7 h-7" />
          </div>
          <h2 className="text-2xl font-bold text-neutral-800 font-sans">Đăng nhập Quản trị</h2>
          <p className="text-sm text-neutral-500 mt-1">Vui lòng nhập mật khẩu được cấp phát để truy cập trang quản lý</p>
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

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="block text-sm font-bold text-neutral-700 mb-1.5 ml-1 select-none">
              Mật khẩu Quản trị viên
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-4 text-neutral-400">
                <Lock className="w-5 h-5" />
              </span>
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                id="input-admin-password"
                className="w-full pl-11 pr-11 py-3 bg-neutral-50 border border-neutral-200 rounded-2xl text-neutral-800 placeholder-neutral-400 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400 focus:border-amber-400 focus:bg-white transition"
                placeholder="Nhập mật khẩu..."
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
            id="btn-admin-login-submit"
            disabled={loading}
            className="w-full bg-yellow-400 hover:bg-yellow-300 text-red-800 font-bold py-3.5 px-4 rounded-2xl shadow-sm transition focus:outline-none focus:ring-4 focus:ring-yellow-200 disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
          >
            {loading ? "Đang xử lý..." : "Xác minh tư cách"}
          </button>
        </form>

        <div className="text-center mt-6 text-xs text-neutral-400 font-sans border-t border-neutral-100 pt-4">
          Hệ thống bảo vệ. Mọi nỗ lực truy cập trái phép đều được lưu lại trong tệp nhật ký bảo mật.
        </div>
      </motion.div>
    </div>
  );
}
