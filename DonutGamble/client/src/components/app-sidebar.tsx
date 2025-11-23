import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarHeader,
  SidebarFooter,
} from "@/components/ui/sidebar";
import { Home, Coins, Spade, History, LogOut, DollarSign, Ticket, TrendingDown, Shield } from "lucide-react";
import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { useAuth } from "@/hooks/use-auth";
import logoImage from "@assets/b0d39dc4-a866-4732-b953-944cd8fd1f34_1763935608079.jpg";

const menuItems = [
  {
    title: "Dashboard",
    url: "/",
    icon: Home,
  },
  {
    title: "Coinflip",
    url: "/coinflip",
    icon: Coins,
  },
  {
    title: "Blackjack",
    url: "/blackjack",
    icon: Spade,
  },
  {
    title: "Lottery",
    url: "/lottery",
    icon: Ticket,
  },
  {
    title: "History",
    url: "/history",
    icon: History,
  },
];

export function AppSidebar() {
  const [location] = useLocation();
  const { user, balance, logout } = useAuth();
  const isAdmin = user?.username === "Zyxify_";

  return (
    <Sidebar>
      <SidebarHeader className="p-6">
        <div className="flex items-center gap-3">
          <img src={logoImage} alt="Donut Empire" className="w-12 h-12 rounded-md object-cover" />
          <div>
            <h2 className="text-lg font-bold">Donut Empire</h2>
            <p className="text-xs text-muted-foreground">SMP Casino</p>
          </div>
        </div>
        <Separator className="mt-4" />
        <div className="mt-4 p-4 rounded-md bg-card border border-card-border">
          <div className="text-xs text-muted-foreground mb-1">Balance</div>
          <div className="text-2xl font-bold font-mono text-primary" data-testid="text-balance">
            ${parseFloat(balance || "0").toFixed(2)}
          </div>
          <div className="text-xs text-muted-foreground mt-1">@{user?.username}</div>
        </div>
        <div className="mt-4 flex gap-2">
          <Button variant="outline" size="sm" asChild className="flex-1" data-testid="link-deposit">
            <Link href="/deposit">
              <DollarSign className="w-4 h-4" />
              <span className="hidden sm:inline">Deposit</span>
            </Link>
          </Button>
          <Button variant="outline" size="sm" asChild className="flex-1" data-testid="link-withdraw">
            <Link href="/withdraw">
              <TrendingDown className="w-4 h-4" />
              <span className="hidden sm:inline">Withdraw</span>
            </Link>
          </Button>
        </div>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Games & Info</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {menuItems.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton
                    asChild
                    isActive={location === item.url}
                    data-testid={`link-${item.title.toLowerCase()}`}
                  >
                    <Link href={item.url}>
                      <item.icon className="w-4 h-4" />
                      <span>{item.title}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {isAdmin && (
          <>
            <Separator />
            <SidebarGroup>
              <SidebarGroupLabel>Admin</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  <SidebarMenuItem>
                    <SidebarMenuButton
                      asChild
                      isActive={location === "/admin"}
                      data-testid="link-admin"
                    >
                      <Link href="/admin">
                        <Shield className="w-4 h-4" />
                        <span>Withdrawals</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          </>
        )}
      </SidebarContent>
      <SidebarFooter className="p-4">
        <Button 
          variant="outline" 
          className="w-full" 
          onClick={logout}
          data-testid="button-logout"
        >
          <LogOut className="w-4 h-4 mr-2" />
          Logout
        </Button>
      </SidebarFooter>
    </Sidebar>
  );
}
