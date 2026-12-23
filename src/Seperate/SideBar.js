import React, { Suspense, lazy, useEffect, useState } from "react";
import {
  Link,
  useLocation,
  useParams,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

import {
  FiArchive, FiBarChart2, FiBell, FiBox, FiCamera, FiClipboard, FiCreditCard, FiDroplet, FiFileText, FiGrid, FiHome,
  FiLayers, FiLogOut, FiMenu, FiPercent, FiRotateCcw, FiSettings, FiShield, FiShoppingBag, FiStar, FiTruck, FiUserCheck,
  FiUsers, FiX, FiZap,
} from "react-icons/fi";

import "../Assets/css/Dashboard.css";

// API
import { makeApiRequest } from "../AxiosServices/apiCall";
import ProductPageLayout from "../Biege/Product/ProductPageLayout";
import ModuleTabsPage from "../Biege/AIStudio/ModuleTabsPage";

// Each page loads when it is first opened.
const AddSubadmin = lazy(() => import("../Biege/ModulePermission/AddSubadmin"));
const ViewSubAdmin = lazy(() => import("../Biege/ModulePermission/ViewSubAdmin"));
const EditSubAdmin = lazy(() => import("../Biege/ModulePermission/EditSubAdmin"));
const ViewProduct = lazy(() => import("../Biege/Product/ViewProduct"));
const ProductBasics = lazy(() => import("../Biege/Product/ProductBasics"));
const AddEditBasic = lazy(() => import("../Biege/Product/AddEditBasic"));
const CreateProduct = lazy(() => import("../Biege/Product/CreateProduct"));
const EditProduct = lazy(() => import("../Biege/Product/EditProduct"));
const ProductPricing = lazy(() => import("../Biege/Product/ProductPricing"));
const ProductMedia = lazy(() => import("../Biege/Product/ProductMedia"));
const ProductVariants = lazy(() => import("../Biege/Product/ProductVariants"));
const ProductIngredients = lazy(() => import("../Biege/Product/ProductIngredients"));
const CreateProductmedia = lazy(() => import("../Biege/Product/CreateProductmedia"));
const EditProductMedia = lazy(() => import("../Biege/Product/EditProductMedia"));
const ViewProductMedia = lazy(() => import("../Biege/Product/ViewProductMedia"));
const CreateProductVariant = lazy(() => import("../Biege/Product/CreateProductVariant"));
const EditProductVariant = lazy(() => import("../Biege/Product/EditProductVariant"));
const ViewProductVariant = lazy(() => import("../Biege/Product/ViewProductVariant"));
const CreateProductIngredients = lazy(() => import("../Biege/Product/CreateProductIngredients"));
const EditProductIngredients = lazy(() => import("../Biege/Product/EditProductIngredients"));
const ViewProductIngredients = lazy(() => import("../Biege/Product/ViewProductIngredients"));
const ProductAiTags = lazy(() => import("../Biege/Product/ProductAiTags/ProductAiTags"));
const EditProductAiTags = lazy(() => import("../Biege/Product/ProductAiTags/EditProductAiTags"));
const ViewCategories = lazy(() => import("../Biege/Categories/ViewCategories"));
const ViewCollections = lazy(() => import("../Biege/Categories/ViewCollections"));
const ViewInventory = lazy(() => import("../Biege/Inventory/ViewInventory"));
const ViewWarehouse = lazy(() => import("../Biege/Inventory/ViewWarehouse"));
const ExpiryManagement = lazy(() => import("../Biege/Inventory/ExpiryManagement"));
const Dashboard = lazy(() => import("../Dashboard"));
const OrdersList = lazy(() => import("../Biege/Orders/OrdersList"));
const Returnsrefunds = lazy(() => import("../Biege/Returns/ViewReturns"));
const PaymentManagement = lazy(() => import("../Biege/Payment/PaymentManagement"));
const Customer = lazy(() => import("../Biege/Customers/Customers"));
const Reviews = lazy(() => import("../Biege/Review/ReviewsManagement"));
const Marketing = lazy(() => import("../Biege/Marketing/MarketManagement"));
const ContentManagement = lazy(() => import("../Biege/ContentMangement/ContentManagement"));
const NotificationManagement = lazy(() => import("../Biege/Notifications/NotificationManagement"));
const Reports = lazy(() => import("../Biege/Reports/Reports"));
const Settings = lazy(() => import("../Biege/Settings/Settings"));
const ConcernLibrary = lazy(() => import("../Biege/AIStudio/ConcernLibrary"));
const CaptureSettings = lazy(() => import("../Biege/AIStudio/CaptureSettings"));
const QuestionBank = lazy(() => import("../Biege/AIStudio/QuestionBank"));
const RoutineTemplates = lazy(() => import("../Biege/AIStudio/RoutineTemplates"));
const SkinTypes = lazy(() => import("../Biege/AIStudio/SkinTypes"));
const SkinAITexts = lazy(() => import("../Biege/AIStudio/SkinAITexts"));
const AIUsage = lazy(() => import("../Biege/AIStudio/AIUsage"));
const AILimits = lazy(() => import("../Biege/AIStudio/AIUsage").then((page) => ({ default: page.AILimits })));
const LookShadePreview = lazy(() => import("../Biege/LookAI/LookShadePreview"));
const LookReferenceSettings = lazy(() => import("../Biege/LookAI/LookReferenceSettings"));
const DermatologistAudit = lazy(() => import("../Biege/AIStudio/DermatologistAudit"));
const ScanLogs = lazy(() => import("../Biege/AIStudio/ScanLogs"));
const AISafetyRules = lazy(() => import("../Biege/LookAI/AISafetyRules"));
const LookCategorySettings = lazy(() => import("../Biege/LookAI/LookCategorySettings"));
const LookRecipeBuilder = lazy(() => import("../Biege/LookAI/LookRecipeBuilder"));
const ShadeLibrary = lazy(() => import("../Biege/Shades/ShadeLibrary"));
const Auditlog = lazy(() => import("../Biege/AuditLog/AuditLog"));

// Product Components

// Other Components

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

// The menu is longer than most screens: keep the open page's link in view.
const showLink = (link) => link?.scrollIntoView({ block: "nearest" });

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
    item.modules.some((module) => hasModuleAccess(module));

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

  const isInventory =
    pathname === "/inventory" || pathname === "/expiry-management";

  const item = (group, icon, label, to, modules, active = pathname === to) =>
    ({ group, icon, label, to, modules: [].concat(modules), active });

  const menuItems = [
    item("", FiHome, "Dashboard", "/dashboard", "DASHBOARD"),
    item("Catalogue", FiBox, "Products", "/view-product", "PRODUCT", isProductPage),
    item("Catalogue", FiGrid, "Categories", "/view-categories", "CATEGORY"),
    item("Catalogue", FiLayers, "Collections", "/collections", "COLLECTION"),
    item("Catalogue", FiDroplet, "Shades", "/shades", "SHADES"),
    item("Catalogue", FiArchive, "Inventory", "/inventory", "INVENTORY", isInventory),
    item("Catalogue", FiTruck, "Warehouses", "/warehouse", "WAREHOUSE"),
    item("Sales", FiShoppingBag, "Orders", "/orderslist", "ORDERS"),
    item("Sales", FiRotateCcw, "Returns & refunds", "/returns-refunds", "RETURNS"),
    item("Sales", FiCreditCard, "Payments", "/payment-management", "PAYMENTS"),
    item("Sales", FiUsers, "Customers", "/customers", "CUSTOMERS"),
    item("Sales", FiStar, "Reviews", "/reviews", "REVIEWS"),
    item("Growth", FiPercent, "Marketing", "/marketing", "MARKETING"),
    item("Growth", FiFileText, "Content", "/content-management", "CMS"),
    item("Growth", FiBell, "Notifications", "/notifications", "NOTIFICATIONS"),
    item("AI Studio", FiCamera, "SkinAI settings", "/skin-ai", "SKIN_AI"),
    item("AI Studio", FiZap, "LookAI settings", "/look-ai", "LOOK_AI"),
    item("AI Studio", FiShield, "Safety rules", "/ai-safety-rules", "AI_SAFETY"),
    item("AI Studio", FiClipboard, "Scan logs & feedback", "/ai-scan-logs", ["AI_SCAN_LOGS", "AI_DERM_AUDIT"]),
    item("System", FiBarChart2, "Reports", "/reports", "REPORTS"),
    item("System", FiUserCheck, "Sub admins", "/view-subadmin", "SUB_ADMIN", isSubAdminPage),
    item("System", FiFileText, "Audit log", "/auditlog", "AUDIT_LOG"),
    item("System", FiSettings, "Settings", "/settings", "SETTINGS"),
  ];
  const openItems = loadingPermissions ? [] : menuItems.filter(canOpen);
  const groups = [...new Set(openItems.map(({ group }) => group))];

  /* ---------------- Render ---------------- */

  return (
    <div className="min-h-screen bg-[#faf7f3]">
      {/* Mobile bar */}
      <div className="fixed inset-x-0 top-0 z-40 flex h-14 items-center gap-3 border-b border-[#ebe3d9] bg-white px-3 lg:hidden">
        <button type="button" aria-label="Open menu" onClick={() => setMobileOpen(true)}
          className="flex h-10 w-10 items-center justify-center rounded-[10px] border-0 bg-transparent text-[#2f2822]">
          <FiMenu size={21} />
        </button>
        <span className="admin-brand text-[24px]">Beige</span>
      </div>

      {mobileOpen && <div className="fixed inset-0 z-40 bg-[#2f2822]/45 lg:hidden" onClick={() => setMobileOpen(false)} />}

      <aside className={`fixed inset-y-0 left-0 z-50 flex w-[248px] flex-col border-r border-[#ebe3d9] bg-white transition-transform duration-200 lg:translate-x-0 ${
        mobileOpen ? "translate-x-0" : "-translate-x-full"}`}>
        <div className="flex h-[68px] shrink-0 items-center justify-between px-[26px]">
          <Link to="/dashboard" className="admin-brand text-[30px] no-underline">Beige</Link>
          <button type="button" aria-label="Close menu" onClick={() => setMobileOpen(false)}
            className="flex h-10 w-10 items-center justify-center rounded-[10px] border-0 bg-transparent text-[#2f2822] lg:hidden">
            <FiX size={20} />
          </button>
        </div>

        <nav aria-label="Admin sections" className="min-h-0 flex-1 overflow-y-auto px-3 pb-4">
          {groups.map((group) => (
            <div key={group || "overview"} className="mb-3">
              {group && <p className="mb-1 mt-0 px-3 text-[12px] font-semibold text-[#75695f]">{group}</p>}
              <ul className="m-0 flex list-none flex-col gap-0.5 p-0">
                {openItems.filter((entry) => entry.group === group).map(({ to, label, icon: Icon, active }) => (
                  <li key={to}>
                    <Link to={to} aria-current={active ? "page" : undefined} ref={active ? showLink : undefined}
                      className={`flex h-10 items-center gap-3 rounded-[10px] px-3 text-[14px] no-underline transition ${active
                        ? "bg-[#6f533b] font-semibold text-white" : "text-[#4a4038] hover:bg-[#f7f1e9] hover:text-[#2f2822]"}`}>
                      <Icon size={17} className="shrink-0" aria-hidden="true" />{label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>

        <div className="shrink-0 border-t border-[#ebe3d9] p-3">
          <button type="button" onClick={logOut}
            className="flex h-10 w-full items-center gap-3 rounded-[10px] border-0 bg-transparent px-3 text-[14px] text-[#4a4038] transition hover:bg-[#f7f1e9]">
            <FiLogOut size={17} aria-hidden="true" />Log out
          </button>
        </div>
      </aside>

      <main className="admin-content min-h-screen pt-14 lg:ml-[248px] lg:pt-0">
        <Suspense fallback={<p role="status" className="p-8 text-sm text-[#75695f]">Loading page…</p>}>
        <Routes>
          {/* Dashboard */}
          <Route path="/dashboard" element={
            loadingPermissions ? <p className="p-4">Loading workspace…</p>
              : hasModuleAccess("DASHBOARD") ? <Dashboard />
                : openItems.length
                  ? <Navigate to={openItems[0].to} replace />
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
              <ProductPageLayout activeStep={1}>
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
            description="Looks, shade matching, reference photos and questions used by LookAI."
            tabs={[
              { key: "categories", label: "Categories", render: () => <LookCategorySettings canEdit={hasPermission("LOOK_AI", "edit")} /> },
              { key: "recipes", label: "Look recipes", render: () => <LookRecipeBuilder canCreate={hasPermission("LOOK_AI", "create")}
                canEdit={hasPermission("LOOK_AI", "edit")} canDelete={hasPermission("LOOK_AI", "delete")} /> },
              { key: "shades", label: "Shade matching", render: () => <LookShadePreview canEdit={hasPermission("LOOK_AI", "edit")} /> },
              { key: "reference", label: "Reference photos", render: () => <LookReferenceSettings canEdit={hasPermission("LOOK_AI", "edit")} /> },
              { key: "questions", label: "Questions", render: () => <QuestionBank module="look" canEdit={hasPermission("LOOK_AI", "edit")} /> },
            ].map((tab) => ({ ...tab, hidden: !hasModuleAccess("LOOK_AI") }))} />} />
          <Route path="/ai-safety-rules" element={<ModuleTabsPage title="Safety Rules" loading={loadingPermissions}
            description="Rules run before any product reaches the customer. The AI can never override them."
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
                render: () => <AIUsage /> },
              { key: "limits", label: "Limits & data", hidden: role !== "SUPER_ADMIN", render: () => <AILimits /> },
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
        </Suspense>
      </main>
    </div>
  );
}

export default SideBar;
