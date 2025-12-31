import { Switch, Route, Link } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Dashboard } from "@/components/Dashboard";
import { DispatcherBoard } from "@/components/DispatcherBoard";
import { ResponderInterface } from "@/components/ResponderInterface";
import { CitizenInterface } from "@/components/CitizenInterface";
import { CerebralConsole } from "@/components/CerebralConsole";
import { BrainInterface } from "@/components/BrainInterface";
import { TutorialTrigger } from "@/components/InteractiveTutorial";
import { PermissionsProvider } from "@/contexts/PermissionsContext";
import { DemoModeProvider } from "@/contexts/DemoModeContext";
import { LiveModeProvider } from "@/contexts/LiveModeContext";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { PasswordGuard } from "@/components/PasswordGuard";
import { SafetyBanner, LiveModeIndicator } from "@/components/SafetyBanner";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Shield, Radio, Users, Brain, Smartphone, Command } from "lucide-react";
import NotFound from "@/pages/not-found";

function RoleLandingPage() {
  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4">
      <div className="text-center mb-8">
        <h1 className="text-3xl font-bold text-foreground mb-2">LPM V2 Cerebral Console</h1>
        <p className="text-muted-foreground">Life Preservation Model - Select Your Interface</p>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-4xl w-full">
        <Link href="/citizen">
          <Card className="hover-elevate cursor-pointer h-full" data-testid="card-citizen">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Smartphone className="h-5 w-5 text-mrsg-cyan" />
                Citizen Interface
              </CardTitle>
              <CardDescription>Mobile-first safety interface with danger button and anonymous reporting</CardDescription>
            </CardHeader>
            <CardContent>
              <Button variant="outline" className="w-full">Enter Citizen Portal</Button>
            </CardContent>
          </Card>
        </Link>
        
        <Link href="/responder">
          <Card className="hover-elevate cursor-pointer h-full" data-testid="card-responder">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="h-5 w-5 text-stable" />
                Responder Interface
              </CardTitle>
              <CardDescription>Field operations dashboard for community responders and outreach teams</CardDescription>
            </CardHeader>
            <CardContent>
              <Button variant="outline" className="w-full">Enter Responder Portal</Button>
            </CardContent>
          </Card>
        </Link>
        
        <Link href="/dispatcher">
          <Card className="hover-elevate cursor-pointer h-full" data-testid="card-dispatcher">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Radio className="h-5 w-5 text-escalating" />
                Dispatcher Board
              </CardTitle>
              <CardDescription>Real-time operations center for dispatchers and coordinators</CardDescription>
            </CardHeader>
            <CardContent>
              <Button variant="outline" className="w-full">Enter Dispatcher Portal</Button>
            </CardContent>
          </Card>
        </Link>
        
        <Link href="/admin">
          <Card className="hover-elevate cursor-pointer h-full" data-testid="card-admin">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Command className="h-5 w-5 text-mrsg-purple" />
                Admin Console
              </CardTitle>
              <CardDescription>Brain AI interface and Cerebral Console for system administrators</CardDescription>
            </CardHeader>
            <CardContent>
              <Button variant="outline" className="w-full">Enter Admin Portal</Button>
            </CardContent>
          </Card>
        </Link>
      </div>
      
      <p className="text-xs text-muted-foreground mt-8 text-center max-w-md">
        The Life Preservation Model is an informational system that supports human decision-makers. 
        It is not a law enforcement tool.
      </p>
    </div>
  );
}

function AdminDashboard() {
  return (
    <div className="min-h-screen bg-background flex flex-col">
      <div className="border-b border-border p-4">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Command className="h-6 w-6 text-mrsg-purple" />
            <h1 className="text-lg font-semibold">Admin Console</h1>
          </div>
          <Link href="/">
            <Button variant="ghost" size="sm">Back to Home</Button>
          </Link>
        </div>
      </div>
      
      <div className="flex-1 p-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-4xl mx-auto">
          <Link href="/admin/brain">
            <Card className="hover-elevate cursor-pointer h-full" data-testid="card-admin-brain">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Brain className="h-5 w-5 text-mrsg-cyan" />
                  Brain Interface
                </CardTitle>
                <CardDescription>Query the Life Preservation Brain AI for guidance and analysis</CardDescription>
              </CardHeader>
              <CardContent>
                <Button variant="outline" className="w-full">Open Brain</Button>
              </CardContent>
            </Card>
          </Link>
          
          <Link href="/admin/console">
            <Card className="hover-elevate cursor-pointer h-full" data-testid="card-admin-console">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Users className="h-5 w-5 text-stable" />
                  Cerebral Console
                </CardTitle>
                <CardDescription>Full command center with zone intelligence and system overview</CardDescription>
              </CardHeader>
              <CardContent>
                <Button variant="outline" className="w-full">Open Console</Button>
              </CardContent>
            </Card>
          </Link>
        </div>
      </div>
    </div>
  );
}

function Router() {
  return (
    <Switch>
      <Route path="/" component={RoleLandingPage} />
      
      <Route path="/citizen">
        <ProtectedRoute path="/citizen">
          <CitizenInterface />
        </ProtectedRoute>
      </Route>
      
      <Route path="/responder">
        <PasswordGuard
          role="responder"
          title="Responder Board"
          description="Authorized responders only"
        >
          <ProtectedRoute path="/responder">
            <ResponderInterface />
          </ProtectedRoute>
        </PasswordGuard>
      </Route>
      
      <Route path="/dispatcher">
        <PasswordGuard 
          role="dispatcher" 
          title="Dispatcher Board" 
          description="Enter password to access the operations center"
        >
          <ProtectedRoute path="/dispatcher">
            <DispatcherBoard />
          </ProtectedRoute>
        </PasswordGuard>
      </Route>
      
      <Route path="/admin">
        <PasswordGuard 
          role="admin" 
          title="Admin Console" 
          description="Enter password to access Brain AI and Cerebral Console"
        >
          <AdminDashboard />
        </PasswordGuard>
      </Route>
      
      <Route path="/admin/brain">
        <PasswordGuard 
          role="admin" 
          title="Admin Console" 
          description="Enter password to access Brain AI"
        >
          <BrainInterface />
        </PasswordGuard>
      </Route>
      
      <Route path="/admin/console">
        <PasswordGuard 
          role="admin" 
          title="Admin Console" 
          description="Enter password to access Cerebral Console"
        >
          <ProtectedRoute path="/admin/console">
            <CerebralConsole />
          </ProtectedRoute>
        </PasswordGuard>
      </Route>
      
      {/* Legacy routes for backwards compatibility */}
      <Route path="/console">
        <ProtectedRoute path="/console">
          <CerebralConsole />
        </ProtectedRoute>
      </Route>
      <Route path="/brain">
        <BrainInterface />
      </Route>
      <Route path="/dashboard">
        <ProtectedRoute path="/dashboard">
          <Dashboard />
        </ProtectedRoute>
      </Route>
      
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <PermissionsProvider defaultRole="admin">
          <LiveModeProvider>
            <DemoModeProvider>
              <div className="flex flex-col min-h-screen">
                <SafetyBanner variant="compact" />
                <div className="flex-1">
                  <Router />
                </div>
              </div>
              <LiveModeIndicator />
              <TutorialTrigger />
              <Toaster />
            </DemoModeProvider>
          </LiveModeProvider>
        </PermissionsProvider>
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
