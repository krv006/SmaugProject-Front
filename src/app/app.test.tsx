import { act, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AxiosError } from "axios";
import { AuthProvider } from "@/core/auth";
import { ProtectedRoute, safeReturnTo, SessionGate } from "./router/guards";
import { fixture, user } from "@/test-auth";
import { beforeEach, expect, test, vi } from "vitest";
import { App } from "./index";
import { i18n, initializeLocale } from "@/shared/i18n";

beforeEach(async () => {
  vi.stubGlobal("matchMedia", (media: string) => ({
    media,
    matches: false,
    addEventListener() {},
    removeEventListener() {},
  }));
  if (i18n.isInitialized) await i18n.changeLanguage("uz");
  else await initializeLocale();
  return fixture((path) =>
    path === "/setup/status"
      ? { data: { needs_setup: false } }
      : { data: path === "/me" ? user : [] },
  );
});

function renderRoute(path: string) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  );
}

test("renders the home route and initializes the toaster", async () => {
  renderRoute("/");
  expect(
    await screen.findByRole(
      "heading",
      { name: "Bosh sahifa" },
      { timeout: 5000 },
    ),
  ).toBeInTheDocument();
  expect(await screen.findByText("Saqlangan savollar")).toBeInTheDocument();
  expect(
    screen.getByRole("region", { name: /notifications/i }),
  ).toBeInTheDocument();
});

test("redirects guests without flashing the protected route", async () => {
  const restore = fixture((path) =>
    path === "/setup/status"
      ? { data: { needs_setup: false } }
      : { status: 401 },
  );
  try {
    renderRoute("/");
    expect(screen.queryByRole("heading", { name: "Bosh sahifa" })).toBeNull();
    expect(
      await screen.findByRole(
        "heading",
        { name: "Smaug’ga kirish" },
        { timeout: 5000 },
      ),
    ).toBeVisible();
  } finally {
    restore();
  }
});

test("redirects an authenticated guest route to home", async () => {
  renderRoute("/login");
  expect(
    await screen.findByRole("heading", { name: "Bosh sahifa" }),
  ).toBeVisible();
});

test("setup takes priority over login", async () => {
  const restore = fixture(() => ({ data: { needs_setup: true } }));
  try {
    renderRoute("/login");
    expect(await screen.findByText("Dastlabki sozlash")).toBeVisible();
  } finally {
    restore();
  }
});

test("initialization failure offers retry without redirecting to login", async () => {
  const restore = fixture(() => {
    throw new AxiosError("offline");
  });
  renderRoute("/");
  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Sessiyani tekshirib bo‘lmadi.",
  );
  restore();
  await act(async () =>
    screen.getByRole("button", { name: "Qayta urinish" }).click(),
  );
  expect(
    await screen.findByRole("heading", { name: "Bosh sahifa" }),
  ).toBeVisible();
});

test("denies a non-admin before rendering an admin outlet", async () => {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter>
        <AuthProvider>
          <Routes>
            <Route element={<SessionGate />}>
              <Route element={<ProtectedRoute roles={["admin"]} />}>
                <Route path="/" element={<p>Private</p>} />
              </Route>
            </Route>
          </Routes>
        </AuthProvider>
      </MemoryRouter>
    </QueryClientProvider>,
  );
  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Kirishga ruxsat yo‘q.",
  );
  expect(screen.queryByText("Private")).toBeNull();
});

test("return navigation accepts local paths and rejects loops or external URLs", () => {
  for (const path of [
    "https://example.org",
    "//example.org",
    "/\\example.org",
    "/login?x",
    "/SETUP/",
    "/a/../login",
    "/%2fexample.org",
    "/%",
  ]) {
    expect(safeReturnTo(path)).toBe("/");
  }
  expect(safeReturnTo("/questions?q=a#result")).toBe("/questions?q=a#result");
});

test("renders the fallback and responds to language changes", async () => {
  renderRoute("/unknown");
  expect(
    screen.getByRole("heading", { name: "Sahifa topilmadi" }),
  ).toBeInTheDocument();
  await act(async () => {
    await i18n.changeLanguage("ru");
  });
  expect(
    screen.getByRole("heading", { name: "Страница не найдена" }),
  ).toBeInTheDocument();
  await act(async () => {
    await i18n.changeLanguage("en");
  });
  expect(screen.getByRole("link", { name: "Back to home" })).toHaveAttribute(
    "href",
    "/",
  );
});
