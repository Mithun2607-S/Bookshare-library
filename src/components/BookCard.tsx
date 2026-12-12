import { CheckCircle2, Clock, Heart, Repeat } from 'lucide-react';
import type { Book } from '../types';
import { BookCover } from './BookCover';

interface BookCardProps {
  book: Book;
  isWishlisted: boolean;
  onToggleWishlist: (bookId: string) => void;
  onBorrow: (book: Book) => void;
  onSelect: (book: Book) => void;
}

export function BookCard({
  book,
  isWishlisted,
  onToggleWishlist,
  onBorrow,
  onSelect,
}: BookCardProps) {
  const isAvailable = book.availability === 'available';

  return (
    <article className="group flex flex-col rounded-2xl bg-white dark:bg-[#13221C] border border-[#E5E3D8] dark:border-[#243B32] shadow-[0_2px_12px_rgba(20,84,66,0.04)] hover:shadow-[0_10px_28px_rgba(20,84,66,0.09)] transition-all duration-200 overflow-hidden">
      <div className="relative p-3 pb-0">
        <button
          type="button"
          onClick={() => onSelect(book)}
          className="block w-full text-left focus-visible:outline-2 focus-visible:outline-[#145442] rounded-lg"
          aria-label={`View details for ${book.title}`}
        >
          <BookCover book={book} className="aspect-[3/4] w-full" />
        </button>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleWishlist(book.id);
          }}
          aria-label={isWishlisted ? `Remove ${book.title} from wishlist` : `Save ${book.title} to wishlist`}
          className={`absolute top-5 right-5 flex h-9 w-9 items-center justify-center rounded-full shadow-sm backdrop-blur-sm transition-colors ${
            isWishlisted
              ? 'bg-[#145442] text-[#F4CB72]'
              : 'bg-white/90 dark:bg-[#0D1814]/85 text-[#3B4B44] dark:text-[#CBE2D9] hover:text-[#145442]'
          }`}
        >
          <Heart className={`h-4 w-4 ${isWishlisted ? 'fill-current' : ''}`} />
        </button>
      </div>

      <div className="flex flex-1 flex-col p-4 pt-3.5">
        {/* Unboxed clean metadata line */}
        <div className="flex items-center gap-1.5 text-xs text-[#5B6B63] dark:text-[#9BB5A8]">
          <span className="font-medium text-[#28765B] dark:text-[#7ED3B2]">{book.category}</span>
          <span aria-hidden="true">·</span>
          <span>{book.condition}</span>
          {book.availableForExchange && (
            <>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 text-[#8B6318] dark:text-[#F4CB72]">
                <Repeat className="h-3 w-3" />
                Swap
              </span>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => onSelect(book)}
          className="mt-1.5 text-left focus-visible:outline-2 focus-visible:outline-[#145442] rounded"
        >
          <h3 className="font-serif text-base font-semibold text-[#145442] dark:text-[#EDF4F0] leading-snug line-clamp-1 group-hover:text-[#28765B] dark:group-hover:text-[#F4CB72] transition-colors">
            {book.title}
          </h3>
        </button>

        <p className="mt-0.5 text-sm text-[#4D5C55] dark:text-[#A9BEB4] truncate">
          {book.author}
        </p>

        <div className="mt-auto pt-4 flex items-center justify-between gap-2 border-t border-[#F0EFE7] dark:border-[#20362D]">
          <span
            className={`inline-flex items-center gap-1.5 text-xs font-medium ${
              isAvailable
                ? 'text-[#1A6B4A] dark:text-[#6EE7B7]'
                : 'text-[#B45309] dark:text-[#FBBF24]'
            }`}
          >
            {isAvailable ? (
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
            ) : (
              <Clock className="h-3.5 w-3.5 shrink-0" />
            )}
            <span>{isAvailable ? 'Available' : 'Borrowed'}</span>
          </span>

          <button
            type="button"
            disabled={!isAvailable}
            onClick={() => onBorrow(book)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              isAvailable
                ? 'bg-[#145442] text-white hover:bg-[#28765B] dark:bg-[#F4CB72] dark:text-[#145442] dark:hover:bg-[#f7d68d]'
                : 'bg-[#ECEAE0] dark:bg-[#1D3129] text-[#7B8881] dark:text-[#6B8277] cursor-not-allowed'
            }`}
          >
            {isAvailable ? 'Borrow' : 'Unavailable'}
          </button>
        </div>
      </div>
    </article>
  );
}
