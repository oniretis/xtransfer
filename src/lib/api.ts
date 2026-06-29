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
/** Initialize the backend application state. */
export const initApp = (): Promise<void> => invoke("init_app");

// ============ USER ============
/**
 * Create a new user record.
 * @returns the created `User`
 */
export const createUser = (
  username: string,
  avatarPath: string | null = null,
  bio: string | null = null,
  designation: string | null = null,
): Promise<User> =>
  invoke<User>("create_user", {
    input: { username, avatar_path: avatarPath, bio, designation },
  });

/** Fetch a user by id. */
export const getUser = (id: string): Promise<User> =>
  invoke<User>("get_user", { id });

/** Fetch all users. */
export const getAllUsers = (): Promise<User[]> =>
  invoke<User[]>("get_all_users");

/** Fetch the local user (current device). */
export const getLocalUser = (): Promise<LocalUser> =>
  invoke<LocalUser>("get_local_user");

/** Save avatar image data and return stored path/identifier. */
export const saveAvatar = (imageData: string): Promise<string> =>
  invoke<string>("save_avatar", { imageData });

/** Delete a user by id. */
export const deleteUser = (userId: string): Promise<void> =>
  invoke("delete_user", { userId });

// ============ MESSAGES ============
/** Send a message to a peer. */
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

/** Retrieve messages for a peer. */
export const getMessages = (
  peerId: string,
  limit: number = 100,
): Promise<Message[]> => invoke<Message[]>("get_messages", { peerId, limit });

/** Retrieve messages before a given message id (pagination). */
export const getMessagesPaginated = (
  peerId: string,
  before: string | null = null,
  limit: number = 50,
): Promise<Message[]> =>
  invoke<Message[]>("get_messages_paginated", { peerId, before, limit });

/** Get new messages since a timestamp. */
export const getNewMessagesSince = (
  peerId: string,
  since: number,
): Promise<Message[]> =>
  invoke<Message[]>("get_new_messages_since", { peerId, since });

/** Mark a single message as read. */
export const markMessageRead = (messageId: string): Promise<void> =>
  invoke("mark_message_read", { messageId });

/** Mark all messages from a peer as read. */
export const markMessagesReadFromPeer = (peerId: string): Promise<void> =>
  invoke("mark_messages_read_from_peer", { peerId });

/** Get total unread count. */
export const getUnreadCount = (): Promise<number> => invoke("get_unread_count");

/** Get unread count for a peer. */
export const getUnreadCountFromPeer = (peerId: string): Promise<number> =>
  invoke("get_unread_count_from_peer", { peerId });

/** Get last message for each conversation keyed by peer id. */
export const getLastMessages = (): Promise<Record<string, Message>> =>
  invoke<Record<string, Message>>("get_last_messages");

/** Get shared media for a peer. */
export const getSharedMedia = (
  peerId: string,
  mediaType: string | null = null,
): Promise<SharedMedia[]> =>
  invoke<SharedMedia[]>("get_shared_media", { peerId, mediaType });

/** List users who have messages (recent contacts). */
export const getUsersWithMessages = (): Promise<User[]> =>
  invoke<User[]>("get_users_with_messages");

/** Delete a single message. */
export const deleteMessage = (messageId: string): Promise<void> =>
  invoke("delete_message", { messageId });

/** Delete all messages with a peer. */
export const deleteAllMessagesWithPeer = (peerId: string): Promise<void> =>
  invoke("delete_all_messages_with_peer", { peerId });

// ============ CHAT RELAY ============
/** Relay a chat message to the specified peer or service. */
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

/** Mark a message as delivered. */
export const markMessageDelivered = (messageId: string): Promise<void> =>
  invoke("mark_message_delivered", { messageId });

/** Retrieve undelivered messages for a peer. */
export const getUndeliveredMessagesForPeer = (
  peerId: string,
): Promise<Message[]> =>
  invoke<Message[]>("get_undelivered_messages_for_peer", { peerId });

// ============ DISCOVERY ============
/** Start local network discovery with a username and port. */
export const startDiscovery = (username: string, port: number): Promise<void> =>
  invoke("start_discovery", { username, port });

/** Stop the discovery service. */
export const stopDiscovery = (): Promise<void> => invoke("stop_discovery");

