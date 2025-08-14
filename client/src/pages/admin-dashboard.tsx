import { useAuth } from "@/hooks/use-auth";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Link } from "wouter";
import { Mic, Users, Settings, LogOut, FileText, Trash2, Shield, User as UserIcon } from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { User, Meeting } from "@shared/schema";

export default function AdminDashboard() {
  const { user, logoutMutation } = useAuth();
  const { toast } = useToast();

  // Redirect if not admin
  if (user?.role !== "admin") {
    return (
      <div className="min-h-screen bg-light-bg flex items-center justify-center">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle>Access Denied</CardTitle>
            <CardDescription>You need admin privileges to access this page.</CardDescription>
          </CardHeader>
          <CardContent>
            <Link href="/">
              <Button className="w-full">Go to Dashboard</Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  const { data: users = [], isLoading: usersLoading } = useQuery<User[]>({
    queryKey: ["/api/admin/users"],
  });

  const { data: meetings = [], isLoading: meetingsLoading } = useQuery<Meeting[]>({
    queryKey: ["/api/admin/meetings"],
  });

  const updateRoleMutation = useMutation({
    mutationFn: async ({ userId, role }: { userId: string; role: string }) => {
      await apiRequest("PUT", `/api/admin/users/${userId}/role`, { role });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/users"] });
      toast({
        title: "Success",
        description: "User role updated successfully",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const deleteUserMutation = useMutation({
    mutationFn: async (userId: string) => {
      await apiRequest("DELETE", `/api/admin/users/${userId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/users"] });
      toast({
        title: "Success",
        description: "User deleted successfully",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const formatDate = (date: string | Date) => {
    const dateObj = typeof date === 'string' ? new Date(date) : date;
    return dateObj.toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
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
                <Shield className="h-5 w-5" />
              </div>
              <h1 className="text-xl font-bold text-dark-text">Admin Dashboard</h1>
            </div>

            <nav className="hidden md:flex items-center space-x-6">
              <Link href="/">
                <Button variant="ghost">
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
              <Link href="/admin">
                <Button variant="ghost" className="text-primary-custom">
                  <Users className="h-4 w-4 mr-2" />
                  Admin
                </Button>
              </Link>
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
        {/* Stats Overview */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Users</CardTitle>
              <Users className="h-4 w-4 text-audio-controls" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-dark-text">{users.length}</div>
              <p className="text-xs text-audio-controls">Platform users</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Admins</CardTitle>
              <Shield className="h-4 w-4 text-audio-controls" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-dark-text">
                {users.filter(u => u.role === "admin").length}
              </div>
              <p className="text-xs text-audio-controls">Admin users</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Meetings</CardTitle>
              <Mic className="h-4 w-4 text-audio-controls" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-dark-text">{meetings.length}</div>
              <p className="text-xs text-audio-controls">All platform meetings</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">This Week</CardTitle>
              <FileText className="h-4 w-4 text-audio-controls" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-dark-text">
                {meetings.filter(meeting => {
                  const weekAgo = new Date();
                  weekAgo.setDate(weekAgo.getDate() - 7);
                  return new Date(meeting.createdAt) > weekAgo;
                }).length}
              </div>
              <p className="text-xs text-audio-controls">Recent meetings</p>
            </CardContent>
          </Card>
        </div>

        {/* Users Management */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle>User Management</CardTitle>
            <CardDescription>Manage user accounts and permissions</CardDescription>
          </CardHeader>
          <CardContent>
            {usersLoading ? (
              <div className="text-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-custom mx-auto mb-4"></div>
                <p className="text-audio-controls">Loading users...</p>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>User</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Role</TableHead>
                    <TableHead>Joined</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {users.map((userData) => (
                    <TableRow key={userData.id}>
                      <TableCell>
                        <div className="flex items-center space-x-3">
                          <div className="bg-primary-custom/10 rounded-full p-2">
                            <UserIcon className="h-4 w-4 text-primary-custom" />
                          </div>
                          <div>
                            <div className="font-medium text-dark-text">{userData.name}</div>
                            <div className="text-sm text-audio-controls">ID: {userData.id.slice(0, 8)}...</div>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="text-dark-text">{userData.email}</TableCell>
                      <TableCell>
                        <div className="flex items-center space-x-2">
                          <Badge variant={userData.role === "admin" ? "default" : "secondary"}>
                            {userData.role === "admin" ? (
                              <>
                                <Shield className="h-3 w-3 mr-1" />
                                Admin
                              </>
                            ) : (
                              <>
                                <UserIcon className="h-3 w-3 mr-1" />
                                User
                              </>
                            )}
                          </Badge>
                          <Select
                            value={userData.role}
                            onValueChange={(role) => updateRoleMutation.mutate({ userId: userData.id, role })}
                            disabled={updateRoleMutation.isPending || userData.id === user?.id}
                          >
                            <SelectTrigger className="w-24 h-8">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="user">User</SelectItem>
                              <SelectItem value="admin">Admin</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </TableCell>
                      <TableCell className="text-audio-controls">
                        {formatDate(userData.createdAt)}
                      </TableCell>
                      <TableCell>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-destructive hover:text-destructive"
                          onClick={() => deleteUserMutation.mutate(userData.id)}
                          disabled={deleteUserMutation.isPending || userData.id === user?.id}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        {/* Recent Meetings Overview */}
        <Card>
          <CardHeader>
            <CardTitle>Recent Meetings</CardTitle>
            <CardDescription>Platform-wide meeting activity</CardDescription>
          </CardHeader>
          <CardContent>
            {meetingsLoading ? (
              <div className="text-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-custom mx-auto mb-4"></div>
                <p className="text-audio-controls">Loading meetings...</p>
              </div>
            ) : meetings.length === 0 ? (
              <div className="text-center py-12">
                <Mic className="h-12 w-12 text-gray-300 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-dark-text mb-2">No meetings yet</h3>
                <p className="text-audio-controls">Users haven't started creating meetings.</p>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Meeting</TableHead>
                    <TableHead>User ID</TableHead>
                    <TableHead>Language</TableHead>
                    <TableHead>Duration</TableHead>
                    <TableHead>Created</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {meetings.slice(0, 10).map((meeting) => (
                    <TableRow key={meeting.id}>
                      <TableCell>
                        <div className="font-medium text-dark-text">{meeting.title}</div>
                        <div className="text-sm text-audio-controls">ID: {meeting.id.slice(0, 8)}...</div>
                      </TableCell>
                      <TableCell className="text-audio-controls">{meeting.userId.slice(0, 8)}...</TableCell>
                      <TableCell>
                        <Badge variant="outline">
                          {meeting.language?.split("-")[0].toUpperCase() || "EN"}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-audio-controls">
                        {meeting.duration ? `${Math.floor(meeting.duration / 60)} min` : "N/A"}
                      </TableCell>
                      <TableCell className="text-audio-controls">
                        {formatDate(meeting.createdAt)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
