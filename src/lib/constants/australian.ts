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
  { value: 'dog_park', label: '🐕 Dog Park', description: 'Off-leash dog park meetup' },
  { value: 'beach', label: '🏖️ Beach Walk', description: 'Beach activities and swimming' },
  { value: 'park', label: '🌳 Park Walk', description: 'General park walk or picnic' },
  { value: 'trail', label: '🥾 Bush Trail', description: 'Hiking or bush walking' },
  { value: 'cafe', label: '☕ Pet-Friendly Cafe', description: 'Social meetup at cafe' },
  { value: 'indoor', label: '🏠 Indoor Activity', description: 'Indoor pet-friendly venue' },
  { value: 'event', label: '🎉 Special Event', description: 'Pet shows, festivals, competitions' },
  { value: 'other', label: '📍 Other', description: 'Other pet activities' },
] as const;

// Group Types
export const GROUP_TYPES = [
  { value: 'breed', label: '🐶 Breed Specific', description: 'Groups for specific dog breeds' },
  { value: 'activity', label: '🎾 Activity Based', description: 'Groups focused on specific activities' },
  { value: 'location', label: '📍 Location Based', description: 'Local community groups' },
  { value: 'general', label: '👥 General', description: 'General pet owner groups' },
] as const;