/** Get cached peer list. */
export const getPeers = (): Promise<Peer[]> => invoke<Peer[]>("get_peers");

/** Get currently online peers. */
export const getOnlinePeers = (): Promise<Peer[]> =>
  invoke<Peer[]>("get_online_peers");

/** Restart discovery service with new parameters. */
export const restartDiscovery = (
  username: string,
  port: number,
): Promise<void> => invoke("restart_discovery", { username, port });

// ============ SIGNALING ============
/** Start signaling server or client on a port. */
export const startSignaling = (port: number = 45678): Promise<void> =>
  invoke("start_signaling", { port });

/** Register a peer's signaling endpoint. */
export const registerPeer = (
  peerId: string,
  ip: string,
  port: number,
): Promise<void> => invoke("register_peer", { peerId, ip, port });

/** Send a signaling message to a peer. */
export const sendSignalingMessage = (
  peerId: string,
  message: string,
): Promise<void> => invoke("send_signaling_message", { peerId, message });

// ============ ENCRYPTION ============
/** Establish an encrypted session with a peer. */
export const establishSession = (
  peerId: string,
  peerPublicKey: string,
): Promise<SessionInfo> =>
  invoke<SessionInfo>("establish_session", { peerId, peerPublicKey });

/** Encrypt a message for a peer. */
export const encryptMessage = (
  peerId: string,
  message: string,
): Promise<string> => invoke<string>("encrypt_message", { peerId, message });

/** Decrypt an envelope from a peer. */
export const decryptMessage = (
  peerId: string,
  envelope: string,
): Promise<string> => invoke("decrypt_message", { peerId, envelope });

/** Retrieve public key for this device. */
export const getPublicKey = (): Promise<string> => invoke("get_public_key");

// ============ FILE SERVER ============
/** Store a shared file's data on the backend and return storage result. */
export const storeSharedFile = (
  fileId: string,
  dataUrl: string,
  fileName: string,
): Promise<StoredFileResult> =>
  invoke<StoredFileResult>("store_shared_file", { fileId, dataUrl, fileName });

/** Get HTTP file server port. */
export const getFileServerPort = (): Promise<number> =>
  invoke("get_file_server_port");

/** Read a stored file as a data URL. */
export const readFileAsDataUrl = (fileId: string): Promise<string> =>
  invoke("read_file_as_data_url", { fileId, file_id: fileId });

// ============ FILE DOWNLOAD & MANAGEMENT ============
/** Trigger automatic download of a file and return status/result. */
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

/** Open a file location in the OS file manager. */
export const openFileLocation = (path: string): Promise<void> =>
  invoke("open_file_location", { path });

/** Open the platform file-save dialog and save a remote URL. */
export const saveFileWithDialog = (
  url: string,
  defaultName: string,
): Promise<SaveFileResult> =>
  invoke<SaveFileResult>("save_file_with_dialog", { url, defaultName });

/** Rename a user's download folder. */
export const renameUserDownloadFolder = (
  oldName: string,
  newName: string,
): Promise<void> => invoke("rename_user_download_folder", { oldName, newName });

/** Get base path for pingo downloads. */
export const getPingoDownloadsBase = (): Promise<string> =>
  invoke("get_pingo_downloads_base");

/** Check whether a file was already downloaded. */
export const checkFileDownloaded = (
  senderName: string,
  fileName: string,
  fileType: string,
): Promise<boolean> =>
  invoke("check_file_downloaded", { senderName, fileName, fileType });

/** Get a local file URL for a stored file id. */
export const getLocalFileUrl = (fileId: string): Promise<string> =>
  invoke("get_local_file_url", { fileId });

/** Resolve a stored shared file path. */
export const getSharedFilePath = (fileId: string): Promise<string> =>
  invoke("get_shared_file_path", { fileId, file_id: fileId });

// ============ FILE TRANSFER ============
/** Prepare a file for sending and return transfer metadata. */
export const prepareFileSend = (
  filePath: string,
): Promise<PrepareFileSendResult> =>
  invoke<PrepareFileSendResult>("prepare_file_send", { filePath });

/** Prepare to receive a file with provided metadata. */
export const prepareFileReceive = (
  metadata: Record<string, unknown>,
): Promise<PrepareFileReceiveResult> =>
  invoke<PrepareFileReceiveResult>("prepare_file_receive", { metadata });

