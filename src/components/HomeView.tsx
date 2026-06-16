/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { motion } from "motion/react";
import { User, ShieldAlert, Award, BookOpen } from "lucide-react";

interface HomeViewProps {
  onSelectRole: (role: "user" | "admin") => void;
}

export default function HomeView({ onSelectRole }: HomeViewProps) {
  return (
    <div className="flex flex-col items-center justify-center min-h-[75vh] px-4 py-8">
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="text-center max-w-2xl mb-12"
      >
        {/* Centered Large Greeting */}
        <h1 className="text-4xl md:text-5xl lg:text-6xl font-extrabold tracking-tight text-red-700 mb-4 font-sans drop-shadow-sm">
          Chào mừng
        </h1>
        <p className="text-lg md:text-xl text-neutral-600 font-medium">
          Đến với Không gian Văn hóa Hồ Chí Minh trực tuyến
        </p>
        <div className="mt-4 flex justify-center gap-1">
          <span className="w-16 h-1 bg-red-600 rounded-full"></span>
          <span className="w-4 h-1 bg-amber-500 rounded-full"></span>
          <span className="w-2 h-1 bg-amber-400 rounded-full"></span>
        </div>
      </motion.div>

      {/* Decorative center card representing the space */}
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 0.1, duration: 0.5 }}
        className="w-full max-w-xl bg-white border border-red-100 rounded-3xl shadow-xl p-8 mb-12 text-center relative overflow-hidden"
      >
        <div className="absolute top-0 left-0 right-0 h-2 bg-gradient-to-r from-red-600 via-amber-500 to-red-600"></div>
        <div className="flex justify-center mb-6">
          <div className="bg-amber-100 text-amber-700 p-4 rounded-full">
            <BookOpen className="w-12 h-12" />
          </div>
        </div>
        
        <h2 className="text-2xl font-bold text-neutral-800 mb-3">Tìm hiểu về cuộc đời và sự nghiệp của Bác</h2>
        <p className="text-neutral-500 leading-relaxed mb-6 text-sm">
          Nơi lưu giữ giá trị tư tưởng cao quý của Chủ tịch Hồ Chí Minh. Khám phá các tư liệu quý báu (Video, Sách, Truyện), tham gia các cuộc thi kiến thức đố vui nhận xu vàng và tôn vinh truyền thống dân tộc.
        </p>
        
        <div className="grid grid-cols-3 gap-4 py-3 bg-red-50/50 rounded-2xl border border-red-50">
          <div className="text-center">
            <span className="block text-xl font-bold text-red-600">Videos</span>
            <span className="text-xs text-neutral-500 font-semibold">Tư liệu động</span>
          </div>
          <div className="text-center border-x border-red-100">
            <span className="block text-xl font-bold text-amber-600">Sách &amp; Truyện</span>
            <span className="text-xs text-neutral-500 font-semibold font-sans">Văn bản ký sử</span>
          </div>
          <div className="text-center">
            <span className="block text-xl font-bold text-red-600">Đố Vui</span>
            <span className="text-xs text-neutral-500 font-semibold">Trả lời nhận xu</span>
          </div>
        </div>
      </motion.div>

      {/* Selection buttons layout */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2, duration: 0.5 }}
        className="flex flex-col sm:flex-row gap-6 w-full max-w-md px-4"
      >
        {/* User login access client */}
        <button
          onClick={() => onSelectRole("user")}
          id="btn-role-user"
          className="flex-1 flex items-center justify-center gap-3 bg-orange-600 text-white font-bold py-4 px-6 rounded-2xl shadow-sm hover:shadow-md hover:bg-orange-700 transition duration-300 transform hover:-translate-y-0.5 cursor-pointer text-lg font-sans"
        >
          <User className="w-5 h-5" />
          Người dùng
        </button>

        {/* Administrator login access control */}
        <button
          onClick={() => onSelectRole("admin")}
          id="btn-role-admin"
          className="flex-1 flex items-center justify-center gap-3 bg-yellow-400 text-red-800 font-bold py-4 px-6 rounded-2xl shadow-sm hover:shadow-md hover:bg-yellow-300 transition duration-300 transform hover:-translate-y-0.5 cursor-pointer text-lg font-sans"
        >
          <ShieldAlert className="w-5 h-5" />
          Quản trị viên
        </button>
      </motion.div>
    </div>
  );
}
