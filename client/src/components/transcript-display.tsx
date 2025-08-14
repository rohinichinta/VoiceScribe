import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Download, Share2, Copy, FileText, Loader2 } from "lucide-react";
import { ExportModal } from "./export-modal";
import { useToast } from "@/hooks/use-toast";
import type { Transcription } from "@shared/schema";

interface TranscriptDisplayProps {
  meetingId: string | null;
  isRecording: boolean;
}

interface TranscriptSegment {
  id: string;
  start: number;
  end: number;
  text: string;
  speaker: string;
}

export function TranscriptDisplay({ meetingId, isRecording }: TranscriptDisplayProps) {
  const { toast } = useToast();
  const [showExportModal, setShowExportModal] = useState(false);

  const { data: transcriptions = [], isLoading } = useQuery<Transcription[]>({
    queryKey: ["/api/transcriptions", meetingId],
    enabled: !!meetingId,
    refetchInterval: meetingId && isRecording ? 5000 : false, // Poll every 5 seconds while recording
  });

  const currentTranscription = transcriptions[0]; // Get the latest transcription
  const segments: TranscriptSegment[] = currentTranscription?.speakerData as TranscriptSegment[] || [];

  const copyToClipboard = async () => {
    if (!currentTranscription?.content) return;
    
    try {
      await navigator.clipboard.writeText(currentTranscription.content);
      toast({
        title: "Copied!",
        description: "Transcript copied to clipboard.",
      });
    } catch (error) {
      toast({
        title: "Copy failed",
        description: "Unable to copy to clipboard.",
        variant: "destructive",
      });
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const getSpeakerColor = (speaker: string) => {
    const colors = [
      "bg-primary-custom",
      "bg-accent-custom", 
      "bg-secondary-custom",
      "bg-purple-500",
      "bg-pink-500",
    ];
    const index = parseInt(speaker.replace(/\D/g, '')) || 1;
    return colors[(index - 1) % colors.length];
  };

  if (!meetingId) {
    return (
      <Card className="h-full min-h-[600px] flex flex-col">
        <CardHeader>
          <div className="text-center py-12">
            <FileText className="h-16 w-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-dark-text mb-2">Ready to Transcribe</h3>
            <p className="text-audio-controls">
              Upload an audio file or start recording to see the transcript here.
            </p>
          </div>
        </CardHeader>
      </Card>
    );
  }

  return (
    <Card className="h-full min-h-[600px] flex flex-col">
      {/* Header */}
      <CardHeader>
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-dark-text">Live Transcript</h2>
          <div className="flex items-center space-x-3">
            {isRecording && (
              <div className="flex items-center space-x-2">
                <div className="w-2 h-2 bg-secondary-custom rounded-full animate-pulse" />
                <span className="text-sm text-audio-controls">Live</span>
              </div>
            )}
            <Button variant="ghost" size="sm" onClick={copyToClipboard}>
              <Copy className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setShowExportModal(true)}>
              <Download className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="sm">
              <Share2 className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </CardHeader>

      {/* Content */}
      <CardContent className="flex-1 overflow-y-auto">
        {isLoading ? (
          <div className="text-center py-8">
            <Loader2 className="h-8 w-8 animate-spin text-primary-custom mx-auto mb-4" />
            <p className="text-audio-controls">Loading transcript...</p>
          </div>
        ) : !currentTranscription ? (
          <div className="text-center py-12">
            <FileText className="h-12 w-12 text-gray-300 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-dark-text mb-2">Processing...</h3>
            <p className="text-audio-controls">
              Your audio is being processed. The transcript will appear here shortly.
            </p>
          </div>
        ) : currentTranscription.status === "processing" ? (
          <div className="text-center py-12">
            <Loader2 className="h-12 w-12 animate-spin text-primary-custom mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-dark-text mb-2">Transcribing...</h3>
            <p className="text-audio-controls">
              AI is processing your audio. This may take a few minutes.
            </p>
            <Badge variant="secondary" className="mt-4">
              Status: {currentTranscription.status}
            </Badge>
          </div>
        ) : currentTranscription.status === "failed" ? (
          <div className="text-center py-12">
            <FileText className="h-12 w-12 text-red-300 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-dark-text mb-2">Transcription Failed</h3>
            <p className="text-audio-controls">
              There was an error processing your audio file. Please try again.
            </p>
            <Badge variant="destructive" className="mt-4">
              Status: {currentTranscription.status}
            </Badge>
          </div>
        ) : (
          <div className="space-y-6">
            {segments.length > 0 ? (
              segments.map((segment, index) => (
                <div key={segment.id || index} className="flex space-x-4">
                  <div className="flex-shrink-0">
                    <div className={`w-8 h-8 ${getSpeakerColor(segment.speaker)} rounded-full flex items-center justify-center text-white text-xs font-medium`}>
                      <span>{segment.speaker.replace('Speaker ', 'S')}</span>
                    </div>
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center space-x-2 mb-1">
                      <span className="text-sm font-medium text-dark-text">{segment.speaker}</span>
                      <span className="text-xs text-audio-controls">
                        {formatTime(segment.start)}
                      </span>
                    </div>
                    <p className="text-dark-text leading-relaxed">{segment.text}</p>
                  </div>
                </div>
              ))
            ) : (
              // Fallback to plain text if no segments
              <div className="prose max-w-none">
                <p className="text-dark-text leading-relaxed whitespace-pre-wrap">
                  {currentTranscription.content}
                </p>
              </div>
            )}

            {/* Live typing indicator */}
            {isRecording && (
              <div className="flex space-x-4 opacity-75">
                <div className="flex-shrink-0">
                  <div className="w-8 h-8 bg-gray-300 rounded-full flex items-center justify-center text-white text-xs font-medium animate-pulse">
                    <FileText className="h-4 w-4" />
                  </div>
                </div>
                <div className="flex-1">
                  <div className="flex items-center space-x-2 mb-1">
                    <span className="text-sm font-medium text-gray-500">Transcribing...</span>
                  </div>
                  <div className="flex space-x-1">
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" />
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: "0.1s" }} />
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: "0.2s" }} />
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </CardContent>

      {/* Footer */}
      {currentTranscription && currentTranscription.status === "completed" && (
        <div className="border-t border-gray-200 p-4">
          <div className="flex items-center justify-between">
            <div className="text-sm text-audio-controls">
              <span>{currentTranscription.wordCount || 0} words</span>
              {segments.length > 0 && (
                <>
                  <span className="mx-2">•</span>
                  <span>{Math.ceil(segments[segments.length - 1]?.end / 60) || 0} min</span>
                </>
              )}
            </div>
            <div className="flex space-x-2">
              <Button 
                variant="outline" 
                size="sm"
                onClick={copyToClipboard}
                className="text-audio-controls hover:text-dark-text"
              >
                <Copy className="h-4 w-4 mr-1" />
                Copy
              </Button>
              <Button 
                size="sm"
                onClick={() => setShowExportModal(true)}
                className="bg-accent-custom hover:bg-accent-custom/90 text-white"
              >
                <Download className="h-4 w-4 mr-1" />
                Export
              </Button>
              <Button 
                size="sm"
                className="bg-secondary-custom hover:bg-secondary-custom/90 text-white"
              >
                <FileText className="h-4 w-4 mr-1" />
                Save
              </Button>
            </div>
          </div>
        </div>
      )}

      <ExportModal 
        isOpen={showExportModal}
        onClose={() => setShowExportModal(false)}
        transcriptionId={currentTranscription?.id}
      />
    </Card>
  );
}
