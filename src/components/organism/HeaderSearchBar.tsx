import type { ProductSearchScope } from "@/gql/query/product/useProductSearchQuery";
import { useProductSearchSuggest } from "@/gql/query/product/useProductSearchSuggest";
import HeaderSearchSuggest, {
  type SuggestProduct,
} from "@component/organism/HeaderSearchSuggest";
import { Input } from "@nextui-org/react";
import Image from "next/image";
import { useRouter } from "next/router";
import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from "react";

type HeaderSearchBarProps = {
  variant: "desktop" | "mobile";
};

export default function HeaderSearchBar({ variant }: HeaderSearchBarProps) {
  const router = useRouter();
  const [keyword, setKeyword] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  // 키보드로 고른 항목. products.length 는 "전체보기" 버튼, -1 은 선택 없음
  const [activeIndex, setActiveIndex] = useState(-1);
  const containerRef = useRef<HTMLFormElement>(null);

  const { products, countsByScope, totalCount, isLoading } =
    useProductSearchSuggest(keyword);

  const trimmed = keyword.trim();
  const showSuggest = isOpen && trimmed.length > 0;

  useEffect(() => {
    setActiveIndex(-1);
  }, [trimmed]);

  // 바깥 클릭 시 닫기
  useEffect(() => {
    if (!isOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (!containerRef.current?.contains(e.target as Node)) setIsOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [isOpen]);

  // 페이지 이동 시 닫기
  useEffect(() => {
    const close = () => setIsOpen(false);
    router.events.on("routeChangeStart", close);
    return () => router.events.off("routeChangeStart", close);
  }, [router.events]);

  const reset = () => {
    setKeyword("");
    setIsOpen(false);
    setActiveIndex(-1);
  };

  const goToSearch = (scope?: ProductSearchScope) => {
    if (!trimmed) return;
    const scopeParam = scope ? `&scope=${scope}` : "";
    reset();
    router.push(`/search?q=${encodeURIComponent(trimmed)}${scopeParam}`);
  };

  const goToProduct = (product: SuggestProduct) => {
    reset();
    router.push(`/detail/${product.id}`);
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (showSuggest && activeIndex >= 0 && activeIndex < products.length) {
      goToProduct(products[activeIndex]);
      return;
    }
    goToSearch();
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Escape") {
      setIsOpen(false);
      return;
    }
    if (!showSuggest) return;
    const lastIndex = products.length; // 전체보기 버튼
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((i) => (i >= lastIndex ? 0 : i + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((i) => (i <= 0 ? lastIndex : i - 1));
    }
  };

  const isMobile = variant === "mobile";

  return (
    <form
      ref={containerRef}
      onSubmit={onSubmit}
      className={
        isMobile
          ? "relative w-full bg-white py-3"
          : "relative flex items-center shrink-0 self-end"
      }
    >
      <div
        className={
          isMobile
            ? "flex w-full items-center gap-1 border-2 border-[#004964] rounded-full px-3 bg-white"
            : "flex h-[60px] w-[360px] items-center gap-1 border-2 border-[#004964] rounded-full px-3 bg-white"
        }
      >
        <Input
          aria-label="상품 검색"
          aria-autocomplete="list"
          aria-controls="header-search-suggest"
          aria-expanded={showSuggest}
          autoComplete="off"
          placeholder="상품명을 검색해보세요"
          value={keyword}
          onValueChange={(value) => {
            setKeyword(value);
            setIsOpen(true);
          }}
          onFocus={() => setIsOpen(true)}
          onKeyDown={onKeyDown}
          size={isMobile ? "sm" : "md"}
          variant="flat"
          classNames={{
            base: "flex-1 min-w-0",
            inputWrapper: [
              "border-0 shadow-none h-10 min-h-10 py-0 bg-transparent",
              "group-data-[focus=true]:border-0 group-data-[focus=true]:ring-0 group-data-[focus=true]:ring-offset-0 group-data-[focus=true]:shadow-none",
              "data-[hover=true]:bg-transparent group-data-[focus=true]:bg-transparent",
            ],
            input: [
              isMobile ? "text-sm leading-none" : "text-base leading-none",
              "!outline-none !ring-transparent focus:outline-none",
            ],
          }}
          className="flex-1"
        />
        <button
          type="submit"
          aria-label="검색"
          className="flex h-10 w-10 items-center justify-center shrink-0 rounded-full hover:bg-[#f0f0f0]"
        >
          <Image
            src="/icons/search.webp"
            alt=""
            width={isMobile ? 22 : 28}
            height={isMobile ? 22 : 28}
          />
        </button>
      </div>

      {showSuggest && (
        <HeaderSearchSuggest
          keyword={trimmed}
          products={products as SuggestProduct[]}
          countsByScope={countsByScope}
          totalCount={totalCount}
          isLoading={isLoading}
          activeIndex={activeIndex}
          onHoverIndex={setActiveIndex}
          onSelectProduct={goToProduct}
          onSelectScope={goToSearch}
          onShowAll={() => goToSearch()}
          isMobile={isMobile}
        />
      )}
    </form>
  );
}
