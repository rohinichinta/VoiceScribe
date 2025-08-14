import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Checkbox } from "@/components/ui/checkbox";
import { Download, FileText, File, X } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface ExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  transcriptionId?: string;
}

export function ExportModal({ isOpen, onClose, transcriptionId }: ExportModalProps) {
  const { toast } = useToast();
  const [format, setFormat] = useState("txt");
  const [includeSpeakers, setIncludeSpeakers] = useState(true);
  const [includeTimestamps, setIncludeTimestamps] = useState(false);

  const exportMutation = useMutation({
    mutationFn: async () => {
      if (!transcriptionId) throw new Error("No transcription selected");
      
      const params = new URLSearchParams({
        format,
        includeSpeakers: includeSpeakers.toString(),
        includeTimestamps: includeTimestamps.toString(),
      });

      const response = await fetch(`/api/transcriptions/${transcriptionId}/export?${params}`, {
        credentials: "include",
      });

      if (!response.ok) {
        throw new Error("Export failed");
      }

      // Get filename from response headers or create one
      const contentDisposition = response.headers.get("content-disposition");
      let filename = "transcript.txt";
      if (contentDisposition) {
        const match = contentDisposition.match(/filename="(.+)"/);
        if (match) filename = match[1];
      }

      const blob = await response.blob();
      
      // Create download link
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
    },
    onSuccess: () => {
      toast({
        title: "Export successful",
        description: "Your transcript has been downloaded.",
      });
      onClose();
    },
    onError: (error: Error) => {
      toast({
        title: "Export failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleExport = () => {
    exportMutation.mutate();
  };

  const getFormatIcon = (formatType: string) => {
    switch (formatType) {
      case "txt":
        return <FileText className="h-4 w-4" />;
      case "pdf":
        return <File className="h-4 w-4" />;
      case "docx":
        return <File className="h-4 w-4" />;
      default:
        return <FileText className="h-4 w-4" />;
    }
  };

  const getFormatDescription = (formatType: string) => {
    switch (formatType) {
      case "txt":
        return "Plain text file, perfect for simple viewing and editing";
      case "pdf":
        return "Professional PDF document with formatting";
      case "docx":
        return "Microsoft Word document for advanced editing";
      default:
        return "";
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <div>
              <DialogTitle className="text-dark-text">Export Transcript</DialogTitle>
              <DialogDescription className="text-audio-controls">
                Choose your preferred export format and options
              </DialogDescription>
            </div>
            <Button variant="ghost" size="sm" onClick={onClose}>
              <X className="h-4 w-4" />
            </Button>
          </div>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* Format Selection */}
          <div>
            <Label className="text-sm font-medium text-dark-text mb-4 block">Export Format</Label>
            <RadioGroup value={format} onValueChange={setFormat}>
              <div className="space-y-3">
                {[
                  { value: "txt", label: "Plain Text (.txt)", description: "Simple text format" },
                  { value: "pdf", label: "PDF Document (.pdf)", description: "Formatted document" },
                  { value: "docx", label: "Word Document (.docx)", description: "Microsoft Word format" },
                ].map((option) => (
                  <div key={option.value} className="flex items-start space-x-3 p-3 border border-gray-200 rounded-lg hover:bg-gray-50 cursor-pointer">
                    <RadioGroupItem value={option.value} id={option.value} className="mt-1" />
                    <div className="flex-1 cursor-pointer" onClick={() => setFormat(option.value)}>
                      <div className="flex items-center space-x-2">
                        {getFormatIcon(option.value)}
                        <Label htmlFor={option.value} className="font-medium text-dark-text cursor-pointer">
                          {option.label}
                        </Label>
                      </div>
                      <p className="text-sm text-audio-controls mt-1">{getFormatDescription(option.value)}</p>
                    </div>
                  </div>
                ))}
              </div>
            </RadioGroup>
          </div>

          {/* Export Options */}
          <div className="space-y-4">
            <Label className="text-sm font-medium text-dark-text">Export Options</Label>
            
            <div className="space-y-3">
              <div className="flex items-center space-x-3 p-3 border border-gray-200 rounded-lg">
                <Checkbox
                  id="includeSpeakers"
                  checked={includeSpeakers}
                  onCheckedChange={setIncludeSpeakers}
                />
                <div className="flex-1">
                  <Label htmlFor="includeSpeakers" className="font-medium text-dark-text cursor-pointer">
                    Include speaker identification
                  </Label>
                  <p className="text-sm text-audio-controls">Show who said what in the transcript</p>
                </div>
              </div>

              <div className="flex items-center space-x-3 p-3 border border-gray-200 rounded-lg">
                <Checkbox
                  id="includeTimestamps"
                  checked={includeTimestamps}
                  onCheckedChange={setIncludeTimestamps}
                />
                <div className="flex-1">
                  <Label htmlFor="includeTimestamps" className="font-medium text-dark-text cursor-pointer">
                    Include timestamps
                  </Label>
                  <p className="text-sm text-audio-controls">Add time markers for each speaker segment</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex justify-end space-x-3 pt-4 border-t">
          <Button
            variant="outline"
            onClick={onClose}
            disabled={exportMutation.isPending}
            className="text-audio-controls border-gray-300 hover:bg-gray-50"
          >
            Cancel
          </Button>
          <Button
            onClick={handleExport}
            disabled={exportMutation.isPending || !transcriptionId}
            className="bg-primary-custom hover:bg-primary-custom/90 text-white"
          >
            {exportMutation.isPending ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2" />
                Exporting...
              </>
            ) : (
              <>
                <Download className="h-4 w-4 mr-2" />
                Export {format.toUpperCase()}
              </>
            )}
          </Button>
        </div>

        {/* Format Info */}
        <div className="bg-muted/50 rounded-lg p-3 text-xs text-audio-controls">
          <p className="font-medium mb-1">Export Information:</p>
          <ul className="space-y-1">
            <li>• Text format: Basic transcript content only</li>
            <li>• PDF format: Formatted document with proper styling</li>
            <li>• Word format: Editable document for further modifications</li>
          </ul>
        </div>
      </DialogContent>
    </Dialog>
  );
}
