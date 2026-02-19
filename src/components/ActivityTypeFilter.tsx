import { ACTIVITY_TYPES, AUSTRALIAN_CITIES, AUSTRALIAN_STATES } from "@/lib/constants/australian";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";

interface ActivityTypeFilterProps {
  selectedType: string;
  onTypeChange: (type: string) => void;
  selectedCity: string;
  onCityChange: (city: string) => void;
  selectedState: string;
  onStateChange: (state: string) => void;
}

const ActivityTypeFilter = ({
  selectedType,
  onTypeChange,
  selectedCity,
  onCityChange,
  selectedState,
  onStateChange,
}: ActivityTypeFilterProps) => {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      <div>
        <label className="text-sm font-medium mb-2 block">Campaign Type</label>
        <Select value={selectedType || undefined} onValueChange={(value) => onTypeChange(value === "all" ? "" : value)}>
          <SelectTrigger>
            <SelectValue placeholder="All Types" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Types</SelectItem>
            {ACTIVITY_TYPES.map((type) => (
              <SelectItem key={type.value} value={type.value}>
                {type.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div>
        <label className="text-sm font-medium mb-2 block">State</label>
        <Select value={selectedState || undefined} onValueChange={(value) => onStateChange(value === "all" ? "" : value)}>
          <SelectTrigger>
            <SelectValue placeholder="All States" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All States</SelectItem>
            {AUSTRALIAN_STATES.map((state) => (
              <SelectItem key={state.value} value={state.value}>
                {state.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div>
        <label className="text-sm font-medium mb-2 block">City</label>
        <Select value={selectedCity || undefined} onValueChange={(value) => onCityChange(value === "all" ? "" : value)}>
          <SelectTrigger>
            <SelectValue placeholder="All Cities" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Cities</SelectItem>
            {AUSTRALIAN_CITIES.map((city) => (
              <SelectItem key={city.value} value={city.value}>
                {city.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </div>
  );
};

export const ActivityTypeBadge = ({ type }: { type: string }) => {
  const activityType = ACTIVITY_TYPES.find(t => t.value === type);
  if (!activityType) return null;
  
  return (
    <Badge variant="secondary" className="text-sm">
      {activityType.label}
    </Badge>
  );
};

export default ActivityTypeFilter;