/** Get a specific file chunk for a transfer. */
export const getFileChunk = (
  transferId: string,
  chunkIndex: number,
): Promise<FileChunk> =>
  invoke<FileChunk>("get_file_chunk", { transferId, chunkIndex });

/** Submit a received file chunk to the backend. */
export const receiveFileChunk = (chunk: FileChunk): Promise<void> =>
  invoke("receive_file_chunk", { chunk });

/** Query transfer progress. */
export const getTransferProgress = (
  transferId: string,
): Promise<TransferProgress> =>
  invoke<TransferProgress>("get_transfer_progress", { transferId });

/** Get missing chunk indexes for a transfer. */
export const getMissingChunks = (transferId: string): Promise<number[]> =>
  invoke("get_missing_chunks", { transferId });

/** Complete an in-progress transfer. */
export const completeTransfer = (transferId: string): Promise<void> =>
  invoke("complete_transfer", { transferId });

/** Cancel an in-progress transfer. */
export const cancelTransfer = (transferId: string): Promise<void> =>
  invoke("cancel_transfer", { transferId });

// ============ SETTINGS ============
/** Set an app-level setting. */
export const setSetting = (key: string, value: SettingValue): Promise<void> =>
  invoke("set_setting", { key, value });

/** Get an app-level setting. */
export const getSetting = (key: string): Promise<SettingValue> =>
  invoke<SettingValue>("get_setting", { key });

/** Get all settings. */
export const getAllSettings = (): Promise<Record<string, SettingValue>> =>
  invoke<Record<string, SettingValue>>("get_all_settings");

// ============ NOTIFICATIONS ============
/** Toggle notifications mute state. */
export const toggleNotificationsMute = (): Promise<boolean> =>
  invoke("toggle_notifications_mute");

/** Check whether notifications are muted. */
export const isNotificationsMuted = (): Promise<boolean> =>
  invoke("is_notifications_muted");

// ============ WINDOW ============
/** Minimize the window to tray. */
export const minimizeToTray = (): Promise<void> => invoke("minimize_to_tray");

/** Show the application window. */
export const showWindow = (): Promise<void> => invoke("show_window");

/** Check visibility of the app window. */
export const isWindowVisible = (): Promise<boolean> =>
  invoke("is_window_visible");

// ============ UTILITY ============
/** Get a stable device id. */
export const getDeviceId = (): Promise<string> => invoke("get_device_id");

/** Generate a uuid from the backend. */
export const generateUuid = (): Promise<string> => invoke("generate_uuid");

/** Get current backend timestamp. */
export const getTimestamp = (): Promise<number> => invoke("get_timestamp");

/** Append a development log message to backend logs. */
export const appendDevLog = (message: string): Promise<void> =>
  invoke("append_dev_log", { message });

/** Get downloads directory. */
export const getDownloadsDir = (): Promise<string> =>
  invoke("get_downloads_dir");

/** Get storage statistics. */
export const getStorageStats = (): Promise<StorageStats> =>
  invoke<StorageStats>("get_storage_stats");

/** Upsert a peer user record. */
export const upsertPeerUser = (
  deviceId: string,
  username: string,
  publicKey: string | null = null,
): Promise<Peer> =>
  invoke<Peer>("upsert_peer_user", { deviceId, username, publicKey });

// ============ NOTES ============
/** Save or update a note. */
export const saveNote = (input: Partial<Note>): Promise<Note> =>
  invoke<Note>("save_note", { input });

/** Get all saved notes. */
export const getAllNotes = (): Promise<Note[]> =>
  invoke<Note[]>("get_all_notes");

/** Delete a note by id. */
export const deleteNote = (id: string): Promise<void> =>
  invoke("delete_note", { id });

/** Toggle pin state for a note. */
export const toggleNotePin = (id: string): Promise<void> =>
  invoke("toggle_note_pin", { id });

// ============ GROUPS ============
/** Create a new group. */
export const createGroup = (
  name: string,
  memberIds: string[],
  memberNames: string[],
): Promise<Group> =>
  invoke<Group>("create_group", {
    input: { name, member_ids: memberIds, member_names: memberNames },
  });

