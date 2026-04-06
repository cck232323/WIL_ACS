import { Button } from "@/components/ui/button";
import { Globe, Menu, X, User, Users, Shield } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useAdminRole } from "@/hooks/useAdminRole";
import { useIsMobile } from "@/hooks/use-mobile";
import AuthModal from "./AuthModal";
import NotificationDropdown from "./NotificationDropdown";

const Navigation = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const { user } = useAuth();
  const { isAdmin } = useAdminRole();
  const isMobile = useIsMobile();

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-white/95 backdrop-blur-md border-b border-border shadow-card">
      <div className="max-w-7xl mx-auto px-6 sm:px-8">
        <div className="flex justify-between items-center h-16">
          <Link to="/" className="flex items-center space-x-2">
            <div className="gradient-accent rounded-full p-2">
              <Globe className="w-6 h-6 text-white" />
            </div>
            <span className="text-2xl font-bold text-foreground">AwareNet</span>
          </Link>

          <nav className="hidden md:flex items-center space-x-8">
            <Link to="/#view-all-campaigns" className="text-foreground hover:text-primary transition-smooth">
              Campaigns
            </Link>
            <Link to="/groups" className="text-foreground hover:text-primary transition-smooth">
              Communities
            </Link>
            <Link to="/businesses" className="text-foreground hover:text-primary transition-smooth">
              Businesses
            </Link>
            {user && (
              <>
                <Link to="/causes" className="text-foreground hover:text-primary transition-smooth">
                  My Causes
                </Link>
                <Link to="/profile" className="text-foreground hover:text-primary transition-smooth">
                  My Profile
                </Link>
              </>
            )}
            <Link to="/for-merchants" className="text-foreground hover:text-primary transition-smooth">
              For Small Business
            </Link>
            {isAdmin && (
              <Link to="/admin" className="text-foreground hover:text-primary transition-smooth flex items-center gap-1">
                <Shield className="w-4 h-4" />
                Admin
              </Link>
            )}
            <Link to="#" className="text-foreground hover:text-primary transition-smooth">
              About
            </Link>
          </nav>

          <div className="hidden md:flex items-center space-x-4">
            {user ? (
              <div className="flex items-center gap-3">
                {!isMobile && <NotificationDropdown />}
                <Link to="/profile">
                  <Button variant="cause" className="transition-smooth flex items-center gap-2">
                    <User className="w-4 h-4" />
                    Profile
                  </Button>
                </Link>
              </div>
            ) : (
              <>
                <AuthModal>
                  <Button variant="outline" className="transition-smooth">
                    Sign In
                  </Button>
                </AuthModal>
                <AuthModal>
                  <Button variant="cause" className="transition-smooth">
                    Join Now
                  </Button>
                </AuthModal>
              </>
            )}
          </div>

          <div className="flex items-center gap-2 md:hidden">
            {user && isMobile && <NotificationDropdown />}
            <Button 
              variant="ghost" 
              size="icon"
              onClick={() => setIsMenuOpen(!isMenuOpen)}
            >
              {isMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </Button>
          </div>
        </div>

        {isMenuOpen && (
          <div className="md:hidden py-4 border-t border-border">
            <div className="px-4 py-2 space-y-3">
              <Link 
                to="/#view-all-campaigns" 
                className="block text-foreground hover:text-primary transition-smooth"
                onClick={() => setIsMenuOpen(false)}
              >
                Campaigns
              </Link>
              <Link 
                to="/groups" 
                className="block text-foreground hover:text-primary transition-smooth"
                onClick={() => setIsMenuOpen(false)}
              >
                Communities
              </Link>
              <Link 
                to="/businesses" 
                className="block text-foreground hover:text-primary transition-smooth"
                onClick={() => setIsMenuOpen(false)}
              >
                Businesses
              </Link>
              {user && (
                <>
                  <Link 
                    to="/causes" 
                    className="block text-foreground hover:text-primary transition-smooth"
                    onClick={() => setIsMenuOpen(false)}
                  >
                    My Causes
                  </Link>
                  <Link 
                    to="/profile" 
                    className="block text-foreground hover:text-primary transition-smooth"
                    onClick={() => setIsMenuOpen(false)}
                  >
                    My Profile
                  </Link>
                </>
              )}
              <Link 
                to="/for-merchants" 
                className="block text-foreground hover:text-primary transition-smooth"
                onClick={() => setIsMenuOpen(false)}
              >
                For Small Business
              </Link>
              {isAdmin && (
                <Link 
                  to="/admin" 
                  className="block text-foreground hover:text-primary transition-smooth flex items-center gap-1"
                  onClick={() => setIsMenuOpen(false)}
                >
                  <Shield className="w-4 h-4" />
                  Admin Dashboard
                </Link>
              )}
              <Link to="#" className="block text-foreground hover:text-primary transition-smooth">
                About
              </Link>
              <div className="pt-3 space-y-2">
                {user ? (
                  <Link to="/profile" onClick={() => setIsMenuOpen(false)}>
                    <Button variant="cause" className="w-full transition-smooth flex items-center gap-2">
                      <User className="w-4 h-4" />
                      Profile
                    </Button>
                  </Link>
                ) : (
                  <>
                    <AuthModal>
                      <Button variant="outline" className="w-full transition-smooth">
                        Sign In
                      </Button>
                    </AuthModal>
                    <AuthModal>
                      <Button variant="cause" className="w-full transition-smooth">
                        Join Now
                      </Button>
                    </AuthModal>
                  </>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </nav>
  );
};

export default Navigation;
