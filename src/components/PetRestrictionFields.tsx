import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { X } from "lucide-react";

interface PetRestrictionFieldsProps {
  allowedPetSizes: string[];
  onAllowedPetSizesChange: (sizes: string[]) => void;
  requiredVaccinationStatus: string;
  onRequiredVaccinationStatusChange: (status: string) => void;
  socialRequirements: {
    friendly_with_dogs?: boolean;
    friendly_with_cats?: boolean;
    friendly_with_children?: boolean;
  };
  onSocialRequirementsChange: (requirements: {
    friendly_with_dogs?: boolean;
    friendly_with_cats?: boolean;
    friendly_with_children?: boolean;
  }) => void;
}

const PET_SIZES = [
  { value: 'small', label: 'Small (< 10kg)' },
  { value: 'medium', label: 'Medium (10-25kg)' },
  { value: 'large', label: 'Large (25-45kg)' },
  { value: 'extra_large', label: 'Extra Large (> 45kg)' },
];

export function PetRestrictionFields({
  allowedPetSizes,
  onAllowedPetSizesChange,
  requiredVaccinationStatus,
  onRequiredVaccinationStatusChange,
  socialRequirements,
  onSocialRequirementsChange,
}: PetRestrictionFieldsProps) {
  const togglePetSize = (size: string) => {
    if (allowedPetSizes.includes(size)) {
      onAllowedPetSizesChange(allowedPetSizes.filter((s) => s !== size));
    } else {
      onAllowedPetSizesChange([...allowedPetSizes, size]);
    }
  };

  return (
    <div className="space-y-6 p-6 bg-gradient-to-br from-pet-sage/5 to-pet-blue/5 rounded-xl border border-pet-sage/20">
      <div className="space-y-2">
        <h3 className="text-lg font-semibold text-foreground flex items-center gap-2">
          📋 Participation Requirements & Safety Settings
        </h3>
        <p className="text-sm text-muted-foreground">
          Set requirements to ensure a safe and compatible environment for all participants
        </p>
      </div>

      {/* Allowed Pet Sizes */}
      <div className="space-y-3">
        <Label className="text-base">Allowed Pet Sizes (Leave empty for all sizes)</Label>
        <div className="flex flex-wrap gap-2">
          {PET_SIZES.map((size) => (
            <Badge
              key={size.value}
              variant={allowedPetSizes.includes(size.value) ? "default" : "outline"}
              className={`cursor-pointer transition-all hover:scale-105 ${
                allowedPetSizes.includes(size.value)
                  ? "bg-pet-sage text-white hover:bg-pet-sage/80"
                  : "hover:border-pet-sage"
              }`}
              onClick={() => togglePetSize(size.value)}
            >
              {size.label}
              {allowedPetSizes.includes(size.value) && (
                <X className="ml-1 h-3 w-3" />
              )}
            </Badge>
          ))}
        </div>
      </div>

      {/* Vaccination Requirement */}
      <div className="space-y-2">
        <Label htmlFor="vaccination_requirement" className="text-base">
          Vaccination Requirement
        </Label>
        <Select
          value={requiredVaccinationStatus}
          onValueChange={onRequiredVaccinationStatusChange}
        >
          <SelectTrigger id="vaccination_requirement">
            <SelectValue placeholder="Select vaccination requirement" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="not_required">Not Required</SelectItem>
            <SelectItem value="up_to_date">Up-to-date Vaccinations Required</SelectItem>
            <SelectItem value="partial">Partial Vaccinations Acceptable</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Social Requirements */}
      <div className="space-y-3">
        <Label className="text-base">Social Behavior Requirements</Label>
        <div className="space-y-3">
          <div className="flex items-center space-x-3">
            <Checkbox
              id="friendly_dogs"
              checked={socialRequirements.friendly_with_dogs || false}
              onCheckedChange={(checked) =>
                onSocialRequirementsChange({
                  ...socialRequirements,
                  friendly_with_dogs: checked as boolean,
                })
              }
            />
            <Label
              htmlFor="friendly_dogs"
              className="text-sm font-normal cursor-pointer"
            >
              Must be friendly with other dogs
            </Label>
          </div>

          <div className="flex items-center space-x-3">
            <Checkbox
              id="friendly_cats"
              checked={socialRequirements.friendly_with_cats || false}
              onCheckedChange={(checked) =>
                onSocialRequirementsChange({
                  ...socialRequirements,
                  friendly_with_cats: checked as boolean,
                })
              }
            />
            <Label
              htmlFor="friendly_cats"
              className="text-sm font-normal cursor-pointer"
            >
              Must be friendly with cats
            </Label>
          </div>

          <div className="flex items-center space-x-3">
            <Checkbox
              id="friendly_children"
              checked={socialRequirements.friendly_with_children || false}
              onCheckedChange={(checked) =>
                onSocialRequirementsChange({
                  ...socialRequirements,
                  friendly_with_children: checked as boolean,
                })
              }
            />
            <Label
              htmlFor="friendly_children"
              className="text-sm font-normal cursor-pointer"
            >
              Must be friendly with children
            </Label>
          </div>
        </div>
      </div>

      <div className="p-4 bg-pet-orange/5 border border-pet-orange/20 rounded-lg">
        <p className="text-sm text-muted-foreground">
          <strong className="text-pet-orange">⚠️ Liability Notice:</strong> As the organizer, you are responsible for
          setting appropriate safety requirements. These settings help participants understand if they are
          suitable, but ultimate responsibility for safety rests with you.
        </p>
      </div>
    </div>
  );
}
