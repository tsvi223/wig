import { lazy, Suspense, type ComponentType } from "react";
import { HashRouter, Navigate, Route, Routes } from "react-router-dom";
import { AppProvider, useApp } from "./store/AppStore";
import { Layout } from "./components/Layout";
import { ModalHost } from "./components/modals/ModalHost";
import { AuthScreen } from "./components/AuthScreen";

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

function BootSplash() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-cream" role="status">
      <span className="relative flex h-14 w-14 items-center justify-center rounded-[18px] bg-gradient-to-br from-[#e6c79c] to-[#b4863f] font-display text-[28px] font-bold text-[#2a1c22] shadow-[0_12px_30px_-10px_rgba(180,134,63,0.8)]">
        ש
        <span className="absolute -bottom-1 -left-1 h-3 w-3 rounded-full border-2 border-cream bg-rose" />
      </span>
      <span className="h-6 w-6 animate-spin rounded-full border-[2.5px] border-line border-t-rose" />
      <p className="text-[13px] text-ink-soft">טוענות את נתוני הסלון...</p>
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

function AppShell() {
  const { phase } = useApp();

  if (phase === "boot") return <BootSplash />;
  if (phase === "auth") return <AuthScreen />;

  return (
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
  );
}

export default function App() {
  return (
    <AppProvider>
      <AppShell />
    </AppProvider>
  );
}