/** Get all groups. */
export const getGroups = (): Promise<Group[]> => invoke<Group[]>("get_groups");

/** Get members of a group. */
export const getGroupMembers = (groupId: string): Promise<User[]> =>
  invoke<User[]>("get_group_members", { groupId });

/** Send a message to a group. */
export const sendGroupMessage = (
  groupId: string,
  content: string,
  messageType: string = "text",
): Promise<Message> =>
  invoke<Message>("send_group_message", {
    input: { group_id: groupId, content, message_type: messageType },
  });

/** Get group messages. */
export const getGroupMessages = (
  groupId: string,
  limit: number = 100,
): Promise<Message[]> =>
  invoke<Message[]>("get_group_messages", { groupId, limit });

/** Delete a group. */
export const deleteGroup = (groupId: string): Promise<void> =>
  invoke("delete_group", { groupId });

/** Add a member to a group. */
export const addGroupMember = (
  groupId: string,
  userId: string,
  username: string,
): Promise<void> => invoke("add_group_member", { groupId, userId, username });

/** Remove a member from a group. */
export const removeGroupMember = (
  groupId: string,
  userId: string,
): Promise<void> => invoke("remove_group_member", { groupId, userId });

/** Leave a group. */
export const leaveGroup = (groupId: string): Promise<void> =>
  invoke("leave_group", { groupId });

/** Get all users available for group creation. */
export const getAllUsersForGroup = (): Promise<User[]> =>
  invoke<User[]>("get_all_users_for_group");

// ============ AVATAR MANAGEMENT ============
/** Download and cache an avatar for a peer/device. */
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

/** Register a local avatar file for a device. */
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
/** Subscribe to peer discovered events. */
export const onPeerDiscovered = (handler: (payload: Peer) => void) =>
  listen<Peer>("peer-discovered", handler);

/** Subscribe to peer updated events. */
export const onPeerUpdated = (handler: (payload: Peer) => void) =>
  listen<Peer>("peer-updated", handler);

/** Subscribe to peer lost events. */
export const onPeerLost = (handler: (payload: Peer) => void) =>
  listen<Peer>("peer-lost", handler);

/** Subscribe to signaling messages. */
export const onSignalingMessage = (
  handler: (payload: SignalingMessage) => void,
) => listen<SignalingMessage>("signaling-message", handler);

/** Subscribe to incoming chat messages. */
export const onChatMessageReceived = (handler: (payload: Message) => void) =>
  listen<Message>("chat-message-received", handler);

/** Subscribe to user deletion events. */
export const onUserDeleted = (
  handler: (payload: { id?: string } | string) => void,
) => listen<{ id?: string } | string>("user-deleted", handler);

/** Subscribe to group created events. */
export const onGroupCreated = (handler: (payload: Group) => void) =>
  listen<Group>("group-created", handler);

/** Subscribe to incoming group messages. */
export const onGroupMessageReceived = (handler: (payload: Message) => void) =>
  listen<Message>("group-message-received", handler);

/** Subscribe to meeting chat messages. */
export const onMeetingChatReceived = (handler: (payload: Message) => void) =>
  listen<Message>("meeting-chat-received", handler);

/** Subscribe to when a group member is added. */
export const onGroupMemberAdded = (
  handler: (payload: { groupId: string; userId: string }) => void,
) => listen<{ groupId: string; userId: string }>("group-member-added", handler);

/** Subscribe to when a group member is removed. */
export const onGroupMemberRemoved = (
  handler: (payload: { groupId: string; userId: string }) => void,
) =>
  listen<{ groupId: string; userId: string }>("group-member-removed", handler);

/** Subscribe to file download progress events. */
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
/** Capture the primary screen and return a data URL. */
export const captureScreenPrimary = async (): Promise<string> => {
  const dataUrl = await invoke<string>("capture_screen_primary");
  return dataUrl;
};

/** Capture a specific display and return a data URL. */
export const captureScreen = async (
  displayIndex: number = 0,
): Promise<string> => {
  const dataUrl = await invoke<string>("capture_screen", {
    display_index: displayIndex,
  });
  return dataUrl;
};

/** List connected displays. */
export const listDisplays = (): Promise<
  { index: number; width: number; height: number; name: string }[]
> => invoke("list_displays");
