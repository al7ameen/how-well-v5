// Room and Player types from spec file 05

export interface RoomMeta {
  hostUid: string;
  createdAt: number;
  status: "lobby" | "active" | "finished";
  roomCode: string;
}

export interface Player {
  name: string;
  joinedAt: number;
  isHost: boolean;
  hasBeenSubject: boolean;
  connectionState: "online" | "offline";
  totalScore: number;
}

export interface Presence {
  online: boolean;
  lastSeen: number;
}
