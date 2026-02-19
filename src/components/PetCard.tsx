import { Pet } from '@/lib/types/entities';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Heart, Edit, Trash2, Crown, Shield, Star } from 'lucide-react';

interface PetCardProps {
  pet: Pet;
  onEdit?: (pet: Pet) => void;
  onDelete?: (pet: Pet) => void;
  showActions?: boolean;
}

export function PetCard({ pet, onEdit, onDelete, showActions = false }: PetCardProps) {
  const getAgeDisplay = () => {
    if (!pet.age_years && !pet.age_months) return 'Timeline not specified';
    
    const years = pet.age_years || 0;
    const months = pet.age_months || 0;
    
    if (years === 0) return `${months} mo active`;
    if (months === 0) return `${years} yr active`;
    return `${years}y ${months}m active`;
  };

  const getSizeDisplay = () => {
    const sizeMap = {
      small: 'Local',
      medium: 'Regional', 
      large: 'Statewide',
      extra_large: 'National'
    };
    return pet.size_category ? sizeMap[pet.size_category] : '';
  };

  const getVaccinationBadge = () => {
    const statusMap = {
      up_to_date: { label: 'Verified', variant: 'default' as const, icon: Shield },
      partial: { label: 'Partially Verified', variant: 'secondary' as const, icon: Shield },
      overdue: { label: 'Needs Update', variant: 'destructive' as const, icon: Shield },
      unknown: { label: 'Not Set', variant: 'outline' as const, icon: Shield }
    };
    
    return pet.vaccination_status ? statusMap[pet.vaccination_status] : null;
  };

  const getGenderIcon = () => {
    if (pet.gender === 'male') return 'P';
    if (pet.gender === 'female') return 'S';
    return 'E';
  };

  return (
    <Card className="card-glass hover-lift group overflow-hidden">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <div className="relative">
              <Avatar className="h-16 w-16 border-2 border-pet-coral/20 shadow-card">
                <AvatarImage src={pet.avatar_url || ''} alt={pet.name} />
                <AvatarFallback className="text-xl font-bold gradient-accent text-white">
                  {pet.name.charAt(0).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              {pet.gender && (
                <div className="absolute -top-1 -right-1 bg-pet-blue text-white rounded-full w-6 h-6 flex items-center justify-center text-sm font-bold">
                  {getGenderIcon()}
                </div>
              )}
            </div>
            <div>
              <h3 className="font-bold text-xl text-foreground group-hover:text-pet-orange transition-colors">
                {pet.name}
              </h3>
              <p className="text-sm text-muted-foreground flex items-center gap-2">
                <Crown className="w-4 h-4 text-pet-coral" />
                {pet.breed || 'General issue'} • {getAgeDisplay()}
              </p>
            </div>
          </div>
          
          {showActions && (
            <div className="flex gap-1">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onEdit?.(pet)}
                className="h-8 w-8 p-0 hover:bg-pet-orange/10 hover:text-pet-orange"
              >
                <Edit className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onDelete?.(pet)}
                className="h-8 w-8 p-0 text-destructive hover:text-destructive hover:bg-destructive/10"
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          )}
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Basic Info */}
        <div className="flex flex-wrap gap-2">
          {getSizeDisplay() && (
            <Badge variant="outline" className="text-xs bg-pet-blue/10 text-pet-blue border-pet-blue/20">
              {getSizeDisplay()}
            </Badge>
          )}
          {pet.weight_kg && (
            <Badge variant="outline" className="text-xs bg-pet-sage/10 text-pet-sage border-pet-sage/20">
              Priority {pet.weight_kg}
            </Badge>
          )}
        </div>

        {/* Vaccination Status */}
        {getVaccinationBadge() && (
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1">
              {(() => {
                const badge = getVaccinationBadge()!;
                const IconComponent = badge.icon;
                return (
                  <>
                    <IconComponent className="w-4 h-4" />
                    <Badge variant={badge.variant} className="text-xs">
                      {badge.label}
                    </Badge>
                  </>
                );
              })()}
            </div>
          </div>
        )}

        {/* Friendship Indicators */}
        <div className="grid grid-cols-3 gap-2">
          <div className="flex flex-col items-center p-2 rounded-lg bg-gradient-to-br from-pet-coral/10 to-pet-orange/10">
            <Heart className={`h-5 w-5 mb-1 ${pet.is_friendly_with_dogs ? 'text-pet-coral' : 'text-gray-300'}`} />
            <span className="text-xs font-medium">NGOs</span>
          </div>
          <div className="flex flex-col items-center p-2 rounded-lg bg-gradient-to-br from-pet-blue/10 to-pet-ocean/10">
            <Heart className={`h-5 w-5 mb-1 ${pet.is_friendly_with_cats ? 'text-pet-blue' : 'text-gray-300'}`} />
            <span className="text-xs font-medium">SMBs</span>
          </div>
          <div className="flex flex-col items-center p-2 rounded-lg bg-gradient-to-br from-pet-sage/10 to-pet-cream/10">
            <Heart className={`h-5 w-5 mb-1 ${pet.is_friendly_with_children ? 'text-pet-sage' : 'text-gray-300'}`} />
            <span className="text-xs font-medium">Families</span>
          </div>
        </div>

        {/* Personality Traits */}
        {pet.personality_traits && pet.personality_traits.length > 0 && (
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Star className="w-4 h-4 text-pet-orange" />
              <p className="text-xs font-medium text-foreground">Focus Tags</p>
            </div>
            <div className="flex flex-wrap gap-1">
              {pet.personality_traits.slice(0, 3).map((trait, index) => (
                <Badge key={index} variant="secondary" className="text-xs bg-pet-cream text-pet-orange">
                  {trait}
                </Badge>
              ))}
              {pet.personality_traits.length > 3 && (
                <Badge variant="secondary" className="text-xs bg-pet-cream text-pet-orange">
                  +{pet.personality_traits.length - 3}
                </Badge>
              )}
            </div>
          </div>
        )}

        {/* Medical Notes */}
        {pet.medical_notes && (
          <div className="bg-secondary/10 rounded-lg p-3">
            <p className="text-xs font-medium text-foreground mb-1">Action Notes</p>
            <p className="text-xs text-muted-foreground line-clamp-2">
              {pet.medical_notes}
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
