import gqlClient from "@/gql/gqlClient";
import { ProductSearchSuggestQuery } from "@/gql/query/product/crud";
import { useProductSearchScopeCounts } from "@/gql/query/product/useProductSearchQuery";
import { useQuery } from "@tanstack/react-query";
import { useDebounceValue } from "usehooks-ts";

const SUGGEST_SIZE = 6;
const DEBOUNCE_MS = 250;

// 헤더 검색창 자동완성: 입력이 멈추면 상위 상품 몇 개와 범위별 개수를 가져온다.
export function useProductSearchSuggest(keyword: string) {
  const [debounced] = useDebounceValue(keyword.trim(), DEBOUNCE_MS);
  const enabled = debounced.length > 0;

  const productsQuery = useQuery({
    queryKey: ["productSearchSuggest", debounced],
    enabled,
    keepPreviousData: true,
    staleTime: 60_000,
    queryFn: async () => {
      const response = await gqlClient.request(ProductSearchSuggestQuery, {
        first: SUGGEST_SIZE,
        searchQuery: debounced,
      });
      return (
        response.productList.edges
          .map((edge) => edge?.node)
          .filter((node): node is NonNullable<typeof node> => Boolean(node))
      );
    },
  });

  const { countsByScope, totalCount } = useProductSearchScopeCounts(
    enabled ? debounced : ""
  );

  return {
    debouncedKeyword: debounced,
    // 입력 중이라 아직 요청 전이면 로딩으로 본다
    isLoading:
      keyword.trim() !== debounced || (enabled && productsQuery.isLoading),
    products: enabled ? productsQuery.data ?? [] : [],
    countsByScope,
    totalCount,
  };
}
