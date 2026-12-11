import React, { useEffect, useState } from "react";
import {
  Link,
  useLocation,
  useParams,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

import { GrClose, GrMenu } from "react-icons/gr";
import { IoMdLogOut } from "react-icons/io";

import "../Assets/css/Dashboard.css";

// API
import { makeApiRequest } from "../AxiosServices/apiCall";

// Permission Components
import AddSubadmin from "../Biege/ModulePermission/AddSubadmin";
import ViewSubAdmin from "../Biege/ModulePermission/ViewSubAdmin";
import EditSubAdmin from "../Biege/ModulePermission/EditSubAdmin";

// Product Components
import ViewProduct from "../Biege/Product/ViewProduct";
import ProductBasics from "../Biege/Product/ProductBasics";
import AddEditBasic from "../Biege/Product/AddEditBasic";

import CreateProduct from "../Biege/Product/CreateProduct";
import EditProduct from "../Biege/Product/EditProduct";
import ProductPricing from "../Biege/Product/ProductPricing";
import ProductMedia from "../Biege/Product/ProductMedia";
import ProductVariants from "../Biege/Product/ProductVariants";
import ProductIngredients from "../Biege/Product/ProductIngredients";

import CreateProductmedia from "../Biege/Product/CreateProductmedia";
import EditProductMedia from "../Biege/Product/EditProductMedia";
import ViewProductMedia from "../Biege/Product/ViewProductMedia";

import CreateProductVariant from "../Biege/Product/CreateProductVariant";
import EditProductVariant from "../Biege/Product/EditProductVariant";
import ViewProductVariant from "../Biege/Product/ViewProductVariant";

import CreateProductIngredients from "../Biege/Product/CreateProductIngredients";
import EditProductIngredients from "../Biege/Product/EditProductIngredients";
import ViewProductIngredients from "../Biege/Product/ViewProductIngredients";

import ProductAiTags from "../Biege/Product/ProductAiTags/ProductAiTags";
import EditProductAiTags from "../Biege/Product/ProductAiTags/EditProductAiTags";

// Common Product Layout
import ProductPageLayout from "../Biege/Product/ProductPageLayout";

// Other Components
import ViewCategories from "../Biege/Categories/ViewCategories";
import ViewCollections from "../Biege/Categories/ViewCollections";
import ViewInventory from "../Biege/Inventory/ViewInventory";
import ViewWarehouse from "../Biege/Inventory/ViewWarehouse";
import ExpiryManagement from "../Biege/Inventory/ExpiryManagement";
import Dashboard from "../Dashboard";

import OrdersList from "../Biege/Orders/OrdersList";
import Returnsrefunds from "../Biege/Returns/ViewReturns";
import PaymentManagement from "../Biege/Payment/PaymentManagement";
import Customer from "../Biege/Customers/Customers";
import Reviews from "../Biege/Review/ReviewsManagement";
import Marketing from "../Biege/Marketing/MarketManagement";
import ContentManagement from "../Biege/ContentMangement/ContentManagement";
import NotificationManagement from "../Biege/Notifications/NotificationManagement";
import Reports from "../Biege/Reports/Reports";
import Settings from "../Biege/Settings/Settings";
import ConcernLibrary from "../Biege/AIStudio/ConcernLibrary";
import CaptureSettings from "../Biege/AIStudio/CaptureSettings";
import QuestionBank from "../Biege/AIStudio/QuestionBank";
import RoutineTemplates from "../Biege/AIStudio/RoutineTemplates";
import SkinTypes from "../Biege/AIStudio/SkinTypes";
import SkinAITexts from "../Biege/AIStudio/SkinAITexts";
import AIUsage from "../Biege/AIStudio/AIUsage";
import DermatologistAudit from "../Biege/AIStudio/DermatologistAudit";
import ScanLogs from "../Biege/AIStudio/ScanLogs";
import ModuleTabsPage from "../Biege/AIStudio/ModuleTabsPage";
import AISafetyRules from "../Biege/LookAI/AISafetyRules";
import LookCategorySettings from "../Biege/LookAI/LookCategorySettings";
import LookRecipeBuilder from "../Biege/LookAI/LookRecipeBuilder";
import ShadeLibrary from "../Biege/Shades/ShadeLibrary";
import Auditlog from "../Biege/AuditLog/AuditLog";


function AddProductStep() {
  const { productId, tab } = useParams();

  let content;

  switch (tab) {
    case "basic":
      content = <AddEditBasic />;
      break;

    case "pricing":
      content = <ProductPricing />;
      break;

    case "media":
      content = <CreateProductmedia />;
      break;

    case "variants":
      content = <CreateProductVariant />;
      break;

    case "ingredients":
      content = <CreateProductIngredients />;
      break;

    case "ai-tags":
      content = <ProductAiTags />;
      break;

    default:
      return <Navigate to={`/add-product/${productId}/basic`} replace />;
  }

  return <ProductPageLayout>{content}</ProductPageLayout>;
}

function EditProductStep() {
  const { id, tab } = useParams();

  let content;

  switch (tab) {
    case "product":
      content = <EditProduct />;
      break;

    case "basic":
      content = <AddEditBasic />;
      break;

    case "pricing":
      content = <ProductPricing />;
      break;

    case "media":
      content = <CreateProductmedia />;
      break;

    case "variants":
      content = <CreateProductVariant />;
      break;

    case "ingredients":
      content = <CreateProductIngredients />;
      break;

    case "ai-tags":
      content = <EditProductAiTags />;
      break;

    default:
      return <Navigate to={`/edit-product/${id}/product`} replace />;
  }

  return <ProductPageLayout>{content}</ProductPageLayout>;
}

function EditProductRedirect() {
  const { id } = useParams();
  return <Navigate to={`/edit-product/${id}/product`} replace />;
}

function SideBar() {
  const location = useLocation();
  const pathname = location.pathname;

  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  // Module permissions
  const [allowedModules, setAllowedModules] = useState([]);
  const [modulePermissions, setModulePermissions] = useState([]);
  const [role, setRole] = useState("");
  const [roleName, setRoleName] = useState("");
  const [loadingPermissions, setLoadingPermissions] = useState(true);

  useEffect(() => {
    const fetchSidebarModules = async () => {
      try {
        const response = await makeApiRequest({
          url: "sidebar-modules",
          method: "GET",
        });

        const responseBody =
          response?.data?.success !== undefined ? response.data : response;

        if (responseBody?.success) {
          setAllowedModules(responseBody.data?.modules || []);
          setModulePermissions(responseBody.data?.permissions || []);
          setRole(responseBody.data?.role || "");
          setRoleName(responseBody.data?.roleName || "");
        } else {
          setAllowedModules([]);
        }
      } catch (error) {
        console.error("Sidebar permission error:", error);
        setAllowedModules([]);
      } finally {
        setLoadingPermissions(false);
      }
    };

    fetchSidebarModules();
  }, []);

  // Check module permission
  const hasModuleAccess = (module) => {
    return allowedModules.includes(module);
  };

  const canOpen = (item) =>
    (item.modules || [item.module]).some((module) => hasModuleAccess(module));

  const hasPermission = (module, action) => role === "SUPER_ADMIN" ||
    modulePermissions.some((permission) => permission.module === module && permission[action] === true);

  const canManageSafety = role === "SUPER_ADMIN" || roleName === "AI_MANAGER";

  const logOut = async () => {
    try {
      await makeApiRequest({
        url: "admin-logout",
        method: "POST",
      });
    } catch (error) {
      console.error("Logout error:", error);
    } finally {
      localStorage.clear();
      window.location.href = "/";
    }
  };

  const isProductPage =
    pathname === "/view-product" ||
    pathname === "/create-product" ||
    pathname === "/product-basics" ||
    pathname === "/add-product-basic" ||
    pathname.startsWith("/edit-product-basic/") ||
    pathname.startsWith("/add-product/") ||
    pathname.startsWith("/edit-product/") ||
    pathname === "/product-media" ||
    pathname.startsWith("/view-product-media/") ||
    pathname === "/create-product-media" ||
    pathname.startsWith("/edit-product-media/") ||
    pathname === "/product-variants" ||
    pathname.startsWith("/view-product-variant/") ||
    pathname === "/create-product-variant" ||
    pathname.startsWith("/edit-product-variant/") ||
    pathname === "/product-ingredients" ||
    pathname === "/create-product-ingredients" ||
    pathname.startsWith("/edit-product-ingredients/") ||
    pathname.startsWith("/view-product-ingredients/") ||
    pathname === "/product-pricing" ||
    pathname === "/product-ai-tags";

  const isSubAdminPage =
    pathname === "/permissionmodule" ||
    pathname === "/view-subadmin" ||
    pathname === "/add-subadmin" ||
    pathname.startsWith("/edit-subadmin/");

  const isCategoryPage = pathname === "/view-categories";

  const isCollection = pathname === "/collections";

  const isInventory =
    pathname === "/inventory" || pathname === "/expiry-management";

  const isWarehouse = pathname === "/warehouse";

  const menuItems = [
    {
      label: "Dashboard",
      to: "/dashboard",
      module: "DASHBOARD",
      active: pathname === "/dashboard",
    },
    {
      label: "Product Details",
      to: "/view-product",
      module: "PRODUCT",
      active: isProductPage,
    },
    {
      label: "Categories Details",
      to: "/view-categories",
      module: "CATEGORY",
      active: isCategoryPage,
    },
    {
      label: "Collections",
      to: "/collections",
      module: "COLLECTION",
      active: isCollection,
    },
    {
      label: "Inventory",
      to: "/inventory",
      module: "INVENTORY",
      active: isInventory,
    },
    {
      label: "Warehouse",
      to: "/warehouse",
      module: "WAREHOUSE",
      active: isWarehouse,
    },
    {
      label: "SubAdmin Details",
      to: "/view-subadmin",
      module: "SUB_ADMIN",
      active: isSubAdminPage,
    },
    {
      label: "Orders",
      to: "/orderslist",
      module: "ORDERS",
      active: pathname === "/orderslist",
    },
    {
      label: "Returns-refunds",
      to: "/returns-refunds",
      module: "RETURNS",
      active: pathname === "/returns-refunds",
    },
    {
      label: "Payments",
      to: "/payment-management",
      module: "PAYMENTS",
      active: pathname === "/payment-management",
    },
    {
      label: "Customers",
      to: "/customers",
      module: "CUSTOMERS",
      active: pathname === "/customers",
    },
    {
      label: "Reviews",
      to: "/reviews",
      module: "REVIEWS",
      active: pathname === "/reviews",
    },
    {
      label: "Marketing",
      to: "/marketing",
      module: "MARKETING",
      active: pathname === "/marketing",
    },
    {
      label: "CMS",
      to: "/content-management",
      module: "CMS",
      active: pathname === "/content-management",
    },
    {
      label: "SkinAI Settings",
      to: "/skin-ai",
      modules: ["SKIN_AI"],
      active: pathname === "/skin-ai",
    },
    {
      label: "LookAI Settings",
      to: "/look-ai",
      modules: ["LOOK_AI"],
      active: pathname === "/look-ai",
    },
    {
      label: "Safety Rules",
      to: "/ai-safety-rules",
      modules: ["AI_SAFETY"],
      active: pathname === "/ai-safety-rules",
    },
    {
      label: "Scan Logs & Feedback",
      to: "/ai-scan-logs",
      modules: ["AI_SCAN_LOGS", "AI_DERM_AUDIT"],
      active: pathname === "/ai-scan-logs",
    },
    {
      label: "Shades",
      to: "/shades",
      module: "SHADES",
      active: pathname === "/shades",
    },
    {
      label: "Notifications",
      to: "/notifications",
      module: "NOTIFICATIONS",
      active: pathname === "/notifications",
    },

    {
      label: "Reports",
      to: "/reports",
      module: "REPORTS",
      active: pathname === "/reports",
    },

    {
      label: "Settings",
      to: "/settings",
      module: "SETTINGS",
      active: pathname === "/settings",
    },


        {
      label: "Auditlog",
      to: "/auditlog",
      module: "AUDIT_LOG",
      active: pathname === "/auditlog",
    },


  ];

  const linkBase =
    "mx-2.5 flex items-center rounded-full px-4 py-[15px] text-[15px] leading-none text-black no-underline transition";

  /* ---------------- Render ---------------- */

  return (
    <div className="min-h-screen bg-[#f5f6fb]">
      {/* Mobile menu button */}
      <button
        type="button"
        aria-label="Open menu"
        onClick={() => setMobileOpen(true)}
        className="fixed left-3 top-3 z-40 flex h-10 w-10 items-center justify-center rounded-[10px] bg-[#6f533b] text-white shadow-[0_6px_14px_rgba(233,138,155,0.35)] lg:hidden"
      >
        <GrMenu className="[&_path]:stroke-white" />
      </button>

      {/* Mobile overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-[#1f2a4a]/45 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-[220px] overflow-y-auto bg-[#f0e5d3] pb-6 transition-transform duration-200 lg:translate-x-0 ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Logo + mobile close */}
        <div className="mb-3 flex items-center justify-between px-3 md:px-[5px] pb-2 pt-4">
          <Link
            to="/dashboard"
            className="font-['Playfair_Display',serif] text-[26px] md:text-[30px] lg:text-[38px] font-bold leading-none tracking-wide text-[#5a432f] no-underline"
          >
            Beige
          </Link>

          <button
            type="button"
            aria-label="Close menu"
            onClick={() => setMobileOpen(false)}
            className="flex h-8 w-8 items-center justify-end rounded-lg text-[#8c2f3f] hover:bg-white/40 lg:hidden"
          >
            <GrClose />
          </button>
        </div>

        <nav>
          <ul className="m-0 flex list-none flex-col gap-[7px] p-0">
            {menuItems.map((item) => {
              if (loadingPermissions || !canOpen(item)) {
                return null;
              }

              return (
                <li key={item.to}>
                  <Link
                    to={item.to}
                    className={`${linkBase} ${
                      item.active
                        ? "bg-[#6f533b] font-medium shadow-[0_4px_10px_rgba(233,138,155,0.3)] text-white"
                        : "hover:bg-white/40"
                    }`}
                  >
                    {item.label}
                  </Link>
                </li>
              );
            })}

            {/* Logout */}
            <li className="mt-2 border-t border-black/10 pt-2">
              <button
                type="button"
                onClick={logOut}
                className="mx-2.5 flex w-[calc(100%-20px)] cursor-pointer items-center gap-2.5 rounded-full border-0 bg-transparent px-4 py-[15px] text-left text-[15px] leading-none text-black transition hover:bg-white/40"
              >
                <IoMdLogOut className="h-5 w-5 shrink-0" />
                <span>Log Out</span>
              </button>
            </li>
          </ul>
        </nav>
      </aside>

      {/* Page content */}
      <main className="min-h-screen pt-14 lg:ml-[220px] lg:pt-0">
        <Routes>
          {/* Dashboard */}
          <Route path="/dashboard" element={
            loadingPermissions ? <p className="p-4">Loading workspace…</p>
              : hasModuleAccess("DASHBOARD") ? <Dashboard />
                : menuItems.some(canOpen)
                  ? <Navigate to={menuItems.find(canOpen).to} replace />
                  : <p className="p-4">No workspace modules are assigned to this account.</p>
          } />

          {/* Sub admin */}
          <Route path="/add-subadmin" element={<AddSubadmin />} />
          <Route path="/view-subadmin" element={<ViewSubAdmin />} />
          <Route path="/edit-subadmin/:adminId" element={<EditSubAdmin />} />

          {/* Product */}
          <Route path="/view-product" element={<ViewProduct />} />

          <Route
            path="/product-basics"
            element={
              <ProductPageLayout activeStep={0}>
                <ProductBasics />
              </ProductPageLayout>
            }
          />

          <Route
            path="/product-pricing"
            element={
              <ProductPageLayout activeStep={2}>
                <ProductPricing />
              </ProductPageLayout>
            }
          />

          <Route
            path="/product-ai-tags"
            element={
              <ProductPageLayout activeStep={6}>
                <ProductAiTags />
              </ProductPageLayout>
            }
          />

          <Route
            path="/add-product-basic"
            element={
              <ProductPageLayout activeStep={1}>
                <AddEditBasic />
              </ProductPageLayout>
            }
          />

          <Route
            path="/edit-product-basic/:id"
            element={
              <ProductPageLayout activeStep={1}>
                <AddEditBasic />
              </ProductPageLayout>
            }
          />

          <Route
            path="/create-product"
            element={
              <ProductPageLayout activeStep={0}>
                <CreateProduct />
              </ProductPageLayout>
            }
          />

          <Route
            path="/add-product"
            element={<Navigate to="/create-product" replace />}
          />

          <Route
            path="/add-product/:productId/:tab"
            element={<AddProductStep />}
          />

          <Route path="/edit-product/:id" element={<EditProductRedirect />} />

          <Route path="/edit-product/:id/:tab" element={<EditProductStep />} />

          <Route
            path="/product-media"
            element={
              <ProductPageLayout activeStep={3}>
                <ProductMedia />
              </ProductPageLayout>
            }
          />

          <Route
            path="/view-product-media/:id"
            element={
              <ProductPageLayout activeStep={3}>
                <ViewProductMedia />
              </ProductPageLayout>
            }
          />

          <Route
            path="/create-product-media"
            element={
              <ProductPageLayout activeStep={3}>
                <CreateProductmedia />
              </ProductPageLayout>
            }
          />

          <Route
            path="/edit-product-media/:id"
            element={
              <ProductPageLayout activeStep={3}>
                <EditProductMedia />
              </ProductPageLayout>
            }
          />

          {/* Product variants */}
          <Route
            path="/product-variants"
            element={
              <ProductPageLayout activeStep={4}>
                <ProductVariants />
              </ProductPageLayout>
            }
          />

          <Route
            path="/view-product-variant/:id"
            element={
              <ProductPageLayout activeStep={4}>
                <ViewProductVariant />
              </ProductPageLayout>
            }
          />

          <Route
            path="/create-product-variant"
            element={
              <ProductPageLayout activeStep={4}>
                <CreateProductVariant />
              </ProductPageLayout>
            }
          />

          <Route
            path="/edit-product-variant/:id"
            element={
              <ProductPageLayout activeStep={4}>
                <EditProductVariant />
              </ProductPageLayout>
            }
          />

          <Route
            path="/product-ingredients"
            element={
              <ProductPageLayout activeStep={5}>
                <ProductIngredients />
              </ProductPageLayout>
            }
          />

          <Route
            path="/create-product-ingredients"
            element={
              <ProductPageLayout activeStep={5}>
                <CreateProductIngredients />
              </ProductPageLayout>
            }
          />

          <Route
            path="/edit-product-ingredients/:id"
            element={
              <ProductPageLayout activeStep={5}>
                <EditProductIngredients />
              </ProductPageLayout>
            }
          />

          <Route
            path="/view-product-ingredients/:id"
            element={
              <ProductPageLayout activeStep={5}>
                <ViewProductIngredients />
              </ProductPageLayout>
            }
          />

          <Route path="/view-categories" element={<ViewCategories />} />
          <Route path="/collections" element={<ViewCollections />} />

          <Route path="/inventory" element={<ViewInventory />} />
          <Route path="/expiry-management" element={<ExpiryManagement />} />
          <Route path="/warehouse" element={<ViewWarehouse />} />

          <Route path="/orderslist" element={<OrdersList />} />

          <Route path="/returns-refunds" element={<Returnsrefunds />} />

          <Route path="/payment-management" element={<PaymentManagement />} />

          <Route path="/customers" element={<Customer />} />
          <Route path="/reviews" element={<Reviews />} />
          <Route path="/marketing" element={<Marketing />} />

          <Route path="/content-management" element={<ContentManagement />} />

          <Route path="/skin-ai" element={<ModuleTabsPage title="SkinAI Settings" loading={loadingPermissions}
            description="Concerns, skin types, routines, questions, capture and texts used by SkinAI."
            tabs={[
              { key: "concerns", label: "Concerns", render: () => <ConcernLibrary canCreate={hasPermission("SKIN_AI", "create")}
                canEdit={hasPermission("SKIN_AI", "edit")} canDelete={hasPermission("SKIN_AI", "delete")} /> },
              { key: "skin-types", label: "Skin types", render: () => <SkinTypes canEdit={hasPermission("SKIN_AI", "edit")} /> },
              { key: "routines", label: "Routines", render: () => <RoutineTemplates canEdit={hasPermission("SKIN_AI", "edit")} /> },
              { key: "questions", label: "Questions", render: () => <QuestionBank module="skin" canEdit={hasPermission("SKIN_AI", "edit")} /> },
              { key: "capture", label: "Capture", render: () => <CaptureSettings canEdit={hasPermission("SKIN_AI", "edit")} /> },
              { key: "texts", label: "Texts", render: () => <SkinAITexts canEdit={hasPermission("SKIN_AI", "edit")} /> },
            ].map((tab) => ({ ...tab, hidden: !hasModuleAccess("SKIN_AI") }))} />} />
          <Route path="/look-ai" element={<ModuleTabsPage title="LookAI Settings" loading={loadingPermissions}
            description="Look categories, look recipes and questions used by LookAI."
            tabs={[
              { key: "categories", label: "Categories", render: () => <LookCategorySettings canEdit={hasPermission("LOOK_AI", "edit")} /> },
              { key: "recipes", label: "Look recipes", render: () => <LookRecipeBuilder canCreate={hasPermission("LOOK_AI", "create")}
                canEdit={hasPermission("LOOK_AI", "edit")} canDelete={hasPermission("LOOK_AI", "delete")} /> },
              { key: "questions", label: "Questions", render: () => <QuestionBank module="look" canEdit={hasPermission("LOOK_AI", "edit")} /> },
            ].map((tab) => ({ ...tab, hidden: !hasModuleAccess("LOOK_AI") }))} />} />
          <Route path="/ai-safety-rules" element={<ModuleTabsPage title="Safety Rules" loading={loadingPermissions}
            tabs={[
              { key: "rules", label: "Safety rules", hidden: !hasModuleAccess("AI_SAFETY"), render: () => <AISafetyRules
                canCreate={canManageSafety && hasPermission("AI_SAFETY", "create")} canEdit={canManageSafety && hasPermission("AI_SAFETY", "edit")}
                canDelete={canManageSafety && hasPermission("AI_SAFETY", "delete")} canReplay={hasPermission("AI_SCAN_LOGS", "view")} /> },
            ]} />} />
          <Route path="/ai-scan-logs" element={<ModuleTabsPage title="Scan Logs & Feedback" loading={loadingPermissions}
            description="Monitor AI quality: scan logs, customer feedback, usage and dermatologist audits."
            tabs={[
              { key: "logs", label: "Scan logs", hidden: !hasModuleAccess("AI_SCAN_LOGS"), render: () => <ScanLogs
                canEdit={hasPermission("AI_SCAN_LOGS", "edit")} canManage={role === "SUPER_ADMIN"} canExport={hasPermission("AI_SCAN_LOGS", "export")}
                recordAccess={{ customer: hasPermission("CUSTOMERS", "view"), order: hasPermission("ORDERS", "view"),
                  return: hasPermission("RETURNS", "view") }} /> },
              { key: "usage", label: "Usage & metrics", hidden: !hasModuleAccess("AI_SCAN_LOGS"),
                render: () => <AIUsage canManage={role === "SUPER_ADMIN"} /> },
              { key: "dermatologist-audit", label: "Dermatologist audit", hidden: !hasModuleAccess("AI_DERM_AUDIT"),
                render: () => <DermatologistAudit canCreate={hasPermission("AI_DERM_AUDIT", "create")}
                  canLabel={hasPermission("AI_DERM_AUDIT", "edit")} canReport={hasPermission("AI_DERM_AUDIT", "export")} /> },
            ]} />} />

          {/* Old submodule URLs open the matching tab */}
          {[["/skin-ai-concerns", "/skin-ai?tab=concerns"], ["/skin-ai-types", "/skin-ai?tab=skin-types"],
            ["/skin-ai-routines", "/skin-ai?tab=routines"], ["/skin-ai-questions", "/skin-ai?tab=questions"],
            ["/skin-ai-capture", "/skin-ai?tab=capture"], ["/skin-ai-settings", "/skin-ai?tab=texts"],
            ["/look-categories", "/look-ai?tab=categories"], ["/look-recipes", "/look-ai?tab=recipes"],
            ["/look-ai-questions", "/look-ai?tab=questions"], ["/ai-usage", "/ai-scan-logs?tab=usage"],
            ["/ai-dermatologist-audit", "/ai-scan-logs?tab=dermatologist-audit"],
          ].map(([from, to]) => <Route key={from} path={from} element={<Navigate to={to} replace />} />)}
          <Route path="/shades" element={<ShadeLibrary canCreate={hasPermission("SHADES", "create")}
            canEdit={hasPermission("SHADES", "edit")} canDelete={hasPermission("SHADES", "delete")} />} />
          <Route path="/notifications" element={<NotificationManagement />} />
          <Route path="/reports" element={<Reports canExport={hasPermission("REPORTS", "export")} />} />
          <Route path="/settings" element={<Settings />} />
         
          <Route path="/auditlog" element={<Auditlog />} />

          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </main>
    </div>
  );
}

export default SideBar;
