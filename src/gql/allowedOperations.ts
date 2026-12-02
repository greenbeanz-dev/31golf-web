import { GraphQLError, Kind, type ValidationRule } from "graphql";
import type { Plugin } from "graphql-yoga";

/**
 * 웹(고객용)에서 실제로 호출하는 루트 필드만 허용한다.
 *
 * 스키마 모델은 admin 에서 복사돼 고객·예약·매니저·거래 조회와 수정·삭제 뮤테이션까지
 * 모두 들어 있지만 웹은 쓰지 않는다. 인증이 없는 공개 API 이므로 그 외 필드는 막는다.
 * 웹에서 새 쿼리를 쓰게 되면 여기에 추가해야 한다.
 */
export const ALLOWED_ROOT_FIELDS = new Set<string>([
  // 상품 조회
  "productById",
  "productList",
  "productPriceList",
  "productSearchCount",
  // 회원가입
  "createCustomer",
  "updateCustomerById",
  // 빠른 견적 문의
  "findOrCreateCustomer",
  "createRequest",
  // 예약 접수
  "createReservation",
  "createReservationProduct",
]);

const INTROSPECTION_FIELDS = new Set(["__schema", "__type"]);

/**
 * 허용된 쿼리 안에서도 내부용 필드는 요청할 수 없게 막는다 (원가·수수료·내부 메모·연락처 등).
 * 키는 GraphQL 타입 이름(Pothos prismaObject 이름).
 */
export const BLOCKED_FIELDS: Record<string, Set<string>> = {
  product: new Set([
    "commissionCompany",
    "cost",
    "managerId",
    "memo",
    "memoNotice",
    "memoManager",
    "memoEtc",
    "fax",
  ]),
  product_price: new Set(["cost"]),
  course: new Set([
    "fax",
    "phone",
    "partnerName",
    "contact",
    "memo",
    "priceCheck",
    "reservationCheck",
    "confirmCheck",
  ]),
  customer: new Set(["memo", "isVillain", "fax"]),
};

function allowedRootFieldsRule(allowIntrospection: boolean): ValidationRule {
  return (context) => ({
    Field(node) {
      const parent = context.getParentType();
      if (parent && BLOCKED_FIELDS[parent.name]?.has(node.name.value)) {
        context.reportError(
          new GraphQLError(
            `허용되지 않은 필드입니다: ${parent.name}.${node.name.value}`,
            { nodes: node }
          )
        );
      }
    },
    OperationDefinition(node) {
      for (const selection of node.selectionSet.selections) {
        // 루트에서 fragment 를 쓰면 필드 이름을 확인할 수 없으므로 막는다 (웹은 쓰지 않음)
        if (selection.kind !== Kind.FIELD) {
          context.reportError(
            new GraphQLError("허용되지 않은 요청입니다.", { nodes: selection })
          );
          continue;
        }
        const name = selection.name.value;
        if (name === "__typename") continue;
        if (allowIntrospection && INTROSPECTION_FIELDS.has(name)) continue;
        if (!ALLOWED_ROOT_FIELDS.has(name)) {
          context.reportError(
            new GraphQLError(`허용되지 않은 요청입니다: ${name}`, {
              nodes: selection,
            })
          );
        }
      }
    },
  });
}

/** 운영에서는 스키마 조회(introspection)도 막는다. 로컬 codegen 은 개발 서버로 돌린다. */
export function allowedOperationsPlugin(): Plugin {
  const allowIntrospection = process.env.NODE_ENV !== "production";
  return {
    onValidate({ addValidationRule }) {
      addValidationRule(allowedRootFieldsRule(allowIntrospection));
    },
  };
}
