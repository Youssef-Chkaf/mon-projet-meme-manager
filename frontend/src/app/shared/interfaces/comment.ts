import { User } from './user';

export interface Comment {
  id: number;
  meme_id: number;
  user_created: string | User;
  date_created: string;
  content: string;
}

export interface CreateCommentData {
  meme_id: string; // The backend might expect integer if schema says so, but usually API handles string->int
  content: string;
}
