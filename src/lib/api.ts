// src/lib/api.ts
// Tauri IPC wrapper – all backend communication goes through here

declare global {
  interface Window {
    __TAURI__?: unknown;
  }
}

import type {
  User,
  LocalUser,
  Message,
  Peer,
  SharedMedia,
  SessionInfo,
  StoredFileResult,
  AutoDownloadResult,
  SaveFileResult,
  PrepareFileSendResult,
  PrepareFileReceiveResult,
  FileChunk,
  TransferProgress,
  SettingValue,
  StorageStats,
  Note,
  Group,
  AvatarRegistrationResult,
  SignalingMessage,
} from "../types";

const isTauri = typeof window !== "undefined" && window.__TAURI__;

async function invoke<T = any>(
  cmd: string,
  args: Record<string, unknown> = {},
): Promise<T> {
  if (isTauri) {
    const { invoke: tauriInvoke } = await import("@tauri-apps/api/core");
    return tauriInvoke(cmd, args) as Promise<T>;
  }
  console.warn(`[mock] ${cmd}`, args);
  return Promise.resolve(null as unknown as T);
}

async function listen<T = any>(
  event: string,
  handler: (payload: T) => void,
): Promise<() => Promise<void> | void> {
  if (isTauri) {
    const { listen: tauriListen } = await import("@tauri-apps/api/event");
    const unlisten = await tauriListen<{ payload: T } | any>(event, (e) =>
      handler(e.payload),
    );
    return unlisten;
  }
  return () => Promise.resolve();
}

// ============ INITIALIZATION ============
export const initApp = (): Promise<void> => invoke("init_app");

// ============ USER ============
export const createUser = (
  username: string,
  avatarPath: string | null = null,
  bio: string | null = null,
  designation: string | null = null,
): Promise<User> =>
  invoke<User>("create_user", {
    input: { username, avatar_path: avatarPath, bio, designation },
  });

export const getUser = (id: string): Promise<User> =>
  invoke<User>("get_user", { id });
export const getAllUsers = (): Promise<User[]> =>
  invoke<User[]>("get_all_users");
export const getLocalUser = (): Promise<LocalUser> =>
  invoke<LocalUser>("get_local_user");
export const saveAvatar = (imageData: string): Promise<string> =>
  invoke<string>("save_avatar", { imageData });
export const deleteUser = (userId: string): Promise<void> =>
  invoke("delete_user", { userId });

// ============ MESSAGES ============
export const sendMessage = (
  receiverId: string,
  content: string,
  messageType: string = "text",
  filePath: string | null = null,
): Promise<Message> =>
  invoke<Message>("send_message", {
    input: {
      receiver_id: receiverId,
      content,
      message_type: messageType,
      file_path: filePath,
    },
  });

export const getMessages = (
  peerId: string,
  limit: number = 100,
): Promise<Message[]> => invoke<Message[]>("get_messages", { peerId, limit });

export const getMessagesPaginated = (
  peerId: string,
  before: string | null = null,
  limit: number = 50,
): Promise<Message[]> =>
  invoke<Message[]>("get_messages_paginated", { peerId, before, limit });

export const getNewMessagesSince = (
  peerId: string,
  since: number,
): Promise<Message[]> =>
  invoke<Message[]>("get_new_messages_since", { peerId, since });

export const markMessageRead = (messageId: string): Promise<void> =>
  invoke("mark_message_read", { messageId });
export const markMessagesReadFromPeer = (peerId: string): Promise<void> =>
  invoke("mark_messages_read_from_peer", { peerId });
export const getUnreadCount = (): Promise<number> => invoke("get_unread_count");
export const getUnreadCountFromPeer = (peerId: string): Promise<number> =>
  invoke("get_unread_count_from_peer", { peerId });
export const getLastMessages = (): Promise<Record<string, Message>> =>
  invoke<Record<string, Message>>("get_last_messages");
export const getSharedMedia = (
  peerId: string,
  mediaType: string | null = null,
): Promise<SharedMedia[]> =>
  invoke<SharedMedia[]>("get_shared_media", { peerId, mediaType });
export const getUsersWithMessages = (): Promise<User[]> =>
  invoke<User[]>("get_users_with_messages");
