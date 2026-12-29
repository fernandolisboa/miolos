"use client";

import { ServerError } from "../src/errors/server-error";

export default function ErrorPage({ retry }: { readonly retry: () => void }) {
  return <ServerError retry={retry} />;
}
