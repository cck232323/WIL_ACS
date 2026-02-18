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
  allowed_pet_sizes: string[];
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
    title: "Puppy Playdate in the Park",
    description: "A relaxed afternoon where puppies can run, play, and socialize in a safe fenced area.",
    date: "2025-10-15",
    time: "15:00",
    location: "Princes Park",
    city: "Melbourne",
    state: "VIC",
    postcode: "3053",
    max_participants: 20,
    activity_type: "park",
    allowed_pet_sizes: ["small", "medium"],
    required_vaccination_status: "required",
    social_requirements: {
      friendly_with_dogs: true
    },
    latitude: -37.7844,
    longitude: 144.9631
  },
  {
    title: "Dog-Friendly Beach Walk",
    description: "Group walk along the pet-friendly St. Kilda beach. Bring water and sunscreen!",
    date: "2025-10-18",
    time: "09:00",
    location: "St. Kilda Beach",
    city: "Melbourne",
    state: "VIC",
    postcode: "3182",
    max_participants: 15,
    activity_type: "beach",
    allowed_pet_sizes: ["small", "medium", "large", "extra_large"],
    required_vaccination_status: "required",
    social_requirements: {
      friendly_with_children: true
    },
    latitude: -37.8679,
    longitude: 144.9745
  },
  {
    title: "Cat Social & Coffee Meetup",
    description: "Bring your leashed or carrier-trained cats to mingle while owners enjoy coffee.",
    date: "2025-10-20",
    time: "11:00",
    location: "Cat Cafe Melbourne",
    city: "Melbourne",
    state: "VIC",
    postcode: "3000",
    max_participants: 12,
    activity_type: "cafe",
    allowed_pet_sizes: ["small", "medium"],
    required_vaccination_status: "required",
    social_requirements: {
      friendly_with_cats: true
    },
    latitude: -37.8136,
    longitude: 144.9631
  },
  {
    title: "Halloween Pet Costume Parade",
    description: "Dress up your pets for a fun community costume walk and photo contest.",
    date: "2025-10-31",
    time: "17:00",
    location: "Federation Square",
    city: "Melbourne",
    state: "VIC",
    postcode: "3000",
    max_participants: null,
    activity_type: "event",
    allowed_pet_sizes: ["small", "medium", "large", "extra_large"],
    required_vaccination_status: "required",
    social_requirements: {
      friendly_with_children: true
    },
    latitude: -37.8180,
    longitude: 144.9685
  },
  {
    title: "Obedience Training Workshop",
    description: "A beginner-friendly session led by a professional trainer to improve leash manners and commands.",
    date: "2025-11-05",
    time: "14:00",
    location: "Royal Botanic Gardens",
    city: "Melbourne",
    state: "VIC",
    postcode: "3004",
    max_participants: 10,
    activity_type: "training",
    allowed_pet_sizes: ["medium", "large", "extra_large"],
    required_vaccination_status: "required",
    social_requirements: {
      friendly_with_dogs: true
    },
    latitude: -37.8304,
    longitude: 144.9796
  },
  {
    title: "Sunday Morning Dog Yoga",
    description: "Outdoor yoga session where pets can relax alongside owners.",
    date: "2025-11-09",
    time: "08:30",
    location: "Flagstaff Gardens",
    city: "Melbourne",
    state: "VIC",
    postcode: "3000",
    max_participants: 25,
    activity_type: "park",
    allowed_pet_sizes: ["small", "medium", "large"],
    required_vaccination_status: "required",
    social_requirements: {
      friendly_with_children: true
    },
    latitude: -37.8104,
    longitude: 144.9546
  },
  {
    title: "Pet Adoption Awareness Picnic",
    description: "Meet adoptable pets from local shelters and enjoy a picnic with fellow animal lovers.",
    date: "2025-11-12",
    time: "12:00",
    location: "Carlton Gardens",
    city: "Melbourne",
    state: "VIC",
    postcode: "3053",
    max_participants: null,
    activity_type: "event",
    allowed_pet_sizes: ["small", "medium", "large", "extra_large"],
    required_vaccination_status: "not_required",
    social_requirements: {
      friendly_with_dogs: true,
      friendly_with_cats: true
    },
    latitude: -37.8047,
    longitude: 144.9717
  },
  {
    title: "Agility Course Fun Day",
    description: "Bring your dogs to try out tunnels, jumps, and weave poles in a safe agility setup.",
    date: "2025-11-16",
    time: "10:00",
    location: "Burnley Oval",
    city: "Melbourne",
    state: "VIC",
    postcode: "3121",
    max_participants: 18,
    activity_type: "training",
    allowed_pet_sizes: ["medium", "large"],
    required_vaccination_status: "required",
    social_requirements: {
      friendly_with_dogs: true
    },
    latitude: -37.8289,
    longitude: 145.0156
  },
  {
    title: "Pet Photography Day",
    description: "Professional photographer offering free portraits of pets and owners.",
    date: "2025-11-22",
    time: "13:00",
    location: "Treasury Gardens",
    city: "Melbourne",
    state: "VIC",
    postcode: "3002",
    max_participants: 30,
    activity_type: "event",
    allowed_pet_sizes: ["small", "medium", "large", "extra_large"],
    required_vaccination_status: "required",
    social_requirements: {
      friendly_with_children: true
    },
    latitude: -37.8145,
    longitude: 144.9737
  },
  {
    title: "Senior Dogs Meetup",
    description: "A calm meetup for older dogs and their owners to share experiences and tips.",
    date: "2025-11-29",
    time: "16:00",
    location: "Edinburgh Gardens",
    city: "Melbourne",
    state: "VIC",
    postcode: "3065",
    max_participants: 12,
    activity_type: "park",
    allowed_pet_sizes: ["medium", "large", "extra_large"],
    required_vaccination_status: "required",
    social_requirements: {
      friendly_with_dogs: true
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
        allowed_pet_sizes: activity.allowed_pet_sizes,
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
      JSON.stringify({ error: error.message }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});
