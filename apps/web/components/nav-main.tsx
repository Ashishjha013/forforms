"use client";

import { useEffect, useRef } from "react";
import type { Icon } from "@tabler/icons-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  SidebarGroup,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "~/components/ui/sidebar";

export function NavMain({ items }: { items: { title: string; url: string; icon?: Icon }[] }) {
  const pathname = usePathname();
  const { isMobile, setOpenMobile, navigated } = useSidebar();
  const pending = useRef<string | null>(null);
  useEffect(() => {
    if (pending.current !== pathname) return;
    pending.current = null;
    navigated.current = true;
    setOpenMobile(false);
  }, [pathname, navigated, setOpenMobile]);

  return (
    <nav aria-label="Dashboard navigation">
      <SidebarGroup>
        <SidebarGroupContent>
          <SidebarMenu>
            {items.map((item) => {
              const current =
                pathname === item.url
                  ? "page"
                  : item.url !== "/dashboard" && pathname.startsWith(item.url + "/")
                    ? "location"
                    : undefined;
              return (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton asChild tooltip={item.title} isActive={!!current}>
                    <Link
                      href={item.url}
                      aria-current={current}
                      onNavigate={() => {
                        if (!isMobile) return;
                        if (pathname === item.url) setOpenMobile(false);
                        else pending.current = item.url;
                      }}
                    >
                      {item.icon && <item.icon aria-hidden="true" />}
                      <span>{item.title}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              );
            })}
          </SidebarMenu>
        </SidebarGroupContent>
      </SidebarGroup>
    </nav>
  );
}
