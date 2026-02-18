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
  name: z.string().min(1, 'Please enter pet name'),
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
          title: 'Pet Updated',
          description: `Successfully updated "${data.name}"`,
        });
      } else {
        // Create new pet
        await PetService.createPet(petData as CreatePetDTO, user.id);
        toast({
          title: 'Pet Added',
          description: `Successfully added "${data.name}"`,
        });
      }
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{pet ? 'Edit Pet Information' : 'Add New Pet'}</DialogTitle>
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
                  <FormLabel>Pet Name *</FormLabel>
                  <FormControl>
                    <Input placeholder="Enter your pet's name" {...field} />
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
                  <FormLabel>Breed</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g., Golden Retriever, Persian Cat" {...field} />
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
                  <FormLabel>Gender</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select gender" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="male">Male</SelectItem>
                      <SelectItem value="female">Female</SelectItem>
                      <SelectItem value="unknown">Unknown</SelectItem>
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
                  <FormLabel>Size</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select size" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="small">Small</SelectItem>
                      <SelectItem value="medium">Medium</SelectItem>
                      <SelectItem value="large">Large</SelectItem>
                      <SelectItem value="extra_large">Extra Large</SelectItem>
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
                  <FormLabel>Age (Years)</FormLabel>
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
                  <FormLabel>Age (Months)</FormLabel>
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
                  <FormLabel>Weight (kg)</FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      step="0.1"
                      placeholder="0.0"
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
                  <FormLabel>Vaccination Status</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select vaccination status" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="up_to_date">Up to Date</SelectItem>
                      <SelectItem value="partial">Partial</SelectItem>
                      <SelectItem value="overdue">Overdue</SelectItem>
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
                  <FormLabel>Personality Traits</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="e.g., Playful, Gentle, Smart (comma separated)"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Friendliness */}
            <div className="space-y-3">
              <FormLabel>Friendliness</FormLabel>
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
                        <FormLabel>Friendly with Dogs</FormLabel>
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
                        <FormLabel>Friendly with Cats</FormLabel>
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
                        <FormLabel>Friendly with Children</FormLabel>
                      </div>
                    </FormItem>
                  )}
                />
              </div>
            </div>

            {/* Medical Notes */}
            <FormField
              control={form.control}
              name="medical_notes"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Medical Notes</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="e.g., Allergies, chronic conditions, special care requirements"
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
                      placeholder="https://example.com/pet-photo.jpg"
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
                {loading ? 'Saving...' : pet ? 'Update' : 'Add Pet'}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}