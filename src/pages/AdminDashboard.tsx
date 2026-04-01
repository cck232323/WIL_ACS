import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAdminRole } from "@/hooks/useAdminRole";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import Navigation from "@/components/Navigation";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Shield, CheckCircle, XCircle, Clock, MapPin, Calendar } from "lucide-react";
import { format } from "date-fns";

interface PendingActivity {
  id: string;
  title: string;
  description: string | null;
  location: string;
  activity_date: string;
  creator_id: string;
  review_status: string;
  created_at: string;
  profiles?: { display_name: string; username: string } | null;
}

interface PendingGroup {
  id: string;
  name: string;
  description: string | null;
  group_type: string | null;
  city: string | null;
  state: string | null;
  creator_id: string;
  review_status?: string;
  created_at: string;
  profiles?: { display_name: string; username: string } | null;
}

interface PendingMerchant {
  id: string;
  name: string;
  description: string | null;
  owner_id: string;
  verification_status: string;
  status: string;
  contact_email: string | null;
  address: string | null;
  created_at: string;
}

const AdminDashboard = () => {
  const { isAdmin, loading: authLoading } = useAdminRole();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [pendingActivities, setPendingActivities] = useState<PendingActivity[]>([]);
  const [pendingGroups, setPendingGroups] = useState<PendingGroup[]>([]);
  const [pendingMerchants, setPendingMerchants] = useState<PendingMerchant[]>([]);
  const [loading, setLoading] = useState(true);

  const [rejectDialogOpen, setRejectDialogOpen] = useState(false);
  const [rejectTarget, setRejectTarget] = useState<{ type: 'activity' | 'group' | 'merchant'; id: string } | null>(null);
  const [rejectReason, setRejectReason] = useState("");

  useEffect(() => {
    if (!authLoading && !isAdmin) {
      navigate("/");
    }
  }, [isAdmin, authLoading, navigate]);

  useEffect(() => {
    if (isAdmin) {
      fetchPendingContent();
    }
  }, [isAdmin]);

  const fetchPendingContent = async () => {
    setLoading(true);
    try {
      const [activitiesRes, groupsRes, merchantsRes] = await Promise.all([
        supabase
          .from('activities')
          .select('id, title, description, location, activity_date, creator_id, review_status, created_at, profiles!creator_id(display_name, username)')
          .eq('review_status', 'pending')
          .order('created_at', { ascending: true }),
        supabase
          .from('groups')
          .select('id, name, description, group_type, city, state, creator_id, review_status, created_at, profiles!creator_id(display_name, username)' as any)
          .eq('review_status' as any, 'pending')
          .order('created_at', { ascending: true }),
        supabase
          .from('merchants')
          .select('*')
          .eq('verification_status', 'unverified')
          .eq('status', 'pending')
          .order('created_at', { ascending: true }),
      ]);

      setPendingActivities((activitiesRes.data as PendingActivity[]) || []);
      setPendingGroups((groupsRes.data as unknown as PendingGroup[]) || []);
      setPendingMerchants((merchantsRes.data as PendingMerchant[]) || []);
    } catch (error) {
      console.error('Error fetching pending content:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (type: 'activity' | 'group' | 'merchant', id: string) => {
    try {
      if (type === 'activity') {
        const { error } = await supabase
          .from('activities')
          .update({ review_status: 'live', reviewed_at: new Date().toISOString(), review_notes: null })
          .eq('id', id);
        if (error) throw error;
      } else if (type === 'group') {
        const { error } = await (supabase
          .from('groups') as any)
          .update({ review_status: 'approved', reviewed_at: new Date().toISOString(), review_notes: null })
          .eq('id', id);
        if (error) throw error;
      } else if (type === 'merchant') {
        const { error } = await supabase
          .from('merchants')
          .update({ verification_status: 'verified', status: 'active' })
          .eq('id', id);
        if (error) throw error;
      }

      toast({ title: "Approved", description: `${type} has been approved and is now visible.` });
      fetchPendingContent();
    } catch (error: any) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    }
  };

  const openRejectDialog = (type: 'activity' | 'group' | 'merchant', id: string) => {
    setRejectTarget({ type, id });
    setRejectReason("");
    setRejectDialogOpen(true);
  };

  const handleReject = async () => {
    if (!rejectTarget || !rejectReason.trim()) {
      toast({ title: "Reason required", description: "Please provide a reason for rejection.", variant: "destructive" });
      return;
    }

    try {
      const { type, id } = rejectTarget;
      if (type === 'activity') {
        const { error } = await supabase
          .from('activities')
          .update({ review_status: 'rejected', review_notes: rejectReason.trim(), reviewed_at: new Date().toISOString() })
          .eq('id', id);
        if (error) throw error;
      } else if (type === 'group') {
        const { error } = await (supabase
          .from('groups') as any)
          .update({ review_status: 'rejected', review_notes: rejectReason.trim(), reviewed_at: new Date().toISOString() })
          .eq('id', id);
        if (error) throw error;
      } else if (type === 'merchant') {
        const { error } = await supabase
          .from('merchants')
          .update({ verification_status: 'rejected', status: 'suspended' })
          .eq('id', id);
        if (error) throw error;
      }

      toast({ title: "Rejected", description: `${type} has been rejected.` });
      setRejectDialogOpen(false);
      setRejectTarget(null);
      fetchPendingContent();
    } catch (error: any) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    }
  };

  if (authLoading || loading) {
    return (
      <div className="min-h-screen">
        <Navigation />
        <div className="flex justify-center items-center h-96">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
        </div>
      </div>
    );
  }

  if (!isAdmin) return null;

  const totalPending = pendingActivities.length + pendingGroups.length + pendingMerchants.length;

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-secondary/20 to-accent/20">
      <Navigation />
      <div className="container mx-auto px-4 py-8 pt-24">
        <div className="max-w-6xl mx-auto">
          <div className="flex items-center gap-3 mb-8">
            <Shield className="w-8 h-8 text-primary" />
            <div>
              <h1 className="text-3xl font-bold text-foreground">Admin Dashboard</h1>
              <p className="text-muted-foreground">
                {totalPending} item{totalPending !== 1 ? 's' : ''} pending review
              </p>
            </div>
          </div>

          <Tabs defaultValue="campaigns" className="w-full">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="campaigns" className="flex items-center gap-2">
                Campaigns
                {pendingActivities.length > 0 && (
                  <Badge variant="destructive" className="text-xs px-1.5 py-0.5">{pendingActivities.length}</Badge>
                )}
              </TabsTrigger>
              <TabsTrigger value="communities" className="flex items-center gap-2">
                Communities
                {pendingGroups.length > 0 && (
                  <Badge variant="destructive" className="text-xs px-1.5 py-0.5">{pendingGroups.length}</Badge>
                )}
              </TabsTrigger>
              <TabsTrigger value="merchants" className="flex items-center gap-2">
                Small Businesses
                {pendingMerchants.length > 0 && (
                  <Badge variant="destructive" className="text-xs px-1.5 py-0.5">{pendingMerchants.length}</Badge>
                )}
              </TabsTrigger>
            </TabsList>

            <TabsContent value="campaigns">
              {pendingActivities.length === 0 ? (
                <Card className="card-glass">
                  <CardContent className="py-12 text-center">
                    <CheckCircle className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                    <p className="text-muted-foreground">No pending campaigns to review</p>
                  </CardContent>
                </Card>
              ) : (
                <div className="space-y-4">
                  {pendingActivities.map((activity) => (
                    <Card key={activity.id} className="card-glass">
                      <CardContent className="p-6">
                        <div className="flex justify-between items-start">
                          <div className="flex-1">
                            <h3 className="text-lg font-semibold text-foreground">{activity.title}</h3>
                            <p className="text-sm text-muted-foreground mt-1">{activity.description}</p>
                            <div className="flex flex-wrap gap-2 mt-3 text-xs">
                              <Badge variant="outline" className="flex items-center gap-1">
                                <MapPin className="w-3 h-3" /> {activity.location}
                              </Badge>
                              <Badge variant="outline" className="flex items-center gap-1">
                                <Calendar className="w-3 h-3" /> {format(new Date(activity.activity_date), 'MMM dd, yyyy')}
                              </Badge>
                              <Badge variant="secondary">
                                By: {activity.profiles?.display_name || 'Unknown'}
                              </Badge>
                              <Badge variant="outline" className="flex items-center gap-1">
                                <Clock className="w-3 h-3" /> Submitted {format(new Date(activity.created_at), 'MMM dd, HH:mm')}
                              </Badge>
                            </div>
                          </div>
                          <div className="flex gap-2 ml-4">
                            <Button size="sm" onClick={() => handleApprove('activity', activity.id)} className="bg-primary hover:bg-primary/90 text-primary-foreground">
                              <CheckCircle className="w-4 h-4 mr-1" /> Approve
                            </Button>
                            <Button size="sm" variant="destructive" onClick={() => openRejectDialog('activity', activity.id)}>
                              <XCircle className="w-4 h-4 mr-1" /> Reject
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </TabsContent>

            <TabsContent value="communities">
              {pendingGroups.length === 0 ? (
                <Card className="card-glass">
                  <CardContent className="py-12 text-center">
                    <CheckCircle className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                    <p className="text-muted-foreground">No pending communities to review</p>
                  </CardContent>
                </Card>
              ) : (
                <div className="space-y-4">
                  {pendingGroups.map((group) => (
                    <Card key={group.id} className="card-glass">
                      <CardContent className="p-6">
                        <div className="flex justify-between items-start">
                          <div className="flex-1">
                            <h3 className="text-lg font-semibold text-foreground">{group.name}</h3>
                            <p className="text-sm text-muted-foreground mt-1">{group.description}</p>
                            <div className="flex flex-wrap gap-2 mt-3 text-xs">
                              {group.group_type && (
                                <Badge variant="outline" className="capitalize">{group.group_type}</Badge>
                              )}
                              {(group.city || group.state) && (
                                <Badge variant="outline" className="flex items-center gap-1">
                                  <MapPin className="w-3 h-3" /> {[group.city, group.state].filter(Boolean).join(', ')}
                                </Badge>
                              )}
                              <Badge variant="secondary">
                                By: {group.profiles?.display_name || 'Unknown'}
                              </Badge>
                              <Badge variant="outline" className="flex items-center gap-1">
                                <Clock className="w-3 h-3" /> Submitted {format(new Date(group.created_at), 'MMM dd, HH:mm')}
                              </Badge>
                            </div>
                          </div>
                          <div className="flex gap-2 ml-4">
                            <Button size="sm" onClick={() => handleApprove('group', group.id)} className="bg-primary hover:bg-primary/90 text-primary-foreground">
                              <CheckCircle className="w-4 h-4 mr-1" /> Approve
                            </Button>
                            <Button size="sm" variant="destructive" onClick={() => openRejectDialog('group', group.id)}>
                              <XCircle className="w-4 h-4 mr-1" /> Reject
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </TabsContent>

            <TabsContent value="merchants">
              {pendingMerchants.length === 0 ? (
                <Card className="card-glass">
                  <CardContent className="py-12 text-center">
                    <CheckCircle className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                    <p className="text-muted-foreground">No pending small businesses to review</p>
                  </CardContent>
                </Card>
              ) : (
                <div className="space-y-4">
                  {pendingMerchants.map((merchant) => (
                    <Card key={merchant.id} className="card-glass">
                      <CardContent className="p-6">
                        <div className="flex justify-between items-start">
                          <div className="flex-1">
                            <h3 className="text-lg font-semibold text-foreground">{merchant.name}</h3>
                            <p className="text-sm text-muted-foreground mt-1">{merchant.description}</p>
                            <div className="flex flex-wrap gap-2 mt-3 text-xs">
                              {merchant.contact_email && (
                                <Badge variant="secondary">{merchant.contact_email}</Badge>
                              )}
                              {merchant.address && (
                                <Badge variant="outline" className="flex items-center gap-1">
                                  <MapPin className="w-3 h-3" /> {merchant.address}
                                </Badge>
                              )}
                              <Badge variant="outline" className="flex items-center gap-1">
                                <Clock className="w-3 h-3" /> Submitted {format(new Date(merchant.created_at), 'MMM dd, HH:mm')}
                              </Badge>
                            </div>
                          </div>
                          <div className="flex gap-2 ml-4">
                            <Button size="sm" onClick={() => handleApprove('merchant', merchant.id)} className="bg-primary hover:bg-primary/90 text-primary-foreground">
                              <CheckCircle className="w-4 h-4 mr-1" /> Approve
                            </Button>
                            <Button size="sm" variant="destructive" onClick={() => openRejectDialog('merchant', merchant.id)}>
                              <XCircle className="w-4 h-4 mr-1" /> Reject
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </TabsContent>
          </Tabs>
        </div>
      </div>

      {/* Reject Dialog */}
      <Dialog open={rejectDialogOpen} onOpenChange={setRejectDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reject Content</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Please provide a reason for rejection. This will be visible to the content creator.
            </p>
            <Textarea
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="Enter rejection reason..."
              rows={4}
            />
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setRejectDialogOpen(false)}>Cancel</Button>
              <Button variant="destructive" onClick={handleReject} disabled={!rejectReason.trim()}>
                Confirm Rejection
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminDashboard;
