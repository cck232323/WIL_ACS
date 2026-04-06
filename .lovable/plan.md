
# AwareNet Product Upgrade Plan

Based on the uploaded Business IA document, here are the changes needed, grouped by priority:

## Phase 1: Core Pages & Navigation (implement now)
1. **Public Business List page** (`/businesses`) - Browse verified/active business profiles
2. **Public Business Detail page** (`/businesses/:id`) - Individual business page with description, contact, campaigns
3. **Authenticated Community Home** - When logged in, homepage shows community feed, followed causes, recommended campaigns instead of public landing
4. **Navigation update** - Add "Businesses" link for all users

## Phase 2: Business Logic Adjustments
5. **Merchant onboarding simplification** - New merchants: `status = 'active'`, `verification_status = 'unverified'` (self-serve, no blocking review for basic profiles)
6. **Campaign publishing rules** - Free campaigns publish immediately; paid/featured campaigns require verified merchant
7. **Admin dashboard refinement** - Focus on verification requests (not blocking all merchants), flagged campaigns, reported content

## Phase 3: Retention Features (later)
8. **Member Feed** - Activity stream for authenticated users
9. **Suggested People / Matching**
10. **Community memberships (premium)**

### What will NOT be changed:
- Existing Stage 2 campaign flow (public homepage campaign-led)
- Existing auth system (roles are already platform-assigned)
- Existing community/group features
- Existing comment/discussion system

### Implementation approach:
- Phase 1 first (4 tasks), Phase 2 next (3 tasks)
- Phase 3 deferred to future iteration
