import { users, meetings, transcriptions, type User, type InsertUser, type Meeting, type InsertMeeting, type Transcription, type InsertTranscription } from "@shared/schema";
import { db } from "./db";
import { eq, desc, and } from "drizzle-orm";
import session from "express-session";
import connectPg from "connect-pg-simple";
import { pool } from "./db";

const PostgresSessionStore = connectPg(session);

export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  getAllUsers(): Promise<User[]>;
  updateUserRole(id: string, role: "user" | "admin"): Promise<void>;
  deleteUser(id: string): Promise<void>;
  
  createMeeting(meeting: InsertMeeting & { userId: string }): Promise<Meeting>;
  getMeeting(id: string): Promise<Meeting | undefined>;
  getUserMeetings(userId: string): Promise<Meeting[]>;
  getAllMeetings(): Promise<Meeting[]>;
  deleteMeeting(id: string): Promise<void>;
  
  createTranscription(transcription: InsertTranscription): Promise<Transcription>;
  getTranscription(id: string): Promise<Transcription | undefined>;
  getMeetingTranscriptions(meetingId: string): Promise<Transcription[]>;
  updateTranscription(id: string, updates: Partial<InsertTranscription>): Promise<void>;
  
  sessionStore: session.Store;
}

export class DatabaseStorage implements IStorage {
  public sessionStore: session.Store;

  constructor() {
    this.sessionStore = new PostgresSessionStore({ 
      pool, 
      createTableIfMissing: true 
    });
  }

  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user || undefined;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(insertUser)
      .returning();
    return user;
  }

  async getAllUsers(): Promise<User[]> {
    return await db.select().from(users).orderBy(desc(users.createdAt));
  }

  async updateUserRole(id: string, role: "user" | "admin"): Promise<void> {
    await db.update(users).set({ role }).where(eq(users.id, id));
  }

  async deleteUser(id: string): Promise<void> {
    await db.delete(users).where(eq(users.id, id));
  }

  async createMeeting(meeting: InsertMeeting & { userId: string }): Promise<Meeting> {
    const [newMeeting] = await db
      .insert(meetings)
      .values(meeting)
      .returning();
    return newMeeting;
  }

  async getMeeting(id: string): Promise<Meeting | undefined> {
    const [meeting] = await db.select().from(meetings).where(eq(meetings.id, id));
    return meeting || undefined;
  }

  async getUserMeetings(userId: string): Promise<Meeting[]> {
    return await db.select().from(meetings)
      .where(eq(meetings.userId, userId))
      .orderBy(desc(meetings.createdAt));
  }

  async getAllMeetings(): Promise<Meeting[]> {
    return await db.select().from(meetings).orderBy(desc(meetings.createdAt));
  }

  async deleteMeeting(id: string): Promise<void> {
    await db.delete(meetings).where(eq(meetings.id, id));
  }

  async createTranscription(transcription: InsertTranscription): Promise<Transcription> {
    const [newTranscription] = await db
      .insert(transcriptions)
      .values(transcription)
      .returning();
    return newTranscription;
  }

  async getTranscription(id: string): Promise<Transcription | undefined> {
    const [transcription] = await db.select().from(transcriptions).where(eq(transcriptions.id, id));
    return transcription || undefined;
  }

  async getMeetingTranscriptions(meetingId: string): Promise<Transcription[]> {
    return await db.select().from(transcriptions)
      .where(eq(transcriptions.meetingId, meetingId))
      .orderBy(desc(transcriptions.createdAt));
  }

  async updateTranscription(id: string, updates: Partial<InsertTranscription>): Promise<void> {
    await db.update(transcriptions).set({ ...updates, updatedAt: new Date() }).where(eq(transcriptions.id, id));
  }
}

export const storage = new DatabaseStorage();
