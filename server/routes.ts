import type { Express } from "express";
import { createServer, type Server } from "http";
import { setupAuth, requireAuth, requireAdmin } from "./auth";
import { storage } from "./storage";
import { transcriptionService } from "./transcription";
import { insertMeetingSchema } from "@shared/schema";
import multer from "multer";
import path from "path";
import fs from "fs";
import { Server as SocketIOServer } from "socket.io";

const upload = multer({
  dest: "uploads/",
  fileFilter: (req: any, file: any, cb: any) => {
    const allowedTypes = [".mp3", ".wav", ".flac", ".m4a", ".mp4"];
    const fileExt = path.extname(file.originalname).toLowerCase();
    cb(null, allowedTypes.includes(fileExt));
  },
  limits: {
    fileSize: 100 * 1024 * 1024, // 100MB limit
  },
});

export async function registerRoutes(app: Express): Promise<Server> {
  // Set up authentication routes
  setupAuth(app);

  // Admin routes
  app.get("/api/admin/users", requireAdmin, async (req, res) => {
    try {
      const users = await storage.getAllUsers();
      res.json(users.map(user => ({ ...user, password: undefined })));
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch users" });
    }
  });

  app.put("/api/admin/users/:id/role", requireAdmin, async (req, res) => {
    try {
      const { id } = req.params;
      const { role } = req.body;
      
      if (!["user", "admin"].includes(role)) {
        return res.status(400).json({ message: "Invalid role" });
      }

      await storage.updateUserRole(id, role);
      res.json({ message: "User role updated successfully" });
    } catch (error) {
      res.status(500).json({ message: "Failed to update user role" });
    }
  });

  app.delete("/api/admin/users/:id", requireAdmin, async (req, res) => {
    try {
      const { id } = req.params;
      await storage.deleteUser(id);
      res.json({ message: "User deleted successfully" });
    } catch (error) {
      res.status(500).json({ message: "Failed to delete user" });
    }
  });

  app.get("/api/admin/meetings", requireAdmin, async (req, res) => {
    try {
      const meetings = await storage.getAllMeetings();
      res.json(meetings);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch meetings" });
    }
  });

  // Meeting routes
  app.post("/api/meetings", requireAuth, async (req, res) => {
    try {
      const validatedData = insertMeetingSchema.parse(req.body);
      const meeting = await storage.createMeeting({
        ...validatedData,
        userId: req.user!.id,
      });
      res.status(201).json(meeting);
    } catch (error: any) {
      if (error.name === "ZodError") {
        return res.status(400).json({ message: "Invalid input data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create meeting" });
    }
  });

  app.get("/api/meetings", requireAuth, async (req, res) => {
    try {
      const meetings = await storage.getUserMeetings(req.user!.id);
      res.json(meetings);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch meetings" });
    }
  });

  app.get("/api/meetings/:id", requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      const meeting = await storage.getMeeting(id);
      
      if (!meeting) {
        return res.status(404).json({ message: "Meeting not found" });
      }

      // Check if user owns the meeting or is admin
      if (meeting.userId !== req.user!.id && req.user!.role !== "admin") {
        return res.status(403).json({ message: "Access denied" });
      }

      res.json(meeting);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch meeting" });
    }
  });

  app.delete("/api/meetings/:id", requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      const meeting = await storage.getMeeting(id);
      
      if (!meeting) {
        return res.status(404).json({ message: "Meeting not found" });
      }

      // Check if user owns the meeting or is admin
      if (meeting.userId !== req.user!.id && req.user!.role !== "admin") {
        return res.status(403).json({ message: "Access denied" });
      }

      await storage.deleteMeeting(id);
      res.json({ message: "Meeting deleted successfully" });
    } catch (error) {
      res.status(500).json({ message: "Failed to delete meeting" });
    }
  });

  // Transcription routes
  app.post("/api/transcriptions/upload", requireAuth, upload.single("audio"), async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: "No audio file uploaded" });
      }

      const { meetingId } = req.body;
      if (!meetingId) {
        return res.status(400).json({ message: "Meeting ID is required" });
      }

      const meeting = await storage.getMeeting(meetingId);
      if (!meeting || (meeting.userId !== req.user!.id && req.user!.role !== "admin")) {
        return res.status(403).json({ message: "Access denied" });
      }

      // Create transcription record
      const transcription = await storage.createTranscription({
        meetingId,
        content: "",
        status: "processing",
        audioFilePath: req.file.path,
        wordCount: 0,
      });

      // Process transcription asynchronously
      (async () => {
        try {
          const result = await transcriptionService.transcribeAudio(req.file!.path);
          
          // Update transcription with results
          await storage.updateTranscription(transcription.id, {
            content: result.text,
            speakerData: result.segments,
            status: "completed",
            wordCount: result.wordCount,
          });

          // Update meeting duration and speaker count
          const speakerInfo = await transcriptionService.identifySpeakers(result.text);
          await storage.updateTranscription(transcription.id, {
            content: result.text,
            speakerData: result.segments,
            status: "completed",
            wordCount: result.wordCount,
          });

          // Clean up uploaded file
          fs.unlink(req.file!.path, (err) => {
            if (err) console.error("Failed to delete uploaded file:", err);
          });
        } catch (error) {
          console.error("Transcription processing failed:", error);
          await storage.updateTranscription(transcription.id, {
            status: "failed",
          });
        }
      })();

      res.status(201).json(transcription);
    } catch (error) {
      res.status(500).json({ message: "Failed to process transcription" });
    }
  });

  app.get("/api/transcriptions/:meetingId", requireAuth, async (req, res) => {
    try {
      const { meetingId } = req.params;
      const meeting = await storage.getMeeting(meetingId);
      
      if (!meeting) {
        return res.status(404).json({ message: "Meeting not found" });
      }

      // Check if user owns the meeting or is admin
      if (meeting.userId !== req.user!.id && req.user!.role !== "admin") {
        return res.status(403).json({ message: "Access denied" });
      }

      const transcriptions = await storage.getMeetingTranscriptions(meetingId);
      res.json(transcriptions);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch transcriptions" });
    }
  });

  // Export routes
  app.get("/api/transcriptions/:id/export", requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      const { format = "txt" } = req.query;
      
      const transcription = await storage.getTranscription(id);
      if (!transcription) {
        return res.status(404).json({ message: "Transcription not found" });
      }

      const meeting = await storage.getMeeting(transcription.meetingId);
      if (!meeting || (meeting.userId !== req.user!.id && req.user!.role !== "admin")) {
        return res.status(403).json({ message: "Access denied" });
      }

      if (format === "txt") {
        res.setHeader("Content-Type", "text/plain");
        res.setHeader("Content-Disposition", `attachment; filename="${meeting.title}.txt"`);
        res.send(transcription.content);
      } else {
        res.status(400).json({ message: "Unsupported export format" });
      }
    } catch (error) {
      res.status(500).json({ message: "Failed to export transcription" });
    }
  });

  const httpServer = createServer(app);

  // Set up WebSocket for real-time transcription
  const io = new SocketIOServer(httpServer, {
    cors: {
      origin: "*",
      methods: ["GET", "POST"],
    },
  });

  io.on("connection", (socket) => {
    console.log("Client connected:", socket.id);

    socket.on("join-meeting", (meetingId) => {
      socket.join(`meeting-${meetingId}`);
      console.log(`Client ${socket.id} joined meeting ${meetingId}`);
    });

    socket.on("leave-meeting", (meetingId) => {
      socket.leave(`meeting-${meetingId}`);
      console.log(`Client ${socket.id} left meeting ${meetingId}`);
    });

    socket.on("disconnect", () => {
      console.log("Client disconnected:", socket.id);
    });
  });

  return httpServer;
}
