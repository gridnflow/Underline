export type Book = {
  id: string;
  title: string;
  author?: string;
  createdAt: number;
};

export type Quote = {
  id: string;
  text: string;
  bookId?: string;
  bookTitle?: string;
  author?: string;
  page?: string;
  createdAt: number;
};

export type CardVariant = {
  hook: string;
  quote: string;
  source: string;
  comment: string;
  hashtags: string[];
};

export type Theme = {
  title: string;
  variants: CardVariant[];
};

export type Draft = {
  id: string;
  themes: Theme[];
  createdAt: number;
};
