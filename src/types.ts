/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface User {
  id: string;
  username: string;
  fullName: string;
  password?: string; // Optional so we can strip it when sending user details to client-side rankings/lists if desired
  goldCoins: number;
  completedContests: string[]; // List of contest IDs the user has completed
}

export interface UploadedFile {
  id: string;
  fileName: string;
  category: 'video' | 'book' | 'story';
  fileType: 'video' | 'document' | 'image';
  fileSize: number; // in bytes
  uploadTime: string; // ISO string
  filePath: string; // relative url to fetch the file
}

export interface Question {
  id: string;
  questionText: string;
  optionA: string;
  optionB: string;
  optionC: string;
  optionD: string;
  correctOption: 'A' | 'B' | 'C' | 'D';
}

export interface Contest {
  id: string;
  title: string;
  description: string;
  questions: Question[];
  status: 'active' | 'ended';
  createdAt: string;
  endedAt?: string;
}

export interface ParticipantReport {
  userId: string;
  fullName: string;
  correctCount: number;
  incorrectCount: number;
  finalCoins: number;
}

export interface ContestReport {
  id: string; // Report ID (same as contestId or unique)
  contestId: string;
  contestTitle: string;
  endedAt: string;
  participants: ParticipantReport[];
}

export interface DatabaseState {
  users: User[];
  contests: Contest[];
  files: UploadedFile[];
  reports: ContestReport[];
}
