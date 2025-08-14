import { useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Link } from "wouter";
import { Mic, FileText, Users, LogOut, Settings } from "lucide-react";
import { AudioRecorder } from "@/components/audio-recorder";
import { FileUploader } from "@/components/file-uploader";
import { TranscriptDisplay } from "@/components/transcript-display";

export default function TranscriptionPage() {
  const { user, logoutMutation } = useAuth();
  const [currentMeetingId, setCurrentMeetingId] = useState<string | null>(null);
  const [isRecording, setIsRecording] = useState(false);

  // All hooks must be called before any conditional returns
  if (!user) {
    return <div>Please log in</div>;
  }

  return (
    <div className="min-h-screen bg-light-bg">
      {/* Header */}
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-4">
              <div className="bg-primary-custom text-white w-10 h-10 rounded-lg flex items-center justify-center">
                <Mic className="h-5 w-5" />
              </div>
              <h1 className="text-xl font-bold text-dark-text">VoiceTranscribe</h1>
            </div>

            <nav className="hidden md:flex items-center space-x-6">
              <Link href="/">
                <Button variant="ghost">
                  <FileText className="h-4 w-4 mr-2" />
                  Dashboard
                </Button>
              </Link>
              <Link href="/transcribe">
                <Button variant="ghost" className="text-primary-custom">
                  <Mic className="h-4 w-4 mr-2" />
                  Transcribe
                </Button>
              </Link>
              {user?.role === "admin" && (
                <Link href="/admin">
                  <Button variant="ghost">
                    <Users className="h-4 w-4 mr-2" />
                    Admin
                  </Button>
                </Link>
              )}
            </nav>

            <div className="flex items-center space-x-4">
              <div className="text-right">
                <div className="text-sm font-medium text-dark-text">{user?.name}</div>
                <div className="text-xs text-audio-controls">{user?.email}</div>
              </div>
              <Button 
                variant="ghost" 
                size="sm"
                onClick={() => logoutMutation.mutate()}
              >
                <LogOut className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Column: Audio Controls */}
          <div className="lg:col-span-1 space-y-6">
            {/* File Upload */}
            <FileUploader onMeetingCreated={setCurrentMeetingId} />

            {/* Live Recording */}
            <AudioRecorder 
              onMeetingCreated={setCurrentMeetingId}
              isRecording={isRecording}
              onRecordingChange={setIsRecording}
            />
          </div>

          {/* Right Column: Transcript Display */}
          <div className="lg:col-span-2">
            <TranscriptDisplay 
              meetingId={currentMeetingId}
              isRecording={isRecording}
            />
          </div>
        </div>
      </main>
    </div>
  );
}