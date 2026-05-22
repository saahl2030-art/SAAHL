"use client";

import { usePathname } from "next/navigation";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";

const routeNames: Record<string, string> = {
  "/dashboard/office": "لوحة التحكم",
  "/dashboard/office/maids": "العاملات",
  "/dashboard/office/maids/new": "إضافة عاملة جديدة",
  "/dashboard/office/bookings": "الحجوزات",
  "/dashboard/office/profile": "الملف الشخصي",
  "/dashboard/sponsor": "لوحة التحكم",
  "/dashboard/sponsor/search": "البحث عن عاملة",
  "/dashboard/sponsor/profile": "الملف الشخصي",
  "/dashboard/messages": "الرسائل",
};

export function DynamicBreadcrumb() {
  const pathname = usePathname();

  // Split the pathname into segments
  const segments = pathname.split("/").filter(Boolean);

  // Build breadcrumb items
  const breadcrumbItems = segments.map((segment, index) => {
    const path = "/" + segments.slice(0, index + 1).join("/");
    const isLast = index === segments.length - 1;
    const label = routeNames[path] || segment;

    return {
      path,
      label,
      isLast,
    };
  });

  // Filter to only show from dashboard/office or dashboard/sponsor onwards
  const filteredItems = breadcrumbItems.filter(
    (item) =>
      item.path.includes("/dashboard/office") ||
      item.path.includes("/dashboard/sponsor")
  );

  if (filteredItems.length === 0) {
    return null;
  }

  return (
    <Breadcrumb>
      <BreadcrumbList>
        {filteredItems.map((item, index) => (
          <div key={item.path} className="flex items-center gap-2">
            {index > 0 && <BreadcrumbSeparator />}
            <BreadcrumbItem>
              {item.isLast ? (
                <BreadcrumbPage>{item.label}</BreadcrumbPage>
              ) : (
                <BreadcrumbLink href={item.path}>{item.label}</BreadcrumbLink>
              )}
            </BreadcrumbItem>
          </div>
        ))}
      </BreadcrumbList>
    </Breadcrumb>
  );
}
