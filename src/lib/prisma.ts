import { Prisma, PrismaClient } from "@prisma/client";

declare global {
  // eslint-disable-next-line no-unused-vars
  var prisma: PrismaClient | undefined;
}

// 요청마다 PrismaClient 를 새로 만들면 엔진 기동 + DB 연결이 매번 생기고 연결도 쌓인다.
// 운영(서버리스 인스턴스)·개발(HMR) 모두 프로세스당 하나만 만들어 재사용한다.
const prisma = global.prisma ?? new PrismaClient();
global.prisma = prisma;

export default prisma;

export type ReservationColumnName = keyof Prisma.reservationSelectScalar;
