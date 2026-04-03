import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { GroupService } from "@/lib/services/GroupService";
import { Group, GroupPost, GroupMember } from "@/lib/types/entities";
import { GROUP_TYPES } from "@/lib/constants/australian";
import Navigation from "@/components/Navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Users, MapPin, MessageSquare, LogOut, Send } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";

const GroupDetail = () => {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [group, setGroup] = useState<Group | null>(null);
  const [posts, setPosts] = useState<GroupPost[]>([]);
  const [members, setMembers] = useState<GroupMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [newPostContent, setNewPostContent] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [joinRole, setJoinRole] = useState<'admin' | 'moderator' | 'member'>('member');

  useEffect(() => {
    if (id) {
      fetchGroupData();
    }
  }, [id, user]);

  const fetchGroupData = async () => {
    try {
      setLoading(true);
      const [groupData, postsData, membersData] = await Promise.all([
        GroupService.getGroupById(id!, user?.id),
        GroupService.getGroupPosts(id!),
        GroupService.getGroupMembers(id!),
      ]);
      
      setGroup(groupData);
      setPosts(postsData);
      setMembers(membersData);
    } catch (error: any) {
      console.error("Error fetching group:", error);
      toast({
        variant: "destructive",
        title: "Error loading group",
        description: error.message,
      });
    } finally {
      setLoading(false);
    }
  };

  const handleJoinGroup = async () => {
    if (!user) return;
    
    try {
      await GroupService.joinGroup(id!, user.id, joinRole);
      toast({
        title: "Success!",
        description: "You've joined the group",
      });
      fetchGroupData();
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error joining group",
        description: error.message,
      });
    }
  };

  const handleLeaveGroup = async () => {
    if (!user) return;
    
    try {
      await GroupService.leaveGroup(id!, user.id);
      toast({
        title: "Left group",
        description: "You've left the group",
      });
      navigate('/groups');
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error leaving group",
        description: error.message,
      });
    }
  };

  const handleCreatePost = async () => {
    if (!user || !newPostContent.trim()) return;
    
    try {
      setIsSubmitting(true);
      await GroupService.createGroupPost(id!, user.id, {
        content: newPostContent.trim(),
        post_type: 'discussion',
      });
      
      setNewPostContent("");
      toast({
        title: "Post created!",
        description: "Your post has been shared with the group",
      });
      
      fetchGroupData();
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error creating post",
        description: error.message,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen">
        <Navigation />
        <div className="flex justify-center items-center h-96">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
            <p className="text-muted-foreground">Loading group...</p>
          </div>
        </div>
      </div>
    );
  }

  if (!group) {
    return (
      <div className="min-h-screen">
        <Navigation />
        <div className="container mx-auto px-4 py-8 text-center">
          <p className="text-muted-foreground text-lg">Group not found</p>
          <Button onClick={() => navigate('/groups')} className="mt-4">
            Back to Groups
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-secondary/20 to-accent/20">
      <Navigation />
      
      <div className="container-responsive section-spacing">
        {/* Group Header */}
        <Card className="card-glass mb-8">
          <CardHeader>
            <div className="flex flex-col md:flex-row justify-between items-start gap-4">
              <div className="flex items-start gap-4">
                <div className="w-16 h-16 rounded-full gradient-accent flex items-center justify-center text-3xl">
                  {GROUP_TYPES.find(t => t.value === group.group_type)?.label.split(' ')[0] || '👥'}
                </div>
                <div>
                  <CardTitle className="text-2xl mb-2">{group.name}</CardTitle>
                  <div className="flex flex-wrap gap-2 mb-2">
                    <Badge variant="secondary">
                      {GROUP_TYPES.find(t => t.value === group.group_type)?.label}
                    </Badge>
                    {group.is_public && <Badge variant="outline">Public</Badge>}
                  </div>
                  {(group.city || group.state) && (
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <MapPin className="w-4 h-4" />
                      <span>{[group.city, group.state].filter(Boolean).join(', ')}</span>
                    </div>
                  )}
                </div>
              </div>
              
              <div className="flex flex-col gap-2">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Users className="w-4 h-4" />
                  <span>{group.member_count || 0} members</span>
                </div>
                
                {user && (
                  <>
                    {group.is_member ? (
                      group.creator_id !== user.id ? (
                        <Button onClick={handleLeaveGroup} variant="outline">
                          <LogOut className="w-4 h-4 mr-2" />
                          Leave Group
                        </Button>
                      ) : (
                        <Badge variant="secondary">Creator</Badge>
                      )
                    ) : (
                      <div className="flex flex-col gap-2">
                        <Select value={joinRole} onValueChange={(value) => setJoinRole(value as 'admin' | 'moderator' | 'member')}>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="member">Member</SelectItem>
                            <SelectItem value="moderator">Moderator</SelectItem>
                            <SelectItem value="admin">Admin</SelectItem>
                          </SelectContent>
                        </Select>
                        <Button onClick={handleJoinGroup} className="btn-cause">
                          Join Group
                        </Button>
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground">{group.description || "No description available"}</p>
            {group.avatar_url && (
              <div className="mt-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {group.avatar_url.split(',').map((url, index) => (
                    <div key={index} className="relative aspect-video rounded-2xl overflow-hidden card-glass">
                      <img
                        src={url.trim()}
                        alt={`${group.name} image ${index + 1}`}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Tabs */}
        <Tabs defaultValue="posts" className="space-y-6">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="posts">Posts</TabsTrigger>
            <TabsTrigger value="members">Members</TabsTrigger>
          </TabsList>

          <TabsContent value="posts" className="space-y-6">
            {/* Create Post (only for members) */}
            {group.is_member && user && (
              <Card className="card-glass">
                <CardHeader>
                  <CardTitle className="text-lg">Create a Post</CardTitle>
                </CardHeader>
                <CardContent>
                  <Textarea
                    placeholder="Share something with the group..."
                    value={newPostContent}
                    onChange={(e) => setNewPostContent(e.target.value)}
                    className="min-h-[100px] mb-3"
                  />
                  <Button
                    onClick={handleCreatePost}
                    disabled={!newPostContent.trim() || isSubmitting}
                    className="btn-cause"
                  >
                    <Send className="w-4 h-4 mr-2" />
                    Post
                  </Button>
                </CardContent>
              </Card>
            )}

            {/* Posts List */}
            {posts.length === 0 ? (
              <Card className="card-glass text-center py-12">
                <CardContent>
                  <MessageSquare className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
                  <p className="text-muted-foreground">No posts yet</p>
                  {group.is_member && (
                    <p className="text-sm text-muted-foreground mt-2">Be the first to post!</p>
                  )}
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-4">
                {posts.map((post) => (
                  <Card key={post.id} className="card-glass">
                    <CardHeader>
                      <div className="flex items-start gap-3">
                        <Avatar>
                          <AvatarFallback>
                            {post.profiles?.display_name?.charAt(0).toUpperCase() || 'U'}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold">{post.profiles?.display_name}</span>
                            <span className="text-xs text-muted-foreground">
                              {format(new Date(post.created_at), 'MMM dd, yyyy')}
                            </span>
                          </div>
                          {post.title && (
                            <h3 className="font-semibold mt-1">{post.title}</h3>
                          )}
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <p className="text-muted-foreground whitespace-pre-wrap">{post.content}</p>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="members">
            <Card className="card-glass">
              <CardHeader>
                <CardTitle>Members ({members.length})</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {members.map((member) => (
                    <div key={member.id} className="flex items-center gap-3 p-3 rounded-lg bg-secondary/20">
                      <Avatar>
                        <AvatarFallback>
                          {member.profiles?.display_name?.charAt(0).toUpperCase() || 'U'}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="font-semibold">{member.profiles?.display_name}</p>
                        <p className="text-xs text-muted-foreground capitalize">{member.role}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default GroupDetail;
