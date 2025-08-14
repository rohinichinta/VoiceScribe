import { useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertUserSchema, loginSchema } from "@shared/schema";
import { Mic, Users, FileText, Download } from "lucide-react";
import type { InsertUser, LoginCredentials } from "@shared/schema";

export default function AuthPage() {
  const { user, loginMutation, registerMutation } = useAuth();
  const [, setLocation] = useLocation();

  // Redirect if already logged in
  if (user) {
    setLocation("/");
    return null;
  }

  const loginForm = useForm<LoginCredentials>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  const registerForm = useForm<InsertUser>({
    resolver: zodResolver(insertUserSchema),
    defaultValues: {
      email: "",
      password: "",
      name: "",
      role: "user",
    },
  });

  const onLogin = (data: LoginCredentials) => {
    loginMutation.mutate(data);
  };

  const onRegister = (data: InsertUser) => {
    registerMutation.mutate(data);
  };

  return (
    <div className="min-h-screen bg-light-bg flex">
      {/* Left Column - Forms */}
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="w-full max-w-md space-y-8">
          {/* Logo */}
          <div className="text-center">
            <div className="bg-primary-custom text-white w-16 h-16 rounded-xl flex items-center justify-center mx-auto mb-4">
              <Mic className="h-8 w-8" />
            </div>
            <h1 className="text-3xl font-bold text-dark-text">VoiceTranscribe</h1>
            <p className="text-audio-controls mt-2">AI-Powered Meeting Transcription</p>
          </div>

          {/* Auth Forms */}
          <Tabs defaultValue="login" className="space-y-6">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="login">Sign In</TabsTrigger>
              <TabsTrigger value="register">Sign Up</TabsTrigger>
            </TabsList>

            {/* Login Form */}
            <TabsContent value="login">
              <Card>
                <CardHeader>
                  <CardTitle>Welcome back</CardTitle>
                  <CardDescription>
                    Sign in to your account to continue transcribing
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <form onSubmit={loginForm.handleSubmit(onLogin)} className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="login-email">Email</Label>
                      <Input
                        id="login-email"
                        type="email"
                        placeholder="Enter your email"
                        {...loginForm.register("email")}
                        disabled={loginMutation.isPending}
                      />
                      {loginForm.formState.errors.email && (
                        <p className="text-sm text-destructive">
                          {loginForm.formState.errors.email.message}
                        </p>
                      )}
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="login-password">Password</Label>
                      <Input
                        id="login-password"
                        type="password"
                        placeholder="Enter your password"
                        {...loginForm.register("password")}
                        disabled={loginMutation.isPending}
                      />
                      {loginForm.formState.errors.password && (
                        <p className="text-sm text-destructive">
                          {loginForm.formState.errors.password.message}
                        </p>
                      )}
                    </div>

                    <Button 
                      type="submit" 
                      className="w-full bg-primary-custom hover:bg-primary-custom/90"
                      disabled={loginMutation.isPending}
                    >
                      {loginMutation.isPending ? "Signing in..." : "Sign In"}
                    </Button>
                  </form>

                  <div className="mt-6 p-4 bg-muted rounded-lg">
                    <p className="text-sm font-medium text-dark-text mb-2">Demo Credentials:</p>
                    <p className="text-xs text-audio-controls">Admin: admin@transcribe.com / Admin123!</p>
                    <p className="text-xs text-audio-controls">User: user@example.com / password123</p>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Register Form */}
            <TabsContent value="register">
              <Card>
                <CardHeader>
                  <CardTitle>Create account</CardTitle>
                  <CardDescription>
                    Get started with your transcription platform
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <form onSubmit={registerForm.handleSubmit(onRegister)} className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="register-name">Full Name</Label>
                      <Input
                        id="register-name"
                        type="text"
                        placeholder="Enter your full name"
                        {...registerForm.register("name")}
                        disabled={registerMutation.isPending}
                      />
                      {registerForm.formState.errors.name && (
                        <p className="text-sm text-destructive">
                          {registerForm.formState.errors.name.message}
                        </p>
                      )}
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="register-email">Email</Label>
                      <Input
                        id="register-email"
                        type="email"
                        placeholder="Enter your email"
                        {...registerForm.register("email")}
                        disabled={registerMutation.isPending}
                      />
                      {registerForm.formState.errors.email && (
                        <p className="text-sm text-destructive">
                          {registerForm.formState.errors.email.message}
                        </p>
                      )}
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="register-password">Password</Label>
                      <Input
                        id="register-password"
                        type="password"
                        placeholder="Enter your password"
                        {...registerForm.register("password")}
                        disabled={registerMutation.isPending}
                      />
                      {registerForm.formState.errors.password && (
                        <p className="text-sm text-destructive">
                          {registerForm.formState.errors.password.message}
                        </p>
                      )}
                    </div>

                    <Button 
                      type="submit" 
                      className="w-full bg-primary-custom hover:bg-primary-custom/90"
                      disabled={registerMutation.isPending}
                    >
                      {registerMutation.isPending ? "Creating account..." : "Create Account"}
                    </Button>
                  </form>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </div>

      {/* Right Column - Hero Section */}
      <div className="hidden lg:flex flex-1 bg-gradient-to-br from-primary-custom to-primary-custom/80 items-center justify-center p-12 text-white">
        <div className="max-w-lg text-center space-y-8">
          <div>
            <h2 className="text-4xl font-bold mb-4">Transform Your Meetings</h2>
            <p className="text-xl opacity-90 leading-relaxed">
              AI-powered transcription that captures every word, identifies speakers, and makes your meetings searchable.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-6">
            <div className="text-center space-y-2">
              <div className="bg-white/20 rounded-lg p-4 mx-auto w-16 h-16 flex items-center justify-center">
                <Mic className="h-8 w-8" />
              </div>
              <h3 className="font-semibold">Real-time Transcription</h3>
              <p className="text-sm opacity-75">Live speech-to-text with high accuracy</p>
            </div>

            <div className="text-center space-y-2">
              <div className="bg-white/20 rounded-lg p-4 mx-auto w-16 h-16 flex items-center justify-center">
                <Users className="h-8 w-8" />
              </div>
              <h3 className="font-semibold">Speaker ID</h3>
              <p className="text-sm opacity-75">Automatic speaker identification</p>
            </div>

            <div className="text-center space-y-2">
              <div className="bg-white/20 rounded-lg p-4 mx-auto w-16 h-16 flex items-center justify-center">
                <FileText className="h-8 w-8" />
              </div>
              <h3 className="font-semibold">Smart Search</h3>
              <p className="text-sm opacity-75">Find any part of your meetings instantly</p>
            </div>

            <div className="text-center space-y-2">
              <div className="bg-white/20 rounded-lg p-4 mx-auto w-16 h-16 flex items-center justify-center">
                <Download className="h-8 w-8" />
              </div>
              <h3 className="font-semibold">Export Options</h3>
              <p className="text-sm opacity-75">PDF, Word, and text formats</p>
            </div>
          </div>

          <div className="bg-white/10 rounded-lg p-6 backdrop-blur-sm">
            <p className="text-sm opacity-90">
              "VoiceTranscribe has revolutionized how we handle meeting notes. The accuracy is incredible and the speaker identification saves us hours."
            </p>
            <p className="mt-2 text-xs font-medium">— Sarah Chen, Product Manager</p>
          </div>
        </div>
      </div>
    </div>
  );
}
