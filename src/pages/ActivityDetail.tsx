import { useEffect, useState, useRef } from "react";
import { useParams, Link, useNavigate, useLocation } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { ActivityService } from "@/lib/services/ActivityService";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from '@/hooks/use-toast';
import { useSubmitHandler } from '@/hooks/useSubmitHandler';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { MapPin, Calendar, Users, MessageCircle, Reply, Send, ChevronDown, ChevronUp } from "lucide-react";
import { format } from "date-fns";
import Navigation from "@/components/Navigation";
import AuthModal from "@/components/AuthModal";
import NotificationTest from "@/components/NotificationTest";
import { RegistrationService } from "@/lib/services/RegistrationService";
import type { RegistrationSummary } from "@/lib/types/entities";

interface Activity {
  id: string;
  title: string;
  description: string;
  location: string;
  activity_date: string;
  max_participants: number | null;
  price_cents: number;
  currency: string;
  image_url: string | null;
  creator_id: string;
  profiles: {
    display_name: string;
  } | null;
}

interface Comment {
  id: string;
  content: string;
  created_at: string;
  user_id: string;
  parent_comment_id: string | null;
  profiles: {
    display_name: string;
    username: string;
  };
  parent_comment?: {
    profiles: {
      display_name: string;
      username: string;
    };
  } | null;
  replies?: Comment[];
}

