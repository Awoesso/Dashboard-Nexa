import { useCallback, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";

import Sidebar from "../components/layout/Sidebar";
import Navbar from "../components/layout/Navbar";
import { UserAuth } from "../Context/Authcontext";
import AddProductModal from "../components/products/AddProductModal";

const DashboardLayout = () => {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [addProductOpen, setAddProductOpen] = useState(false);
  const location = useLocation();
  const isStoreManagementRoute =
    location.pathname === "/dashboard/store" ||
    location.pathname.startsWith("/dashboard/store/");
  const themeProps = isStoreManagementRoute
    ? {}
    : { className: "dashboard-theme", "data-theme": "light" };

  const { isLoading } = UserAuth();

  const handleToggleSidebar = () => {
    setCollapsed((prev) => !prev);
  };

  const handleOpenMobileSidebar = () => {
    setMobileSidebarOpen(true);
  };

  const handleCloseMobileSidebar = () => {
    setMobileSidebarOpen(false);
  };

  const handleOpenAddProduct = useCallback(() => {
    setAddProductOpen(true);
  }, []);
  const handleCloseAddProduct = useCallback(() => {
    setAddProductOpen(false);
  }, []);

  if (isLoading) {
    return (
      <div
        {...themeProps}
        className={`${themeProps.className ?? ""} flex min-h-screen! w-full! items-center justify-center bg-[color:var(--vs-color-surface-canvas)]! px-[var(--vs-space-4)]!`}
      >
        <div className="text-center">
          <div className="inline-block! h-8! w-8! animate-spin! rounded-[var(--vs-radius-full)]! border-4! border-[color:var(--vs-color-border-strong)]! border-t-[color:var(--vs-color-primary-600)]!" />
          <p className="mt-[var(--vs-space-4)]! text-sm! text-[color:var(--vs-color-neutral-600)]">
            Loading dashboard...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      {...themeProps}
      className={`${themeProps.className ?? ""} relative! min-h-screen! w-full! overflow-x-hidden! bg-[color:var(--vs-color-surface-canvas)]!`}
    >

      {/* =====================================================
          DESKTOP
      ===================================================== */}

      <div
        className={`
          hidden!
          h-screen!
          w-full!
          overflow-hidden!
          lg:grid!
          lg:transition-[grid-template-columns]!
          lg:duration-300!
          lg:ease-out!
          ${
            collapsed
              ? "lg:grid-cols-[68px_minmax(0,1fr)]!"
              : "lg:grid-cols-[260px_minmax(0,1fr)]!"
          }
        `}
      >
        <Sidebar
          collapsed={collapsed}
          onToggle={handleToggleSidebar}
        />

        <div className="flex! h-screen! flex-col! min-w-0! w-full! overflow-y-auto! overflow-x-hidden!">
          <Navbar
            onAddProduct={handleOpenAddProduct}
            isAddProductOpen={addProductOpen}
          />

          <main className="min-w-0! w-full! flex-1!">
            <Outlet />
          </main>
        </div>
      </div>

      {/* =====================================================
          MOBILE
      ===================================================== */}

      <div className="block! min-h-screen! w-full! lg:hidden!">

        {/* Navbar */}

        <div className="sticky! top-0! z-40! w-full!">
          <Navbar
            onMenuClick={handleOpenMobileSidebar}
            onAddProduct={handleOpenAddProduct}
            isAddProductOpen={addProductOpen}
          />
        </div>

        {/* Main */}

        <main className="min-h-[calc(100vh-4rem)]! min-w-0! w-full! max-w-full! overflow-x-hidden!">
          <Outlet />
        </main>

        {/* =================================================
            MOBILE SIDEBAR
        ================================================= */}

        <div
          className={`
            fixed!
            inset-0!
            z-50!
            transition-opacity!
            duration-300!
            ease-out!
            ${
              mobileSidebarOpen
                ? "pointer-events-auto! opacity-100!"
                : "pointer-events-none! opacity-0!"
            }
          `}
        >
          {/* BACKDROP */}

          <button
            type="button"
            aria-label="Fermer la navigation"
            onClick={handleCloseMobileSidebar}
            className="
              absolute!
              inset-0!
              cursor-default!
              bg-[color:var(--vs-color-palette-black)]/30!
              backdrop-blur-[var(--vs-blur-subtle)]!
            "
          />

          {/* SIDEBAR */}

          <aside
            className={`
              absolute!
              inset-y-0!
              left-0!
              h-screen!
              w-65!
              max-w-[86vw]!
              overflow-hidden!
              bg-[color:var(--vs-color-surface-card)]!
              shadow-[8px_0_30px_rgba(0,0,0,0.12)]!

              transform!
              transition-transform!
              duration-300!
              ease-[cubic-bezier(0.22,1,0.36,1)]!

              ${
                mobileSidebarOpen
                  ? "translate-x-0!"
                  : "-translate-x-full!"
              }
            `}
          >
            <Sidebar
              collapsed={false}
              onToggle={handleCloseMobileSidebar}
              mobile
            />
          </aside>
        </div>
      </div>
      <AddProductModal
        open={addProductOpen}
        onClose={handleCloseAddProduct}
      />
    </div>
  );
};

export default DashboardLayout;