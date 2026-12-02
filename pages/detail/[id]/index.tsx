import { ProductByIdQuery } from "@/gql/query/product/crud";
import { SkeletonBoundary } from "@component/error/SkeletonBoundary";
import { GolfDetailSample } from "@component/page/GolfDetailSample";
import { 골프상세Page } from "@component/page/골프상세Page";
import {
  QueryClient,
  dehydrate,
  type DehydratedState,
} from "@tanstack/react-query";
import { execute } from "graphql";
import type { GetServerSideProps } from "next";
import Head from "next/head";
import { useRouter } from "next/router";
import { schema } from "../../../src/gql/schema";
import prisma from "../../../src/lib/prisma";
import { getProductDisplayName } from "../../../src/utils/format/getProductDisplayName";

const SITE_URL = "https://www.31golf.com";
const SITE_NAME = "31골프";
const DEFAULT_TITLE = "국내/해외골프는 역시 31골프";
const DEFAULT_DESCRIPTION =
  "국내·제주·해외 골프 투어 전문 31골프. 골프장 예약과 맞춤 견적을 한 번에.";

type Seo = {
  title: string;
  description: string;
  image: string | null;
  url: string;
};

type DetailProps = {
  data: {
    productImageList: {
      id: number;
      productId: number;
      name: string;
      url: string;
    }[];
  };
  seo: Seo;
  dehydratedState: DehydratedState;
};

function Detail({ data: { productImageList }, seo }: DetailProps) {
  const router = useRouter();
  const { id } = router.query;

  return (
    <div className="flex flex-col items-center w-full h-full">
      <Head>
        <title>{seo.title}</title>
        <meta name="description" content={seo.description} />
        <link rel="canonical" href={seo.url} />
        <meta property="og:type" content="product" />
        <meta property="og:site_name" content={SITE_NAME} />
        <meta property="og:title" content={seo.title} />
        <meta property="og:description" content={seo.description} />
        <meta property="og:url" content={seo.url} />
        {seo.image && <meta property="og:image" content={seo.image} />}
      </Head>
      <div style={{ height: 20 }} />
      <SkeletonBoundary
        label="상품 상세를 불러오는 중"
        id={`product-detail-${String(id)}`}
        resetKeys={[id]}
        skeleton={<GolfDetailSample />}
        // 부모가 items-center 라 래퍼가 내용 폭(캐러셀 이미지)만큼 늘어나지 않도록 폭을 고정
        className="w-full min-w-0"
      >
        <골프상세Page
          productId={Number(id)}
          productImageList={productImageList}
        />
      </SkeletonBoundary>
    </div>
  );
}

export default Detail;

/** 설명 문구: 줄바꿈·연속 공백을 정리하고 검색 결과에 맞게 자른다 */
function toDescription(text?: string | null) {
  const plain = (text ?? "").replace(/\s+/g, " ").trim();
  if (!plain) return DEFAULT_DESCRIPTION;
  return plain.length > 150 ? `${plain.slice(0, 149)}…` : plain;
}

export const getServerSideProps: GetServerSideProps<DetailProps> = async ({
  params,
}) => {
  const id = Number(params?.id);
  const url = `${SITE_URL}/detail/${params?.id}`;

  const [productImageResponse, productResult] = await Promise.all([
    prisma.product_image.findMany({
      select: { id: true, product_id: true, name: true, url: true },
      where: { product_id: { equals: id } },
    }),
    // HTTP 를 거치지 않고 같은 프로세스에서 스키마로 바로 실행 (공개 API 와 같은 쿼리·필드)
    Number.isInteger(id)
      ? execute({
          schema,
          document: ProductByIdQuery,
          variableValues: { id: String(id) },
        })
      : Promise.resolve(null),
  ]);

  // 상품 정보를 React Query 캐시에 미리 채워 HTML 에 상품 내용이 들어가게 한다 (검색 노출)
  // JSON 왕복: 브라우저가 HTTP 로 받는 모양(날짜는 문자열)과 같게 맞추고 Next props 직렬화 오류 방지
  const product = productResult?.data?.productById
    ? JSON.parse(JSON.stringify(productResult.data.productById))
    : null;
  const queryClient = new QueryClient();
  if (product) {
    // queryKey 는 useProductBy 와 같아야 한다
    queryClient.setQueryData(["productById", id], product);
  }

  const name = getProductDisplayName(product?.name, product?.type);
  const seo: Seo = {
    title: name ? `${name} | ${SITE_NAME}` : DEFAULT_TITLE,
    description: toDescription(product?.summary),
    image: product?.thumbnailImage || productImageResponse[0]?.url || null,
    url,
  };

  return {
    props: {
      data: {
        productImageList: productImageResponse.map((item) => ({
          id: Number(item.id),
          productId: Number(item.product_id),
          name: item.name ?? "",
          url: item.url ?? "",
        })),
      },
      seo,
      dehydratedState: dehydrate(queryClient),
    },
  };
};