const ActivityDetail = () => {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [activity, setActivity] = useState<Activity | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [newComment, setNewComment] = useState("");
  const [replyTo, setReplyTo] = useState<string | null>(null);
  const [replyContent, setReplyContent] = useState("");
  const [loading, setLoading] = useState(true);
  const [isRegistered, setIsRegistered] = useState(false);
  const [expandedComments, setExpandedComments] = useState<Set<string>>(new Set());
  const [registeredUsers, setRegisteredUsers] = useState<RegistrationSummary[]>([]);
  const [loadingRegistrations, setLoadingRegistrations] = useState(false);
  const parentMapRef = useRef<Map<string, string | null>>(new Map());

  const formatPrice = (priceCents: number, currency: string) => {
    if (!priceCents || priceCents <= 0) return 'Free';
    return new Intl.NumberFormat('en-AU', { style: 'currency', currency }).format(priceCents / 100);
  };

  // Ensure target reply is visible by expanding ancestors, then scroll to it
  useEffect(() => {
    const hash = location.hash || window.location.hash;
    if (hash && hash.startsWith('#comment-')) {
      const commentId = hash.replace('#comment-', '');

      // Expand all ancestor comments so the target is rendered
      const newExpanded = new Set(expandedComments);
      let currentId: string | null | undefined = commentId;
      let safety = 0;
      while (currentId && safety < 50) {
        const parentId = parentMapRef.current.get(currentId) || null;
        if (parentId) {
          newExpanded.add(parentId);
          currentId = parentId;
        } else {
          break;
        }
        safety++;
      }
      setExpandedComments(newExpanded);

      // Scroll after DOM updates
      setTimeout(() => {
        const element = document.getElementById(`comment-${commentId}`);
        if (element) {
          element.scrollIntoView({ behavior: 'smooth', block: 'center' });
          element.classList.add('highlight-comment');
          setTimeout(() => element.classList.remove('highlight-comment'), 3000);
        }
      }, 300);
    }
  }, [comments, location]);

  useEffect(() => {
    if (id) {
      fetchActivity();
      fetchComments();
      checkRegistration();
    }
  }, [id, user]);

  useEffect(() => {
    if (activity && user && activity.creator_id === user.id) {
      fetchRegisteredUsers();
    }
  }, [activity, user]);

  const fetchActivity = async () => {
    try {
      const activityData = await ActivityService.getActivityById(id!);
      setActivity(activityData as unknown as Activity);
    } catch (error) {
      console.error('Error fetching activity:', error);
    }
  };

  const fetchComments = async () => {
    try {
      const { data, error } = await supabase
        .from('comments')
        .select(`
          *,
          profiles:user_id (display_name, username),
          parent_comment:parent_comment_id (
            profiles:user_id (display_name, username)
          )
        `)
        .eq('activity_id', id)
        .order('created_at', { ascending: true });

      if (error) throw error;

      // Organize comments into nested structure and build parent map for deep-link expansion
      const commentsMap = new Map<string, any>();
      const rootComments: Comment[] = [];

      // Reset and populate child->parent mapping
      parentMapRef.current = new Map<string, string | null>();

      data?.forEach((comment: any) => {
        const commentObj = { ...comment, replies: [] };
        commentsMap.set(comment.id, commentObj);
        // Track parent for each comment (null for roots)
        parentMapRef.current.set(comment.id, comment.parent_comment_id || null);

        if (comment.parent_comment_id === null) {
          rootComments.push(commentObj);
        }
      });

      data?.forEach((comment: any) => {
        if (comment.parent_comment_id) {
          const parent = commentsMap.get(comment.parent_comment_id);
          if (parent) {
            parent.replies.push(commentsMap.get(comment.id));
          }
        }
      });

      setComments(rootComments);
      
      // Auto-expand all comments that have replies (root level by default)
      const allCommentIds = new Set<string>();
      rootComments.forEach((comment: Comment) => {
        if (comment.replies && comment.replies.length > 0) {
          allCommentIds.add(comment.id);
        }
      });
      setExpandedComments(allCommentIds);
    } catch (error) {
      console.error('Error fetching comments:', error);
    } finally {
      setLoading(false);
    }
  };

  const checkRegistration = async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('registrations')
        .select('id')
        .eq('activity_id', id)
        .eq('user_id', user.id)
        .maybeSingle();

      setIsRegistered(!!data);
    } catch (error) {
      // User not registered, which is fine
    }
  };

  const fetchRegisteredUsers = async () => {
    if (!id) return;
    
    setLoadingRegistrations(true);
    try {
      const registrations = await RegistrationService.getActivityRegistrations(id);
      setRegisteredUsers(registrations);
    } catch (error) {
      console.error('Error fetching registered users:', error);
    } finally {
      setLoadingRegistrations(false);
    }
  };

  const { handleSubmit: handleCommentSubmit, isSubmitting: isSubmittingComment } = useSubmitHandler({
    onSuccess: () => {
      setNewComment("");
      fetchComments();
    },
    successMessage: "Comment posted successfully!",
    debounceMs: 1500,
  });

  const submitComment = async () => {
    if (!user || !newComment.trim()) return;

    await handleCommentSubmit(async (requestId) => {
      const { error } = await supabase
        .from('comments')
        .insert({
          activity_id: id,
          user_id: user.id,
          content: newComment.trim(),
          parent_comment_id: null,
        });

      if (error) throw error;
    });
  };

  const { handleSubmit: handleReplySubmit, isSubmitting: isSubmittingReply } = useSubmitHandler({
    onSuccess: () => {
      setReplyContent("");
      setReplyTo(null);
      fetchComments();
    },
    successMessage: "Reply posted successfully!",
    debounceMs: 1500,
  });

  const submitReply = async (parentId: string) => {
    if (!user || !replyContent.trim()) return;

    await handleReplySubmit(async (requestId) => {
      const { error } = await supabase
        .from('comments')
        .insert({
          activity_id: id,
          user_id: user.id,
          content: replyContent.trim(),
          parent_comment_id: parentId,
          
        });

      if (error) throw error;
    });
  };

  const toggleCommentExpansion = (commentId: string) => {
    const newExpanded = new Set(expandedComments);
    if (newExpanded.has(commentId)) {
      newExpanded.delete(commentId);
    } else {
      newExpanded.add(commentId);
    }
    setExpandedComments(newExpanded);
  };

  const renderComment = (comment: Comment, level: number = 0, parentUsername?: string) => {
    const isExpanded = expandedComments.has(comment.id);
    const hasReplies = comment.replies && comment.replies.length > 0;
    // Limit visual indentation to 2 levels max
    const visualLevel = Math.min(level, 2);
    const marginClass = visualLevel > 0 ? 'ml-6 mt-4' : 'mb-6';
    
    return (
      <div key={comment.id} className={marginClass} id={`comment-${comment.id}`}>
        <div className="card-glass rounded-2xl overflow-hidden transition-all duration-300">
          <div className="p-4 sm:p-6">
            {/* Reply to indicator */}
            {comment.parent_comment_id && parentUsername && (
              <div className="mb-3 text-sm text-muted-foreground">
                <span className="inline-flex items-center gap-1 px-2 py-1 bg-secondary/30 rounded-lg">
                  <Reply className="w-3 h-3" />
                  Reply to <span className="font-medium text-cause-orange">@{parentUsername}</span>
                </span>
              </div>
            )}
            
            <div className="flex justify-between items-start mb-3">
              <div className="flex items-center gap-3">
                <button
                  onClick={() => navigate(`/profile/${comment.profiles?.username || comment.user_id}`)}
                  className="w-8 h-8 rounded-full gradient-accent flex items-center justify-center text-white font-bold text-sm hover:scale-110 transition-transform cursor-pointer"
                  title="View profile"
                >
                  {comment.profiles?.display_name?.charAt(0).toUpperCase() || 'U'}
                </button>
                <div>
                  <button
                    onClick={() => navigate(`/profile/${comment.profiles?.username || comment.user_id}`)}
                    className="font-semibold text-foreground hover:text-cause-orange transition-colors cursor-pointer"
                  >
                    {comment.profiles?.display_name}
                  </button>
                  <p className="text-xs text-muted-foreground">
                    {format(new Date(comment.created_at), 'MMM dd, yyyy HH:mm')}
                  </p>
                </div>
              </div>
            </div>
          
            <p className="text-muted-foreground mb-4 leading-relaxed">{comment.content}</p>
          
            <div className="flex items-center gap-2">
              {user && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setReplyTo(replyTo === comment.id ? null : comment.id)}
                  className="text-cause-orange hover:text-cause-coral hover:bg-cause-orange/10"
                >
                  <Reply className="w-4 h-4 mr-1" />
                  Reply
                </Button>
              )}
              
              {hasReplies && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => toggleCommentExpansion(comment.id)}
                  className="text-muted-foreground hover:text-foreground"
                >
                  {isExpanded ? (
                    <>
                      <ChevronUp className="w-4 h-4 mr-1" />
                      Hide {comment.replies.length} {comment.replies.length === 1 ? 'reply' : 'replies'}
                    </>
                  ) : (
                    <>
                      <ChevronDown className="w-4 h-4 mr-1" />
                      Show {comment.replies.length} {comment.replies.length === 1 ? 'reply' : 'replies'}
                    </>
                  )}
                </Button>
              )}
            </div>

            {replyTo === comment.id && (
              <div className="mt-4 p-4 bg-secondary/20 rounded-xl">
                <Textarea
                  value={replyContent}
                  onChange={(e) => setReplyContent(e.target.value)}
                  placeholder="Write your reply..."
                  className="min-h-[80px] mb-3 border-0 bg-white/50"
                />
                <div className="flex gap-2">
                  <Button
                    onClick={() => submitReply(comment.id)}
                    size="sm"
                    disabled={!replyContent.trim() || isSubmittingReply}
                    className="btn-cause"
                  >
                    <Send className="w-4 h-4 mr-1" />
                    Post Reply
                  </Button>
                  <Button
                    onClick={() => {
                      setReplyTo(null);
                      setReplyContent("");
                    }}
                    variant="outline"
                    size="sm"
                  >
                    Cancel
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Render replies with expand/collapse functionality */}
        {hasReplies && isExpanded && comment.replies.map((reply) => 
          renderComment(reply, level + 1, comment.profiles?.username)
        )}
      </div>
    );
  };

  if (loading) {
    return (
      <div className="min-h-screen">
        <Navigation />
        <div className="flex justify-center items-center h-96">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
            <p className="mt-4 text-muted-foreground">Loading campaign...</p>
          </div>
        </div>
      </div>
    );
  }

  if (!activity) {
    return (
      <div className="min-h-screen">
        <Navigation />
        <div className="container mx-auto px-4 py-8">
          <Card className="card-glass text-center">
            <CardContent className="py-12">
              <p className="text-muted-foreground text-lg">Campaign not found</p>
              <Link to="/activities">
              <Button variant="cause" className="mt-4">
                  Back to Campaigns
                </Button>
              </Link>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-secondary/20 to-accent/20">
      <Navigation />
      
      <div className="container-responsive section-spacing">
        <div className="max-w-4xl mx-auto">
          {/* Activity Details */}
          <div className="card-glass rounded-3xl overflow-hidden mb-8 animate-fade-in">
            <div className="p-6 sm:p-8">
              <div className="flex flex-col lg:flex-row lg:justify-between lg:items-start gap-6">
                <div className="flex-1">
                  <h1 className="text-3xl sm:text-4xl font-bold text-foreground mb-4 leading-tight">
                    {activity.title}
                  </h1>
                  <p className="text-muted-foreground text-lg mb-6 leading-relaxed">
                    {activity.description}
                  </p>
                  {activity.image_url && (
                    <div className="mb-6">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {activity.image_url.split(',').map((url, index) => (
                          <div key={index} className="relative aspect-video rounded-2xl overflow-hidden card-glass">
                            <img
                              src={url.trim()}
                              alt={`${activity.title} image ${index + 1}`}
                              className="w-full h-full object-cover"
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
                    <div className="flex items-center gap-3 p-3 bg-cause-orange/10 rounded-xl">
                      <MapPin className="w-5 h-5 text-cause-orange flex-shrink-0" />
                      <span className="text-sm font-medium">{activity.location}</span>
                    </div>
                    <div className="flex items-center gap-3 p-3 bg-cause-blue/10 rounded-xl">
                      <Calendar className="w-5 h-5 text-cause-blue flex-shrink-0" />
                      <span className="text-sm font-medium">
                        {format(new Date(activity.activity_date), 'EEEE, MMM dd, yyyy • HH:mm')}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 p-3 bg-cause-cream/30 rounded-xl">
                      <span className="text-sm font-medium">
                        Price: {formatPrice(activity.price_cents, activity.currency)}
                      </span>
                    </div>
                    {activity.max_participants && (
                      <div className="flex items-center gap-3 p-3 bg-cause-sage/10 rounded-xl">
                        <Users className="w-5 h-5 text-cause-sage flex-shrink-0" />
                        <span className="text-sm font-medium">
                          Max {activity.max_participants} participants
                        </span>
                      </div>
                    )}
                  </div>

                  <p className="text-muted-foreground">
                    Organized by <span className="font-semibold text-foreground">{activity.profiles?.display_name}</span>
                  </p>
                </div>

                {/* Action Buttons */}
                <div className="flex flex-col gap-3 lg:ml-6 lg:min-w-[200px]">
                  {user && user.id === activity.creator_id && (
                    <Badge variant="secondary" className="justify-center py-2">
                      <Users className="w-4 h-4 mr-1" />
                      You're the organizer
                    </Badge>
                  )}
                  {user && user.id !== activity.creator_id && (
                    <>
                      {isRegistered ? (
                        <div className="space-y-2">
                          <div className="flex items-center justify-center gap-2 p-3 bg-green-50 border border-green-200 rounded-xl">
                            <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                            <span className="text-green-700 font-medium text-sm">Already Registered</span>
                          </div>
                          <p className="text-xs text-muted-foreground text-center">
                            To join another campaign, cancel this registration in your profile first
                          </p>
                        </div>
                      ) : (
                        <Link to={`/activities/${activity.id}/register`}>
                          <Button size="lg" className="w-full btn-cause text-lg">
                            {activity.price_cents > 0 ? 'Pay & Register' : 'Join Campaign'}
                          </Button>
                        </Link>
                      )}
                    </>
                  )}
                  {!user && (
                    <AuthModal onSuccess={() => navigate(`/activities/${activity.id}/register`)}>
                      <Button size="lg" className="w-full btn-cause text-lg">
                        {activity.price_cents > 0 ? 'Pay & Register' : 'Join Campaign'}
                      </Button>
                    </AuthModal>
                  )}
                  <Link to="/activities">
                    <Button variant="outline" className="w-full hover:border-cause-orange hover:text-cause-orange">
                      Back to Campaigns
                    </Button>
                  </Link>
                </div>
              </div>
            </div>
          </div>

          {/* Registered Users Section - Only visible to activity creator */}
          {user && activity.creator_id === user.id && (
            <div className="card-glass rounded-3xl overflow-hidden mb-8 animate-slide-up">
              <div className="p-6 sm:p-8">
                <div className="flex items-center gap-3 mb-6">
                  <div className="gradient-accent rounded-full p-2">
                    <Users className="w-5 h-5 text-white" />
                  </div>
                  <h2 className="text-2xl font-bold text-foreground">Registered Participants</h2>
                  <Badge variant="secondary" className="ml-auto">
                    {registeredUsers.length} {registeredUsers.length === 1 ? 'user' : 'users'}
                  </Badge>
                </div>

                {loadingRegistrations ? (
                  <div className="flex justify-center py-8">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                  </div>
                ) : registeredUsers.length === 0 ? (
                  <div className="text-center py-12 bg-secondary/20 rounded-2xl">
                    <Users className="w-12 h-12 text-muted-foreground mx-auto mb-3 opacity-50" />
                    <p className="text-muted-foreground text-lg">No participants registered yet</p>
                    <p className="text-sm text-muted-foreground mt-2">Share this campaign to get more participants!</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                    {registeredUsers.map((registration) => (
                      <button
                        key={registration.id}
                        onClick={() => navigate(`/profile/${registration.username || registration.user_id}`)}
                        className="flex flex-col items-center gap-3 p-4 bg-secondary/20 rounded-2xl hover:bg-secondary/40 transition-all duration-300 hover:scale-105 cursor-pointer group"
                      >
                        <Avatar className="w-16 h-16 border-2 border-cause-orange/20 group-hover:border-cause-orange/60 transition-colors">
                          <AvatarImage src={`https://api.dicebear.com/7.x/initials/svg?seed=${registration.display_name || 'User'}`} />
                          <AvatarFallback className="bg-gradient-accent text-white text-lg font-bold">
                            {(registration.display_name || 'U').charAt(0).toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <div className="text-center w-full">
                          <p className="font-semibold text-sm text-foreground truncate group-hover:text-cause-orange transition-colors">
                            {registration.display_name || 'Unknown'}
                          </p>
                          {registration.username && (
                            <p className="text-xs text-muted-foreground truncate">
                              @{registration.username}
                            </p>
                          )}
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Comments Section */}
          <div className="card-glass rounded-3xl overflow-hidden animate-slide-up">
            <div className="p-6 sm:p-8">
              <div className="flex items-center gap-3 mb-6">
                <div className="gradient-accent rounded-full p-2">
                  <MessageCircle className="w-5 h-5 text-white" />
                </div>
                <h2 className="text-2xl font-bold text-foreground">Discussion</h2>
              </div>
              
              {user && (
                <div className="mb-8 p-6 bg-secondary/20 rounded-2xl">
                  <Textarea
                    value={newComment}
                    onChange={(e) => setNewComment(e.target.value)}
                    placeholder="Share your thoughts about this campaign..."
                    className="min-h-[100px] mb-4 border-0 bg-white/50 focus:bg-white transition-colors"
                  />
                  <Button
                    onClick={submitComment}
                    disabled={!newComment.trim() || isSubmittingComment}
                    className="btn-cause"
                  >
                    <Send className="w-4 h-4 mr-2" />
                    Post Comment
                  </Button>
                </div>
              )}

              <div className="space-y-6">
                {comments.length === 0 ? (
                  <div className="text-center py-12">
                    <div className="text-6xl mb-4">💬</div>
                    <p className="text-muted-foreground text-lg">
                      No comments yet. Be the first to share your thoughts!
                    </p>
                  </div>
                ) : (
                  comments.map((comment, index) => (
                    <div key={comment.id} className="animate-fade-in" style={{ animationDelay: `${index * 0.1}s` }}>
                      {renderComment(comment)}
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
      <NotificationTest />
    </div>
  );
};

export default ActivityDetail;
