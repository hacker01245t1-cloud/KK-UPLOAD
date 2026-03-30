import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Loader2, Upload, Download, Trash2, LogOut, Lock, Globe, MoreVertical } from "lucide-react";
import { getLoginUrl } from "@/const";
import { trpc } from "@/lib/trpc";
import { useState, useRef } from "react";
import { toast } from "sonner";
import { useLocation } from "wouter";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export default function Home() {
  const { user, loading, isAuthenticated, logout } = useAuth();
  const [, navigate] = useLocation();
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Queries
  const storageQuery = trpc.files.getStorageInfo.useQuery(undefined, {
    enabled: isAuthenticated,
  });
  const filesQuery = trpc.files.listUserFiles.useQuery(undefined, {
    enabled: isAuthenticated,
  });
  const publicFilesQuery = trpc.files.getPublicFiles.useQuery({ limit: 50 });

  // Mutations
  const uploadMutation = trpc.files.uploadFile.useMutation();
  const deleteMutation = trpc.files.deleteFile.useMutation();
  const togglePrivacyMutation = trpc.files.togglePrivacy.useMutation();

  const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    setUploadProgress(0);

    try {
      // Read file as base64
      const reader = new FileReader();
      reader.onload = async (e) => {
        try {
          const base64String = (e.target?.result as string).split(",")[1];
          setUploadProgress(30); // Simulate progress

          // Upload file
          await uploadMutation.mutateAsync({
            fileName: file.name,
            fileData: base64String,
            mimeType: file.type,
          });

          setUploadProgress(100);
          toast.success("File uploaded successfully!");

          // Refresh file list and storage info
          await filesQuery.refetch();
          await storageQuery.refetch();

          // Reset input
          if (fileInputRef.current) {
            fileInputRef.current.value = "";
          }
        } catch (error) {
          console.error("Upload error:", error);
          toast.error("Failed to upload file");
        } finally {
          setIsUploading(false);
          setUploadProgress(0);
        }
      };
      reader.readAsDataURL(file);
    } catch (error) {
      console.error("File read error:", error);
      toast.error("Failed to read file");
      setIsUploading(false);
      setUploadProgress(0);
    }
  };

  const handleDeleteFile = async (fileId: number) => {
    try {
      await deleteMutation.mutateAsync({ fileId });
      toast.success("File deleted successfully!");
      await filesQuery.refetch();
      await storageQuery.refetch();
    } catch (error) {
      console.error("Delete error:", error);
      toast.error("Failed to delete file");
    }
  };

  const handleTogglePrivacy = async (fileId: number) => {
    try {
      await togglePrivacyMutation.mutateAsync({ fileId });
      toast.success("File privacy updated!");
      await filesQuery.refetch();
      await publicFilesQuery.refetch();
    } catch (error) {
      console.error("Toggle privacy error:", error);
      toast.error("Failed to update file privacy");
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate("/");
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="animate-spin w-8 h-8" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100 p-4">
        <div className="text-center max-w-md">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">KK Upload</h1>
          <p className="text-gray-600 mb-8">
            A secure file upload and management system with Cloudinary integration
          </p>
          <a href={getLoginUrl()}>
            <Button size="lg" className="w-full">
              Sign In to Get Started
            </Button>
          </a>
        </div>
      </div>
    );
  }

  const storageInfo = storageQuery.data;
  const userFiles = filesQuery.data || [];
  const publicFiles = publicFilesQuery.data || [];

  // Calculate storage percentages
  const usedPercent = storageInfo
    ? Math.min(100, (storageInfo.usedBytes / storageInfo.totalQuotaBytes) * 100)
    : 0;

  const formatBytes = (bytes: number) => {
    if (bytes === 0) return "0 B";
    const k = 1024;
    const sizes = ["B", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + " " + sizes[i];
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 py-6 flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">KK Upload</h1>
            <p className="text-gray-600">Welcome, {user?.name || user?.email}</p>
          </div>
          <div className="flex gap-4">
            {user?.role === "admin" && (
              <Button
                variant="outline"
                onClick={() => navigate("/admin")}
              >
                Admin Panel
              </Button>
            )}
            <Button
              variant="ghost"
              onClick={handleLogout}
              className="flex items-center gap-2"
            >
              <LogOut className="w-4 h-4" />
              Logout
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 py-8">
        {/* Storage Info Card */}
        {storageInfo && (
          <Card className="mb-8">
            <CardHeader>
              <CardTitle>Storage Usage</CardTitle>
              <CardDescription>Your file storage quota</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div>
                  <div className="flex justify-between text-sm mb-2">
                    <span className="font-medium">Used Storage</span>
                    <span className="text-gray-600">
                      {formatBytes(storageInfo.usedBytes)} / {formatBytes(storageInfo.totalQuotaBytes)}
                    </span>
                  </div>
                  <Progress value={usedPercent} className="h-2" />
                  <p className="text-xs text-gray-500 mt-2">
                    {formatBytes(storageInfo.remainingBytes)} remaining
                  </p>
                </div>
                <div className="grid grid-cols-3 gap-4 pt-4">
                  <div className="text-center">
                    <p className="text-2xl font-bold text-blue-600">{storageInfo.fileCount}</p>
                    <p className="text-sm text-gray-600">Files</p>
                  </div>
                  <div className="text-center">
                    <p className="text-2xl font-bold text-green-600">
                      {Math.round(usedPercent)}%
                    </p>
                    <p className="text-sm text-gray-600">Used</p>
                  </div>
                  <div className="text-center">
                    <p className="text-2xl font-bold text-purple-600">
                      {Math.round(100 - usedPercent)}%
                    </p>
                    <p className="text-sm text-gray-600">Available</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Upload Section */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle>Upload File</CardTitle>
            <CardDescription>Upload a new file to your storage</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <input
                ref={fileInputRef}
                type="file"
                onChange={handleFileSelect}
                disabled={isUploading}
                className="hidden"
              />
              <Button
                onClick={() => fileInputRef.current?.click()}
                disabled={isUploading}
                className="w-full"
                size="lg"
              >
                {isUploading ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Uploading...
                  </>
                ) : (
                  <>
                    <Upload className="w-4 h-4 mr-2" />
                    Choose File
                  </>
                )}
              </Button>

              {isUploading && (
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>Upload Progress</span>
                    <span className="font-medium">{Math.min(uploadProgress, 100)}%</span>
                  </div>
                  <Progress value={Math.min(uploadProgress, 100)} className="h-2" />
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Your Files */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle>Your Files</CardTitle>
            <CardDescription>
              {userFiles.length} file{userFiles.length !== 1 ? "s" : ""} uploaded
            </CardDescription>
          </CardHeader>
          <CardContent>
            {filesQuery.isLoading ? (
              <div className="flex justify-center py-8">
                <Loader2 className="animate-spin w-6 h-6" />
              </div>
            ) : userFiles.length === 0 ? (
              <p className="text-center text-gray-500 py-8">No files uploaded yet</p>
            ) : (
              <div className="space-y-2">
                {userFiles.map((file) => (
                  <div
                    key={file.id}
                    className="flex items-center justify-between p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition"
                  >
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <p className="font-medium text-gray-900">{file.fileName}</p>
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium ${file.isPublic ? "bg-green-100 text-green-800" : "bg-gray-200 text-gray-700"}`}>
                          {file.isPublic ? (
                            <>
                              <Globe className="w-3 h-3" />
                              Public
                            </>
                          ) : (
                            <>
                              <Lock className="w-3 h-3" />
                              Private
                            </>
                          )}
                        </span>
                      </div>
                      <p className="text-sm text-gray-500">
                        {formatBytes(file.fileSize)} • {new Date(file.uploadedAt).toLocaleDateString()}
                      </p>
                    </div>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="sm">
                          <MoreVertical className="w-4 h-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem asChild>
                          <a
                            href={file.cloudinaryUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center cursor-pointer"
                          >
                            <Download className="w-4 h-4 mr-2" />
                            Download
                          </a>
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => handleTogglePrivacy(file.id)}
                          disabled={togglePrivacyMutation.isPending}
                        >
                          {file.isPublic ? (
                            <>
                              <Lock className="w-4 h-4 mr-2" />
                              Make Private
                            </>
                          ) : (
                            <>
                              <Globe className="w-4 h-4 mr-2" />
                              Make Public
                            </>
                          )}
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => handleDeleteFile(file.id)}
                          disabled={deleteMutation.isPending}
                          className="text-red-600"
                        >
                          <Trash2 className="w-4 h-4 mr-2" />
                          Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Public Files */}
        <Card>
          <CardHeader>
            <CardTitle>Public Files</CardTitle>
            <CardDescription>
              {publicFiles.length} public file{publicFiles.length !== 1 ? "s" : ""} shared by all users
            </CardDescription>
          </CardHeader>
          <CardContent>
            {publicFilesQuery.isLoading ? (
              <div className="flex justify-center py-8">
                <Loader2 className="animate-spin w-6 h-6" />
              </div>
            ) : publicFiles.length === 0 ? (
              <p className="text-center text-gray-500 py-8">No public files available</p>
            ) : (
              <div className="space-y-2">
                {publicFiles.map((file) => (
                  <div
                    key={file.id}
                    className="flex items-center justify-between p-4 bg-blue-50 rounded-lg hover:bg-blue-100 transition"
                  >
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <Globe className="w-4 h-4 text-blue-600" />
                        <p className="font-medium text-gray-900">{file.fileName}</p>
                      </div>
                      <p className="text-sm text-gray-500">
                        {formatBytes(file.fileSize)} • {new Date(file.uploadedAt).toLocaleDateString()}
                      </p>
                    </div>
                    <a
                      href={file.cloudinaryUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-2 hover:bg-blue-200 rounded transition"
                      title="Download"
                    >
                      <Download className="w-4 h-4 text-blue-600" />
                    </a>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
