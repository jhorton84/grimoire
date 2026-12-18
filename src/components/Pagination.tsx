import { pageItems } from '../scryfall/pages.ts'

interface Props {
  page: number
  totalPages: number
  disabled: boolean
  onPage: (page: number) => void
}

export default function Pagination({ page, totalPages, disabled, onPage }: Props) {
  if (totalPages <= 1) return null

  return (
    <nav className="pages" aria-label="Result pages">
      <button
        id="page-previous"
        type="button"
        aria-label="Previous page"
        disabled={disabled || page <= 1}
        onClick={() => onPage(page - 1)}
      >
        ‹
      </button>
      {pageItems(page, totalPages).map((item, index) =>
        item === 'gap' ? (
          <span key={`gap-${index}`} className="pages-gap" aria-hidden="true">
            …
          </span>
        ) : (
          <button
            key={item}
            type="button"
            aria-label={`Page ${item}`}
            aria-current={item === page ? 'page' : undefined}
            disabled={disabled}
            onClick={() => onPage(item)}
          >
            {item}
          </button>
        ),
      )}
      <button
        id="page-next"
        type="button"
        aria-label="Next page"
        disabled={disabled || page >= totalPages}
        onClick={() => onPage(page + 1)}
      >
        ›
      </button>
    </nav>
  )
}
