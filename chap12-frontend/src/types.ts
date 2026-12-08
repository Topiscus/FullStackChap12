export interface User {
  id: number;
  username: string;
  email: string;
  role: 'ADMIN' | 'USER' | string;
  createdAt?: string;
}

export interface Profile {
  id: number;
  bio: string;
  avatar: string | null;
  userId: number;
}

export interface Category {
  id: number;
  name: string;
}

export interface Post {
  id: number;
  title: string;
  content: string | null;
  summary?: string | null;
  published?: boolean;
  views?: number;
  authorId?: number;
  createdAt?: string;
  updatedAt?: string;
  author?: {
    id: number;
    username: string;
  };
  categories?: Category[];
}

export interface ProfileUser extends User {
  profile: Profile | null;
}

export interface UserProfile extends ProfileUser {
  posts: Post[];
}

export interface PostList {
  data: Post[];
  categories: Category[];
  meta: {
    total: number;
    page: number;
    totalPages: number;
  };
}

export interface LoginResponse {
  user: User;
  accessToken: string;
}
