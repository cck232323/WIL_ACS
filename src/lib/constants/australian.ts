// Australian States and Territories
export const AUSTRALIAN_STATES = [
  { value: 'NSW', label: 'New South Wales' },
  { value: 'VIC', label: 'Victoria' },
  { value: 'QLD', label: 'Queensland' },
  { value: 'WA', label: 'Western Australia' },
  { value: 'SA', label: 'South Australia' },
  { value: 'TAS', label: 'Tasmania' },
  { value: 'ACT', label: 'Australian Capital Territory' },
  { value: 'NT', label: 'Northern Territory' },
] as const;

// Major Australian Cities
export const AUSTRALIAN_CITIES = [
  // NSW
  { value: 'Sydney', label: 'Sydney', state: 'NSW' },
  { value: 'Newcastle', label: 'Newcastle', state: 'NSW' },
  { value: 'Wollongong', label: 'Wollongong', state: 'NSW' },
  
  // VIC
  { value: 'Melbourne', label: 'Melbourne', state: 'VIC' },
  { value: 'Geelong', label: 'Geelong', state: 'VIC' },
  { value: 'Ballarat', label: 'Ballarat', state: 'VIC' },
  
  // QLD
  { value: 'Brisbane', label: 'Brisbane', state: 'QLD' },
  { value: 'Gold Coast', label: 'Gold Coast', state: 'QLD' },
  { value: 'Sunshine Coast', label: 'Sunshine Coast', state: 'QLD' },
  { value: 'Townsville', label: 'Townsville', state: 'QLD' },
  { value: 'Cairns', label: 'Cairns', state: 'QLD' },
  
  // WA
  { value: 'Perth', label: 'Perth', state: 'WA' },
  { value: 'Fremantle', label: 'Fremantle', state: 'WA' },
  
  // SA
  { value: 'Adelaide', label: 'Adelaide', state: 'SA' },
  
  // TAS
  { value: 'Hobart', label: 'Hobart', state: 'TAS' },
  { value: 'Launceston', label: 'Launceston', state: 'TAS' },
  
  // ACT
  { value: 'Canberra', label: 'Canberra', state: 'ACT' },
  
  // NT
  { value: 'Darwin', label: 'Darwin', state: 'NT' },
] as const;

// Activity Types
export const ACTIVITY_TYPES = [
  { value: 'dog_park', label: '📣 Community Rally', description: 'Public awareness rally or grassroots mobilisation' },
  { value: 'beach', label: '🌊 Coastal Clean-Up', description: 'Beach and waterway restoration action' },
  { value: 'park', label: '🌳 Public Park Outreach', description: 'Open-air outreach, stalls, or local awareness sessions' },
  { value: 'trail', label: '🚶 Street Canvassing', description: 'Neighbourhood walk, canvassing, or advocacy route' },
  { value: 'cafe', label: '☕ Small Business Meetup', description: 'Networking with local business owners and partners' },
  { value: 'indoor', label: '🏛️ Town Hall Session', description: 'Indoor forum, workshop, or policy briefing' },
  { value: 'event', label: '🎉 Signature Campaign Event', description: 'Major social impact event or public program' },
  { value: 'other', label: '📍 Other Initiative', description: 'Other social campaign activity' },
] as const;

// Group Types
export const GROUP_TYPES = [
  { value: 'breed', label: '🎯 Issue Focused', description: 'Communities dedicated to a specific social issue' },
  { value: 'activity', label: '🛠️ Action Focused', description: 'Groups organised around campaign methods and activities' },
  { value: 'location', label: '📍 Location Based', description: 'Local communities by city, suburb, or region' },
  { value: 'general', label: '👥 General Advocacy', description: 'Broad communities for civic engagement and awareness' },
] as const;
