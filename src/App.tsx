import { lazy, Suspense, type ComponentType } from "react";
import { HashRouter, Navigate, Route, Routes } from "react-router-dom";
import { AppProvider } from "./store/AppStore";
import { Layout } from "./components/Layout";
import { ModalHost } from "./components/modals/ModalHost";

const Dashboard = lazy(() => import("./pages/Dashboard").then((m) => ({ default: m.Dashboard })));
const Customers = lazy(() => import("./pages/Customers").then((m) => ({ default: m.Customers })));
const CustomerDetail = lazy(() => import("./pages/CustomerDetail").then((m) => ({ default: m.CustomerDetail })));
const Cards = lazy(() => import("./pages/Cards").then((m) => ({ default: m.Cards })));
const Calendar = lazy(() => import("./pages/Calendar").then((m) => ({ default: m.Calendar })));
const Orders = lazy(() => import("./pages/Orders").then((m) => ({ default: m.Orders })));
const Inventory = lazy(() => import("./pages/Inventory").then((m) => ({ default: m.Inventory })));
const Finance = lazy(() => import("./pages/Finance").then((m) => ({ default: m.Finance })));

function PageLoader() {
  return (
    <div className="flex min-h-[50vh] items-center justify-center" role="status" aria-label="טוען עמוד">
      <span className="h-8 w-8 animate-spin rounded-full border-[3px] border-rose-soft border-t-rose" />
    </div>
  );
}

function page(Component: ComponentType) {
  return (
    <Suspense fallback={<PageLoader />}>
      <Component />
    </Suspense>
  );
}

export default function App() {
  return (
    <AppProvider>
      <HashRouter>
        <Routes>
          <Route element={<Layout />}>
            <Route path="/" element={page(Dashboard)} />
            <Route path="/customers" element={page(Customers)} />
            <Route path="/customers/:id" element={page(CustomerDetail)} />
            <Route path="/cards" element={page(Cards)} />
            <Route path="/calendar" element={page(Calendar)} />
            <Route path="/orders" element={page(Orders)} />
            <Route path="/inventory" element={page(Inventory)} />
            <Route path="/finance" element={page(Finance)} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
        <ModalHost />
      </HashRouter>
    </AppProvider>
  );
}
