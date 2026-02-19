import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import Navigation from "@/components/Navigation";
import { useAuth } from "@/contexts/AuthContext";
import { MerchantService } from "@/lib/services/MerchantService";
import { OrderService } from "@/lib/services/OrderService";
import { useToast } from "@/hooks/use-toast";
import type { Merchant, MerchantActivityMetrics, MerchantDashboardMetrics, Order } from "@/lib/types/entities";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { format } from "date-fns";

const MerchantDashboard = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [merchants, setMerchants] = useState<Merchant[]>([]);
  const [selectedMerchantId, setSelectedMerchantId] = useState<string | null>(null);
  const [metrics, setMetrics] = useState<MerchantDashboardMetrics | null>(null);
  const [activityMetrics, setActivityMetrics] = useState<MerchantActivityMetrics[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  const selectedMerchant = useMemo(
    () => merchants.find((merchant) => merchant.id === selectedMerchantId) || null,
    [merchants, selectedMerchantId]
  );

  const formatCurrency = (amountCents: number) => {
    return new Intl.NumberFormat('en-AU', { style: 'currency', currency: 'AUD' }).format(amountCents / 100);
  };

  useEffect(() => {
    if (!user) return;
    fetchMerchants();
  }, [user]);

  useEffect(() => {
    if (!selectedMerchantId) return;
    fetchDashboardData(selectedMerchantId);
  }, [selectedMerchantId]);

  const fetchMerchants = async () => {
    try {
      setLoading(true);
      const data = await MerchantService.getUserMerchants(user!.id);
      setMerchants(data);
      if (data.length > 0 && !selectedMerchantId) {
        setSelectedMerchantId(data[0].id);
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to load merchants",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const fetchDashboardData = async (merchantId: string) => {
    try {
      setLoading(true);
      const [metricsData, activityData, orderData] = await Promise.all([
        MerchantService.getMerchantDashboardMetrics(merchantId),
        MerchantService.getMerchantActivityMetrics(merchantId),
        OrderService.getMerchantOrders(merchantId),
      ]);

      setMetrics(metricsData);
      setActivityMetrics(activityData);
      setOrders(orderData);
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to load dashboard data",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleRefund = async (order: Order) => {
    try {
      await OrderService.createRefund(order.id, order.amount_cents, "Merchant refund");
      toast({
        title: "Refund Processed",
        description: `Refunded ${formatCurrency(order.amount_cents)}`,
      });
      if (selectedMerchantId) {
        fetchDashboardData(selectedMerchantId);
      }
    } catch (error: any) {
      toast({
        title: "Refund Failed",
        description: error.message || "Unable to process refund",
        variant: "destructive",
      });
    }
  };

  if (!user) {
    return (
      <div className="min-h-screen">
        <Navigation />
        <div className="container mx-auto px-4 py-24">
          <Card className="card-glass text-center">
            <CardContent className="py-12">
              <p className="text-muted-foreground text-lg">Please sign in to view merchant analytics.</p>
              <Button className="mt-4" onClick={() => navigate('/profile')}>
                Go to Profile
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-secondary/20 to-accent/20">
      <Navigation />
      <div className="container-responsive section-spacing">
        <div className="max-w-6xl mx-auto">
          <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between mb-8">
            <div>
              <h1 className="text-3xl md:text-4xl font-bold text-foreground">Merchant Dashboard</h1>
              <p className="text-muted-foreground mt-2">Track performance for your social campaigns and community events.</p>
            </div>
            {merchants.length > 0 && (
              <Select
                value={selectedMerchantId || undefined}
                onValueChange={(value) => setSelectedMerchantId(value)}
              >
                <SelectTrigger className="min-w-[220px]">
                  <SelectValue placeholder="Select merchant" />
                </SelectTrigger>
                <SelectContent>
                  {merchants.map((merchant) => (
                    <SelectItem key={merchant.id} value={merchant.id}>
                      {merchant.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>

          {loading ? (
            <div className="flex justify-center items-center py-16">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            </div>
          ) : merchants.length === 0 ? (
            <Card className="card-glass text-center">
              <CardContent className="py-12">
                <p className="text-muted-foreground text-lg">No merchant profiles found.</p>
                <Button className="mt-4" onClick={() => navigate('/profile')}>
                  Create a Merchant Profile
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-8">
              {metrics && (
                <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4">
                  <Card className="card-glass">
                    <CardHeader>
                      <CardTitle className="text-sm text-muted-foreground">Total Activities</CardTitle>
                    </CardHeader>
                    <CardContent className="text-2xl font-bold">{metrics.activities_total}</CardContent>
                  </Card>
                  <Card className="card-glass">
                    <CardHeader>
                      <CardTitle className="text-sm text-muted-foreground">Upcoming</CardTitle>
                    </CardHeader>
                    <CardContent className="text-2xl font-bold">{metrics.upcoming_activities}</CardContent>
                  </Card>
                  <Card className="card-glass">
                    <CardHeader>
                      <CardTitle className="text-sm text-muted-foreground">Registrations</CardTitle>
                    </CardHeader>
                    <CardContent className="text-2xl font-bold">{metrics.registrations_total}</CardContent>
                  </Card>
                  <Card className="card-glass">
                    <CardHeader>
                      <CardTitle className="text-sm text-muted-foreground">Paid Orders</CardTitle>
                    </CardHeader>
                    <CardContent className="text-2xl font-bold">{metrics.paid_orders_total}</CardContent>
                  </Card>
                  <Card className="card-glass">
                    <CardHeader>
                      <CardTitle className="text-sm text-muted-foreground">Revenue</CardTitle>
                    </CardHeader>
                    <CardContent className="text-2xl font-bold">
                      {formatCurrency(metrics.revenue_cents)}
                    </CardContent>
                  </Card>
                </div>
              )}

              <Card className="card-glass">
                <CardHeader>
                  <CardTitle className="text-lg font-bold">Activity Performance</CardTitle>
                </CardHeader>
                <CardContent>
                  {activityMetrics.length === 0 ? (
                    <p className="text-muted-foreground">No activities found for this merchant.</p>
                  ) : (
                    <div className="space-y-4">
                      {activityMetrics.map((activity) => (
                        <div key={activity.activity_id} className="border rounded-lg p-4 bg-secondary/10">
                          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
                            <div>
                              <h4 className="font-semibold text-foreground">{activity.title}</h4>
                              <p className="text-sm text-muted-foreground">
                                {format(new Date(activity.activity_date), 'MMM dd, yyyy • HH:mm')}
                              </p>
                            </div>
                            <div className="flex flex-wrap gap-2 text-xs">
                              <Badge variant="outline" className="capitalize">{activity.review_status.replace('_', ' ')}</Badge>
                              <Badge variant="secondary">{activity.registrations_count} registrations</Badge>
                              <Badge variant="secondary">{formatCurrency(activity.revenue_cents)}</Badge>
                              <Badge variant="outline">Price: {formatCurrency(activity.price_cents)}</Badge>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>

              <Card className="card-glass">
                <CardHeader>
                  <CardTitle className="text-lg font-bold">Recent Paid Orders</CardTitle>
                </CardHeader>
                <CardContent>
                  {orders.filter((order) => order.status === 'paid').length === 0 ? (
                    <p className="text-muted-foreground">No paid orders yet.</p>
                  ) : (
                    <div className="space-y-4">
                      {orders
                        .filter((order) => order.status === 'paid')
                        .slice(0, 6)
                        .map((order) => (
                          <div key={order.id} className="border rounded-lg p-4 bg-secondary/10 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
                            <div>
                              <p className="text-sm font-medium">Order {order.id.slice(0, 8)}</p>
                              <p className="text-xs text-muted-foreground">Created {format(new Date(order.created_at), 'MMM dd, yyyy')}</p>
                            </div>
                            <div className="flex items-center gap-3">
                              <Badge variant="secondary">{formatCurrency(order.amount_cents)}</Badge>
                              <Button variant="outline" size="sm" onClick={() => handleRefund(order)}>
                                Refund
                              </Button>
                            </div>
                          </div>
                        ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default MerchantDashboard;
