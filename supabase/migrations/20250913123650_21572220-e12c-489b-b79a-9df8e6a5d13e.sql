-- 1. 首先删除现有的表（保持数据完整性）
DROP TABLE IF EXISTS public.activity_registrations CASCADE;
DROP TABLE IF EXISTS public.comments CASCADE;
DROP TABLE IF EXISTS public.activities CASCADE;
DROP TABLE IF EXISTS public.pets CASCADE;
DROP TABLE IF EXISTS public.profiles CASCADE;

-- 2. 重新创建正确的表结构

-- profiles（业务用户信息，auth.users 扩展）
CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username text UNIQUE,
  display_name text,
  avatar_url text,
  bio text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- activities（活动表）
CREATE TABLE public.activities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text,
  activity_date timestamptz NOT NULL,
  location text NOT NULL,
  max_participants int,
  creator_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  image_url text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- registrations（报名表）
CREATE TABLE public.registrations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  activity_id uuid NOT NULL REFERENCES public.activities(id) ON DELETE CASCADE,
  owner_name text NOT NULL,
  phone text,
  emergency_contact text,
  special_notes text,
  created_at timestamptz DEFAULT now(),
  UNIQUE (user_id, activity_id)
);

-- comments（评论表）
CREATE TABLE public.comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  activity_id uuid NOT NULL REFERENCES public.activities(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  content text NOT NULL,
  parent_comment_id uuid REFERENCES public.comments(id) ON DELETE CASCADE,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- 3. 启用 RLS
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.registrations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.comments ENABLE ROW LEVEL SECURITY;

-- 4. 创建 RLS 策略

-- profiles 策略
CREATE POLICY "read profiles" ON public.profiles FOR SELECT USING (true);
CREATE POLICY "insert own profile" ON public.profiles FOR INSERT WITH CHECK (auth.uid() = id);
CREATE POLICY "update own profile" ON public.profiles FOR UPDATE USING (auth.uid() = id);

-- activities 策略
CREATE POLICY "read activities" ON public.activities FOR SELECT USING (true);
CREATE POLICY "insert by authenticated" ON public.activities FOR INSERT WITH CHECK (auth.uid() = creator_id);
CREATE POLICY "update by creator" ON public.activities FOR UPDATE USING (auth.uid() = creator_id);
CREATE POLICY "delete by creator" ON public.activities FOR DELETE USING (auth.uid() = creator_id);

-- registrations 策略
CREATE POLICY "read registrations" ON public.registrations FOR SELECT USING (true);
CREATE POLICY "insert own registration" ON public.registrations FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "delete own registration" ON public.registrations FOR DELETE USING (auth.uid() = user_id);

-- comments 策略
CREATE POLICY "read comments" ON public.comments FOR SELECT USING (true);
CREATE POLICY "insert own comment" ON public.comments FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "update own comment" ON public.comments FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "delete own comment" ON public.comments FOR DELETE USING (auth.uid() = user_id);

-- 5. 创建触发器用于自动更新 updated_at
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_activities_updated_at
  BEFORE UPDATE ON public.activities
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_comments_updated_at
  BEFORE UPDATE ON public.comments
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- 6. 重新创建用户注册触发器
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, display_name, username)
  VALUES (
    NEW.id, 
    COALESCE(NEW.raw_user_meta_data->>'display_name', 'New User'),
    COALESCE(NEW.raw_user_meta_data->>'username', LOWER(SPLIT_PART(NEW.email, '@', 1)))
  );
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 7. 创建索引以提高查询性能
CREATE INDEX idx_activities_creator_id ON public.activities(creator_id);
CREATE INDEX idx_activities_date ON public.activities(activity_date);
CREATE INDEX idx_registrations_user_id ON public.registrations(user_id);
CREATE INDEX idx_registrations_activity_id ON public.registrations(activity_id);
CREATE INDEX idx_comments_activity_id ON public.comments(activity_id);
CREATE INDEX idx_comments_user_id ON public.comments(user_id);
CREATE INDEX idx_comments_parent_id ON public.comments(parent_comment_id);