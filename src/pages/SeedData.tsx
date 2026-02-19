import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import Navigation from "@/components/Navigation";
import { Loader2, Sparkles, CheckCircle } from "lucide-react";

const SeedData = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [isComplete, setIsComplete] = useState(false);

  const handleSeedActivities = async () => {
    if (!user) {
      toast({
        title: "Authentication Required",
        description: "Please log in to create sample activities.",
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('seed-sample-activities', {
        body: {},
      });

      if (error) throw error;

      setIsComplete(true);
      toast({
        title: "Success!",
        description: `${data.activities.length} sample activities have been created.`,
      });

      // Redirect to activities page after 2 seconds
      setTimeout(() => {
        navigate('/activities');
      }, 2000);
    } catch (error: any) {
      console.error('Error seeding activities:', error);
      toast({
        title: "Error",
        description: error.message || "Failed to create sample activities",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background via-secondary/20 to-accent/20">
        <Navigation />
        <div className="container mx-auto px-4 py-8 pt-24">
          <Card className="card-glass max-w-2xl mx-auto">
            <CardHeader>
              <CardTitle>Authentication Required</CardTitle>
              <CardDescription>
                Please log in to access the sample data seeding tool.
              </CardDescription>
            </CardHeader>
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
          <Card className="card-glass">
            <CardHeader>
              <div className="flex items-center gap-3">
                <Sparkles className="w-8 h-8 text-pet-orange" />
                <div>
                  <CardTitle className="text-2xl">Seed Sample Campaigns</CardTitle>
                  <CardDescription className="mt-2">
                    Create 10 sample social campaigns for testing and demonstration
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-6">
              {!isComplete ? (
                <>
                  <div className="space-y-4">
                    <h3 className="font-semibold text-lg">What will be created:</h3>
                    <ul className="space-y-2 text-sm text-muted-foreground">
                      <li>• Community Clean-Up Day</li>
                      <li>• Mental Health Awareness Walk</li>
                      <li>• Local Business Networking Event</li>
                      <li>• Environmental Sustainability Forum</li>
                      <li>• Youth Empowerment Workshop</li>
                      <li>• Charity Fundraiser Brunch</li>
                      <li>• Homelessness Awareness Campaign</li>
                      <li>• Digital Literacy Workshop</li>
                      <li>• Cultural Diversity Celebration</li>
                      <li>• Senior Community Support Drive</li>
                    </ul>
                  </div>

                  <div className="bg-pet-orange/10 border border-pet-orange/20 rounded-lg p-4">
                    <p className="text-sm">
                      <strong>Note:</strong> All campaigns will be created with you as the organizer. 
                      These are sample campaigns scheduled for October-November 2025 across various Melbourne locations.
                    </p>
                  </div>

                  <Button
                    onClick={handleSeedActivities}
                    disabled={isLoading}
                    className="w-full btn-pet text-lg py-6"
                    size="lg"
                  >
                    {isLoading ? (
                      <>
                        <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                        Creating Campaigns...
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-5 h-5 mr-2" />
                        Create Sample Campaigns
                      </>
                    )}
                  </Button>
                </>
              ) : (
                <div className="text-center py-8">
                  <CheckCircle className="w-16 h-16 text-green-500 mx-auto mb-4" />
                  <h3 className="text-2xl font-bold text-foreground mb-2">Success!</h3>
                  <p className="text-muted-foreground mb-4">
                    10 sample campaigns have been created successfully.
                  </p>
                  <p className="text-sm text-muted-foreground">
                    Redirecting to campaigns page...
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default SeedData;