export interface Video {
  id: string;
  title: string;
  description: string;
  category: string;
  tags: string[];
  creatorName: string;
  url: string; // Firebase Storage URL
  embedCode: string; // YouTube/Iframe Embed HTML or URL
  videoType: 'long' | 'short';
  thumbnailUrl: string; // Firebase Storage thumbnail image URL
  duration: string; // e.g., "12:34"
  viewsCount: number;
  likesCount: number;
  bookmarksCount: number;
  createdAt: any; // Timestamp
  ownerId: string;
  videoFile?: Blob | File; // Temporary binary for local IndexedDB persistence
  thumbnailFile?: Blob | File; // Temporary binary for local IndexedDB persistence
}

export interface Ad {
  id: string;
  htmlCode: string;
  creatorName: string;
  createdAt: any; // Timestamp
  ownerId: string;
}

export interface Comment {
  id: string;
  videoId: string;
  userId: string;
  userName: string;
  userAvatar: string;
  text: string;
  createdAt: any; // Timestamp
}

export interface WatchHistory {
  id: string;
  userId: string;
  videoId: string;
  watchedAt: any; // Timestamp
  progressSeconds: number;
  durationSeconds: number;
}

export interface Like {
  id: string; // userId_videoId
  userId: string;
  videoId: string;
  createdAt: any; // Timestamp
}

export interface Bookmark {
  id: string; // userId_videoId
  userId: string;
  videoId: string;
  createdAt: any; // Timestamp
}

export type TabType = 'home' | 'shorts' | 'plus' | 'ads' | 'you';
