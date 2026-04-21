import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Heart, Mail, Lock, User, Phone } from "lucide-react";
import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { useNavigate } from "react-router-dom";

const AuthModal = ({ children, onSuccess, redirectPath }: { children: React.ReactNode; onSuccess?: () => void; redirectPath?: string }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    signin: { email: '', password: '' },
    signup: { name: '', email: '', password: '', role: 'member' as 'admin' | 'moderator' | 'member' }
  });
  const { signIn, signUp } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const handleSignIn = async () => {
    setLoading(true);
    try {
      const { error } = await signIn(formData.signin.email, formData.signin.password);
      if (error) {
        let errorMessage = error.message;
        
        // 提供更友好的错误信息
        if (error.message.includes('Invalid login credentials')) {
          errorMessage = "Your email address or password is incorrect. Please check and try again.";
        } else if (error.message.includes('Email not confirmed')) {
          errorMessage = "Please confirm your email address first.";
        } else if (error.message.includes('Too many requests')) {
          errorMessage = "Too many login requests, please try again later.";
        }
        
        toast({
          title: "Login failed",
          description: errorMessage,
          variant: "destructive",
        });
      } else {
        toast({
          title: "Login sucess",
          description: "Welcome back！",
        });
        setIsOpen(false);
        if (onSuccess) {
          onSuccess();
        } else if (redirectPath) {
          navigate(redirectPath);
        }
      }
    } catch (error) {
      console.error('Sign in error:', error);
      toast({
        title: "登录错误",
        description: "登录过程中发生错误，请稍后重试",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSignUp = async () => {
    setLoading(true);
    try {
      const { error } = await signUp(
        formData.signup.email,
        formData.signup.password,
        formData.signup.name,
        formData.signup.role
      );
      if (error) {
        let errorMessage = error.message;
        
        // 提供更友好的错误信息
        if (error.message.includes('User already registered')) {
          errorMessage = "该邮箱已经注册，请直接登录或使用其他邮箱";
        } else if (error.message.includes('Password should be at least')) {
          errorMessage = "密码至少需要6个字符";
        } else if (error.message.includes('Invalid email')) {
          errorMessage = "请输入有效的邮箱地址";
        } else if (error.message.includes('signup is disabled')) {
          errorMessage = "当前注册功能暂时关闭，请稍后再试";
        }
        
        toast({
          title: "注册失败",
          description: errorMessage,
          variant: "destructive",
        });
      } else {
        toast({
          title: "注册成功",
          description: "账户创建成功！您现在可以开始使用 AwareNet",
        });
        setIsOpen(false);
        if (onSuccess) {
          onSuccess();
        } else if (redirectPath) {
          navigate(redirectPath);
        } else {
          // 注册成功后默认跳转到主页
          navigate('/');
        }
      }
    } catch (error) {
      console.error('Sign up error:', error);
      toast({
        title: "注册错误",
        description: "注册过程中发生错误，请稍后重试",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        {children}
      </DialogTrigger>
      <DialogContent className="sm:max-w-md border-0 bg-white/95 backdrop-blur-md shadow-warm">
        <DialogHeader className="text-center">
          <div className="flex justify-center mb-4">
            <div className="gradient-accent rounded-full p-3">
              <Heart className="w-8 h-8 text-white" />
            </div>
          </div>
          <DialogTitle className="text-2xl font-bold text-foreground">
            Welcome to AwareNet
          </DialogTitle>
        </DialogHeader>

        <Tabs defaultValue="signin" className="w-full">
          <TabsList className="grid w-full grid-cols-2 mb-6">
            <TabsTrigger value="signin">Sign In</TabsTrigger>
            <TabsTrigger value="signup">Join Now</TabsTrigger>
          </TabsList>
          
          <TabsContent value="signin" className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="signin-email">Email</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
                <Input
                  id="signin-email"
                  type="email"
                  placeholder="your@email.com"
                  className="pl-10 transition-smooth focus:shadow-card"
                  value={formData.signin.email}
                  onChange={(e) => setFormData({
                    ...formData,
                    signin: { ...formData.signin, email: e.target.value }
                  })}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="signin-password">Password</Label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
                <Input
                  id="signin-password"
                  type="password"
                  placeholder="Enter your password"
                  className="pl-10 transition-smooth focus:shadow-card"
                  value={formData.signin.password}
                  onChange={(e) => setFormData({
                    ...formData,
                    signin: { ...formData.signin, password: e.target.value }
                  })}
                />
              </div>
            </div>
            <Button 
              className="w-full" 
              variant="cause"
              onClick={handleSignIn}
              disabled={loading || !formData.signin.email || !formData.signin.password}
            >
              {loading ? "Signing In..." : "Sign In"}
            </Button>
            <p className="text-center text-sm text-muted-foreground">
              Forgot your password?{" "}
              <a href="#" className="text-primary hover:underline transition-smooth">
                Reset it here
              </a>
            </p>
          </TabsContent>
          
          <TabsContent value="signup" className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="signup-name">Full Name</Label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
                <Input
                  id="signup-name"
                  type="text"
                  placeholder="Your full name"
                  className="pl-10 transition-smooth focus:shadow-card"
                  value={formData.signup.name}
                  onChange={(e) => setFormData({
                    ...formData,
                    signup: { ...formData.signup, name: e.target.value }
                  })}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="signup-email">Email</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
                <Input
                  id="signup-email"
                  type="email"
                  placeholder="your@email.com"
                  className="pl-10 transition-smooth focus:shadow-card"
                  value={formData.signup.email}
                  onChange={(e) => setFormData({
                    ...formData,
                    signup: { ...formData.signup, email: e.target.value }
                  })}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="signup-password">Password</Label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
                <Input
                  id="signup-password"
                  type="password"
                  placeholder="Create a password"
                  className="pl-10 transition-smooth focus:shadow-card"
                  value={formData.signup.password}
                  onChange={(e) => setFormData({
                    ...formData,
                    signup: { ...formData.signup, password: e.target.value }
                  })}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Account Role</Label>
              <Select
                value={formData.signup.role}
                onValueChange={(value) =>
                  setFormData({
                    ...formData,
                    signup: { ...formData.signup, role: value as 'admin' | 'moderator' | 'member' },
                  })
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="member">Member</SelectItem>
                  <SelectItem value="moderator">Moderator</SelectItem>
                  <SelectItem value="admin">Admin</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Button 
              className="w-full" 
              variant="hero"
              onClick={handleSignUp}
              disabled={loading || !formData.signup.name || !formData.signup.email || !formData.signup.password}
            >
              {loading ? "Creating Account..." : "Create Account"}
            </Button>
            <p className="text-center text-xs text-muted-foreground">
              By signing up, you agree to our{" "}
              <a href="#" className="text-primary hover:underline transition-smooth">
                Terms of Service
              </a>{" "}
              and{" "}
              <a href="#" className="text-primary hover:underline transition-smooth">
                Privacy Policy
              </a>
            </p>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
};

export default AuthModal;