export const deleteMessage = (messageId: string): Promise<void> =>
  invoke("delete_message", { messageId });
export const deleteAllMessagesWithPeer = (peerId: string): Promise<void> =>
  invoke("delete_all_messages_with_peer", { peerId });

// ============ CHAT RELAY ============
export const relayChatMessage = (
  peerId: string,
  messageId: string,
  content: string,
  messageType: string = "text",
  senderName: string = "",
): Promise<void> =>
  invoke("relay_chat_message", {
    peerId,
    messageId,
    content,
    messageType,
    senderName,
  });

export const markMessageDelivered = (messageId: string): Promise<void> =>
  invoke("mark_message_delivered", { messageId });
export const getUndeliveredMessagesForPeer = (
  peerId: string,
): Promise<Message[]> =>
  invoke<Message[]>("get_undelivered_messages_for_peer", { peerId });

// ============ DISCOVERY ============
export const startDiscovery = (username: string, port: number): Promise<void> =>
  invoke("start_discovery", { username, port });
export const stopDiscovery = (): Promise<void> => invoke("stop_discovery");
export const getPeers = (): Promise<Peer[]> => invoke<Peer[]>("get_peers");
export const getOnlinePeers = (): Promise<Peer[]> =>
  invoke<Peer[]>("get_online_peers");
export const restartDiscovery = (
  username: string,
  port: number,
): Promise<void> => invoke("restart_discovery", { username, port });

// ============ SIGNALING ============
export const startSignaling = (port: number = 45678): Promise<void> =>
  invoke("start_signaling", { port });
export const registerPeer = (
  peerId: string,
  ip: string,
  port: number,
): Promise<void> => invoke("register_peer", { peerId, ip, port });
export const sendSignalingMessage = (
  peerId: string,
  message: string,
): Promise<void> => invoke("send_signaling_message", { peerId, message });

// ============ ENCRYPTION ============
export const establishSession = (
  peerId: string,
  peerPublicKey: string,
): Promise<SessionInfo> =>
  invoke<SessionInfo>("establish_session", { peerId, peerPublicKey });
export const encryptMessage = (
  peerId: string,
  message: string,
): Promise<string> => invoke<string>("encrypt_message", { peerId, message });
export const decryptMessage = (
  peerId: string,
  envelope: string,
): Promise<string> => invoke("decrypt_message", { peerId, envelope });
export const getPublicKey = (): Promise<string> => invoke("get_public_key");

// ============ FILE SERVER ============
export const storeSharedFile = (
  fileId: string,
  dataUrl: string,
  fileName: string,
): Promise<StoredFileResult> =>
  invoke<StoredFileResult>("store_shared_file", { fileId, dataUrl, fileName });
export const getFileServerPort = (): Promise<number> =>
  invoke("get_file_server_port");

export const readFileAsDataUrl = (fileId: string): Promise<string> =>
  invoke("read_file_as_data_url", { fileId, file_id: fileId });

// ============ FILE DOWNLOAD & MANAGEMENT ============
export const autoDownloadFile = (
  url: string,
  senderName: string,
  fileName: string,
  fileType: string,
  messageId: string | null = null,
): Promise<AutoDownloadResult> =>
  invoke<AutoDownloadResult>("auto_download_file", {
    url,
    senderName,
    fileName,
    fileType,
    messageId,
  });

export const openFileLocation = (path: string): Promise<void> =>
  invoke("open_file_location", { path });
export const saveFileWithDialog = (
  url: string,
  defaultName: string,
): Promise<SaveFileResult> =>
  invoke<SaveFileResult>("save_file_with_dialog", { url, defaultName });
export const renameUserDownloadFolder = (
  oldName: string,
  newName: string,
): Promise<void> => invoke("rename_user_download_folder", { oldName, newName });
export const getPingoDownloadsBase = (): Promise<string> =>
  invoke("get_pingo_downloads_base");
export const checkFileDownloaded = (
  senderName: string,
  fileName: string,
  fileType: string,
): Promise<boolean> =>
  invoke("check_file_downloaded", { senderName, fileName, fileType });
