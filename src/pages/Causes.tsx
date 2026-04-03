import { useState, useEffect } from 'react';
import { Plus, Heart, Globe, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { CauseProfileService } from '@/lib/services/CauseProfileService';
import type { CauseProfile } from '@/lib/types/entities';
import { CauseProfileCard } from '@/components/CauseProfileCard';
import { CauseProfileFormDialog } from '@/components/CauseProfileFormDialog';
import Navigation from '@/components/Navigation';
import SEO from '@/components/SEO';

export default function Causes() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [causeProfiles, setCauseProfiles] = useState<CauseProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingCauseProfile, setEditingCauseProfile] = useState<CauseProfile | null>(null);

  useEffect(() => {
    if (user) {
      fetchUserCauseProfiles();
    }
  }, [user]);

  const fetchUserCauseProfiles = async () => {
    if (!user) return;

    try {
      setLoading(true);
      const userCauseProfiles = await CauseProfileService.getUserCauseProfiles(user.id);
      setCauseProfiles(userCauseProfiles);
    } catch (error: any) {
      toast({
        title: 'Failed to load causes',
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleAddCauseProfile = () => {
    setEditingCauseProfile(null);
    setIsFormOpen(true);
  };

  const handleEditCauseProfile = (causeProfile: CauseProfile) => {
    setEditingCauseProfile(causeProfile);
    setIsFormOpen(true);
  };

  const handleDeleteCauseProfile = async (causeProfile: CauseProfile) => {
    if (!user) return;

    if (!confirm(`Are you sure you want to delete the cause profile "${causeProfile.name}"?`)) return;

    try {
      await CauseProfileService.deleteCauseProfile(causeProfile.id, user.id);
      toast({
        title: 'Cause deleted successfully',
        description: `"${causeProfile.name}" has been removed from your causes`,
      });
      fetchUserCauseProfiles();
    } catch (error: any) {
      toast({
        title: 'Failed to delete cause',
        description: error.message,
        variant: 'destructive',
      });
    }
  };

  const handleFormSuccess = () => {
    setIsFormOpen(false);
    setEditingCauseProfile(null);
    fetchUserCauseProfiles();
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background via-secondary/20 to-accent/20">
        <Navigation />
        <div className="container-responsive section-spacing">
          <div className="flex justify-center items-center h-64">
            <div className="text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-4 border-primary border-t-transparent mx-auto mb-4"></div>
              <div className="text-lg text-muted-foreground">Loading your causes...</div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-secondary/20 to-accent/20">
      <SEO
        title="My Causes - Cause Management"
        description="Manage your causes on AwareNet. Create detailed cause profiles, track progress, and find the perfect campaigns for the issues you care about."
        keywords="cause profile, social cause, advocacy, cause management, social awareness"
        type="website"
      />
      <Navigation />

      <div className="container-responsive section-spacing">
        <div className="text-center mb-12 animate-fade-in">
          <div className="flex justify-center mb-6">
            <div className="relative">
              <div className="gradient-accent rounded-full p-4 shadow-warm">
                <Globe className="w-12 h-12 text-white" />
              </div>
              <div className="absolute -top-2 -right-2">
                <Heart className="w-6 h-6 text-cause-coral animate-bounce" />
              </div>
            </div>
          </div>
          <h1 className="text-4xl md:text-5xl font-bold text-foreground mb-4">
            My <span className="text-gradient">Causes</span>
          </h1>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto leading-relaxed">
            Manage your causes and find the perfect campaigns to support
          </p>
        </div>

        {causeProfiles.length === 0 ? (
          <div className="text-center py-16 animate-scale-in">
            <div className="max-w-md mx-auto card-glass rounded-3xl p-12">
              <div className="text-8xl mb-6 animate-bounce-in">🌍</div>
              <h3 className="text-2xl font-bold mb-4 text-foreground">No Causes Yet</h3>
              <p className="text-muted-foreground mb-8 leading-relaxed">
                Add your first cause and start discovering impactful campaigns together!
              </p>
              <Button
                onClick={handleAddCauseProfile}
                size="lg"
                className="btn-cause flex items-center gap-3 text-lg px-8 py-4"
              >
                <Plus className="h-5 w-5" />
                Add Your First Cause
                <Sparkles className="h-4 w-4" />
              </Button>
            </div>
          </div>
        ) : (
          <>
            <div className="flex justify-center mb-12">
              <Button
                onClick={handleAddCauseProfile}
                size="lg"
                className="btn-cause flex items-center gap-3 text-lg px-8 py-4 hover-lift"
              >
                <Plus className="h-5 w-5" />
                Add New Cause
                <Sparkles className="h-4 w-4" />
              </Button>
            </div>

            <div className="responsive-grid-3 animate-slide-up">
              {causeProfiles.map((causeProfile, index) => (
                <div
                  key={causeProfile.id}
                  className="animate-fade-in hover-lift"
                  style={{ animationDelay: `${index * 0.1}s` }}
                >
                  <CauseProfileCard
                    causeProfile={causeProfile}
                    onEdit={handleEditCauseProfile}
                    onDelete={handleDeleteCauseProfile}
                    showActions={true}
                  />
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      <CauseProfileFormDialog
        open={isFormOpen}
        onOpenChange={setIsFormOpen}
        causeProfile={editingCauseProfile}
        onSuccess={handleFormSuccess}
      />
    </div>
  );
}
