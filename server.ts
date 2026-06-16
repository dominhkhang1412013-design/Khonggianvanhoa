import express from "express";
import path from "path";
import fs from "fs";
import multer from "multer";
import { createServer as createViteServer } from "vite";
import { User, UploadedFile, Contest, Question, ContestReport, ParticipantReport, DatabaseState } from "./src/types";

// Setup storage and database paths
const UPLOADS_DIR = path.join(process.cwd(), "uploads");
const DB_FILE = path.join(process.cwd(), "db.json");

// Define extended schema adding participations to server state
interface ServerDatabaseState extends DatabaseState {
  participations: {
    userId: string;
    contestId: string;
    correctCount: number;
    incorrectCount: number;
    coinsEarned: number;
    timestamp: string;
  }[];
}

// Ensure uploads directory exists
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

// Load or initialize DB state
let dbState: ServerDatabaseState = {
  users: [],
  contests: [],
  files: [],
  reports: [],
  participations: [],
};

if (fs.existsSync(DB_FILE)) {
  try {
    const rawData = fs.readFileSync(DB_FILE, "utf-8");
    dbState = { ...dbState, ...JSON.parse(rawData) };
  } catch (error) {
    console.error("Error reading database file, resetting:", error);
  }
} else {
  fs.writeFileSync(DB_FILE, JSON.stringify(dbState, null, 2));
}

// Save database to disk on update
function saveDb() {
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(dbState, null, 2), "utf-8");
  } catch (error) {
    console.error("Failed to persist database changes:", error);
  }
}

// Name and normalization helper
function cleanUsername(fullName: string): string {
  return fullName
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/[^a-z0-9]/g, "")
    .trim();
}

const app = express();
app.use(express.json());

// Enable serving uploads synchronously
app.use("/uploads", express.static(UPLOADS_DIR));

// Setup multer physical storage setup
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, UPLOADS_DIR);
  },
  filename: (req, file, cb) => {
    // Prevent name collisions by prefixing date timestamp
    const uniquePrefix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    const sanitizedOriginalName = file.originalname.replace(/[^a-zA-Z0-9.\-_]/g, "_");
    cb(null, `${uniquePrefix}-${sanitizedOriginalName}`);
  },
});

// Create upload handler restricting individual files to 100MB
const upload = multer({
  storage,
  limits: { fileSize: 100 * 1024 * 1024 }, // 100 MB Limit
});

/* -------------------------------------------------------------
   API ENDPOINTS
   ------------------------------------------------------------- */

// Healthcheck
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", time: new Date().toISOString() });
});

// Fetch full dynamic landscape data (Sách, Truyện, Video, Bảng xếp hạng, vv.)
app.get("/api/public-data", (req, res) => {
  // Strip passwords before serving ranking/public screens
  const safeUsers = dbState.users.map(({ password, ...u }) => u);
  res.json({
    files: dbState.files,
    contests: dbState.contests,
    reports: dbState.reports,
    users: safeUsers,
  });
});

// User login endpoint checking by both clean username or exact display name
app.post("/api/auth/user-login", (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) {
    res.status(400).json({ error: "Vui lòng nhập tên người dùng và mật khẩu." });
    return;
  }

  const cleanTarget = cleanUsername(username);

  // Match either exact name, clean username, or exact username matches
  const foundUser = dbState.users.find((u) => {
    const isNameMatch = u.fullName.trim().toLowerCase() === username.trim().toLowerCase();
    const isCleanMatch = cleanUsername(u.fullName) === cleanTarget;
    const isUsernameMatch = u.username.toLowerCase() === username.trim().toLowerCase();
    return isNameMatch || isCleanMatch || isUsernameMatch;
  });

  if (!foundUser || foundUser.password !== password) {
    res.status(401).json({ error: "Tên đăng nhập hoặc mật khẩu không chính xác." });
    return;
  }

  res.json({
    id: foundUser.id,
    username: foundUser.username,
    fullName: foundUser.fullName,
    goldCoins: foundUser.goldCoins,
    completedContests: foundUser.completedContests,
  });
});

// Admin Authentication endpoint verify password matches 'dominhkhang'
app.post("/api/auth/admin-login", (req, res) => {
  const { password } = req.body;
  if (password === "dominhkhang") {
    res.json({ ok: true, role: "admin" });
  } else {
    res.status(401).json({ error: "Mật khẩu quản trị viên không chính xác." });
  }
});

// User Management: Fetch all original entries including passwords for Admin View
app.get("/api/admin/users", (req, res) => {
  res.json(dbState.users);
});

// Create User account (No sample content pre-generation)
app.post("/api/admin/users/create", (req, res) => {
  const { fullName, password } = req.body;
  if (!fullName || !password) {
    res.status(400).json({ error: "Vui lòng điền đầy đủ họ tên và mật khẩu." });
    return;
  }

  const trimmedName = fullName.trim();
  let baseUsername = cleanUsername(trimmedName);
  if (!baseUsername) {
    baseUsername = "nguoidung";
  }

  // Ensure unique username
  let username = baseUsername;
  let counter = 1;
  while (dbState.users.some((u) => u.username === username)) {
    username = `${baseUsername}${counter}`;
    counter++;
  }

  const newUser: User = {
    id: "user-" + Date.now() + "-" + Math.round(Math.random() * 1000),
    username,
    fullName: trimmedName,
    password: password.trim(),
    goldCoins: 0,
    completedContests: [],
  };

  dbState.users.push(newUser);
  saveDb();

  res.status(201).json(newUser);
});

