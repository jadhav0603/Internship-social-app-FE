// ─────────────────────────────────────────────
//  Realistic Mock Data for Home Feed
// ─────────────────────────────────────────────
import { Story, Post } from '../types';

// ── Mock Users ─────────────────────────────────
const users = [
  {
    id: 'u1',
    username: 'alex.design',
    displayName: 'Alex Morgan',
    avatarUrl: 'https://i.pravatar.cc/150?img=8',
    isVerified: true,
  },
  {
    id: 'u2',
    username: 'nova_lens',
    displayName: 'Nova Chen',
    avatarUrl: 'https://i.pravatar.cc/150?img=5',
    isVerified: false,
  },
  {
    id: 'u3',
    username: 'kai.travels',
    displayName: 'Kai Patel',
    avatarUrl: 'https://i.pravatar.cc/150?img=12',
    isVerified: true,
  },
  {
    id: 'u4',
    username: 'luna.art',
    displayName: 'Luna Reyes',
    avatarUrl: 'https://i.pravatar.cc/150?img=9',
    isVerified: false,
  },
  {
    id: 'u5',
    username: 'sam_studios',
    displayName: 'Sam Wright',
    avatarUrl: 'https://i.pravatar.cc/150?img=15',
    isVerified: true,
  },
  {
    id: 'u6',
    username: 'zara.vibes',
    displayName: 'Zara Kim',
    avatarUrl: 'https://i.pravatar.cc/150?img=3',
    isVerified: false,
  },
  {
    id: 'me',
    username: 'you',
    displayName: 'Your Story',
    avatarUrl: 'https://i.pravatar.cc/150?img=33',
    isVerified: false,
  },
];

// ── Mock Stories ───────────────────────────────
export const MOCK_STORIES: Story[] = [
  {
    id: 's0',
    user: users[6],
    isViewed: false,
    isOwn: true,
    previewUrl: 'https://picsum.photos/seed/own/200/200',
    hasActiveStory: false,
  },
  {
    id: 's1',
    user: users[0],
    isViewed: false,
    previewUrl: 'https://picsum.photos/seed/s1/200/200',
    hasActiveStory: true,
  },
  {
    id: 's2',
    user: users[1],
    isViewed: false,
    previewUrl: 'https://picsum.photos/seed/s2/200/200',
    hasActiveStory: true,
  },
  {
    id: 's3',
    user: users[2],
    isViewed: true,
    previewUrl: 'https://picsum.photos/seed/s3/200/200',
    hasActiveStory: true,
  },
  {
    id: 's4',
    user: users[3],
    isViewed: false,
    previewUrl: 'https://picsum.photos/seed/s4/200/200',
    hasActiveStory: true,
  },
  {
    id: 's5',
    user: users[4],
    isViewed: true,
    previewUrl: 'https://picsum.photos/seed/s5/200/200',
    hasActiveStory: true,
  },
  {
    id: 's6',
    user: users[5],
    isViewed: false,
    previewUrl: 'https://picsum.photos/seed/s6/200/200',
    hasActiveStory: true,
  },
];

// ── Mock Posts ─────────────────────────────────
export const MOCK_POSTS: Post[] = [
  {
    id: 'p1',
    user: users[0],
    postType: 'image',
    location: 'Tokyo, Japan 🗾',
    imageUrl: 'https://picsum.photos/seed/post1/800/800',
    caption: 'Every corner of this city breathes creativity. Lost in the lights of Tokyo for the third time and still discovering new magic. ✨',
    likesCount: 4821,
    commentsCount: 312,
    sharesCount: 89,
    isLiked: false,
    isBookmarked: false,
    createdAt: '2h ago',
    aspectRatio: 1,
  },
  {
    id: 'p2',
    user: users[1],
    postType: 'image',
    location: 'Santorini, Greece 🇬🇷',
    imageUrl: 'https://picsum.photos/seed/post2/800/800',
    caption: 'Blue domes and golden sunsets. Some places just reset your entire soul 🌅 #travel #santorini',
    likesCount: 11_200,
    commentsCount: 548,
    sharesCount: 204,
    isLiked: true,
    isBookmarked: true,
    createdAt: '5h ago',
    aspectRatio: 1,
  },
  {
    id: 'p3',
    user: users[2],
    postType: 'image',
    location: 'New York, USA 🗽',
    imageUrl: 'https://picsum.photos/seed/post3/800/800',
    caption: 'Concrete jungle never sleeps. Neither do I. Grinding through the city that never stops. 🌆',
    likesCount: 3_405,
    commentsCount: 198,
    sharesCount: 45,
    isLiked: false,
    isBookmarked: false,
    createdAt: '8h ago',
    aspectRatio: 1,
  },
  {
    id: 'p4',
    user: users[3],
    postType: 'image',
    location: 'Paris, France 🇫🇷',
    imageUrl: 'https://picsum.photos/seed/post4/800/800',
    caption: 'Art is not what you see but what you make others see 🎨 From the Louvre with love.',
    likesCount: 7_890,
    commentsCount: 421,
    sharesCount: 137,
    isLiked: false,
    isBookmarked: true,
    createdAt: '12h ago',
    aspectRatio: 1,
  },
  {
    id: 'p5',
    user: users[4],
    postType: 'image',
    location: 'Bali, Indonesia 🌴',
    imageUrl: 'https://picsum.photos/seed/post5/800/800',
    caption: 'Sunrise at the rice terraces hit different. Everything felt still. Everything felt right. 🌄',
    likesCount: 19_340,
    commentsCount: 872,
    sharesCount: 512,
    isLiked: true,
    isBookmarked: false,
    createdAt: '1d ago',
    aspectRatio: 1,
  },
  {
    id: 'p6',
    user: users[5],
    postType: 'image',
    location: 'Kyoto, Japan 🍁',
    imageUrl: 'https://picsum.photos/seed/post6/800/800',
    caption: 'Autumn in Kyoto is a love letter written in red and gold. 🍂',
    likesCount: 6_211,
    commentsCount: 299,
    sharesCount: 88,
    isLiked: false,
    isBookmarked: false,
    createdAt: '2d ago',
    aspectRatio: 1,
  },
];

export function formatLikesCount(count: number): string {
  if (count >= 1_000_000) return `${(count / 1_000_000).toFixed(1)}M`;
  if (count >= 1_000)     return `${(count / 1_000).toFixed(1)}K`;
  return count.toString();
}
