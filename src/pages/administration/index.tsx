import { Access } from "./access";
import { Navigate, NavLink, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  Groups,
  GroupDetail,
  Users,
  UserDetail,
} from "@/modules/administration";
import { paths } from "@/modules/navigation";

export default function Administration() {
  const { pathname } = useLocation();
  const { t } = useTranslation();
  if (pathname.replace(/\/$/, "") === paths.administration)
    return <Navigate replace to={paths.users} />;
  return (
    <div className="mx-auto max-w-7xl space-y-6 p-6">
      <nav
        aria-label={t("administration")}
        className="flex flex-wrap gap-2 border-b pb-3"
      >
        {(
          ["users", "groups", "sources", "permissions", "profile"] as const
        ).map((key) => (
          <NavLink
            className={({ isActive }) =>
              "rounded-md px-3 py-2 " +
              (isActive
                ? "bg-primary-subtle text-primary"
                : "hover:bg-elevated")
            }
            key={key}
            to={paths[key]}
          >
            {t(key)}
          </NavLink>
        ))}
      </nav>
      {pathname.startsWith(paths.users) ? (
        pathname.replace(/\/$/, "") === paths.users ? (
          <Users />
        ) : (
          <UserDetail key={pathname} />
        )
      ) : pathname.startsWith(paths.groups) ? (
        pathname.replace(/\/$/, "") === paths.groups ? (
          <Groups />
        ) : (
          <GroupDetail key={pathname} />
        )
      ) : (
        <Access />
      )}
    </div>
  );
}
