import { Tag } from './tag';
import { User } from './user';

export interface Meme {
  id: string;
  title: string;
  description?: string;
  image: string;
  views: number;
  likes: number;
  user_created: string | User; // Peut être un ID ou l'objet User peuplé
  date_created: string;
  date_updated?: string;
  tags?: any[]; // Format flexible pour gérer MemeTag ou Tag directement
  status: 'published' | 'draft' | 'archived';
  // Propriétés ajoutées côté frontend
  user_name?: string;
  user_avatar?: string;
  isLiked?: boolean;
}

export interface MemeTag {
  id: string;
  memes_id: string;
  tags_id: string | Tag; // Peut être un ID ou l'objet Tag peuplé
}

export interface MemeLike {
  id: string;
  meme_id: string | Meme;
  user_id: string | User;
  date_created: string;
}

export interface CreateMemeData {
  title: string;
  image: File;
  tags?: string[];
  status?: 'published' | 'draft';
}
