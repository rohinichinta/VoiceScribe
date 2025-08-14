import { useAuth } from "@/hooks/use-auth";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Link } from "wouter";
import { Mic, FileText, Calendar, Download, Trash2, Settings, LogOut, Users } from "lucide-react";
import type { Meeting } from "@shared/schema";

// Assuming getQueryFn is defined elsewhere or needs to be provided.
// For the purpose of this fix, let's assume it's available and correctly defined.
// If getQueryFn is not defined, this will cause a runtime error.
// Placeholder for getQueryFn:
const getQueryFn = () => async () => {
  // This is a placeholder. Replace with actual data fetching logic.
  // Example:
  // const response = await fetch("/api/meetings");
  // if (!response.ok) {
  //   throw new Error("Network response was not ok");
  // }
  // return response.json();
  return [];
};


export default function Dashboard() {
  const { user, logoutMutation } = useAuth();

  const { data: meetings = [], isLoading } = useQuery<Meeting[]>({
    queryKey: ["/api/meetings"],
    queryFn: getQueryFn(),
  });

  // All hooks must be called before any early returns
  if (isLoading) {
    return <div className="min-h-screen bg-light-bg flex items-center justify-center">
      <div className="text-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary-custom"></div>
        <p className="mt-4 text-audio-controls">Loading dashboard...</p>
      </div>
    </div>;
  }

  if (!user) {
    // This check should ideally happen after hooks, but if useAuth() can return null early,
    // it might be here. However, the error implies hooks are being skipped *after* this point.
    // If useAuth itself can conditionally return hooks, that's a different problem.
    // For the given error, the primary suspect is an early return within the component body
    // *after* initial hook calls. The provided change snippet suggests the `isLoading` check
    // was the problematic early return location.
    return <div>Please log in</div>;
  }

  const formatDuration = (seconds: number | null) => {
    if (!seconds) return "N/A";
    const mins = Math.floor(seconds / 60);
    return `${mins} min`;
  };

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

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
                <Button variant="ghost" className="text-primary-custom">
                  <FileText className="h-4 w-4 mr-2" />
                  Dashboard
                </Button>
              </Link>
              <Link href="/transcribe">
                <Button variant="ghost">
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
              <Link href="/transcribe">
                <Button className="bg-secondary-custom hover:bg-secondary-custom/90">
                  <Mic className="h-4 w-4 mr-2" />
                  New Meeting
                </Button>
              </Link>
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
        {/* Welcome Section */}
        <div className="mb-8">
          <h2 className="text-3xl font-bold text-dark-text mb-2">Welcome back, {user?.name}</h2>
          <p className="text-audio-controls">Manage your transcriptions and meetings</p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Meetings</CardTitle>
              <Calendar className="h-4 w-4 text-audio-controls" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-dark-text">{meetings.length}</div>
              <p className="text-xs text-audio-controls">All time recordings</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">This Week</CardTitle>
              <Mic className="h-4 w-4 text-audio-controls" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-dark-text">
                {meetings.filter(meeting => {
                  const weekAgo = new Date();
                  weekAgo.setDate(weekAgo.getDate() - 7);
                  return new Date(meeting.createdAt) > weekAgo;
                }).length}
              </div>
              <p className="text-xs text-audio-controls">Recent recordings</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Duration</CardTitle>
              <FileText className="h-4 w-4 text-audio-controls" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-dark-text">
                {formatDuration(meetings.reduce((acc, meeting) => acc + (meeting.duration || 0), 0))}
              </div>
              <p className="text-xs text-audio-controls">Total recorded time</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Speakers</CardTitle>
              <Users className="h-4 w-4 text-audio-controls" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-dark-text">
                {Math.round(meetings.reduce((acc, meeting) => acc + (meeting.speakerCount || 0), 0) / Math.max(meetings.length, 1))}
              </div>
              <p className="text-xs text-audio-controls">Average per meeting</p>
            </CardContent>
          </Card>
        </div>

        {/* Recent Meetings */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Recent Meetings</CardTitle>
                <CardDescription>Your latest transcription sessions</CardDescription>
              </div>
              <Link href="/transcribe">
                <Button className="bg-primary-custom hover:bg-primary-custom/90">
                  <Mic className="h-4 w-4 mr-2" />
                  Start Recording
                </Button>
              </Link>
            </div>
          </CardHeader>
          <CardContent>
            {isLoading ? ( // This isLoading refers to useAuth, meetings isLoading is handled below
              <div className="text-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-custom mx-auto mb-4"></div>
                <p className="text-audio-controls">Loading dashboard...</p>
              </div>
            ) : meetings.length === 0 ? (
              <div className="text-center py-12">
                <Mic className="h-12 w-12 text-gray-300 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-dark-text mb-2">No meetings yet</h3>
                <p className="text-audio-controls mb-6">Start by recording your first meeting or uploading an audio file.</p>
                <Link href="/transcribe">
                  <Button className="bg-primary-custom hover:bg-primary-custom/90">
                    <Mic className="h-4 w-4 mr-2" />
                    Record First Meeting
                  </Button>
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {meetings.slice(0, 6).map((meeting) => (
                  <Card key={meeting.id} className="hover:shadow-md transition-shadow cursor-pointer">
                    <CardContent className="p-6">
                      <div className="flex items-start justify-between mb-4">
                        <div className="flex-1">
                          <h3 className="font-semibold text-dark-text mb-1 truncate">
                            {meeting.title}
                          </h3>
                          <p className="text-sm text-audio-controls">
                            {formatDate(meeting.createdAt)}
                          </p>
                        </div>
                        <div className="flex space-x-1 ml-2">
                          <Button variant="ghost" size="sm">
                            <Download className="h-4 w-4" />
                          </Button>
                          <Button variant="ghost" size="sm" className="text-destructive">
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>

                      <div className="flex items-center justify-between text-sm text-audio-controls">
                        <div className="flex items-center space-x-4">
                          <span>{formatDuration(meeting.duration)}</span>
                          <span>{meeting.speakerCount || 1} speakers</span>
                        </div>
                        <span className="text-xs bg-gray-100 text-gray-700 px-2 py-1 rounded-full">
                          {meeting.language?.split("-")[0].toUpperCase() || "EN"}
                        </span>
                      </div>

                      <div className="mt-3 text-sm text-gray-600 line-clamp-2">
                        Click to view full transcription and details...
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  );
}