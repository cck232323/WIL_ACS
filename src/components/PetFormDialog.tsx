import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { useToast } from '@/hooks/use-toast';
import { useSubmitHandler } from '@/hooks/useSubmitHandler';
import { useAuth } from '@/contexts/AuthContext';
import { PetService } from '@/lib/services/PetService';
import { Pet, CreatePetDTO, UpdatePetDTO } from '@/lib/types/entities';

const petFormSchema = z.object({
  name: z.string().min(1, 'Please enter a cause name'),
  breed: z.string().optional(),
  age_years: z.number().min(0).max(30).optional(),
  age_months: z.number().min(0).max(11).optional(),
  gender: z.enum(['male', 'female', 'unknown']).optional(),
  weight_kg: z.number().min(0.1).max(200).optional(),
  size_category: z.enum(['small', 'medium', 'large', 'extra_large']).optional(),
  personality_traits: z.string().optional(),
  medical_notes: z.string().optional(),
  vaccination_status: z.enum(['up_to_date', 'partial', 'unknown', 'overdue']).optional(),
  is_friendly_with_dogs: z.boolean().default(true),
  is_friendly_with_cats: z.boolean().default(true),
  is_friendly_with_children: z.boolean().default(true),
  avatar_url: z.string().optional(),
});

type PetFormData = z.infer<typeof petFormSchema>;

interface PetFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  pet?: Pet | null;
  onSuccess: () => void;
}

