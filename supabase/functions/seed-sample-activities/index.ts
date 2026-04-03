import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

declare const Deno: {
  env: {
    get: (key: string) => string | undefined;
  };
};

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface SampleActivity {
  title: string;
  description: string;
  date: string;
  time: string;
  location: string;
  city: string;
  state: string;
  postcode: string;
  max_participants: number | null;
  activity_type: string;
  allowed_scope_levels: string[];
  required_vaccination_status: string;
  social_requirements: {
    friendly_with_dogs?: boolean;
    friendly_with_cats?: boolean;
    friendly_with_children?: boolean;
  };
  latitude?: number;
  longitude?: number;
}

const sampleActivities: SampleActivity[] = [
  {
    title: "Community Clean-Up Day",
    description: "Volunteer-led neighborhood clean-up focused on waste reduction, recycling education, and local pride.",
    date: "2025-10-15",
    time: "15:00",
    location: "Princes Park",
    city: "Melbourne",
    state: "VIC",
    postcode: "3053",
    max_participants: 20,
    activity_type: "park",
    allowed_scope_levels: ["small", "medium", "large", "extra_large"],
    required_vaccination_status: "not_required",
    social_requirements: {
      friendly_with_dogs: true,
      friendly_with_children: true,
    },
    latitude: -37.7844,
    longitude: 144.9631
  },
  {
    title: "Mental Health Awareness Walk",
    description: "Guided community walk promoting mental health awareness, support pathways, and stigma reduction.",
    date: "2025-10-18",
    time: "09:00",
    location: "St. Kilda Beach",
    city: "Melbourne",
    state: "VIC",
    postcode: "3182",
    max_participants: 15,
    activity_type: "beach",
    allowed_scope_levels: ["small", "medium", "large", "extra_large"],
    required_vaccination_status: "not_required",
    social_requirements: {
      friendly_with_dogs: true,
      friendly_with_children: true
    },
    latitude: -37.8679,
    longitude: 144.9745
  },
  {
    title: "Local Business Networking Event",
    description: "Small business owners, social advocates, and volunteers connect to build local impact partnerships.",
    date: "2025-10-20",
    time: "11:00",
    location: "Community Hub Melbourne",
    city: "Melbourne",
    state: "VIC",
    postcode: "3000",
    max_participants: 12,
    activity_type: "cafe",
    allowed_scope_levels: ["medium", "large", "extra_large"],
    required_vaccination_status: "partial",
    social_requirements: {
      friendly_with_cats: true,
      friendly_with_dogs: true,
    },
    latitude: -37.8136,
    longitude: 144.9631
  },
  {
    title: "Environmental Sustainability Forum",
    description: "Panel discussion on local climate action, renewable initiatives, and community sustainability planning.",
    date: "2025-10-31",
    time: "17:00",
    location: "Federation Square",
    city: "Melbourne",
    state: "VIC",
    postcode: "3000",
    max_participants: null,
    activity_type: "event",
    allowed_scope_levels: ["small", "medium", "large", "extra_large"],
    required_vaccination_status: "up_to_date",
    social_requirements: {
      friendly_with_dogs: true,
      friendly_with_cats: true,
      friendly_with_children: true
    },
    latitude: -37.8180,
    longitude: 144.9685
  },
  {
    title: "Youth Empowerment Workshop",
    description: "Skill-building workshop for youth leadership, civic participation, and community advocacy project design.",
    date: "2025-11-05",
    time: "14:00",
    location: "Royal Botanic Gardens",
    city: "Melbourne",
    state: "VIC",
    postcode: "3004",
    max_participants: 10,
    activity_type: "training",
    allowed_scope_levels: ["small", "medium", "large"],
    required_vaccination_status: "partial",
    social_requirements: {
      friendly_with_children: true
    },
    latitude: -37.8304,
    longitude: 144.9796
  },
  {
    title: "Charity Fundraiser Brunch",
    description: "Fundraising brunch supporting community welfare programs and local social enterprises.",
    date: "2025-11-09",
    time: "08:30",
    location: "Flagstaff Gardens",
    city: "Melbourne",
    state: "VIC",
    postcode: "3000",
    max_participants: 25,
    activity_type: "park",
    allowed_scope_levels: ["small", "medium", "large"],
    required_vaccination_status: "not_required",
    social_requirements: {
      friendly_with_cats: true,
      friendly_with_children: true
    },
    latitude: -37.8104,
    longitude: 144.9546
  },
  {
    title: "Homelessness Awareness Campaign",
    description: "Public awareness campaign and service referrals focused on housing insecurity and support access.",
    date: "2025-11-12",
    time: "12:00",
    location: "Carlton Gardens",
    city: "Melbourne",
    state: "VIC",
    postcode: "3053",
    max_participants: null,
    activity_type: "event",
    allowed_scope_levels: ["small", "medium", "large", "extra_large"],
    required_vaccination_status: "not_required",
    social_requirements: {
      friendly_with_dogs: true,
      friendly_with_cats: true
    },
    latitude: -37.8047,
    longitude: 144.9717
  },
  {
    title: "Digital Literacy Workshop",
    description: "Hands-on digital skills workshop for community members and small business owners.",
    date: "2025-11-16",
    time: "10:00",
    location: "Burnley Oval",
    city: "Melbourne",
    state: "VIC",
    postcode: "3121",
    max_participants: 18,
    activity_type: "training",
    allowed_scope_levels: ["medium", "large"],
    required_vaccination_status: "partial",
    social_requirements: {
      friendly_with_cats: true
    },
    latitude: -37.8289,
    longitude: 145.0156
  },
  {
    title: "Cultural Diversity Celebration",
    description: "Inclusive cultural event celebrating diverse communities through food, arts, and storytelling.",
    date: "2025-11-22",
    time: "13:00",
    location: "Treasury Gardens",
    city: "Melbourne",
    state: "VIC",
    postcode: "3002",
    max_participants: 30,
    activity_type: "event",
    allowed_scope_levels: ["small", "medium", "large", "extra_large"],
    required_vaccination_status: "not_required",
    social_requirements: {
      friendly_with_dogs: true,
      friendly_with_cats: true,
      friendly_with_children: true
    },
    latitude: -37.8145,
    longitude: 144.9737
  },
  {
    title: "Senior Community Support Drive",
    description: "Community outreach drive coordinating volunteers, resources, and services for older residents.",
    date: "2025-11-29",
    time: "16:00",
    location: "Edinburgh Gardens",
    city: "Melbourne",
    state: "VIC",
    postcode: "3065",
    max_participants: 12,
    activity_type: "park",
    allowed_scope_levels: ["medium", "large", "extra_large"],
    required_vaccination_status: "not_required",
    social_requirements: {
      friendly_with_children: true
    },
    latitude: -37.7837,
    longitude: 144.9873
  }
];

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      {
        global: {
          headers: { Authorization: req.headers.get('Authorization')! },
        },
      }
    );

    // Get the authenticated user
    const {
      data: { user },
      error: userError,
    } = await supabaseClient.auth.getUser();

    if (userError || !user) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized. Please log in first.' }),
        {
          status: 401,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    console.log(`Creating sample activities for user: ${user.id}`);

    // Prepare activities for insertion
    const activitiesToInsert = sampleActivities.map(activity => {
      const dateTime = `${activity.date}T${activity.time}:00+10:00`; // Melbourne timezone
      
      return {
        creator_id: user.id,
        title: activity.title,
        description: activity.description,
        activity_date: dateTime,
        location: activity.location,
        city: activity.city,
        state: activity.state,
        postcode: activity.postcode,
        max_participants: activity.max_participants,
        activity_type: activity.activity_type,
        // Keep legacy DB column name for compatibility
        allowed_pet_sizes: activity.allowed_scope_levels,
        required_vaccination_status: activity.required_vaccination_status,
        social_requirements: activity.social_requirements,
        latitude: activity.latitude,
        longitude: activity.longitude,
      };
    });

    // Insert all activities
    const { data, error } = await supabaseClient
      .from('activities')
      .insert(activitiesToInsert)
      .select();

    if (error) {
      console.error('Error inserting activities:', error);
      return new Response(
        JSON.stringify({ error: error.message }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    console.log(`Successfully created ${data.length} sample activities`);

    return new Response(
      JSON.stringify({
        success: true,
        message: `Successfully created ${data.length} sample activities`,
        activities: data,
      }),
      {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  } catch (error) {
    console.error('Unexpected error:', error);
    return new Response(
      JSON.stringify({ error: (error as Error).message }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});
