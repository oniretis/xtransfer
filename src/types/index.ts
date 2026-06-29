// User & Identity
export interface User {
  id: string;
  name: string;
  avatar?: string;
  status?: "online" | "offline" | "busy";
  publicKey?: string;
}

export interface LocalUser extends User {
  deviceId: string;
}

// Messages & Chat
export interface Message {
  id: string;
  peerId: string;
  content: string;
  type: "text" | "image" | "file" | "system";
  timestamp: number;
  read?: boolean;
}

export interface ChatMessage extends Message {
  sender: User;
}

// Notifications
export interface Notification {
  id: string;
  type: "message" | "call" | "file" | "system";
  title: string;
  message: string;
  timestamp: number;
  read?: boolean;
  data?: Record<string, any>;
}

// API Responses
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}

// File Transfer
export interface FileTransfer {
  id: string;
  name: string;
  size: number;
  type: string;
  progress: number;
  status: "pending" | "uploading" | "downloading" | "complete" | "error";
  peerId: string;
}

// App State
export interface AppState {
  localUser: LocalUser | null;
  peers: User[];
  initialized: boolean;
  error: string | null;
  unreadCounts: Record<string, number>;
  lastMessages: Record<string, Message>;
  fileServerPort: number;
}

// Peers & Discovery
export interface Peer {
  id: string;
  deviceId?: string;
  username: string;
  ip?: string;
  port?: number;
  online?: boolean;
  publicKey?: string;
  avatarUrl?: string;
  lastSeen?: number;
}

// Shared media
export interface SharedMedia {
  id: string;
  type: "image" | "video" | "file" | "audio" | "other";
  url: string;
  fileName?: string;
  size?: number;
  timestamp?: number;
  sender?: User;
}

// Session/encryption helpers
export interface SessionInfo {
  sessionId: string;
  peerId: string;
  establishedAt: number;
}

// File server / stored file result
export interface StoredFileResult {
  success: boolean;
  fileId?: string;
  path?: string;
}

export interface AutoDownloadResult {
  success: boolean;
  localPath?: string;
  message?: string;
}

export interface SaveFileResult {
  success: boolean;
  path?: string;
}

// File transfer types
export interface PrepareFileSendResult {
  transferId: string;
  chunks: number;
  fileName: string;
  size: number;
}

export interface PrepareFileReceiveResult {
  transferId: string;
  expectedChunks: number;
  fileName: string;
}

export interface FileChunk {
  index: number;
  data: string; // base64 or data URL
  size?: number;
}

export interface TransferProgress {
  transferId: string;
  sent: number;
  total: number;
  progress: number; // 0..1
  status: "pending" | "in_progress" | "complete" | "error";
}

// Settings, storage and misc
export type SettingValue =
  | string
  | number
  | boolean
  | Record<string, any>
  | null;

export interface StorageStats {
  total: number;
  used: number;
  free: number;
  files: number;
}

// Notes
export interface Note {
  id: string;
  title?: string;
  content: string;
  pinned?: boolean;
  createdAt: number;
  updatedAt?: number;
}

// Groups
export interface Group {
  id: string;
  name: string;
  memberIds: string[];
  memberNames: string[];
  createdAt?: number;
}

// Avatar/register results
export interface AvatarRegistrationResult {
  success: boolean;
  localPath?: string;
  fileId?: string;
}

// Signaling message
export interface SignalingMessage {
  from: string;
  to?: string;
  payload: any;
  type?: string;
}