export const getLocalFileUrl = (fileId: string): Promise<string> =>
  invoke("get_local_file_url", { fileId });
export const getSharedFilePath = (fileId: string): Promise<string> =>
  invoke("get_shared_file_path", { fileId, file_id: fileId });

// ============ FILE TRANSFER ============
export const prepareFileSend = (
  filePath: string,
): Promise<PrepareFileSendResult> =>
  invoke<PrepareFileSendResult>("prepare_file_send", { filePath });
export const prepareFileReceive = (
  metadata: Record<string, unknown>,
): Promise<PrepareFileReceiveResult> =>
  invoke<PrepareFileReceiveResult>("prepare_file_receive", { metadata });
export const getFileChunk = (
  transferId: string,
  chunkIndex: number,
): Promise<FileChunk> =>
  invoke<FileChunk>("get_file_chunk", { transferId, chunkIndex });
export const receiveFileChunk = (chunk: FileChunk): Promise<void> =>
  invoke("receive_file_chunk", { chunk });
export const getTransferProgress = (
  transferId: string,
): Promise<TransferProgress> =>
  invoke<TransferProgress>("get_transfer_progress", { transferId });
export const getMissingChunks = (transferId: string): Promise<number[]> =>
  invoke("get_missing_chunks", { transferId });
export const completeTransfer = (transferId: string): Promise<void> =>
  invoke("complete_transfer", { transferId });
export const cancelTransfer = (transferId: string): Promise<void> =>
  invoke("cancel_transfer", { transferId });

// ============ SETTINGS ============
export const setSetting = (key: string, value: SettingValue): Promise<void> =>
  invoke("set_setting", { key, value });
export const getSetting = (key: string): Promise<SettingValue> =>
  invoke<SettingValue>("get_setting", { key });
export const getAllSettings = (): Promise<Record<string, SettingValue>> =>
  invoke<Record<string, SettingValue>>("get_all_settings");

// ============ NOTIFICATIONS ============
export const toggleNotificationsMute = (): Promise<boolean> =>
  invoke("toggle_notifications_mute");
export const isNotificationsMuted = (): Promise<boolean> =>
  invoke("is_notifications_muted");

// ============ WINDOW ============
export const minimizeToTray = (): Promise<void> => invoke("minimize_to_tray");
export const showWindow = (): Promise<void> => invoke("show_window");
export const isWindowVisible = (): Promise<boolean> =>
  invoke("is_window_visible");

// ============ UTILITY ============
export const getDeviceId = (): Promise<string> => invoke("get_device_id");
export const generateUuid = (): Promise<string> => invoke("generate_uuid");
export const getTimestamp = (): Promise<number> => invoke("get_timestamp");
export const appendDevLog = (message: string): Promise<void> =>
  invoke("append_dev_log", { message });
export const getDownloadsDir = (): Promise<string> =>
  invoke("get_downloads_dir");
export const getStorageStats = (): Promise<StorageStats> =>
  invoke<StorageStats>("get_storage_stats");
export const upsertPeerUser = (
  deviceId: string,
  username: string,
  publicKey: string | null = null,
): Promise<Peer> =>
  invoke<Peer>("upsert_peer_user", { deviceId, username, publicKey });

// ============ NOTES ============
export const saveNote = (input: Partial<Note>): Promise<Note> =>
  invoke<Note>("save_note", { input });
export const getAllNotes = (): Promise<Note[]> =>
  invoke<Note[]>("get_all_notes");
export const deleteNote = (id: string): Promise<void> =>
  invoke("delete_note", { id });
export const toggleNotePin = (id: string): Promise<void> =>
  invoke("toggle_note_pin", { id });

// ============ GROUPS ============
export const createGroup = (
  name: string,
  memberIds: string[],
  memberNames: string[],
): Promise<Group> =>
  invoke<Group>("create_group", {
    input: { name, member_ids: memberIds, member_names: memberNames },
  });
export const getGroups = (): Promise<Group[]> => invoke<Group[]>("get_groups");
export const getGroupMembers = (groupId: string): Promise<User[]> =>
  invoke<User[]>("get_group_members", { groupId });
