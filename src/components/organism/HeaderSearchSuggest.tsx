import type { ProductSearchScope } from "@/gql/query/product/useProductSearchQuery";
import { cn } from "@nextui-org/react";
import { Skeleton } from "skullet/react";

export type SuggestProduct = {
  id: number;
  name?: string | null;
  summary?: string | null;
  category1?: string | null;
  category2?: string | null;
  category3?: string | null;
  price?: number | null;
  thumbnailImage?: string | null;
};

const SCOPE_LABELS: { scope: ProductSearchScope; label: string }[] = [
  { scope: "domestic", label: "국내" },
  { scope: "jeju", label: "제주" },
  { scope: "overseas", label: "해외" },
];

const DEFAULT_THUMBNAIL = "/images/logo/golf_img1.png";

// 첫 검색 결과가 오기 전 skullet 이 모양을 재는 샘플
const SAMPLE_PRODUCTS: SuggestProduct[] = [
  { id: -1, name: "샘플골프장CC 1박2일", category2: "제주도", price: 250000 },
  { id: -2, name: "샘플컨트리클럽", category2: "경기도", price: 180000 },
  { id: -3, name: "샘플리조트CC+샘플CC", category2: "강원도", price: 320000 },
];

function Highlight({ text, keyword }: { text: string; keyword: string }) {
  const q = keyword.trim();
  if (!q) return <>{text}</>;
  const index = text.toLowerCase().indexOf(q.toLowerCase());
  if (index < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, index)}
      <span className="text-[#0082b2] font-bold">
        {text.slice(index, index + q.length)}
      </span>
      {text.slice(index + q.length)}
    </>
  );
}

function regionLabel(product: SuggestProduct) {
  return [product.category2, product.category3]
    .map((value) => value?.trim())
    .filter(Boolean)
    .join(" · ");
}

type HeaderSearchSuggestProps = {
  keyword: string;
  products: SuggestProduct[];
  countsByScope: Record<ProductSearchScope, number | undefined>;
  totalCount: number | undefined;
  isLoading: boolean;
  activeIndex: number;
  onHoverIndex: (index: number) => void;
  onSelectProduct: (product: SuggestProduct) => void;
  onSelectScope: (scope: ProductSearchScope) => void;
  onShowAll: () => void;
  isMobile: boolean;
};

export default function HeaderSearchSuggest({
  keyword,
  products,
  countsByScope,
  totalCount,
  isLoading,
  activeIndex,
  onHoverIndex,
  onSelectProduct,
  onSelectScope,
  onShowAll,
  isMobile,
}: HeaderSearchSuggestProps) {
  const isEmpty = !isLoading && products.length === 0;
  // 첫 결과가 오기 전에는 샘플을 그리고 skullet 이 그 모양대로 스켈레톤을 덮는다
  const isFirstLoading = isLoading && products.length === 0;
  const items = isFirstLoading ? SAMPLE_PRODUCTS : products;

  return (
    <div
      role="listbox"
      id="header-search-suggest"
      className={cn(
        "absolute left-0 right-0 top-full z-[110] mt-2 overflow-hidden rounded-2xl border border-[#e4e4e4] bg-white shadow-[0_8px_24px_rgba(0,0,0,0.12)]",
        isMobile ? "" : "w-[420px] left-auto"
      )}
      // 입력창 blur보다 먼저 클릭이 처리되도록 포커스 이동을 막는다
      onMouseDown={(e) => e.preventDefault()}
    >
      {/* 요약: 총 개수 + 범위별 개수 */}
      <div className="flex items-center justify-between gap-2 border-b border-[#f0f0f0] px-4 py-3">
        <p className="text-sm text-[#333] truncate">
          <span className="font-bold text-[#004964]">
            &quot;{keyword}&quot;
          </span>{" "}
          {totalCount === undefined ? (
            <span className="text-[#999]">검색 중…</span>
          ) : (
            <>
              검색결과 <span className="font-bold">{totalCount}</span>개
            </>
          )}
        </p>
        <div className="flex shrink-0 gap-1">
          {SCOPE_LABELS.map(({ scope, label }) => {
            const count = countsByScope[scope];
            const disabled = !count;
            return (
              <button
                key={scope}
                type="button"
                disabled={disabled}
                onClick={() => onSelectScope(scope)}
                className={cn(
                  "rounded-full border px-2 py-0.5 text-xs",
                  disabled
                    ? "border-[#eee] text-[#bbb]"
                    : "border-[#cfe3ea] text-[#004964] hover:bg-[#f0f7fa]"
                )}
              >
                {label} {count ?? "-"}
              </button>
            );
          })}
        </div>
      </div>

      {/* 상품 목록: 첫 로딩은 skullet 스켈레톤, 재검색 중에는 이전 결과를 흐리게 유지 */}
      {isEmpty ? (
        <p className="px-4 py-6 text-center text-sm text-[#999]">
          검색결과가 없습니다. 다른 검색어를 입력해보세요.
        </p>
      ) : (
        <Skeleton
          loading={isFirstLoading}
          id="header-search-suggest"
          label="검색결과를 불러오는 중"
        >
          {
            <ul className={cn("py-1", isLoading && "opacity-60")}>
              {items.map((product, index) => (
                <li
                  key={product.id}
                  role="option"
                  aria-selected={index === activeIndex}
                  onMouseEnter={() => onHoverIndex(index)}
                  onClick={() => onSelectProduct(product)}
                  className={cn(
                    "flex cursor-pointer items-center gap-3 px-4 py-2",
                    index === activeIndex && "bg-[#f3f8fa]"
                  )}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={product.thumbnailImage || DEFAULT_THUMBNAIL}
                    alt=""
                    className="h-12 w-12 shrink-0 rounded-lg object-cover bg-[#f0f0f0]"
                    onError={(e) => {
                      e.currentTarget.src = DEFAULT_THUMBNAIL;
                    }}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-[#222]">
                      <Highlight text={product.name ?? ""} keyword={keyword} />
                    </p>
                    <p className="truncate text-xs text-[#888]">
                      {regionLabel(product) || product.summary}
                    </p>
                  </div>
                  {typeof product.price === "number" && product.price > 0 && (
                    <p className="shrink-0 text-sm font-bold text-[#0082b2]">
                      {product.price.toLocaleString()}원~
                    </p>
                  )}
                </li>
              ))}
            </ul>
          }
        </Skeleton>
      )}

      {/* 전체 보기 */}
      <button
        type="button"
        onClick={onShowAll}
        className={cn(
          "flex w-full items-center justify-center gap-1 border-t border-[#f0f0f0] py-3 text-sm font-semibold text-[#004964] hover:bg-[#f7fafb]",
          activeIndex === products.length && "bg-[#f3f8fa]"
        )}
      >
        검색결과 전체보기 →
      </button>
    </div>
  );
}
