import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Loader2, ArrowLeft, Users, Activity, FileText } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { useState } from "react";
import { useLocation } from "wouter";

export default function AdminPanel() {
  const { user, loading: authLoading } = useAuth();
  const [, navigate] = useLocation();
  const [activeTab, setActiveTab] = useState("users");

  // Check admin access
  if (!authLoading && user?.role !== "admin") {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle>Access Denied</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-gray-600 mb-4">You do not have permission to access the admin panel.</p>
            <Button onClick={() => navigate("/")} className="w-full">
              Go Back Home
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="animate-spin w-8 h-8" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 py-6 flex justify-between items-center">
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => navigate("/")}
            >
              <ArrowLeft className="w-4 h-4" />
            </Button>
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Admin Panel</h1>
              <p className="text-gray-600">System management and monitoring</p>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 py-8">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="users" className="flex items-center gap-2">
              <Users className="w-4 h-4" />
              Users
            </TabsTrigger>
            <TabsTrigger value="activity" className="flex items-center gap-2">
              <Activity className="w-4 h-4" />
              Activity
            </TabsTrigger>
            <TabsTrigger value="files" className="flex items-center gap-2">
              <FileText className="w-4 h-4" />
              Files
            </TabsTrigger>
          </TabsList>

          {/* Users Tab */}
          <TabsContent value="users" className="space-y-4">
            <UsersTab />
          </TabsContent>

          {/* Activity Tab */}
          <TabsContent value="activity" className="space-y-4">
            <ActivityTab />
          </TabsContent>

          {/* Files Tab */}
          <TabsContent value="files" className="space-y-4">
            <FilesTab />
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}

function UsersTab() {
  // This will be populated with user data
  return (
    <Card>
      <CardHeader>
        <CardTitle>Registered Users</CardTitle>
        <CardDescription>View all registered users and their account information</CardDescription>
      </CardHeader>
      <CardContent>
        <p className="text-gray-600">Users data will be displayed here</p>
      </CardContent>
    </Card>
  );
}

function ActivityTab() {
  const activityQuery = trpc.admin.getActivityLogs.useQuery({ limit: 100 });

  const formatDate = (date: Date) => {
    return new Date(date).toLocaleString();
  };

  const getActionBadgeColor = (action: string) => {
    switch (action) {
      case "login":
        return "bg-blue-100 text-blue-800";
      case "upload":
        return "bg-green-100 text-green-800";
      case "download":
        return "bg-purple-100 text-purple-800";
      case "delete":
        return "bg-red-100 text-red-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Activity Logs</CardTitle>
        <CardDescription>Recent user activities and system events</CardDescription>
      </CardHeader>
      <CardContent>
        {activityQuery.isLoading ? (
          <div className="flex justify-center py-8">
            <Loader2 className="animate-spin w-6 h-6" />
          </div>
        ) : activityQuery.data && activityQuery.data.length > 0 ? (
          <div className="space-y-2 max-h-96 overflow-y-auto">
            {activityQuery.data.map((log) => (
              <div
                key={log.id}
                className="flex items-center justify-between p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition"
              >
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <span className={`px-2 py-1 rounded text-xs font-medium ${getActionBadgeColor(log.action)}`}>
                      {log.action.toUpperCase()}
                    </span>
                    <p className="font-medium text-gray-900">User ID: {log.userId}</p>
                  </div>
                  <p className="text-sm text-gray-600 mt-1">{log.description}</p>
                  <p className="text-xs text-gray-500 mt-1">{formatDate(log.timestamp)}</p>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-center text-gray-500 py-8">No activity logs found</p>
        )}
      </CardContent>
    </Card>
  );
}

function FilesTab() {
  const filesQuery = trpc.admin.getAllFiles.useQuery({ limit: 100 });

  const formatBytes = (bytes: number) => {
    if (bytes === 0) return "0 B";
    const k = 1024;
    const sizes = ["B", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + " " + sizes[i];
  };

  const formatDate = (date: Date) => {
    return new Date(date).toLocaleDateString();
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>All Uploaded Files</CardTitle>
        <CardDescription>View all files uploaded by users</CardDescription>
      </CardHeader>
      <CardContent>
        {filesQuery.isLoading ? (
          <div className="flex justify-center py-8">
            <Loader2 className="animate-spin w-6 h-6" />
          </div>
        ) : filesQuery.data && filesQuery.data.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-3 px-4 font-medium">File Name</th>
                  <th className="text-left py-3 px-4 font-medium">User ID</th>
                  <th className="text-left py-3 px-4 font-medium">Size</th>
                  <th className="text-left py-3 px-4 font-medium">Type</th>
                  <th className="text-left py-3 px-4 font-medium">Uploaded</th>
                  <th className="text-left py-3 px-4 font-medium">Action</th>
                </tr>
              </thead>
              <tbody>
                {filesQuery.data.map((file) => (
                  <tr key={file.id} className="border-b hover:bg-gray-50">
                    <td className="py-3 px-4 font-medium text-gray-900">{file.fileName}</td>
                    <td className="py-3 px-4 text-gray-600">{file.userId}</td>
                    <td className="py-3 px-4 text-gray-600">{formatBytes(file.fileSize)}</td>
                    <td className="py-3 px-4 text-gray-600">{file.mimeType || "Unknown"}</td>
                    <td className="py-3 px-4 text-gray-600">{formatDate(file.uploadedAt)}</td>
                    <td className="py-3 px-4">
                      <a
                        href={file.cloudinaryUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-600 hover:underline text-xs"
                      >
                        View
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-center text-gray-500 py-8">No files found</p>
        )}
      </CardContent>
    </Card>
  );
}
