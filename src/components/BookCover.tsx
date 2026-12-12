import { useState } from 'react';
import { BookOpen } from 'lucide-react';
import type { Book } from '../types';

const PALETTES: Record<string, { bg: string; accent: string; text: string; spine: string }> = {
  forest: {
    bg: 'from-[#145442] to-[#0E3A2D]',
    accent: '#F4CB72',
    text: '#F8F7F2',
    spine: 'bg-[#0C3126]',
  },
  amber: {
    bg: 'from-[#D99B38] to-[#A66E1B]',
    accent: '#FFF6E0',
    text: '#FFFDF8',
    spine: 'bg-[#8B5912]',
  },
  emerald: {
    bg: 'from-[#28765B] to-[#194E3C]',
    accent: '#F4CB72',
    text: '#F8F7F2',
    spine: 'bg-[#133D2E]',
  },
  terracotta: {
    bg: 'from-[#9C4A36] to-[#6E3021]',
    accent: '#F5D6A8',
    text: '#FFF9F4',
    spine: 'bg-[#562418]',
  },
  indigo: {
    bg: 'from-[#253659] to-[#162138]',
    accent: '#F4CB72',
    text: '#F3F5FA',
    spine: 'bg-[#101829]',
  },
  slate: {
    bg: 'from-[#2C3531] to-[#1A201E]',
    accent: '#D4DCD7',
    text: '#F5F7F6',
    spine: 'bg-[#121614]',
  },
  gold: {
    bg: 'from-[#C8963E] to-[#8C6520]',
    accent: '#145442',
    text: '#FFFDF8',
    spine: 'bg-[#715017]',
  },
  teal: {
    bg: 'from-[#1E605B] to-[#123F3C]',
    accent: '#F4CB72',
    text: '#F4F9F8',
    spine: 'bg-[#0D2E2C]',
  },
};

interface BookCoverProps {
  book: Pick<Book, 'title' | 'author' | 'category' | 'coverUrl' | 'coverPalette'>;
  className?: string;
}

export function BookCover({ book, className = 'aspect-[3/4] w-full' }: BookCoverProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const palette = PALETTES[book.coverPalette || 'forest'] || PALETTES.forest;
  const showImage = Boolean(book.coverUrl) && !imgFailed;

  if (showImage) {
    return (
      <div
        className={`relative overflow-hidden rounded-lg bg-[#EBE9DF] dark:bg-[#1A2E26] ${className}`}
      >
        <img
          src={book.coverUrl}
          alt={`Cover of ${book.title} by ${book.author}`}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
      </div>
    );
  }

  return (
    <div
      className={`relative flex overflow-hidden rounded-lg bg-gradient-to-br ${palette.bg} shadow-inner ${className}`}
    >
      <div className={`w-2.5 shrink-0 ${palette.spine} opacity-80`} />
      <div className="flex flex-1 flex-col justify-between p-4">
        <div className="flex items-center justify-between gap-2">
          <span
            className="text-[11px] font-medium tracking-wider uppercase opacity-80"
            style={{ color: palette.accent }}
          >
            {book.category}
          </span>
          <BookOpen className="h-3.5 w-3.5 opacity-70" style={{ color: palette.accent }} />
        </div>

        <div className="my-auto py-2">
          <div
            className="mb-2 h-px w-8 opacity-50"
            style={{ backgroundColor: palette.accent }}
          />
          <h4
            className="font-serif text-base font-semibold leading-snug line-clamp-3"
            style={{ color: palette.text }}
          >
            {book.title}
          </h4>
        </div>

        <div>
          <p
            className="text-xs font-medium opacity-85 truncate"
            style={{ color: palette.text }}
          >
            {book.author}
          </p>
        </div>
      </div>
    </div>
  );
}
