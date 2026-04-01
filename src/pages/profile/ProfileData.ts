import { useEffect, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { UserService } from "@/lib/services/UserService";
import { MerchantService } from "@/lib/services/MerchantService";
import { useToast } from "@/hooks/use-toast";
import { useNavigate } from "react-router-dom";

interface Profile {
  id: string;
  username: string | null;
  display_name: string | null;
  avatar_url: string | null;
  bio: string | null;
  created_at: string;
  updated_at: string;
}

interface Activity {
  id: string;
  title: string;
  description: string | null;
  activity_date: string;
  location: string;
  max_participants: number | null;
  creator_id: string;
  image_url: string | null;
  created_at: string;
  updated_at: string;
}

interface Registration {
  id: string;
  user_id: string;
  activity_id: string;
  owner_name: string;
  phone: string | null;
  emergency_contact: string | null;
  special_notes: string | null;
  created_at: string;
  activities?: {
    title: string;
    activity_date: string;
    location: string;
  };
}

interface GroupRegistration {
  id: string;
  group_id: string;
  user_id: string;
  role: string;
  joined_at: string;
  groups?: {
    name: string;
    group_type: string;
    city: string | null;
    state: string | null;
    max_members: number | null;
  };
}

interface Group {
  id: string;
  name: string;
  description: string | null;
  group_type: string;
  is_public: boolean;
  max_members: number | null;
  creator_id: string;
  city: string | null;
  state: string | null;
  created_at: string;
}

interface Merchant {
  id: string;
  name: string;
  description: string | null;
  owner_id: string;
  verification_status: 'unverified' | 'verified' | 'rejected';
  status: 'active' | 'pending' | 'suspended';
  contact_email: string | null;
  contact_phone: string | null;
  address: string | null;
  website_url: string | null;
  logo_url: string | null;
  created_at: string;
  updated_at: string;
}

export const useProfileData = () => {
  const { user, signOut } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [profile, setProfile] = useState<Profile | null>(null);
  const [userActivities, setUserActivities] = useState<Activity[]>([]);
  const [userGroups, setUserGroups] = useState<Group[]>([]);
  const [userMerchants, setUserMerchants] = useState<Merchant[]>([]);
  const [userGroupRegistrations, setUserGroupRegistrations] = useState<GroupRegistration[]>([]);
  const [userRegistrations, setUserRegistrations] = useState<Registration[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingProfile, setEditingProfile] = useState(false);
  const [creatingActivity, setCreatingActivity] = useState(false);
  const [creatingGroup, setCreatingGroup] = useState(false);
  const [creatingMerchant, setCreatingMerchant] = useState(false);

  const [profileForm, setProfileForm] = useState({
    display_name: "",
    username: "",
    bio: "",
    avatar_url: "",
  });

  const [merchantForm, setMerchantForm] = useState({
    name: "",
    description: "",
    contact_email: "",
    contact_phone: "",
    address: "",
    website_url: "",
  });

  const [activityForm, setActivityForm] = useState({
    title: "",
    description: "",
    activity_date: "",
    location: "",
    max_participants: "",
    merchant_id: "",
    price_dollars: "",
    allowed_pet_sizes: [] as string[],
    required_vaccination_status: "not_required",
    social_requirements: {
      friendly_with_dogs: false as boolean | undefined,
      friendly_with_cats: false as boolean | undefined,
      friendly_with_children: false as boolean | undefined,
    },
    images: [] as string[],
  });

  useEffect(() => {
    if (user) {
      fetchUserData();
    }
  }, [user]);

  const fetchUserData = async () => {
    if (!user) return;
    setLoading(true);

    let ownerId = user.id;

    try {
      // 获取用户资料，如果不存在则自动创建
      const profileData = await UserService.getCurrentUserProfile();

      if (!profileData) {
        toast({
          title: "加载失败",
          description: "无法加载个人资料",
          variant: "destructive",
        });
        return;
      }

      setProfile(profileData);
      setProfileForm({
        display_name: profileData.display_name || "",
        username: profileData.username || "",
        bio: profileData.bio || "",
        avatar_url: profileData.avatar_url || "",
      });
      ownerId = profileData.id || user.id;
    } catch (error: any) {
      console.error('Error fetching profile:', error);
      toast({
        title: "加载失败",
        description: error.message || "加载个人资料时出现错误，请刷新页面重试",
        variant: "destructive",
      });
      setLoading(false);
      return;
    }

    let fetchedActivities: Activity[] = [];
    let fetchedGroups: Group[] = [];

    try {
      // 获取用户创建的活动
      const { data: activitiesData, error: activitiesError } = await supabase
        .from('activities')
        .select('*')
        .in('creator_id', [ownerId, user.id])
        .order('created_at', { ascending: false });

      if (activitiesError) throw activitiesError;
      fetchedActivities = activitiesData || [];
      setUserActivities(fetchedActivities);
    } catch (error: any) {
      console.warn('Error fetching user activities:', error);
      setUserActivities([]);
    }

    try {
      // 获取用户创建的群组
      const { data: groupsData, error: groupsError } = await supabase
        .from('groups')
        .select('*')
        .in('creator_id', [ownerId, user.id])
        .order('created_at', { ascending: false });

      if (groupsError) throw groupsError;
      fetchedGroups = groupsData || [];
      setUserGroups(fetchedGroups);
    } catch (error: any) {
      console.warn('Error fetching user groups:', error);
      setUserGroups([]);
    }

    try {
      const merchantsData = await MerchantService.getUserMerchants(ownerId);
      setUserMerchants(merchantsData || []);
    } catch (merchantError) {
      console.warn('Merchant fetch failed:', merchantError);
      setUserMerchants([]);
    }

    try {
      // 获取用户加入的群组
      const { data: groupRegistrationsData, error: groupRegistrationsError } = await supabase
        .from('group_members')
        .select(`
          *,
          groups:group_id (name, group_type, city, state, max_members)
        `)
        .in('user_id', [ownerId, user.id])
        .order('joined_at', { ascending: false });

      if (groupRegistrationsError) throw groupRegistrationsError;
      // Filter out groups where user is the creator (those show in "My Communities")
      const createdGroupIds = new Set(fetchedGroups.map((g: Group) => g.id));
      const filteredGroupRegistrations = (groupRegistrationsData || []).filter(
        (membership: any) => !createdGroupIds.has(membership.group_id)
      );
      setUserGroupRegistrations(filteredGroupRegistrations);
    } catch (error: any) {
      console.warn('Error fetching group memberships:', error);
      setUserGroupRegistrations([]);
    }

    try {
      // 获取用户报名的活动
      const { data: registrationsData, error: registrationsError } = await supabase
        .from('registrations')
        .select(`
          *,
          activities!activity_id (title, activity_date, location)
        `)
        .in('user_id', [ownerId, user.id])
        .order('created_at', { ascending: false });

      if (registrationsError) throw registrationsError;
      // Filter out activities where user is the creator (those show in "My Campaigns")
      const createdActivityIds = new Set(fetchedActivities.map((a: Activity) => a.id));
      const filteredRegistrations = (registrationsData || []).filter(
        (reg: any) => !createdActivityIds.has(reg.activity_id)
      );
      setUserRegistrations(filteredRegistrations);
    } catch (error: any) {
      console.warn('Error fetching registrations:', error);
      setUserRegistrations([]);
    } finally {
      setLoading(false);
    }
  };

  const handleProfileUpdate = async () => {
    if (!user) return;

    try {
      const { error } = await supabase
        .from('profiles')
        .update({
          display_name: profileForm.display_name || null,
          username: profileForm.username || null,
          bio: profileForm.bio || null,
          avatar_url: profileForm.avatar_url || null,
        })
        .eq('id', user.id);

      if (error) throw error;
      
      toast({
        title: "Success",
        description: "Profile updated successfully!",
      });
      
      setEditingProfile(false);
      fetchUserData();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to update profile",
        variant: "destructive",
      });
    }
  };

  const handleCreateMerchant = async () => {
    if (!user) return;

    if (!merchantForm.name.trim()) {
      toast({
        title: "Validation Error",
        description: "Merchant name is required",
        variant: "destructive",
      });
      return;
    }

    try {
      await MerchantService.createMerchant({
        name: merchantForm.name.trim(),
        description: merchantForm.description || undefined,
        contact_email: merchantForm.contact_email || undefined,
        contact_phone: merchantForm.contact_phone || undefined,
        address: merchantForm.address || undefined,
        website_url: merchantForm.website_url || undefined,
      }, user.id);

      toast({
        title: "Success",
        description: "Merchant profile created! It will be visible after admin review.",
      });

      setMerchantForm({
        name: "",
        description: "",
        contact_email: "",
        contact_phone: "",
        address: "",
        website_url: "",
      });
      setCreatingMerchant(false);
      fetchUserData();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to create merchant profile",
        variant: "destructive",
      });
    }
  };

  const handleCreateActivity = async () => {
    if (!user) return;

    if (!activityForm.title || !activityForm.activity_date || !activityForm.location) {
      toast({
        title: "Validation Error",
        description: "Campaign title, date, and location are required",
        variant: "destructive",
      });
      return;
    }

    // Check if activity date is in the future
    const activityDate = new Date(activityForm.activity_date);
    if (activityDate <= new Date()) {
      toast({
        title: "Validation Error",
        description: "Campaign date must be in the future",
        variant: "destructive",
      });
      return;
    }

    const priceValue = activityForm.price_dollars.trim();
    const priceCents = priceValue ? Math.round(Number(priceValue) * 100) : 0;
    if (Number.isNaN(priceCents) || priceCents < 0) {
      toast({
        title: "Validation Error",
        description: "Price must be a valid non-negative number",
        variant: "destructive",
      });
      return;
    }

    if (priceCents > 0 && !activityForm.merchant_id) {
      toast({
        title: "Merchant Required",
        description: "Paid campaigns must be published under a merchant",
        variant: "destructive",
      });
      return;
    }

    try {
      const creatorId = profile?.id || user.id;

      if (!profile) {
        // Ensure a profile row exists for this user (to satisfy FK profiles(id))
        const { data: existingProfile, error: existingErr } = await supabase
          .from('profiles')
          .select('id')
          .eq('id', user.id)
          .maybeSingle();
        if (existingErr) throw existingErr;

        if (!existingProfile) {
          const fallbackName = (user.user_metadata as any)?.display_name || user.email?.split('@')[0] || 'New User';
          const { error: insertProfileErr } = await supabase
            .from('profiles')
            .insert({
              id: user.id,
              display_name: fallbackName,
              username: fallbackName?.toString().toLowerCase().replace(/[^a-z0-9_]/g, '') || null,
            });
          if (insertProfileErr) throw insertProfileErr;
        }
      }

      const { data: newActivity, error } = await supabase
        .from('activities')
        .insert({
          title: activityForm.title,
          description: activityForm.description || null,
          activity_date: activityForm.activity_date,
          location: activityForm.location,
          max_participants: activityForm.max_participants ? parseInt(activityForm.max_participants) : null,
          creator_id: creatorId,
          merchant_id: activityForm.merchant_id || null,
          price_cents: priceCents,
          currency: 'AUD',
          review_status: 'pending',
          allowed_pet_sizes: activityForm.allowed_pet_sizes.length > 0 ? activityForm.allowed_pet_sizes : null,
          required_vaccination_status: activityForm.required_vaccination_status !== 'not_required' ? activityForm.required_vaccination_status : null,
          social_requirements: (activityForm.social_requirements.friendly_with_dogs || 
                               activityForm.social_requirements.friendly_with_cats || 
                               activityForm.social_requirements.friendly_with_children) 
            ? activityForm.social_requirements 
            : null,
          image_url: activityForm.images.length > 0 ? activityForm.images[0] : null,
        })
        .select('id')
        .single();

      if (error) throw error;

      // Auto-register the creator for their own campaign
      if (newActivity) {
        const displayName = profile?.display_name || user.email?.split('@')[0] || 'Creator';
        await supabase
          .from('registrations')
          .insert({
            activity_id: newActivity.id,
            user_id: creatorId,
            owner_name: displayName,
          });
      }

      toast({
        title: "Success",
        description: "Campaign created! It will be visible after admin review.",
      });

      setCreatingActivity(false);
      setActivityForm({
        title: "",
        description: "",
        activity_date: "",
        location: "",
        max_participants: "",
        merchant_id: "",
        price_dollars: "",
        allowed_pet_sizes: [],
        required_vaccination_status: "not_required",
        social_requirements: {
          friendly_with_dogs: false as boolean | undefined,
          friendly_with_cats: false as boolean | undefined,
          friendly_with_children: false as boolean | undefined,
        },
        images: [],
      });
      fetchUserData();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to create campaign",
        variant: "destructive",
      });
    }
  };

  const handleDeleteActivity = async (activityId: string) => {
    if (!user || !confirm('Are you sure you want to delete this campaign?')) return;

    try {
      const { error } = await supabase
        .from('activities')
        .delete()
        .eq('id', activityId)
        .eq('creator_id', user.id); // Extra security check

      if (error) throw error;
      
      toast({
        title: "Success",
        description: "Campaign deleted successfully!",
      });
      
      fetchUserData();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to delete campaign",
        variant: "destructive",
      });
    }
  };

  const handleDeleteGroup = async (groupId: string) => {
    if (!user || !confirm('Are you sure you want to delete this community?')) return;

    try {
      const { error } = await supabase
        .from('groups')
        .delete()
        .eq('id', groupId)
        .eq('creator_id', user.id);

      if (error) throw error;

      toast({
        title: "Success",
        description: "Community deleted successfully!",
      });

      fetchUserData();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to delete community",
        variant: "destructive",
      });
    }
  };

  const handleCancelRegistration = async (activityId: string) => {
    if (!user || !confirm('Are you sure you want to cancel this registration? You can then join other campaigns.')) return;

    try {
      const { error } = await supabase
        .from('registrations')
        .delete()
        .eq('activity_id', activityId)
        .eq('user_id', user.id);

      if (error) throw error;
      
      toast({
        title: "Success", 
        description: "Registration cancelled successfully! You can now join other campaigns.",
      });
      
      fetchUserData();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to cancel registration",
        variant: "destructive",
      });
    }
  };

  const handleLeaveGroup = async (groupId: string) => {
    if (!user || !confirm('Are you sure you want to leave this community?')) return;

    try {
      const { error } = await supabase
        .from('group_members')
        .delete()
        .eq('group_id', groupId)
        .eq('user_id', user.id);

      if (error) throw error;

      toast({
        title: "Success",
        description: "You have left the community successfully!",
      });

      fetchUserData();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to leave community",
        variant: "destructive",
      });
    }
  };

  const handleSignOut = async () => {
    await signOut();
    navigate('/');
  };

  return {
    profile,
    userActivities,
    userGroups,
    userMerchants,
    userGroupRegistrations,
    userRegistrations,
    loading,
    editingProfile,
    setEditingProfile,
    creatingActivity,
    setCreatingActivity,
    creatingGroup,
    setCreatingGroup,
    creatingMerchant,
    setCreatingMerchant,
    profileForm,
    setProfileForm,
    merchantForm,
    setMerchantForm,
    activityForm,
    setActivityForm,
    fetchUserData,
    handleProfileUpdate,
    handleCreateMerchant,
    handleCreateActivity,
    handleDeleteActivity,
    handleDeleteGroup,
    handleCancelRegistration,
    handleLeaveGroup,
    handleSignOut,
    navigate,
  };
};
