import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Lock, LogOut, AlertCircle } from "lucide-react";
import { Link } from "wouter";

interface PasswordGuardProps {
  children: React.ReactNode;
  role: "responder" | "dispatcher" | "admin";
  title: string;
  description: string;
}

const STORAGE_PREFIX = "lpm-auth-";
const VALID_USERNAME = "MRSG";

const VALID_PASSWORDS = [
  "LPM-1",
  "LPM-2",
  "LPM-3",
  "LPM-4",
  "LPM-5",
  "LPM-6",
  "LPM-7",
  "LPM-8",
  "LPM-9",
  "LPM-10"
];

export function PasswordGuard({ children, role, title, description }: PasswordGuardProps) {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [inputUsername, setInputUsername] = useState("");
  const [inputPassword, setInputPassword] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  const storageKey = `${STORAGE_PREFIX}${role}`;

  useEffect(() => {
    const stored = localStorage.getItem(storageKey);
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        const hoursSinceGrant = (Date.now() - parsed.grantedAt) / (1000 * 60 * 60);
        if (hoursSinceGrant < 24 && parsed.authenticated) {
          setIsAuthenticated(true);
        } else {
          localStorage.removeItem(storageKey);
        }
      } catch {
        localStorage.removeItem(storageKey);
      }
    }
    setIsLoading(false);
  }, [storageKey]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    const usernameMatch =
      inputUsername.trim().toUpperCase() === VALID_USERNAME;

    const passwordMatch = VALID_PASSWORDS.includes(
      inputPassword.trim().toUpperCase()
    );

    if (usernameMatch && passwordMatch) {
      const authData = {
        authenticated: true,
        grantedAt: Date.now(),
        role
      };
      localStorage.setItem(storageKey, JSON.stringify(authData));
      setIsAuthenticated(true);
      setInputUsername("");
      setInputPassword("");
    } else {
      setError("Invalid login or password.");
      setInputPassword("");
    }
  };

  const handleLogout = () => {
    localStorage.removeItem(storageKey);
    setIsAuthenticated(false);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-pulse text-muted-foreground">Loading...</div>
      </div>
    );
  }

  if (isAuthenticated) {
    return (
      <div className="relative">
        <div className="absolute top-2 right-2 z-50">
          <Button 
            variant="ghost" 
            size="sm" 
            onClick={handleLogout}
            className="text-muted-foreground"
            data-testid="button-logout"
          >
            <LogOut className="h-4 w-4 mr-1" />
            Logout
          </Button>
        </div>
        {children}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="mx-auto mb-4 h-12 w-12 rounded-full bg-muted flex items-center justify-center">
            <Lock className="h-6 w-6 text-muted-foreground" />
          </div>
          <CardTitle>{title}</CardTitle>
          <CardDescription>{description}</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="username">Login</Label>
              <Input
                id="username"
                type="text"
                placeholder="MRSG"
                value={inputUsername}
                onChange={(e) => setInputUsername(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                placeholder="Enter access password"
                value={inputPassword}
                onChange={(e) => setInputPassword(e.target.value)}
                autoFocus
                data-testid="input-password"
              />
            </div>
            
            {error && (
              <div className="flex items-center gap-2 text-sm text-destructive">
                <AlertCircle className="h-4 w-4" />
                {error}
              </div>
            )}
            
            <Button type="submit" className="w-full" data-testid="button-login">
              Access {title}
            </Button>
          </form>
          
          <div className="mt-4 text-center">
            <Link href="/">
              <Button variant="ghost" size="sm" data-testid="button-back-home">
                Back to Home
              </Button>
            </Link>
          </div>
        </CardContent>
      </Card>
      
      <p className="text-xs text-muted-foreground mt-6 text-center max-w-sm">
        This interface is restricted to authorized personnel only.
      </p>
    </div>
  );
}
