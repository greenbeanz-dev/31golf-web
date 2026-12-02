import prisma from "../../src/lib/prisma";
import { NextApiRequest, NextApiResponse } from "next";

BigInt.prototype["toJSON"] = function () {
  return this.toString();
};
export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method === "GET") {
    try {
      const allPopupList = await prisma.web_setting.findMany({
        where: {
          type: {
            in: ["POPUP", "BANNER_LEFT", "BANNER_MAIN"],
          },
        },
      });

      res.status(200).json(
        allPopupList.map((item) => {
          return {
            ...item,
            id: item.id.toString(),
            display_begin: item.display_begin?.toLocaleString(),
            display_end: item.display_end?.toLocaleDateString(),
          };
        })
      );
    } catch (e) {
      res.status(500).json({ statusCode: 500, message: (e as any).message });
    }
  }

  // 팝업·배너 등록/삭제(POST·DELETE)는 인증 없이 열려 있었고 웹에서는 쓰지 않아 제거했다.
  // 관리는 admin(31golf-admin)의 자체 API 로 한다.
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    res.status(405).json({ statusCode: 405, message: "Method Not Allowed" });
  }
}
