import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { GroupService } from "@/lib/services/GroupService";
import { AUSTRALIAN_CITIES, AUSTRALIAN_STATES, GROUP_TYPES } from "@/lib/constants/australian";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import { ParticipationRequirementFields } from "@/components/ParticipationRequirementFields";
import { ImageUploadField } from "@/components/ImageUploadField";

interface CreateGroupDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}

const CreateGroupDialog = ({ open, onOpenChange, onSuccess }: CreateGroupDialogProps) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    group_type: "general" as const,
    is_public: true,
    max_members: "",
    city: "",
    state: "",
    postcode: "",
    allowed_pet_sizes: [] as string[],
    required_vaccination_status: "not_required",
    social_requirements: {
      friendly_with_dogs: false as boolean | undefined,
      friendly_with_cats: false as boolean | undefined,
      friendly_with_children: false as boolean | undefined,
    },
    images: [] as string[],
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    try {
      setIsSubmitting(true);
      
      const groupData: any = {
        name: formData.name,
        description: formData.description || undefined,
        group_type: formData.group_type,
        is_public: formData.is_public,
        max_members: formData.max_members ? parseInt(formData.max_members) : undefined,
        city: formData.city || undefined,
        state: formData.state || undefined,
        postcode: formData.postcode || undefined,
        allowed_pet_sizes: formData.allowed_pet_sizes.length > 0 ? formData.allowed_pet_sizes : undefined,
        required_vaccination_status: formData.required_vaccination_status !== 'not_required' ? formData.required_vaccination_status : undefined,
        social_requirements: (formData.social_requirements.friendly_with_dogs || 
                             formData.social_requirements.friendly_with_cats || 
                             formData.social_requirements.friendly_with_children) 
          ? formData.social_requirements 
          : undefined,
        avatar_url: formData.images.length > 0 ? formData.images[0] : undefined,
      };

      await GroupService.createGroup(groupData, user.id);
      
      toast({
        title: "Success!",
        description: "Community created! It will be visible after admin review.",
      });
      
      setFormData({
        name: "",
        description: "",
        group_type: "general",
        is_public: true,
        max_members: "",
        city: "",
        state: "",
        postcode: "",
        allowed_pet_sizes: [],
        required_vaccination_status: "not_required",
        social_requirements: {
          friendly_with_dogs: false as boolean | undefined,
          friendly_with_cats: false as boolean | undefined,
          friendly_with_children: false as boolean | undefined,
        },
        images: [],
      });
      
      onOpenChange(false);
      onSuccess();
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error creating group",
        description: error.message,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Create a New Community</DialogTitle>
          <DialogDescription>
            Create a community to connect with other advocates who share your interests
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label htmlFor="name">Group Name *</Label>
            <Input
              id="name"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="e.g., Sydney Climate Action Group"
              required
              maxLength={100}
            />
          </div>

          <div>
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="Tell people what your community is about..."
              rows={4}
              maxLength={500}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="group_type">Group Type</Label>
              <Select
                value={formData.group_type}
                onValueChange={(value: any) => setFormData({ ...formData, group_type: value })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {GROUP_TYPES.map((type) => (
                    <SelectItem key={type.value} value={type.value}>
                      {type.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground mt-1">
                {GROUP_TYPES.find(t => t.value === formData.group_type)?.description}
              </p>
            </div>

            <div>
              <Label htmlFor="max_members">Max Members (optional)</Label>
              <Input
                id="max_members"
                type="number"
                value={formData.max_members}
                onChange={(e) => setFormData({ ...formData, max_members: e.target.value })}
                placeholder="No limit"
                min="2"
                max="10000"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <Label htmlFor="state">State</Label>
              <Select
                value={formData.state}
                onValueChange={(value) => setFormData({ ...formData, state: value })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select state" />
                </SelectTrigger>
                <SelectContent>
                  {AUSTRALIAN_STATES.map((state) => (
                    <SelectItem key={state.value} value={state.value}>
                      {state.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="city">City</Label>
              <Select
                value={formData.city}
                onValueChange={(value) => setFormData({ ...formData, city: value })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select city" />
                </SelectTrigger>
                <SelectContent>
                  {AUSTRALIAN_CITIES.map((city) => (
                    <SelectItem key={city.value} value={city.value}>
                      {city.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="postcode">Postcode</Label>
              <Input
                id="postcode"
                value={formData.postcode}
                onChange={(e) => setFormData({ ...formData, postcode: e.target.value })}
                placeholder="e.g., 2000"
                maxLength={4}
                pattern="[0-9]{4}"
              />
            </div>
          </div>

          <div className="flex items-center space-x-2">
            <Switch
              id="is_public"
              checked={formData.is_public}
              onCheckedChange={(checked) => setFormData({ ...formData, is_public: checked })}
            />
            <Label htmlFor="is_public" className="cursor-pointer">
              Public Group (anyone can join)
            </Label>
          </div>

          <ParticipationRequirementFields
            allowedScopeLevels={formData.allowed_pet_sizes}
            onAllowedScopeLevelsChange={(sizes) => setFormData({ ...formData, allowed_pet_sizes: sizes })}
            requiredVerificationStatus={formData.required_vaccination_status}
            onRequiredVerificationStatusChange={(status) => setFormData({ ...formData, required_vaccination_status: status })}
            socialRequirements={formData.social_requirements}
            onSocialRequirementsChange={(requirements) => setFormData({ 
              ...formData, 
              social_requirements: {
                friendly_with_dogs: requirements.friendly_with_dogs,
                friendly_with_cats: requirements.friendly_with_cats,
                friendly_with_children: requirements.friendly_with_children,
              }
            })}
          />

          <ImageUploadField
            images={formData.images}
            onImagesChange={(images) => setFormData({ ...formData, images })}
            maxImages={2}
            label="Group Images (Optional)"
            bucketName="group-images"
          />

          <div className="flex justify-end gap-2 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting} className="btn-cause">
              {isSubmitting ? "Creating..." : "Create Community"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default CreateGroupDialog;
