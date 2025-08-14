import { useState, useRef, useEffect } from "react";
import { useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Mic, Square, Pause, Play } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface AudioRecorderProps {
  onMeetingCreated: (meetingId: string) => void;
  isRecording: boolean;
  onRecordingChange: (isRecording: boolean) => void;
}

export function AudioRecorder({ onMeetingCreated, isRecording, onRecordingChange }: AudioRecorderProps) {
  const { toast } = useToast();
  const [meetingTitle, setMeetingTitle] = useState("New Meeting");
  const [language, setLanguage] = useState("en-US");
  const [enableSpeakerID, setEnableSpeakerID] = useState(true);
  const [recordingTime, setRecordingTime] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [mediaRecorder, setMediaRecorder] = useState<MediaRecorder | null>(null);
  const [audioChunks, setAudioChunks] = useState<Blob[]>([]);
  const recordingIntervalRef = useRef<NodeJS.Timeout>();

  const createMeetingMutation = useMutation({
    mutationFn: async (meetingData: any) => {
      const res = await apiRequest("POST", "/api/meetings", meetingData);
      return await res.json();
    },
  });

  const uploadTranscriptionMutation = useMutation({
    mutationFn: async ({ meetingId, audioBlob }: { meetingId: string; audioBlob: Blob }) => {
      const formData = new FormData();
      formData.append("audio", audioBlob, "recording.webm");
      formData.append("meetingId", meetingId);
      
      const res = await apiRequest("POST", "/api/transcriptions/upload", formData);
      return await res.json();
    },
  });

  useEffect(() => {
    if (isRecording && !isPaused) {
      recordingIntervalRef.current = setInterval(() => {
        setRecordingTime(prev => prev + 1);
      }, 1000);
    } else {
      if (recordingIntervalRef.current) {
        clearInterval(recordingIntervalRef.current);
      }
    }

    return () => {
      if (recordingIntervalRef.current) {
        clearInterval(recordingIntervalRef.current);
      }
    };
  }, [isRecording, isPaused]);

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      const chunks: Blob[] = [];

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          chunks.push(event.data);
        }
      };

      recorder.onstop = async () => {
        const audioBlob = new Blob(chunks, { type: 'audio/webm' });
        setAudioChunks(chunks);
        
        // Create meeting and upload transcription
        try {
          const meeting = await createMeetingMutation.mutateAsync({
            title: meetingTitle,
            language,
            duration: recordingTime,
            speakerCount: enableSpeakerID ? 1 : 0,
          });

          onMeetingCreated(meeting.id);
          
          await uploadTranscriptionMutation.mutateAsync({
            meetingId: meeting.id,
            audioBlob,
          });

          toast({
            title: "Recording processed",
            description: "Your recording has been uploaded and is being transcribed.",
          });
        } catch (error) {
          console.error("Error processing recording:", error);
          toast({
            title: "Error",
            description: "Failed to process recording",
            variant: "destructive",
          });
        }

        // Clean up
        stream.getTracks().forEach(track => track.stop());
      };

      setMediaRecorder(recorder);
      recorder.start();
      onRecordingChange(true);
      setRecordingTime(0);
    } catch (error) {
      console.error("Error accessing microphone:", error);
      toast({
        title: "Mic Error",
        description: "Unable to access microphone. Please check permissions.",
        variant: "destructive",
      });
    }
  };

  const stopRecording = () => {
    if (mediaRecorder && mediaRecorder.state !== "inactive") {
      mediaRecorder.stop();
    }
    onRecordingChange(false);
    setIsPaused(false);
  };

  const pauseRecording = () => {
    if (mediaRecorder && mediaRecorder.state === "recording") {
      mediaRecorder.pause();
      setIsPaused(true);
    }
  };

  const resumeRecording = () => {
    if (mediaRecorder && mediaRecorder.state === "paused") {
      mediaRecorder.resume();
      setIsPaused(false);
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="space-y-6">
      {/* Live Recording Controls */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg font-semibold text-dark-text">Live Recording</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center space-y-4">
            {/* Recording Status */}
            <div className="flex items-center justify-center space-x-2">
              <div 
                className={`w-3 h-3 rounded-full ${
                  isRecording 
                    ? isPaused 
                      ? 'bg-accent-custom animate-pulse' 
                      : 'bg-red-500 animate-pulse'
                    : 'bg-gray-400'
                }`}
              />
              <span className="text-sm text-audio-controls">
                {isRecording 
                  ? isPaused 
                    ? "Recording paused" 
                    : "Recording..." 
                  : "Ready to record"
                }
              </span>
            </div>
            
            {/* Recording Time */}
            <div className="text-2xl font-mono text-audio-controls">
              {formatTime(recordingTime)}
            </div>
            
            {/* Main Recording Button */}
            <Button
              onClick={isRecording ? stopRecording : startRecording}
              className={`w-16 h-16 rounded-full text-xl ${
                isRecording 
                  ? "bg-red-500 hover:bg-red-600" 
                  : "bg-primary-custom hover:bg-primary-custom/90"
              }`}
              disabled={createMeetingMutation.isPending || uploadTranscriptionMutation.isPending}
            >
              {isRecording ? <Square className="h-6 w-6" /> : <Mic className="h-6 w-6" />}
            </Button>
            
            {/* Control Buttons */}
            {isRecording && (
              <div className="flex justify-center space-x-2 mt-4">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={isPaused ? resumeRecording : pauseRecording}
                  className="w-10 h-10 rounded-full bg-audio-controls hover:bg-gray-600 text-white"
                >
                  {isPaused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={stopRecording}
                  className="w-10 h-10 rounded-full bg-audio-controls hover:bg-gray-600 text-white"
                >
                  <Square className="h-4 w-4" />
                </Button>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Meeting Settings */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg font-semibold text-dark-text">Meeting Settings</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label htmlFor="meetingTitle" className="text-sm font-medium text-dark-text">Meeting Title</Label>
            <Input
              id="meetingTitle"
              value={meetingTitle}
              onChange={(e) => setMeetingTitle(e.target.value)}
              placeholder="Enter meeting title"
              disabled={isRecording}
              className="mt-1"
            />
          </div>
          
          <div>
            <Label htmlFor="language" className="text-sm font-medium text-dark-text">Language</Label>
            <Select value={language} onValueChange={setLanguage} disabled={isRecording}>
              <SelectTrigger className="mt-1">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="en-US">English (US)</SelectItem>
                <SelectItem value="es-ES">Spanish</SelectItem>
                <SelectItem value="fr-FR">French</SelectItem>
                <SelectItem value="de-DE">German</SelectItem>
                <SelectItem value="ja-JP">Japanese</SelectItem>
              </SelectContent>
            </Select>
          </div>
          
          <div className="flex items-center space-x-2">
            <Checkbox
              id="speakerID"
              checked={enableSpeakerID}
              onCheckedChange={setEnableSpeakerID}
              disabled={isRecording}
            />
            <Label htmlFor="speakerID" className="text-sm text-dark-text">
              Enable Speaker Identification
            </Label>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
