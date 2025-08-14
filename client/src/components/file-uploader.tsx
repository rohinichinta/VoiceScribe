import { useRef, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CloudUpload, FileAudio, X } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface FileUploaderProps {
  onMeetingCreated: (meetingId: string) => void;
}

export function FileUploader({ onMeetingCreated }: FileUploaderProps) {
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [dragActive, setDragActive] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);

  const createMeetingMutation = useMutation({
    mutationFn: async (meetingData: any) => {
      const res = await apiRequest("POST", "/api/meetings", meetingData);
      return await res.json();
    },
  });

  const uploadTranscriptionMutation = useMutation({
    mutationFn: async ({ meetingId, file }: { meetingId: string; file: File }) => {
      const formData = new FormData();
      formData.append("audio", file);
      formData.append("meetingId", meetingId);
      
      const res = await apiRequest("POST", "/api/transcriptions/upload", formData);
      return await res.json();
    },
    onSuccess: () => {
      setUploadProgress(100);
      toast({
        title: "Upload successful",
        description: "Your audio file has been uploaded and is being transcribed.",
      });
      setSelectedFile(null);
      setUploadProgress(0);
    },
    onError: (error: Error) => {
      toast({
        title: "Upload failed",
        description: error.message,
        variant: "destructive",
      });
      setUploadProgress(0);
    },
  });

  const handleFiles = (files: FileList) => {
    const file = files[0];
    if (!file) return;

    const allowedTypes = ["audio/mpeg", "audio/wav", "audio/flac", "audio/mp4", "audio/x-m4a"];
    if (!allowedTypes.includes(file.type)) {
      toast({
        title: "Invalid file type",
        description: "Please upload an audio file (MP3, WAV, FLAC, M4A, or MP4).",
        variant: "destructive",
      });
      return;
    }

    const maxSize = 100 * 1024 * 1024; // 100MB
    if (file.size > maxSize) {
      toast({
        title: "File too large",
        description: "Please upload a file smaller than 100MB.",
        variant: "destructive",
      });
      return;
    }

    setSelectedFile(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFiles(e.dataTransfer.files);
    }
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      handleFiles(e.target.files);
    }
  };

  const handleUpload = async () => {
    if (!selectedFile) return;

    try {
      // Create meeting
      const meeting = await createMeetingMutation.mutateAsync({
        title: selectedFile.name.replace(/\.[^/.]+$/, ""), // Remove file extension
        language: "en-US",
        duration: null,
        speakerCount: 0,
      });

      onMeetingCreated(meeting.id);
      setUploadProgress(50);

      // Upload file for transcription
      await uploadTranscriptionMutation.mutateAsync({
        meetingId: meeting.id,
        file: selectedFile,
      });
    } catch (error) {
      console.error("Upload error:", error);
    }
  };

  const removeFile = () => {
    setSelectedFile(null);
    setUploadProgress(0);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg font-semibold text-dark-text">Upload Audio</CardTitle>
      </CardHeader>
      <CardContent>
        {!selectedFile ? (
          <div
            className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors cursor-pointer ${
              dragActive 
                ? "border-primary-custom bg-primary-custom/10" 
                : "border-gray-300 hover:border-primary-custom"
            }`}
            onDragEnter={handleDrag}
            onDragLeave={handleDrag}
            onDragOver={handleDrag}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
          >
            <CloudUpload className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <p className="text-audio-controls mb-2">Drag & drop your audio file here</p>
            <p className="text-sm text-gray-500 mb-4">or click to browse</p>
            <p className="text-xs text-gray-400">Supports MP3, WAV, FLAC, M4A, MP4 (up to 100MB)</p>
            
            <Button 
              variant="outline" 
              className="mt-4 border-primary-custom text-primary-custom hover:bg-primary-custom hover:text-white"
            >
              Choose File
            </Button>
            
            <input
              ref={fileInputRef}
              type="file"
              className="hidden"
              accept=".mp3,.wav,.flac,.m4a,.mp4,audio/*"
              onChange={handleInputChange}
            />
          </div>
        ) : (
          <div className="space-y-4">
            {/* Selected File Info */}
            <div className="flex items-center space-x-3 p-4 bg-gray-50 rounded-lg">
              <div className="bg-primary-custom/10 rounded-lg p-2">
                <FileAudio className="h-6 w-6 text-primary-custom" />
              </div>
              <div className="flex-1">
                <p className="font-medium text-dark-text truncate">{selectedFile.name}</p>
                <p className="text-sm text-audio-controls">{formatFileSize(selectedFile.size)}</p>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={removeFile}
                className="text-gray-500 hover:text-red-500"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>

            {/* Upload Progress */}
            {uploadProgress > 0 && (
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-dark-text">Uploading...</span>
                  <span className="text-audio-controls">{uploadProgress}%</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div 
                    className="bg-primary-custom h-2 rounded-full transition-all duration-300"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
              </div>
            )}

            {/* Upload Button */}
            <Button
              onClick={handleUpload}
              disabled={createMeetingMutation.isPending || uploadTranscriptionMutation.isPending}
              className="w-full bg-primary-custom hover:bg-primary-custom/90"
            >
              {createMeetingMutation.isPending || uploadTranscriptionMutation.isPending
                ? "Processing..."
                : "Upload & Transcribe"
              }
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
