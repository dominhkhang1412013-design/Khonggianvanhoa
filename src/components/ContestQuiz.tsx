/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import { User, Timer, Award, AlertTriangle, ArrowRight, CheckCircle2, Check, X } from "lucide-react";
import { Contest, Question } from "../types";

interface ContestQuizProps {
  contest: Contest;
  userId: string;
  onFinish: (correctCount: number, incorrectCount: number, coinsEarned: number) => void;
  onCancel: () => void;
}

export default function ContestQuiz({ contest, userId, onFinish, onCancel }: ContestQuizProps) {
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [timeLeft, setTimeLeft] = useState(20);
  const [selectedOption, setSelectedOption] = useState<'A' | 'B' | 'C' | 'D' | null>(null);
  const [isAnswered, setIsAnswered] = useState(false);
  const [isExpired, setIsExpired] = useState(false);
  const [correctCount, setCorrectCount] = useState(0);
  const [incorrectCount, setIncorrectCount] = useState(0);
  const [coinsEarned, setCoinsEarned] = useState(0);
  const [quizFinished, setQuizFinished] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submissionError, setSubmissionError] = useState<string | null>(null);

  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const autoNextTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const questions = contest.questions;
  const currentQuestion = questions[currentQuestionIndex];

  // Start countdown for the current question
  useEffect(() => {
    if (quizFinished || isAnswered || isExpired) return;

    setTimeLeft(20);

    timerRef.current = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timerRef.current!);
          handleTimeExpire();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [currentQuestionIndex, isAnswered, isExpired, quizFinished]);

  // Clean-up on unmount
  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (autoNextTimeoutRef.current) clearTimeout(autoNextTimeoutRef.current);
    };
  }, []);

  // Handle timer expiration (No response within 20s)
  const handleTimeExpire = () => {
    setIsExpired(true);
    // Deduct 1 coin
    setCoinsEarned((prev) => prev - 1);
    setIncorrectCount((prev) => prev + 1);

    // After 1 second automatically proceed to next question
    autoNextTimeoutRef.current = setTimeout(() => {
      moveToNextQuestion();
    }, 1200);
  };

  // Handle options select
  const handleOptionSelect = (option: 'A' | 'B' | 'C' | 'D') => {
    if (isAnswered || isExpired) return; // Prevent double clicking

    // Stop primary timer
    if (timerRef.current) clearInterval(timerRef.current);

    setSelectedOption(option);
    setIsAnswered(true);

    const isCorrect = option === currentQuestion.correctOption;

    if (isCorrect) {
      setCorrectCount((prev) => prev + 1);
      setCoinsEarned((prev) => prev + 1);
    } else {
      setIncorrectCount((prev) => prev + 1);
      setCoinsEarned((prev) => prev - 1);
    }
  };

  // Skip to next question or complete quiz
  const moveToNextQuestion = () => {
    // Reset state parameters for the next question
    setSelectedOption(null);
    setIsAnswered(false);
    setIsExpired(false);

    if (currentQuestionIndex + 1 < questions.length) {
      setCurrentQuestionIndex((prev) => prev + 1);
    } else {
      setQuizFinished(true);
    }
  };

  // Submit results to backend server database
  const handleFinishQuiz = async () => {
    setSubmitting(true);
    setSubmissionError(null);

    try {
      const response = await fetch("/api/user/contests/participate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId,
          contestId: contest.id,
          correctCount,
          incorrectCount,
          coinsEarned,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        setSubmissionError(data.error || "Gặp lỗi khi lưu trữ kết quả thi.");
      } else {
        onFinish(correctCount, incorrectCount, coinsEarned);
      }
    } catch (err) {
      console.error(err);
      setSubmissionError("Không thể gửi dữ liệu lên máy chủ. Đang cố lưu trực tiếp...");
    } finally {
      setSubmitting(false);
    }
  };

  // Format choice texts
  const getChoiceText = (opt: 'A' | 'B' | 'C' | 'D') => {
    if (opt === 'A') return currentQuestion.optionA;
    if (opt === 'B') return currentQuestion.optionB;
    if (opt === 'C') return currentQuestion.optionC;
    return currentQuestion.optionD;
  };

  if (quizFinished) {
    return (
      <div className="max-w-xl mx-auto bg-white border border-red-100 rounded-3xl shadow-xl p-8 my-8 text-center">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5 }}
        >
          <div className="inline-flex items-center justify-center w-20 h-20 bg-emerald-100 text-emerald-600 rounded-full mb-6 relative">
            <CheckCircle2 className="w-12 h-12" />
          </div>

          <h2 className="text-3xl font-extrabold text-neutral-800 mb-2 font-sans">Hoàn thành!</h2>
          <p className="text-neutral-500 mb-8 max-w-sm mx-auto text-sm font-sans">
            Chúc mừng bạn đã hoàn thành loạt câu hỏi trong cuộc thi <strong>“{contest.title}”</strong>. Kết quả thi đã được ghi nhận.
          </p>

          <div className="grid grid-cols-3 gap-4 mb-8 bg-neutral-50 p-6 rounded-2xl border border-neutral-100">
            <div>
              <span className="block text-2xl font-bold text-emerald-600">{correctCount}</span>
              <span className="text-xs text-neutral-500 font-semibold">Trả lời Đúng</span>
            </div>
            <div className="border-x border-neutral-200">
              <span className="block text-2xl font-bold text-red-500">{incorrectCount}</span>
              <span className="text-xs text-neutral-500 font-semibold">Trả lời Sai / Quá giờ</span>
            </div>
            <div>
              <span className={`block text-2xl font-bold ${coinsEarned >= 0 ? 'text-amber-500' : 'text-neutral-600'}`}>
                {coinsEarned >= 0 ? `+${coinsEarned}` : coinsEarned}
              </span>
              <span className="text-xs text-neutral-500 font-semibold">Xu Vàng Ghi Nhận</span>
            </div>
          </div>

          {submissionError && (
            <div className="mb-6 p-4 bg-red-50 text-red-700 rounded-2xl text-xs flex items-center gap-2 border border-red-100">
              <AlertTriangle className="w-5 h-5 flex-shrink-0" />
              <div className="text-left font-medium">{submissionError}</div>
            </div>
          )}

          <div className="flex flex-col gap-3">
            <button
              onClick={handleFinishQuiz}
              disabled={submitting}
              id="btn-quiz-finish-confirm"
              className="w-full bg-red-600 text-white font-bold py-4 rounded-xl shadow-md shadow-red-200 hover:bg-red-700 transition cursor-pointer flex justify-center items-center gap-2 text-base"
            >
              {submitting ? "Đang xử lý lưu kết quả..." : "Xác nhận & Lưu điểm số"}
            </button>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-4 my-6">
      {/* Quiz Top Status Rail */}
      <div className="flex items-center justify-between mb-4 bg-red-50 py-3 px-5 rounded-2xl border border-red-100/50">
        <div className="flex items-center gap-2 text-red-800">
          <Award className="w-5 h-5 text-amber-500" />
          <span className="font-bold text-sm tracking-wide">
            {contest.title}
          </span>
        </div>
        <div className="font-bold text-xs bg-red-200/50 text-red-800 px-3 py-1 rounded-full">
          Câu {currentQuestionIndex + 1} / {questions.length}
        </div>
      </div>

      {/* Main card */}
      <div className="bg-white border border-red-100 rounded-3xl shadow-lg p-6 md:p-8 relative overflow-hidden">
        {/* Animated Progress bar */}
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-neutral-100">
          <div 
            className="h-full bg-gradient-to-r from-red-600 to-amber-500 transition-all duration-300"
            style={{ width: `${((currentQuestionIndex) / questions.length) * 100}%` }}
          ></div>
        </div>

        {/* Circular Countdown Timer */}
        <div className="flex justify-between items-center mb-6">
          <div className="flex items-center gap-2">
            <span className="text-sm font-bold text-neutral-400">Tích lũy:</span>
            <span className={`text-base font-extrabold px-3 py-1 rounded-full text-white ${coinsEarned >= 0 ? 'bg-amber-500' : 'bg-red-500'}`}>
              {coinsEarned >= 0 ? `+${coinsEarned}` : coinsEarned} xu
            </span>
          </div>

          {/* Time Dial */}
          <div className="flex items-center gap-2">
            <Timer className={`w-5 h-5 ${timeLeft <= 5 ? "text-red-500 animate-pulse" : "text-amber-500"}`} />
            <div className={`text-xl font-black font-mono space-x-1 ${timeLeft <= 5 ? "text-red-500" : "text-neutral-700"}`}>
              {timeLeft} <span className="text-xs font-bold font-sans">giây</span>
            </div>
            
            {/* Visual Progress ring */}
            <div className="w-10 h-10 relative">
              <svg className="w-10 h-10 transform -rotate-90">
                <circle
                  cx="20"
                  cy="20"
                  r="16"
                  className="stroke-neutral-100 fill-none"
                  strokeWidth="3.5"
                />
                <circle
                  cx="20"
                  cy="20"
                  r="16"
                  className={`fill-none transition-all duration-1000 ${
                    timeLeft <= 5 ? "stroke-red-500" : timeLeft <= 10 ? "stroke-amber-500" : "stroke-green-500"
                  }`}
                  strokeWidth="3.5"
                  strokeDasharray={`${2 * Math.PI * 16}`}
                  strokeDashoffset={`${2 * Math.PI * 16 * (1 - timeLeft / 20)}`}
                />
              </svg>
            </div>
          </div>
        </div>

        {/* Question display */}
        <div className="mb-8">
          <p className="text-neutral-500 text-xs font-bold uppercase tracking-wider mb-2 font-sans">Nội dung câu hỏi</p>
          <h3 className="text-xl md:text-2xl font-bold text-neutral-800 leading-snug">
            {currentQuestion.questionText}
          </h3>
        </div>

        {/* Answer choices */}
        <div className="space-y-4">
          {(['A', 'B', 'C', 'D'] as const).map((option) => {
            const isCorrect = option === currentQuestion.correctOption;
            const isSelected = selectedOption === option;
            
            // Determinate rendering colors based on response status
            let btnStyle = "bg-neutral-50 border-neutral-200 hover:bg-neutral-100 hover:border-neutral-300 text-neutral-800";
            let iconElement = null;

            if (isAnswered) {
              if (isCorrect) {
                // Correct answer glows green (both for correct selection and incorrect preview)
                btnStyle = "bg-emerald-500 border-emerald-500 text-white shadow-md shadow-emerald-100";
                iconElement = <Check className="w-5 h-5" />;
              } else if (isSelected) {
                // Incorrect chosen turns red
                btnStyle = "bg-red-600 border-red-600 text-white shadow-md shadow-red-100";
                iconElement = <X className="w-5 h-5" />;
              } else {
                btnStyle = "bg-neutral-50 border-neutral-100 text-neutral-400 opacity-60";
              }
            } else if (isExpired) {
              if (isCorrect) {
                // Expired shows correct answer automatically in green
                btnStyle = "bg-emerald-500 border-emerald-500 text-white shadow-md shadow-emerald-100";
                iconElement = <Check className="w-5 h-5" />;
              } else {
                btnStyle = "bg-neutral-50 border-neutral-100 text-neutral-400 opacity-60";
              }
            }

            return (
              <button
                key={option}
                onClick={() => handleOptionSelect(option)}
                disabled={isAnswered || isExpired}
                id={`btn-quiz-option-${option}`}
                className={`w-full flex items-center justify-between text-left p-4 rounded-2xl border-2 font-medium text-sm md:text-base/relaxed transition duration-200 cursor-pointer ${btnStyle}`}
              >
                <div className="flex items-center gap-3">
                  <span className={`inline-flex items-center justify-center w-8 h-8 rounded-full font-bold text-xs uppercase flex-shrink-0 ${
                    isAnswered || isExpired
                      ? "bg-black/10 text-current"
                      : "bg-red-100 text-red-700"
                  }`}>
                    {option}
                  </span>
                  <span>{getChoiceText(option)}</span>
                </div>
                {iconElement && <div className="ml-3 flex-shrink-0">{iconElement}</div>}
              </button>
            );
          })}
        </div>

        {/* Expired prompt or proceed action button */}
        <div className="mt-8 pt-6 border-t border-neutral-100 flex items-center justify-between">
          <div>
            {isExpired && (
              <span className="text-red-500 font-bold text-sm flex items-center gap-1.5 animate-bounce">
                <AlertTriangle className="w-4 h-4" /> Hết 20 giây! Tự động trừ 1 xu vàng
              </span>
            )}
            {isAnswered && (
              <span className={`font-bold text-sm ${selectedOption === currentQuestion.correctOption ? "text-emerald-600" : "text-red-500"}`}>
                {selectedOption === currentQuestion.correctOption ? "Chính xác! (+1 xu vàng)" : "Chưa chính xác! (-1 xu vàng)"}
              </span>
            )}
          </div>

          {(isAnswered) && (
            <button
              onClick={moveToNextQuestion}
              id="btn-quiz-next"
              className="bg-neutral-900 text-white font-bold py-2.5 px-5 rounded-full hover:bg-neutral-800 transition flex items-center gap-2 cursor-pointer text-xs uppercase"
            >
              {currentQuestionIndex + 1 === questions.length ? "Hoàn thành" : "Tiếp theo"}{" "}
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      <div className="text-center mt-6">
        <button
          onClick={onCancel}
          id="btn-quiz-leave"
          className="text-neutral-500 hover:text-neutral-700 font-bold text-xs uppercase select-none transition cursor-pointer"
        >
          Hủy thi &amp; Thoát ra ngoài
        </button>
      </div>
    </div>
  );
}
