import { Link, useLocation } from "wouter";
import { Gift, CalendarHeart, Image as ImageIcon, Sparkles, LogIn, LogOut, User } from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@workspace/replit-auth-web";

export function Navbar() {
  const [location] = useLocation();
  const { user, isAuthenticated, isLoading, login, logout } = useAuth();

  const navItems = [
    { href: "/", label: "Find a Gift", icon: Gift },
    { href: "/calendar", label: "Calendar", icon: CalendarHeart },
    { href: "/card-generator", label: "Cards", icon: ImageIcon },
    { href: "/surprise", label: "Surprise", icon: Sparkles },
  ];

  return (
    <nav className="fixed top-0 inset-x-0 z-50 flex justify-center p-4 sm:p-6 pointer-events-none">
      <div className="glass-panel rounded-full px-4 py-3 flex items-center gap-4 sm:gap-6 pointer-events-auto shadow-sm border border-border/20">
        <Link href="/" className="flex items-center gap-2 group mr-1">
          <div className="bg-primary/10 p-2 rounded-full group-hover:bg-primary/20 transition-colors">
            <Gift className="w-5 h-5 text-primary" />
          </div>
          <span className="font-bold text-lg hidden sm:block">Gift Logic</span>
        </Link>

        <div className="flex items-center gap-1">
          {navItems.map((item) => {
            const isActive =
              location === item.href ||
              (item.href !== "/" && location.startsWith(item.href));
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-2 px-3 py-2 rounded-full text-sm font-medium transition-all duration-300",
                  isActive
                    ? "bg-primary text-white shadow-md shadow-primary/20"
                    : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                )}
              >
                <item.icon className="w-4 h-4" />
                <span className={cn("hidden md:block", isActive && "block")}>
                  {item.label}
                </span>
              </Link>
            );
          })}
        </div>

        {/* Auth section */}
        <div className="ml-1 border-l border-border/40 pl-3">
          {isLoading ? (
            <div className="w-8 h-8 rounded-full bg-secondary animate-pulse" />
          ) : isAuthenticated && user ? (
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1.5 px-2 py-1.5 rounded-full bg-secondary/60 text-sm font-medium">
                {user.profileImageUrl ? (
                  <img
                    src={user.profileImageUrl}
                    alt={user.firstName || "User"}
                    className="w-6 h-6 rounded-full object-cover"
                  />
                ) : (
                  <User className="w-4 h-4 text-muted-foreground" />
                )}
                <span className="hidden sm:block max-w-[80px] truncate text-foreground">
                  {user.firstName || user.email || "User"}
                </span>
              </div>
              <button
                onClick={logout}
                className="p-2 rounded-full text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors"
                title="Sign out"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <button
              onClick={login}
              className="flex items-center gap-1.5 px-3 py-2 rounded-full text-sm font-medium bg-primary text-white hover:bg-primary/90 transition-colors"
            >
              <LogIn className="w-4 h-4" />
              <span className="hidden sm:block">Sign In</span>
            </button>
          )}
        </div>
      </div>
    </nav>
  );
}
