import { proxyAuth } from "@/features/auth/server";

export const maxDuration = 180;
export { proxyAuth as GET, proxyAuth as HEAD, proxyAuth as POST,
  proxyAuth as PUT, proxyAuth as PATCH, proxyAuth as DELETE, proxyAuth as OPTIONS };
