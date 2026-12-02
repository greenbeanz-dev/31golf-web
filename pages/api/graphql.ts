// pages/api/graphql.ts

import { createYoga } from "graphql-yoga";
import type { NextApiRequest, NextApiResponse } from "next";
import { allowedOperationsPlugin } from "../../src/gql/allowedOperations";
import { schema } from "../../src/gql/schema";

export default createYoga<{
  req: NextApiRequest;
  res: NextApiResponse;
}>({
  schema,
  graphqlEndpoint: "/api/graphql",
  plugins: [allowedOperationsPlugin()],
  // 운영에서 GraphiQL 화면 노출 안 함
  graphiql: process.env.NODE_ENV !== "production",
});

export const config = {
  api: {
    bodyParser: true,
  },
};
