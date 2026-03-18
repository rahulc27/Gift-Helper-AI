import { Link, useLocation } from "wouter";
import { Gift, CalendarHeart, Image as ImageIcon, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

export function Navbar() {
  const [location] = useLocation();

  const navItems = [
    { href: "/", label: "Find a Gift", icon: Gift },
    { href: "/calendar", label: "Calendar", icon: CalendarHeart },
    { href: "/card-generator", label: "Cards", icon: ImageIcon },
    { href: "/surprise", label: "Surprise Link", icon: Sparkles },
  ];

  return (
    <nav className="fixed top-0 inset-x-0 z-50 flex justify-center p-4 sm:p-6 pointer-events-none">
      <div className="glass-panel rounded-full px-6 py-3 flex items-center gap-6 sm:gap-10 pointer-events-auto">
        <Link href="/" className="flex items-center gap-2 group mr-2">
          <div className="bg-primary/10 p-2 rounded-full group-hover:bg-primary/20 transition-colors">
            <Gift className="w-5 h-5 text-primary" />
          </div>
          <span className="font-display font-bold text-lg hidden sm:block">
            Gift Logic
          </span>
        </Link>
        
        <div className="flex items-center gap-1 sm:gap-2">
          {navItems.map((item) => {
            const isActive = location === item.href || (item.href !== "/" && location.startsWith(item.href));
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
            )
          })}
        </div>
      </div>
    </nav>
  );
}
