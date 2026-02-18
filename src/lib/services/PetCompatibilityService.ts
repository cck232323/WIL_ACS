import type { Pet } from "@/lib/types/entities";

/**
 * Service for checking pet compatibility with activities and groups
 * Helps organizers enforce safety requirements
 */
export class PetCompatibilityService {
  /**
   * Check if a pet meets the requirements for an activity/group
   */
  static checkCompatibility(
    pet: Pet,
    requirements: {
      allowed_pet_sizes?: string[] | null;
      required_vaccination_status?: string | null;
      pet_type_restrictions?: string[] | null;
      social_requirements?: {
        friendly_with_dogs?: boolean;
        friendly_with_cats?: boolean;
        friendly_with_children?: boolean;
      } | null;
    }
  ): {
    isCompatible: boolean;
    warnings: string[];
    blockers: string[];
  } {
    const warnings: string[] = [];
    const blockers: string[] = [];

    // Check pet size
    if (requirements.allowed_pet_sizes && requirements.allowed_pet_sizes.length > 0) {
      if (!pet.size_category) {
        warnings.push("Pet size is not specified in your profile");
      } else if (!requirements.allowed_pet_sizes.includes(pet.size_category)) {
        blockers.push(
          `This activity only allows ${requirements.allowed_pet_sizes.join(", ")} pets. Your pet is ${pet.size_category}.`
        );
      }
    }

    // Check vaccination status
    if (requirements.required_vaccination_status && requirements.required_vaccination_status !== 'not_required') {
      if (!pet.vaccination_status) {
        warnings.push("Pet vaccination status is not specified in your profile");
      } else {
        const requiresUpToDate = requirements.required_vaccination_status === 'up_to_date';
        const petIsUpToDate = pet.vaccination_status === 'up_to_date';
        
        if (requiresUpToDate && !petIsUpToDate) {
          blockers.push(
            `This activity requires pets to have up-to-date vaccinations. Your pet's status is: ${pet.vaccination_status}`
          );
        }
      }
    }

    // Check social requirements
    if (requirements.social_requirements) {
      const social = requirements.social_requirements;

      if (social.friendly_with_dogs !== undefined && social.friendly_with_dogs) {
        if (pet.is_friendly_with_dogs === false) {
          blockers.push("This activity requires pets to be friendly with other dogs");
        } else if (pet.is_friendly_with_dogs === null) {
          warnings.push("You haven't specified if your pet is friendly with other dogs");
        }
      }

      if (social.friendly_with_cats !== undefined && social.friendly_with_cats) {
        if (pet.is_friendly_with_cats === false) {
          blockers.push("This activity requires pets to be friendly with cats");
        } else if (pet.is_friendly_with_cats === null) {
          warnings.push("You haven't specified if your pet is friendly with cats");
        }
      }

      if (social.friendly_with_children !== undefined && social.friendly_with_children) {
        if (pet.is_friendly_with_children === false) {
          blockers.push("This activity requires pets to be friendly with children");
        } else if (pet.is_friendly_with_children === null) {
          warnings.push("You haven't specified if your pet is friendly with children");
        }
      }
    }

    return {
      isCompatible: blockers.length === 0,
      warnings,
      blockers,
    };
  }

  /**
   * Get a compatibility score (0-100) for a pet
   */
  static getCompatibilityScore(
    pet: Pet,
    requirements: {
      allowed_pet_sizes?: string[] | null;
      required_vaccination_status?: string | null;
      social_requirements?: {
        friendly_with_dogs?: boolean;
        friendly_with_cats?: boolean;
        friendly_with_children?: boolean;
      } | null;
    }
  ): number {
    const result = this.checkCompatibility(pet, requirements);
    
    if (!result.isCompatible) return 0;
    
    // Start with 100 and deduct points for warnings
    let score = 100;
    score -= result.warnings.length * 15;
    
    return Math.max(0, score);
  }

  /**
   * Generate a user-friendly message about compatibility
   */
  static getCompatibilityMessage(
    pet: Pet,
    requirements: {
      allowed_pet_sizes?: string[] | null;
      required_vaccination_status?: string | null;
      pet_type_restrictions?: string[] | null;
      social_requirements?: {
        friendly_with_dogs?: boolean;
        friendly_with_cats?: boolean;
        friendly_with_children?: boolean;
      } | null;
    }
  ): string {
    const result = this.checkCompatibility(pet, requirements);

    if (result.isCompatible && result.warnings.length === 0) {
      return `✅ ${pet.name} meets all requirements for this activity!`;
    }

    if (!result.isCompatible) {
      return `❌ ${pet.name} cannot join this activity:\n${result.blockers.join("\n")}`;
    }

    return `⚠️ ${pet.name} can join, but please note:\n${result.warnings.join("\n")}`;
  }
}
