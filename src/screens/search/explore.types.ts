import {Reel} from '../../store/reelsStore';
import {Post} from '../../types';

export type ExploreTileKind = 'post' | 'reel';
export type ExploreTileVariant = 'compact' | 'tall' | 'hero';

export type ExploreItem = {
  id: string;
  contentId: string;
  type: ExploreTileKind;
  variant: ExploreTileVariant;
  span: 1 | 2;
  aspectRatio: number;
  imageUri?: string;
  title: string;
  subtitle?: string;
  location?: string;
  post?: Post;
  reel?: Reel;
};
