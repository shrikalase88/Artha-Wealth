"use client";

import { useEffect, useState, Suspense } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { 
  Home,
  TrendingUp, 
  PieChart, 
  ArrowLeftRight, 
  Calculator, 
  Info,
  Mail, 
  ChevronRight,
  Briefcase,
  Code2,
  Tag,
} from "lucide-react";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { ThemeToggle } from "@/components/theme-toggle";
import { ArthaBrandIcon } from "@/components/brand-icon";

const VALID_DASHBOARD_TABS = new Set(["market", "funds", "currency", "sip"]);
const MORE_ROUTE_PREFIXES = [
  "/portfolio",
  "/widgets",
  "/pricing",
  "/about",
  "/contact",
  "/privacy",
  "/terms",
];

function HamburgerMenuIcon({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.9}
      strokeLinecap="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M4 6.5h16" />
      <path d="M4 12h12.5" />
      <path d="M4 17.5h16" />
    </svg>
  );
}

function BrandMonogram({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <div className={`flex items-center justify-center rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-white/10 shadow-xs dark:shadow-none shrink-0 ${className}`}>
      <ArthaBrandIcon className="w-5 h-5" />
    </div>
  );
}

function DashboardNavContent() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [sheetOpen, setSheetOpen] = useState(false);

  const currentTab = searchParams ? searchParams.get("tab") : null;
  const resolvedTab = currentTab && VALID_DASHBOARD_TABS.has(currentTab) ? currentTab : "market";
  const [activeNavTab, setActiveNavTab] = useState<string>(resolvedTab);

  useEffect(() => {
    if (pathname === "/dashboard") {
      setActiveNavTab(resolvedTab);
    }
  }, [pathname, resolvedTab]);

  useEffect(() => {
    const handleSwitchTab = (e: Event) => {
      const detail = (e as CustomEvent<string>).detail;
      if (detail && VALID_DASHBOARD_TABS.has(detail)) {
        setActiveNavTab(detail);
      }
    };
    window.addEventListener("artha:switch-tab", handleSwitchTab);
    return () => window.removeEventListener("artha:switch-tab", handleSwitchTab);
  }, []);

  const handleBottomTabClick = (e: React.MouseEvent, tabId: string) => {
    if (pathname === "/dashboard") {
      e.preventDefault();
      setActiveNavTab(tabId);
      window.dispatchEvent(new CustomEvent("artha:switch-tab", { detail: tabId }));
      window.history.replaceState(null, "", `/dashboard?tab=${tabId}`);
    }
  };

  const isMarketActive = pathname === "/dashboard" && activeNavTab === "market";
  const isFundsActive = pathname === "/dashboard" && activeNavTab === "funds";
  const isCurrencyActive = pathname === "/dashboard" && activeNavTab === "currency";
  const isSipActive = (pathname === "/dashboard" && activeNavTab === "sip") || pathname === "/sip-calculator";
  const isMoreRoute = MORE_ROUTE_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
  const isMoreActive = sheetOpen || isMoreRoute;

  const navItems = [
    {
      name: "Home",
      href: "/",
      icon: Home,
      isActive: pathname === "/",
    },
    { 
      name: "Markets", 
      href: "/dashboard?tab=market", 
      tabId: "market",
      icon: TrendingUp,
      isActive: isMarketActive
    },
    { 
      name: "Funds", 
      href: "/dashboard?tab=funds", 
      tabId: "funds",
      icon: PieChart,
      isActive: isFundsActive
    },
    { 
      name: "Currency", 
      href: "/dashboard?tab=currency", 
      tabId: "currency",
      icon: ArrowLeftRight,
      isActive: isCurrencyActive
    },
    { 
      name: "SIP Calculator", 
      href: "/dashboard?tab=sip", 
      tabId: "sip",
      icon: Calculator,
      isActive: isSipActive
    },
    { 
      name: "Watchlist & Portfolio", 
      href: "/portfolio", 
      icon: Briefcase,
      isActive: pathname === "/portfolio" 
    },
    { 
      name: "B2B Widgets", 
      href: "/widgets", 
      icon: Code2,
      isActive: pathname === "/widgets" 
    },
    { 
      name: "Pricing", 
      href: "/pricing", 
      icon: Tag,
      isActive: pathname === "/pricing" 
    },
    { 
      name: "About Us", 
      href: "/about", 
      icon: Info,
      isActive: pathname === "/about" 
    },
    { 
      name: "Contact", 
      href: "/contact", 
      icon: Mail,
      isActive: pathname === "/contact" 
    },
  ];

  const bottomTabs = [
    {
      id: "market",
      label: "Markets",
      href: "/dashboard?tab=market",
      icon: TrendingUp,
      isActive: isMarketActive,
    },
    {
      id: "funds",
      label: "Funds",
      href: "/dashboard?tab=funds",
      icon: PieChart,
      isActive: isFundsActive,
    },
    {
      id: "currency",
      label: "Currency",
      href: "/dashboard?tab=currency",
      icon: ArrowLeftRight,
      isActive: isCurrencyActive,
    },
    {
      id: "sip",
      label: "SIP Calc",
      href: "/dashboard?tab=sip",
      icon: Calculator,
      isActive: isSipActive,
    },
  ];

  return (
    <>
      {/* Desktop Sidebar - Apple/Google Minimalist styling (Light by default, Dark optional) */}
      <aside className="hidden lg:flex w-64 flex-col border-r border-zinc-200/90 dark:border-white/[0.08] bg-white/90 dark:bg-[#09090b]/85 backdrop-blur-2xl h-screen sticky top-0 z-30 select-none transition-colors duration-200">
        <div className="flex h-full flex-col justify-between p-6">
          <div className="space-y-8">
            {/* Logo -> navigates back to dedicated Home page */}
            <Link href="/" className="flex items-center gap-3 px-1 group cursor-pointer" title="Back to Artha Wealth Home">
              <BrandMonogram className="h-9 w-9 group-hover:scale-105 transition-transform duration-200" />
              <div className="flex flex-col">
                <span className="text-base font-bold tracking-[0.1em] text-zinc-900 dark:text-white uppercase leading-none">
                  Artha
                </span>
                <span className="text-[10px] font-semibold text-zinc-500 dark:text-zinc-400 tracking-[0.2em] uppercase mt-1">
                  Wealth Hub
                </span>
              </div>
            </Link>

            {/* Nav Items */}
            <nav aria-label="Workspace navigation" className="space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.name}
                    href={item.href}
                    aria-current={item.isActive ? "page" : undefined}
                    onClick={(e) => {
                      if (item.tabId && pathname === "/dashboard") {
                        handleBottomTabClick(e, item.tabId);
                      }
                    }}
                  >
                    <span
                      className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-medium transition-all duration-150 active:scale-[0.98] ${
                        item.isActive
                          ? "bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300 font-semibold border border-blue-200/80 dark:border-blue-400/25 shadow-xs"
                          : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-50 dark:hover:bg-white/[0.03] border border-transparent"
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <Icon className={`h-4.5 w-4.5 shrink-0 ${item.isActive ? "text-blue-600 dark:text-blue-400 stroke-[2.2]" : "text-zinc-500 dark:text-zinc-400 stroke-[1.8]"}`} />
                        <span>{item.name}</span>
                      </div>
                      {item.isActive && (
                        <span className="w-1.5 h-1.5 rounded-full bg-blue-600 dark:bg-blue-400" />
                      )}
                    </span>
                  </Link>
                );
              })}
            </nav>
          </div>

          {/* Sidebar Footer with Theme Switcher */}
          <div className="pt-6 border-t border-zinc-200/80 dark:border-white/[0.06]">
            <div className="flex items-center justify-between px-1">
              <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">Appearance</span>
              <ThemeToggle showLabel={true} />
            </div>
          </div>
        </div>
      </aside>

      {/* Mobile Top Header */}
      <header className="lg:hidden flex items-center justify-between px-4 py-3 border-b border-zinc-200/90 dark:border-white/[0.08] bg-white/90 dark:bg-[#09090b]/90 backdrop-blur-xl sticky top-0 z-40 select-none transition-colors duration-200">
        <Link href="/" className="flex items-center gap-2.5 active:scale-95 transition-transform duration-150" title="Back to Artha Wealth Home">
          <BrandMonogram className="h-8 w-8" />
          <span className="text-sm font-bold tracking-[0.1em] text-zinc-900 dark:text-white uppercase">
            Artha <span className="text-zinc-500 dark:text-zinc-400 text-xs font-medium tracking-normal ml-0.5">Wealth</span>
          </span>
        </Link>

        <div className="flex items-center gap-2">
          {/* Mobile Theme Toggle */}
          <ThemeToggle />

          <button 
            type="button"
            onClick={() => setSheetOpen(true)}
            className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-xl text-zinc-700 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-white/[0.05] border border-zinc-200 dark:border-white/[0.08] active:scale-95 transition-all duration-150 cursor-pointer"
            aria-label="Open Navigation Menu"
          >
            <HamburgerMenuIcon className="h-5 w-5" />
          </button>
        </div>

        <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
          <SheetContent side="right" className="bg-white dark:bg-[#09090b] border-zinc-200 dark:border-white/[0.08] p-0 w-80 flex flex-col justify-between">
            <div>
              <SheetHeader className="p-5 border-b border-zinc-200 dark:border-white/[0.08]">
                <SheetTitle className="text-zinc-900 dark:text-white flex items-center gap-2.5 text-left font-sans">
                  <BrandMonogram className="h-7 w-7" />
                  <span className="text-sm font-bold tracking-wider uppercase">Artha Wealth</span>
                </SheetTitle>
              </SheetHeader>

              <div className="p-4 space-y-1">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.name}
                      href={item.href}
                      aria-current={item.isActive ? "page" : undefined}
                      onClick={(e) => {
                        if (item.tabId && pathname === "/dashboard") {
                          handleBottomTabClick(e, item.tabId);
                        }
                        setSheetOpen(false);
                      }}
                      className={`flex items-center justify-between px-3.5 py-3 rounded-xl text-sm font-medium transition-all active:scale-[0.98] ${
                        item.isActive
                          ? "bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300 border border-blue-200/80 dark:border-blue-400/25 font-semibold"
                          : "text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-white/[0.04] hover:text-zinc-900 dark:hover:text-white border border-transparent"
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <Icon className={`h-4.5 w-4.5 shrink-0 ${item.isActive ? "text-blue-600 dark:text-blue-400 stroke-[2.2]" : "text-zinc-500 dark:text-zinc-400 stroke-[1.8]"}`} />
                        <span>{item.name}</span>
                      </div>
                      <ChevronRight className={`h-4 w-4 stroke-[1.8] ${item.isActive ? "text-blue-500 dark:text-blue-400" : "text-zinc-400 dark:text-zinc-600"}`} />
                    </Link>
                  );
                })}
              </div>
            </div>

            <div className="p-5 border-t border-zinc-200 dark:border-white/[0.08] bg-zinc-50 dark:bg-zinc-950/60 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Theme Preference</span>
                <ThemeToggle showLabel={true} />
              </div>
              <p className="text-[11px] text-zinc-500 mt-1 leading-relaxed">
                Artha Wealth — Markets, Mutual Funds, FX &amp; SIP Planning.
              </p>
            </div>
          </SheetContent>
        </Sheet>
      </header>

      {/* Mobile Bottom Navigation Bar - clearly highlighted active tab */}
      <nav
        aria-label="Workspace bottom navigation"
        className="lg:hidden fixed bottom-[max(0.75rem,env(safe-area-inset-bottom,0px))] left-2.5 right-2.5 sm:left-4 sm:right-4 z-40 rounded-2xl border border-zinc-200/90 dark:border-white/[0.1] bg-white/95 dark:bg-[#09090b]/92 backdrop-blur-2xl shadow-xl shadow-zinc-900/10 dark:shadow-2xl dark:shadow-black/95 p-1.5 touch-manipulation select-none transform-gpu will-change-transform transition-colors duration-200"
      >
        <div className="grid grid-cols-5 gap-1">
          {bottomTabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <Link
                key={tab.id}
                href={tab.href}
                aria-current={tab.isActive ? "page" : undefined}
                onClick={(e) => handleBottomTabClick(e, tab.id)}
                className={`relative min-h-[50px] flex flex-col items-center justify-center py-1.5 px-1 rounded-xl transition-all duration-150 ease-out active:scale-[0.92] touch-manipulation cursor-pointer ${
                  tab.isActive
                    ? "bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300 font-bold border border-blue-200/90 dark:border-blue-400/30 shadow-xs"
                    : "text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200 border border-transparent"
                }`}
              >
                {tab.isActive && (
                  <span className="absolute top-0.5 left-1/2 -translate-x-1/2 w-6 h-[3px] rounded-full bg-blue-600 dark:bg-blue-400" />
                )}
                <Icon
                  className={`h-4.5 w-4.5 shrink-0 transition-colors ${
                    tab.isActive
                      ? "text-blue-600 dark:text-blue-400 stroke-[2.25]"
                      : "text-zinc-500 dark:text-zinc-400 stroke-[1.8]"
                  }`}
                />
                <span
                  className={`text-[10px] tracking-tight mt-1 leading-none transition-colors ${
                    tab.isActive
                      ? "font-bold text-blue-700 dark:text-blue-300"
                      : "font-medium text-zinc-500 dark:text-zinc-400"
                  }`}
                >
                  {tab.label}
                </span>
              </Link>
            );
          })}

          {/* 5. More */}
          <button
            type="button"
            onClick={() => setSheetOpen(true)}
            aria-expanded={sheetOpen}
            aria-label="More Options"
            className={`relative min-h-[50px] flex flex-col items-center justify-center py-1.5 px-1 rounded-xl active:scale-[0.92] transition-all duration-150 ease-out touch-manipulation cursor-pointer ${
              isMoreActive
                ? "bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300 font-bold border border-blue-200/90 dark:border-blue-400/30 shadow-xs"
                : "text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200 border border-transparent"
            }`}
          >
            {isMoreActive && (
              <span className="absolute top-0.5 left-1/2 -translate-x-1/2 w-6 h-[3px] rounded-full bg-blue-600 dark:bg-blue-400" />
            )}
            <HamburgerMenuIcon
              className={`h-4.5 w-4.5 shrink-0 transition-colors ${
                isMoreActive
                  ? "text-blue-600 dark:text-blue-400"
                  : "text-zinc-500 dark:text-zinc-400"
              }`}
            />
            <span
              className={`text-[10px] tracking-tight mt-1 leading-none transition-colors ${
                isMoreActive
                  ? "font-bold text-blue-700 dark:text-blue-300"
                  : "font-medium text-zinc-500 dark:text-zinc-400"
              }`}
            >
              More
            </span>
          </button>
        </div>
      </nav>
    </>
  );
}

export function DashboardNav() {
  return (
    <Suspense fallback={null}>
      <DashboardNavContent />
    </Suspense>
  );
}
