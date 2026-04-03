import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { GroupService } from "@/lib/services/GroupService";
import { Group } from "@/lib/types/entities";
import { AUSTRALIAN_CITIES, AUSTRALIAN_STATES, GROUP_TYPES } from "@/lib/constants/australian";
import Navigation from "@/components/Navigation";
import SEO from "@/components/SEO";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Users, MapPin, Plus, Search } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import CreateGroupDialog from "@/components/CreateGroupDialog";

const Groups = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();
  const [groups, setGroups] = useState<Group[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCity, setSelectedCity] = useState<string>("");
  const [selectedState, setSelectedState] = useState<string>("");
  const [selectedType, setSelectedType] = useState<string>("");
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [joinRoles, setJoinRoles] = useState<Record<string, 'admin' | 'moderator' | 'member'>>({});

  useEffect(() => {
    fetchGroups();
  }, [selectedCity, selectedState, selectedType]);

  const fetchGroups = async () => {
    try {
      setLoading(true);
      const filters: any = {
        is_public: true,
        limit: 50,
      };
      
      if (selectedType) filters.group_type = selectedType;
      if (searchTerm) filters.search = searchTerm;

      const data = await GroupService.getGroups(filters);
      
      // Filter by city/state on client side
      let filteredGroups = data;
      if (selectedCity) {
        filteredGroups = filteredGroups.filter(g => g.city === selectedCity);
      }
      if (selectedState) {
        filteredGroups = filteredGroups.filter(g => g.state === selectedState);
      }
      
      setGroups(filteredGroups);
    } catch (error) {
      console.error("Error fetching groups:", error);
      toast({
        variant: "destructive",
        title: "Error loading groups",
        description: "Please try again later",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleJoinGroup = async (
    groupId: string,
    group: Group,
    role: 'admin' | 'moderator' | 'member' = 'member'
  ) => {
    if (!user) {
      toast({
        variant: "destructive",
        title: "Please sign in",
        description: "You need to be signed in to join groups",
      });
      return;
    }

    // If user is the creator, navigate to group detail directly
    if (group.creator_id === user.id) {
      navigate(`/groups/${groupId}`);
      return;
    }

    try {
      await GroupService.joinGroup(groupId, user.id, role);
      toast({
        title: "Success!",
        description: "You've joined the group",
      });
      fetchGroups();
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error joining group",
        description: error.message,
      });
    }
  };

  const getGroupTypeIcon = (type: string) => {
    const typeObj = GROUP_TYPES.find(t => t.value === type);
    return typeObj?.label.split(' ')[0] || '👥';
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-secondary/20 to-accent/20">
      <SEO 
        title="Communities & Advocacy Groups"
        description="Connect with local advocacy communities. Join cause-specific groups, campaign clubs, and social awareness groups across Australia. Find your perfect community."
        keywords="advocacy groups, social clubs, cause communities, campaign groups, social awareness clubs, local community groups Australia"
        type="website"
      />
      <Navigation />
      
      <div className="container-responsive section-spacing">
        {/* Header */}
        <div className="text-center mb-12 animate-fade-in">
          <h1 className="text-4xl sm:text-5xl font-bold gradient-text mb-4">
            Communities
          </h1>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Connect with other advocates in your area. Join cause-specific groups, campaign clubs, and local communities.
          </p>
        </div>

        {/* Filters */}
        <Card className="card-glass mb-8">
          <CardContent className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
              <div className="lg:col-span-2">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
                  <Input
                    placeholder="Search groups..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && fetchGroups()}
                    className="pl-10"
                  />
                </div>
              </div>
              
              <Select value={selectedState || undefined} onValueChange={(value) => setSelectedState(value === "all" ? "" : value)}>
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

              <Select value={selectedCity || undefined} onValueChange={(value) => setSelectedCity(value === "all" ? "" : value)}>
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

              <Select value={selectedType || undefined} onValueChange={(value) => setSelectedType(value === "all" ? "" : value)}>
                <SelectTrigger>
                  <SelectValue placeholder="All Types" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Types</SelectItem>
                  {GROUP_TYPES.map((type) => (
                    <SelectItem key={type.value} value={type.value}>
                      {type.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex justify-between items-center mt-4">
              <Button onClick={fetchGroups} variant="outline">
                <Search className="w-4 h-4 mr-2" />
                Search
              </Button>
              
              {user && (
                <Button onClick={() => setShowCreateDialog(true)} className="btn-cause">
                  <Plus className="w-4 h-4 mr-2" />
                  Create Community
                </Button>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Groups Grid */}
        {loading ? (
          <div className="flex justify-center items-center py-20">
            <div className="text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
              <p className="text-muted-foreground">Loading groups...</p>
            </div>
          </div>
        ) : groups.length === 0 ? (
          <Card className="card-glass text-center py-12">
            <CardContent>
              <Users className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
              <p className="text-xl text-muted-foreground mb-4">No groups found</p>
              <p className="text-sm text-muted-foreground mb-6">
                Be the first to create a group in your area!
              </p>
              {user && (
                <Button onClick={() => setShowCreateDialog(true)} className="btn-cause">
                  <Plus className="w-4 h-4 mr-2" />
                  Create Community
                </Button>
              )}
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {groups.map((group) => (
              <Card 
                key={group.id} 
                className="card-glass hover:scale-105 transition-all duration-300 cursor-pointer"
                onClick={() => navigate(`/groups/${group.id}`)}
              >
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-full gradient-accent flex items-center justify-center text-2xl">
                        {getGroupTypeIcon(group.group_type)}
                      </div>
                      <div>
                        <CardTitle className="text-lg">{group.name}</CardTitle>
                        <Badge variant="secondary" className="mt-1">
                          {GROUP_TYPES.find(t => t.value === group.group_type)?.label.split(' ').slice(1).join(' ')}
                        </Badge>
                      </div>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground mb-4 line-clamp-2">
                    {group.description || "No description"}
                  </p>

                  <div className="space-y-2 mb-4">
                    {(group.city || group.state) && (
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <MapPin className="w-4 h-4" />
                        <span>
                          {[group.city, group.state].filter(Boolean).join(', ')}
                        </span>
                      </div>
                    )}
                    
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Users className="w-4 h-4" />
                      <span>{group.member_count || 0} members</span>
                      {group.max_members && (
                        <span className="text-xs">/ {group.max_members} max</span>
                      )}
                    </div>
                  </div>

                  {/* {user && !group.is_member && group.creator_id !== user.id && (
                    <div className="mb-3">
                      <Select
                        value={joinRoles[group.id] || 'member'}
                        onValueChange={(value) =>
                          setJoinRoles((prev) => ({
                            ...prev,
                            [group.id]: value as 'admin' | 'moderator' | 'member',
                          }))
                        }
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="member">Member</SelectItem>
                          <SelectItem value="moderator">Moderator</SelectItem>
                          <SelectItem value="admin">Admin</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  )} */}

                  <Button 
                    className="w-full btn-cause"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (group.is_member || group.creator_id === user?.id) {
                        navigate(`/groups/${group.id}`);
                      } else {
                        handleJoinGroup(group.id, group, joinRoles[group.id] || 'member');
                      }
                    }}
                  >
                    {(group.is_member || group.creator_id === user?.id) ? 'View Community' : 'Join Community'}
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      <CreateGroupDialog
        open={showCreateDialog}
        onOpenChange={setShowCreateDialog}
        onSuccess={fetchGroups}
      />
    </div>
  );
};

export default Groups;
