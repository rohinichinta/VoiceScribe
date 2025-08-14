import { io, Socket } from "socket.io-client";

class WebSocketService {
  private socket: Socket | null = null;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;
  private reconnectInterval = 1000;

  connect(): Promise<Socket> {
    return new Promise((resolve, reject) => {
      if (this.socket?.connected) {
        resolve(this.socket);
        return;
      }

      this.socket = io({
        autoConnect: true,
        reconnection: true,
        reconnectionAttempts: this.maxReconnectAttempts,
        reconnectionDelay: this.reconnectInterval,
      });

      this.socket.on("connect", () => {
        console.log("WebSocket connected:", this.socket?.id);
        this.reconnectAttempts = 0;
        resolve(this.socket!);
      });

      this.socket.on("connect_error", (error) => {
        console.error("WebSocket connection error:", error);
        this.reconnectAttempts++;
        
        if (this.reconnectAttempts >= this.maxReconnectAttempts) {
          reject(new Error("Failed to connect to server after multiple attempts"));
        }
      });

      this.socket.on("disconnect", (reason) => {
        console.log("WebSocket disconnected:", reason);
      });

      this.socket.on("reconnect", (attemptNumber) => {
        console.log("WebSocket reconnected after", attemptNumber, "attempts");
      });

      this.socket.on("reconnect_error", (error) => {
        console.error("WebSocket reconnection error:", error);
      });

      this.socket.on("reconnect_failed", () => {
        console.error("WebSocket failed to reconnect after", this.maxReconnectAttempts, "attempts");
      });
    });
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
  }

  joinMeeting(meetingId: string) {
    if (this.socket?.connected) {
      this.socket.emit("join-meeting", meetingId);
      console.log("Joined meeting:", meetingId);
    }
  }

  leaveMeeting(meetingId: string) {
    if (this.socket?.connected) {
      this.socket.emit("leave-meeting", meetingId);
      console.log("Left meeting:", meetingId);
    }
  }

  onTranscriptionUpdate(callback: (data: any) => void) {
    if (this.socket) {
      this.socket.on("transcription-update", callback);
    }
  }

  onTranscriptionComplete(callback: (data: any) => void) {
    if (this.socket) {
      this.socket.on("transcription-complete", callback);
    }
  }

  onTranscriptionError(callback: (error: any) => void) {
    if (this.socket) {
      this.socket.on("transcription-error", callback);
    }
  }

  offTranscriptionUpdate(callback?: (data: any) => void) {
    if (this.socket) {
      this.socket.off("transcription-update", callback);
    }
  }

  offTranscriptionComplete(callback?: (data: any) => void) {
    if (this.socket) {
      this.socket.off("transcription-complete", callback);
    }
  }

  offTranscriptionError(callback?: (error: any) => void) {
    if (this.socket) {
      this.socket.off("transcription-error", callback);
    }
  }

  // Real-time audio streaming for live transcription
  sendAudioChunk(meetingId: string, audioData: ArrayBuffer) {
    if (this.socket?.connected) {
      this.socket.emit("audio-chunk", {
        meetingId,
        audioData: Array.from(new Uint8Array(audioData)),
        timestamp: Date.now(),
      });
    }
  }

  onLiveTranscript(callback: (data: { text: string; speaker?: string; timestamp: number }) => void) {
    if (this.socket) {
      this.socket.on("live-transcript", callback);
    }
  }

  offLiveTranscript(callback?: (data: any) => void) {
    if (this.socket) {
      this.socket.off("live-transcript", callback);
    }
  }

  // Connection status
  isConnected(): boolean {
    return this.socket?.connected || false;
  }

  onConnectionChange(callback: (connected: boolean) => void) {
    if (this.socket) {
      this.socket.on("connect", () => callback(true));
      this.socket.on("disconnect", () => callback(false));
    }
  }

  // Error handling
  onError(callback: (error: any) => void) {
    if (this.socket) {
      this.socket.on("error", callback);
    }
  }

  // Meeting events
  onMeetingStarted(callback: (data: { meetingId: string; participants: number }) => void) {
    if (this.socket) {
      this.socket.on("meeting-started", callback);
    }
  }

  onMeetingEnded(callback: (data: { meetingId: string; duration: number }) => void) {
    if (this.socket) {
      this.socket.on("meeting-ended", callback);
    }
  }

  onParticipantJoined(callback: (data: { meetingId: string; participantCount: number }) => void) {
    if (this.socket) {
      this.socket.on("participant-joined", callback);
    }
  }

  onParticipantLeft(callback: (data: { meetingId: string; participantCount: number }) => void) {
    if (this.socket) {
      this.socket.on("participant-left", callback);
    }
  }
}

// Export singleton instance
export const websocketService = new WebSocketService();

// Export types for better TypeScript support
export interface TranscriptionUpdateData {
  meetingId: string;
  transcriptionId: string;
  content: string;
  status: "processing" | "completed" | "failed";
  segments?: Array<{
    id: string;
    start: number;
    end: number;
    text: string;
    speaker: string;
  }>;
  wordCount?: number;
}

export interface LiveTranscriptData {
  text: string;
  speaker?: string;
  timestamp: number;
  confidence?: number;
}

export interface MeetingEventData {
  meetingId: string;
  participantCount: number;
  duration?: number;
}

// Utility hook for React components
export function useWebSocket() {
  return websocketService;
}
