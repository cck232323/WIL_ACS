-- 创建宠物档案表
CREATE TABLE public.pets (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  owner_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  breed TEXT,
  age_years INTEGER CHECK (age_years >= 0),
  age_months INTEGER CHECK (age_months >= 0 AND age_months < 12),
  gender TEXT CHECK (gender IN ('male', 'female', 'unknown')),
  weight_kg DECIMAL(5,2) CHECK (weight_kg > 0),
  size_category TEXT CHECK (size_category IN ('small', 'medium', 'large', 'extra_large')),
  personality_traits TEXT[],
  medical_notes TEXT,
  vaccination_status TEXT CHECK (vaccination_status IN ('up_to_date', 'partial', 'unknown', 'overdue')),
  is_friendly_with_dogs BOOLEAN DEFAULT true,
  is_friendly_with_cats BOOLEAN DEFAULT true,
  is_friendly_with_children BOOLEAN DEFAULT true,
  avatar_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- 创建群组表
CREATE TABLE public.groups (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  group_type TEXT CHECK (group_type IN ('breed', 'activity', 'location', 'general')) DEFAULT 'general',
  is_public BOOLEAN DEFAULT true,
  max_members INTEGER CHECK (max_members > 0),
  location TEXT,
  avatar_url TEXT,
  creator_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- 创建群组成员表
CREATE TABLE public.group_members (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  group_id UUID NOT NULL REFERENCES public.groups(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role TEXT CHECK (role IN ('admin', 'moderator', 'member')) DEFAULT 'member',
  joined_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(group_id, user_id)
);

-- 创建群组帖子表
CREATE TABLE public.group_posts (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  group_id UUID NOT NULL REFERENCES public.groups(id) ON DELETE CASCADE,
  author_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT,
  content TEXT NOT NULL,
  image_urls TEXT[],
  post_type TEXT CHECK (post_type IN ('discussion', 'announcement', 'question', 'event')) DEFAULT 'discussion',
  is_pinned BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- 启用RLS
ALTER TABLE public.pets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.group_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.group_posts ENABLE ROW LEVEL SECURITY;

-- 宠物表的RLS策略
CREATE POLICY "Users can view all pets" 
ON public.pets 
FOR SELECT 
USING (true);

CREATE POLICY "Users can create their own pets" 
ON public.pets 
FOR INSERT 
WITH CHECK (auth.uid() = owner_id);

CREATE POLICY "Users can update their own pets" 
ON public.pets 
FOR UPDATE 
USING (auth.uid() = owner_id);

CREATE POLICY "Users can delete their own pets" 
ON public.pets 
FOR DELETE 
USING (auth.uid() = owner_id);

-- 群组表的RLS策略
CREATE POLICY "Users can view public groups" 
ON public.groups 
FOR SELECT 
USING (is_public = true OR creator_id = auth.uid());

CREATE POLICY "Authenticated users can create groups" 
ON public.groups 
FOR INSERT 
WITH CHECK (auth.uid() = creator_id);

CREATE POLICY "Group creators can update their groups" 
ON public.groups 
FOR UPDATE 
USING (auth.uid() = creator_id);

CREATE POLICY "Group creators can delete their groups" 
ON public.groups 
FOR DELETE 
USING (auth.uid() = creator_id);

-- 群组成员表的RLS策略
CREATE POLICY "Users can view group memberships" 
ON public.group_members 
FOR SELECT 
USING (true);

CREATE POLICY "Users can join groups" 
ON public.group_members 
FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can leave groups" 
ON public.group_members 
FOR DELETE 
USING (auth.uid() = user_id);

-- 群组帖子表的RLS策略
CREATE POLICY "Users can view posts in public groups" 
ON public.group_posts 
FOR SELECT 
USING (
  EXISTS (
    SELECT 1 FROM public.groups 
    WHERE groups.id = group_posts.group_id 
    AND groups.is_public = true
  )
);

CREATE POLICY "Group members can create posts" 
ON public.group_posts 
FOR INSERT 
WITH CHECK (
  auth.uid() = author_id AND
  EXISTS (
    SELECT 1 FROM public.group_members 
    WHERE group_members.group_id = group_posts.group_id 
    AND group_members.user_id = auth.uid()
  )
);

CREATE POLICY "Post authors can update their posts" 
ON public.group_posts 
FOR UPDATE 
USING (auth.uid() = author_id);

CREATE POLICY "Post authors can delete their posts" 
ON public.group_posts 
FOR DELETE 
USING (auth.uid() = author_id);

-- 创建触发器更新时间戳
CREATE TRIGGER update_pets_updated_at
BEFORE UPDATE ON public.pets
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_groups_updated_at
BEFORE UPDATE ON public.groups
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_group_posts_updated_at
BEFORE UPDATE ON public.group_posts
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- 创建索引提升查询性能
CREATE INDEX idx_pets_owner_id ON public.pets(owner_id);
CREATE INDEX idx_pets_breed ON public.pets(breed);
CREATE INDEX idx_pets_size_category ON public.pets(size_category);
CREATE INDEX idx_groups_type ON public.groups(group_type);
CREATE INDEX idx_groups_location ON public.groups(location);
CREATE INDEX idx_group_members_group_id ON public.group_members(group_id);
CREATE INDEX idx_group_members_user_id ON public.group_members(user_id);
CREATE INDEX idx_group_posts_group_id ON public.group_posts(group_id);
CREATE INDEX idx_group_posts_author_id ON public.group_posts(author_id);