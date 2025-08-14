import OpenAI from "openai";
import fs from "fs";
import path from "path";

// the newest OpenAI model is "gpt-4o" which was released May 13, 2024. do not change this unless explicitly requested by the user
const openai = new OpenAI({ 
  apiKey: process.env.OPENAI_API_KEY || process.env.OPENAI_API_KEY_ENV_VAR || "default_key" 
});

export interface TranscriptionSegment {
  id: string;
  start: number;
  end: number;
  text: string;
  speaker: string;
}

export interface TranscriptionResult {
  text: string;
  segments: TranscriptionSegment[];
  duration: number;
  wordCount: number;
}

export class TranscriptionService {
  async transcribeAudio(audioFilePath: string): Promise<TranscriptionResult> {
    try {
      if (!fs.existsSync(audioFilePath)) {
        throw new Error("Audio file not found");
      }

      const audioReadStream = fs.createReadStream(audioFilePath);

      const transcription = await openai.audio.transcriptions.create({
        file: audioReadStream,
        model: "whisper-1",
        response_format: "verbose_json",
        timestamp_granularities: ["segment"],
      });

      // Process segments for speaker identification (simplified)
      const segments: TranscriptionSegment[] = transcription.segments?.map((segment: any, index: number) => ({
        id: `segment_${index}`,
        start: segment.start,
        end: segment.end,
        text: segment.text,
        speaker: `Speaker ${(index % 3) + 1}`, // Simple speaker rotation for demo
      })) || [];

      const wordCount = transcription.text.split(' ').filter(word => word.length > 0).length;

      return {
        text: transcription.text,
        segments,
        duration: transcription.duration || 0,
        wordCount,
      };
    } catch (error) {
      throw new Error(`Transcription failed: ${error.message}`);
    }
  }

  async summarizeTranscription(text: string): Promise<string> {
    try {
      const response = await openai.chat.completions.create({
        model: "gpt-4o",
        messages: [
          {
            role: "system",
            content: "You are a meeting summarization expert. Create a concise summary of the meeting transcript, highlighting key points, decisions, and action items."
          },
          {
            role: "user",
            content: `Please summarize this meeting transcript:\n\n${text}`
          }
        ],
        max_tokens: 500,
      });

      return response.choices[0].message.content || "";
    } catch (error) {
      throw new Error(`Summarization failed: ${error.message}`);
    }
  }

  async identifySpeakers(text: string): Promise<{ speakerCount: number; speakers: string[] }> {
    try {
      const response = await openai.chat.completions.create({
        model: "gpt-4o",
        messages: [
          {
            role: "system",
            content: "Analyze the meeting transcript and identify unique speakers. Respond with JSON in this format: { 'speakerCount': number, 'speakers': ['Speaker 1 Name', 'Speaker 2 Name', ...] }"
          },
          {
            role: "user",
            content: text
          }
        ],
        response_format: { type: "json_object" },
      });

      const result = JSON.parse(response.choices[0].message.content || "{}");
      return {
        speakerCount: result.speakerCount || 1,
        speakers: result.speakers || ["Unknown Speaker"],
      };
    } catch (error) {
      return {
        speakerCount: 1,
        speakers: ["Unknown Speaker"],
      };
    }
  }
}

export const transcriptionService = new TranscriptionService();