// Delete User account
app.delete("/api/admin/users/:id", (req, res) => {
  const userId = req.params.id;
  const exists = dbState.users.some((u) => u.id === userId);

  if (!exists) {
    res.status(404).json({ error: "Không tìm thấy tài khoản người dùng." });
    return;
  }

  dbState.users = dbState.users.filter((u) => u.id !== userId);
  // Also clean relative participations Ledger to keep consistency
  dbState.participations = dbState.participations.filter((p) => p.userId !== userId);
  saveDb();

  res.json({ message: "Đã xóa tài khoản thành công." });
});

// File Management: Upload category documents, videos or images
app.post("/api/admin/upload", (req, res) => {
  upload.single("file")(req, res, (err) => {
    if (err instanceof multer.MulterError) {
      if (err.code === "LIMIT_FILE_SIZE") {
        res.status(400).json({ error: "Không thể tải lên tệp tin! Dung lượng vượt quá tối đa cho phép là 100 MB." });
        return;
      }
      res.status(400).json({ error: `Lỗi tải lên: ${err.message}` });
      return;
    } else if (err) {
      res.status(500).json({ error: "Lỗi lưu trữ tệp trên máy chủ." });
      return;
    }

    if (!req.file) {
      res.status(400).json({ error: "Vui lòng chọn một tệp hợp lệ để tải lên." });
      return;
    }

    const { category } = req.body;
    if (!category || !["video", "book", "story"].includes(category)) {
      res.status(400).json({ error: "Danh mục tài liệu không hợp lệ." });
      return;
    }

    // Classify file type: 'video' | 'document' | 'image'
    const mimetype = req.file.mimetype;
    let fileType: "video" | "document" | "image" = "document";
    if (mimetype.startsWith("video/")) {
      fileType = "video";
    } else if (mimetype.startsWith("image/")) {
      fileType = "image";
    }

    const newFile: UploadedFile = {
      id: "file-" + Date.now() + "-" + Math.round(Math.random() * 1000),
      fileName: req.file.originalname,
      category: category as "video" | "book" | "story",
      fileType,
      fileSize: req.file.size,
      uploadTime: new Date().toISOString(),
      filePath: `/uploads/${req.file.filename}`,
    };

    dbState.files.push(newFile);
    saveDb();

    res.status(201).json(newFile);
  });
});

// File Management: Delete resource
app.delete("/api/admin/files/:id", (req, res) => {
  const fileId = req.params.id;
  const fileIndex = dbState.files.findIndex((f) => f.id === fileId);

  if (fileIndex === -1) {
    res.status(404).json({ error: "Không tìm thấy tệp tài liệu này." });
    return;
  }

  const fileMetadata = dbState.files[fileIndex];
  // Extract real physical file name and delete it
  const urlParts = fileMetadata.filePath.split("/uploads/");
  if (urlParts.length === 2) {
    const physicalPath = path.join(UPLOADS_DIR, urlParts[1]);
    if (fs.existsSync(physicalPath)) {
      try {
        fs.unlinkSync(physicalPath);
      } catch (err) {
        console.error("Failed to delete physical file:", err);
      }
    }
  }

  dbState.files.splice(fileIndex, 1);
  saveDb();

  res.json({ message: "Xóa tài liệu thành công." });
});

// Contest Management: Create Contest with dynamic questions
app.post("/api/admin/contests", (req, res) => {
  const { title, description, questions } = req.body;
  if (!title || !questions || !Array.isArray(questions) || questions.length === 0) {
    res.status(400).json({ error: "Thông tin cuộc thi không hợp lệ hoặc thiếu câu hỏi." });
    return;
  }

  const formattedQuestions: Question[] = questions.map((q: any, idx: number) => ({
    id: q.id || `q-${idx}-${Date.now()}-${Math.round(Math.random() * 1000)}`,
    questionText: q.questionText || "",
    optionA: q.optionA || "",
    optionB: q.optionB || "",
    optionC: q.optionC || "",
    optionD: q.optionD || "",
    correctOption: q.correctOption || "A",
  }));

  const newContest: Contest = {
    id: "contest-" + Date.now() + "-" + Math.round(Math.random() * 1000),
    title: title.trim() || "Cuộc thi trả lời câu hỏi",
    description: (description || "").trim(),
    questions: formattedQuestions,
    status: "active",
    createdAt: new Date().toISOString(),
  };

  dbState.contests.push(newContest);
  saveDb();

  res.status(201).json(newContest);
});

