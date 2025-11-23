import { Switch, Route, Redirect, useLocation } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/app-sidebar";
import { AuthProvider, useAuth } from "@/hooks/use-auth";
import Login from "@/pages/login";
import Dashboard from "@/pages/dashboard";
import Coinflip from "@/pages/coinflip";
import Blackjack from "@/pages/blackjack";
import Lottery from "@/pages/lottery";
import Withdraw from "@/pages/withdraw";
import Admin from "@/pages/admin";
import History from "@/pages/history";
import Deposit from "@/pages/deposit";
import NotFound from "@/pages/not-found";
import { ChatPanel } from "@/components/chat-panel";
import { useEffect, useState } from "react";

function ProtectedRoute({ component: Component }: { component: () => JSX.Element }) {
  const { user, isLoading } = useAuth();
  const [, setLocation] = useLocation();

  useEffect(() => {
    if (!isLoading && !user) {
      setLocation("/login");
    }
  }, [user, isLoading, setLocation]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-lg text-muted-foreground">Loading...</div>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  return <Component />;
}

function PublicRoute({ component: Component }: { component: () => JSX.Element }) {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-lg text-muted-foreground">Loading...</div>
      </div>
    );
  }

  if (user) {
    return <Redirect to="/" />;
  }

  return <Component />;
}

function AppContent() {
  const { user, isLoading } = useAuth();
  const [isDarkMode, setIsDarkMode] = useState(true);
  const [isChatOpen, setIsChatOpen] = useState(true);

  useEffect(() => {
    const root = document.documentElement;
    if (isDarkMode) {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
  }, [isDarkMode]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-lg text-muted-foreground">Loading...</div>
      </div>
    );
  }

  if (!user) {
    return (
      <Switch>
        <Route path="/login">
          <PublicRoute component={Login} />
        </Route>
        <Route>
          <Redirect to="/login" />
        </Route>
      </Switch>
    );
  }

  const style = {
    "--sidebar-width": "20rem",
    "--sidebar-width-icon": "4rem",
  };

  return (
    <SidebarProvider style={style as React.CSSProperties}>
      <div className="flex h-screen w-full">
        <AppSidebar />
        <div className="flex flex-col flex-1 overflow-hidden">
          <header className="flex items-center justify-between p-4 border-b border-border">
            <SidebarTrigger data-testid="button-sidebar-toggle" />
            <div className="flex gap-2">
              <button
                onClick={() => setIsChatOpen(!isChatOpen)}
                className="px-3 py-2 text-sm rounded-md hover-elevate active-elevate-2"
                data-testid="button-chat-toggle"
              >
                {isChatOpen ? "Hide" : "Show"} Chat
              </button>
              <button
                onClick={() => setIsDarkMode(!isDarkMode)}
                className="px-3 py-2 text-sm rounded-md hover-elevate active-elevate-2"
                data-testid="button-theme-toggle"
              >
                {isDarkMode ? "Light" : "Dark"} Mode
              </button>
            </div>
          </header>
          <div className="flex flex-1 overflow-hidden gap-0">
            <main className="flex-1 overflow-auto p-6">
              <Switch>
                <Route path="/">
                  <ProtectedRoute component={Dashboard} />
                </Route>
                <Route path="/coinflip">
                  <ProtectedRoute component={Coinflip} />
                </Route>
                <Route path="/blackjack">
                  <ProtectedRoute component={Blackjack} />
                </Route>
                <Route path="/lottery">
                  <ProtectedRoute component={Lottery} />
                </Route>
                <Route path="/withdraw">
                  <ProtectedRoute component={Withdraw} />
                </Route>
                <Route path="/admin">
                  <ProtectedRoute component={Admin} />
                </Route>
                <Route path="/history">
                  <ProtectedRoute component={History} />
                </Route>
                <Route path="/deposit">
                  <ProtectedRoute component={Deposit} />
                </Route>
                <Route component={NotFound} />
              </Switch>
            </main>
            {isChatOpen && (
              <aside className="w-72 border-l border-border overflow-hidden">
                <ChatPanel />
              </aside>
            )}
          </div>
        </div>
      </div>
    </SidebarProvider>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <TooltipProvider>
          <AppContent />
          <Toaster />
        </TooltipProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
