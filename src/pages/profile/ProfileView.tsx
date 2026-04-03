import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Plus, Calendar, MapPin, Users, Edit, Trash2, Clock, XCircle, CheckCircle } from "lucide-react";
import { format } from "date-fns";
import Navigation from "@/components/Navigation";
import { ParticipationRequirementFields } from "@/components/ParticipationRequirementFields";
import { ImageUploadField } from "@/components/ImageUploadField";
import CreateGroupDialog from "@/components/CreateGroupDialog";
import { useProfileData } from "./ProfileData";

const ProfileView = () => {
  const {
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
  } = useProfileData();

  if (loading) {
    return (
      <div className="min-h-screen">
        <Navigation />
        <div className="flex justify-center items-center h-96">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
            <p className="mt-4 text-muted-foreground">Loading profile...</p>
          </div>
        </div>
      </div>
    );
  }

  if (!profile && !loading) {
    return (
      <div className="min-h-screen">
        <Navigation />
        <div className="container mx-auto px-4 py-8">
          <Card className="card-glass text-center">
            <CardContent className="py-12">
              <h2 className="text-xl font-semibold mb-4">个人资料不存在</h2>
              <p className="text-muted-foreground mb-6">您的个人资料似乎还未创建。</p>
              <Button 
                onClick={fetchUserData}
                variant="default"
                className="bg-primary hover:bg-primary/90"
              >
                重新加载
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-secondary/20 to-accent/20">
      <Navigation />
      
      <div className="container mx-auto px-4 py-8 pt-24">
        <div className="max-w-6xl mx-auto">
          {/* Profile Header */}
          <Card className="card-glass mb-8">
            <CardHeader>
              <div className="flex justify-between items-start">
                <div>
                  <CardTitle className="text-3xl font-bold text-foreground mb-2">
                    {profile.display_name || 'Unknown User'}
                  </CardTitle>
                  {profile.username && (
                    <p className="text-muted-foreground">@{profile.username}</p>
                  )}
                  {profile.bio && (
                    <p className="text-muted-foreground mt-4">{profile.bio}</p>
                  )}
                </div>
                <div className="flex gap-2">
                  <Dialog open={editingProfile} onOpenChange={setEditingProfile}>
                    <DialogTrigger asChild>
                      <Button variant="outline" className="flex items-center gap-2">
                        <Edit className="w-4 h-4" />
                        Edit Profile
                      </Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>Edit Profile</DialogTitle>
                      </DialogHeader>
                      <div className="space-y-4">
                        <div>
                          <Label htmlFor="display_name">Display Name</Label>
                          <Input
                            id="display_name"
                            value={profileForm.display_name}
                            onChange={(e) => setProfileForm({ ...profileForm, display_name: e.target.value })}
                            placeholder="Your display name"
                          />
                        </div>
                        <div>
                          <Label htmlFor="username">Username</Label>
                          <Input
                            id="username"
                            value={profileForm.username}
                            onChange={(e) => setProfileForm({ ...profileForm, username: e.target.value })}
                            placeholder="Your username"
                          />
                        </div>
                        <div>
                          <Label htmlFor="bio">Bio</Label>
                          <Textarea
                            id="bio"
                            value={profileForm.bio}
                            onChange={(e) => setProfileForm({ ...profileForm, bio: e.target.value })}
                            placeholder="Tell us about yourself"
                            rows={3}
                          />
                        </div>
                        <Button onClick={handleProfileUpdate} className="w-full">
                          Save Changes
                        </Button>
                      </div>
                    </DialogContent>
                  </Dialog>
                  <Button onClick={handleSignOut} variant="outline">
                    Sign Out
                  </Button>
                </div>
              </div>
            </CardHeader>
          </Card>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Created Campaigns */}
            <Card className="card-glass">
              <CardHeader>
                <div className="flex justify-between items-center">
                  <CardTitle className="text-xl font-bold text-foreground">
                    My Campaigns ({userActivities.length})
                  </CardTitle>
                  <Dialog open={creatingActivity} onOpenChange={setCreatingActivity}>
                    <DialogTrigger asChild>
                      <Button variant="cause" size="sm" className="flex items-center gap-2">
                        <Plus className="w-4 h-4" />
                        Create Campaign
                      </Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>Create New Campaign</DialogTitle>
                      </DialogHeader>
                      <div className="space-y-4">
                        <div>
                          <Label htmlFor="title">Title *</Label>
                          <Input
                            id="title"
                            value={activityForm.title}
                            onChange={(e) => setActivityForm({ ...activityForm, title: e.target.value })}
                            placeholder="Campaign title"
                          />
                        </div>
                        <div>
                          <Label htmlFor="description">Description</Label>
                          <Textarea
                            id="description"
                            value={activityForm.description}
                            onChange={(e) => setActivityForm({ ...activityForm, description: e.target.value })}
                            placeholder="Campaign description"
                            rows={3}
                          />
                        </div>
                        <div>
                          <Label htmlFor="activity_date">Date & Time *</Label>
                          <Input
                            id="activity_date"
                            type="datetime-local"
                            value={activityForm.activity_date}
                            onChange={(e) => setActivityForm({ ...activityForm, activity_date: e.target.value })}
                          />
                        </div>
                        <div>
                          <Label htmlFor="location">Location *</Label>
                          <Input
                            id="location"
                            value={activityForm.location}
                            onChange={(e) => setActivityForm({ ...activityForm, location: e.target.value })}
                            placeholder="Campaign location"
                          />
                        </div>
                        {userMerchants.length > 0 && (
                          <div>
                            <Label>Host as Merchant</Label>
                            <Select
                              value={activityForm.merchant_id || 'personal'}
                              onValueChange={(value) => setActivityForm({
                                ...activityForm,
                                merchant_id: value === 'personal' ? '' : value,
                              })}
                            >
                              <SelectTrigger>
                                <SelectValue placeholder="Select a merchant" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="personal">Personal (non-merchant)</SelectItem>
                                {userMerchants.map((merchant) => (
                                  <SelectItem key={merchant.id} value={merchant.id}>
                                    {merchant.name}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                        )}
                        <div>
                          <Label htmlFor="price_dollars">Price (AUD)</Label>
                          <Input
                            id="price_dollars"
                            type="number"
                            min="0"
                            step="0.01"
                            value={activityForm.price_dollars}
                            onChange={(e) => setActivityForm({ ...activityForm, price_dollars: e.target.value })}
                            placeholder="0 for free"
                          />
                        </div>
                        <div>
                          <Label htmlFor="max_participants">Max Participants</Label>
                          <Input
                            id="max_participants"
                            type="number"
                            value={activityForm.max_participants}
                            onChange={(e) => setActivityForm({ ...activityForm, max_participants: e.target.value })}
                            placeholder="Leave empty for unlimited"
                          />
                        </div>
                        
                        <ParticipationRequirementFields
                          allowedScopeLevels={activityForm.allowed_pet_sizes}
                          onAllowedScopeLevelsChange={(sizes) => setActivityForm({ ...activityForm, allowed_pet_sizes: sizes })}
                          requiredVerificationStatus={activityForm.required_vaccination_status}
                          onRequiredVerificationStatusChange={(status) => setActivityForm({ ...activityForm, required_vaccination_status: status })}
                          socialRequirements={activityForm.social_requirements}
                          onSocialRequirementsChange={(requirements) => setActivityForm({ 
                            ...activityForm, 
                            social_requirements: {
                              friendly_with_dogs: requirements.friendly_with_dogs,
                              friendly_with_cats: requirements.friendly_with_cats,
                              friendly_with_children: requirements.friendly_with_children,
                            }
                          })}
                        />
                        
                        <ImageUploadField
                          images={activityForm.images}
                          onImagesChange={(images) => setActivityForm({ ...activityForm, images })}
                          maxImages={2}
                          label="Campaign Images (Optional)"
                          bucketName="activity-images"
                        />
                        
                        <Button onClick={handleCreateActivity} className="w-full">
                          Create Campaign
                        </Button>
                      </div>
                    </DialogContent>
                  </Dialog>
                </div>
              </CardHeader>
              <CardContent>
                {userActivities.length === 0 ? (
                  <div className="text-center py-8">
                    <p className="text-muted-foreground">No campaigns created yet</p>
                    <p className="text-sm text-muted-foreground mt-2">Create your first campaign to get started!</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {userActivities.map((activity) => (
                      <div 
                        key={activity.id} 
                        className="border rounded-lg p-4 bg-secondary/10 cursor-pointer transition-all hover:bg-secondary/20 hover:shadow-md"
                        onClick={() => navigate(`/activities/${activity.id}`)}
                      >
                        <div className="flex justify-between items-start mb-2">
                          <div className="flex items-center gap-2">
                            <h4 className="font-semibold text-foreground">{activity.title}</h4>
                            {(activity as any).review_status === 'pending' && (
                              <Badge variant="outline" className="text-yellow-600 border-yellow-400 flex items-center gap-1">
                                <Clock className="w-3 h-3" /> Pending Review
                              </Badge>
                            )}
                            {(activity as any).review_status === 'live' && (
                              <Badge variant="outline" className="text-primary border-primary/40 flex items-center gap-1">
                                <CheckCircle className="w-3 h-3" /> Approved
                              </Badge>
                            )}
                            {(activity as any).review_status === 'rejected' && (
                              <Badge variant="destructive" className="flex items-center gap-1">
                                <XCircle className="w-3 h-3" /> Rejected
                              </Badge>
                            )}
                          </div>
                          <Button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteActivity(activity.id);
                            }}
                            variant="ghost"
                            size="sm"
                            className="text-destructive hover:text-destructive"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                        <p className="text-sm text-muted-foreground mb-3">{activity.description}</p>
                        {(activity as any).review_status === 'rejected' && (activity as any).review_notes && (
                          <div className="bg-destructive/10 border border-destructive/20 rounded-md p-3 mb-3">
                            <p className="text-sm text-destructive font-medium">Rejection reason:</p>
                            <p className="text-sm text-muted-foreground">{(activity as any).review_notes}</p>
                          </div>
                        )}
                        <div className="flex flex-wrap gap-2 text-xs">
                          <Badge variant="outline" className="flex items-center gap-1">
                            <Calendar className="w-3 h-3" />
                            {format(new Date(activity.activity_date), 'MMM dd, yyyy')}
                          </Badge>
                          <Badge variant="outline" className="flex items-center gap-1">
                            <MapPin className="w-3 h-3" />
                            {activity.location}
                          </Badge>
                          {activity.max_participants && (
                            <Badge variant="outline" className="flex items-center gap-1">
                              <Users className="w-3 h-3" />
                              Max {activity.max_participants}
                            </Badge>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Merchant Profile */}
            <Card className="card-glass">
              <CardHeader>
                <div className="flex justify-between items-center">
                  <CardTitle className="text-xl font-bold text-foreground">
                    Merchant Profiles ({userMerchants.length})
                  </CardTitle>
                  <div className="flex items-center gap-2">
                    {userMerchants.length > 0 && (
                      <Button variant="outline" size="sm" onClick={() => navigate('/merchant')}>
                        Dashboard
                      </Button>
                    )}
                    <Dialog open={creatingMerchant} onOpenChange={setCreatingMerchant}>
                      <DialogTrigger asChild>
                        <Button variant="cause" size="sm" className="flex items-center gap-2">
                          <Plus className="w-4 h-4" />
                          Create Merchant
                        </Button>
                      </DialogTrigger>
                      <DialogContent>
                        <DialogHeader>
                          <DialogTitle>Create Merchant Profile</DialogTitle>
                        </DialogHeader>
                        <div className="space-y-4">
                          <div>
                            <Label htmlFor="merchant_name">Merchant Name *</Label>
                            <Input
                              id="merchant_name"
                              value={merchantForm.name}
                              onChange={(e) => setMerchantForm({ ...merchantForm, name: e.target.value })}
                              placeholder="Your business name"
                            />
                          </div>
                          <div>
                            <Label htmlFor="merchant_description">Description</Label>
                            <Textarea
                              id="merchant_description"
                              value={merchantForm.description}
                              onChange={(e) => setMerchantForm({ ...merchantForm, description: e.target.value })}
                              placeholder="Tell customers about your services"
                              rows={3}
                            />
                          </div>
                          <div>
                            <Label htmlFor="merchant_email">Contact Email</Label>
                            <Input
                              id="merchant_email"
                              type="email"
                              value={merchantForm.contact_email}
                              onChange={(e) => setMerchantForm({ ...merchantForm, contact_email: e.target.value })}
                              placeholder="hello@yourbusiness.com"
                            />
                          </div>
                          <div>
                            <Label htmlFor="merchant_phone">Contact Phone</Label>
                            <Input
                              id="merchant_phone"
                              value={merchantForm.contact_phone}
                              onChange={(e) => setMerchantForm({ ...merchantForm, contact_phone: e.target.value })}
                              placeholder="+61 4xx xxx xxx"
                            />
                          </div>
                          <div>
                            <Label htmlFor="merchant_address">Address</Label>
                            <Input
                              id="merchant_address"
                              value={merchantForm.address}
                              onChange={(e) => setMerchantForm({ ...merchantForm, address: e.target.value })}
                              placeholder="Business address"
                            />
                          </div>
                          <div>
                            <Label htmlFor="merchant_website">Website</Label>
                            <Input
                              id="merchant_website"
                              value={merchantForm.website_url}
                              onChange={(e) => setMerchantForm({ ...merchantForm, website_url: e.target.value })}
                              placeholder="https://yourbusiness.com"
                            />
                          </div>
                          <Button onClick={handleCreateMerchant} className="w-full">
                            Create Merchant
                          </Button>
                        </div>
                      </DialogContent>
                    </Dialog>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                {userMerchants.length === 0 ? (
                  <div className="text-center py-8">
                    <p className="text-muted-foreground">No merchant profiles yet</p>
                    <p className="text-sm text-muted-foreground mt-2">Create one to publish paid campaigns.</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {userMerchants.map((merchant) => (
                      <div
                        key={merchant.id}
                        className="border rounded-lg p-4 bg-secondary/10 transition-all hover:bg-secondary/20"
                      >
                        <div className="flex items-start justify-between">
                          <div>
                            <h4 className="font-semibold text-foreground">{merchant.name}</h4>
                            <p className="text-sm text-muted-foreground mt-1">{merchant.description}</p>
                          </div>
                          <div className="flex flex-col items-end gap-1">
                            {merchant.verification_status === 'unverified' && merchant.status === 'pending' && (
                              <Badge variant="outline" className="text-yellow-600 border-yellow-400 flex items-center gap-1">
                                <Clock className="w-3 h-3" /> Pending Review
                              </Badge>
                            )}
                            {merchant.verification_status === 'verified' && (
                              <Badge variant="outline" className="text-primary border-primary/40 flex items-center gap-1 capitalize">
                                <CheckCircle className="w-3 h-3" /> Verified
                              </Badge>
                            )}
                            {merchant.verification_status === 'rejected' && (
                              <Badge variant="destructive" className="flex items-center gap-1">
                                <XCircle className="w-3 h-3" /> Rejected
                              </Badge>
                            )}
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-2 text-xs mt-3">
                          {merchant.contact_email && (
                            <Badge variant="secondary">{merchant.contact_email}</Badge>
                          )}
                          {merchant.contact_phone && (
                            <Badge variant="secondary">{merchant.contact_phone}</Badge>
                          )}
                          {merchant.website_url && (
                            <Badge variant="secondary">{merchant.website_url}</Badge>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Created Communities */}
            <Card className="card-glass">
              <CardHeader>
                <div className="flex justify-between items-center">
                  <CardTitle className="text-xl font-bold text-foreground">
                    My Communities ({userGroups.length})
                  </CardTitle>
                  <CreateGroupDialog
                    open={creatingGroup}
                    onOpenChange={setCreatingGroup}
                    onSuccess={fetchUserData}
                  />
                  <Button
                    variant="cause"
                    size="sm"
                    className="flex items-center gap-2"
                    onClick={() => setCreatingGroup(true)}
                  >
                    <Plus className="w-4 h-4" />
                    Create Community
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                {userGroups.length === 0 ? (
                  <div className="text-center py-8">
                    <p className="text-muted-foreground">No communities created yet</p>
                    <p className="text-sm text-muted-foreground mt-2">Create your first community to get started!</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {userGroups.map((group) => (
                      <div
                        key={group.id}
                        className="border rounded-lg p-4 bg-secondary/10 cursor-pointer transition-all hover:bg-secondary/20 hover:shadow-md"
                        onClick={() => navigate(`/groups/${group.id}`)}
                      >
                        <div className="flex justify-between items-start mb-2">
                          <div className="flex items-center gap-2">
                            <h4 className="font-semibold text-foreground">{group.name}</h4>
                            {(group as any).review_status === 'pending' && (
                              <Badge variant="outline" className="text-yellow-600 border-yellow-400 flex items-center gap-1">
                                <Clock className="w-3 h-3" /> Pending Review
                              </Badge>
                            )}
                            {(group as any).review_status === 'approved' && (
                              <Badge variant="outline" className="text-primary border-primary/40 flex items-center gap-1">
                                <CheckCircle className="w-3 h-3" /> Approved
                              </Badge>
                            )}
                            {(group as any).review_status === 'rejected' && (
                              <Badge variant="destructive" className="flex items-center gap-1">
                                <XCircle className="w-3 h-3" /> Rejected
                              </Badge>
                            )}
                          </div>
                          <Button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteGroup(group.id);
                            }}
                            variant="ghost"
                            size="sm"
                            className="text-destructive hover:text-destructive"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                        <p className="text-sm text-muted-foreground mb-3">{group.description}</p>
                        {(group as any).review_status === 'rejected' && (group as any).review_notes && (
                          <div className="bg-destructive/10 border border-destructive/20 rounded-md p-3 mb-3">
                            <p className="text-sm text-destructive font-medium">Rejection reason:</p>
                            <p className="text-sm text-muted-foreground">{(group as any).review_notes}</p>
                          </div>
                        )}
                        <div className="flex flex-wrap gap-2 text-xs">
                          <Badge variant="outline" className="flex items-center gap-1 capitalize">
                            {group.group_type} community
                          </Badge>
                          {(group.city || group.state) && (
                            <Badge variant="outline" className="flex items-center gap-1">
                              <MapPin className="w-3 h-3" />
                              {[group.city, group.state].filter(Boolean).join(', ')}
                            </Badge>
                          )}
                          {group.max_members && (
                            <Badge variant="outline" className="flex items-center gap-1">
                              <Users className="w-3 h-3" />
                              Max {group.max_members}
                            </Badge>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Joined Communities */}
            <Card className="card-glass">
              <CardHeader>
                <CardTitle className="text-xl font-bold text-foreground">
                  Joined Communities ({userGroupRegistrations.length})
                </CardTitle>
              </CardHeader>
              <CardContent>
                {userGroupRegistrations.length === 0 ? (
                  <div className="text-center py-8">
                    <p className="text-muted-foreground">No community memberships yet</p>
                    <p className="text-sm text-muted-foreground mt-2">Join some communities to get started!</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {userGroupRegistrations.map((membership) => (
                      <div
                        key={membership.id}
                        className="border rounded-lg p-4 bg-secondary/10 cursor-pointer transition-all hover:bg-secondary/20 hover:shadow-md"
                        onClick={() => navigate(`/groups/${membership.group_id}`)}
                      >
                        <div className="flex justify-between items-start mb-2">
                          <h4 className="font-semibold text-foreground">
                            {membership.groups?.name || 'Unknown Community'}
                          </h4>
                          <Button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleLeaveGroup(membership.group_id);
                            }}
                            variant="ghost"
                            size="sm"
                            className="text-destructive hover:text-destructive"
                          >
                            Leave
                          </Button>
                        </div>
                        <div className="flex flex-wrap gap-2 text-xs">
                          {membership.groups?.group_type && (
                            <Badge variant="outline" className="flex items-center gap-1 capitalize">
                              {membership.groups.group_type} community
                            </Badge>
                          )}
                          {(membership.groups?.city || membership.groups?.state) && (
                            <Badge variant="outline" className="flex items-center gap-1">
                              <MapPin className="w-3 h-3" />
                              {[membership.groups?.city, membership.groups?.state].filter(Boolean).join(', ')}
                            </Badge>
                          )}
                          <Badge variant="secondary">
                            Joined {format(new Date(membership.joined_at), 'MMM dd')}
                          </Badge>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Registered Campaigns */}
            <Card className="card-glass">
              <CardHeader>
                <CardTitle className="text-xl font-bold text-foreground">
                  Registered Campaigns ({userRegistrations.length})
                </CardTitle>
              </CardHeader>
              <CardContent>
                {userRegistrations.length === 0 ? (
                  <div className="text-center py-8">
                    <p className="text-muted-foreground">No registrations yet</p>
                    <p className="text-sm text-muted-foreground mt-2">Join some campaigns to get started!</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {userRegistrations.map((registration) => (
                      <div 
                        key={registration.id} 
                        className="border rounded-lg p-4 bg-secondary/10 cursor-pointer transition-all hover:bg-secondary/20 hover:shadow-md"
                        onClick={() => navigate(`/activities/${registration.activity_id}`)}
                      >
                        <div className="flex justify-between items-start mb-2">
                          <h4 className="font-semibold text-foreground">
                            {registration.activities?.title || 'Unknown Campaign'}
                          </h4>
                          <Button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleCancelRegistration(registration.activity_id);
                            }}
                            variant="ghost"
                            size="sm"
                            className="text-destructive hover:text-destructive"
                          >
                            Cancel
                          </Button>
                        </div>
                        <div className="flex flex-wrap gap-2 text-xs">
                          {registration.activities?.activity_date && (
                            <Badge variant="outline" className="flex items-center gap-1">
                              <Calendar className="w-3 h-3" />
                              {format(new Date(registration.activities.activity_date), 'MMM dd, yyyy')}
                            </Badge>
                          )}
                          {registration.activities?.location && (
                            <Badge variant="outline" className="flex items-center gap-1">
                              <MapPin className="w-3 h-3" />
                              {registration.activities.location}
                            </Badge>
                          )}
                          <Badge variant="secondary">
                            Registered {format(new Date(registration.created_at), 'MMM dd')}
                          </Badge>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProfileView;
