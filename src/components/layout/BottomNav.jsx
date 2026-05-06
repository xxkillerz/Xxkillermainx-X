import { Link, useLocation } from "react-router-dom";
import { Home, Dumbbell, UtensilsCrossed, Camera } from "lucide-react";

const navItems = [
  { path: "/", icon: Home, label: "Home" },
  { path: "/workouts", icon: Dumbbell, label: "Workouts" },
  { path: "/meals", icon: UtensilsCrossed, label: "Meals" },
  { path: "/camera", icon: Camera, label: "AI Scan" },
];

export default function BottomNav() {
  const location = useLocation();

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 bg-card/95 backdrop-blur-xl border-t border-border safe-area-bottom">
      <div className="flex items-center justify-around px-2 py-2 max-w-lg mx-auto">
        {navItems.map((item) => {
          const isActive = location.pathname === item.path;
          return (
            <Link
              key={item.path}
              to={item.path}
              className={`flex flex-col items-center gap-0.5 px-4 py-1.5 rounded-xl transition-all duration-200 ${
                isActive
                  ? "text-primary"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <div className={`relative ${isActive ? "scale-110" : ""} transition-transform`}>
                {isActive && (
                  <div className="absolute -inset-2 bg-primary/15 rounded-full blur-md" />
                )}
                <item.icon className="w-5 h-5 relative z-10" strokeWidth={isActive ? 2.5 : 2} />
              </div>
              <span className="text-[10px] font-medium">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}