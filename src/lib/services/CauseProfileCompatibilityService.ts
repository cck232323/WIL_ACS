import type { CauseProfile } from "@/lib/types/entities";

/**
 * Service for checking profile compatibility with campaigns and communities
 * Helps organizers enforce participation requirements
 */
export class CauseProfileCompatibilityService {
  /**
   * Check if a profile meets the requirements for a campaign/community
   */
  static checkCompatibility(
    causeProfile: CauseProfile,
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

    // Check profile scope
    if (requirements.allowed_pet_sizes && requirements.allowed_pet_sizes.length > 0) {
      if (!causeProfile.size_category) {
        warnings.push("Profile scope is not specified in your cause profile");
      } else if (!requirements.allowed_pet_sizes.includes(causeProfile.size_category)) {
        blockers.push(
          `This campaign is prioritizing ${requirements.allowed_pet_sizes.join(", ")} scope profiles. Your current scope is ${causeProfile.size_category}.`
        );
      }
    }

    // Check verification status
    if (requirements.required_vaccination_status && requirements.required_vaccination_status !== 'not_required') {
      if (!causeProfile.vaccination_status) {
        warnings.push("Verification status is not specified in your cause profile");
      } else {
        const requiresUpToDate = requirements.required_vaccination_status === 'up_to_date';
        const causeProfileIsUpToDate = causeProfile.vaccination_status === 'up_to_date';
        
        if (requiresUpToDate && !causeProfileIsUpToDate) {
          blockers.push(
            `This campaign requires a verified profile. Your current status is: ${causeProfile.vaccination_status}`
          );
        }
      }
    }

    // Check social requirements
    if (requirements.social_requirements) {
      const social = requirements.social_requirements;

      if (social.friendly_with_dogs !== undefined && social.friendly_with_dogs) {
        if (causeProfile.is_friendly_with_dogs === false) {
          blockers.push("This campaign requires openness to cross-organisation collaboration");
        } else if (causeProfile.is_friendly_with_dogs === null) {
          warnings.push("You haven't specified cross-organisation collaboration preference");
        }
      }

      if (social.friendly_with_cats !== undefined && social.friendly_with_cats) {
        if (causeProfile.is_friendly_with_cats === false) {
          blockers.push("This campaign requires openness to small-business collaboration");
        } else if (causeProfile.is_friendly_with_cats === null) {
          warnings.push("You haven't specified small-business collaboration preference");
        }
      }

      if (social.friendly_with_children !== undefined && social.friendly_with_children) {
        if (causeProfile.is_friendly_with_children === false) {
          blockers.push("This campaign requires family-accessible participation settings");
        } else if (causeProfile.is_friendly_with_children === null) {
          warnings.push("You haven't specified family-accessible participation preference");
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
   * Get a compatibility score (0-100) for a profile
   */
  static getCompatibilityScore(
    causeProfile: CauseProfile,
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
    const result = this.checkCompatibility(causeProfile, requirements);
    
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
    causeProfile: CauseProfile,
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
    const result = this.checkCompatibility(causeProfile, requirements);

    if (result.isCompatible && result.warnings.length === 0) {
      return `✅ ${causeProfile.name} meets all participation requirements for this campaign!`;
    }

    if (!result.isCompatible) {
      return `❌ ${causeProfile.name} cannot join this campaign:\n${result.blockers.join("\n")}`;
    }

    return `⚠️ ${causeProfile.name} can join, but please note:\n${result.warnings.join("\n")}`;
  }
}