export const sendGroupMessage = (
  groupId: string,
  content: string,
  messageType: string = "text",
): Promise<Message> =>
  invoke<Message>("send_group_message", {
    input: { group_id: groupId, content, message_type: messageType },
  });
export const getGroupMessages = (
  groupId: string,
  limit: number = 100,
): Promise<Message[]> =>
  invoke<Message[]>("get_group_messages", { groupId, limit });
export const deleteGroup = (groupId: string): Promise<void> =>
  invoke("delete_group", { groupId });
export const addGroupMember = (
  groupId: string,
  userId: string,
  username: string,
): Promise<void> => invoke("add_group_member", { groupId, userId, username });
export const removeGroupMember = (
  groupId: string,
  userId: string,
): Promise<void> => invoke("remove_group_member", { groupId, userId });
export const leaveGroup = (groupId: string): Promise<void> =>
  invoke("leave_group", { groupId });
export const getAllUsersForGroup = (): Promise<User[]> =>
  invoke<User[]>("get_all_users_for_group");

// ============ AVATAR MANAGEMENT ============
export const downloadAndCacheAvatar = (
  deviceId: string,
  remoteUrl: string,
  hintName: string | null = null,
): Promise<AvatarRegistrationResult> =>
  invoke<AvatarRegistrationResult>("download_and_cache_avatar", {
    deviceId: deviceId,
    remoteUrl: remoteUrl,
    hintName: hintName,
    device_id: deviceId,
    remote_url: remoteUrl,
    hint_name: hintName,
  });

export const registerLocalAvatar = (
  deviceId: string,
  filePath: string,
): Promise<AvatarRegistrationResult> =>
  invoke<AvatarRegistrationResult>("register_local_avatar", {
    deviceId: deviceId,
    filePath: filePath,
    device_id: deviceId,
    file_path: filePath,
  });

// ============ DISCOVERY EVENTS ============
export const onPeerDiscovered = (handler: (payload: Peer) => void) =>
  listen<Peer>("peer-discovered", handler);
export const onPeerUpdated = (handler: (payload: Peer) => void) =>
  listen<Peer>("peer-updated", handler);
export const onPeerLost = (handler: (payload: Peer) => void) =>
  listen<Peer>("peer-lost", handler);

export const onSignalingMessage = (
  handler: (payload: SignalingMessage) => void,
) => listen<SignalingMessage>("signaling-message", handler);
export const onChatMessageReceived = (handler: (payload: Message) => void) =>
  listen<Message>("chat-message-received", handler);
export const onUserDeleted = (
  handler: (payload: { id?: string } | string) => void,
) => listen<{ id?: string } | string>("user-deleted", handler);
export const onGroupCreated = (handler: (payload: Group) => void) =>
  listen<Group>("group-created", handler);
export const onGroupMessageReceived = (handler: (payload: Message) => void) =>
  listen<Message>("group-message-received", handler);
export const onMeetingChatReceived = (handler: (payload: Message) => void) =>
  listen<Message>("meeting-chat-received", handler);
export const onGroupMemberAdded = (
  handler: (payload: { groupId: string; userId: string }) => void,
) => listen<{ groupId: string; userId: string }>("group-member-added", handler);
export const onGroupMemberRemoved = (
  handler: (payload: { groupId: string; userId: string }) => void,
) =>
  listen<{ groupId: string; userId: string }>("group-member-removed", handler);
export const onFileDownloadProgress = (
  handler: (payload: {
    fileId: string;
    fileName: string;
    stage: "downloading" | "saving" | "complete" | "error" | "cached";
    progress: number;
    localPath?: string;
  }) => void,
) => listen("file-download-progress", handler);

// ============ SCREEN CAPTURE ============
export const captureScreenPrimary = async (): Promise<string> => {
  const dataUrl = await invoke<string>("capture_screen_primary");
  return dataUrl;
};

export const captureScreen = async (
  displayIndex: number = 0,
): Promise<string> => {
  const dataUrl = await invoke<string>("capture_screen", {
    display_index: displayIndex,
  });
  return dataUrl;
};

export const listDisplays = (): Promise<
  { index: number; width: number; height: number; name: string }[]
> => invoke("list_displays");
