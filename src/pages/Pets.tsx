import { useState, useEffect } from 'react';
import { Plus, Heart, PawPrint, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { PetService } from '@/lib/services/PetService';
import { Pet } from '@/lib/types/entities';
import { PetCard } from '@/components/PetCard';
import { PetFormDialog } from '@/components/PetFormDialog';
import Navigation from '@/components/Navigation';
import SEO from '@/components/SEO';

export default function Pets() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [pets, setPets] = useState<Pet[]>([]);
  const [loading, setLoading] = useState(true);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingPet, setEditingPet] = useState<Pet | null>(null);

  useEffect(() => {
    if (user) {
      fetchUserPets();
    }
  }, [user]);

  const fetchUserPets = async () => {
    if (!user) return;
    
    try {
      setLoading(true);
      const userPets = await PetService.getUserPets(user.id);
      setPets(userPets);
    } catch (error: any) {
      toast({
        title: 'Failed to fetch pets',
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleAddPet = () => {
    setEditingPet(null);
    setIsFormOpen(true);
  };

  const handleEditPet = (pet: Pet) => {
    setEditingPet(pet);
    setIsFormOpen(true);
  };

  const handleDeletePet = async (pet: Pet) => {
    if (!user) return;
    
    if (!confirm(`Are you sure you want to delete "${pet.name}"?`)) return;

    try {
      await PetService.deletePet(pet.id, user.id);
      toast({
        title: 'Pet deleted successfully',
        description: `"${pet.name}" has been removed from your pets`,
      });
      fetchUserPets();
    } catch (error: any) {
      toast({
        title: 'Failed to delete pet',
        description: error.message,
        variant: 'destructive',
      });
    }
  };

  const handleFormSuccess = () => {
    setIsFormOpen(false);
    setEditingPet(null);
    fetchUserPets();
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background via-secondary/20 to-accent/20">
        <Navigation />
        <div className="container-responsive section-spacing">
          <div className="flex justify-center items-center h-64">
            <div className="text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-4 border-primary border-t-transparent mx-auto mb-4"></div>
              <div className="text-lg text-muted-foreground">Loading your furry friends...</div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-secondary/20 to-accent/20">
      <SEO 
        title="My Pets - Pet Profile Management"
        description="Manage your pet profiles on Petamant. Create detailed pet profiles, track vaccination status, and find the perfect activities for your beloved companions."
        keywords="pet profile, dog profile, cat profile, pet management, pet vaccination, pet information"
        type="website"
      />
      <Navigation />
      
      <div className="container-responsive section-spacing">
        {/* Header Section */}
        <div className="text-center mb-12 animate-fade-in">
          <div className="flex justify-center mb-6">
            <div className="relative">
              <div className="gradient-accent rounded-full p-4 shadow-warm">
                <PawPrint className="w-12 h-12 text-white" />
              </div>
              <div className="absolute -top-2 -right-2">
                <Heart className="w-6 h-6 text-pet-coral animate-bounce" />
              </div>
            </div>
          </div>
          <h1 className="text-4xl md:text-5xl font-bold text-foreground mb-4">
            My Pet <span className="text-gradient">Family</span>
          </h1>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto leading-relaxed">
            Manage your pet profiles and find the perfect activities for your beloved companions
          </p>
        </div>

        {pets.length === 0 ? (
          <div className="text-center py-16 animate-scale-in">
            <div className="max-w-md mx-auto card-glass rounded-3xl p-12">
              <div className="text-8xl mb-6 animate-bounce-in">🐕</div>
              <h3 className="text-2xl font-bold mb-4 text-foreground">No Pet Profiles Yet</h3>
              <p className="text-muted-foreground mb-8 leading-relaxed">
                Add your first pet profile and start discovering amazing activities together!
              </p>
              <Button 
                onClick={handleAddPet} 
                size="lg"
                className="btn-pet flex items-center gap-3 text-lg px-8 py-4"
              >
                <Plus className="h-5 w-5" />
                Add Your First Pet
                <Sparkles className="h-4 w-4" />
              </Button>
            </div>
          </div>
        ) : (
          <>
            {/* Add Pet Button */}
            <div className="flex justify-center mb-12">
              <Button 
                onClick={handleAddPet} 
                size="lg"
                className="btn-pet flex items-center gap-3 text-lg px-8 py-4 hover-lift"
              >
                <Plus className="h-5 w-5" />
                Add New Pet
                <Sparkles className="h-4 w-4" />
              </Button>
            </div>

            {/* Pets Grid */}
            <div className="responsive-grid-3 animate-slide-up">
              {pets.map((pet, index) => (
                <div 
                  key={pet.id} 
                  className="animate-fade-in hover-lift"
                  style={{ animationDelay: `${index * 0.1}s` }}
                >
                  <PetCard
                    pet={pet}
                    onEdit={handleEditPet}
                    onDelete={handleDeletePet}
                    showActions={true}
                  />
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      <PetFormDialog
        open={isFormOpen}
        onOpenChange={setIsFormOpen}
        pet={editingPet}
        onSuccess={handleFormSuccess}
      />
    </div>
  );
}