export function PetFormDialog({ open, onOpenChange, pet, onSuccess }: PetFormDialogProps) {
  const { user } = useAuth();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);

  const form = useForm<PetFormData>({
    resolver: zodResolver(petFormSchema),
    defaultValues: {
      name: '',
      breed: '',
      age_years: undefined,
      age_months: undefined,
      gender: undefined,
      weight_kg: undefined,
      size_category: undefined,
      personality_traits: '',
      medical_notes: '',
      vaccination_status: undefined,
      is_friendly_with_dogs: true,
      is_friendly_with_cats: true,
      is_friendly_with_children: true,
      avatar_url: '',
    },
  });

  const { handleSubmit: handlePetSubmit, isSubmitting } = useSubmitHandler({
    onSuccess: () => {
      onSuccess();
    },
    successMessage: '',
    debounceMs: 1500,
  });

  useEffect(() => {
    if (pet) {
      form.reset({
        name: pet.name,
        breed: pet.breed || '',
        age_years: pet.age_years || undefined,
        age_months: pet.age_months || undefined,
        gender: pet.gender || undefined,
        weight_kg: pet.weight_kg || undefined,
        size_category: pet.size_category || undefined,
        personality_traits: pet.personality_traits?.join(', ') || '',
        medical_notes: pet.medical_notes || '',
        vaccination_status: pet.vaccination_status || undefined,
        is_friendly_with_dogs: pet.is_friendly_with_dogs ?? true,
        is_friendly_with_cats: pet.is_friendly_with_cats ?? true,
        is_friendly_with_children: pet.is_friendly_with_children ?? true,
        avatar_url: pet.avatar_url || '',
      });
    } else {
      form.reset({
        name: '',
        breed: '',
        age_years: undefined,
        age_months: undefined,
        gender: undefined,
        weight_kg: undefined,
        size_category: undefined,
        personality_traits: '',
        medical_notes: '',
        vaccination_status: undefined,
        is_friendly_with_dogs: true,
        is_friendly_with_cats: true,
        is_friendly_with_children: true,
        avatar_url: '',
      });
    }
  }, [pet, form]);

  const onSubmit = async (data: PetFormData) => {
    if (!user) return;

    await handlePetSubmit(async () => {
      // 处理性格特征
      const personality_traits = data.personality_traits
        ? data.personality_traits.split(',').map(trait => trait.trim()).filter(Boolean)
        : [];

      const petData = {
        ...data,
        personality_traits: personality_traits.length > 0 ? personality_traits : undefined,
      };

      if (pet) {
        // 更新宠物
        await PetService.updatePet(pet.id, petData as UpdatePetDTO, user.id);
        toast({
          title: 'Cause Updated',
          description: `Successfully updated "${data.name}"`,
        });
      } else {
        // Create new pet
        await PetService.createPet(petData as CreatePetDTO, user.id);
        toast({
          title: 'Cause Added',
          description: `Successfully added "${data.name}"`,
        });
      }
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{pet ? 'Edit Cause Profile' : 'Add New Cause Profile'}</DialogTitle>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* 基本信息 */}
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                <FormItem>
                  <FormLabel>Cause Name *</FormLabel>
                  <FormControl>
                    <Input placeholder="Enter your cause name" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="breed"
                render={({ field }) => (
                <FormItem>
                  <FormLabel>Issue Category</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g., Climate Action, Digital Inclusion, Mental Health" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="gender"
                render={({ field }) => (
                <FormItem>
                  <FormLabel>Focus Tier</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select focus tier" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="male">Primary</SelectItem>
                      <SelectItem value="female">Supporting</SelectItem>
                      <SelectItem value="unknown">Exploratory</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="size_category"
                render={({ field }) => (
                <FormItem>
                  <FormLabel>Scope</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select scope" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="small">Local</SelectItem>
                      <SelectItem value="medium">Regional</SelectItem>
                      <SelectItem value="large">Statewide</SelectItem>
                      <SelectItem value="extra_large">National</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="age_years"
                render={({ field }) => (
                <FormItem>
                  <FormLabel>Duration (Years)</FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      placeholder="0"
                      {...field}
                      onChange={(e) => field.onChange(e.target.value ? Number(e.target.value) : undefined)}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="age_months"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Duration (Months)</FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      placeholder="0"
                      {...field}
                      onChange={(e) => field.onChange(e.target.value ? Number(e.target.value) : undefined)}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="weight_kg"
                render={({ field }) => (
                <FormItem>
                  <FormLabel>Priority Score</FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      step="0.1"
                      placeholder="e.g., 80"
                      {...field}
                      onChange={(e) => field.onChange(e.target.value ? Number(e.target.value) : undefined)}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="vaccination_status"
                render={({ field }) => (
                <FormItem>
                  <FormLabel>Verification Status</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select verification status" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="up_to_date">Verified</SelectItem>
                      <SelectItem value="partial">Partially Verified</SelectItem>
                      <SelectItem value="overdue">Needs Update</SelectItem>
                      <SelectItem value="unknown">Unknown</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
                )}
              />
            </div>

            {/* Personality Traits */}
            <FormField
              control={form.control}
              name="personality_traits"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Focus Tags</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="e.g., Policy Reform, Youth Programs, Community Safety (comma separated)"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Collaboration preferences */}
            <div className="space-y-3">
              <FormLabel>Collaboration Preferences</FormLabel>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <FormField
                  control={form.control}
                  name="is_friendly_with_dogs"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                      <FormControl>
                        <Checkbox
                          checked={field.value}
                          onCheckedChange={field.onChange}
                        />
                      </FormControl>
                      <div className="space-y-1 leading-none">
                        <FormLabel>Open to NGO Partnerships</FormLabel>
                      </div>
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="is_friendly_with_cats"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                      <FormControl>
                        <Checkbox
                          checked={field.value}
                          onCheckedChange={field.onChange}
                        />
                      </FormControl>
                      <div className="space-y-1 leading-none">
                        <FormLabel>Open to Small-Business Partnerships</FormLabel>
                      </div>
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="is_friendly_with_children"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                      <FormControl>
                        <Checkbox
                          checked={field.value}
                          onCheckedChange={field.onChange}
                        />
                      </FormControl>
                      <div className="space-y-1 leading-none">
                        <FormLabel>Family-Accessible Campaign Style</FormLabel>
                      </div>
                    </FormItem>
                  )}
                />
              </div>
            </div>

            {/* Action Notes */}
            <FormField
              control={form.control}
              name="medical_notes"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Action Notes</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="e.g., target outcomes, delivery constraints, stakeholder notes"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Avatar URL */}
            <FormField
              control={form.control}
              name="avatar_url"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Photo URL</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="https://example.com/cause-image.jpg"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="flex justify-end gap-3">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                disabled={loading}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={loading} className="btn-pet">
                {loading ? 'Saving...' : pet ? 'Update' : 'Add Cause'}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
