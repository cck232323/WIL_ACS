import { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { useSubmitHandler } from '@/hooks/useSubmitHandler';
import Navigation from "@/components/Navigation";
import { ActivityService } from "@/lib/services/ActivityService";
import { RegistrationService } from "@/lib/services/RegistrationService";
import { OrderService } from "@/lib/services/OrderService";
import { UserService } from "@/lib/services/UserService";
import type { Activity, Profile } from "@/lib/types/entities";
import { supabase } from "@/integrations/supabase/client";

const ActivityRegistration = () => {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [activity, setActivity] = useState<Activity | null>(null);
  const [userProfile, setUserProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [paymentProcessing, setPaymentProcessing] = useState(false);

  const formatPrice = (priceCents: number, currency: string) => {
    if (!priceCents || priceCents <= 0) return 'Free';
    return new Intl.NumberFormat('en-AU', { style: 'currency', currency }).format(priceCents / 100);
  };

  const [formData, setFormData] = useState({
    ownerName: "",
    phone: "",
    emergencyContact: "",
    specialNotes: "",
  });

  useEffect(() => {
    if (id && user) {
      fetchData();
    }
  }, [id, user]);

  const fetchData = async () => {
    if (!id || !user) return;

    try {
      // 获取活动信息
      const activityData = await ActivityService.getActivityById(id);
      setActivity(activityData);

      // 获取用户资料
      const profileData = await UserService.getUserProfile(user.id);
      setUserProfile(profileData);

      // 预填用户信息
      setFormData(prev => ({
        ...prev,
        ownerName: profileData.display_name || "",
      }));

      // 检查用户是否已经报名
      const isRegistered = await RegistrationService.isUserRegistered(id, user.id);
      if (isRegistered) {
        toast({
          title: "Already Registered",
          description: "You have already registered for this campaign.",
        });
        navigate(`/activities/${id}`);
        return;
      }

    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to load campaign details",
        variant: "destructive",
      });
      navigate("/activities");
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value,
    }));
  };

  const { handleSubmit: handleRegistrationSubmit, isSubmitting } = useSubmitHandler({
    onSuccess: () => {
      navigate(`/activities/${id}`);
    },
    successMessage: "Successfully registered for the campaign!",
    debounceMs: 2000, // 更长的防抖时间用于注册
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !activity || !id) return;

    if (!formData.ownerName.trim()) {
      toast({
        title: "Validation Error",
        description: "Registrant name is required",
        variant: "destructive",
      });
      return;
    }

    await handleRegistrationSubmit(async () => {
      let orderId: string | null = null;
      if (activity.price_cents && activity.price_cents > 0) {
        setPaymentProcessing(true);
        try {
          const order = await OrderService.createActivityOrder(id);
          orderId = order.id;

          const { data, error } = await supabase.functions.invoke("create-checkout", {
            body: { orderId: order.id },
          });
          if (error) throw error;
          if (data?.url) {
            // Redirect to Stripe Checkout
            window.location.href = data.url;
            return; // stop flow; registration happens after payment
          }

          throw new Error("Failed to create checkout session");
        } finally {
          setPaymentProcessing(false);
        }
      }

      // Free activities: register immediately
      await RegistrationService.registerForActivity(id, user.id, {
        owner_name: formData.ownerName,
        phone: formData.phone || undefined,
        emergency_contact: formData.emergencyContact || undefined,
        special_notes: formData.specialNotes || undefined,
        order_id: orderId || undefined,
      });
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen">
        <Navigation />
        <div className="flex justify-center items-center h-96">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
            <p className="mt-4 text-muted-foreground">Loading...</p>
          </div>
        </div>
      </div>
    );
  }

  if (!activity) {
    return (
      <div className="min-h-screen">
        <Navigation />
        <div className="container mx-auto px-4 py-8">
          <Card className="card-glass text-center">
            <CardContent className="py-12">
              <p className="text-muted-foreground text-lg">Campaign not found</p>
              <Link to="/activities">
              <Button variant="cause" className="mt-4">
                  Back to Campaigns
                </Button>
              </Link>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-secondary/20 to-accent/20">
      <Navigation />
      
      <div className="container mx-auto px-4 py-8 pt-24">
        <div className="max-w-2xl mx-auto">
          {/* Activity Summary */}
          <Card className="card-glass mb-8">
            <CardHeader>
              <CardTitle className="text-2xl text-foreground">Register for Campaign</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="bg-secondary/20 rounded-lg p-4">
                <h3 className="text-lg font-semibold text-foreground mb-2">{activity.title}</h3>
                <p className="text-muted-foreground mb-2">{activity.description}</p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-sm text-muted-foreground">
                  <p><span className="font-medium">Price:</span> {formatPrice(activity.price_cents, activity.currency)}</p>
                  <p><span className="font-medium">Location:</span> {activity.location}</p>
                  <p><span className="font-medium">Date:</span> {new Date(activity.activity_date).toLocaleDateString()}</p>
                  <p><span className="font-medium">Time:</span> {new Date(activity.activity_date).toLocaleTimeString()}</p>
                  {activity.max_participants && (
                    <p><span className="font-medium">Max Participants:</span> {activity.max_participants}</p>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Registration Form */}
          <Card className="card-glass">
            <CardHeader>
              <CardTitle className="text-xl text-foreground">Registration Details</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="space-y-2">
                  <Label htmlFor="ownerName">Registrant Name *</Label>
                  <Input
                    id="ownerName"
                    name="ownerName"
                    value={formData.ownerName}
                    onChange={handleInputChange}
                    placeholder="Your full name"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="phone">Phone Number</Label>
                  <Input
                    id="phone"
                    name="phone"
                    type="tel"
                    value={formData.phone}
                    onChange={handleInputChange}
                    placeholder="Your phone number"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="emergencyContact">Emergency Contact</Label>
                  <Input
                    id="emergencyContact"
                    name="emergencyContact"
                    value={formData.emergencyContact}
                    onChange={handleInputChange}
                    placeholder="Emergency contact person and phone"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="specialNotes">Special Notes</Label>
                  <Textarea
                    id="specialNotes"
                    name="specialNotes"
                    value={formData.specialNotes}
                    onChange={handleInputChange}
                    placeholder="Any special requirements or notes..."
                    rows={4}
                  />
                </div>

                <div className="flex gap-4 pt-4">
                  <Button 
                    type="submit" 
                    variant="cause" 
                    className="flex-1"
                    disabled={isSubmitting || paymentProcessing || !formData.ownerName.trim()}
                  >
                    {paymentProcessing
                      ? 'Processing Payment...'
                      : isSubmitting
                      ? 'Registering...'
                      : activity?.price_cents && activity.price_cents > 0
                      ? 'Pay & Register'
                      : 'Register for Campaign'}
                  </Button>
                  <Link to={`/activities/${id}`} className="flex-1">
                    <Button type="button" variant="outline" className="w-full">
                      Cancel
                    </Button>
                  </Link>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default ActivityRegistration;
