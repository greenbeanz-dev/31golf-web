import type { NextApiRequest, NextApiResponse } from "next";
import prisma from "../../src/lib/prisma";

/**
 * 회원가입 SMS 인증번호 확인.
 *
 * 예전에는 GET 으로 고객 정보(이메일·전화·인증번호)를 그대로 내려주고 브라우저에서 비교했다.
 * 인증 없이 id 만 바꾸면 누구 정보든 볼 수 있었으므로, 비교는 서버에서 하고 결과만 돌려준다.
 */
export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res
      .status(405)
      .json({ statusCode: 405, message: "Method Not Allowed" });
  }

  const { id, code } = req.body ?? {};
  const customerId = Number(id);
  if (!Number.isInteger(customerId) || customerId <= 0 || !code) {
    return res
      .status(400)
      .json({ statusCode: 400, message: "id, code 가 필요합니다." });
  }

  try {
    const customer = await prisma.customer.findUnique({
      select: { verification_code: true },
      where: { id: customerId },
    });
    const ok =
      !!customer?.verification_code &&
      customer.verification_code === String(code).trim();

    return res.status(200).json({ ok });
  } catch (e) {
    console.error(e);
    return res
      .status(500)
      .json({ statusCode: 500, message: "Internal Server Error" });
  }
}
