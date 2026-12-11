"use client";
import {
  createContext,
  createElement,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { usePathname, useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { apiErrorCode } from "~/lib/api-error";
import { trpc } from "~/trpc/client";

type User = Awaited<
  ReturnType<ReturnType<typeof trpc.useUtils>["client"]["auth"]["getLoggedInUserInfo"]["query"]>
>;
type Session =
  | { status: "loading" | "anonymous" | "error" }
  | { status: "authenticated"; user: User };
const channelKey = "form-builder-session-change";

export function safeDestination(value: string | null) {
  if (!value || /[\\%]/.test(value.split("?")[0] ?? "")) return "/dashboard";
  try {
    const base = "https://workspace.invalid";
    const url = new URL(value, base);
    if (!value.startsWith("/") || url.origin !== base || !/^\/dashboard(?:\/|$)/.test(url.pathname))
      return "/dashboard";
    return url.pathname + url.search;
  } catch {
    return "/dashboard";
  }
}

const SessionContext = createContext<{
  session: Session;
  refresh: () => Promise<Session | undefined>;
  changeSession: (operation: () => Promise<unknown>, destination: string) => Promise<void>;
} | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session>({ status: "loading" });
  const userId = useRef<string | undefined>(undefined);
  const version = useRef(0);
  const changing = useRef(false);
  const client = trpc.useUtils().client;
  const cache = useQueryClient();
  const pathname = usePathname();
  const router = useRouter();

  const refresh = useCallback(async () => {
    if (changing.current) return;
    const request = ++version.current;
    let next: Session;
    try {
      next = { status: "authenticated", user: await client.auth.getLoggedInUserInfo.query() };
    } catch (error) {
      const code = apiErrorCode(error);
      next = { status: code === "UNAUTHORIZED" ? "anonymous" : "error" };
    }
    if (request !== version.current) return;
    const nextId = next.status === "authenticated" ? next.user.id : undefined;
    if (userId.current !== nextId) {
      await cache.cancelQueries();
      if (request !== version.current) return;
      cache.clear();
    }
    userId.current = nextId;
    setSession(next);
    return next;
  }, [cache, client]);

  const sessionRequired =
    pathname === "/" ||
    pathname === "/login" ||
    pathname === "/signup" ||
    pathname.startsWith("/dashboard");
  useEffect(() => {
    if (!sessionRequired) return;
    void refresh();
    const onFocus = () => {
      void refresh();
    };
    const onStorage = (event: StorageEvent) => {
      if (event.key === channelKey) void refresh();
    };
    window.addEventListener("focus", onFocus);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener("focus", onFocus);
      window.removeEventListener("storage", onStorage);
    };
  }, [refresh, sessionRequired]);

  useEffect(
    () =>
      cache.getQueryCache().subscribe((event) => {
        if (event.type !== "updated" || event.action.type !== "error") return;
        const path = event.query.queryKey[0];
        const error = event.action.error;
        if (
          Array.isArray(path) &&
          path[0] === "form" &&
          path[1] !== "getForm" &&
          apiErrorCode(error) === "UNAUTHORIZED"
        )
          void refresh();
      }),
    [cache, refresh],
  );

  const changeSession = async (operation: () => Promise<unknown>, destination: string) => {
    if (changing.current) return;
    changing.current = true;
    version.current++;
    setSession({ status: "loading" });
    try {
      await cache.cancelQueries();
      await operation();
      cache.clear();
      userId.current = undefined;
      changing.current = false;
      const next = await refresh();
      try {
        localStorage.setItem(channelKey, crypto.randomUUID());
      } catch {
        /* storage may be unavailable */
      }
      if (next?.status === "authenticated" && destination !== "/login") router.replace(destination);
      else if (next?.status === "anonymous" && destination === "/login")
        router.replace(destination);
      else throw new Error("Could not confirm the session. Please retry.");
    } catch (error) {
      changing.current = false;
      await refresh();
      throw error;
    }
  };
  return createElement(
    SessionContext.Provider,
    { value: { session, refresh, changeSession } },
    children,
  );
}

export function useSession() {
  const value = useContext(SessionContext);
  if (!value) throw new Error("SessionProvider is missing");
  return value;
}

export function authDestination() {
  return safeDestination(new URLSearchParams(window.location.search).get("next"));
}
