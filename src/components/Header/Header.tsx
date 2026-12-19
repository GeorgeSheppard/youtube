import { useAuth } from "@/auth/useAuth";
import { cn } from "@/lib/utils";
import { LogOutIcon } from "lucide-react";
import { NavLink } from "react-router-dom";
import { Button } from "../ui/button";
import { Logo } from "./Logo";
import { ThemeSelector } from "./ThemeSelector";

const links = [
  { to: "/", label: "Feed" },
  { to: "/search", label: "Search" },
  { to: "/subscriptions", label: "Subscriptions" },
  { to: "/settings", label: "Settings" },
];

export const Header = () => {
  const { accessToken, signOut } = useAuth();

  return (
    <header className="sticky top-0 z-10 py-4 w-full bg-background/80 backdrop-blur">
      <div className="flex flex-row justify-between items-center w-full gap-6">
        <div className="flex items-center gap-8">
          <Logo />
          {accessToken && (
            <nav className="flex items-center gap-1">
              {links.map((link) => (
                <NavLink
                  key={link.to}
                  to={link.to}
                  end
                  className={({ isActive }) =>
                    cn(
                      "rounded-md px-3 py-1.5 text-sm font-medium text-muted-foreground hover:text-foreground",
                      isActive && "bg-secondary text-foreground"
                    )
                  }
                >
                  {link.label}
                </NavLink>
              ))}
            </nav>
          )}
        </div>
        <div className="flex items-center gap-2">
          <ThemeSelector />
          {accessToken && (
            <Button size="sm" variant="ghost" onClick={signOut} aria-label="sign out">
              <LogOutIcon />
              Sign out
            </Button>
          )}
        </div>
      </div>
    </header>
  );
};