// Contest Submission Participate Endpoint
app.post("/api/user/contests/participate", (req, res) => {
  const { userId, contestId, correctCount, incorrectCount, coinsEarned } = req.body;

  if (!userId || !contestId) {
    res.status(400).json({ error: "Dữ liệu gửi lên bị thiếu." });
    return;
  }

  // Find contest
  const contest = dbState.contests.find((c) => c.id === contestId);
  if (!contest) {
    res.status(404).json({ error: "Không tìm thấy cuộc thi." });
    return;
  }

  if (contest.status === "ended") {
    res.status(403).json({ error: "Cuộc thi này đã kết thúc, không thể tham gia." });
    return;
  }

  // Find user
  const user = dbState.users.find((u) => u.id === userId);
  if (!user) {
    res.status(404).json({ error: "Không tìm thấy tài khoản người dùng." });
    return;
  }

  // Prevent multiple entries to the same contest
  if (user.completedContests.includes(contestId)) {
    res.status(403).json({ error: "Bạn đã tham gia cuộc thi này rồi." });
    return;
  }

  // Register in user Completed list
  user.completedContests.push(contestId);
  // Award coins (allowed to go negative as requested)
  user.goldCoins += Number(coinsEarned);

  // Store detailed participation log
  dbState.participations.push({
    userId,
    contestId,
    correctCount: Number(correctCount),
    incorrectCount: Number(incorrectCount),
    coinsEarned: Number(coinsEarned),
    timestamp: new Date().toISOString(),
  });

  saveDb();

  res.json({
    message: "Nộp bài thành công!",
    userCoins: user.goldCoins,
    userCompleted: user.completedContests,
  });
});

// Contest Management: End Contest & Generate summary report
app.post("/api/admin/contests/:id/end", (req, res) => {
  const contestId = req.params.id;
  const contestIndex = dbState.contests.findIndex((c) => c.id === contestId);

  if (contestIndex === -1) {
    res.status(404).json({ error: "Không tìm thấy cuộc thi." });
    return;
  }

  const contest = dbState.contests[contestIndex];
  contest.status = "ended";
  contest.endedAt = new Date().toISOString();

  // Aggregate user participations for reports
  const relevantParticipations = dbState.participations.filter((p) => p.contestId === contestId);

  const participantReports: ParticipantReport[] = relevantParticipations.map((p) => {
    const user = dbState.users.find((u) => u.id === p.userId);
    return {
      userId: p.userId,
      fullName: user ? user.fullName : "Người dùng ẩn danh",
      correctCount: p.correctCount,
      incorrectCount: p.incorrectCount,
      finalCoins: user ? user.goldCoins : p.coinsEarned,
    };
  });

  // Create document entry
  const newReport: ContestReport = {
    id: contestId, // Reuse same ID mapping
    contestId,
    contestTitle: contest.title,
    endedAt: contest.endedAt,
    participants: participantReports,
  };

  // Add or update reports lists
  dbState.reports = dbState.reports.filter((r) => r.contestId !== contestId);
  dbState.reports.push(newReport);

  // Important: Clean up coins of all actual participants to 0 as specified:
  // "Sau khi tổng kết, đặt lại số xu vàng của tất cả người tham gia về 0."
  relevantParticipations.forEach((p) => {
    const user = dbState.users.find((u) => u.id === p.userId);
    if (user) {
      user.goldCoins = 0;
    }
  });

  saveDb();

  res.json({
    message: "Cuộc thi đã kết thúc. Đã xuất báo cáo tổng kết và đặt lại điểm số xu vàng của người tham gia về 0.",
    report: newReport,
  });
});

// Contest Management: Delete Contest
app.delete("/api/admin/contests/:id", (req, res) => {
  const contestId = req.params.id;
  const contestExists = dbState.contests.some((c) => c.id === contestId);

  if (!contestExists) {
    res.status(404).json({ error: "Không tìm thấy cuộc thi này." });
    return;
  }

  // Retrieve participants for this contest to reset their coins to 0
  const relevantParticipations = dbState.participations.filter((p) => p.contestId === contestId);
  relevantParticipations.forEach((p) => {
    const user = dbState.users.find((u) => u.id === p.userId);
    if (user) {
      user.goldCoins = 0;
    }
  });

  // Delete everything connected
  dbState.contests = dbState.contests.filter((c) => c.id !== contestId);
  dbState.reports = dbState.reports.filter((r) => r.contestId !== contestId);
  dbState.participations = dbState.participations.filter((p) => p.contestId !== contestId);

  // Clean user completed list references
  dbState.users.forEach((u) => {
    u.completedContests = u.completedContests.filter((id) => id !== contestId);
  });

  saveDb();

  res.json({ message: "Xóa cuộc thi thành công. Lịch sử đã bị thu hồi và xu vàng người tham gia đã hoàn trả về 0." });
});

/* -------------------------------------------------------------
   VITE DEV ENVIRONMENT INTERCEPT / PRODUCTION SERVING
   ------------------------------------------------------------- */
async function runServer() {
  const PORT = 3000;

  if (process.env.NODE_ENV !== "production") {
    // Development middleware integration
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    // Production statics files fallback
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[Culture Space] Express server is live at http://0.0.0.0:${PORT}`);
  });
}

runServer().catch((err) => {
  console.error("Failed to start Culture Space full-stack server:", err);
});
