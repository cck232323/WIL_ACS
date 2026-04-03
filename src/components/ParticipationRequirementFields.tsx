import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { X } from "lucide-react";

interface ParticipationRequirementFieldsProps {
  allowedScopeLevels: string[];
  onAllowedScopeLevelsChange: (levels: string[]) => void;
  requiredVerificationStatus: string;
  onRequiredVerificationStatusChange: (status: string) => void;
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

const SCOPE_OPTIONS = [
  { value: 'small', label: 'Local Scope' },
  { value: 'medium', label: 'Regional Scope' },
  { value: 'large', label: 'Statewide Scope' },
  { value: 'extra_large', label: 'National Scope' },
];

export function ParticipationRequirementFields({
  allowedScopeLevels,
  onAllowedScopeLevelsChange,
  requiredVerificationStatus,
  onRequiredVerificationStatusChange,
  socialRequirements,
  onSocialRequirementsChange,
}: ParticipationRequirementFieldsProps) {
  const toggleScopeLevel = (size: string) => {
    if (allowedScopeLevels.includes(size)) {
      onAllowedScopeLevelsChange(allowedScopeLevels.filter((s) => s !== size));
    } else {
      onAllowedScopeLevelsChange([...allowedScopeLevels, size]);
    }
  };

  return (
    <div className="space-y-6 p-6 bg-gradient-to-br from-cause-sage/5 to-cause-blue/5 rounded-xl border border-cause-sage/20">
      <div className="space-y-2">
        <h3 className="text-lg font-semibold text-foreground flex items-center gap-2">
          📋 Participation Requirements & Quality Settings
        </h3>
        <p className="text-sm text-muted-foreground">
          Set clear criteria so participants understand fit, readiness, and collaboration expectations
        </p>
      </div>

      {/* Participation scope */}
      <div className="space-y-3">
        <Label className="text-base">Participation Scope (Leave empty for all scopes)</Label>
        <div className="flex flex-wrap gap-2">
          {SCOPE_OPTIONS.map((size) => (
            <Badge
              key={size.value}
              variant={allowedScopeLevels.includes(size.value) ? "default" : "outline"}
              className={`cursor-pointer transition-all hover:scale-105 ${
                allowedScopeLevels.includes(size.value)
                  ? "bg-cause-sage text-white hover:bg-cause-sage/80"
                  : "hover:border-cause-sage"
              }`}
              onClick={() => toggleScopeLevel(size.value)}
            >
              {size.label}
              {allowedScopeLevels.includes(size.value) && (
                <X className="ml-1 h-3 w-3" />
              )}
            </Badge>
          ))}
        </div>
      </div>

      {/* Evidence requirement */}
      <div className="space-y-2">
        <Label htmlFor="vaccination_requirement" className="text-base">
          Evidence Requirement
        </Label>
        <Select
          value={requiredVerificationStatus}
          onValueChange={onRequiredVerificationStatusChange}
        >
          <SelectTrigger id="vaccination_requirement">
            <SelectValue placeholder="Select requirement level" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="not_required">No Additional Verification</SelectItem>
            <SelectItem value="up_to_date">Verified Campaign Brief Required</SelectItem>
            <SelectItem value="partial">Preliminary Brief Acceptable</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Collaboration preferences */}
      <div className="space-y-3">
        <Label className="text-base">Collaboration Preferences</Label>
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
              Must support cross-organisation collaboration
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
              Must support small-business collaboration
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
              Must include family-accessible participation
            </Label>
          </div>
        </div>
      </div>

      <div className="p-4 bg-cause-orange/5 border border-cause-orange/20 rounded-lg">
        <p className="text-sm text-muted-foreground">
          <strong className="text-cause-orange">⚠️ Responsibility Notice:</strong> As the organizer, you are responsible for
          setting accurate campaign requirements. These settings guide participant expectations, but final
          responsibility for safety and compliance remains with your team.
        </p>
      </div>
    </div>
  );
}
