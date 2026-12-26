import type { NextConfig } from "next";
import { withEve } from "eve/next";

const nextConfig: NextConfig = { devIndicators: false };

// 命名 Agent 使用同源路由：/eve/agents/<agent>/eve/v1/*。
// 页面直接选择目标 Agent，不经过另一个模型驱动的“入口路由”Agent。
const configured = withEve(nextConfig, {
  agents: {
    assistant: "./agents/assistant",
    research: "./agent",
  },
});

// Keep the radio available if the local Eve dev process fails to boot.
export default async function config(...args: Parameters<typeof configured>) {
  try {
    return await configured(...args);
  } catch (error) {
    if (
      args[0] !== "phase-development-server" ||
      !String(error).includes("eve server process exited")
    )
      throw error;
    console.warn("Eve 本地服务未启动，仅提供前端页面。", error);
    return nextConfig;
  }
}
